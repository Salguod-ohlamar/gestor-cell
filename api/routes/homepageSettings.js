import { Router } from 'express';
import { homepageSettingsController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { AppError } from '../errors.js';
import { validateRequest } from '../validators.js';

const router = Router();

router.get('/', homepageSettingsController.get);
router.put(
    '/',
    protect,
    hasPermission('manageBanners'),
    validateRequest(req => {
        const value = Number(req.body?.productsPerCategory);
        if (!Number.isInteger(value) || value < 1 || value > 8) {
            throw new AppError(400, 'A quantidade deve estar entre 1 e 8 produtos por categoria.');
        }
    }),
    homepageSettingsController.update,
);

export default router;
