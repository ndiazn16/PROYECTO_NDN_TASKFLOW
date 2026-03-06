import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface Tarea {
    id_tarea?: number;
    titulo: string;
    descripcion?: string;
    prioridad: 'Alta' | 'Media' | 'Baja';
    estado: 'Pendiente' | 'En progreso' | 'Completada' | 'Retrasada';
    fecha_creacion?: Date;
    fecha_limite?: Date;
    fecha_completada?: Date;
    id_responsable: number;
    id_creador: number;
    responsable_nombre?: string;
    creador_nombre?: string;
}

export class TareaModel {
    // Crear tarea
    static async crear(tarea: Tarea): Promise<number> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                `INSERT INTO tareas 
                (titulo, descripcion, prioridad, estado, fecha_limite, id_responsable, id_creador) 
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    tarea.titulo,
                    tarea.descripcion || null,
                    tarea.prioridad,
                    tarea.estado,
                    tarea.fecha_limite || null,
                    tarea.id_responsable,
                    tarea.id_creador
                ]
            );
            return result.insertId;
        } catch (error) {
            console.error('Error creando tarea:', error);
            throw error;
        }
    }

    // Obtener todas las tareas
    static async obtenerTodas(): Promise<Tarea[]> {
        try {
            const [rows] = await pool.query(`
                SELECT t.*, 
                       r.nombre_completo as responsable_nombre,
                       c.nombre_completo as creador_nombre
                FROM tareas t
                LEFT JOIN usuarios r ON t.id_responsable = r.id_usuario
                LEFT JOIN usuarios c ON t.id_creador = c.id_usuario
                ORDER BY t.fecha_creacion DESC
            `);
            return rows as Tarea[];
        } catch (error) {
            console.error('Error obteniendo tareas:', error);
            throw error;
        }
    }

    // Obtener tareas por usuario
    static async obtenerPorUsuario(idUsuario: number): Promise<Tarea[]> {
        try {
            const [rows] = await pool.query(`
                SELECT t.*, 
                       r.nombre_completo as responsable_nombre,
                       c.nombre_completo as creador_nombre
                FROM tareas t
                LEFT JOIN usuarios r ON t.id_responsable = r.id_usuario
                LEFT JOIN usuarios c ON t.id_creador = c.id_usuario
                WHERE t.id_responsable = ? OR t.id_creador = ?
                ORDER BY t.fecha_creacion DESC
            `, [idUsuario, idUsuario]);
            return rows as Tarea[];
        } catch (error) {
            console.error('Error obteniendo tareas por usuario:', error);
            throw error;
        }
    }

    // Actualizar tarea
    static async actualizar(id: number, tarea: Partial<Tarea>): Promise<boolean> {
        try {
            const campos: string[] = [];
            const valores: any[] = [];

            const camposPermitidos: (keyof Tarea)[] = ['titulo', 'descripcion', 'prioridad', 'estado', 'fecha_limite', 'id_responsable'];
            
            for (const campo of camposPermitidos) {
                if (tarea[campo] !== undefined) {
                    campos.push(`${campo} = ?`);
                    valores.push(tarea[campo]);
                }
            }

            // Si se completa la tarea
            if (tarea.estado === 'Completada') {
                campos.push('fecha_completada = NOW()');
            }

            if (campos.length === 0) return false;

            valores.push(id);
            const [result] = await pool.query<ResultSetHeader>(
                `UPDATE tareas SET ${campos.join(', ')} WHERE id_tarea = ?`,
                valores
            );

            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error actualizando tarea:', error);
            throw error;
        }
    }

    // Eliminar tarea
    static async eliminar(id: number): Promise<boolean> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                'DELETE FROM tareas WHERE id_tarea = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error eliminando tarea:', error);
            throw error;
        }
    }

    // Obtener estadísticas
    static async obtenerEstadisticas(idUsuario?: number): Promise<any> {
        try {
            let query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN estado = 'Pendiente' THEN 1 ELSE 0 END) as pendientes,
                    SUM(CASE WHEN estado = 'En progreso' THEN 1 ELSE 0 END) as en_progreso,
                    SUM(CASE WHEN estado = 'Completada' THEN 1 ELSE 0 END) as completadas,
                    SUM(CASE WHEN estado = 'Retrasada' THEN 1 ELSE 0 END) as retrasadas
                FROM tareas
            `;
            
            const params = [];
            if (idUsuario) {
                query += ' WHERE id_responsable = ?';
                params.push(idUsuario);
            }

            const [rows]: any = await pool.query(query, params);
            return rows[0];
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            throw error;
        }
    }
}