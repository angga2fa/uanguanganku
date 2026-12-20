import {
  ALLOWED_RECEIPT_MIME_TYPES,
  buildReceiptPrompt,
  normalizeParsedReceipt,
  RECEIPT_RESPONSE_SCHEMA,
  sanitizeCategoryHints,
} from '../../shared/receiptScanner.ts';

interface CloudflareEnv {
  GEMINI_API_KEY?: string;
}

interface CloudflarePagesContext {
  request: Request;
  env: CloudflareEnv;
}

interface GeminiInteractionStep {
  type?: string;
  content?: Array<{ type?: string; text?: string }>;
}

interface GeminiInteractionResponse {
  output_text?: string;
  steps?: GeminiInteractionStep[];
  error?: { message?: string; status?: string; code?: number };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function extractModelOutputText(payload: GeminiInteractionResponse): string {
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (Array.isArray(payload.steps)) {
    const parts: string[] = [];
    for (const step of payload.steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item.type === 'text' && typeof item.text === 'string') {
            parts.push(item.text);
          }
        }
      }
    }
    const joined = parts.join('').trim();
    if (joined) return joined;
  }
  return '';
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: 'POST, OPTIONS',
    },
  });
}

export async function onRequestPost(context: CloudflarePagesContext): Promise<Response> {
  try {
    const apiKey = context.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Fitur scan struk membutuhkan GEMINI_API_KEY di Cloudflare Pages (Settings > Variables and Secrets).',
        },
        503
      );
    }

    const contentLength = Number(context.request.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > 12 * 1024 * 1024) {
      return jsonResponse(
        { error: 'Ukuran gambar terlalu besar. Pilih foto di bawah 6 MB.' },
        413
      );
    }

    let body: {
      imageBase64?: unknown;
      mimeType?: unknown;
      categories?: unknown;
    };
    try {
      body = (await context.request.json()) as {
        imageBase64?: unknown;
        mimeType?: unknown;
        categories?: unknown;
      };
    } catch {
      return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
    }

    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const rawMime =
      typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';
    const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

    if (!rawBase64 || rawBase64.length < 32) {
      return jsonResponse({ error: 'Gambar struk tidak ditemukan atau rusak.' }, 400);
    }

    if (!ALLOWED_RECEIPT_MIME_TYPES.has(normalizedMime)) {
      return jsonResponse({ error: 'Format gambar harus JPG, PNG, atau WEBP.' }, 400);
    }

    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (cleanBase64.length > 8 * 1024 * 1024) {
      return jsonResponse(
        { error: 'Ukuran gambar terlalu besar. Pilih foto di bawah 6 MB.' },
        413
      );
    }

    const categoryHints = sanitizeCategoryHints(body.categories);
    const prompt = buildReceiptPrompt(categoryHints);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35_000);
    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            model: 'gemini-3.5-flash-lite',
            store: false,
            generation_config: {
              thinking_level: 'minimal',
            },
            input: [
              {
                type: 'image',
                mime_type: normalizedMime,
                data: cleanBase64,
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: RECEIPT_RESPONSE_SCHEMA,
            },
          }),
        }
      );
    } catch (fetchErr) {
      if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
        return jsonResponse(
          { error: 'Proses pemindaian terlalu lama. Pastikan koneksi lancar lalu coba lagi.' },
          504
        );
      }
      throw fetchErr;
    } finally {
      clearTimeout(timeoutId);
    }

    const payload = (await geminiRes.json().catch(() => ({}))) as GeminiInteractionResponse;

    if (!geminiRes.ok) {
      const errMsg = payload.error?.message || '';
      if (geminiRes.status === 429 || errMsg.includes('RESOURCE_EXHAUSTED')) {
        return jsonResponse(
          { error: 'Batas permintaan pemindaian sementara penuh. Tunggu sebentar lalu coba lagi.' },
          429
        );
      }
      if (
        geminiRes.status === 401 ||
        geminiRes.status === 403 ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('PERMISSION_DENIED')
      ) {
        return jsonResponse(
          { error: 'API key Gemini tidak valid atau belum aktif. Periksa pengaturan Secrets.' },
          502
        );
      }
      return jsonResponse(
        { error: 'Gagal membaca struk pembelian. Pastikan foto jelas dan coba lagi.' },
        502
      );
    }

    const rawText = extractModelOutputText(payload);
    if (!rawText) {
      return jsonResponse(
        { error: 'Layanan pemindai tidak mengembalikan hasil pembacaan.' },
        502
      );
    }

    const normalized = normalizeParsedReceipt(rawText, categoryHints);
    if (!normalized.ok) {
      return jsonResponse({ error: normalized.error }, normalized.status);
    }

    return jsonResponse(normalized.data, 200);
  } catch {
    return jsonResponse(
      { error: 'Gagal membaca struk pembelian. Pastikan foto jelas dan coba beberapa saat lagi.' },
      500
    );
  }
}
