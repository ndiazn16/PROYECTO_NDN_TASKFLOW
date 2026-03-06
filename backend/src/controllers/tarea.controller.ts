import { Request, Response } from 'express';
import { TareaModel } from '../models/Tarea.model';

export class TareaController {
    // Crear tarea
    static async crear(req: Request, res: Response) {
        try {
            const { titulo, descripcion, prioridad, fecha_limite, id_responsable } = req.body;
            const id_creador = (req as any).usuario.id;

            if (!titulo || !id_responsable) {
                return res.status(400).json({ 
                    error: 'Título y responsable son requeridos' 
                });
            }

            const id = await TareaModel.crear({
                titulo,
                descripcion,
                prioridad: prioridad || 'Media',
                estado: 'Pendiente',
                fecha_limite,
                id_responsable,
                id_creador
            });

            res.status(201).json({
                message: 'Tarea creada exitosamente',
                id_tarea: id
            });

        } catch (error) {
            console.error('Error creando tarea:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener todas las tareas
    static async obtenerTodas(req: Request, res: Response) {
        try {
            const tareas = await TareaModel.obtenerTodas();
            res.json(tareas);
        } catch (error) {
            console.error('Error obteniendo tareas:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener tareas del usuario actual
    static async obtenerMisTareas(req: Request, res: Response) {
        try {
            const usuarioId = (req as any).usuario.id;
            const tareas = await TareaModel.obtenerPorUsuario(usuarioId);
            res.json(tareas);
        } catch (error) {
            console.error('Error obteniendo mis tareas:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Actualizar tarea
    static async actualizar(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const updates = req.body;

            const actualizado = await TareaModel.actualizar(Number(id), updates);

            if (!actualizado) {
                return res.status(404).json({ error: 'Tarea no encontrada' });
            }

            res.json({ message: 'Tarea actualizada exitosamente' });

        } catch (error) {
            console.error('Error actualizando tarea:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Eliminar tarea
    static async eliminar(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const eliminado = await TareaModel.eliminar(Number(id));

            if (!eliminado) {
                return res.status(404).json({ error: 'Tarea no encontrada' });
            }

            res.json({ message: 'Tarea eliminada exitosamente' });

        } catch (error) {
            console.error('Error eliminando tarea:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener estadísticas
    static async obtenerEstadisticas(req: Request, res: Response) {
        try {
            const usuarioId = (req as any).usuario.id;
            const esAdmin = (req as any).usuario.rol === 1;
            
            const stats = await TareaModel.obtenerEstadisticas(esAdmin ? undefined : usuarioId);
            
            res.json(stats);

        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
}