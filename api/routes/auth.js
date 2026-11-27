import { Router } from 'express';
import { protect } from '../authMiddleware.js';
import { authController } from '../controllers.js';
import { validateBodyFields } from '../validators.js';

const router = Router();

router.get('/session', protect, authController.session);
router.post('/login', validateBodyFields(['email', 'password'], 'Email e senha são obrigatórios.'), authController.login);
router.post('/recover', validateBodyFields(['email', 'name'], 'Email e nome são obrigatórios.'), authController.recover);

export default router;
