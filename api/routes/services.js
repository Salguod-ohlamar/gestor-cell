import { Router } from 'express';
import { servicesController } from '../controllers.js';
import { hasPermission, protect } from '../authMiddleware.js';
import { validateBodyFields } from '../validators.js';

const router = Router();

router.get('/internal', protect, hasPermission('viewServices'), servicesController.internalList);
router.post(
    '/',
    protect,
    hasPermission('viewServices'),
    hasPermission('addService'),
    validateBodyFields(
        ['servico', 'fornecedor', 'marca', 'tipoReparo', 'tecnico', 'preco', 'precoFinal'],
        'Campos obrigatórios estão faltando.',
    ),
    servicesController.create,
);
router.put('/:id', protect, hasPermission('viewServices'), hasPermission('editService'), servicesController.update);
router.delete('/:id', protect, hasPermission('deleteService'), servicesController.delete);
router.get('/', servicesController.list);
router.get('/search', protect, hasPermission('viewServices'), servicesController.search);

export default router;
