import { Router } from 'express';
import { usersController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateBodyFields } from '../validators.js';

const router = Router();

router.post(
    '/register',
    protect,
    hasPermission('manageUsers'),
    validateBodyFields(['name', 'email', 'password', 'title'], 'Nome, email, senha e título do cargo são obrigatórios.'),
    usersController.create,
);
router.post('/:id/reset-password', protect, hasPermission('resetUserPassword'), usersController.resetPassword);
router.get('/', protect, hasPermission('manageUsers'), usersController.list);
router.put('/:id', protect, hasPermission('manageUsers'), usersController.update);
router.delete('/:id', protect, hasPermission('manageUsers'), usersController.delete);

export default router;
