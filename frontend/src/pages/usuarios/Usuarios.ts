import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';

interface Usuario {
    id_usuario: number;
    nombre_completo: string;
    correo: string;
    id_rol: number;
    rol_nombre: string;
    estado: 'Activo' | 'Inactivo';
    ultimo_acceso?: string;
    fecha_creacion: string;
}

class UsuariosPage {
    private usuarios: Usuario[] = [];
    private roles: any[] = [];
    private pagina: number = 1;
    private paginaSize: number = 10;
    private totalPaginas: number = 1;
    private usuarioEliminarId: number | null = null;

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.cargarRoles();
        this.cargarUsuarios();
        this.configurarEventos();
    }

    private verificarAcceso() {
        if (!AuthService.isAuthenticated()) {
            window.location.href = '/src/pages/login/Login.html';
            return;
        }

        // Solo administradores pueden ver esta página
        if (!AuthService.hasRole([1])) {
            window.location.href = '/src/pages/dashboard/Dashboard.html';
            M.toast({html: 'No tienes permiso para acceder a esta página', classes: 'red'});
            return;
        }
    }

    private async cargarComponentes() {
        const navbar = await fetch('/src/components/Navbar.html').then(r => r.text());
        const sidebar = await fetch('/src/components/Sidebar.html').then(r => r.text());
        
        document.getElementById('navbar')!.innerHTML = navbar;
        document.getElementById('sidebar')!.innerHTML = sidebar;
    }

    private async cargarRoles() {
        try {
            const response = await api.get('/usuarios/roles');
            this.roles = response.data;
            
            const selectRol = document.getElementById('filtroRol') as HTMLSelectElement;
            const modalSelect = document.getElementById('id_rol') as HTMLSelectElement;
            
            this.roles.forEach(rol => {
                // Para filtro
                const optionFiltro = document.createElement('option');
                optionFiltro.value = rol.id_rol;
                optionFiltro.textContent = rol.nombre_rol;
                selectRol.appendChild(optionFiltro);
                
                // Para modal
                const optionModal = document.createElement('option');
                optionModal.value = rol.id_rol;
                optionModal.textContent = rol.nombre_rol;
                modalSelect.appendChild(optionModal);
            });
            
        } catch (error) {
            console.error('Error cargando roles:', error);
            M.toast({html: 'Error al cargar roles', classes: 'red'});
        }
    }

    private async cargarUsuarios() {
        try {
            const response = await api.get('/usuarios');
            this.usuarios = response.data;
            this.totalPaginas = Math.ceil(this.usuarios.length / this.paginaSize);
            this.renderizarTabla();
            
        } catch (error) {
            console.error('Error cargando usuarios:', error);
            M.toast({html: 'Error al cargar usuarios', classes: 'red'});
        }
    }

    private renderizarTabla() {
        const inicio = (this.pagina - 1) * this.paginaSize;
        const fin = inicio + this.paginaSize;
        
        const usuariosFiltrados = this.aplicarFiltros();
        const usuariosPagina = usuariosFiltrados.slice(inicio, fin);
        
        const tbody = document.getElementById('tablaUsuarios')!;
        tbody.innerHTML = usuariosPagina.map(usuario => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4">${usuario.id_usuario}</td>
                <td class="px-6 py-4 font-medium">${usuario.nombre_completo}</td>
                <td class="px-6 py-4">${usuario.correo}</td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded text-white text-sm 
                        ${this.getRolColor(usuario.id_rol)}">
                        ${usuario.rol_nombre}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded text-white text-sm 
                        ${usuario.estado === 'Activo' ? 'bg-green-500' : 'bg-red-500'}">
                        ${usuario.estado}
                    </span>
                </td>
                <td class="px-6 py-4">
                    ${usuario.ultimo_acceso ? new Date(usuario.ultimo_acceso).toLocaleString() : 'Nunca'}
                </td>
                <td class="px-6 py-4">
                    <button onclick="editarUsuario(${usuario.id_usuario})" 
                            class="text-blue-600 hover:text-blue-800 mr-2" title="Editar">
                        <i class="material-icons">edit</i>
                    </button>
                    <button onclick="eliminarUsuario(${usuario.id_usuario})" 
                            class="text-red-600 hover:text-red-800" title="Eliminar">
                        <i class="material-icons">delete</i>
                    </button>
                </td>
            </tr>
        `).join('');

        // Actualizar info de paginación
        document.getElementById('infoPaginacion')!.textContent = 
            `Mostrando ${inicio + 1}-${Math.min(fin, usuariosFiltrados.length)} de ${usuariosFiltrados.length} usuarios`;
        document.getElementById('paginaActual')!.textContent = this.pagina.toString();
    }

    private getRolColor(rolId: number): string {
        const colores: any = {
            1: 'bg-purple-500', // Admin
            2: 'bg-blue-500',    // Encargado
            3: 'bg-green-500'    // Empleado
        };
        return colores[rolId] || 'bg-gray-500';
    }

    private aplicarFiltros(): Usuario[] {
        const busqueda = (document.getElementById('buscarUsuario') as HTMLInputElement).value.toLowerCase();
        const rol = (document.getElementById('filtroRol') as HTMLSelectElement).value;
        const estado = (document.getElementById('filtroEstado') as HTMLSelectElement).value;

        return this.usuarios.filter(usuario => {
            let coincide = true;
            
            if (busqueda) {
                coincide = usuario.nombre_completo.toLowerCase().includes(busqueda) ||
                          usuario.correo.toLowerCase().includes(busqueda);
            }
            
            if (coincide && rol) {
                coincide = usuario.id_rol === parseInt(rol);
            }
            
            if (coincide && estado) {
                coincide = usuario.estado === estado;
            }
            
            return coincide;
        });
    }

    private configurarEventos() {
        // Filtros
        document.getElementById('buscarUsuario')?.addEventListener('input', () => {
            this.pagina = 1;
            this.renderizarTabla();
        });
        
        document.getElementById('filtroRol')?.addEventListener('change', () => {
            this.pagina = 1;
            this.renderizarTabla();
        });
        
        document.getElementById('filtroEstado')?.addEventListener('change', () => {
            this.pagina = 1;
            this.renderizarTabla();
        });

        // Formulario
        document.getElementById('formUsuario')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.guardarUsuario();
        });
    }

    async abrirModalEditar(id: number) {
        try {
            const response = await api.get(`/usuarios/${id}`);
            const usuario = response.data;
            
            document.getElementById('modalTitulo')!.textContent = 'Editar Usuario';
            document.getElementById('usuarioId')!.value = usuario.id_usuario;
            (document.getElementById('nombre_completo') as HTMLInputElement).value = usuario.nombre_completo;
            (document.getElementById('correo') as HTMLInputElement).value = usuario.correo;
            (document.getElementById('contrasena') as HTMLInputElement).value = '';
            (document.getElementById('id_rol') as HTMLSelectElement).value = usuario.id_rol;
            (document.getElementById('estado') as HTMLSelectElement).value = usuario.estado;
            
            document.getElementById('modalUsuario')!.classList.remove('hidden');
            document.getElementById('modalUsuario')!.classList.add('flex');
            
        } catch (error) {
            console.error('Error cargando usuario:', error);
            M.toast({html: 'Error al cargar usuario', classes: 'red'});
        }
    }

    async abrirModalNuevo() {
        document.getElementById('modalTitulo')!.textContent = 'Nuevo Usuario';
        document.getElementById('formUsuario')!.reset();
        document.getElementById('usuarioId')!.value = '';
        (document.getElementById('estado') as HTMLSelectElement).value = 'Activo';
        
        document.getElementById('modalUsuario')!.classList.remove('hidden');
        document.getElementById('modalUsuario')!.classList.add('flex');
    }

    async guardarUsuario() {
        try {
            const id = (document.getElementById('usuarioId') as HTMLInputElement).value;
            const datos = {
                nombre_completo: (document.getElementById('nombre_completo') as HTMLInputElement).value,
                correo: (document.getElementById('correo') as HTMLInputElement).value,
                id_rol: parseInt((document.getElementById('id_rol') as HTMLSelectElement).value),
                estado: (document.getElementById('estado') as HTMLSelectElement).value
            };

            const contrasena = (document.getElementById('contrasena') as HTMLInputElement).value;
            if (contrasena) {
                Object.assign(datos, { contrasena });
            }

            if (id) {
                await api.put(`/usuarios/${id}`, datos);
                M.toast({html: 'Usuario actualizado exitosamente', classes: 'green'});
            } else {
                await api.post('/usuarios', datos);
                M.toast({html: 'Usuario creado exitosamente', classes: 'green'});
            }

            this.cerrarModal();
            this.cargarUsuarios();
            
        } catch (error: any) {
            console.error('Error guardando usuario:', error);
            const mensaje = error.response?.data?.error || 'Error al guardar usuario';
            M.toast({html: mensaje, classes: 'red'});
        }
    }

    cerrarModal() {
        document.getElementById('modalUsuario')!.classList.add('hidden');
        document.getElementById('modalUsuario')!.classList.remove('flex');
    }

    abrirModalEliminar(id: number) {
        this.usuarioEliminarId = id;
        document.getElementById('modalEliminar')!.classList.remove('hidden');
        document.getElementById('modalEliminar')!.classList.add('flex');
    }

    async confirmarEliminar() {
        if (!this.usuarioEliminarId) return;

        try {
            await api.delete(`/usuarios/${this.usuarioEliminarId}`);
            M.toast({html: 'Usuario eliminado exitosamente', classes: 'green'});
            this.cerrarModalEliminar();
            this.cargarUsuarios();
            
        } catch (error: any) {
            console.error('Error eliminando usuario:', error);
            const mensaje = error.response?.data?.error || 'Error al eliminar usuario';
            M.toast({html: mensaje, classes: 'red'});
        }
    }

    cerrarModalEliminar() {
        this.usuarioEliminarId = null;
        document.getElementById('modalEliminar')!.classList.add('hidden');
        document.getElementById('modalEliminar')!.classList.remove('flex');
    }

    paginaAnterior() {
        if (this.pagina > 1) {
            this.pagina--;
            this.renderizarTabla();
        }
    }

    paginaSiguiente() {
        if (this.pagina < this.totalPaginas) {
            this.pagina++;
            this.renderizarTabla();
        }
    }
}

// Instanciar página
const page = new UsuariosPage();

// Hacer funciones accesibles globalmente
(window as any).abrirModalUsuario = () => page.abrirModalNuevo();
(window as any).editarUsuario = (id: number) => page.abrirModalEditar(id);
(window as any).eliminarUsuario = (id: number) => page.abrirModalEliminar(id);
(window as any).cerrarModal = () => page.cerrarModal();
(window as any).cerrarModalEliminar = () => page.cerrarModalEliminar();
(window as any).confirmarEliminar = () => page.confirmarEliminar();
(window as any).paginaAnterior = () => page.paginaAnterior();
(window as any).paginaSiguiente = () => page.paginaSiguiente();