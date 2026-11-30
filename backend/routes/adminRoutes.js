import { Router } from 'express';
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser
} from '../controllers/adminController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRoles('ADMIN'));

router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:employeeId', updateUser);
router.delete('/users/:employeeId', deleteUser);

export default router;
