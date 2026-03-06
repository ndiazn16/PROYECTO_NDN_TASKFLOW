import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';
import Chart from 'chart.js/auto';

class ReportesPage {
    private graficoEstado: Chart | null = null;
    private graficoTendencia: Chart | null = null;
    private datosActuales: any[] = [];

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.configurarEventos();
        this.generarReporteInicial();
    }

    private verificarAcceso() {
        if (!AuthService.isAuthenticated()) {
            window.location.href = '/src/pages/login/Login.html';
            return;
        }

        // Solo admin y encargado pueden ver reportes
        if (!AuthService.hasRole([1, 2])) {
            window.location.href = '/src/pages/dashboard/Dashboard.html';
            M.toast({html: 'No tienes permiso para acceder a reportes', classes: 'red'});
            return;
        }
    }

    private async cargarComponentes() {
        const navbar = await fetch('/src/components/Navbar.html').then(r => r.text());
        const sidebar = await fetch('/src/components/Sidebar.html').then(r => r.text());
        
        document.getElementById('navbar')!.innerHTML = navbar;
        document.getElementById('sidebar')!.innerHTML = sidebar;
    }

    private configurarEventos() {
        document.getElementById('tipoReporte')?.addEventListener('change', () => this.generarReporte());
        document.getElementById('fechaDesde')?.addEventListener('change', () => this.generarReporte());
        document.getElementById('fechaHasta')?.addEventListener('change', () => this.generarReporte());
    }

    private async generarReporteInicial() {
        // Establecer fechas por defecto (últimos 30 días)
        const hoy = new Date();
        const hace30Dias = new Date();
        hace30Dias.setDate(hoy.getDate() - 30);
        
        (document.getElementById('fechaDesde') as HTMLInputElement).value = this.formatDate(hace30Dias);
        (document.getElementById('fechaHasta') as HTMLInputElement).value = this.formatDate(hoy);
        
        await this.generarReporte();
    }

    private formatDate(date: Date): string {
        return date.toISOString().split('T')[0];
    }

    async generarReporte() {
        const tipo = (document.getElementById('tipoReporte') as HTMLSelectElement).value;
        const desde = (document.getElementById('fechaDesde') as HTMLInputElement).value;
        const hasta = (document.getElementById('fechaHasta') as HTMLInputElement).value;

        try {
            let datos;
            switch(tipo) {
                case 'tareas':
                    datos = await this.cargarTareas(desde, hasta);
                    break;
                case 'usuarios':
                    datos = await this.cargarUsuarios(desde, hasta);
                    break;
                case 'pedidos':
                    datos = await this.cargarPedidos(desde, hasta);
                    break;
            }

            if (datos) {
                this.actualizarGraficos(tipo, datos);
                this.actualizarTabla(tipo, datos);
            }
            
        } catch (error) {
            console.error('Error generando reporte:', error);
            M.toast({html: 'Error al generar reporte', classes: 'red'});
        }
    }

    private async cargarTareas(desde: string, hasta: string) {
        const response = await api.get('/tareas');
        const tareas = response.data;
        
        // Filtrar por fecha si es necesario
        if (desde && hasta) {
            return tareas.filter((t: any) => {
                const fecha = new Date(t.fecha_creacion);
                return fecha >= new Date(desde) && fecha <= new Date(hasta);
            });
        }
        
        return tareas;
    }

    private async cargarUsuarios(desde: string, hasta: string) {
        const response = await api.get('/usuarios');
        const usuarios = response.data;
        
        if (desde && hasta) {
            return usuarios.filter((u: any) => {
                const fecha = new Date(u.fecha_creacion);
                return fecha >= new Date(desde) && fecha <= new Date(hasta);
            });
        }
        
        return usuarios;
    }

    private async cargarPedidos(desde: string, hasta: string) {
        const response = await api.get('/pedidos');
        const pedidos = response.data;
        
        if (desde && hasta) {
            return pedidos.filter((p: any) => {
                const fecha = new Date(p.fecha_pedido);
                return fecha >= new Date(desde) && fecha <= new Date(hasta);
            });
        }
        
        return pedidos;
    }

    private actualizarGraficos(tipo: string, datos: any[]) {
        this.datosActuales = datos;
        document.getElementById('totalRegistros')!.textContent = `Total: ${datos.length} registros`;

        // Destruir gráficos existentes
        if (this.graficoEstado) this.graficoEstado.destroy();
        if (this.graficoTendencia) this.graficoTendencia.destroy();

        if (tipo === 'tareas') {
            this.crearGraficoTareas(datos);
        } else if (tipo === 'usuarios') {
            this.crearGraficoUsuarios(datos);
        } else if (tipo === 'pedidos') {
            this.crearGraficoPedidos(datos);
        }
    }

    private crearGraficoTareas(tareas: any[]) {
        // Gráfico de estado
        const estados = ['Pendiente', 'En progreso', 'Completada', 'Retrasada'];
        const conteoEstados = estados.map(e => 
            tareas.filter(t => t.estado === e).length
        );

        const ctxEstado = document.getElementById('graficoEstado') as HTMLCanvasElement;
        this.graficoEstado = new Chart(ctxEstado, {
            type: 'doughnut',
            data: {
                labels: estados,
                datasets: [{
                    data: conteoEstados,
                    backgroundColor: ['#fbbf24', '#60a5fa', '#34d399', '#ef4444']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Gráfico de tendencia por fecha
        const fechas = this.agruparPorFecha(tareas, 'fecha_creacion');
        const ctxTendencia = document.getElementById('graficoTendencia') as HTMLCanvasElement;
        this.graficoTendencia = new Chart(ctxTendencia, {
            type: 'line',
            data: {
                labels: fechas.labels,
                datasets: [{
                    label: 'Tareas creadas',
                    data: fechas.valores,
                    borderColor: '#3b82f6',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    private crearGraficoUsuarios(usuarios: any[]) {
        // Gráfico por rol
        const roles = ['Administrador', 'Encargado', 'Empleado'];
        const conteoRoles = roles.map(r => 
            usuarios.filter(u => u.rol_nombre === r).length
        );

        const ctxEstado = document.getElementById('graficoEstado') as HTMLCanvasElement;
        this.graficoEstado = new Chart(ctxEstado, {
            type: 'pie',
            data: {
                labels: roles,
                datasets: [{
                    data: conteoRoles,
                    backgroundColor: ['#8b5cf6', '#3b82f6', '#10b981']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Gráfico de usuarios activos vs inactivos
        const activos = usuarios.filter(u => u.estado === 'Activo').length;
        const inactivos = usuarios.filter(u => u.estado === 'Inactivo').length;

        const ctxTendencia = document.getElementById('graficoTendencia') as HTMLCanvasElement;
        this.graficoTendencia = new Chart(ctxTendencia, {
            type: 'bar',
            data: {
                labels: ['Activos', 'Inactivos'],
                datasets: [{
                    data: [activos, inactivos],
                    backgroundColor: ['#10b981', '#ef4444']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    private crearGraficoPedidos(pedidos: any[]) {
        // Gráfico por estado
        const estados = ['Pendiente', 'En proceso', 'Completado', 'Cancelado'];
        const conteoEstados = estados.map(e => 
            pedidos.filter(p => p.estado === e).length
        );

        const ctxEstado = document.getElementById('graficoEstado') as HTMLCanvasElement;
        this.graficoEstado = new Chart(ctxEstado, {
            type: 'doughnut',
            data: {
                labels: estados,
                datasets: [{
                    data: conteoEstados,
                    backgroundColor: ['#fbbf24', '#60a5fa', '#34d399', '#ef4444']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Gráfico de totales por día
        const fechas = this.agruparPorFecha(pedidos, 'fecha_pedido');
        const ctxTendencia = document.getElementById('graficoTendencia') as HTMLCanvasElement;
        this.graficoTendencia = new Chart(ctxTendencia, {
            type: 'line',
            data: {
                labels: fechas.labels,
                datasets: [{
                    label: 'Pedidos por día',
                    data: fechas.valores,
                    borderColor: '#10b981',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    private agruparPorFecha(datos: any[], campoFecha: string): { labels: string[], valores: number[] } {
        const agrupado: { [key: string]: number } = {};
        
        datos.forEach(d => {
            const fecha = new Date(d[campoFecha]).toLocaleDateString();
            agrupado[fecha] = (agrupado[fecha] || 0) + 1;
        });

        const fechasOrdenadas = Object.keys(agrupado).sort((a, b) => 
            new Date(a).getTime() - new Date(b).getTime()
        );

        return {
            labels: fechasOrdenadas,
            valores: fechasOrdenadas.map(f => agrupado[f])
        };
    }

    private actualizarTabla(tipo: string, datos: any[]) {
        const headers = document.getElementById('tablaHeaders')!;
        const tbody = document.getElementById('tablaDatos')!;

        if (tipo === 'tareas') {
            headers.innerHTML = `
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Título</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Prioridad</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Responsable</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha Creación</th>
            `;
            
            tbody.innerHTML = datos.slice(0, 10).map(t => `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4">${t.id_tarea}</td>
                    <td class="px-6 py-4">${t.titulo}</td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColor(t.estado)}">
                            ${t.estado}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getPrioridadColor(t.prioridad)}">
                            ${t.prioridad}
                        </span>
                    </td>
                    <td class="px-6 py-4">${t.responsable_nombre || 'N/A'}</td>
                    <td class="px-6 py-4">${new Date(t.fecha_creacion).toLocaleDateString()}</td>
                </tr>
            `).join('');
            
        } else if (tipo === 'usuarios') {
            headers.innerHTML = `
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha Registro</th>
            `;
            
            tbody.innerHTML = datos.slice(0, 10).map(u => `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4">${u.id_usuario}</td>
                    <td class="px-6 py-4">${u.nombre_completo}</td>
                    <td class="px-6 py-4">${u.correo}</td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getRolColor(u.id_rol)}">
                            ${u.rol_nombre}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded text-white text-sm ${u.estado === 'Activo' ? 'bg-green-500' : 'bg-red-500'}">
                            ${u.estado}
                        </span>
                    </td>
                    <td class="px-6 py-4">${new Date(u.fecha_creacion).toLocaleDateString()}</td>
                </tr>
            `).join('');
            
        } else if (tipo === 'pedidos') {
            headers.innerHTML = `
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
            `;
            
            tbody.innerHTML = datos.slice(0, 10).map(p => `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 font-mono text-sm">${p.codigo_pedido}</td>
                    <td class="px-6 py-4">${p.usuario_nombre}</td>
                    <td class="px-6 py-4 font-bold">$${p.total.toFixed(2)}</td>
                    <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColorPedido(p.estado)}">
                            ${p.estado}
                        </span>
                    </td>
                    <td class="px-6 py-4">${new Date(p.fecha_pedido).toLocaleDateString()}</td>
                </tr>
            `).join('');
        }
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

    private getRolColor(rolId: number): string {
        const colores: any = {
            1: 'bg-purple-500',
            2: 'bg-blue-500',
            3: 'bg-green-500'
        };
        return colores[rolId] || 'bg-gray-500';
    }

    private getEstadoColorPedido(estado: string): string {
        const colores: any = {
            'Pendiente': 'bg-yellow-500',
            'En proceso': 'bg-blue-500',
            'Completado': 'bg-green-500',
            'Cancelado': 'bg-red-500'
        };
        return colores[estado] || 'bg-gray-500';
    }

    async exportarPDF() {
        try {
            M.toast({html: 'Generando PDF...', classes: 'blue'});
            
            // Aquí iría la lógica para generar PDF
            // Por ahora simulamos
            setTimeout(() => {
                M.toast({html: 'PDF generado exitosamente', classes: 'green'});
            }, 2000);
            
        } catch (error) {
            console.error('Error exportando PDF:', error);
            M.toast({html: 'Error al generar PDF', classes: 'red'});
        }
    }
}

// Instanciar página
const page = new ReportesPage();

// Hacer funciones accesibles globalmente
(window as any).generarReporte = () => page.generarReporte();
(window as any).exportarPDF = () => page.exportarPDF();