import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ALLOWED_RECEIPT_MIME_TYPES,
  buildReceiptPrompt,
  normalizeParsedReceipt,
  RECEIPT_RESPONSE_SCHEMA,
  sanitizeCategoryHints,
} from './shared/receiptScanner.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const PORT = isProd ? Number(process.env.PORT || 3000) : 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/scan-receipt', async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        categories?: unknown;
      };

      const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/jpeg';
      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

      if (!rawBase64 || rawBase64.length < 32) {
        res.status(400).json({ error: 'Gambar struk tidak ditemukan atau rusak.' });
        return;
      }

      if (!ALLOWED_RECEIPT_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'Format gambar harus JPG, PNG, atau WEBP.' });
        return;
      }

      const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      if (cleanBase64.length > 8 * 1024 * 1024) {
        res.status(413).json({ error: 'Ukuran gambar terlalu besar. Pilih foto di bawah 6 MB.' });
        return;
      }

      const categoryHints = sanitizeCategoryHints(body.categories);
      const prompt = buildReceiptPrompt(categoryHints);

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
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
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Layanan pemindai tidak mengembalikan hasil pembacaan.' });
        return;
      }

      const normalized = normalizeParsedReceipt(rawText, categoryHints);
      if (!normalized.ok) {
        res.status(normalized.status).json({ error: normalized.error });
        return;
      }

      res.json(normalized.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'MISSING_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'Fitur scan struk membutuhkan GEMINI_API_KEY di panel Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Batas permintaan pemindaian sementara penuh. Tunggu sebentar lalu coba lagi.',
        });
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(502).json({
          error: 'API key Gemini tidak valid atau belum aktif. Periksa pengaturan Secrets aplikasi.',
        });
        return;
      }
      console.error('Receipt scan error:', err);
      res.status(500).json({
        error: 'Gagal membaca struk pembelian. Pastikan foto jelas dan coba beberapa saat lagi.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Catatan berjalan di http://0.0.0.0:${PORT}`);
  });
}

void startServer();
