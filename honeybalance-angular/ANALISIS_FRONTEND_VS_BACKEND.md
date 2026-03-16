# Analisis de Inconsistencias: Frontend (Angular) vs Backend (.NET)

> Fecha de analisis: 2026-03-14
> Frontend: `honeybalance-angular/` (Angular 19+)
> Backend: `HoneyBack/` (.NET 8 + SQL Server + JWT)

---

## TABLA DE CONTENIDOS

1. [Resumen Ejecutivo](#resumen-ejecutivo)
2. [Lo que esta BIEN](#lo-que-esta-bien)
3. [Problemas Criticos](#problemas-criticos)
4. [Codigo Basura / No Utilizado](#codigo-basura--no-utilizado)
5. [Inconsistencias Frontend vs Backend](#inconsistencias-frontend-vs-backend)
6. [Plan de Accion para Arreglar el Backend](#plan-de-accion-para-arreglar-el-backend)

---

## RESUMEN EJECUTIVO

El proyecto tiene **dos sistemas de autenticacion coexistiendo** (uno legacy inseguro y el actual con JWT), **funcionalidades completas en el backend que el frontend nunca usa**, y **features del frontend que solo viven en localStorage sin sincronizar con el backend**. Hay aproximadamente un 40-50% de codigo backend que es basura o no se utiliza activamente.

### Mapa de uso real (Frontend -> Backend)

| Funcionalidad                   | Frontend                        | Backend                             | Estado                                                           |
| ------------------------------- | ------------------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| Auth (login/register/password)  | `AuthService`                   | `AuthController`                    | CONECTADO                                                        |
| Metas de Ahorro                 | `MetasService`                  | `MetasAhorroController`             | CONECTADO                                                        |
| Configuraciones Usuario         | `ConfiguracionesUsuarioService` | `ConfiguracionesUsuarioController`  | CONECTADO                                                        |
| Transacciones (Mis Gastos)      | `DashboardPersonalService`      | `TransaccionesController`           | **DESCONECTADO** (solo localStorage)                             |
| Entornos Personales (6 modulos) | `EntornoStorageService`         | -- (no existe)                      | **SOLO LOCAL**                                                   |
| Contacto                        | `MensajesContactoService`       | `MensajesContactoController`        | PARCIAL (servicio existe, componente usa otra ruta)              |
| Reportes                        | `ReportesService`               | `ReportesController`                | **NO SE USA** (servicio existe pero ningun componente lo invoca) |
| Sesiones                        | `SesionesService`               | `SesionesController`                | **NO SE USA** (marcado "para uso futuro")                        |
| Usuarios CRUD                   | `UsuariosService`               | `UsuariosController`                | **NO SE USA** (marcado "para uso futuro")                        |
| Categorias                      | -- (no hay servicio)            | `CategoriasTransaccionesController` | **NO SE USA**                                                    |
| Estadisticas Mensuales          | -- (no hay servicio)            | `EstadisticasMensualesController`   | **NO SE USA**                                                    |
| Templates                       | -- (no hay servicio)            | `TemplatesController`               | **NO SE USA**                                                    |

---

## LO QUE ESTA BIEN

### Backend

1. **AuthController** - Bien implementado con JWT, BCrypt, migracion automatica de passwords legacy, y flujo de forgot/reset password con codigos de 6 digitos.
2. **MetasAhorroController** - CRUD completo con validacion de propiedad (un usuario solo ve sus metas). Endpoint de PATCH para actualizar monto y POST para completar meta. Consistente con lo que espera el frontend.
3. **ConfiguracionesUsuarioController** - CRUD con validacion de propiedad. Endpoint para marcar como veterano (tour). Alineado con el frontend.
4. **TransaccionesController** - Backend bien implementado con endpoints de filtrado por tipo, categoria, periodo y resumen mensual. _El problema es que el frontend no lo usa._
5. **Seguridad JWT** - Todos los controllers tienen `[Authorize]` global con `User.GetUserId()` consistente via extension method.
6. **Validacion de propiedad** - Todos los controllers validan que el `usuarioId` del JWT coincida con el recurso solicitado antes de retornarlo.
7. **Program.cs** - CORS configurado, migraciones automaticas para Docker, health checks, Swagger con Bearer.
8. **DTOs separados correctamente** - Create, Update y Response DTOs para cada entidad. Validaciones con DataAnnotations.

### Frontend

1. **AuthService (nuevo)** - Usa correctamente `/api/auth/login`, `/api/auth/register`, `/api/auth/me`, cambiar password, forgot/reset password.
2. **Auth interceptor** - Agrega `Authorization: Bearer` a todas las requests al backend. Maneja 401/403 correctamente.
3. **Auth guard** - Protege rutas del dashboard.
4. **MetasService** - Usa correctamente los endpoints del backend para CRUD de metas.
5. **ConfiguracionesUsuarioService** - Usa correctamente los endpoints del backend.
6. **Entornos Personales** - Aunque son solo localStorage, la implementacion con services/modelos/components es solida y modular.

---

## PROBLEMAS CRITICOS

### 1. TRANSACCIONES NO SE SINCRONIZAN CON EL BACKEND

**Severidad: CRITICA**

El modulo de "Mis Gastos" (`TransaccionesComponent`) usa `DashboardPersonalService` que almacena transacciones **solo en localStorage**. Si el usuario cambia de navegador o limpia datos, pierde todo.

- **Backend tiene**: `TransaccionesController` completo con CRUD + filtros + resumen mensual
- **Frontend tiene**: DTOs definidos en `api-models.ts` (`TransaccionCreateDto`, `TransaccionResponseDto`) pero **ningun servicio los usa**
- **Frontend usa**: `DashboardPersonalService` que lee/escribe de `localStorage.honeybalance_transacciones_personal`

**Archivos afectados:**

- `honeybalance-angular/src/app/features/dashboard/services/dashboard-personal.service.ts` - Solo usa localStorage
- `honeybalance-angular/src/app/features/transacciones/transacciones.component.ts` - Consume el service local
- `honeybalance-angular/src/app/features/dashboard/components/mi-resumen/` - KPIs y graficas usan datos locales
- `HoneyBack/Controllers/TransaccionesController.cs` - Backend listo pero sin consumidores

### 2. DOS SISTEMAS DE AUTH COEXISTIENDO

**Severidad: ALTA**

- **`ApiService`** (legacy): Hace login buscando TODOS los usuarios con `GET /api/usuarios`, compara email en el cliente, NO valida password, genera token localmente con `Math.random()`, hashea passwords con `btoa()` (base64).
- **`AuthService`** (actual): Usa `POST /api/auth/login` con JWT real del backend, BCrypt, etc.

El `AuthService` es el que se usa activamente, pero `ApiService` sigue existiendo en el codigo y tiene un metodo `contact()` que apunta a `/api/contact` (endpoint que **no existe en el backend**).

**Archivos afectados:**

- `honeybalance-angular/src/app/core/services/api.service.ts` - LEGACY, debe eliminarse
- `honeybalance-angular/src/app/core/services/auth.service.ts` - ACTUAL, mantener

### 3. ENDPOINT `/api/contact` NO EXISTE EN EL BACKEND

**Severidad: MEDIA**

El `ApiService.contact()` en el frontend llama a `POST /api/contact`, pero el backend tiene `MensajesContactoController` que escucha en `POST /api/MensajesContacto`. El modal de contacto no funciona si usa el ApiService legacy.

**Archivos afectados:**

- `honeybalance-angular/src/app/core/services/api.service.ts:163` - Llama a `/api/contact`
- `honeybalance-angular/src/app/layout/modals/contact-modal/contact-modal.component.ts` - Usa esta funcion
- `HoneyBack/Controllers/MensajesContactoController.cs` - Escucha en `/api/MensajesContacto`

---

## CODIGO BASURA / NO UTILIZADO

### En el Backend

| Controller/Servicio                 | Ruta                             | Problema                                                                                                                                                                          |
| ----------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TemplatesController`               | `/api/Templates/*`               | **BASURA** - No existe servicio, componente ni modelo en el frontend. Ningun feature lo usa.                                                                                      |
| `EstadisticasMensualesController`   | `/api/EstadisticasMensuales/*`   | **BASURA** - El frontend tiene un interface `EstadisticaMensual` en `api-models.ts` pero ningun servicio consume estos endpoints.                                                 |
| `CategoriasTransaccionesController` | `/api/CategoriasTransacciones/*` | **BASURA** - No se usa en el frontend. Las transacciones del frontend usan categorias como strings hardcodeados localmente.                                                       |
| `SesionesController`                | `/api/Sesiones/*`                | **PARCIALMENTE BASURA** - El `AuthController` usa `ISesionesService` internamente para crear sesiones en login. Pero el controller REST expuesto no se consume desde el frontend. |
| `UsuariosController`                | `/api/Usuarios/*`                | **DUPLICADO/BASURA** - El `AuthController` ya expone `/api/auth/me` para obtener el usuario actual. `UsuariosController` expone endpoints redundantes que el frontend no usa.     |
| `ReportesController`                | `/api/Reportes/*`                | **BASURA** - El `ReportesService` existe en el frontend pero ningun componente lo inyecta ni lo usa. El `ReportModalComponent` deberia usarlo pero no lo hace.                    |

**Resumen del backend:**

| Tipo        | Cantidad | Usados                                                                           | No usados |
| ----------- | -------- | -------------------------------------------------------------------------------- | --------- |
| Controllers | 11       | 3 (Auth, MetasAhorro, ConfiguracionesUsuario)                                    | 8         |
| Servicios   | 12       | 5 (Usuarios*, Sesiones*, JWT, MetasAhorro, ConfiguracionesUsuario, Email)        | 7         |
| Tablas BD   | 11       | 5 (Usuarios, Sesiones, MetasAhorro, ConfiguracionesUsuario, PasswordResetTokens) | 6         |

> \* Usuarios y Sesiones se usan internamente dentro de AuthController, pero sus controllers REST no se consumen.

### En el Frontend

| Servicio                  | Archivo                                      | Problema                                                                                                                    |
| ------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ApiService`              | `core/services/api.service.ts`               | **LEGACY** - Completamente reemplazado por `AuthService`. Login inseguro sin validacion de password.                        |
| `SesionesService`         | `core/services/sesiones.service.ts`          | **NO SE USA** - Tiene comentario "prepared for future use". Ningun componente lo inyecta.                                   |
| `UsuariosService`         | `core/services/usuarios.service.ts`          | **NO SE USA** - Tiene comentario "prepared for future use". Ningun componente lo inyecta.                                   |
| `ReportesService`         | `core/services/reportes.service.ts`          | **NO SE USA** - Ningun componente lo inyecta.                                                                               |
| `MensajesContactoService` | `core/services/mensajes-contacto.service.ts` | **PARCIAL** - Existe pero el `ContactModalComponent` usa `ApiService.contact()` en su lugar.                                |
| DTOs de Transacciones     | `core/models/api-models.ts`                  | **NO SE USAN** - `TransaccionCreateDto`, `TransaccionUpdateDto`, `TransaccionResponseDto` definidos pero ninguno importado. |
| `EstadisticaMensual`      | `core/models/api-models.ts`                  | **NO SE USA** - Interface definida pero nunca importada.                                                                    |

---

## INCONSISTENCIAS FRONTEND VS BACKEND

### 1. Esquema de datos de ConfiguracionUsuario

| Campo                        | Frontend (modelo)          | Backend (DTO/Response)                                  | Inconsistencia        |
| ---------------------------- | -------------------------- | ------------------------------------------------------- | --------------------- |
| `tema`                       | `string`                   | `string`                                                | OK                    |
| `idioma`                     | `string`                   | `string`                                                | OK                    |
| `formatoFecha`               | `string`                   | `string`                                                | OK                    |
| `monedaPreferida`            | `string`                   | `string`                                                | OK                    |
| `nombreUsuario`              | `string?`                  | `string?`                                               | OK                    |
| `avatarUrl`                  | `string?`                  | `string?`                                               | OK                    |
| `esVeterano`                 | `boolean?`                 | `bool?`                                                 | OK                    |
| `notificaciones`             | `boolean` (un solo campo)  | `NotificacionesEmail` + `NotificacionesPush` (2 campos) | **INCONSISTENTE**     |
| `timezone`                   | No existe en frontend      | `string` (backend)                                      | **FALTA en frontend** |
| `primeraVez`                 | No existe en frontend      | `bool` (backend)                                        | **FALTA en frontend** |
| `configuracionPersonalizada` | No existe en frontend      | `string?` (backend)                                     | **FALTA en frontend** |
| `avatarBase64`               | Existe en frontend (local) | No existe en backend                                    | **FALTA en backend**  |
| `sincronizadoConBackend`     | Existe en frontend (local) | No existe en backend                                    | Solo local, OK        |

### 2. Modelos de Transaccion

| Campo                    | Frontend (local `Transaccion`) | Backend (`TransaccionResponseDto`) | Inconsistencia                   |
| ------------------------ | ------------------------------ | ---------------------------------- | -------------------------------- |
| `id` / `transaccionId`   | `id: number`                   | `TransaccionId: int`               | Nombre diferente                 |
| `fecha`                  | `string`                       | `string` (formato YYYY-MM-DD)      | OK si frontend usa mismo formato |
| `descripcion` / `nombre` | `descripcion: string`          | `Nombre: string`                   | **NOMBRES DIFERENTES**           |
| `monto`                  | `number`                       | `decimal`                          | OK                               |
| `categoria`              | `string`                       | `string?`                          | OK                               |
| `tipo`                   | No existe                      | `string` (ingreso/gasto)           | **FALTA en frontend local**      |
| `usuarioId`              | No existe                      | `int`                              | **FALTA en frontend local**      |

### 3. Modelo de Mensajes de Contacto

| Campo       | Frontend (`ContactRequest` en ApiService) | Backend (`MensajesContacto` entity)           |
| ----------- | ----------------------------------------- | --------------------------------------------- |
| `name`      | si                                        | `Nombre`                                      |
| `email`     | si                                        | `Email`                                       |
| `message`   | si                                        | `Mensaje`                                     |
| `asunto`    | no                                        | si (campo `Asunto` en BD)                     |
| `usuarioId` | no                                        | si (se agrega automaticamente si autenticado) |

El frontend envia `{name, email, message}` pero a un endpoint que no existe (`/api/contact`). Deberia usar `/api/MensajesContacto` con el modelo `MensajesContacto`.

### 4. MetasAhorro - Campo `porcentajeAvance`

- **Backend**: `PorcentajeAvance` es una propiedad computada en `MetaAhorroResponseDto` (`MontoActual/MontoObjetivo * 100`)
- **Frontend**: `porcentajeAvance` existe en el interface `MetaAhorroResponseDto` en `api-models.ts`
- **Estado**: OK - Consistente

### 5. El frontend tiene `Cuenta` como modelo pero no existe en el backend

`DashboardPersonalService` define un interface `Cuenta {id, nombre, saldo, color, tipo}` pero no hay tabla ni endpoint para "cuentas" en el backend. Es un modelo fantasma sin uso.

---

## PLAN DE ACCION PARA ARREGLAR EL BACKEND

### FASE 1: Limpieza de codigo muerto (Prioridad: ALTA)

> Objetivo: Eliminar la basura que ensucia el proyecto y confunde.

**Paso 1.1 - Eliminar del Backend:**

- [ ] `Controllers/TemplatesController.cs` - No se usa
- [ ] `Controllers/EstadisticasMensualesController.cs` - No se usa
- [ ] `Controllers/CategoriasTransaccionesController.cs` - No se usa
- [ ] `Controllers/ReportesController.cs` - No se usa
- [ ] `Servicios/ITemplatesService.cs` + `TemplatesService.cs`
- [ ] `Servicios/IEstadisticasMensualesService.cs` + `EstadisticasMensualesService.cs`
- [ ] `Servicios/ICategoriasTransaccionesService.cs` + `CategoriasTransaccionesService.cs`
- [ ] `Servicios/IReportesService.cs` + `ReportesService.cs`
- [ ] `Models/Template.cs`
- [ ] `Models/EstadisticasMensuale.cs`
- [ ] `Models/CategoriasTransaccione.cs`
- [ ] `Models/Reporte.cs`
- [ ] DTOs correspondientes en `DataTransferObjects.cs` (Template*, EstadisticaMensual*, CategoriaTransaccion*, Reporte*)
- [ ] Remover registros de DI en `Program.cs` para servicios eliminados
- [ ] Remover DbSets de `HoneyBalanceDbContext.cs` para entidades eliminadas
- [ ] Crear migracion para eliminar tablas: `Templates`, `EstadisticasMensuales`, `CategoriasTransacciones`, `Reportes`

**Paso 1.2 - Evaluar el Controller de Sesiones:**

- [ ] `SesionesController` se puede reducir o eliminar. El `AuthController` ya usa `ISesionesService` para crear/eliminar sesiones. El controller REST expuesto es innecesario. Si se quiere mantener el endpoint `POST limpiar-expiradas` como job, moverlo a un endpoint de mantenimiento.

**Paso 1.3 - Evaluar el Controller de Usuarios:**

- [ ] `UsuariosController` es redundante con `AuthController.GetCurrentUser()` (`GET /api/auth/me`). El endpoint `PUT /api/usuarios/{id}` para actualizar perfil podria ser util, pero actualmente no se usa. Decidir si se queda o se mueve la funcionalidad a `AuthController`.

**Paso 1.4 - Eliminar del Frontend:**

- [ ] `core/services/api.service.ts` - Legacy, reemplazado por AuthService
- [ ] `core/services/sesiones.service.ts` - No se usa
- [ ] `core/services/usuarios.service.ts` - No se usa
- [ ] `core/services/reportes.service.ts` - No se usa
- [ ] Interfaces no usadas en `core/models/api-models.ts`: `EstadisticaMensual`, `TransaccionCreateDto`, `TransaccionUpdateDto`, `TransaccionResponseDto` _(no eliminar todavia si se va a conectar transacciones)_

---

### FASE 2: Conectar Transacciones al Backend (Prioridad: CRITICA)

> Objetivo: Que las transacciones (ingresos/gastos) se persistan en la BD en lugar de localStorage.

**Paso 2.1 - Crear un `TransaccionesService` en el frontend:**

- [ ] Crear `features/transacciones/services/transacciones.service.ts`
- [ ] Implementar metodos que llamen a los endpoints existentes del backend:
  - `GET /api/Transacciones` - Obtener mis transacciones
  - `POST /api/Transacciones` - Crear transaccion
  - `PUT /api/Transacciones/{id}` - Editar transaccion
  - `DELETE /api/Transacciones/{id}` - Eliminar transaccion
  - `GET /api/Transacciones/usuario/{id}/resumen/{anio}/{mes}` - Resumen mensual para KPIs

**Paso 2.2 - Adaptar el modelo de transaccion del frontend:**

- [ ] El modelo local `Transaccion` usa `descripcion`, el backend usa `nombre`. Alinear el frontend para usar `nombre`.
- [ ] Agregar campo `tipo` (ingreso/gasto) que no existe en el modelo local actual.
- [ ] Adaptar `TransaccionesComponent` para usar el nuevo servicio HTTP en lugar de localStorage.

**Paso 2.3 - Migrar datos locales (opcional):**

- [ ] Al primer login despues de la migracion, leer transacciones de localStorage y enviarlas al backend via POST. Luego borrar localStorage.

**Paso 2.4 - Actualizar Dashboard:**

- [ ] `MiResumenComponent`, `GraficaFlujoComponent`, `KpiCardComponent`, `TransaccionesRecientesComponent` deben leer de los nuevos datos del backend en lugar de `DashboardPersonalService`.
- [ ] Usar el endpoint de resumen mensual del backend para los KPIs (total ingresos, total gastos, balance).

---

### FASE 3: Arreglar Contacto (Prioridad: MEDIA)

> Objetivo: Que el formulario de contacto funcione correctamente.

- [ ] El `ContactModalComponent` debe usar `MensajesContactoService.crear()` apuntando a `POST /api/MensajesContacto` en lugar de `ApiService.contact()` que apunta a `/api/contact` (inexistente).
- [ ] Alinear el modelo: el frontend envia `{name, email, message}` pero el backend espera la entidad `MensajesContacto` con campos `{nombre, email, mensaje}`.
- [ ] Opcion: crear un DTO `MensajeContactoCreateDto` especifico en el frontend para claridad.

---

### FASE 4: Alinear ConfiguracionUsuario (Prioridad: BAJA)

> Objetivo: Que el modelo del frontend refleje exactamente lo que el backend maneja.

- [ ] El frontend usa un solo campo `notificaciones: boolean`. El backend tiene `NotificacionesEmail` y `NotificacionesPush` separados. Decidir si el frontend necesita esa granularidad o simplificar el backend.
- [ ] Agregar soporte para `timezone` y `primeraVez` en el frontend si se van a usar.
- [ ] El frontend guarda `avatarBase64` localmente pero el backend espera `avatarUrl`. Decidir si el avatar se sube como base64 al backend o se usa un servicio de almacenamiento con URL.

---

### FASE 5: Entornos Personales - Persistencia (Prioridad: BAJA - FUTURA)

> Objetivo: Evaluar si los 6 modulos de entornos personales necesitan persistencia en backend.

Los entornos personales (Presupuesto, Ahorro Meta, Deudas, Gastos Hormiga, Fondo Emergencia, Suscripciones) actualmente viven solo en localStorage. Si se quiere que el usuario no pierda datos entre dispositivos, habia que:

- [ ] Crear una tabla generica tipo `EntornosPersonales(id, usuarioId, moduloClave, datosJson, fechaCreacion, fechaActualizacion)` en el backend.
- [ ] Crear un controller y service para CRUD de entornos.
- [ ] Crear un service en el frontend que sincronice con el backend.

Esto es un feature grande y puede esperar. Los datos de entornos son herramientas de calculo, no registros transaccionales, asi que localStorage puede ser suficiente por ahora.

---

## RESUMEN VISUAL DEL ESTADO ACTUAL

```
FRONTEND                          BACKEND
========                          =======

[AuthService] ----POST/GET----->  [AuthController]           OK
[MetasService] ---CRUD-------->  [MetasAhorroController]     OK
[ConfigService] --CRUD-------->  [ConfiguracionesUsuario]    OK

[DashboardPersonalService]         [TransaccionesController]  DESCONECTADO
  (solo localStorage)              (listo, sin consumidores)

[ApiService] ---/api/contact-->   ???                        ROTO (no existe)
                                  [MensajesContactoController] (endpoint diferente)

[EntornoStorageService]            ---                       SOLO LOCAL
  (localStorage)                   (no hay endpoints)

--- (nada) ---                    [TemplatesController]       BASURA
--- (nada) ---                    [EstadisticasController]    BASURA
--- (nada) ---                    [CategoriasController]      BASURA
--- (nada) ---                    [ReportesController]        BASURA
[ReportesService] (no se usa)     [ReportesController]        AMBOS SIN USAR
[SesionesService] (no se usa)     [SesionesController]        PARCIAL (intern.)
[UsuariosService] (no se usa)     [UsuariosController]        REDUNDANTE con /auth/me
```

---

## ORDEN DE EJECUCION RECOMENDADO

1. **FASE 1** - Limpieza (~1-2 dias) - Eliminar basura, test que todo siga funcionando
2. **FASE 2** - Transacciones (~2-3 dias) - Lo mas critico, los datos del usuario se pierden
3. **FASE 3** - Contacto (~0.5 dia) - Fix rapido
4. **FASE 4** - Configuraciones (~0.5 dia) - Alinear modelos
5. **FASE 5** - Entornos (futuro) - Solo si se necesita multi-dispositivo
