import bcrypt from 'bcryptjs';

export class Encriptador {
    static readonly SALT_ROUNDS = 10;

    // Encriptar contraseña
    static async encriptar(contrasena: string): Promise<string> {
        return await bcrypt.hash(contrasena, this.SALT_ROUNDS);
    }

    // Verificar contraseña
    static async verificar(contrasena: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(contrasena, hash);
    }
}