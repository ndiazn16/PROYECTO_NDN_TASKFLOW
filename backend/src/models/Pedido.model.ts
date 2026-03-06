import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { DetallePedido, DetallePedidoModel } from './DetallePedido.model';

export interface Pedido {
    id_pedido?: number;
    codigo_pedido?: string;
    fecha_pedido?: Date;
    estado: 'Pendiente' | 'En proceso' | 'Completado' | 'Cancelado';
    total: number;
    id_usuario: number;
    observaciones?: string;
    fecha_entrega?: Date;
    usuario_nombre?: string;
    detalles?: DetallePedido[];
}

export class PedidoModel {
    // Crear pedido con sus detalles
    static async crear(pedido: Pedido, detalles: DetallePedido[]): Promise<number> {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // Insertar pedido
            const [result] = await connection.query<ResultSetHeader>(
                `INSERT INTO pedidos 
                (estado, total, id_usuario, observaciones, fecha_entrega) 
                VALUES (?, ?, ?, ?, ?)`,
                [
                    pedido.estado,
                    pedido.total,
                    pedido.id_usuario,
                    pedido.observaciones || null,
                    pedido.fecha_entrega || null
                ]
            );
            
            const idPedido = result.insertId;

            // Insertar detalles
            for (const detalle of detalles) {
                await connection.query(
                    `INSERT INTO detalles_pedido 
                    (id_pedido, producto, cantidad, precio_unitario) 
                    VALUES (?, ?, ?, ?)`,
                    [idPedido, detalle.producto, detalle.cantidad, detalle.precio_unitario]
                );
            }

            await connection.commit();
            return idPedido;

        } catch (error) {
            await connection.rollback();
            console.error('Error creando pedido:', error);
            throw error;
        } finally {
            connection.release();
        }
    }

    // Obtener todos los pedidos
    static async obtenerTodos(): Promise<Pedido[]> {
        try {
            const [rows] = await pool.query(`
                SELECT p.*, u.nombre_completo as usuario_nombre 
                FROM pedidos p
                JOIN usuarios u ON p.id_usuario = u.id_usuario
                ORDER BY p.fecha_pedido DESC
            `);
            return rows as Pedido[];
        } catch (error) {
            console.error('Error obteniendo pedidos:', error);
            throw error;
        }
    }

    // Obtener pedido por ID con detalles
    static async obtenerPorId(id: number): Promise<(Pedido & { detalles: DetallePedido[] }) | null> {
        try {
            // Obtener pedido
            const [pedidos]: any = await pool.query(`
                SELECT p.*, u.nombre_completo as usuario_nombre 
                FROM pedidos p
                JOIN usuarios u ON p.id_usuario = u.id_usuario
                WHERE p.id_pedido = ?
            `, [id]);
            
            if (pedidos.length === 0) return null;

            const pedido = pedidos[0];

            // Obtener detalles
            const detalles = await DetallePedidoModel.obtenerPorPedido(id);

            return {
                ...pedido,
                detalles
            };
        } catch (error) {
            console.error('Error obteniendo pedido:', error);
            throw error;
        }
    }

    // Obtener pedidos por usuario
    static async obtenerPorUsuario(idUsuario: number): Promise<Pedido[]> {
        try {
            const [rows] = await pool.query(`
                SELECT p.*, u.nombre_completo as usuario_nombre 
                FROM pedidos p
                JOIN usuarios u ON p.id_usuario = u.id_usuario
                WHERE p.id_usuario = ?
                ORDER BY p.fecha_pedido DESC
            `, [idUsuario]);
            return rows as Pedido[];
        } catch (error) {
            console.error('Error obteniendo pedidos por usuario:', error);
            throw error;
        }
    }

    // Actualizar estado del pedido
    static async actualizarEstado(id: number, estado: string): Promise<boolean> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                'UPDATE pedidos SET estado = ? WHERE id_pedido = ?',
                [estado, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error actualizando estado:', error);
            throw error;
        }
    }

    // Actualizar pedido completo
    static async actualizar(id: number, pedido: Partial<Pedido>): Promise<boolean> {
        try {
            const campos: string[] = [];
            const valores: any[] = [];

            const camposPermitidos: (keyof Pedido)[] = ['estado', 'observaciones', 'fecha_entrega'];
            
            for (const campo of camposPermitidos) {
                if (pedido[campo] !== undefined) {
                    campos.push(`${campo} = ?`);
                    valores.push(pedido[campo]);
                }
            }

            if (campos.length === 0) return false;

            valores.push(id);
            const [result] = await pool.query<ResultSetHeader>(
                `UPDATE pedidos SET ${campos.join(', ')} WHERE id_pedido = ?`,
                valores
            );

            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error actualizando pedido:', error);
            throw error;
        }
    }

    // Obtener estadísticas de pedidos
    static async obtenerEstadisticas(): Promise<any> {
        try {
            const [rows]: any = await pool.query(`
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN estado = 'Pendiente' THEN 1 ELSE 0 END) as pendientes,
                    SUM(CASE WHEN estado = 'En proceso' THEN 1 ELSE 0 END) as en_proceso,
                    SUM(CASE WHEN estado = 'Completado' THEN 1 ELSE 0 END) as completados,
                    SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) as cancelados,
                    SUM(total) as total_ventas
                FROM pedidos
            `);
            return rows[0];
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            throw error;
        }
    }
}