import { Router } from 'express';
import authRoutes from './auth.routes.js';
import claimRoutes from './claim.routes.js';
import healthRoutes from './health.routes.js';
import itemRoutes from './item.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/items', itemRoutes);
router.use('/claims', claimRoutes);

export default router;
