import { Router } from 'express';
import { TareaController } from '../controllers/tarea.controller';
import { authMiddleware, roleMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas para todos los usuarios autenticados
router.get('/mis-tareas', TareaController.obtenerMisTareas);
router.get('/estadisticas', TareaController.obtenerEstadisticas);

// Rutas para administradores y encargados
router.post('/', roleMiddleware([1, 2]), TareaController.crear);
router.get('/', roleMiddleware([1, 2]), TareaController.obtenerTodas);
router.put('/:id', roleMiddleware([1, 2]), TareaController.actualizar);
router.delete('/:id', roleMiddleware([1]), TareaController.eliminar);

export default router;