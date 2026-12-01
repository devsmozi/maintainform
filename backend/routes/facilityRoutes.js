import { Router } from 'express';
import {
  listSchedules,
  createSchedule,
  triggerSchedule,
  deleteSchedule
} from '../controllers/facilityController.js';
import { requireAuth, requireRoles, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRoles('FACILITY_SUPERVISOR', 'ADMIN'));

router.get('/schedules', asyncHandler(listSchedules));
router.post('/schedules', asyncHandler(createSchedule));
router.post('/schedules/:id/trigger', asyncHandler(triggerSchedule));
router.delete('/schedules/:id', asyncHandler(deleteSchedule));

export default router;
