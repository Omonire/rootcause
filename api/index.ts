let appPromise: Promise<any> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = import('../server/app.ts')
      .then((m) => m.default)
      .catch((e) => {
        console.error('LOAD_ERROR', e instanceof Error ? e.message : e);
        throw e;
      });
  }
  return appPromise;
}

export default async function handler(req: any, res: any) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('HANDLER_ERROR', msg);
    if (!res.headersSent) res.status(500).json({ loadError: msg });
  }
}
