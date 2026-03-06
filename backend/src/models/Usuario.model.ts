import pool from '../config/database';
import { Encriptador } from '../utils/encriptador';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Usuario {
    id_usuario?: number;
    nombre_completo: string;
    correo: string;
    contrasena?: string;
    id_rol: number;
    estado?: 'Activo' | 'Inactivo';
    ultimo_acceso?: Date;
    fecha_creacion?: Date;
    rol_nombre?: string;
}

export class UsuarioModel {
    // Crear nuevo usuario
    static async crear(usuario: Usuario): Promise<number> {
        try {
            // Encriptar contraseña
            const hashedPassword = await Encriptador.encriptar(usuario.contrasena!);
            
            const [result] = await pool.query<ResultSetHeader>(
                `INSERT INTO usuarios 
                (nombre_completo, correo, contrasena, id_rol, estado) 
                VALUES (?, ?, ?, ?, ?)`,
                [
                    usuario.nombre_completo,
                    usuario.correo,
                    hashedPassword,
                    usuario.id_rol,
                    usuario.estado || 'Activo'
                ]
            );
            
            return result.insertId;
        } catch (error) {
            console.error('Error creando usuario:', error);
            throw error;
        }
    }

    // Obtener todos los usuarios
    static async obtenerTodos(): Promise<Usuario[]> {
        try {
            const [rows] = await pool.query(`
                SELECT u.*, r.nombre_rol as rol_nombre 
                FROM usuarios u
                JOIN roles r ON u.id_rol = r.id_rol
                ORDER BY u.id_usuario
            `);
            return rows as Usuario[];
        } catch (error) {
            console.error('Error obteniendo usuarios:', error);
            throw error;
        }
    }

    // Obtener usuario por ID
    static async obtenerPorId(id: number): Promise<Usuario | null> {
        try {
            const [rows]: any = await pool.query(`
                SELECT u.*, r.nombre_rol as rol_nombre 
                FROM usuarios u
                JOIN roles r ON u.id_rol = r.id_rol
                WHERE u.id_usuario = ?
            `, [id]);
            
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('Error obteniendo usuario:', error);
            throw error;
        }
    }

    // Obtener usuario por correo
    static async obtenerPorCorreo(correo: string): Promise<Usuario | null> {
        try {
            const [rows]: any = await pool.query(`
                SELECT u.*, r.nombre_rol as rol_nombre 
                FROM usuarios u
                JOIN roles r ON u.id_rol = r.id_rol
                WHERE u.correo = ?
            `, [correo]);
            
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('Error obteniendo usuario por correo:', error);
            throw error;
        }
    }

    // Actualizar usuario
    static async actualizar(id: number, usuario: Partial<Usuario>): Promise<boolean> {
        try {
            const campos: string[] = [];
            const valores: any[] = [];

            if (usuario.nombre_completo) {
                campos.push('nombre_completo = ?');
                valores.push(usuario.nombre_completo);
            }
            if (usuario.correo) {
                campos.push('correo = ?');
                valores.push(usuario.correo);
            }
            if (usuario.id_rol) {
                campos.push('id_rol = ?');
                valores.push(usuario.id_rol);
            }
            if (usuario.estado) {
                campos.push('estado = ?');
                valores.push(usuario.estado);
            }
            if (usuario.contrasena) {
                const hashedPassword = await Encriptador.encriptar(usuario.contrasena);
                campos.push('contrasena = ?');
                valores.push(hashedPassword);
            }

            if (campos.length === 0) return false;

            valores.push(id);
            const [result] = await pool.query<ResultSetHeader>(
                `UPDATE usuarios SET ${campos.join(', ')} WHERE id_usuario = ?`,
                valores
            );

            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error actualizando usuario:', error);
            throw error;
        }
    }

    // Eliminar usuario
    static async eliminar(id: number): Promise<boolean> {
        try {
            const [result] = await pool.query<ResultSetHeader>(
                'DELETE FROM usuarios WHERE id_usuario = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error eliminando usuario:', error);
            throw error;
        }
    }

    // Actualizar último acceso
    static async actualizarUltimoAcceso(id: number): Promise<void> {
        try {
            await pool.query(
                'UPDATE usuarios SET ultimo_acceso = NOW() WHERE id_usuario = ?',
                [id]
            );
        } catch (error) {
            console.error('Error actualizando último acceso:', error);
        }
    }

    // Verificar credenciales
    static async verificarCredenciales(correo: string, contrasena: string): Promise<Usuario | null> {
        try {
            const usuario = await this.obtenerPorCorreo(correo);
            
            if (!usuario || !usuario.contrasena) {
                return null;
            }

            const valida = await Encriptador.verificar(contrasena, usuario.contrasena);
            
            if (valida && usuario.estado === 'Activo') {
                delete usuario.contrasena;
                return usuario;
            }
            
            return null;
        } catch (error) {
            console.error('Error verificando credenciales:', error);
            throw error;
        }
    }
}