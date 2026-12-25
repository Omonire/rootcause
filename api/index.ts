/**
 * Vercel serverless entry point.
 *
 * Vercel rewrites every `/api/*` request to this function. Express handles
 * routing inside the app, so this file only re-exports it.
 */

import app from '../server/app.ts';

export default app;
