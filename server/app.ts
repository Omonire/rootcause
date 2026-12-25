/**
 * Express application for the Rootcause API.
 *
 * The app is exported without listening, so the same instance runs as a
 * Vercel serverless function and as a local Node server. Security defaults:
 * strict HTTP headers, a JSON body size limit, rate limits per IP, input
 * validation with Zod, and error responses that never leak stack traces.
 */

import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import {
  UnknownTopicError,
  evaluateDiagnostic,
  getClosure,
  getDiagnosticQuestions,
  getTopic,
  type DiagnosticResult,
} from '../src/shared/engine.ts';
import { TOPICS } from '../src/shared/content.ts';
import { createStore, isUuid } from './store.ts';
import { aiConfigured, hintForSkill } from './ai.ts';

const store = createStore(process.env.DATABASE_URL);

/** Build the Express app. Exported for tests and for the serverless entry. */
export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          workerSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );
  app.use(express.json({ limit: '32kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many requests. Try again in a minute.' } },
  });
  const writeLimiter = rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many requests. Try again in a minute.' } },
  });
  app.use('/api', apiLimiter);

  // ---- Schemas -----------------------------------------------------------

  const topicSchema = z.object({ topicId: z.string().trim().min(1).max(64) });
  const evaluateSchema = z.object({
    topicId: z.string().trim().min(1).max(64),
    answers: z
      .array(
        z.object({
          questionId: z.string().trim().min(1).max(64),
          selectedIndex: z.number().int().min(0).max(9),
        }),
      )
      .max(30),
  });
  const hintSchema = z.object({
    topicId: z.string().trim().min(1).max(64),
    skillId: z.string().trim().min(1).max(64),
  });

  /** Send a small, consistent error body. */
  const fail = (res: Response, status: number, code: string, message: string): void => {
    res.status(status).json({ error: { code, message } });
  };

  // ---- Routes ------------------------------------------------------------

  app.get('/api/health', async (_req: Request, res: Response) => {
    const database = await store.check();
    res.status(database ? 200 : 503).json({
      ok: database,
      storage: store.kind,
      database: database ? 'connected' : 'unavailable',
      ai: aiConfigured(),
    });
  });

  app.get('/api/topics', (_req: Request, res: Response) => {
    const topics = TOPICS.map((topic) => ({
      id: topic.id,
      name: topic.name,
      subject: topic.subject,
      blurb: topic.blurb,
      grade: topic.grade,
      skillCount: getClosure(topic.id).length,
      questionCount: getDiagnosticQuestions(topic.id).length,
    }));
    res.json({ topics });
  });

  app.post('/api/diagnostics/start', writeLimiter, (req: Request, res: Response) => {
    const parsed = topicSchema.safeParse(req.body);
    if (!parsed.success) {
      fail(res, 400, 'invalid_input', 'A valid topicId is required.');
      return;
    }
    try {
      const topic = getTopic(parsed.data.topicId);
      const questions = getDiagnosticQuestions(topic.id).map((question) => ({
        id: question.id,
        prompt: question.prompt,
        options: question.options,
      }));
      // Correct answers and skill labels stay on the server.
      res.json({ topicId: topic.id, topicName: topic.name, questions });
    } catch (error) {
      if (error instanceof UnknownTopicError) {
        fail(res, 404, 'unknown_topic', 'That topic does not exist.');
        return;
      }
      throw error;
    }
  });

  app.post('/api/diagnostics/evaluate', writeLimiter, async (req: Request, res: Response) => {
    const parsed = evaluateSchema.safeParse(req.body);
    if (!parsed.success) {
      fail(res, 400, 'invalid_input', 'topicId and an answers array are required.');
      return;
    }
    try {
      const { topicId, answers } = parsed.data;
      const allowed = new Set(getDiagnosticQuestions(topicId).map((question) => question.id));
      const seen = new Set<string>();
      const clean = answers.filter((answer) => {
        if (!allowed.has(answer.questionId) || seen.has(answer.questionId)) return false;
        seen.add(answer.questionId);
        return true;
      });
      const result: DiagnosticResult = evaluateDiagnostic(topicId, clean);
      const shareId = await store.save(result);
      res.json({ result, shareId });
    } catch (error) {
      if (error instanceof UnknownTopicError) {
        fail(res, 404, 'unknown_topic', 'That topic does not exist.');
        return;
      }
      throw error;
    }
  });

  app.get('/api/results/:id', async (req: Request, res: Response) => {
    const raw = req.params.id;
    const id = typeof raw === 'string' ? raw : '';
    if (!isUuid(id)) {
      fail(res, 400, 'invalid_id', 'Result id must be a UUID.');
      return;
    }
    const stored = await store.get(id);
    if (!stored) {
      fail(res, 404, 'not_found', 'That result does not exist or has expired.');
      return;
    }
    res.json({ result: stored.result, createdAt: stored.createdAt });
  });

  app.post('/api/hints', writeLimiter, async (req: Request, res: Response) => {
    const parsed = hintSchema.safeParse(req.body);
    if (!parsed.success) {
      fail(res, 400, 'invalid_input', 'topicId and skillId are required.');
      return;
    }
    try {
      const { topicId, skillId } = parsed.data;
      getTopic(topicId);
      if (!getClosure(topicId).includes(skillId)) {
        fail(res, 400, 'invalid_skill', 'That skill is not part of this topic.');
        return;
      }
      const hint = await hintForSkill(skillId);
      res.json(hint);
    } catch (error) {
      if (error instanceof UnknownTopicError) {
        fail(res, 404, 'unknown_topic', 'That topic does not exist.');
        return;
      }
      throw error;
    }
  });

  // Unknown API routes return JSON, not the SPA shell.
  app.use('/api', (_req: Request, res: Response) => {
    fail(res, 404, 'not_found', 'Unknown API route.');
  });

  // Central error handler. Log the detail, return a generic message.
  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof SyntaxError && 'status' in error && (error as { status?: number }).status === 400) {
      fail(res, 400, 'invalid_json', 'Request body is not valid JSON.');
      return;
    }
    console.error('[api] unhandled error', req.method, req.path, error instanceof Error ? error.message : error);
    fail(res, 500, 'internal_error', 'Something went wrong. Please try again.');
  });

  return app;
}

const app = createApp();
export default app;
