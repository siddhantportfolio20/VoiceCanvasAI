import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import statusRoutes from './routes/statusRoutes.js';
import speechRoutes from './routes/speechRoutes.js';
import textRoutes from './routes/textRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  app.use(express.json({ limit: '12mb' }));

  // Basic security headers for API and HTML responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // API routes
  app.use('/api', statusRoutes);
  app.use('/api/speech', speechRoutes);
  app.use('/api/text', textRoutes);

  // Unknown API routes return JSON 404 instead of falling through to index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (isProduction) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Global error fallback
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload is too large.' });
    }
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Unexpected server error.' });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`VoiceCanvas AI running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VoiceCanvas AI server:', err);
  process.exit(1);
});
