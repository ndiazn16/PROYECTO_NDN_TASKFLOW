import { Request, Response } from 'express';
import { PedidoModel } from '../models/Pedido.model';

export class PedidoController {
    // Crear pedido
    static async crear(req: Request, res: Response) {
        try {
            const { pedido, detalles } = req.body;

            if (!pedido || !detalles || detalles.length === 0) {
                return res.status(400).json({ 
                    error: 'Pedido y detalles son requeridos' 
                });
            }

            // Agregar usuario actual si no se especifica
            if (!pedido.id_usuario) {
                pedido.id_usuario = (req as any).usuario.id;
            }

            const idPedido = await PedidoModel.crear(pedido, detalles);

            res.status(201).json({
                message: 'Pedido creado exitosamente',
                id_pedido: idPedido
            });

        } catch (error) {
            console.error('Error creando pedido:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener todos los pedidos
    static async obtenerTodos(req: Request, res: Response) {
        try {
            const pedidos = await PedidoModel.obtenerTodos();
            res.json(pedidos);
        } catch (error) {
            console.error('Error obteniendo pedidos:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener pedido por ID
    static async obtenerPorId(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const pedido = await PedidoModel.obtenerPorId(Number(id));

            if (!pedido) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }

            res.json(pedido);

        } catch (error) {
            console.error('Error obteniendo pedido:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener pedidos del usuario actual
    static async obtenerMisPedidos(req: Request, res: Response) {
        try {
            const usuarioId = (req as any).usuario.id;
            const pedidos = await PedidoModel.obtenerPorUsuario(usuarioId);
            res.json(pedidos);
        } catch (error) {
            console.error('Error obteniendo mis pedidos:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Actualizar estado
    static async actualizarEstado(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { estado } = req.body;

            const estadosValidos = ['Pendiente', 'En proceso', 'Completado', 'Cancelado'];
            if (!estadosValidos.includes(estado)) {
                return res.status(400).json({ error: 'Estado no válido' });
            }

            const actualizado = await PedidoModel.actualizarEstado(Number(id), estado);

            if (!actualizado) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }

            res.json({ message: 'Estado actualizado exitosamente' });

        } catch (error) {
            console.error('Error actualizando estado:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Actualizar pedido
    static async actualizar(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const updates = req.body;

            const actualizado = await PedidoModel.actualizar(Number(id), updates);

            if (!actualizado) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }

            res.json({ message: 'Pedido actualizado exitosamente' });

        } catch (error) {
            console.error('Error actualizando pedido:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener estadísticas
    static async obtenerEstadisticas(req: Request, res: Response) {
        try {
            const stats = await PedidoModel.obtenerEstadisticas();
            res.json(stats);
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
}