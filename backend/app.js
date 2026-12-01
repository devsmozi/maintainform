import express from 'express';
import { PRIORITIES, publicSettingsView, readStore } from './store/db.js';
import { getDatabaseMode } from './config/database.js';
import { asyncHandler } from './middleware/auth.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import facilityRoutes from './routes/facilityRoutes.js';
import contactsRoutes from './routes/contactsRoutes.js';

export function createApiRouter() {
  const api = express.Router();

  api.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  api.use(express.json({ limit: '2mb' }));

  api.get(
    '/health',
    asyncHandler(async (_req, res) => {
      const { settings } = await readStore();
      res.json({
        success: true,
        service: `${settings.portalName} API`,
        institution: settings.institutionName,
        database: getDatabaseMode()
      });
    })
  );

  api.get(
    '/meta',
    asyncHandler(async (_req, res) => {
      const store = await readStore();
      res.json({
        success: true,
        departments: store.settings.departments,
        categories: store.settings.categories,
        technicians: store.settings.technicians,
        priorities: PRIORITIES,
        settings: publicSettingsView(store)
      });
    })
  );

  api.use('/auth', authRoutes);
  api.use('/admin', adminRoutes);
  api.use('/tickets', ticketRoutes);
  api.use('/analytics', analyticsRoutes);
  api.use('/settings', settingsRoutes);
  api.use('/facility', facilityRoutes);
  api.use('/contacts', contactsRoutes);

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
