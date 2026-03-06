export interface Usuario {
    id_usuario?: number;
    nombre_completo: string;
    correo: string;
    id_rol: number;
    rol_nombre?: string;
    estado?: 'Activo' | 'Inactivo';
}

export interface Tarea {
    id_tarea?: number;
    titulo: string;
    descripcion?: string;
    prioridad: 'Alta' | 'Media' | 'Baja';
    estado: 'Pendiente' | 'En progreso' | 'Completada' | 'Retrasada';
    fecha_limite?: string;
    id_responsable: number;
    responsable_nombre?: string;
    fecha_creacion?: string;
}

export interface Pedido {
    id_pedido?: number;
    codigo_pedido?: string;
    fecha_pedido?: string;
    estado: 'Pendiente' | 'En proceso' | 'Completado' | 'Cancelado';
    total: number;
    id_usuario: number;
    usuario_nombre?: string;
    observaciones?: string;
    fecha_entrega?: string;
}

export interface DetallePedido {
    producto: string;
    cantidad: number;
    precio_unitario: number;
    subtotal?: number;
}