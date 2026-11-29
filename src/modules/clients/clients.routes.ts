import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { allowRoles, requireAuth } from '../../middleware/auth';
import { createClient, deactivateClient, getClient, listClients, updateClient } from './clients.controller';

const router = Router();
router.use(requireAuth);
router.get('/', listClients);
router.get('/:id', getClient);
router.post('/', allowRoles(UserRole.ADMIN, UserRole.AGENT), createClient);
router.put('/:id', allowRoles(UserRole.ADMIN, UserRole.AGENT), updateClient);
router.patch('/:id/status', allowRoles(UserRole.ADMIN), deactivateClient);
export default router;
