# NDN TaskFlow - Sistema de Gestión de Tareas

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![MySQL](https://img.shields.io/badge/MySQL-8.0-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue)
![Tailwind](https://img.shields.io/badge/Tailwind-3.3-06B6D4)

## Descripción
Sistema de gestión de tareas para microempresas desarrollado con TypeScript, Node.js, MySQL y Tailwind CSS. Permite la creación, asignación y seguimiento de tareas, gestión de usuarios con roles, módulo de pedidos con código único, reportes y notificaciones en tiempo real.

## Características Principales

### Autenticación y Roles
- Login seguro con JWT
- Tres niveles de acceso: Administrador, Encargado, Empleado
- Control de permisos por rol

### Gestión de Usuarios
- CRUD completo de usuarios
- Asignación de roles
- Activación/desactivación de cuentas
- Búsqueda y filtros

### Gestión de Tareas
- Creación y asignación de tareas
- Estados: Pendiente, En progreso, Completada, Retrasada
- Prioridades: Alta, Media, Baja
- Vista Kanban y vista tabla
- Filtros por estado y prioridad

### Módulo de Pedidos
- Código único automático (PED-YYYYMMDD-XXXX)
- Múltiples productos por pedido
- Cálculo automático de totales
- Estados: Pendiente, En proceso, Completado, Cancelado

### Reportes y Estadísticas
- Gráficos interactivos con Chart.js
- Reportes por fechas
- Exportación a PDF
- Estadísticas de tareas y pedidos

### Notificaciones
- Notificaciones en tiempo real
- Marcado como leído/no leído
- Diferentes tipos: info, success, warning, error

### Configuración
- Perfil de usuario
- Cambio de contraseña
- Preferencias de notificaciones
- Temas claro/oscuro
- Copias de seguridad

## Tecnologías Utilizadas

### Backend
- **Node.js** - Entorno de ejecución
- **Express** - Framework web
- **TypeScript** - Tipado estático
- **MySQL2** - Conexión a base de datos
- **JWT** - Autenticación
- **Bcrypt** - Encriptación de contraseñas

### Frontend
- **TypeScript** - Lenguaje principal
- **Tailwind CSS** - Estilos
- **Materialize CSS** - Componentes UI
- **Chart.js** - Gráficos
- **Axios** - Peticiones HTTP

### Base de Datos
- **MySQL 8.0** - Base de datos relacional
- 8 tablas principales: roles, usuarios, tareas, pedidos, detalles_pedido, reportes, notificaciones, configuracion

## Estructura del Proyecto
PROYECTO_NDN_TASKFLOW/
├── backend/
│ ├── src/
│ │ ├── config/ # Configuración de BD
│ │ ├── controllers/ # Lógica de negocio
│ │ ├── models/ # Modelos de datos
│ │ ├── routes/ # Rutas de la API
│ │ ├── middlewares/ # Middlewares (auth)
│ │ ├── utils/ # Utilidades
│ │ └── app.ts # Punto de entrada
│ ├── package.json
│ └── tsconfig.json
│
├── frontend/
│ ├── src/
│ │ ├── pages/ # Páginas del sistema
│ │ │ ├── login/
│ │ │ ├── dashboard/
│ │ │ ├── usuarios/
│ │ │ ├── tareas/
│ │ │ ├── pedidos/
│ │ │ ├── reportes/
│ │ │ ├── notificaciones/
│ │ │ └── configuracion/
│ │ ├── services/ # Servicios API
│ │ ├── components/ # Componentes reutilizables
│ │ └── types/ # Tipos TypeScript
│ ├── public/ # Archivos estáticos
│ ├── package.json
│ └── index.html
│
├── database/
│ ├── migrations/ # Scripts SQL
│ └── seeds/ # Datos de prueba
│
├── docs/ # Documentación
└── README.md

## Instalación y Configuración

### Prerrequisitos
- Node.js 18+ 
- MySQL 8.0+
- Git

### Paso 1: Clonar el repositorio
```bash
git clone https://github.com/ndiazn16/PROYECTO_NDN_TASKFLOW.git
cd PROYECTO_NDN_TASKFLOW