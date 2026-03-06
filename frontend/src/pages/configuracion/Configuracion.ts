import { AuthService } from '../../services/auth.service';

class ConfiguracionPage {
    private seccionActual: string = 'perfil';
    private usuario = AuthService.getCurrentUser();

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.inicializarSecciones();
        this.cargarDatosUsuario();
    }

    private verificarAcceso() {
        if (!AuthService.isAuthenticated()) {
            window.location.href = '/src/pages/login/Login.html';
            return;
        }
    }

    private async cargarComponentes() {
        const navbar = await fetch('/src/components/Navbar.html').then(r => r.text());
        const sidebar = await fetch('/src/components/Sidebar.html').then(r => r.text());
        
        document.getElementById('navbar')!.innerHTML = navbar;
        document.getElementById('sidebar')!.innerHTML = sidebar;
    }

    private inicializarSecciones() {
        // Mostrar primera sección por defecto
        this.mostrarSeccion('perfil');
    }

    private cargarDatosUsuario() {
        if (this.usuario) {
            document.getElementById('perfil-nombre')!.textContent = this.usuario.nombre;
            document.getElementById('perfil-correo')!.textContent = this.usuario.correo;
            
            const rolNombre = this.usuario.rol === 1 ? 'Administrador' : 
                             this.usuario.rol === 2 ? 'Encargado' : 'Empleado';
            document.getElementById('perfil-rol')!.textContent = rolNombre;
            
            (document.getElementById('perfil-nombre-input') as HTMLInputElement).value = this.usuario.nombre;
            (document.getElementById('perfil-correo-input') as HTMLInputElement).value = this.usuario.correo;
        }
    }

    mostrarSeccion(seccion: string) {
        // Ocultar todas las secciones
        document.querySelectorAll('[id^="seccion-"]').forEach(el => {
            el.classList.add('hidden');
        });

        // Quitar clase activa de todos los menús
        document.querySelectorAll('[id^="menu-"]').forEach(el => {
            el.classList.remove('bg-blue-50', 'border-l-4', 'border-blue-500', 'font-bold');
        });

        // Mostrar sección seleccionada
        const seccionEl = document.getElementById(`seccion-${seccion}`);
        if (seccionEl) {
            seccionEl.classList.remove('hidden');
        }

        // Activar menú
        const menuEl = document.getElementById(`menu-${seccion}`);
        if (menuEl) {
            menuEl.classList.add('bg-blue-50', 'border-l-4', 'border-blue-500', 'font-bold');
        }

        this.seccionActual = seccion;
    }

    actualizarPerfil() {
        const nombre = (document.getElementById('perfil-nombre-input') as HTMLInputElement).value;
        const correo = (document.getElementById('perfil-correo-input') as HTMLInputElement).value;

        // Aquí iría la llamada a la API
        console.log('Actualizando perfil:', { nombre, correo });
        
        M.toast({html: 'Perfil actualizado exitosamente', classes: 'green'});
        
        // Actualizar datos mostrados
        document.getElementById('perfil-nombre')!.textContent = nombre;
        document.getElementById('perfil-correo')!.textContent = correo;
    }
}

// Instanciar página
const page = new ConfiguracionPage();

// Hacer funciones accesibles globalmente
(window as any).mostrarSeccion = (seccion: string) => page.mostrarSeccion(seccion);
(window as any).actualizarPerfil = () => page.actualizarPerfil();