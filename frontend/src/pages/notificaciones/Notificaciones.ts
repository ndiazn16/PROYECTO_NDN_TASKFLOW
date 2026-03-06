import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';

interface Notificacion {
    id_notificacion: number;
    titulo: string;
    mensaje: string;
    tipo: 'info' | 'success' | 'warning' | 'error';
    leido: boolean;
    fecha_envio: string;
}

class NotificacionesPage {
    private notificaciones: Notificacion[] = [];
    private filtro: 'todas' | 'no-leidas' = 'todas';
    private pagina: number = 1;
    private paginaSize: number = 10;
    private totalPaginas: number = 1;

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.cargarNotificaciones();
        this.configurarWebSocket();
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

    private configurarWebSocket() {
        // Aquí se configuraría WebSocket/Socket.io para notificaciones en tiempo real
        // Por ahora simulamos notificaciones cada 30 segundos
        setInterval(() => {
            this.simularNuevaNotificacion();
        }, 30000);
    }

    private simularNuevaNotificacion() {
        const notificacionesSimuladas = [
            {
                titulo: 'Nueva tarea asignada',
                mensaje: 'Se te ha asignado una nueva tarea: Revisión de documentos',
                tipo: 'info'
            },
            {
                titulo: 'Tarea completada',
                mensaje: 'La tarea "Actualizar base de datos" ha sido completada',
                tipo: 'success'
            },
            {
                titulo: 'Tarea próxima a vencer',
                mensaje: 'La tarea "Entregar reporte" vence mañana',
                tipo: 'warning'
            }
        ];

        const random = Math.floor(Math.random() * notificacionesSimuladas.length);
        const notif = notificacionesSimuladas[random];

        // Crear notificación visual
        this.mostrarNotificacionToast(notif.titulo, notif.mensaje, notif.tipo);
        
        // Recargar lista
        this.cargarNotificaciones();
    }

    private mostrarNotificacionToast(titulo: string, mensaje: string, tipo: string) {
        const color = tipo === 'success' ? 'green' : 
                     tipo === 'warning' ? 'orange' : 
                     tipo === 'error' ? 'red' : 'blue';
        
        M.toast({
            html: `<strong>${titulo}</strong><br>${mensaje}`,
            classes: color,
            displayLength: 5000
        });
    }

    private async cargarNotificaciones() {
        try {
            // Simulamos notificaciones (en producción vendrían de la BD)
            this.notificaciones = this.generarNotificacionesSimuladas();
            
            this.actualizarContadores();
            this.renderizarLista();
            
        } catch (error) {
            console.error('Error cargando notificaciones:', error);
        }
    }

    private generarNotificacionesSimuladas(): Notificacion[] {
        const notificaciones: Notificacion[] = [];
        const tipos = ['info', 'success', 'warning', 'error'];
        const titulos = [
            'Nueva tarea asignada',
            'Tarea completada',
            'Recordatorio de reunión',
            'Actualización del sistema',
            'Comentario en tarea',
            'Tarea vencida',
            'Nuevo usuario registrado',
            'Reporte generado'
        ];
        
        const mensajes = [
            'Se te ha asignado una nueva tarea: Revisar documentación',
            'La tarea "Actualizar base de datos" ha sido completada por Juan',
            'Reunión de equipo mañana a las 10:00 AM',
            'El sistema se actualizará esta noche a las 2:00 AM',
            'María comentó en la tarea "Diseño de interfaz"',
            'La tarea "Entregar informe" ha excedido su fecha límite',
            'Un nuevo usuario se ha registrado en el sistema',
            'El reporte mensual está listo para descargar'
        ];

        // Generar notificaciones de los últimos 30 días
        for (let i = 0; i < 25; i++) {
            const fecha = new Date();
            fecha.setDate(fecha.getDate() - Math.floor(Math.random() * 30));
            
            notificaciones.push({
                id_notificacion: i + 1,
                titulo: titulos[Math.floor(Math.random() * titulos.length)],
                mensaje: mensajes[Math.floor(Math.random() * mensajes.length)],
                tipo: tipos[Math.floor(Math.random() * tipos.length)] as any,
                leido: Math.random() > 0.3, // 70% leídas
                fecha_envio: fecha.toISOString()
            });
        }

        // Ordenar por fecha (más recientes primero)
        return notificaciones.sort((a, b) => 
            new Date(b.fecha_envio).getTime() - new Date(a.fecha_envio).getTime()
        );
    }

    private actualizarContadores() {
        const noLeidas = this.notificaciones.filter(n => !n.leido).length;
        const contador = document.getElementById('contadorNoLeidas');
        if (contador) {
            contador.textContent = noLeidas.toString();
            contador.classList.toggle('hidden', noLeidas === 0);
        }

        // Actualizar título de la pestaña si hay no leídas
        if (noLeidas > 0) {
            document.title = `(${noLeidas}) NDN TaskFlow - Notificaciones`;
        } else {
            document.title = 'NDN TaskFlow - Notificaciones';
        }
    }

    private renderizarLista() {
        let notificacionesFiltradas = this.notificaciones;
        
        if (this.filtro === 'no-leidas') {
            notificacionesFiltradas = this.notificaciones.filter(n => !n.leido);
        }

        this.totalPaginas = Math.ceil(notificacionesFiltradas.length / this.paginaSize);
        const inicio = (this.pagina - 1) * this.paginaSize;
        const fin = inicio + this.paginaSize;
        const notificacionesPagina = notificacionesFiltradas.slice(inicio, fin);

        const lista = document.getElementById('listaNotificaciones')!;
        const sinNotificaciones = document.getElementById('sinNotificaciones')!;

        if (notificacionesPagina.length === 0) {
            lista.classList.add('hidden');
            sinNotificaciones.classList.remove('hidden');
        } else {
            lista.classList.remove('hidden');
            sinNotificaciones.classList.add('hidden');
            
            lista.innerHTML = notificacionesPagina.map(n => `
                <div class="p-4 hover:bg-gray-50 transition cursor-pointer ${!n.leido ? 'bg-blue-50' : ''}"
                     onclick="verNotificacion(${n.id_notificacion})">
                    <div class="flex items-start gap-3">
                        <div class="flex-shrink-0">
                            <i class="material-icons ${this.getIconoColor(n.tipo)}">
                                ${this.getIcono(n.tipo)}
                            </i>
                        </div>
                        <div class="flex-1">
                            <div class="flex justify-between items-start">
                                <h3 class="font-medium ${!n.leido ? 'text-blue-600' : ''}">${n.titulo}</h3>
                                <span class="text-xs text-gray-500">${this.formatoFecha(n.fecha_envio)}</span>
                            </div>
                            <p class="text-sm text-gray-600 mt-1">${n.mensaje}</p>
                            ${!n.leido ? `
                                <button onclick="marcarLeida(${n.id_notificacion}); event.stopPropagation()" 
                                        class="text-xs text-blue-600 hover:text-blue-800 mt-2">
                                    Marcar como leída
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
        }

        // Actualizar paginación
        document.getElementById('infoPaginacion')!.textContent = 
            `Mostrando ${inicio + 1}-${Math.min(fin, notificacionesFiltradas.length)} de ${notificacionesFiltradas.length} notificaciones`;
        document.getElementById('paginaActual')!.textContent = this.pagina.toString();
        
        const btnAnterior = document.getElementById('btnAnterior') as HTMLButtonElement;
        const btnSiguiente = document.getElementById('btnSiguiente') as HTMLButtonElement;
        
        if (btnAnterior) btnAnterior.disabled = this.pagina === 1;
        if (btnSiguiente) btnSiguiente.disabled = this.pagina === this.totalPaginas;
    }

    private getIcono(tipo: string): string {
        const iconos: any = {
            'info': 'info',
            'success': 'check_circle',
            'warning': 'warning',
            'error': 'error'
        };
        return iconos[tipo] || 'notifications';
    }

    private getIconoColor(tipo: string): string {
        const colores: any = {
            'info': 'text-blue-500',
            'success': 'text-green-500',
            'warning': 'text-yellow-500',
            'error': 'text-red-500'
        };
        return colores[tipo] || 'text-gray-500';
    }

    private formatoFecha(fecha: string): string {
        const date = new Date(fecha);
        const hoy = new Date();
        const ayer = new Date();
        ayer.setDate(hoy.getDate() - 1);

        if (date.toDateString() === hoy.toDateString()) {
            return `Hoy ${date.toLocaleTimeString().slice(0,5)}`;
        } else if (date.toDateString() === ayer.toDateString()) {
            return `Ayer ${date.toLocaleTimeString().slice(0,5)}`;
        } else {
            return date.toLocaleDateString();
        }
    }

    cambiarFiltro(filtro: 'todas' | 'no-leidas') {
        this.filtro = filtro;
        this.pagina = 1;
        
        // Actualizar pestañas
        document.getElementById('tab-todas')?.classList.remove('border-blue-500', 'text-blue-600');
        document.getElementById('tab-no-leidas')?.classList.remove('border-blue-500', 'text-blue-600');
        
        if (filtro === 'todas') {
            document.getElementById('tab-todas')?.classList.add('border-blue-500', 'text-blue-600');
        } else {
            document.getElementById('tab-no-leidas')?.classList.add('border-blue-500', 'text-blue-600');
        }
        
        this.renderizarLista();
    }

    async marcarLeida(id: number) {
        const notificacion = this.notificaciones.find(n => n.id_notificacion === id);
        if (notificacion) {
            notificacion.leido = true;
            this.actualizarContadores();
            this.renderizarLista();
            
            M.toast({html: 'Notificación marcada como leída', classes: 'green'});
        }
    }

    async marcarTodasLeidas() {
        this.notificaciones.forEach(n => n.leido = true);
        this.actualizarContadores();
        this.renderizarLista();
        
        M.toast({html: 'Todas las notificaciones marcadas como leídas', classes: 'green'});
    }

    verDetalle(id: number) {
        const notificacion = this.notificaciones.find(n => n.id_notificacion === id);
        if (!notificacion) return;

        const html = `
            <div class="flex items-center gap-2 mb-4">
                <i class="material-icons ${this.getIconoColor(notificacion.tipo)} text-3xl">
                    ${this.getIcono(notificacion.tipo)}
                </i>
                <h3 class="font-bold text-lg">${notificacion.titulo}</h3>
            </div>
            
            <p class="text-gray-700 mb-4">${notificacion.mensaje}</p>
            
            <div class="text-sm text-gray-500">
                <p>Fecha: ${new Date(notificacion.fecha_envio).toLocaleString()}</p>
                <p>Estado: ${notificacion.leido ? 'Leída' : 'No leída'}</p>
            </div>
        `;

        document.getElementById('detalleNotificacion')!.innerHTML = html;
        document.getElementById('modalNotificacion')!.classList.remove('hidden');
        document.getElementById('modalNotificacion')!.classList.add('flex');

        // Marcar como leída al ver detalle
        if (!notificacion.leido) {
            this.marcarLeida(id);
        }
    }

    cerrarModal() {
        document.getElementById('modalNotificacion')!.classList.add('hidden');
        document.getElementById('modalNotificacion')!.classList.remove('flex');
    }

    paginaAnterior() {
        if (this.pagina > 1) {
            this.pagina--;
            this.renderizarLista();
        }
    }

    paginaSiguiente() {
        if (this.pagina < this.totalPaginas) {
            this.pagina++;
            this.renderizarLista();
        }
    }
}

// Instanciar página
const page = new NotificacionesPage();

// Hacer funciones accesibles globalmente
(window as any).cambiarFiltro = (filtro: string) => page.cambiarFiltro(filtro as 'todas' | 'no-leidas');
(window as any).verNotificacion = (id: number) => page.verDetalle(id);
(window as any).marcarLeida = (id: number) => page.marcarLeida(id);
(window as any).marcarTodasLeidas = () => page.marcarTodasLeidas();
(window as any).cerrarModal = () => page.cerrarModal();
(window as any).paginaAnterior = () => page.paginaAnterior();
(window as any).paginaSiguiente = () => page.paginaSiguiente();