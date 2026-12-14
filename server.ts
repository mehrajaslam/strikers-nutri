import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

function getGeminiClient() {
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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/scan-food', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType, description } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      description?: string;
    };

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (imageBase64 && typeof imageBase64 === 'string') {
      const safeMime = mimeType && allowedMimes.includes(mimeType) ? mimeType : 'image/jpeg';
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      if (cleanBase64.length > 10_000_000) {
        res.status(400).json({ error: 'Image payload is too large. Please choose a smaller photo.' });
        return;
      }
      parts.push({
        inlineData: {
          mimeType: safeMime,
          data: cleanBase64,
        },
      });
    }

    const textPrompt =
      description && typeof description === 'string' && description.trim().length > 0
        ? `Analyze this meal for a competitive Taekwondo athlete: "${description.trim().slice(0, 300)}". Estimate realistic single-serving nutrition.`
        : 'Identify the food or meal in this photo and estimate single-serving nutrition for a competitive Taekwondo athlete.';

    if (parts.length === 0 && (!description || !description.trim())) {
      res.status(400).json({ error: 'Provide a food photo or a short meal description to scan.' });
      return;
    }

    parts.push({ text: textPrompt });

    let response;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction:
              'You are a sports nutrition analyst for Taekwondo fighters. Return realistic single-serving macros (calories, carbs, fat, protein in grams), a concise food name (2-5 words), a confidence match percentage (75-99), a short 1-sentence fueling note (max 110 chars), and timingCategory ("pre" or "post").',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                foodName: { type: Type.STRING },
                confidence: { type: Type.INTEGER },
                calories: { type: Type.INTEGER },
                carbs: { type: Type.INTEGER },
                fat: { type: Type.INTEGER },
                protein: { type: Type.INTEGER },
                description: { type: Type.STRING },
                timingCategory: { type: Type.STRING },
              },
              required: [
                'foodName',
                'confidence',
                'calories',
                'carbs',
                'fat',
                'protein',
                'description',
                'timingCategory',
              ],
            },
          },
        });
        break;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('overloaded') ||
          msg.includes('500') ||
          msg.includes('ECONNRESET');
        if (!isTransient || attempt === 2) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }

    if (!response) {
      throw lastError ?? new Error('No response from Gemini.');
    }

    const rawText = (response.text ?? '{}')
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(rawText) as {
      foodName?: string;
      confidence?: number;
      calories?: number;
      carbs?: number;
      fat?: number;
      protein?: number;
      description?: string;
      timingCategory?: string;
    };

    res.json({
      foodName: String(parsed.foodName || 'Scanned Meal').slice(0, 80),
      confidence: Math.min(99, Math.max(70, Math.round(Number(parsed.confidence) || 92))),
      calories: Math.min(3500, Math.max(20, Math.round(Number(parsed.calories) || 480))),
      carbs: Math.min(500, Math.max(0, Math.round(Number(parsed.carbs) || 48))),
      fat: Math.min(200, Math.max(0, Math.round(Number(parsed.fat) || 14))),
      protein: Math.min(250, Math.max(0, Math.round(Number(parsed.protein) || 34))),
      description: String(parsed.description || 'Balanced athlete fueling meal.').slice(0, 160),
      timingCategory: parsed.timingCategory === 'pre' ? 'pre' : 'post',
    });
  } catch (error) {
    let message = error instanceof Error ? error.message : 'Failed to analyze food.';
    try {
      const parsedErr = JSON.parse(message) as { error?: { message?: string; code?: number } };
      if (parsedErr.error?.message) {
        message = parsedErr.error.message;
      }
    } catch {
      // Keep plain message
    }
    const status =
      message.includes('PERMISSION_DENIED') || message.includes('403')
        ? 403
        : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : message.includes('UNAVAILABLE') || message.includes('503') || message.includes('high demand')
            ? 503
            : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Strikers Nutrition server listening on port ${PORT}`);
  });
}

startServer();
