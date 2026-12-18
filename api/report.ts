export const config = {
  maxDuration: 15,
};

interface ReportPayload {
  type?: 'bug' | 'suggestion';
  author?: string;
  message?: string;
  context?: string;
  imageDataUrl?: string;
  imageName?: string;
}

function parseImageDataUrl(
  dataUrl: string
): { mime: string; ext: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!match) return null;

  const rawMime = match[1].toLowerCase();
  const mime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
  const buffer = Buffer.from(match[2], 'base64');

  // Keep attachment safely under Discord (8MB) & Vercel body limits (4.5MB)
  if (buffer.byteLength === 0 || buffer.byteLength > 3_500_000) {
    return null;
  }

  const bytes = new Uint8Array(new ArrayBuffer(buffer.byteLength));
  bytes.set(buffer);
  return { mime, ext, bytes };
}

export async function POST(request: Request): Promise<Response> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return Response.json(
      { error: 'Webhook do Discord não configurado no servidor (DISCORD_WEBHOOK_URL).' },
      { status: 503 }
    );
  }

  let body: ReportPayload;
  try {
    body = (await request.json()) as ReportPayload;
  } catch {
    return Response.json({ error: 'Corpo da requisição inválido.' }, { status: 400 });
  }

  const message = String(body.message ?? '').trim().slice(0, 1800);
  if (!message) {
    return Response.json({ error: 'Escreva sua mensagem antes de enviar.' }, { status: 400 });
  }

  const author = String(body.author ?? '').trim().slice(0, 40) || 'Jogador Anônimo';
  const contextText = String(body.context ?? '').trim().slice(0, 300) || 'Não informado';

  const embed: Record<string, unknown> = {
    title: '📣 Bug / Sugestão — SUIKATSU!',
    color: 0xffd23f,
    description: message,
    fields: [
      { name: 'Jogador', value: author, inline: true },
      { name: 'Contexto', value: contextText, inline: true },
    ],
    timestamp: new Date().toISOString(),
  };

  const formData = new FormData();
  const parsedImage = body.imageDataUrl ? parseImageDataUrl(body.imageDataUrl) : null;

  if (body.imageDataUrl && !parsedImage) {
    return Response.json(
      { error: 'Imagem inválida ou muito grande (máx. 3,5 MB após compressão).' },
      { status: 400 }
    );
  }

  if (parsedImage) {
    const safeFileName = `print-suikatsu.${parsedImage.ext}`;
    embed.image = { url: `attachment://${safeFileName}` };
    const blob = new Blob([parsedImage.bytes], { type: parsedImage.mime });
    formData.append('files[0]', blob, safeFileName);
  }

  formData.append(
    'payload_json',
    JSON.stringify({
      username: 'Suikatsu Reports',
      embeds: [embed],
    })
  );

  try {
    const discordRes = await fetch(webhookUrl, {
      method: 'POST',
      body: formData,
    });

    if (!discordRes.ok) {
      const errText = await discordRes.text().catch(() => '');
      return Response.json(
        { error: `Discord recusou o envio (${discordRes.status}). ${errText.slice(0, 120)}` },
        { status: 502 }
      );
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Falha de rede ao enviar para o Discord.' }, { status: 502 });
  }
}
