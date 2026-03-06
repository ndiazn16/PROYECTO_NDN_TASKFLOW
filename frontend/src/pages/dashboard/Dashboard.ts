import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';
import Chart from 'chart.js/auto';

// Cargar componentes comunes
fetch('/src/components/Navbar.html')
    .then(r => r.text())
    .then(html => document.getElementById('navbar')!.innerHTML = html);

fetch('/src/components/Sidebar.html')
    .then(r => r.text())
    .then(html => document.getElementById('sidebar')!.innerHTML = html);

// Cargar estadísticas
async function cargarEstadisticas() {
    try {
        const [tareasRes, pedidosRes] = await Promise.all([
            api.get('/tareas/estadisticas'),
            api.get('/pedidos/estadisticas')
        ]);

        const tareas = tareasRes.data;
        const pedidos = pedidosRes.data;

        // Actualizar números
        document.getElementById('totalTareas')!.textContent = tareas.total || '0';
        document.getElementById('pendientes')!.textContent = tareas.pendientes || '0';
        document.getElementById('completadas')!.textContent = tareas.completadas || '0';
        document.getElementById('totalPedidos')!.textContent = pedidos.total || '0';

        // Crear gráficos
        crearGraficoTareas(tareas);
        crearGraficoPedidos(pedidos);

    } catch (error) {
        console.error('Error cargando estadísticas:', error);
    }
}

function crearGraficoTareas(tareas: any) {
    const ctx = document.getElementById('graficoTareas') as HTMLCanvasElement;
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pendientes', 'En Progreso', 'Completadas', 'Retrasadas'],
            datasets: [{
                data: [
                    tareas.pendientes || 0,
                    tareas.en_progreso || 0,
                    tareas.completadas || 0,
                    tareas.retrasadas || 0
                ],
                backgroundColor: ['#fbbf24', '#60a5fa', '#34d399', '#ef4444']
            }]
        }
    });
}

function crearGraficoPedidos(pedidos: any) {
    const ctx = document.getElementById('graficoPedidos') as HTMLCanvasElement;
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pendientes', 'En Proceso', 'Completados', 'Cancelados'],
            datasets: [{
                data: [
                    pedidos.pendientes || 0,
                    pedidos.en_proceso || 0,
                    pedidos.completados || 0,
                    pedidos.cancelados || 0
                ],
                backgroundColor: ['#fbbf24', '#60a5fa', '#34d399', '#ef4444']
            }]
        }
    });
}

// Cargar últimas tareas
async function cargarUltimasTareas() {
    try {
        const response = await api.get('/tareas');
        const tareas = response.data.slice(0, 5);
        
        const tbody = document.getElementById('ultimasTareas')!;
        tbody.innerHTML = tareas.map((t: any) => `
            <tr class="border-b">
                <td class="px-4 py-2">${t.titulo}</td>
                <td class="px-4 py-2">
                    <span class="px-2 py-1 rounded text-white text-sm ${getEstadoColor(t.estado)}">
                        ${t.estado}
                    </span>
                </td>
                <td class="px-4 py-2">
                    <span class="px-2 py-1 rounded text-white text-sm ${getPrioridadColor(t.prioridad)}">
                        ${t.prioridad}
                    </span>
                </td>
                <td class="px-4 py-2">${t.responsable_nombre || 'N/A'}</td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error cargando tareas:', error);
    }
}

function getEstadoColor(estado: string): string {
    const colores: any = {
        'Pendiente': 'bg-yellow-500',
        'En progreso': 'bg-blue-500',
        'Completada': 'bg-green-500',
        'Retrasada': 'bg-red-500'
    };
    return colores[estado] || 'bg-gray-500';
}

function getPrioridadColor(prioridad: string): string {
    const colores: any = {
        'Alta': 'bg-red-500',
        'Media': 'bg-yellow-500',
        'Baja': 'bg-green-500'
    };
    return colores[prioridad] || 'bg-gray-500';
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    if (!AuthService.isAuthenticated()) {
        window.location.href = '/src/pages/login/Login.html';
        return;
    }
    
    cargarEstadisticas();
    cargarUltimasTareas();
});