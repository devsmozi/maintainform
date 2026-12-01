import { Router } from 'express';
import {
  registerStaff,
  login,
  openAdminPortal,
  logout,
  getMe,
  updateProfile
} from '../controllers/authController.js';
import { requireAuth, authRateLimit, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.post('/register', authRateLimit, asyncHandler(registerStaff));
router.post('/login', authRateLimit, asyncHandler(login));
router.post('/admin-portal', authRateLimit, asyncHandler(openAdminPortal));
router.post('/logout', asyncHandler(logout));
router.get('/me', requireAuth, asyncHandler(getMe));
router.patch('/profile', requireAuth, asyncHandler(updateProfile));

export default router;
