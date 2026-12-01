import { Router } from 'express';
import { getSettings, updateSettings, resetSettings } from '../controllers/settingsController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', getSettings);
router.patch('/', requireAuth, requireRoles('ADMIN'), updateSettings);
router.post('/reset', requireAuth, requireRoles('ADMIN'), resetSettings);

export default router;
