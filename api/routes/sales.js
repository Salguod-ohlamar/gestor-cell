import { Router } from 'express';
import { salesController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { AppError } from '../errors.js';
import { validateRequest } from '../validators.js';

const router = Router();

router.get('/', protect, hasPermission('viewSalesHistory'), salesController.list);
router.post(
    '/',
    protect,
    hasPermission('createSale'),
    validateRequest(req => {
        const { items } = req.body || {};
        if (!items || items.length === 0) throw new AppError(400, 'O carrinho não pode estar vazio.');
    }),
    salesController.create,
);

export default router;
