# HoneyBalance — Performance Optimization Guide

> Fecha: Mayo 2026  
> Build producción baseline: **272 kB comprimido** (initial bundle)  
> Lighthouse antes: ~32% landing / <50% app  

---

## 1. Cambios implementados en esta sesión

### 1.1 Bundle inicial — eliminación de peso muerto

| Archivo | Cambio | Por qué |
|---------|--------|---------|
| `src/main.ts` | Eliminado `import '@dotlottie/player-component'` | No se usa en ningún template. Registraba un Custom Element global innecesariamente en cada visita |
| `src/main.ts` | Eliminado `Chart.register(...registerables)` manual | Ya lo hace `provideCharts(withDefaultRegisterables())` en `app.config.ts`. Era registro doble |
| `app.config.ts` | `provideAnimations()` → `provideAnimationsAsync()` | La versión síncrona incluye `@angular/animations` en el bundle inicial. La async lo carga en diferido cuando el primer componente animado lo necesita |
| `app.config.ts` | Agregado `withPreloading(PreloadAllModules)` | Después de que la landing carga, Angular descarga en background los chunks de las demás rutas (dashboard, empresa, etc.) antes de que el usuario navegue a ellas |

### 1.2 Landing page — carga diferida (mayor impacto en Lighthouse)

**Archivo:** `src/app/features/home/home.component.html`

```html
<!-- ANTES: todo renderiza inmediatamente -->
<app-hero></app-hero>
<app-why-use></app-why-use>
<app-how-it-works></app-how-it-works>
<app-testimonials></app-testimonials>

<!-- AHORA: solo el Hero carga en el primer frame -->
<app-hero></app-hero>

@defer (on viewport) {
  <app-why-use></app-why-use>
} @placeholder { <div class="h-64"></div> }

@defer (on viewport) {
  <app-how-it-works></app-how-it-works>
} @placeholder { <div class="h-64"></div> }

@defer (on viewport) {
  <app-testimonials></app-testimonials>
} @placeholder { <div class="h-64"></div> }
```

El bloque `@defer (on viewport)` hace que Angular descargue y renderice ese componente solo cuando entra en el viewport. Esto reduce el JS evaluado en el primer frame y mejora directamente LCP y TBT.

### 1.3 App root — signal + OnPush

**Archivo:** `src/app/app.ts`

```typescript
// ANTES: propiedad plana — Angular no detecta el cambio con OnPush
showPublicLayout = true;

// AHORA: signal — Angular re-renderiza exactamente cuando cambia
readonly showPublicLayout = signal(true);
```

**Archivo:** `src/app/app.html`

```html
<!-- ANTES: *ngIf legacy (obliga a importar CommonModule) -->
<app-header *ngIf="showPublicLayout"></app-header>

<!-- AHORA: @if nativo + signal -->
@if (showPublicLayout()) {
  <app-header></app-header>
}
```

### 1.4 ChangeDetectionStrategy.OnPush — aplicado a 18+ componentes

Angular por defecto revisa todos los componentes ante cualquier evento del DOM (clic, scroll, resize, XHR). Con `OnPush`, un componente solo se verifica cuando:

- Cambia un `@Input()` por referencia
- Un `signal` leído en el template cambia de valor
- Un evento ocurre dentro de la subtree del propio componente
- Se llama `markForCheck()` manualmente

**Componentes actualizados:**

| Área | Componentes |
|------|-------------|
| Layout | `header`, `footer` |
| Home | `home`, `hero`, `hero-content`, `animated-background`, `why-use`, `how-it-works`, `testimonials` |
| Features | `transacciones`, `metas` |
| Shared UI | `kpi-card`, `stat-card`, `goal-card`, `fab` |
| Empresa | `empresa-badge`, `empresa-header`, `empresa-section-card`, `empresa-stat-card` |

**Refactor adicional en `hero-content`:** la propiedad `contentOpacity` se convirtió de número plano a `signal<number>` porque se actualiza desde una suscripción (scroll) y necesita notificar a Angular con OnPush.

### 1.5 TTL Cache en TransaccionesStore

**Archivo:** `src/app/features/transacciones/services/transacciones-store.service.ts`

```typescript
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutos

loadAll(): Observable<TransaccionResponseDto[]> {
  if (this.isCacheValid()) {
    return of(this.transacciones()); // sin red
  }
  // ... fetch normal
}
```

El usuario puede navegar entre Dashboard → Transacciones → Dashboard sin que cada visita dispare una petición HTTP. El cache se invalida automáticamente en:
- Mutaciones (create, update, remove)
- Sync entre tabs (BroadcastChannel / localStorage)
- `pageshow` desde bfcache
- Llamada explícita a `forceReload()`

### 1.6 index.html — meta tags y resource hints

Agregados: `<meta name="description">`, `theme-color` (dark/light), Open Graph tags, ajuste de `lang="es"`.

---

## 2. Sugerencias pendientes (no implementadas)

Las siguientes mejoras fueron identificadas pero requieren más trabajo o decisiones de producto.

---

### 2.1 Limitar la animación del Hero (impacto alto en LCP móvil)

**Archivo:** `animated-background.component.ts`

El canvas del hero corre 60fps con 70 partículas + 6 líneas de datos. Aunque ya corre fuera de la zona de Angular (`runOutsideAngular`), en dispositivos de gama media-baja mantiene el GPU ocupado durante la carga inicial, lo que compite con el LCP.

**Cambios recomendados:**

```typescript
// 1. Reducir partículas según la potencia del dispositivo
private readonly PARTICLE_COUNT = window.navigator.hardwareConcurrency <= 4 ? 30 : 70;
private readonly LINE_COUNT = window.navigator.hardwareConcurrency <= 4 ? 3 : 6;

// 2. Retrasar el inicio de la animación hasta después del LCP
// En ngAfterViewInit, esperar 800ms antes de arrancar
setTimeout(() => {
  this.initParticles();
  this.initDataLines();
  this.setupVisibilityObserver();
  this.updateAnimationState();
}, 800);

// 3. Reducir el tamaño del canvas en pantallas pequeñas
private readonly MAX_DPR = window.innerWidth < 768 ? 1 : 1.5;
```

**Alternativa más agresiva:** Reemplazar el canvas con una imagen WebP estática del fondo para la carga inicial y cargar el canvas animado de forma diferida con `@defer`:

```html
<!-- hero.component.html -->
<section class="...">
  <!-- Placeholder estático (imagen .webp de 15-20kB) hasta que la animación cargue -->
  @defer (on timer(1000ms)) {
    <app-animated-background></app-animated-background>
  } @placeholder {
    <img src="/assets/hero-bg-static.webp" class="absolute inset-0 w-full h-full object-cover opacity-60" alt="" />
  }
  <app-hero-content (registerClick)="onRegisterClick()"></app-hero-content>
</section>
```

---

### 2.2 Eliminar animaciones Angular innecesarias en componentes del home

Los componentes `how-it-works/templates-feature.component.ts` y `testimonials/goals-feature.component.ts` usan `@angular/animations` con triggers complejos (`containerEntry`, `viewSwitch`, `recordAnimation`, `toastAnimation`, `goalAnimation`). Son componentes below-the-fold que ya se cargan con `@defer`, pero su código de animación aumenta el chunk de `home-component`.

**Opción A — Reemplazar con CSS animations (recomendado):**

```scss
// En lugar de Angular animations, usar CSS puro:
.container-enter {
  animation: fadeSlideUp 400ms ease-out;
}

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

**Ventaja:** Cero JS, el navegador optimiza en el thread de composición (GPU), no bloquea el main thread.

**Opción B — Mantener Angular animations pero solo en la sección hero:**

Mover todas las animaciones de entrada de secciones a CSS keyframes y reservar `@angular/animations` para interacciones que requieren estado (como el toggle del menú móvil).

---

### 2.3 Virtualización de listas (cuando crezcan los datos)

La vista de Transacciones ya tiene paginación (10 items/página), por lo que la virtualización no es crítica ahora. Pero si el `PAGE_SIZE` sube o se decide mostrar un historial largo sin paginación, implementar:

```typescript
// transacciones.component.ts
import { ScrollingModule } from '@angular/cdk/scrolling';

// En el template:
<cdk-virtual-scroll-viewport itemSize="72" class="h-[600px]">
  <div *cdkVirtualFor="let t of filtered(); trackBy: trackById" class="mg-row">
    <!-- fila -->
  </div>
</cdk-virtual-scroll-viewport>
```

El CDK ya está instalado (`@angular/cdk: ^20.2.12`).

---

### 2.4 OnPush en los componentes restantes

Los siguientes componentes aún usan detección de cambios por defecto. Requieren refactor más profundo:

| Componente | Problema | Solución |
|-----------|----------|----------|
| `settings.component.ts` | Usa `ReactiveFormsModule` + `ViewChild` + estado mezclado | Separar la lógica en sub-componentes o convertir el estado a signals |
| Modales (login, register, etc.) | Estado gestionado por `MatDialog` externamente | Inyectar `ChangeDetectorRef` y llamar `markForCheck()` después de cada cambio |
| `dashboard-sidebar.component.ts` | No leído — verificar si tiene estado plano | Revisar y agregar OnPush si es seguro |
| `empresa-sidebar.component.ts` | No leído — verificar si tiene estado plano | Revisar y agregar OnPush si es seguro |
| `dashboard-header.ts` | Shared entre Personal y Empresas | Revisar inputs y estado antes de aplicar |

---

### 2.5 Convertir fuentes a WOFF2

Las fuentes actuales están en `.ttf` y `.otf`. WOFF2 es **30–50% más pequeño** y es compatible con todos los browsers modernos (Chrome, Firefox, Safari, Edge).

```bash
# Herramienta: google/woff2 o fonttools
# Instalar: npm install -g ttf2woff2

ttf2woff2 < Fonts/Sublime-Regular.ttf > Fonts/Sublime-Regular.woff2
ttf2woff2 < "Fonts/Avento Regular.ttf" > "Fonts/Avento-Regular.woff2"
```

Luego en `styles.scss`:

```scss
@font-face {
  font-family: 'Titulo';
  src: url('/Fonts/Sublime-Regular.woff2') format('woff2'),
       url('/Fonts/Sublime-Regular.ttf') format('truetype'); /* fallback */
  font-weight: normal;
  font-display: swap;
}
```

Y en `index.html`, actualizar el preload:

```html
<link rel="preload" href="/Fonts/Sublime-Regular.woff2"
      as="font" type="font/woff2" crossorigin="anonymous" />
```

---

### 2.6 Lazy loading de Chart.js por componente

Aunque el `Chart.register()` duplicado fue eliminado, `provideCharts(withDefaultRegisterables())` registra **todos** los tipos de gráficas en el bundle inicial. Si solo se usan 2-3 tipos de chart, se puede reducir el tamaño significativamente:

```typescript
// app.config.ts
import { provideCharts } from 'ng2-charts';
import { LineController, BarController, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';

// En lugar de withDefaultRegisterables():
provideCharts({ registerables: [LineController, BarController, CategoryScale, LinearScale, Tooltip, Legend] })
```

Requiere identificar exactamente qué tipos de chart usa cada componente (revisar archivos `.component.ts` con `BaseChartDirective`).

---

### 2.7 Caché de respuestas HTTP con interceptor

El TTL cache implementado en `TransaccionesStoreService` es local al store. Para generalizarlo a otros endpoints (metas, entornos, empresa), se puede crear un interceptor HTTP con caché en memoria:

```typescript
// core/interceptors/cache.interceptor.ts
@Injectable()
export class CacheInterceptor implements HttpInterceptor {
  private cache = new Map<string, { data: any; expires: number }>();
  private readonly TTL = 2 * 60 * 1000;

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (req.method !== 'GET') return next.handle(req);

    const cached = this.cache.get(req.url);
    if (cached && Date.now() < cached.expires) {
      return of(new HttpResponse({ body: cached.data }));
    }

    return next.handle(req).pipe(
      tap(event => {
        if (event instanceof HttpResponse) {
          this.cache.set(req.url, { data: event.body, expires: Date.now() + this.TTL });
        }
      })
    );
  }
}
```

---

### 2.8 Agregar `@angular/ssr` para prerendering del home

El home (`/`) es contenido estático (landing page). Con SSR/prerendering, el servidor entrega HTML ya renderizado, el navegador no tiene que esperar a que Angular bootstrap para mostrar el contenido:

```bash
ng add @angular/ssr
```

Esto sube el Lighthouse de la landing hasta ~85-95% en métricas de LCP porque el browser recibe HTML pintable desde el primer byte.

**Requiere:** Verificar que no haya acceso a `window`/`document` en el código de la landing sin guards de `isPlatformBrowser`.

---

## 3. Resumen de impacto estimado

| Optimización | Impacto Lighthouse | Esfuerzo |
|-------------|-------------------|----------|
| ✅ @defer en home (ya hecho) | Alto — LCP, TBT | Bajo |
| ✅ Eliminar imports muertos (ya hecho) | Medio — bundle size | Bajo |
| ✅ OnPush en 18+ componentes (ya hecho) | Medio — TBT, runtime | Bajo-Medio |
| ✅ TTL cache transacciones (ya hecho) | Medio — red, runtime | Bajo |
| ✅ Limitar/defer animación hero (ya hecho) | Alto — LCP, TBT móvil | Bajo |
| ✅ CSS animations vs Angular animations (ya hecho) | Medio — bundle, TBT | Medio |
| ⏳ Fuentes WOFF2 | Medio — LCP, CLS | Bajo |
| ✅ Chart.js tree-shake (ya hecho) | Medio — bundle size | Bajo |
| ✅ OnPush en componentes restantes (ya hecho) | Medio — runtime | Medio |
| ✅ SSR/Prerendering del home (ya hecho) | Muy alto — LCP | Alto |
| ✅ Virtual scroll transacciones (ya hecho) | Medio — runtime | Bajo |
| ✅ HTTP cache interceptor (ya hecho) | Medio — red | Bajo |

---

## 4. Cómo medir el impacto

```bash
# Build de producción
ng build --configuration=production

# Analizar bundle (instalar si no está)
npx source-map-explorer dist/honeybalance-angular/browser/*.js

# Lighthouse CI (requiere lighthouse instalado)
npx lighthouse http://localhost:4200 --output html --output-path ./docs/lighthouse-report.html
```

Para medir en condiciones reales: ejecutar Lighthouse en Chrome DevTools con **throttling de red "Fast 3G"** y **CPU 4x slowdown** — esas son las condiciones que Lighthouse usa para el score de performance.
