/**
 * Vercel serverless entry point.
 * Import the Express app statically so Vercel bundles the TypeScript
 * dependency graph into the function instead of leaving a runtime .ts import.
 */
import type { Request, Response } from 'express';
import app from '../server/app';

export default function handler(req: Request, res: Response): void {
  app(req, res);
}
