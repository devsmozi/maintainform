import { Router } from 'express';
import { listCampusContacts } from '../controllers/contactsController.js';
import { requireAuth, asyncHandler } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, asyncHandler(listCampusContacts));

export default router;
