import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';

interface RankingRecord {
  id: string;
  name: string;
  score: number;
  maxTier: number;
  merges: number;
  tier11Count?: number;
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
          const tier11Count = Number(incoming.tier11Count ?? 0);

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
            tier11Count: Math.max(0, Math.round(Number.isFinite(tier11Count) ? tier11Count : 0)),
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

function attachReportMiddleware(
  middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void },
  getWebhookUrl: () => string
): void {
  middlewares.use('/api/report', (req, res) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end();
      return;
    }

    const webhookUrl = getWebhookUrl();
    if (!webhookUrl) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'Defina DISCORD_WEBHOOK_URL no arquivo .env.local para testar o envio no localhost.',
        })
      );
      return;
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > 5_000_000) {
        aborted = true;
        res.statusCode = 413;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Imagem muito grande (máx. 5 MB).' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      void (async () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
            type?: 'bug' | 'suggestion';
            author?: string;
            message?: string;
            context?: string;
            imageDataUrl?: string;
          };

          const message = String(body.message ?? '').trim().slice(0, 1800);
          if (!message) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Escreva sua mensagem antes de enviar.' }));
            return;
          }

          const author = String(body.author ?? '').trim().slice(0, 40) || 'Jogador Anônimo';
          const contextText = String(body.context ?? '').trim().slice(0, 300) || 'Localhost';
          const embed: Record<string, unknown> = {
            title: '📣 Bug / Sugestão — SUIKATSU!',
            color: 0xffd23f,
            description: message,
            fields: [
              { name: 'Jogador', value: author, inline: true },
              { name: 'Contexto', value: `${contextText} (localhost)`, inline: true },
            ],
            timestamp: new Date().toISOString(),
          };

          const formData = new FormData();
          if (body.imageDataUrl) {
            const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
              body.imageDataUrl
            );
            if (!match) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Formato de imagem inválido.' }));
              return;
            }
            const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
            const ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
            const buf = Buffer.from(match[2], 'base64');
            const bytes = new Uint8Array(new ArrayBuffer(buf.byteLength));
            bytes.set(buf);
            const fileName = `print-suikatsu.${ext}`;
            embed.image = { url: `attachment://${fileName}` };
            formData.append('files[0]', new Blob([bytes], { type: mime }), fileName);
          }

          formData.append(
            'payload_json',
            JSON.stringify({ username: 'Suikatsu Reports', embeds: [embed] })
          );

          const discordRes = await fetch(webhookUrl, { method: 'POST', body: formData });
          if (!discordRes.ok) {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `Discord recusou (${discordRes.status}).` }));
            return;
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Erro ao processar envio local.' }));
        }
      })();
    });
  });
}

function localApiPlugin(getWebhookUrl: () => string): Plugin {
  return {
    name: 'suikatsu-local-api',
    configureServer(server) {
      attachRankingMiddleware(server.middlewares);
      attachReportMiddleware(server.middlewares, getWebhookUrl);
    },
    configurePreviewServer(server) {
      attachRankingMiddleware(server.middlewares);
      attachReportMiddleware(server.middlewares, getWebhookUrl);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const getWebhookUrl = () => (env.DISCORD_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL || '').trim();

  return {
    plugins: [localApiPlugin(getWebhookUrl)],
    server: {
      host: true,
      port: 5173,
    },
    preview: {
      host: true,
      port: 4173,
    },
  };
});
