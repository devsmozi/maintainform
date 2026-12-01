import { Router } from 'express';
import {
  listTickets,
  createTicket,
  hodDecision,
  hodBulkApprove,
  principalDecision,
  facilityStatusUpdate,
  verifyTicketResolution,
  accountsDisbursementUpdate,
  deleteTicket
} from '../controllers/ticketController.js';
import { requireAuth, requireRoles, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listTickets));
router.post('/', requireRoles('STAFF', 'PRINCIPAL', 'ADMIN'), asyncHandler(createTicket));
router.post('/hod-bulk-approve', requireRoles('HOD', 'ADMIN'), asyncHandler(hodBulkApprove));
router.patch('/:id/hod-decision', requireRoles('HOD', 'ADMIN'), asyncHandler(hodDecision));
router.patch('/:id/principal-decision', requireRoles('PRINCIPAL', 'ADMIN'), asyncHandler(principalDecision));
router.patch('/:id/facility-status', requireRoles('FACILITY_SUPERVISOR', 'ADMIN'), asyncHandler(facilityStatusUpdate));
router.patch('/:id/verify', requireRoles('STAFF', 'PRINCIPAL', 'ADMIN'), asyncHandler(verifyTicketResolution));
router.patch(
  '/:id/accounts-disbursement',
  requireRoles('ACCOUNTS', 'PRINCIPAL', 'ADMIN'),
  asyncHandler(accountsDisbursementUpdate)
);
router.delete('/:id', requireRoles('STAFF', 'ADMIN'), asyncHandler(deleteTicket));

export default router;
