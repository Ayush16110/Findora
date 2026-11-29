import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import claimRoutes from './claim.routes.js';
import healthRoutes from './health.routes.js';
import itemRoutes from './item.routes.js';
import matchRoutes from './match.routes.js';
import searchRoutes from './search.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/items', itemRoutes);
router.use('/search', searchRoutes);
router.use('/matches', matchRoutes);
router.use('/claims', claimRoutes);
router.use('/admin', adminRoutes);

export default router;
