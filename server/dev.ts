/**
 * Local production server for Rootcause.
 *
 * Runs the same Express app that Vercel deploys as a function, and also
 * serves the built client from `dist/` with a single-page-app fallback.
 * Start it with `npm run build && npm start`.
 */

import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import app from './app.ts';

const port = Number(process.env.PORT ?? 3003);
const distDir = path.resolve(process.cwd(), 'dist');
const indexFile = path.join(distDir, 'index.html');

if (!fs.existsSync(indexFile)) {
  console.error('dist/index.html is missing. Run `npm run build` first.');
  process.exit(1);
}

app.use(express.static(distDir, { index: false, maxAge: '1h' }));
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  res.sendFile(indexFile);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Rootcause is running on http://localhost:${port}`);
});
