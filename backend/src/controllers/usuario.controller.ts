import { Request, Response } from 'express';
import { UsuarioModel } from '../models/Usuario.model';
import { RolModel } from '../models/Rol.model';

export class UsuarioController {
    // Crear usuario
    static async crear(req: Request, res: Response) {
        try {
            const { nombre_completo, correo, contrasena, id_rol } = req.body;

            // Validaciones básicas
            if (!nombre_completo || !correo || !contrasena || !id_rol) {
                return res.status(400).json({ 
                    error: 'Todos los campos son requeridos' 
                });
            }

            // Verificar si el correo ya existe
            const existe = await UsuarioModel.obtenerPorCorreo(correo);
            if (existe) {
                return res.status(400).json({ 
                    error: 'El correo ya está registrado' 
                });
            }

            // Verificar si el rol existe
            const rol = await RolModel.obtenerPorId(id_rol);
            if (!rol) {
                return res.status(400).json({ 
                    error: 'El rol no existe' 
                });
            }

            // Crear usuario
            const id = await UsuarioModel.crear({
                nombre_completo,
                correo,
                contrasena,
                id_rol
            });

            res.status(201).json({
                message: 'Usuario creado exitosamente',
                id_usuario: id
            });

        } catch (error) {
            console.error('Error creando usuario:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener todos los usuarios
    static async obtenerTodos(req: Request, res: Response) {
        try {
            const usuarios = await UsuarioModel.obtenerTodos();
            // Eliminar contraseñas
            const usuariosSinPass = usuarios.map(u => {
                const { contrasena, ...rest } = u;
                return rest;
            });
            res.json(usuariosSinPass);
        } catch (error) {
            console.error('Error obteniendo usuarios:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener usuario por ID
    static async obtenerPorId(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const usuario = await UsuarioModel.obtenerPorId(Number(id));

            if (!usuario) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            const { contrasena, ...usuarioSinPass } = usuario;
            res.json(usuarioSinPass);

        } catch (error) {
            console.error('Error obteniendo usuario:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Actualizar usuario
    static async actualizar(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const updates = req.body;

            // No permitir actualizar ciertos campos
            delete updates.id_usuario;
            delete updates.contrasena; // La contraseña se actualiza en otro endpoint

            const actualizado = await UsuarioModel.actualizar(Number(id), updates);

            if (!actualizado) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            res.json({ message: 'Usuario actualizado exitosamente' });

        } catch (error) {
            console.error('Error actualizando usuario:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Eliminar usuario
    static async eliminar(req: Request, res: Response) {
        try {
            const { id } = req.params;

            // No permitir eliminar el propio usuario
            if (Number(id) === (req as any).usuario?.id) {
                return res.status(400).json({ 
                    error: 'No puedes eliminar tu propio usuario' 
                });
            }

            const eliminado = await UsuarioModel.eliminar(Number(id));

            if (!eliminado) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            res.json({ message: 'Usuario eliminado exitosamente' });

        } catch (error) {
            console.error('Error eliminando usuario:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }

    // Obtener roles
    static async obtenerRoles(req: Request, res: Response) {
        try {
            const roles = await RolModel.obtenerTodos();
            res.json(roles);
        } catch (error) {
            console.error('Error obteniendo roles:', error);
            res.status(500).json({ error: 'Error en el servidor' });
        }
    }
}