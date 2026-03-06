import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Crear pool de conexiones
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ndn__taskflow',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// Probar conexión
export const testConnection = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('Base de datos conectada exitosamente');
        connection.release();
        return true;
    } catch (error) {
        console.error('Error conectando a la base de datos:', error);
        return false;
    }
};

export default pool;