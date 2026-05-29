# Plan de implementación — Dashboard HoneyBalance (solo guía, sin cambios de código)

## 0) Alcance y objetivo
Actualizar el **Dashboard** (y el header global del área /dashboard) para:
- Unificar tipografía del header de sección con el estándar de **Mis Gastos**.
- Quitar el FAB “Acciones” (fab-main).
- Evitar que los tooltips de KPIs se recorten dentro de las cards.
- Mejorar la gráfica “Ingresos vs Gastos vs Ahorro”: quitar “Apilado” y “Excel”; mover el selector de rango a la derecha y convertirlo a **dropdown**; y garantizar datos **correctos + siempre actualizados**.
- Añadir CTA “Ver todas” en “Últimas transacciones” y navegar a **Mis gastos**.
- Corregir iconos faltantes en la modal del **Tour**.
- En el header global del dashboard: añadir botones “Reportes y bugs” y “Contáctanos” que abran las **mismas modales** de la landing (Report/Contact); y crear dropdown al hacer click en el bloque de usuario (Editar perfil / Configuración / Cerrar sesión).

**Restricción:** este documento describe cambios; el agente ejecutor sí modificará código.

## 1) Contexto técnico (lo que ya existe)
### 1.1 Archivos y componentes clave
- Dashboard page (header de sección + FAB):
  - `honeybalance-angular\src\app\features\dashboard\dashboard.component.html`
  - `honeybalance-angular\src\app\features\dashboard\dashboard.component.ts`
  - `honeybalance-angular\src\app\features\dashboard\dashboard.component.scss`
- Referencia tipográfica “Mis Gastos”:
  - `honeybalance-angular\src\app\features\transacciones\transacciones.component.scss` (`.mg-page-title` 26px/700, `.mg-page-subtitle` 14px)
- KPI cards + tooltip recortado:
  - `honeybalance-angular\src\app\features\dashboard\components\mi-resumen\kpi-card\kpi-card.component.{html,scss}`
  - Causa: `.kpi-card { overflow: hidden; }` y tooltip es `position:absolute` dentro.
- Gráfica D3 (template inline en TS):
  - `honeybalance-angular\src\app\features\dashboard\components\mi-resumen\grafica-flujo\grafica-flujo.component.ts`
  - Tiene `ChartType = 'area' | 'bars' | 'stacked'` y botón “Excel” (`exportExcel()`).
  - Rangos actuales como pills: `3M, 6M, 1 Año, Todo`.
  - Dataset: agrupa por mes y calcula:
    - `ingresos`: suma `monto>0`
    - `gastos`: suma `abs(monto<0)`
    - `ahorro = ingresos - gastos`
- Fuente de transacciones en dashboard:
  - `DashboardPersonalService` (`features/dashboard/services/dashboard-personal.service.ts`) carga vía HTTP y guarda en `signal`.
  - `TransaccionesService` (`features/transacciones/services/transacciones.service.ts`) es “thin HTTP service” (sin store/event bus).
  - Problema: al crear/editar/eliminar en **Mis Gastos**, el dashboard no se actualiza automáticamente porque `DashboardPersonalService.transacciones` no recibe pushes.
- “Últimas transacciones”:
  - `transacciones-recientes.component.html` no tiene CTA.
  - En “Metas de ahorro” ya existe patrón `Ver todas` con `routerLink`.
- Header global dashboard (top fixed):
  - `honeybalance-angular\src\app\shared\components\dashboard-header\dashboard-header.{ts,html,scss}`
  - Se usa en: Dashboard, Mis Gastos, Ahorro, Entornos, Configuración.
  - Hoy el click de usuario emite `(onUserClick)` y en Dashboard/Transacciones navega a settings.
- Tour modal:
  - `honeybalance-angular\src\app\features\dashboard\tour\tour-overlay.component.ts`
  - `honeybalance-angular\src\app\features\dashboard\tour\tour.service.ts`
  - `honeybalance-angular\src\app\features\dashboard\tour\tour-step.model.ts` (3 steps)
  - Bug: `TourService.totalSteps = 4` pero `TOUR_STEPS.length = 3`.
  - Iconos: `[innerHTML]` dentro de `<svg>` puede resultar en iconos vacíos por sanitización/forma de inyección.

### 1.2 Decisiones confirmadas con el usuario
- Botones “Reportes y bugs” y “Contáctanos” en header dashboard: **abrir las mismas modales** que se usan en la landing (ReportModal/ContactModal).
- “Editar perfil”: **reutilizar el formulario y guardado de Configuración > Perfil** (nombre completo + avatar, email read-only), con diseño inspirado en “Mis Gastos”.

## 2) Plan por cambios (paso a paso)

### 2.1 Dashboard — header de sección (título/subtítulo)
**Objetivo:** que “Dashboard” y “Resumen de tus finanzas personales” tengan el mismo tamaño/peso que “Mis Gastos”.

**Archivos:**
- `features/dashboard/dashboard.component.html`
- `features/dashboard/dashboard.component.scss`

**Pasos:**
1. Ajustar `.dashboard-page-title` a:
   - `font-size: 26px; font-weight: 700;` (equivalente a `.mg-page-title`).
2. Ajustar `.dashboard-page-subtitle` a:
   - `font-size: 14px; color: #A1A1B5;` (equivalente a `.mg-page-subtitle`).
3. Validar responsive (móvil/tablet) mantiene wrap correcto (`flex-wrap gap-4`).

**Criterio de aceptación:** Visualmente indistinguible en tamaño/peso vs header “Mis Gastos”.


### 2.2 Dashboard — eliminar FAB “Acciones” (fab-main)
**Objetivo:** remover el botón flotante/acciones rápidas del header de sección.

**Archivos:**
- `features/dashboard/dashboard.component.html` (remover `<app-fab ...>`)
- `features/dashboard/dashboard.component.ts` (remover `FabComponent` import, `fabMenuOpen`, `toggleFabMenu()`, `onFabNavigate()` y casos como `report`)
- `features/dashboard/dashboard.component.scss` (eliminar/limpiar estilos del FAB si quedan huérfanos: `.fab-backdrop`, `.dashboard-content.fab-open`)
- Revisar `shared/components/ui/fab/*` solo si queda sin uso (opcional; no es requerido por la solicitud).

**Criterio de aceptación:** No aparece el FAB “Acciones” en Dashboard; no quedan errores de compilación por imports/props/handlers.


### 2.3 KPI cards — tooltips que NO se recorten
**Objetivo:** al hover en help-icon de “Patrimonio Neto” y “Ahorro del mes”, el tooltip debe verse completo aunque salga de la card.

**Archivos:**
- `features/dashboard/components/mi-resumen/kpi-card/kpi-card.component.html`
- `features/dashboard/components/mi-resumen/kpi-card/kpi-card.component.scss`

**Implementación recomendada (mínima y efectiva):**
1. Añadir binding de clase en la raíz:
   - En `.kpi-card`, agregar `[class.tooltip-open]="tooltipVisible()"`.
2. En SCSS:
   - Mantener `overflow: hidden` por defecto (estética), pero cuando tooltip está abierto:
     - `.kpi-card.tooltip-open { overflow: visible; z-index: 50; }`
3. Asegurar que el tooltip tenga `z-index` alto (ya tiene 9999) y que el contenedor padre no tenga overflow oculto (la grid del resumen no lo tiene).

**Alternativa “pro” (si se quiere robustez total):** usar Angular CDK Overlay (tooltip renderizado en `body`) para evitar cualquier clipping en contenedores. Solo si la solución mínima genera solapes no deseados.

**Criterio de aceptación:** tooltip completo visible fuera de la card, sin cortar texto.


### 2.4 Gráfica “Ingresos vs Gastos vs Ahorro” — UI y limpieza
**Objetivos UI:**
- Eliminar vista “Apilado”.
- Eliminar botón “Excel”.
- Mover selector de rango a la **derecha** y convertirlo a **dropdown**.

**Archivo:**
- `features/dashboard/components/mi-resumen/grafica-flujo/grafica-flujo.component.ts` (template inline + lógica)

**Pasos:**
1. Quitar “stacked” del modelo:
   - Cambiar `ChartType` a `type ChartType = 'area' | 'bars';`
   - Eliminar de `chartTypes[]` la opción `{ val:'stacked', label:'Apilado'... }`.
   - Revisar `renderChart()` y ramas: eliminar/ignorar `renderStacked()`.
2. Quitar Excel:
   - Remover el botón del template (`Excel`) y el método `exportExcel()` si queda sin uso.
3. Dropdown de rangos (moverlo a la derecha):
   - Reemplazar el grupo de pills `ranges` por un `<select>` estilizado (o `mat-select` si ya se prefiere Material) ubicado al extremo derecho del `gf-controls-row`.
   - Opciones sugeridas (más profesional):
     - “Últimos 3 meses” (3M)
     - “Últimos 6 meses” (6M)
     - “Últimos 12 meses” (1A)
     - “Todo el historial” (todo)
   - Mantener `activeRange` y `setRange()` pero conectados al dropdown.
4. Layout:
   - Ajustar CSS/estructura del header de controles para que: **izquierda** = tipos de gráfica; **derecha** = dropdown de rango + export/Meta.

**Criterios de aceptación:**
- No existe botón “Apilado” ni “Excel”.
- El selector de rango está a la derecha en formato dropdown.
- La gráfica sigue renderizando correctamente en Área y Barras.


### 2.5 Gráfica — datos correctos, actualizados y automatizados (sin errores)
**Objetivo:** que ingresos/gastos/ahorro de la gráfica reflejen SIEMPRE el estado actual de transacciones (creación/edición/eliminación) sin necesidad de recargar manualmente.

**Situación actual:**
- Dashboard usa `DashboardPersonalService.transacciones` que solo se actualiza con `cargarTransacciones()`.
- Mis Gastos mantiene su propia `lista` local y NO notifica al dashboard.

**Implementación recomendada (fuente única de verdad): crear un Store de transacciones**
1. Crear `TransaccionesStoreService` (nuevo) en:
   - `features/transacciones/services/transacciones-store.service.ts`
2. Responsabilidades del store:
   - `transacciones = signal<TransaccionResponseDto[]>([])`
   - `loading/error` opcional.
   - `loadAll()` llama `TransaccionesService.obtenerMisTransacciones()` y setea signal.
   - `create(dto)` llama `crear()` y en `next` actualiza signal (prepend).
   - `update(id,dto)` llama `actualizar()` y actualiza signal (map replace).
   - `remove(id)` llama `eliminar()` y actualiza signal (filter).
3. Integración Mis Gastos:
   - Reemplazar el uso directo de `TransaccionesService` por el store para que **cada CRUD** actualice la señal global.
4. Integración Dashboard:
   - Hacer que `DashboardPersonalService` derive sus `Transaccion[] legacy` desde el store (computed) o que se suscriba a la señal del store.
   - Resultado: KPIs + gráfica + transacciones recientes se actualizan automáticamente.

**Validaciones de datos (QA):**
- Crear un ingreso y confirmar:
  - La gráfica incrementa `ingresos` en el mes correcto.
  - `ahorro` = ingresos - gastos.
- Crear un gasto y confirmar:
  - La gráfica incrementa `gastos` (positivo en la serie) y reduce ahorro.
- Editar/eliminar y confirmar que la serie se corrige sin refrescar.

**Criterio de aceptación:** después de CRUD en /dashboard/transacciones, al volver a /dashboard (o si está abierto en otra pestaña), el dashboard muestra datos correctos sin inconsistencias.


### 2.6 “Últimas transacciones” — CTA “Ver todas”
**Objetivo:** agregar botón/link “Ver todas” alineado a la derecha y navegar a “Mis gastos”.

**Archivos:**
- `features/dashboard/components/mi-resumen/transacciones-recientes/transacciones-recientes.component.html`
- `features/dashboard/components/mi-resumen/transacciones-recientes/transacciones-recientes.component.scss`

**Pasos:**
1. Cambiar `.panel-header` a layout `display:flex; justify-content:space-between; align-items:center;`.
2. Añadir a la derecha un `<a routerLink="/dashboard/transacciones">Ver todas <lucide-icon name="arrow-right" .../></a>`.
3. Reutilizar estilos/patrón del link existente en “Metas de ahorro” (`.metas-ver-todas`) como referencia de UI.

**Criterio de aceptación:** “Ver todas” visible y navega correctamente a /dashboard/transacciones.


### 2.7 Tour — iconos faltantes + totalSteps consistente
**Objetivo:** que los iconos del tour se vean siempre y que la navegación de pasos no se rompa.

**Archivos:**
- `features/dashboard/tour/tour.service.ts`
- `features/dashboard/tour/tour-step.model.ts`
- `features/dashboard/tour/tour-overlay.component.ts`

**Pasos:**
1. Corregir `totalSteps`:
   - Reemplazar `readonly totalSteps = 4;` por `readonly totalSteps = TOUR_STEPS.length;` (o derivarlo dinámicamente desde el overlay).
2. Cambiar estrategia de iconos (recomendado):
   - En vez de `icon: string` con `[innerHTML]`, usar `iconName: string` (Lucide) en `TourStep`.
   - Ejemplos: `layout-dashboard`, `credit-card`, `refresh-cw`.
   - En `TourOverlayComponent`, importar `LucideAngularModule` y renderizar `<lucide-icon [name]="currentStep().iconName" ...>`.
3. Validar visualmente que los iconos aparecen en todos los pasos.

**Criterio de aceptación:** el tour muestra iconos correctos y no hay step “fantasma” ni desbordes de índice.


### 2.8 Header global del dashboard — botones “Reportes y bugs” y “Contáctanos” (modales landing)
**Objetivo:** añadir 2 botones adicionales junto a (tema/idioma/notificaciones) que abran las **mismas modales** que se usan en la landing page.

**Referencia (ya existe en el proyecto):**
- `core/services/modal.service.ts` expone `openReport()` / `openContact()` y maneja “single instance” (evita duplicados).
- Modales:
  - `layout/modals/report-modal/report-modal.component.ts`
  - `layout/modals/contact-modal/contact-modal.component.ts`

**Archivos:**
- `shared/components/dashboard-header/dashboard-header.{ts,html,scss}`

**Pasos recomendados:**
1. En `DashboardHeaderComponent`, inyectar `ModalService`.
2. En el template, agregar dos botones (estilo coherente con header):
   - “Reportes y bugs” → `modalService.openReport(ReportModalComponent)`
   - “Contáctanos” → `modalService.openContact(ContactModalComponent)`
3. Configuración UX (si aplica):
   - Asegurar `autoFocus: false` y scroll bloqueado si el servicio ya no lo hace (patrón: `Overlay.scrollStrategies.block()`).
   - Verificar que el backdrop y z-index no compitan con el header fixed.
4. Responsive:
   - En pantallas pequeñas, opcional ocultar texto y dejar icono + tooltip, pero mantener accesibilidad (`aria-label`).

**Criterio de aceptación:** desde cualquier página /dashboard, al click se abre la modal correspondiente (sin navegar), se puede cerrar, y no se abren múltiples instancias duplicadas.


### 2.9 Header global — dropdown al click en usuario + acciones
**Objetivo:** al click en bloque usuario (nombre/rol), abrir dropdown con:
- Editar perfil → abre modal
- Configuración → navega a `/dashboard/settings`
- Cerrar sesión → `AuthService.logout()` y navegar a `/`

**Archivos:**
- `shared/components/dashboard-header/dashboard-header.{ts,html,scss}`
- Páginas consumidoras (para remover binding viejo):
  - `features/dashboard/dashboard.component.html`
  - `features/transacciones/transacciones.component.html`
  - `features/metas/metas.component.html`
  - `features/entornos-personales/pages/entornos-hub/entornos-hub.component.html`
  - `features/settings/settings.component.html`

**Pasos:**
1. Reemplazar el actual `(click)="onUserClick.emit()"` por un toggle interno del dropdown.
2. Implementar cierre por click fuera y por `Esc`.
3. Acciones:
   - Configuración: `router.navigate(['/dashboard/settings'])`.
   - Cerrar sesión: `authService.logout(); router.navigate(['/']);`.
4. Remover `onUserClick` output si ya no se usa, y eliminar `(onUserClick)="onUserClick()"` en las páginas (evitar errores de template).

**Criterio de aceptación:** dropdown funciona en todas las páginas del dashboard y las 3 acciones ejecutan lo esperado.


### 2.10 Modal “Editar perfil” (reusar Settings > Perfil)
**Objetivo:** modal editable con:
- Avatar (subir/eliminar) — localStorage vía `ConfiguracionesUsuarioService` (como Settings)
- Nombre completo — editable
- Email — read-only
- Guardar/Cancelar

**Requisito confirmado:** reutilizar la misma lógica/servicio de Settings.

**Implementación recomendada (evitar duplicación): extraer componente reutilizable**
1. Crear componente standalone compartido, por ejemplo:
   - `shared/components/profile-editor/profile-editor.component.{ts,html,scss}`
   - Contiene el formulario y métodos de avatar + `saveProfile()` usando `ConfiguracionesUsuarioService`.
2. En `SettingsComponent`:
   - Reemplazar el bloque del template de Perfil por `<app-profile-editor ...>` (o incluirlo en la sección profile).
3. Crear modal wrapper (si se quiere separar UI):
   - `shared/modals/edit-profile-modal/edit-profile-modal.component.ts` que solo renderiza `<app-profile-editor>` dentro de un panel.
4. Abrir modal desde dropdown del header:
   - Puede ser MatDialog con estilo custom (inspiración Mis Gastos) o modal custom; lo importante es que visualmente siga el patrón.
   - Si MatDialog: usar `Overlay.scrollStrategies.block()` (como `CtaSectionComponent`).

**Criterio de aceptación:** el usuario puede cambiar nombre y avatar desde el dropdown del header; al guardar, se refleja en header (nombre iniciales/avatar) y en Settings.


## 3) Pruebas / checklist de QA (manual)
1. Dashboard header de sección: tipografía igual a Mis Gastos.
2. FAB “Acciones”: no existe.
3. Tooltip KPIs: no se corta (Patrimonio Neto, Ahorro del mes).
4. Gráfica:
   - No existe “Apilado” ni “Excel”.
   - Dropdown de rango a la derecha.
   - Datos coherentes con lista de transacciones del mes.
5. Últimas transacciones: “Ver todas” navega a /dashboard/transacciones.
6. Header global:
   - “Reportes y bugs” abre la modal de reportes/bugs (landing).
   - “Contáctanos” abre la modal de contacto (landing).
   - Click en usuario abre dropdown.
   - Editar perfil abre modal y guarda correctamente.
   - Configuración navega a /dashboard/settings.
   - Cerrar sesión cierra sesión y redirige.
7. Sincronización:
   - Crear/editar/eliminar en Mis Gastos y verificar que Dashboard refleja cambios al volver sin inconsistencias.

## 4) Notas de riesgo / detalles a vigilar
- Cambiar overflow para tooltip: si genera solapes visuales, usar CDK Overlay.
- Refactor de transacciones a store: cuidar que paginación/filtros de Mis Gastos sigan funcionando (hoy dependen de `lista` local).
- Cambios en DashboardHeader: al tocar API (outputs/inputs), actualizar todas las páginas consumidoras.
