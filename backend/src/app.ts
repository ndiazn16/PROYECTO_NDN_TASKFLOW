import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/database';

// Importar rutas
import authRoutes from './routes/auth.routes';
import usuarioRoutes from './routes/usuario.routes';
import tareaRoutes from './routes/tarea.routes';
import pedidoRoutes from './routes/pedido.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/tareas', tareaRoutes);
app.use('/api/pedidos', pedidoRoutes);

// Ruta de prueba
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Servidor funcionando',
        timestamp: new Date().toISOString()
    });
});

// Iniciar servidor
const startServer = async () => {
    try {
        // Probar conexión a BD
        const dbConnected = await testConnection();
        
        if (!dbConnected) {
            console.warn('⚠️ Servidor iniciado sin conexión a BD');
        }

        app.listen(PORT, () => {
            console.log(`Servidor corriendo en http://localhost:${PORT}`);
            console.log(`API disponible en http://localhost:${PORT}/api`);
        });
    } catch (error) {
        console.error('Error iniciando servidor:', error);
        process.exit(1);
    }
};

startServer();

export default app;