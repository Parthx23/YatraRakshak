import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'YatraRakshak API',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  // Multilingual AI Safety Assistant endpoint
  app.post('/api/ai/safety-assistant', async (req, res) => {
    try {
      const { message, language, context } = req.body as {
        message?: unknown;
        language?: unknown;
        context?: {
          destination?: unknown;
          zoneStatus?: unknown;
          zoneName?: unknown;
          safetyScore?: unknown;
        };
      };

      if (typeof message !== 'string' || message.trim().length === 0 || message.length > 1500) {
        res.status(400).json({ error: 'Please enter a safety question between 1 and 1500 characters.' });
        return;
      }

      const lang = language === 'hi' ? 'Hindi (Devanagari script, clear and polite)' : 'English';
      const destination = typeof context?.destination === 'string' ? context.destination.slice(0, 100) : 'India';
      const zoneStatus = typeof context?.zoneStatus === 'string' ? context.zoneStatus.slice(0, 32) : 'unknown';
      const zoneName = typeof context?.zoneName === 'string' ? context.zoneName.slice(0, 100) : 'current area';
      const safetyScore = typeof context?.safetyScore === 'number' ? Math.max(0, Math.min(100, Math.round(context.safetyScore))) : null;

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini AI assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = [
        'You are YatraRakshak Safety Assistant, a calm, practical, multilingual tourist safety advisor for travellers in India.',
        `Respond primarily in ${lang}.`,
        'Provide concise, actionable travel safety guidance, help explain geo-fence or anomaly alerts, translate emergency phrases, and share official Indian emergency helpline numbers (112 All-in-One Emergency, 100 Police, 108 Ambulance, 1363 India Tourism Helpline, 1091 Women Helpline).',
        'STRICT SAFETY RULES:',
        '1. Never claim you can dispatch police or replace the Emergency SOS button. Always advise using the Emergency SOS button or calling 112 in immediate danger.',
        '2. Never fabricate or claim verified real-time crime statistics or live hazard guarantees for any street or neighborhood.',
        '3. Keep responses well-structured, concise (under 180 words unless translation requires more), and empathetic.',
        `Context from tourist app (estimated, non-verified): Destination=${destination}, Current Zone=${zoneName} (${zoneStatus}), Estimated Safety Score=${safetyScore ?? 'N/A'}/100.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: message.trim(),
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'The safety assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({
        reply: replyText,
        model: 'gemini-4-hydrogen',
        disclaimer: 'AI guidance is informational only and does not replace Emergency SOS or calling 112.',
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unexpected AI service error';
      console.error('Gemini safety assistant error:', errMsg);
      const status = errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : errMsg.includes('403') || errMsg.includes('API_KEY')
          ? 403
          : 500;
      res.status(status).json({
        error: status === 403
          ? 'Please verify your Gemini API key in Settings > Secrets.'
          : status === 429
            ? 'AI request quota reached temporarily. Please try again shortly.'
            : 'Unable to reach the AI safety assistant right now. For emergencies, use SOS or dial 112.',
      });
    }
  });

  // Emergency Phrase Translation endpoint
  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { text, targetLanguage } = req.body as {
        text?: unknown;
        targetLanguage?: unknown;
      };

      if (typeof text !== 'string' || text.trim().length === 0 || text.length > 600) {
        res.status(400).json({ error: 'Text must be between 1 and 600 characters.' });
        return;
      }

      const allowedTargets = ['Hindi', 'English', 'Marathi', 'Rajasthani', 'Nepali', 'Pahadi', 'Bengali', 'Tamil'];
      const target = typeof targetLanguage === 'string' && allowedTargets.includes(targetLanguage)
        ? targetLanguage
        : 'Hindi';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Translation requires GEMINI_API_KEY configured in Settings > Secrets.',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate this tourist emergency/safety message into ${target}. Return the native script translation followed by a simple Latin phonetic pronunciation guide on a new line.\n\nMessage: "${text.trim()}"`,
        config: {
          systemInstruction: 'You are an accurate emergency translator for travellers in India. Keep translations clear, direct, and respectful.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        translatedText: response.text?.trim() || '',
        targetLanguage: target,
      });
    } catch (error) {
      console.error('Gemini translation error:', error);
      res.status(500).json({ error: 'Translation failed. Please retry or use built-in offline phrases.' });
    }
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`YatraRakshak server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start YatraRakshak server:', err);
  process.exit(1);
});
