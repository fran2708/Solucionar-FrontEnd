# Solucion.ar — Frontend

> Plataforma marketplace de servicios end-to-end | Trabajo Final de Ingeniería (TFI)

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-configured-4B32C3?style=for-the-badge&logo=eslint)

---

## Descripción

**Solucion.ar** es una plataforma marketplace que conecta clientes con proveedores de servicios. Este repositorio contiene el frontend completo, una **Single Page Application (SPA)** desarrollada con React 19 y TypeScript como proyecto final de la carrera de Ingeniería en Sistemas de Información (UAI, 2025).

La app implementa flujos diferenciados para **clientes** que buscan y contratan servicios, **proveedores** que publican y gestionan sus ofertas, y **administradores** que gestionan usuarios y permisos.

---

## Funcionalidades

### Para clientes
- Registro e inicio de sesión
- Exploración y búsqueda de servicios disponibles
- Reserva de servicios con selección de fecha/hora
- Flujo de pago integrado
- Historial de reservas y seguimiento de estados
- Sistema de reseñas y calificaciones, con la respuesta del proveedor
- Notificaciones dentro de la plataforma (campanita en la cabecera) sobre reservas y reseñas

### Para proveedores
- Registro como proveedor o conversión de una cuenta existente en proveedor
- Creación y edición de publicaciones de servicios
- Gestión de reservas entrantes (marcar como resuelta o cancelar)
- Dashboard de actividad y reseñas recibidas, con respuesta a cada reseña
- Avisos de reservas nuevas, cancelaciones y reseñas en la campanita

### Para administradores
- Panel de usuarios: listado, edición de datos, restablecimiento de contraseña (clave temporal), bloqueo/desbloqueo y asignación a grupos
- Panel de grupos: alta, edición y baja de grupos, alta de acciones y asignación de acciones a grupos
- Administración de categorías, auditoría de operaciones y reportes con gráficos

### Soporte
- Chat de soporte con [Crisp](https://crisp.chat), opcional (se activa con `VITE_CRISP_WEBSITE_ID`)

---

## Arquitectura del proyecto

```
src/
│
├── main.tsx              # Entry point: rutas (createBrowserRouter), AuthProvider, carga de Crisp
├── App.tsx               # Layout: header, footer y <Outlet />
│
├── services/             # Funciones tipadas para consumo de la API REST (fetch)
│   ├── api.ts            # Cliente base, BASE_URL y manejo del token
│   ├── auth.ts           # Login, registro, perfil y perfil de proveedor
│   ├── user.ts           # Perfil del usuario
│   ├── services.ts       # Servicios y reservas
│   ├── payments.ts       # Pagos
│   ├── adminUsers.ts     # Administración de usuarios
│   └── groups.ts         # Grupos y acciones
│
├── context/
│   └── AuthContext.tsx   # Estado global de autenticación (perfil, permisos, isAdmin)
│
├── components/           # Componentes reutilizables (incluye BarChart.tsx y LineChart.tsx, gráficos SVG sin dependencias)
│   ├── SiteHeader.tsx / SiteFooter.tsx
│   ├── NotificationBell.tsx  # Campanita de notificaciones en la cabecera
│   ├── Protected.tsx     # Rutas que requieren login
│   ├── AdminOnly.tsx     # Rutas que requieren permisos de admin
│   ├── ReservationList.tsx
│   ├── ReservationReviewControls.tsx
│   ├── FavoriteButton.tsx / FavoritesList.tsx  # Corazón de favoritos y lista de "Mis favoritos"
│   └── BecomeProviderPromo.tsx
│
├── pages/                # Vistas por ruta
│   ├── Home.tsx
│   ├── Login.tsx / RegisterUser.tsx / RegisterProvider.tsx
│   ├── Services.tsx / ServiceDetail.tsx
│   ├── CreateService.tsx / EditService.tsx
│   ├── BecomeProvider.tsx
│   ├── Account.tsx
│   ├── MyBookings.tsx
│   ├── Payment.tsx
│   ├── ProviderDashboard.tsx
│   └── admin/            # AdminUsers.tsx, AdminGroups.tsx, AdminCategories.tsx, AdminAudit.tsx, AdminReports.tsx
│
├── styles/               # CSS global y por vista
│
└── utils/                # Helpers: fechas, reservas, filtros de servicios, hook de favoritos
```

### Rutas

| Ruta | Vista | Acceso |
|---|---|---|
| `/` | Home | Público |
| `/login`, `/register`, `/register-provider` | Login y registro | Público |
| `/services`, `/services/:id` | Listado y detalle de servicios | Login |
| `/services/new`, `/services/:id/edit` | Crear / editar servicio | Login |
| `/terms` | Términos y privacidad (enlazada desde el pie de página) | Público |
| `/become-provider` | Convertirse en proveedor | Login |
| `/account` | Cuenta del usuario (perfil, reservas, reseñas y favoritos) | Login |
| `/my-bookings` | Mis reservas, y los pagos sin terminar para retomarlos o descartarlos | Login |
| `/provider` | Dashboard del proveedor | Login |
| `/payments/new`, `/payments/:id` | Pago | Login |
| `/admin/users`, `/admin/groups`, `/admin/categories`, `/admin/audit`, `/admin/reports` | Panel de administración: usuarios, grupos, categorías, auditoría y reportes | Admin |

---

## Stack Técnico

| Categoría | Tecnología |
|---|---|
| Framework | React 19 |
| Lenguaje | TypeScript 5.9 |
| Build tool | Vite 7 + SWC |
| Estilos | CSS propio (`src/styles/`) |
| Routing | React Router v7 |
| Estado global | React Context (`AuthContext`) |
| HTTP Client | Fetch API (servicios tipados) |
| Chat de soporte | Crisp (opcional) |
| Linting | ESLint + typescript-eslint |

---

## Instalación y ejecución local

### Prerrequisitos

- Node.js 20.19+ o 22.12+ (requerido por Vite 7)
- npm o yarn
- Backend de Solucion.ar corriendo (ver [Solucionar-BackEnd](https://github.com/fran2708/Solucionar-BackEnd))

### 1. Clonar el repositorio

```bash
git clone https://github.com/fran2708/Solucionar-FrontEnd.git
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

# Opcional: activa el chat de soporte de Crisp
VITE_CRISP_WEBSITE_ID=tu-website-id
```

Si `VITE_API_URL` no está definida, la app usa `http://127.0.0.1:8000`.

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

## Manejo de autenticación

La app implementa un sistema de autenticación stateless basado en **JWT**:

- El access token se guarda en `localStorage` (`access_token`) y se adjunta como `Bearer` en cada request a endpoints protegidos
- Rutas protegidas mediante el componente `<Protected>`, que redirige a `/login` si no hay token
- Permisos basados en el modelo de **grupos y acciones** del backend: `AuthContext` expone las acciones del usuario, y `<AdminOnly>` restringe el panel de administración a quienes tienen la acción `admin:acceder`. Cada operación del backend exige su propia acción, y los botones de reservas (Aceptar, Rechazar o Cancelar, Marcar resuelta) y la respuesta a reseñas solo aparecen si el usuario tiene la acción correspondiente

---

## Calidad de código

Este repositorio usa **ESLint** con las configuraciones recomendadas de JavaScript, typescript-eslint, React Hooks y React Refresh:

```bash
npm run lint         # Verificar errores
npm run build        # Chequeo de tipos (tsc -b) + build
```

La extensión recomendada para VS Code es [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint).

---

## Tests end-to-end (Playwright)

Los tests E2E están en `e2e/` y prueban los flujos reales contra el backend:

| Archivo | Flujo |
|---|---|
| `home.spec.ts` | La home carga |
| `page-titles.spec.ts` | Título de la pestaña por página (la home y cada sección, incluido el panel de administración) y ícono propio en lugar del de Vite |
| `auth.spec.ts` | Registro, login, logout, credenciales inválidas y rutas protegidas |
| `provider.spec.ts` | Un usuario se hace proveedor y publica un servicio |
| `favorites.spec.ts` | Favoritos: marcar y quitar desde la tarjeta y el detalle (API y pantalla), la lista en Mi cuenta, servicio propio o desactivado, contador del proveedor, y que sin la acción `favoritos:gestionar` no hay corazones ni pestaña (403 en la API) |
| `provider-income.spec.ts` | El pago queda retenido hasta que el proveedor completa el trabajo (ingresos en 0 y monto retenido); si el cliente cancela una reserva aceptada, el proveedor recibe el importe menos la comisión; si se devuelve el pago no hay ingreso ni retenido |
| `reports-indicators.spec.ts` | Indicadores nuevos: el panel del proveedor (Mi cuenta) muestra ingresos, favoritos y guardados sin reservar por servicio; el dashboard devuelve tasas y desglose; el admin ve los indicadores en Reportes (pagos, categorías, usuarios nuevos, servicios sin reservas, guardados sin reservar) |
| `booking.spec.ts` | El cliente reserva y paga (gateway simulado) y el proveedor acepta la reserva y la marca como resuelta |
| `atomic-permissions.spec.ts` | Una acción por operación: un grupo con una sola acción de administración solo puede hacer eso (usuarios, auditoría, reportes, grupos), la pantalla de usuarios solo ofrece las operaciones permitidas, y un proveedor con solo `reservas:aceptar` no puede rechazar ni resolver ni ve esos botones |
| `accept-reject.spec.ts` | El proveedor acepta una reserva pendiente; la rechaza con un motivo opcional que ve el cliente y el pago pasa a devuelto; cancelar una aceptada también devuelve el pago |
| `pending-payments.spec.ts` | Un pago sin terminar se retoma desde Mis reservas (alcanzable desde el encabezado) o se descarta, un pago descartado no se puede pagar, y las reglas del endpoint de descartar |
| `admin-users.spec.ts` | El admin edita los datos de un usuario (con auditoría de valores anteriores y nuevos) y restablece su contraseña; validación de email repetido y nombre vacío; solo para administradores |
| `admin.spec.ts` | Un usuario sin permisos no entra a `/admin`; el admin ve usuarios y grupos; crea, renombra y elimina un grupo con diálogos propios |
| `notifications.spec.ts` | Avisos por reserva nueva, resuelta o cancelada, reseña y respuesta; la campanita cuenta, abre y descuenta los avisos; los avisos de un usuario no son accesibles para otro |
| `review-replies.spec.ts` | El proveedor responde una reseña y el cliente la ve; solo el proveedor del servicio puede responder, una sola vez y con texto |
| `categories.spec.ts` | El admin crea, edita y elimina una categoría desde `/admin/categories` (la edición queda en la auditoría con valores anteriores y nuevos; cancelar o guardar sin cambios no modifica nada); no se repite un slug ni se arman ciclos de padres; no se elimina una con servicios; un usuario común no puede administrarlas |
| `audit-trace.spec.ts` | Trazabilidad de la reserva (alta y cambio de estado) y del servicio (alta, cambio de precio y baja) con valores anteriores y nuevos, y su vista filtrada en el panel de auditoría |
| `footer.spec.ts` | Pie de página legible (enlaces, logo y textos), columnas apiladas en celular, y los enlaces "Cómo funciona" y "Conviértete en proveedor" llevan a su destino, y el de "Términos y privacidad" abre su página |
| `account-profile.spec.ts` | Resumen del perfil (nombre, email, tipo de cuenta), y que datos personales y cambio de contraseña sean tarjetas separadas que entran en la pantalla en escritorio y celular |
| `security.spec.ts` | Cambio de contraseña, auditoría de login/logout, acceso restringido a auditoría y reportes, y alta, edición y baja de grupos |
| `reservation-rules.spec.ts` | Reglas de `PATCH /reservations/{id}/status` (404, 403 y 400; no se completa sin aceptar ni se acepta dos veces) y límites de la calificación de reseñas |
| `reviews.spec.ts` | El cliente reseña una reserva completada; no se puede reseñar una pendiente, reseñar dos veces ni reseñar como proveedor |
| `cancellations.spec.ts` | El cliente cancela (con diálogo de confirmación) y el proveedor rechaza una reserva pendiente y cada uno ve quién canceló; si cancela el cliente antes de que el proveedor acepte, el pago se devuelve y se le avisa; si ya estaba aceptada, no se devuelve; no se cancela una completada ni una reserva ajena |

### Requisitos

- El backend ([Solucionar-BackEnd](https://github.com/fran2708/Solucionar-BackEnd)) clonado al lado de este repo (`../Solucionar-BackEnd`) con su `venv` instalado.
- Una base PostgreSQL **solo para tests** (por ejemplo, una branch de Neon). Los tests crean usuarios, servicios, reservas y pagos, y un usuario admin de prueba (`e2e-admin@example.test`).

```bash
cp .env.e2e.example .env.e2e.local   # completar E2E_DATABASE_URL (archivo ignorado por git)
npx playwright install chromium      # solo la primera vez: descarga el navegador
```

`playwright.config.ts` se niega a correr si falta `E2E_DATABASE_URL` o si es la misma base que usa el backend en su `.env`.

### Ejecución

```bash
npm run test:e2e                  # corre los tests en modo headless
npm run test:e2e:ui               # modo interactivo de Playwright
npx playwright show-report        # abre el reporte HTML de la última corrida
```

Playwright levanta todo por su cuenta, en puertos propios para no mezclarse con el entorno de desarrollo:

1. El backend en `http://127.0.0.1:8001` contra la base de test (aplica `alembic upgrade head` antes).
2. El frontend en `http://localhost:5174` apuntando a ese backend.
3. `e2e/global-setup.ts` crea o actualiza el usuario admin de prueba (`e2e/seed_admin.py`).

Durante los tests se bloquea cualquier request que no vaya a esos dos servidores. Los resultados (`test-results/`, `playwright-report/`) están en `.gitignore`.

---

## Repositorio Backend

La API que consume esta aplicación se encuentra en:
[Solucionar-BackEnd](https://github.com/fran2708/Solucionar-BackEnd)

---

## Autor

**Franco Paladini**
[GitHub](https://github.com/fran2708)
