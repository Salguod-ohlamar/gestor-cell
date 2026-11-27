import { Router } from 'express';
import { productsController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateBodyFields } from '../validators.js';

const router = Router();

router.get('/internal', protect, hasPermission('viewProducts'), productsController.internalList);
router.get('/', productsController.list);
router.get('/search', protect, hasPermission('viewProducts'), productsController.search);
router.post(
    '/',
    protect,
    hasPermission('viewProducts'),
    hasPermission('addProduct'),
    validateBodyFields(['nome', 'categoria', 'emEstoque', 'preco', 'precoFinal'], 'Campos obrigatórios estão faltando.'),
    productsController.create,
);
router.put('/:id', protect, hasPermission('viewProducts'), hasPermission('editProduct'), productsController.update);
router.delete('/:id', protect, hasPermission('deleteProduct'), productsController.delete);

export default router;
