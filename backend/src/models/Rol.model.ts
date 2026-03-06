import pool from '../config/database';

export interface Rol {
    id_rol?: number;
    nombre_rol: string;
    descripcion?: string;
    fecha_creacion?: Date;
}

export class RolModel {
    // Obtener todos los roles
    static async obtenerTodos(): Promise<Rol[]> {
        try {
            const [rows] = await pool.query('SELECT * FROM roles ORDER BY id_rol');
            return rows as Rol[];
        } catch (error) {
            console.error('Error obteniendo roles:', error);
            throw error;
        }
    }

    // Obtener rol por ID
    static async obtenerPorId(id: number): Promise<Rol | null> {
        try {
            const [rows]: any = await pool.query(
                'SELECT * FROM roles WHERE id_rol = ?',
                [id]
            );
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('Error obteniendo rol:', error);
            throw error;
        }
    }

    // Obtener rol por nombre
    static async obtenerPorNombre(nombre: string): Promise<Rol | null> {
        try {
            const [rows]: any = await pool.query(
                'SELECT * FROM roles WHERE nombre_rol = ?',
                [nombre]
            );
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('Error obteniendo rol por nombre:', error);
            throw error;
        }
    }
}