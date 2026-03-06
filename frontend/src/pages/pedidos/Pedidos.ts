import { AuthService } from '../../services/auth.service';
import { api } from '../../services/api';

interface Pedido {
    id_pedido: number;
    codigo_pedido: string;
    fecha_pedido: string;
    estado: 'Pendiente' | 'En proceso' | 'Completado' | 'Cancelado';
    total: number;
    id_usuario: number;
    usuario_nombre: string;
    observaciones?: string;
    fecha_entrega?: string;
    detalles?: DetallePedido[];
}

interface DetallePedido {
    id_detalle?: number;
    producto: string;
    cantidad: number;
    precio_unitario: number;
    subtotal?: number;
}

class PedidosPage {
    private pedidos: Pedido[] = [];
    private usuarios: any[] = [];
    private filtros = {
        estado: '',
        desde: '',
        hasta: ''
    };
    private detalles: DetallePedido[] = [];

    constructor() {
        this.verificarAcceso();
        this.cargarComponentes();
        this.cargarUsuarios();
        this.cargarPedidos();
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
            this.usuarios = response.data;
            
            const selectCliente = document.getElementById('id_usuario') as HTMLSelectElement;
            this.usuarios.forEach(usuario => {
                const option = document.createElement('option');
                option.value = usuario.id_usuario;
                option.textContent = usuario.nombre_completo;
                selectCliente.appendChild(option);
            });
            
        } catch (error) {
            console.error('Error cargando usuarios:', error);
        }
    }

    private async cargarPedidos() {
        try {
            const usuarioActual = AuthService.getCurrentUser();
            
            // Si es empleado, solo ver sus pedidos
            if (usuarioActual?.rol === 3) {
                const response = await api.get('/pedidos/mis-pedidos');
                this.pedidos = response.data;
            } else {
                const response = await api.get('/pedidos');
                this.pedidos = response.data;
            }
            
            this.renderizarTabla();
            
        } catch (error) {
            console.error('Error cargando pedidos:', error);
            M.toast({html: 'Error al cargar pedidos', classes: 'red'});
        }
    }

    private renderizarTabla() {
        let pedidosFiltrados = this.aplicarFiltros();
        
        const tbody = document.getElementById('tablaPedidos')!;
        tbody.innerHTML = pedidosFiltrados.map(pedido => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 font-mono text-sm">${pedido.codigo_pedido}</td>
                <td class="px-6 py-4">${new Date(pedido.fecha_pedido).toLocaleDateString()}</td>
                <td class="px-6 py-4">${pedido.usuario_nombre}</td>
                <td class="px-6 py-4 font-bold">$${pedido.total.toFixed(2)}</td>
                <td class="px-6 py-4">
                    <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColor(pedido.estado)}">
                        ${pedido.estado}
                    </span>
                </td>
                <td class="px-6 py-4">
                    ${pedido.fecha_entrega ? new Date(pedido.fecha_entrega).toLocaleDateString() : '-'}
                </td>
                <td class="px-6 py-4">
                    <button onclick="verPedido(${pedido.id_pedido})" 
                            class="text-blue-600 hover:text-blue-800 mr-2" title="Ver detalles">
                        <i class="material-icons">visibility</i>
                    </button>
                    ${this.puedeCambiarEstado(pedido) ? `
                        <button onclick="cambiarEstadoPedido(${pedido.id_pedido})" 
                                class="text-green-600 hover:text-green-800" title="Cambiar estado">
                            <i class="material-icons">autorenew</i>
                        </button>
                    ` : ''}
                </td>
            </tr>
        `).join('');
    }

    private getEstadoColor(estado: string): string {
        const colores: any = {
            'Pendiente': 'bg-yellow-500',
            'En proceso': 'bg-blue-500',
            'Completado': 'bg-green-500',
            'Cancelado': 'bg-red-500'
        };
        return colores[estado] || 'bg-gray-500';
    }

    private puedeCambiarEstado(pedido: Pedido): boolean {
        const usuario = AuthService.getCurrentUser();
        // Admin y encargado pueden cambiar estado
        return usuario?.rol === 1 || usuario?.rol === 2;
    }

    private aplicarFiltros(): Pedido[] {
        return this.pedidos.filter(pedido => {
            let coincide = true;
            
            if (this.filtros.estado) {
                coincide = pedido.estado === this.filtros.estado;
            }
            
            if (coincide && this.filtros.desde) {
                coincide = new Date(pedido.fecha_pedido) >= new Date(this.filtros.desde);
            }
            
            if (coincide && this.filtros.hasta) {
                coincide = new Date(pedido.fecha_pedido) <= new Date(this.filtros.hasta);
            }
            
            return coincide;
        });
    }

    private configurarEventos() {
        // Filtros
        document.getElementById('filtroEstado')?.addEventListener('change', (e) => {
            this.filtros.estado = (e.target as HTMLSelectElement).value;
            this.renderizarTabla();
        });
        
        document.getElementById('filtroDesde')?.addEventListener('change', (e) => {
            this.filtros.desde = (e.target as HTMLInputElement).value;
            this.renderizarTabla();
        });
        
        document.getElementById('filtroHasta')?.addEventListener('change', (e) => {
            this.filtros.hasta = (e.target as HTMLInputElement).value;
            this.renderizarTabla();
        });

        // Formulario
        document.getElementById('formPedido')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.guardarPedido();
        });
    }

    abrirModalNuevo() {
        this.detalles = [];
        document.getElementById('formPedido')!.reset();
        document.getElementById('detallesContainer')!.innerHTML = '';
        this.agregarDetalle(); // Agregar primer detalle
        
        document.getElementById('modalPedido')!.classList.remove('hidden');
        document.getElementById('modalPedido')!.classList.add('flex');
    }

    agregarDetalle() {
        const container = document.getElementById('detallesContainer')!;
        const index = this.detalles.length;
        
        const div = document.createElement('div');
        div.className = 'grid grid-cols-12 gap-2 mb-2 items-center';
        div.innerHTML = `
            <div class="col-span-5">
                <input type="text" placeholder="Producto" 
                       class="w-full border rounded p-2" id="producto_${index}" required>
            </div>
            <div class="col-span-2">
                <input type="number" placeholder="Cantidad" min="1" value="1"
                       class="w-full border rounded p-2" id="cantidad_${index}" required
                       onchange="actualizarTotal()">
            </div>
            <div class="col-span-3">
                <input type="number" placeholder="Precio" min="0" step="0.01"
                       class="w-full border rounded p-2" id="precio_${index}" required
                       onchange="actualizarTotal()">
            </div>
            <div class="col-span-2 flex gap-1">
                <span class="text-sm font-bold" id="subtotal_${index}">$0.00</span>
                <button type="button" onclick="this.parentElement.parentElement.remove(); actualizarTotal()" 
                        class="text-red-500 hover:text-red-700">
                    <i class="material-icons text-sm">delete</i>
                </button>
            </div>
        `;
        
        container.appendChild(div);
        this.detalles.push({ producto: '', cantidad: 1, precio_unitario: 0 });
    }

    actualizarTotal() {
        let total = 0;
        const detalles = document.querySelectorAll('#detallesContainer > div');
        
        detalles.forEach((detalle, index) => {
            const cantidad = parseFloat((document.getElementById(`cantidad_${index}`) as HTMLInputElement)?.value || '0');
            const precio = parseFloat((document.getElementById(`precio_${index}`) as HTMLInputElement)?.value || '0');
            const subtotal = cantidad * precio;
            
            const subtotalSpan = document.getElementById(`subtotal_${index}`);
            if (subtotalSpan) {
                subtotalSpan.textContent = `$${subtotal.toFixed(2)}`;
            }
            
            total += subtotal;
        });
        
        document.getElementById('totalPedido')!.textContent = total.toFixed(2);
    }

    async guardarPedido() {
        try {
            const detalles: DetallePedido[] = [];
            const numDetalles = document.querySelectorAll('#detallesContainer > div').length;
            
            for (let i = 0; i < numDetalles; i++) {
                const producto = (document.getElementById(`producto_${i}`) as HTMLInputElement)?.value;
                const cantidad = (document.getElementById(`cantidad_${i}`) as HTMLInputElement)?.value;
                const precio = (document.getElementById(`precio_${i}`) as HTMLInputElement)?.value;
                
                if (producto && cantidad && precio) {
                    detalles.push({
                        producto,
                        cantidad: parseInt(cantidad),
                        precio_unitario: parseFloat(precio)
                    });
                }
            }
            
            if (detalles.length === 0) {
                M.toast({html: 'Debe agregar al menos un producto', classes: 'orange'});
                return;
            }

            const total = detalles.reduce((sum, d) => sum + (d.cantidad * d.precio_unitario), 0);

            const pedido = {
                estado: 'Pendiente',
                total,
                id_usuario: parseInt((document.getElementById('id_usuario') as HTMLSelectElement).value),
                observaciones: (document.getElementById('observaciones') as HTMLTextAreaElement).value,
                fecha_entrega: (document.getElementById('fecha_entrega') as HTMLInputElement).value || null
            };

            await api.post('/pedidos', { pedido, detalles });
            
            M.toast({html: 'Pedido creado exitosamente', classes: 'green'});
            this.cerrarModal();
            this.cargarPedidos();
            
        } catch (error: any) {
            console.error('Error guardando pedido:', error);
            const mensaje = error.response?.data?.error || 'Error al crear pedido';
            M.toast({html: mensaje, classes: 'red'});
        }
    }

    async verDetalle(id: number) {
        try {
            const response = await api.get(`/pedidos/${id}`);
            const pedido = response.data;
            
            let detallesHtml = '';
            if (pedido.detalles && pedido.detalles.length > 0) {
                detallesHtml = pedido.detalles.map((d: any) => `
                    <tr>
                        <td class="px-4 py-2">${d.producto}</td>
                        <td class="px-4 py-2 text-center">${d.cantidad}</td>
                        <td class="px-4 py-2 text-right">$${d.precio_unitario.toFixed(2)}</td>
                        <td class="px-4 py-2 text-right">$${d.subtotal?.toFixed(2) || (d.cantidad * d.precio_unitario).toFixed(2)}</td>
                    </tr>
                `).join('');
            }

            const html = `
                <div class="space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm font-bold text-gray-600">Código:</p>
                            <p class="font-mono">${pedido.codigo_pedido}</p>
                        </div>
                        <div>
                            <p class="text-sm font-bold text-gray-600">Fecha:</p>
                            <p>${new Date(pedido.fecha_pedido).toLocaleString()}</p>
                        </div>
                    </div>
                    
                    <div>
                        <p class="text-sm font-bold text-gray-600">Cliente:</p>
                        <p>${pedido.usuario_nombre}</p>
                    </div>
                    
                    <div>
                        <p class="text-sm font-bold text-gray-600">Estado:</p>
                        <span class="px-2 py-1 rounded text-white text-sm ${this.getEstadoColor(pedido.estado)}">
                            ${pedido.estado}
                        </span>
                    </div>
                    
                    ${pedido.fecha_entrega ? `
                        <div>
                            <p class="text-sm font-bold text-gray-600">Fecha Entrega:</p>
                            <p>${new Date(pedido.fecha_entrega).toLocaleDateString()}</p>
                        </div>
                    ` : ''}
                    
                    ${pedido.observaciones ? `
                        <div>
                            <p class="text-sm font-bold text-gray-600">Observaciones:</p>
                            <p class="text-gray-700">${pedido.observaciones}</p>
                        </div>
                    ` : ''}
                    
                    <div>
                        <p class="text-sm font-bold text-gray-600 mb-2">Detalles del Pedido:</p>
                        <table class="w-full text-sm">
                            <thead class="bg-gray-50">
                                <tr>
                                    <th class="px-4 py-2 text-left">Producto</th>
                                    <th class="px-4 py-2 text-center">Cant.</th>
                                    <th class="px-4 py-2 text-right">Precio</th>
                                    <th class="px-4 py-2 text-right">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${detallesHtml}
                            </tbody>
                            <tfoot class="bg-gray-50 font-bold">
                                <tr>
                                    <td colspan="3" class="px-4 py-2 text-right">Total:</td>
                                    <td class="px-4 py-2 text-right">$${pedido.total.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            `;

            document.getElementById('detallePedido')!.innerHTML = html;
            document.getElementById('modalDetallePedido')!.classList.remove('hidden');
            document.getElementById('modalDetallePedido')!.classList.add('flex');
            
        } catch (error) {
            console.error('Error cargando detalles:', error);
            M.toast({html: 'Error al cargar detalles del pedido', classes: 'red'});
        }
    }

    async cambiarEstado(id: number) {
        const pedido = this.pedidos.find(p => p.id_pedido === id);
        if (!pedido) return;

        const estados = ['Pendiente', 'En proceso', 'Completado', 'Cancelado'];
        const estadoActual = pedido.estado;
        const opciones = estados.map(e => 
            e === estadoActual ? 
            `<option value="${e}" selected>${e}</option>` : 
            `<option value="${e}">${e}</option>`
        ).join('');

        const html = `
            <div class="space-y-4">
                <p class="font-medium">Cambiar estado del pedido: <span class="font-mono">${pedido.codigo_pedido}</span></p>
                <select id="nuevoEstado" class="w-full border rounded p-2">
                    ${opciones}
                </select>
            </div>
        `;

        document.getElementById('cambiarEstadoContent')!.innerHTML = html;
        document.getElementById('pedidoIdEstado')!.value = id.toString();
        document.getElementById('modalCambiarEstado')!.classList.remove('hidden');
        document.getElementById('modalCambiarEstado')!.classList.add('flex');
    }

    async confirmarCambioEstado() {
        const id = parseInt((document.getElementById('pedidoIdEstado') as HTMLInputElement).value);
        const nuevoEstado = (document.getElementById('nuevoEstado') as HTMLSelectElement).value;

        try {
            await api.put(`/pedidos/${id}/estado`, { estado: nuevoEstado });
            M.toast({html: 'Estado actualizado exitosamente', classes: 'green'});
            this.cerrarModalCambiarEstado();
            this.cargarPedidos();
            
        } catch (error: any) {
            console.error('Error cambiando estado:', error);
            M.toast({html: 'Error al cambiar estado', classes: 'red'});
        }
    }

    cerrarModal() {
        document.getElementById('modalPedido')!.classList.add('hidden');
        document.getElementById('modalPedido')!.classList.remove('flex');
    }

    cerrarModalDetalle() {
        document.getElementById('modalDetallePedido')!.classList.add('hidden');
        document.getElementById('modalDetallePedido')!.classList.remove('flex');
    }

    cerrarModalCambiarEstado() {
        document.getElementById('modalCambiarEstado')!.classList.add('hidden');
        document.getElementById('modalCambiarEstado')!.classList.remove('flex');
    }
}

// Instanciar página
const page = new PedidosPage();

// Hacer funciones accesibles globalmente
(window as any).abrirModalNuevoPedido = () => page.abrirModalNuevo();
(window as any).agregarDetalle = () => page.agregarDetalle();
(window as any).actualizarTotal = () => page.actualizarTotal();
(window as any).cerrarModal = () => page.cerrarModal();
(window as any).verPedido = (id: number) => page.verDetalle(id);
(window as any).cambiarEstadoPedido = (id: number) => page.cambiarEstado(id);
(window as any).cerrarModalDetalle = () => page.cerrarModalDetalle();
(window as any).cerrarModalCambiarEstado = () => page.cerrarModalCambiarEstado();
(window as any).confirmarCambioEstado = () => page.confirmarCambioEstado();