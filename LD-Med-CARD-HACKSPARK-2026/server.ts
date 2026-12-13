import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase, getDatabaseEngine } from './server/src/config/database.ts';
import { seedSyntheticDemoData } from './server/src/seed/seedData.ts';
import { sanitizeInput, securityHeaders } from './server/src/middleware/security.ts';
import authRoutes from './server/src/routes/authRoutes.ts';
import patientRoutes from './server/src/routes/patientRoutes.ts';
import doctorRoutes from './server/src/routes/doctorRoutes.ts';
import hospitalRoutes from './server/src/routes/hospitalRoutes.ts';
import clinicalRoutes from './server/src/routes/clinicalRoutes.ts';
import adminRoutes from './server/src/routes/adminRoutes.ts';
import aiRoutes from './server/src/routes/aiRoutes.ts';

export async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers & strict origin CORS (no wildcard on authenticated routes)
  app.use(securityHeaders);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = new Set([
      process.env.APP_URL,
      process.env.CORS_ORIGIN,
      'http://localhost:3000',
      'http://localhost:5173',
      'http://127.0.0.1:3000',
      'http://localhost:8081', // Expo Metro bundler
    ].filter(Boolean));

    const requestHostOrigin = `${req.protocol}://${req.get('host')}`;
    if (origin && (allowedOrigins.has(origin) || origin === requestHostOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeInput);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      service: 'LD Med-CARD API (Lifetime Digital Med Cards)',
      status: 'ok',
      databaseEngine: getDatabaseEngine(),
      timestamp: new Date().toISOString(),
    });
  });

  // Mount REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/doctors', doctorRoutes);
  app.use('/api/hospitals', hospitalRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api', clinicalRoutes);
  app.use('/api', adminRoutes);

  // API 404 handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err?.status || 500;
    res.status(status).json({ error: err?.message || 'An unexpected server error occurred.' });
  });

  return app;
}

async function startServer() {
  const { engine } = await connectDatabase();
  const seedResult = await seedSyntheticDemoData(false);
  console.log(`[LD Med-CARD] Database ready (${engine}). ${seedResult.message}`);

  const app = await createApp();
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[LD Med-CARD] Full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

// Only start HTTP listener when executed directly (not when imported by test suite)
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(process.cwd(), 'server.ts');
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('[LD Med-CARD] Fatal startup error:', err);
    process.exit(1);
  });
}
