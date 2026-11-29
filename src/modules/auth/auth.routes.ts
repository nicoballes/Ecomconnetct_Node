import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { changePassword, login, me } from './auth.controller';

const router = Router();
router.post('/login', login);
router.get('/me', requireAuth, me);
router.post('/change-password', requireAuth, changePassword);
export default router;
