import { Router } from 'express';
import {
  registerStaff,
  login,
  openAdminPortal,
  logout,
  getMe,
  updateProfile
} from '../controllers/authController.js';
import { requireAuth, authRateLimit } from '../middleware/auth.js';

const router = Router();

router.post('/register', authRateLimit, registerStaff);
router.post('/login', authRateLimit, login);
router.post('/admin-portal', authRateLimit, openAdminPortal);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.patch('/profile', requireAuth, updateProfile);

export default router;
