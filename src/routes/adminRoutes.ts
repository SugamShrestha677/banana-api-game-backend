import { Router } from 'express';
import { AdminController } from '../controllers/AdminController';
import { requireAuth } from '../middleware/authMiddleware';
import { requireAdmin } from '../middleware/adminMiddleware';

const router = Router();

// Every admin route requires both: authenticated AND admin
router.use(requireAuth);
router.use(requireAdmin);

router.get('/users', AdminController.listUsers);
router.get('/stats', AdminController.getStats);
router.patch('/users/:id', AdminController.updateUser);
router.delete('/users/:id', AdminController.deleteUser);

export default router;