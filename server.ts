import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta (@google/genai 3.x defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_MODEL = 'gemini-3.8-flash-tts';

// Simple bounded in-memory cache so repeated lines play instantly.
const MAX_CACHE_ENTRIES = 64;
const audioCache = new Map<string, string>();

const MOOD_STYLES: Record<string, string> = {
  gift:
    'Excited, ecstatic, playful talking Amazon green parrot speaking energetic Turkish. Bright, slightly raspy mischievous bird-like tone, smiling comedic energy, crisp joyful delivery, never robotic or flat.',
  roast:
    'Cheeky, witty, sarcastic talking Amazon green parrot speaking lively Turkish. Slightly raspy bright character voice, playful teasing attitude, punchy comedic timing, natural expressive intonation, never robotic.',
  join:
    'Playful, welcoming yet slightly cheeky talking Amazon green parrot speaking energetic Turkish. Curious, bright, slightly raspy bird-like character voice, warm teasing friendliness, never robotic.',
  talk:
    'Chatty, lively, expressive talking Amazon green parrot speaking natural Turkish. Bright, slightly high-pitched cute mischievous voice with subtle bird-like rasp and bounce, never robotic.',
};

function getCacheKey(text: string, mood: string): string {
  return `${mood}::${text.trim().toLocaleLowerCase('tr-TR')}`;
}

function setCache(key: string, base64Wav: string): void {
  if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, base64Wav);
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.post('/api/tts', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Ses servisi anahtarı ayarlı değil. Lütfen Settings > Secrets panelinden kontrol edin.',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const rawMood = typeof req.body?.mood === 'string' ? req.body.mood : 'talk';

    if (!rawText) {
      res.status(400).json({ error: 'Okunacak metin boş olamaz.' });
      return;
    }

    const text = rawText.slice(0, 260);
    const mood = rawMood in MOOD_STYLES ? rawMood : 'talk';
    const cacheKey = getCacheKey(text, mood);

    const cached = audioCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: MOOD_STYLES[mood],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'tr-TR',
            voice: 'Puck',
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      res.status(502).json({ error: 'Ses üretilemedi. Tekrar deneyin.' });
      return;
    }

    setCache(cacheKey, audioData);
    res.json({ audioBase64: audioData, mimeType: 'audio/wav', cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Bilinmeyen ses servisi hatası';
    console.error('[api/tts error]', message);
    const isQuota = message.includes('429') || message.includes('RESOURCE_EXHAUSTED');
    res.status(isQuota ? 429 : 502).json({
      error: isQuota
        ? 'Ses kotası doldu. Biraz bekleyip tekrar deneyin.'
        : 'Papağan sesi oluşturulurken bir sorun oluştu.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nane server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
