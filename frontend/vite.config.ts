import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'src/pages/login/Login.html'),
        dashboard: resolve(__dirname, 'src/pages/dashboard/Dashboard.html'),
        usuarios: resolve(__dirname, 'src/pages/usuarios/Usuarios.html'),
        tareas: resolve(__dirname, 'src/pages/tareas/Tareas.html'),
        pedidos: resolve(__dirname, 'src/pages/pedidos/Pedidos.html'),
      }
    }
  }
});