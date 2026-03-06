import { Router } from 'express';
import { UsuarioController } from '../controllers/usuario.controller';
import { authMiddleware, roleMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Solo administradores pueden crear, actualizar y eliminar usuarios
router.post('/', roleMiddleware([1]), UsuarioController.crear);
router.get('/', UsuarioController.obtenerTodos);
router.get('/roles', UsuarioController.obtenerRoles);
router.get('/:id', UsuarioController.obtenerPorId);
router.put('/:id', roleMiddleware([1]), UsuarioController.actualizar);
router.delete('/:id', roleMiddleware([1]), UsuarioController.eliminar);

export default router;