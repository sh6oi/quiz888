import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

interface GeneratedQuestion {
  id: number;
  groupName?: string;
  topic: string;
  difficulty: 'Simple' | 'Medium';
  question: string;
  options: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  correctAnswer: 'a' | 'b' | 'c' | 'd';
}

function normalizeOptionKey(val: unknown): 'a' | 'b' | 'c' | 'd' | null {
  if (typeof val !== 'string') return null;
  const lower = val.trim().toLowerCase();
  if (lower === 'a' || lower === 'b' || lower === 'c' || lower === 'd') {
    return lower;
  }
  return null;
}

function sanitizeQuestions(raw: unknown): GeneratedQuestion[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: GeneratedQuestion[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const question =
      typeof item.question === 'string' ? item.question.trim() : '';
    const opts = item.options as Record<string, unknown> | undefined;
    const optA = opts?.a ?? opts?.A;
    const optB = opts?.b ?? opts?.B;
    const optC = opts?.c ?? opts?.C;
    const optD = opts?.d ?? opts?.D;
    const correct = normalizeOptionKey(item.correctAnswer);
    if (
      !question ||
      !opts ||
      typeof optA !== 'string' ||
      typeof optB !== 'string' ||
      typeof optC !== 'string' ||
      typeof optD !== 'string' ||
      !correct
    ) {
      continue;
    }
    const difficulty =
      item.difficulty === 'Medium' ? 'Medium' : 'Simple';
    const topic =
      typeof item.topic === 'string' && item.topic.trim()
        ? item.topic.trim().slice(0, 48)
        : 'Lecture Topic';

    cleaned.push({
      id: cleaned.length + 1,
      topic,
      difficulty,
      question,
      options: {
        a: optA.trim(),
        b: optB.trim(),
        c: optC.trim(),
        d: optD.trim(),
      },
      correctAnswer: correct,
    });
  }
  return cleaned.slice(0, 40);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post(
    '/api/generate-questions',
    async (req: Request, res: Response): Promise<void> => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is missing. Please configure it in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        lectureText?: unknown;
        fileBase64?: unknown;
        mimeType?: unknown;
        fileName?: unknown;
      };

      const lectureText =
        typeof body?.lectureText === 'string' ? body.lectureText.trim() : '';
      const fileBase64 =
        typeof body?.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      const mimeType =
        typeof body?.mimeType === 'string' ? body.mimeType.trim() : '';
      const fileName =
        typeof body?.fileName === 'string'
          ? body.fileName.trim().slice(0, 120)
          : 'Uploaded Lecture';

      if (!lectureText && !fileBase64) {
        res.status(400).json({
          error: 'Please upload a lecture file or paste lecture text first.',
        });
        return;
      }

      if (fileBase64 && !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error:
            'Unsupported file format. Please upload PDF, TXT, MD, PNG, JPG, or WEBP.',
        });
        return;
      }

      if (fileBase64 && fileBase64.length > 22_000_000) {
        res.status(400).json({
          error: 'Uploaded file is too large (max ~15 MB).',
        });
        return;
      }

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const promptInstruction = [
          'Generate EXACTLY 40 multiple-choice questions (MCQs) in English strictly and verbatim from the provided lecture content.',
          'Rules:',
          '1. Every question stem, terminology, and correct answer MUST come directly from the exact wording and facts present in the uploaded lecture—do NOT invent outside facts or external commentary.',
          '2. Difficulty must range from Simple to Medium (roughly half Simple, half Medium).',
          '3. Phrase each question creatively and clearly while remaining strictly faithful to the lecture text.',
          '4. Each question must have 4 distinct options (A, B, C, D) and exactly 1 correctAnswer.',
          '5. Distribute correctAnswer evenly across A, B, C, and D (roughly 10 each).',
          '6. Return ONLY the JSON array matching the schema—no extra prose.',
        ].join('\n');

        const parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        > = [];

        if (fileBase64) {
          if (
            mimeType === 'text/plain' ||
            mimeType === 'text/markdown' ||
            mimeType === 'text/csv'
          ) {
            const decodedText = Buffer.from(fileBase64, 'base64').toString(
              'utf8'
            );
            parts.push({
              text: `${promptInstruction}\n\nLECTURE CONTENT:\n${decodedText.slice(0, 120_000)}`,
            });
          } else {
            parts.push({
              inlineData: {
                mimeType,
                data: fileBase64,
              },
            });
            parts.push({ text: promptInstruction });
          }
        } else {
          parts.push({
            text: `${promptInstruction}\n\nLECTURE CONTENT:\n${lectureText.slice(0, 120_000)}`,
          });
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  topic: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.OBJECT,
                    properties: {
                      A: { type: Type.STRING },
                      B: { type: Type.STRING },
                      C: { type: Type.STRING },
                      D: { type: Type.STRING },
                    },
                    required: ['A', 'B', 'C', 'D'],
                  },
                  correctAnswer: { type: Type.STRING },
                },
                required: [
                  'id',
                  'topic',
                  'difficulty',
                  'question',
                  'options',
                  'correctAnswer',
                ],
              },
            },
          },
        });

        const rawText = (response.text ?? '[]').trim();
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          res.status(502).json({
            error: 'Failed to parse structured questions from the lecture.',
          });
          return;
        }

        const questions = sanitizeQuestions(parsed);
        if (questions.length < 10) {
          res.status(422).json({
            error:
              'Could not extract enough questions from the provided content. Please check the file or paste more lecture text.',
          });
          return;
        }

        res.json({
          questions,
          sourceName: fileName || 'Uploaded Lecture',
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error generating questions from lecture.';
        res.status(500).json({ error: message });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
