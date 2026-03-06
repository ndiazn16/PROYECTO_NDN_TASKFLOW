// Punto de entrada principal
console.log('NDN TaskFlow - Frontend iniciado');

// Verificar autenticación al cargar
import { AuthService } from './services/auth.service';

// Redirigir a login si no está autenticado
const publicPages = ['/src/pages/login/Login.html'];
const currentPath = window.location.pathname;

if (!publicPages.includes(currentPath) && !AuthService.isAuthenticated()) {
    window.location.href = '/src/pages/login/Login.html';
}