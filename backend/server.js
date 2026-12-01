import 'dotenv/config';
import express from 'express';
import { initDatabase } from './config/database.js';
import { createApiRouter } from './app.js';

const PORT = Number(process.env.PORT) || 5000;
const ALLOWED_ORIGIN = String(process.env.FRONTEND_ORIGIN || '').trim();

async function startBackendServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  if (ALLOWED_ORIGIN) {
    app.use('/api', (req, res, next) => {
      const reqOrigin = req.headers.origin;
      if (reqOrigin && reqOrigin === ALLOWED_ORIGIN) {
        res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
      }
      return next();
    });
  }

  app.use('/api', createApiRouter());

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'Atria FacilityCare Backend API',
      healthEndpoint: '/api/health'
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atria FacilityCare Backend API running at http://localhost:${PORT}`);
  });
}

startBackendServer().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
