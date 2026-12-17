import type { Config } from '@netlify/functions';
import { getDatabase } from '@netlify/database';

interface DbRankingRow {
  id: number;
  player_key: string;
  player_name: string;
  score: number;
  max_tier: number;
  merges: number;
  updated_at: string;
  created_at: string;
}

const MAX_ENTRIES = 50;

function mapRow(row: DbRankingRow) {
  return {
    id: String(row.id),
    name: row.player_name,
    score: Number(row.score),
    maxTier: Number(row.max_tier),
    merges: Number(row.merges),
    createdAt: new Date(row.updated_at ?? row.created_at).toISOString(),
  };
}

export default async (req: Request) => {
  const db = getDatabase();

  if (req.method === 'GET') {
    const rows = await db.sql<DbRankingRow>`
      SELECT id, player_key, player_name, score, max_tier, merges, updated_at, created_at
      FROM ranking_scores
      ORDER BY score DESC, updated_at ASC
      LIMIT ${MAX_ENTRIES}
    `;
    return Response.json({ entries: rows.map(mapRow) });
  }

  if (req.method === 'POST') {
    let payload: { name?: unknown; score?: unknown; maxTier?: unknown; merges?: unknown };
    try {
      payload = (await req.json()) as typeof payload;
    } catch {
      return Response.json({ error: 'JSON inválido' }, { status: 400 });
    }

    const cleanName = String(payload.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 18);
    if (!cleanName) {
      return Response.json({ error: 'Nome obrigatório' }, { status: 400 });
    }

    const playerKey = cleanName.toLowerCase();
    const score = Math.round(Number(payload.score ?? 0));
    const maxTier = Math.max(0, Math.min(10, Math.round(Number(payload.maxTier ?? 0))));
    const merges = Math.max(0, Math.round(Number(payload.merges ?? 0)));

    if (!Number.isFinite(score) || score < 0) {
      return Response.json({ error: 'Pontuação inválida' }, { status: 400 });
    }

    const existing = await db.sql<DbRankingRow>`
      SELECT id, player_key, player_name, score, max_tier, merges, updated_at, created_at
      FROM ranking_scores
      WHERE player_key = ${playerKey}
      LIMIT 1
    `;

    let updated = true;
    let savedRow: DbRankingRow;

    if (existing.length > 0 && Number(existing[0].score) >= score) {
      updated = false;
      savedRow = existing[0];
    } else {
      const [row] = await db.sql<DbRankingRow>`
        INSERT INTO ranking_scores (player_key, player_name, score, max_tier, merges, updated_at)
        VALUES (${playerKey}, ${cleanName}, ${score}, ${maxTier}, ${merges}, NOW())
        ON CONFLICT (player_key) DO UPDATE SET
          player_name = EXCLUDED.player_name,
          score = EXCLUDED.score,
          max_tier = EXCLUDED.max_tier,
          merges = EXCLUDED.merges,
          updated_at = NOW()
        WHERE EXCLUDED.score > ranking_scores.score
        RETURNING id, player_key, player_name, score, max_tier, merges, updated_at, created_at
      `;
      savedRow = row ?? existing[0];
    }

    const rows = await db.sql<DbRankingRow>`
      SELECT id, player_key, player_name, score, max_tier, merges, updated_at, created_at
      FROM ranking_scores
      ORDER BY score DESC, updated_at ASC
      LIMIT ${MAX_ENTRIES}
    `;

    return Response.json({
      entries: rows.map(mapRow),
      savedEntry: mapRow(savedRow),
      updated,
    });
  }

  return new Response('Method not allowed', { status: 405 });
};

export const config: Config = {
  path: '/api/ranking',
};
