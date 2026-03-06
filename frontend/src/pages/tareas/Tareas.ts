import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';

interface Tarea {
    id_tarea: number;
    titulo: string;
    descripcion?: string;
    prioridad: 'Alta' | 'Media' | 'Baja';
    estado: 'Pendiente' | 'En progreso' | 'Completada' | 'Retrasada';
    fecha_creacion: string;
    fecha_limite?: string;
    fecha_completada?: string;
    id_responsable: number;
    id_creador: number;
    responsable_nombre?: string;
    creador_nombre?: string;
}

class TareasPage {
    private tareas: Tarea[] = [];
    private usuarios: any[] = [];
    private filtroEstado: string = 'todas';
    private vista: 'tabla' | 'kanban' = 'tabla';
    private usuarioActual = AuthService.getCurrentUser();

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.cargarUsuarios();
        this.cargarTareas();
        this.configurarEventos();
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

    private async cargarUsuarios() {
        try {
            const response = await api.get('/usuarios');
            this.usuarios = response.data.filter((u: any) => u.estado === 'Activo');
            
            const selectResponsable = document.getElementById('id_responsable') as HTMLSelectElement;
            this.usuarios.forEach(usuario => {
                const option = document.createElement('option');
                option.value = usuario.id_usuario;
                option.textContent = usuario.nombre_completo;
                selectResponsable.appendChild(option);
            });
            
        } catch (error) {
            console.error('Error cargando usuarios:', error);
        }
    }

    private async cargarTareas() {
        try {
            let response;
            
            // Si es empleado, solo ver sus tareas
            if (this.usuarioActual?.rol === 3) {
                response = await api.get('/tareas/mis-tareas');
            } else {
                response = await api.get('/tareas');
            }
            
            this.tareas = response.data;
            this.renderizarTareas();
            
        } catch (error) {
            console.error('Error cargando tareas:', error);
            M.toast({html: 'Error al cargar tareas', classes: 'red'});
        }
    }

    private renderizarTareas() {
        if (this.vista === 'tabla') {
            this.renderizarTabla();
        } else {
            this.renderizarKanban();
        }
    }

    private renderizarTabla() {
        let tareasFiltradas = this.tareas;
        
        if (this.filtroEstado !== 'todas') {
            tareasFiltradas = this.tareas.filter(t => t.estado === this.filtroEstado);
        }
        
        const tbody = document.getElementById('tablaTareas')!;
        tbody.innerHTML = tareasFiltradas.map(tarea => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4">${tarea.id_tarea}</td>
                <td class="px-6 py-4 font-medium">${tarea.titulo}</td>
                <td class="px-6 py-4 max-w-xs truncate">${tarea.descripcion || '-'}</td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded text-white text-sm ${this.getPrioridadColor(tarea.prioridad)}">
                        ${tarea.prioridad}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColor(tarea.estado)}">
                        ${tarea.estado}
                    </span>
                </td>
                <td class="px-6 py-4">${tarea.responsable_nombre || 'N/A'}</td>
                <td class="px-6 py-4">
                    ${tarea.fecha_limite ? new Date(tarea.fecha_limite).toLocaleDateString() : '-'}
                </td>
                <td class="px-6 py-4">
                    <button onclick="verTarea(${tarea.id_tarea})" 
                            class="text-blue-600 hover:text-blue-800 mr-2" title="Ver">
                        <i class="material-icons">visibility</i>
                    </button>
                    ${this.puedeEditar(tarea) ? `
                        <button onclick="editarTarea(${tarea.id_tarea})" 
                                class="text-green-600 hover:text-green-800 mr-2" title="Editar">
                            <i class="material-icons">edit</i>
                        </button>
                    ` : ''}
                    ${this.puedeEliminar() ? `
                        <button onclick="eliminarTarea(${tarea.id_tarea})" 
                                class="text-red-600 hover:text-red-800" title="Eliminar">
                            <i class="material-icons">delete</i>
                        </button>
                    ` : ''}
                </td>
            </tr>
        `).join('');
    }

    private renderizarKanban() {
        const pendientes = this.tareas.filter(t => t.estado === 'Pendiente');
        const progreso = this.tareas.filter(t => t.estado === 'En progreso');
        const completadas = this.tareas.filter(t => t.estado === 'Completada');
        const retrasadas = this.tareas.filter(t => t.estado === 'Retrasada');

        document.getElementById('kanban-pendiente')!.innerHTML = this.renderizarTarjetas(pendientes);
        document.getElementById('kanban-progreso')!.innerHTML = this.renderizarTarjetas(progreso);
        document.getElementById('kanban-completada')!.innerHTML = this.renderizarTarjetas(completadas);
        document.getElementById('kanban-retrasada')!.innerHTML = this.renderizarTarjetas(retrasadas);
    }

    private renderizarTarjetas(tareas: Tarea[]): string {
        return tareas.map(tarea => `
            <div class="bg-white p-3 rounded shadow cursor-pointer hover:shadow-md"
                 onclick="verTarea(${tarea.id_tarea})">
                <h4 class="font-bold text-sm mb-1">${tarea.titulo}</h4>
                <p class="text-xs text-gray-600 mb-2 truncate">${tarea.descripcion || ''}</p>
                <div class="flex justify-between items-center">
                    <span class="text-xs px-2 py-1 rounded text-white ${this.getPrioridadColor(tarea.prioridad)}">
                        ${tarea.prioridad}
                    </span>
                    <span class="text-xs">${tarea.responsable_nombre?.split(' ')[0] || ''}</span>
                </div>
                ${tarea.fecha_limite ? `
                    <div class="text-xs text-gray-500 mt-2">
                        📅 ${new Date(tarea.fecha_limite).toLocaleDateString()}
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    private getEstadoColor(estado: string): string {
        const colores: any = {
            'Pendiente': 'bg-yellow-500',
            'En progreso': 'bg-blue-500',
            'Completada': 'bg-green-500',
            'Retrasada': 'bg-red-500'
        };
        return colores[estado] || 'bg-gray-500';
    }

    private getPrioridadColor(prioridad: string): string {
        const colores: any = {
            'Alta': 'bg-red-500',
            'Media': 'bg-yellow-500',
            'Baja': 'bg-green-500'
        };
        return colores[prioridad] || 'bg-gray-500';
    }

    private puedeEditar(tarea: Tarea): boolean {
        // Admin puede editar todo
        if (this.usuarioActual?.rol === 1) return true;
        
        // Encargado puede editar tareas que creó o es responsable
        if (this.usuarioActual?.rol === 2) {
            return tarea.id_creador === this.usuarioActual.id || 
                   tarea.id_responsable === this.usuarioActual.id;
        }
        
        // Empleado solo puede cambiar estado de sus tareas
        if (this.usuarioActual?.rol === 3) {
            return tarea.id_responsable === this.usuarioActual.id;
        }
        
        return false;
    }

    private puedeEliminar(): boolean {
        // Solo admin puede eliminar
        return this.usuarioActual?.rol === 1;
    }

    private configurarEventos() {
        document.getElementById('formTarea')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.guardarTarea();
        });
    }

    async abrirModalNuevo() {
        if (this.usuarioActual?.rol === 3) {
            M.toast({html: 'No tienes permiso para crear tareas', classes: 'orange'});
            return;
        }

        document.getElementById('modalTareaTitulo')!.textContent = 'Nueva Tarea';
        document.getElementById('formTarea')!.reset();
        document.getElementById('tareaId')!.value = '';
        (document.getElementById('prioridad') as HTMLSelectElement).value = 'Media';
        (document.getElementById('estado_tarea') as HTMLSelectElement).value = 'Pendiente';
        
        // Si es empleado, asignarle automáticamente
        if (this.usuarioActual?.rol === 3) {
            (document.getElementById('id_responsable') as HTMLSelectElement).value = this.usuarioActual.id.toString();
        }
        
        document.getElementById('modalTarea')!.classList.remove('hidden');
        document.getElementById('modalTarea')!.classList.add('flex');
    }

    async abrirModalEditar(id: number) {
        try {
            const response = await api.get(`/tareas/mis-tareas`);
            const tarea = response.data.find((t: any) => t.id_tarea === id);
            
            if (!tarea) {
                M.toast({html: 'Tarea no encontrada', classes: 'red'});
                return;
            }

            if (!this.puedeEditar(tarea)) {
                M.toast({html: 'No tienes permiso para editar esta tarea', classes: 'red'});
                return;
            }

            document.getElementById('modalTareaTitulo')!.textContent = 'Editar Tarea';
            document.getElementById('tareaId')!.value = tarea.id_tarea;
            (document.getElementById('titulo') as HTMLInputElement).value = tarea.titulo;
            (document.getElementById('descripcion') as HTMLTextAreaElement).value = tarea.descripcion || '';
            (document.getElementById('prioridad') as HTMLSelectElement).value = tarea.prioridad;
            (document.getElementById('estado_tarea') as HTMLSelectElement).value = tarea.estado;
            (document.getElementById('id_responsable') as HTMLSelectElement).value = tarea.id_responsable;
            (document.getElementById('fecha_limite') as HTMLInputElement).value = tarea.fecha_limite?.split('T')[0] || '';
            
            document.getElementById('modalTarea')!.classList.remove('hidden');
            document.getElementById('modalTarea')!.classList.add('flex');
            
        } catch (error) {
            console.error('Error cargando tarea:', error);
            M.toast({html: 'Error al cargar tarea', classes: 'red'});
        }
    }

    async guardarTarea() {
        try {
            const id = (document.getElementById('tareaId') as HTMLInputElement).value;
            const datos = {
                titulo: (document.getElementById('titulo') as HTMLInputElement).value,
                descripcion: (document.getElementById('descripcion') as HTMLTextAreaElement).value,
                prioridad: (document.getElementById('prioridad') as HTMLSelectElement).value,
                estado: (document.getElementById('estado_tarea') as HTMLSelectElement).value,
                id_responsable: parseInt((document.getElementById('id_responsable') as HTMLSelectElement).value),
                fecha_limite: (document.getElementById('fecha_limite') as HTMLInputElement).value || null
            };

            if (id) {
                await api.put(`/tareas/${id}`, datos);
                M.toast({html: 'Tarea actualizada exitosamente', classes: 'green'});
            } else {
                await api.post('/tareas', datos);
                M.toast({html: 'Tarea creada exitosamente', classes: 'green'});
            }

            this.cerrarModalTarea();
            this.cargarTareas();
            
        } catch (error: any) {
            console.error('Error guardando tarea:', error);
            const mensaje = error.response?.data?.error || 'Error al guardar tarea';
            M.toast({html: mensaje, classes: 'red'});
        }
    }

    async verDetalle(id: number) {
        try {
            const tarea = this.tareas.find(t => t.id_tarea === id);
            
            if (!tarea) return;

            const html = `
                <div>
                    <p class="text-sm font-bold text-gray-600">Título:</p>
                    <p class="mb-2">${tarea.titulo}</p>
                </div>
                <div>
                    <p class="text-sm font-bold text-gray-600">Descripción:</p>
                    <p class="mb-2">${tarea.descripcion || 'Sin descripción'}</p>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <p class="text-sm font-bold text-gray-600">Prioridad:</p>
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getPrioridadColor(tarea.prioridad)}">
                            ${tarea.prioridad}
                        </span>
                    </div>
                    <div>
                        <p class="text-sm font-bold text-gray-600">Estado:</p>
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColor(tarea.estado)}">
                            ${tarea.estado}
                        </span>
                    </div>
                </div>
                <div>
                    <p class="text-sm font-bold text-gray-600">Responsable:</p>
                    <p>${tarea.responsable_nombre || 'N/A'}</p>
                </div>
                <div>
                    <p class="text-sm font-bold text-gray-600">Creador:</p>
                    <p>${tarea.creador_nombre || 'N/A'}</p>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <p class="text-sm font-bold text-gray-600">Fecha Creación:</p>
                        <p>${new Date(tarea.fecha_creacion).toLocaleDateString()}</p>
                    </div>
                    <div>
                        <p class="text-sm font-bold text-gray-600">Fecha Límite:</p>
                        <p>${tarea.fecha_limite ? new Date(tarea.fecha_limite).toLocaleDateString() : 'No definida'}</p>
                    </div>
                </div>
                ${tarea.fecha_completada ? `
                    <div>
                        <p class="text-sm font-bold text-gray-600">Fecha Completada:</p>
                        <p>${new Date(tarea.fecha_completada).toLocaleDateString()}</p>
                    </div>
                ` : ''}
            `;

            document.getElementById('detalleTarea')!.innerHTML = html;
            document.getElementById('modalDetalleTarea')!.classList.remove('hidden');
            document.getElementById('modalDetalleTarea')!.classList.add('flex');
            
        } catch (error) {
            console.error('Error mostrando detalle:', error);
        }
    }

    cerrarModalTarea() {
        document.getElementById('modalTarea')!.classList.add('hidden');
        document.getElementById('modalTarea')!.classList.remove('flex');
    }

    cerrarModalDetalle() {
        document.getElementById('modalDetalleTarea')!.classList.add('hidden');
        document.getElementById('modalDetalleTarea')!.classList.remove('flex');
    }

    cambiarFiltro(estado: string) {
        this.filtroEstado = estado;
        
        // Actualizar pestañas
        document.querySelectorAll('[id^="tab-"]').forEach(tab => {
            tab.classList.remove('bg-blue-100', 'text-blue-600', 'font-bold');
        });
        
        const tabId = estado === 'todas' ? 'tab-todas' : `tab-${estado.toLowerCase().replace(' ', '-')}`;
        document.getElementById(tabId)?.classList.add('bg-blue-100', 'text-blue-600', 'font-bold');
        
        this.renderizarTabla();
    }

    cambiarVista(vista: 'tabla' | 'kanban') {
        this.vista = vista;
        
        if (vista === 'tabla') {
            document.getElementById('vistaTabla')!.classList.remove('hidden');
            document.getElementById('vistaKanban')!.classList.add('hidden');
            this.renderizarTabla();
        } else {
            document.getElementById('vistaTabla')!.classList.add('hidden');
            document.getElementById('vistaKanban')!.classList.remove('hidden');
            this.renderizarKanban();
        }
    }
}

// Instanciar página
const page = new TareasPage();

// Hacer funciones accesibles globalmente
(window as any).abrirModalTarea = () => page.abrirModalNuevo();
(window as any).editarTarea = (id: number) => page.abrirModalEditar(id);
(window as any).verTarea = (id: number) => page.verDetalle(id);
(window as any).cerrarModalTarea = () => page.cerrarModalTarea();
(window as any).cerrarModalDetalle = () => page.cerrarModalDetalle();
(window as any).cambiarEstado = (estado: string) => page.cambiarFiltro(estado);
(window as any).cambiarVista = (vista: string) => page.cambiarVista(vista as 'tabla' | 'kanban');