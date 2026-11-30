import express from 'express';
import { DEPARTMENTS, FACILITY_CATEGORIES, PRIORITIES } from './store/db.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

export function createApiRouter() {
  const api = express.Router();

  api.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  api.use(express.json({ limit: '2mb' }));

  api.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: 'Atria FacilityCare API',
      institution: 'Atria Institute of Technology, Bengaluru'
    });
  });

  api.get('/meta', (_req, res) => {
    res.json({
      success: true,
      departments: DEPARTMENTS,
      categories: FACILITY_CATEGORIES,
      priorities: PRIORITIES
    });
  });

  api.use('/auth', authRoutes);
  api.use('/admin', adminRoutes);
  api.use('/tickets', ticketRoutes);
  api.use('/analytics', analyticsRoutes);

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
