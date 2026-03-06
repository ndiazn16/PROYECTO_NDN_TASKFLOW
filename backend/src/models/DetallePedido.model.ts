import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export interface DetallePedido {
    id_detalle?: number;
    id_pedido?: number;
    producto: string;
    cantidad: number;
    precio_unitario: number;
    subtotal?: number;
}

export class DetallePedidoModel {
    // Obtener detalles por pedido
    static async obtenerPorPedido(idPedido: number): Promise<DetallePedido[]> {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM detalles_pedido WHERE id_pedido = ?',
                [idPedido]
            );
            return rows as DetallePedido[];
        } catch (error) {
            console.error('Error obteniendo detalles:', error);
            throw error;
        }
    }

    // Agregar detalle a pedido existente
    static async crear(detalle: DetallePedido): Promise<number> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                `INSERT INTO detalles_pedido 
                (id_pedido, producto, cantidad, precio_unitario) 
                VALUES (?, ?, ?, ?)`,
                [detalle.id_pedido, detalle.producto, detalle.cantidad, detalle.precio_unitario]
            );
            return result.insertId;
        } catch (error) {
            console.error('Error creando detalle:', error);
            throw error;
        }
    }

    // Actualizar detalle
    static async actualizar(id: number, detalle: Partial<DetallePedido>): Promise<boolean> {
        try {
            const campos: string[] = [];
            const valores: any[] = [];

            const camposPermitidos: (keyof DetallePedido)[] = ['producto', 'cantidad', 'precio_unitario'];
            
            for (const campo of camposPermitidos) {
                if (detalle[campo] !== undefined) {
                    campos.push(`${campo} = ?`);
                    valores.push(detalle[campo]);
                }
            }

            if (campos.length === 0) return false;

            valores.push(id);
            const [result] = await pool.query<ResultSetHeader>(
                `UPDATE detalles_pedido SET ${campos.join(', ')} WHERE id_detalle = ?`,
                valores
            );

            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error actualizando detalle:', error);
            throw error;
        }
    }

    // Eliminar detalle
    static async eliminar(id: number): Promise<boolean> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                'DELETE FROM detalles_pedido WHERE id_detalle = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error eliminando detalle:', error);
            throw error;
        }
    }

    // Eliminar todos los detalles de un pedido
    static async eliminarPorPedido(idPedido: number): Promise<boolean> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                'DELETE FROM detalles_pedido WHERE id_pedido = ?',
                [idPedido]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error eliminando detalles del pedido:', error);
            throw error;
        }
    }
}