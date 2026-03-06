import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Rutas públicas
router.post('/login', AuthController.login);

// Rutas protegidas
router.get('/verificar', authMiddleware, AuthController.verificarToken);
router.post('/cambiar-contrasena', authMiddleware, AuthController.cambiarContrasena);

export default router;