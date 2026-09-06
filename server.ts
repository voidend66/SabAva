import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { router as apiRouter } from './server/routes.js';
import { getDb } from './server/db.js';
import { getStoragePaths } from './server/storage.js';

// Safe resolution of filename and directory name for both ESM (dev) and CJS (production build)
const currentFilename = typeof import.meta?.url === 'string'
  ? fileURLToPath(import.meta.url)
  : (typeof __filename !== 'undefined' ? __filename : process.cwd());

const currentDirname = typeof __dirname !== 'undefined'
  ? __dirname
  : path.dirname(currentFilename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // JSON & URL-encoded body parser
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Initialize SQLite Database and Storage directories
  try {
    await getDb();
    const paths = await getStoragePaths();
    console.log(`[Sabava Server] SQLite Database & Storage initialized.`);
    console.log(`[Sabava Server] Storage root: ${paths.root}`);
  } catch (err) {
    console.error('[Sabava Server] Init error:', err);
  }

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Sabava Kids Audiobooks Server',
      timestamp: new Date().toISOString(),
      server_port: process.env.PORT || '8081'
    });
  });

  // API Routes
  app.use('/api', apiRouter);

  // Vite middleware for development vs Static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Sabava Server] Running on http://0.0.0.0:${PORT}`);
    console.log(`[Sabava Server] Configured standalone port: 8081`);
  });
}

startServer();
