import { AuthService } from '../../services/auth.service';

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const correo = (document.getElementById('correo') as HTMLInputElement).value;
    const contrasena = (document.getElementById('contrasena') as HTMLInputElement).value;
    
    try {
        const response = await AuthService.login(correo, contrasena);
        
        // Mostrar mensaje de éxito
        M.toast({html: `Bienvenido ${response.usuario.nombre}`, classes: 'green'});
        
        // Redirigir según rol
        setTimeout(() => {
            window.location.href = '/src/pages/dashboard/Dashboard.html';
        }, 1000);
        
    } catch (error: any) {
        const mensaje = error.response?.data?.error || 'Error al iniciar sesión';
        M.toast({html: mensaje, classes: 'red'});
    }
});