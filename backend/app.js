import express from 'express';
import { readStore, PRIORITIES } from './store/db.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

export function createApiRouter() {
  const api = express.Router();

  api.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  api.use(express.json({ limit: '2mb' }));

  api.get('/health', (_req, res) => {
    const { settings } = readStore();
    res.json({
      success: true,
      service: `${settings.portalName} API`,
      institution: settings.institutionName
    });
  });

  api.get('/meta', (_req, res) => {
    const { settings } = readStore();
    res.json({
      success: true,
      departments: settings.departments,
      categories: settings.categories,
      priorities: PRIORITIES,
      settings
    });
  });

  api.use('/auth', authRoutes);
  api.use('/admin', adminRoutes);
  api.use('/tickets', ticketRoutes);
  api.use('/analytics', analyticsRoutes);
  api.use('/settings', settingsRoutes);

  api.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.'
    });
  });

  api.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err?.status || 500).json({
      success: false,
      message: 'Internal server error.'
    });
  });

  return api;
}

export default createApiRouter;
