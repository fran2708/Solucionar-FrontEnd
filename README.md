# Solucion.ar — Frontend

> Plataforma marketplace de servicios end-to-end | Trabajo Final de Ingeniería (TFI)

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-configured-4B32C3?style=for-the-badge&logo=eslint)

---

## 📋 Descripción

**Solucion.ar** es una plataforma marketplace que conecta clientes con proveedores de servicios. Este repositorio contiene el frontend completo, una **Single Page Application (SPA)** desarrollada con React 19 y TypeScript como proyecto final de la carrera de Ingeniería en Sistemas de Información (UAI, 2025).

La app implementa flujos diferenciados para dos tipos de usuarios: **clientes** que buscan y contratan servicios, y **proveedores** que publican y gestionan sus ofertas.

---

## ✨ Funcionalidades

### Para clientes
- Registro e inicio de sesión
- Exploración y búsqueda de servicios disponibles
- Reserva de servicios con selección de fecha/hora
- Flujo de pago integrado
- Historial de reservas y seguimiento de estados
- Sistema de reseñas y calificaciones

### Para proveedores
- Registro como proveedor con perfil completo
- Creación y gestión de publicaciones de servicios
- Gestión de reservas entrantes (confirmar/rechazar/completar)
- Dashboard de actividad y reseñas recibidas

---

## 🏗️ Arquitectura del proyecto

```
src/
│
├── api/                  # Servicios tipados para consumo de la API REST
│   ├── authService.ts    # Login, registro, perfil
│   ├── servicesApi.ts    # CRUD de servicios
│   ├── bookingsApi.ts    # Reservas
│   ├── reviewsApi.ts     # Reseñas
│   └── paymentsApi.ts    # Pagos
│
├── components/           # Componentes reutilizables
│   ├── common/           # Botones, inputs, modales, loaders
│   ├── services/         # Cards de servicios, filtros
│   ├── bookings/         # Lista de reservas, estado badges
│   └── layout/           # Navbar, Footer, ProtectedRoute
│
├── pages/                # Vistas por ruta
│   ├── Home.tsx
│   ├── Login.tsx / Register.tsx
│   ├── ServiceDetail.tsx
│   ├── BookingFlow.tsx
│   ├── Dashboard/        # Vistas del proveedor
│   └── Profile.tsx
│
├── store/                # Estado global con Redux Toolkit
│   ├── authSlice.ts      # Usuario autenticado y tokens
│   └── store.ts
│
├── hooks/                # Custom hooks
│   └── useAuth.ts
│
├── types/                # Tipos e interfaces TypeScript
│   └── index.ts
│
└── utils/                # Helpers: token handling, formatters, validators
```

---

## ⚙️ Stack Técnico

| Categoría | Tecnología |
|---|---|
| Framework | React 19 |
| Lenguaje | TypeScript 5 |
| Build tool | Vite + SWC |
| Estilos | TailwindCSS |
| Routing | React Router v6 |
| Estado global | Redux Toolkit |
| HTTP Client | Fetch API (servicios tipados) |
| Linting | ESLint (configuración estricta) |

---

## 🚀 Instalación y ejecución local

### Prerrequisitos

- Node.js 18+
- npm o yarn
- Backend de Solucion.ar corriendo (ver [Solucionar-BackEnd](https://github.com/FacundoKinderknecht/Solucionar-BackEnd))

### 1. Clonar el repositorio

```bash
git clone https://github.com/FacundoKinderknecht/Solucionar-FrontEnd.git
cd Solucionar-FrontEnd
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear un archivo `.env` en la raíz del proyecto:

```env
VITE_API_URL=http://localhost:8000
```

### 4. Correr la aplicación en desarrollo

```bash
npm run dev
```

La app estará disponible en `http://localhost:5173`

### 5. Build para producción

```bash
npm run build
```

---

## 🔐 Manejo de autenticación

La app implementa un sistema de autenticación stateless basado en **JWT**:

- Los tokens se almacenan de forma segura y se adjuntan automáticamente en cada request a endpoints protegidos
- Rutas protegidas mediante el componente `<ProtectedRoute>` con redirección automática
- Flujos diferenciados según el rol del usuario (`client` / `provider`)
- Refresh y expiración de tokens manejados transparentemente

---

## 🧹 Calidad de código

Este repositorio usa **ESLint** con configuración estricta para TypeScript y React:

```bash
npm run lint         # Verificar errores
npm run lint:fix     # Corregir automáticamente
```

La extensión recomendada para VS Code es [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint).

---

## 🔗 Repositorio Backend

La API que consume esta aplicación se encuentra en:
[Solucionar-BackEnd](https://github.com/FacundoKinderknecht/Solucionar-BackEnd)

---

## 👤 Autor

**Facundo Kinderknecht**
[LinkedIn](https://linkedin.com/in/facundo-kinderknecht) · [GitHub](https://github.com/FacundoKinderknecht)
