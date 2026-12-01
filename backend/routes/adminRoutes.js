import { Router } from 'express';
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listAuditLogs,
  exportSnapshot
} from '../controllers/adminController.js';
import { requireAuth, requireRoles, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRoles('ADMIN'));

router.get('/users', asyncHandler(listUsers));
router.post('/users', asyncHandler(createUser));
router.patch('/users/:employeeId', asyncHandler(updateUser));
router.delete('/users/:employeeId', asyncHandler(deleteUser));
router.get('/audit-logs', asyncHandler(listAuditLogs));
router.get('/snapshot', asyncHandler(exportSnapshot));

export default router;
