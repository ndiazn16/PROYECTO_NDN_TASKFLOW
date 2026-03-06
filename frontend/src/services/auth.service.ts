import { api } from './api';

export interface Usuario {
    id: number;
    nombre: string;
    correo: string;
    rol: number;
    rol_nombre: string;
}

export class AuthService {
    static async login(correo: string, contrasena: string): Promise<{ token: string; usuario: Usuario }> {
        try {
            const response = await api.post('/auth/login', { correo, contrasena });
            
            if (response.data.token) {
                localStorage.setItem('token', response.data.token);
                localStorage.setItem('usuario', JSON.stringify(response.data.usuario));
            }
            
            return response.data;
        } catch (error) {
            console.error('Error en login:', error);
            throw error;
        }
    }

    static logout(): void {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
    }

    static getCurrentUser(): Usuario | null {
        const usuarioStr = localStorage.getItem('usuario');
        if (!usuarioStr) return null;
        
        try {
            return JSON.parse(usuarioStr);
        } catch {
            return null;
        }
    }

    static isAuthenticated(): boolean {
        return !!localStorage.getItem('token');
    }

    static getToken(): string | null {
        return localStorage.getItem('token');
    }

    static hasRole(roles: number[]): boolean {
        const usuario = this.getCurrentUser();
        if (!usuario) return false;
        return roles.includes(usuario.rol);
    }
}