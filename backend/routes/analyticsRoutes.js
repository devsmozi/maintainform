import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireRoles('PRINCIPAL', 'ADMIN'), getAnalytics);

export default router;
