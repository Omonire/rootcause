let app;
let loadError = null;
try {
  app = (await import('../server/app.ts')).default;
} catch (e) {
  loadError = e instanceof Error ? e.message : String(e);
  console.error('LOAD_ERROR', loadError);
}

export default function handler(req, res) {
  if (loadError) {
    res.status(500).json({ loadError });
    return;
  }
  return app(req, res);
}
