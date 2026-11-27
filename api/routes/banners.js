import { Router } from 'express';
import { bannersController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateBodyFields } from '../validators.js';

const router = Router();

router.get('/', bannersController.list);
router.get('/all', protect, hasPermission('manageBanners'), bannersController.listAll);
router.post(
    '/',
    protect,
    hasPermission('manageBanners'),
    validateBodyFields(['image_url'], 'A imagem do banner é obrigatória.'),
    bannersController.create,
);
router.put(
    '/:id',
    protect,
    hasPermission('manageBanners'),
    validateBodyFields(['image_url'], 'A imagem do banner é obrigatória.'),
    bannersController.update,
);
router.delete('/:id', protect, hasPermission('manageBanners'), bannersController.delete);

export default router;
