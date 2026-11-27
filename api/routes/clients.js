import { Router } from 'express';
import { clientsController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateBodyFields, validateQueryFields } from '../validators.js';

const router = Router();

router.get('/', protect, hasPermission('viewClients'), clientsController.list);
router.post(
    '/',
    protect,
    hasPermission('manageClients'),
    validateBodyFields(['name', 'cpf', 'phone'], 'Nome, CPF/CNPJ e Telefone são obrigatórios.'),
    clientsController.create,
);
router.put(
    '/:id',
    protect,
    hasPermission('manageClients'),
    validateBodyFields(['name', 'cpf', 'phone'], 'Nome, CPF/CNPJ e Telefone são obrigatórios.'),
    clientsController.update,
);
router.delete('/:id', protect, hasPermission('manageClients'), clientsController.delete);
router.get(
    '/search',
    protect,
    hasPermission('viewClients'),
    validateQueryFields(['cpf'], 'CPF/CNPJ é obrigatório para a busca.'),
    clientsController.search,
);

export default router;
