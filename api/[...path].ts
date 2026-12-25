/**
 * Vercel serverless entry point.
 * Keep this as a static TypeScript import with an explicit extension so the
 * Vercel function bundler includes the complete Express application graph.
 */
import type { Request, Response } from 'express';
import app from '../server/app.ts';

export default function handler(req: Request, res: Response): void {
  app(req, res);
}
