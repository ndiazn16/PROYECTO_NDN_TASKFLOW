import { Router } from 'express';
import { PedidoController } from '../controllers/pedido.controller';
import { authMiddleware, roleMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas para todos los usuarios autenticados
router.get('/mis-pedidos', PedidoController.obtenerMisPedidos);
router.post('/', PedidoController.crear); // Cualquiera puede crear pedidos

// Rutas para administradores y encargados
router.get('/', roleMiddleware([1, 2]), PedidoController.obtenerTodos);
router.get('/estadisticas', roleMiddleware([1, 2]), PedidoController.obtenerEstadisticas);
router.get('/:id', roleMiddleware([1, 2]), PedidoController.obtenerPorId);
router.put('/:id/estado', roleMiddleware([1, 2]), PedidoController.actualizarEstado);
router.put('/:id', roleMiddleware([1, 2]), PedidoController.actualizar);

export default router;