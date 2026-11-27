import { Router } from 'express';
import { reportsController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateQueryFields } from '../validators.js';

const router = Router();

router.get(
    '/sales-by-user',
    protect,
    hasPermission('viewUserSalesReport'),
    validateQueryFields(
        ['userId', 'startDate', 'endDate'],
        'ID do usuário, data de início e fim são obrigatórios.',
    ),
    reportsController.salesByUser,
);
router.get(
    '/dre',
    protect,
    hasPermission('viewDreReport'),
    validateQueryFields(['startDate', 'endDate'], 'As datas de início e fim são obrigatórias.'),
    reportsController.dre,
);

export default router;
