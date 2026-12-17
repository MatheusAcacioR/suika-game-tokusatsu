import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';

interface RankingRecord {
  id: string;
  name: string;
  score: number;
  maxTier: number;
  merges: number;
  createdAt: string;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const RANKING_FILE = path.join(DATA_DIR, 'ranking.json');
const MAX_ENTRIES = 50;

function readRankingFile(): RankingRecord[] {
  try {
    if (!fs.existsSync(RANKING_FILE)) return [];
    const raw = fs.readFileSync(RANKING_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRankingFile(entries: RankingRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(RANKING_FILE, JSON.stringify(entries, null, 2), 'utf8');
}

function attachRankingMiddleware(
  middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void }
): void {
  middlewares.use('/api/ranking', (req, res) => {
    if (req.method === 'GET') {
      const entries = readRankingFile()
        .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt))
        .slice(0, MAX_ENTRIES);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ entries }));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 16384) {
          req.destroy();
        }
      });
      req.on('end', () => {
        try {
          const incoming = JSON.parse(body) as Partial<RankingRecord>;
          const cleanName = String(incoming.name ?? '').trim().slice(0, 18) || 'Ranger Anônimo';
          const score = Number(incoming.score ?? 0);
          const maxTier = Number(incoming.maxTier ?? 0);
          const merges = Number(incoming.merges ?? 0);

          if (!Number.isFinite(score) || score < 0) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Pontuação inválida' }));
            return;
          }

          const savedEntry: RankingRecord = {
            id: typeof incoming.id === 'string' && incoming.id ? incoming.id : `${Date.now()}`,
            name: cleanName,
            score: Math.round(score),
            maxTier: Math.max(0, Math.min(10, Math.round(maxTier))),
            merges: Math.max(0, Math.round(merges)),
            createdAt:
              typeof incoming.createdAt === 'string' && incoming.createdAt
                ? incoming.createdAt
                : new Date().toISOString(),
          };

          const existing = readRankingFile();
          const key = cleanName.toLowerCase();
          const idx = existing.findIndex((e) => e.name.trim().toLowerCase() === key);
          let updated = true;
          let finalSaved = savedEntry;

          if (idx >= 0) {
            if (existing[idx].score >= savedEntry.score) {
              updated = false;
              finalSaved = existing[idx];
            } else {
              existing[idx] = savedEntry;
            }
          } else {
            existing.push(savedEntry);
          }

          const entries = existing
            .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt))
            .slice(0, MAX_ENTRIES);

          writeRankingFile(entries);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ entries, savedEntry: finalSaved, updated }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'JSON inválido' }));
        }
      });
      return;
    }

    res.statusCode = 405;
    res.end();
  });
}

function rankingApiPlugin(): Plugin {
  return {
    name: 'suikatsu-ranking-api',
    configureServer(server) {
      attachRankingMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachRankingMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [rankingApiPlugin()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
