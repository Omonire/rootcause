/**
 * Vercel serverless entry point.
 *
 * Load the Express app inside the handler so initialization failures are
 * returned as structured API errors instead of opaque platform 500s.
 */
import type { Request, Response } from 'express';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const { default: app } = await import('../server/app.ts');
    app(req, res);
  } catch (error) {
    const name = error instanceof Error ? error.name : 'UnknownError';
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = message
      .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, '[redacted database URL]')
      .replace(/(?:sk|rk|pk)-[A-Za-z0-9_-]{12,}/g, '[redacted key]')
      .slice(0, 240);
    console.error('[api] initialization failed', name, safeMessage);
    if (!res.headersSent) {
      res.status(500).json({
        error: {
          code: 'api_initialization_failed',
          message: 'The diagnostic service could not start. Please retry shortly.',
        },
        diagnostic: { type: name, detail: safeMessage },
      });
    }
  }
}
