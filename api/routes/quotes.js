import { Router } from 'express';
import { quotesController } from '../controllers.js';
import { hasAnyPermission, hasPermission, protect } from '../authMiddleware.js';
import { validateRequest } from '../validators.js';
import { AppError } from '../errors.js';

const router = Router();

const validatePagination = req => {
    const { limit, offset } = req.query;
    if (limit !== undefined && (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 50)) {
        throw new AppError(400, 'O limite deve estar entre 1 e 50.');
    }
    if (offset !== undefined && (!/^\d+$/.test(offset) || Number(offset) < 0)) {
        throw new AppError(400, 'A página solicitada é inválida.');
    }
};

router.get(
    '/catalog',
    protect,
    hasPermission('createQuote'),
    validateRequest(req => {
        validatePagination(req);
        if (req.query.type && !['all', 'produto', 'servico'].includes(req.query.type)) {
            throw new AppError(400, 'Tipo de item inválido.');
        }
        if (req.query.search && req.query.search.length > 100) {
            throw new AppError(400, 'A busca deve ter no máximo 100 caracteres.');
        }
    }),
    quotesController.catalog,
);
router.get(
    '/',
    protect,
    hasAnyPermission('createQuote', 'viewAllQuotes', 'manageQuotes'),
    validateRequest(req => {
        validatePagination(req);
        if (req.query.search && req.query.search.length > 100) {
            throw new AppError(400, 'A busca deve ter no máximo 100 caracteres.');
        }
        if (req.query.status && !['all', 'issued', 'expired', 'converted'].includes(req.query.status)) {
            throw new AppError(400, 'Status de orçamento inválido.');
        }
    }),
    quotesController.list,
);
router.post(
    '/',
    protect,
    hasPermission('createQuote'),
    quotesController.create,
);
router.post(
    '/:id/convert',
    protect,
    hasPermission('createSale'),
    validateRequest(req => {
        if (!/^\d+$/.test(req.params.id) || Number(req.params.id) < 1) {
            throw new AppError(400, 'Identificador de orçamento inválido.');
        }
        if (!['Dinheiro', 'Cartão', 'Pix'].includes(req.body?.paymentMethod)) {
            throw new AppError(400, 'Forma de pagamento inválida.');
        }
    }),
    quotesController.convertToSale,
);
router.delete(
    '/:id',
    protect,
    hasPermission('manageQuotes'),
    validateRequest(req => {
        if (!/^\d+$/.test(req.params.id) || Number(req.params.id) < 1) {
            throw new AppError(400, 'Identificador de orçamento inválido.');
        }
    }),
    quotesController.delete,
);

export default router;
