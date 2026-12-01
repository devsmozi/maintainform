import { Router } from 'express';
import { getSettings, updateSettings, resetSettings } from '../controllers/settingsController.js';
import { requireAuth, requireRoles, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.get('/', asyncHandler(getSettings));
router.patch('/', requireAuth, requireRoles('ADMIN'), asyncHandler(updateSettings));
router.post('/reset', requireAuth, requireRoles('ADMIN'), asyncHandler(resetSettings));

export default router;
