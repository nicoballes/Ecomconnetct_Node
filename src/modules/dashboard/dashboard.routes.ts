import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { dashboard } from './dashboard.controller';
const router = Router();
router.get('/', requireAuth, dashboard);
export default router;
