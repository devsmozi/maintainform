import { Router } from 'express';
import {
  listTickets,
  createTicket,
  hodDecision,
  principalDecision,
  facilityStatusUpdate,
  deleteTicket
} from '../controllers/ticketController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listTickets);
router.post('/', requireRoles('STAFF', 'PRINCIPAL', 'ADMIN'), createTicket);
router.patch('/:id/hod-decision', requireRoles('HOD', 'ADMIN'), hodDecision);
router.patch('/:id/principal-decision', requireRoles('PRINCIPAL', 'ADMIN'), principalDecision);
router.patch('/:id/facility-status', requireRoles('FACILITY_SUPERVISOR', 'ADMIN'), facilityStatusUpdate);
router.delete('/:id', requireRoles('STAFF', 'ADMIN'), deleteTicket);

export default router;
