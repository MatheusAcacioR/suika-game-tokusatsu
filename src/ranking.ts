import { HAS_SUPABASE, SUPABASE_URL, supabaseHeaders } from './supabase';

export interface RankingEntry {
  id: string;
  name: string;
  score: number;
  maxTier: number;
  merges: number;
  tier11Count?: number;
  createdAt: string;
}

const LOCAL_RANKING_KEY = 'suikatsu_ranking_v1';
const PLAYER_NAME_KEY = 'suikatsu_player_name_v1';
const MAX_ENTRIES = 50;

interface SupabaseRankingRow {
  id: number | string;
  player_name: string;
  score: number;
  max_tier: number;
  merges: number;
  tier11_count?: number;
  updated_at: string;
}

function mapSupabaseRow(row: SupabaseRankingRow): RankingEntry {
  return {
    id: String(row.id),
    name: row.player_name,
    score: row.score,
    maxTier: row.max_tier,
    merges: row.merges,
    tier11Count: row.tier11_count ?? 0,
    createdAt: row.updated_at,
  };
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

function readLocalRanking(): RankingEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_RANKING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRanking(entries: RankingEntry[]): void {
  try {
    localStorage.setItem(LOCAL_RANKING_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // Ignore storage errors
  }
}

function sortAndTrim(entries: RankingEntry[]): RankingEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt))
    .slice(0, MAX_ENTRIES);
}

async function fetchSupabaseLeaderboard(): Promise<RankingEntry[] | null> {
  if (!HAS_SUPABASE) return null;
  const urlWithTier11 = `${SUPABASE_URL}/rest/v1/ranking_scores?select=id,player_name,score,max_tier,merges,tier11_count,updated_at&order=score.desc,updated_at.asc&limit=${MAX_ENTRIES}`;
  let res = await fetch(urlWithTier11, {
    headers: supabaseHeaders(),
    cache: 'no-store',
  });
  if (!res.ok) {
    const legacyUrl = `${SUPABASE_URL}/rest/v1/ranking_scores?select=id,player_name,score,max_tier,merges,updated_at&order=score.desc,updated_at.asc&limit=${MAX_ENTRIES}`;
    res = await fetch(legacyUrl, {
      headers: supabaseHeaders(),
      cache: 'no-store',
    });
  }
  if (!res.ok) return null;
  const rows = (await res.json()) as SupabaseRankingRow[];
  return Array.isArray(rows) ? rows.map(mapSupabaseRow) : null;
}

export async function fetchLeaderboard(): Promise<RankingEntry[]> {
  try {
    if (HAS_SUPABASE) {
      const entries = await fetchSupabaseLeaderboard();
      if (entries) {
        writeLocalRanking(entries);
        return entries;
      }
    } else if (import.meta.env.DEV) {
      const res = await fetch('/api/ranking', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { entries?: RankingEntry[] };
        if (Array.isArray(data.entries)) {
          writeLocalRanking(data.entries);
          return data.entries;
        }
      }
    }
  } catch {
    // Fallback to localStorage when offline
  }
  return sortAndTrim(readLocalRanking());
}

export async function submitScore(payload: {
  name: string;
  score: number;
  maxTier: number;
  merges: number;
  tier11Count?: number;
}): Promise<{ entries: RankingEntry[]; savedEntry: RankingEntry; updated: boolean }> {
  const cleanName = payload.name.trim().replace(/\s+/g, ' ').slice(0, 18) || 'Ranger Anônimo';
  savePlayerName(cleanName);

  const tier11Count = Math.max(0, Math.round(payload.tier11Count ?? 0));
  const newEntry: RankingEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    score: Math.max(0, Math.round(payload.score)),
    maxTier: payload.maxTier,
    merges: payload.merges,
    tier11Count,
    createdAt: new Date().toISOString(),
  };

  try {
    if (HAS_SUPABASE) {
      let rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_ranking_score`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify({
          p_name: cleanName,
          p_score: newEntry.score,
          p_max_tier: newEntry.maxTier,
          p_merges: newEntry.merges,
          p_tier11_count: tier11Count,
        }),
      });
      if (!rpcRes.ok) {
        rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_ranking_score`, {
          method: 'POST',
          headers: supabaseHeaders(),
          body: JSON.stringify({
            p_name: cleanName,
            p_score: newEntry.score,
            p_max_tier: newEntry.maxTier,
            p_merges: newEntry.merges,
          }),
        });
      }
      if (rpcRes.ok) {
        const rpcData = (await rpcRes.json()) as {
          savedEntry?: RankingEntry;
          updated?: boolean;
        };
        const entries = (await fetchSupabaseLeaderboard()) ?? sortAndTrim(readLocalRanking());
        writeLocalRanking(entries);
        return {
          entries,
          savedEntry: rpcData.savedEntry ?? newEntry,
          updated: rpcData.updated !== false,
        };
      }
    } else if (import.meta.env.DEV) {
      const res = await fetch('/api/ranking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          entries?: RankingEntry[];
          savedEntry?: RankingEntry;
          updated?: boolean;
        };
        if (Array.isArray(data.entries)) {
          writeLocalRanking(data.entries);
          return {
            entries: data.entries,
            savedEntry: data.savedEntry ?? newEntry,
            updated: data.updated !== false,
          };
        }
      }
    }
  } catch {
    // Fallback to localStorage (1 entry per person)
  }

  const key = cleanName.toLowerCase();
  const current = readLocalRanking();
  const existingIdx = current.findIndex((e) => e.name.trim().toLowerCase() === key);
  let updated = true;
  let savedEntry = newEntry;

  if (existingIdx >= 0) {
    if (current[existingIdx].score >= newEntry.score) {
      updated = false;
      savedEntry = current[existingIdx];
    } else {
      current[existingIdx] = newEntry;
    }
  } else {
    current.push(newEntry);
  }

  const merged = sortAndTrim(current);
  writeLocalRanking(merged);
  return { entries: merged, savedEntry, updated };
}
