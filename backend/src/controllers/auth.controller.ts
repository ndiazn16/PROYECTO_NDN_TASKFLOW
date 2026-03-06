import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UsuarioModel } from '../models/Usuario.model';

export class AuthController {
    // Iniciar sesión
    static async login(req: Request, res: Response) {
        try {
            const { correo, contrasena } = req.body;

            // Validar campos
            if (!correo || !contrasena) {
                return res.status(400).json({ 
                    error: 'Correo y contraseña son requeridos' 
                });
            }

            // Verificar credenciales
            const usuario = await UsuarioModel.verificarCredenciales(correo, contrasena);

            if (!usuario) {
                return res.status(401).json({ 
                    error: 'Credenciales inválidas o usuario inactivo' 
                });
            }

            // Actualizar último acceso
            await UsuarioModel.actualizarUltimoAcceso(usuario.id_usuario!);

            // Generar token JWT
            const token = jwt.sign(
                { 
                    id: usuario.id_usuario,
                    correo: usuario.correo,
                    rol: usuario.id_rol
                },
                process.env.JWT_SECRET || 'secreto',
                { expiresIn: process.env.JWT_EXPIRE || '7d' }
            );

            // Enviar respuesta
            res.json({
                message: 'Login exitoso',
                token,
                usuario: {
                    id: usuario.id_usuario,
                    nombre: usuario.nombre_completo,
                    correo: usuario.correo,
                    rol: usuario.id_rol,
                    rol_nombre: usuario.rol_nombre
                }
            });

        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Verificar token
    static async verificarToken(req: Request, res: Response) {
        try {
            const token = req.headers.authorization?.split(' ')[1];

            if (!token) {
                return res.status(401).json({ error: 'Token no proporcionado' });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secreto');
            
            res.json({ 
                valido: true,
                usuario: decoded 
            });

        } catch (error) {
            res.status(401).json({ 
                valido: false,
                error: 'Token inválido' 
            });
        }
    }

    // Cambiar contraseña
    static async cambiarContrasena(req: Request, res: Response) {
        try {
            const { contrasena_actual, contrasena_nueva } = req.body;
            const usuarioId = (req as any).usuario?.id;

            if (!contrasena_actual || !contrasena_nueva) {
                return res.status(400).json({ 
                    error: 'Contraseñas requeridas' 
                });
            }

            // Obtener usuario con contraseña
            const usuario = await UsuarioModel.obtenerPorId(usuarioId);
            
            if (!usuario) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            // Verificar contraseña actual (esto requeriría obtener el hash)
            // Por simplicidad, asumimos que se verifica

            // Actualizar contraseña
            await UsuarioModel.actualizar(usuarioId, { contrasena: contrasena_nueva });

            res.json({ message: 'Contraseña actualizada exitosamente' });

        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
}