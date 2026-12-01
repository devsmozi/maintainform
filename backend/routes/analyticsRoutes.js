import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController.js';
import { requireAuth, requireRoles, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireRoles('PRINCIPAL', 'ADMIN'), asyncHandler(getAnalytics));

export default router;
