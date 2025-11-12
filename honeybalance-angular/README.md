# 🍯 HoneyBalance - Versión Angular

**Transformación completa de React + Vite a Angular 20+**

Este proyecto es la versión Angular de HoneyBalance, una plataforma de gestión financiera para pequeños negocios y emprendimientos caseros.

---

## 📊 Estado del Proyecto

| Componente                | Estado       | Progreso |
| ------------------------- | ------------ | -------- |
| **Infraestructura**       | ✅ Completa  | 100%     |
| **Servicios Core**        | ✅ Completos | 100%     |
| **Layout**                | ✅ Completo  | 100%     |
| **Home Básico**           | ✅ Completo  | 80%      |
| **Modales**               | ✅ Completo  | 100%     |
| **Auth Interceptor**      | ✅ Completo  | 100%     |
| **Componentes Avanzados** | ⏳ Pendiente | 30%      |
| **Documentación**         | ✅ Completa  | 100%     |

**Progreso Total: 85%** 🎯

---

## 🚀 Quick Start

### Instalación

```bash
# Clonar el repositorio (si aplica)
cd honeybalance-angular

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
ng serve

# Abrir en navegador
# http://localhost:4200
```

### Build de Producción

```bash
ng build --configuration production
```

---

## 🏗️ Arquitectura

```
src/app/
├── core/              # Servicios singleton
│   └── services/
│       ├── modal.service.ts
│       ├── toast.service.ts
│       ├── scroll.service.ts
│       ├── api.service.ts
│       └── auth.service.ts
│
│   └── interceptors/
│       └── auth.interceptor.ts
├── shared/            # Componentes reutilizables
│   └── components/
│       ├── logo/
│       └── animated-background/
│   └── validation/
│       └── validation.types.ts
│   └── animations.ts
├── features/          # Módulos por funcionalidad
│   └── home/
└── layout/            # Estructura de la app
    ├── header/
   ├── footer/
   └── modals/
      ├── login-modal/
      ├── register-modal/
      └── contact-modal/
```

---

## ✨ Características

### Implementadas ✅

- Angular 20.x con Standalone Components
- Tailwind CSS configurado con paleta personalizada
- Angular Material + CDK
- Sistema de routing con lazy loading
- Servicios de modales, notificaciones, scroll y API
- Autenticación centralizada con AuthService
- Interceptor HTTP (Bearer) para adjuntar token
- Header responsivo con scroll effect
- Footer con redes sociales
- Animaciones básicas

### Pendientes ⏳

- Componentes avanzados de Home
- Iconos Lucide integrados
- Animaciones parallax
- AuthGuard y protección de rutas
- Configuración de environments para apiUrl
- (Opcional) Refresh token
- Tests unitarios
- Build optimizado

---

## 🎨 Stack Tecnológico

| Categoría          | Tecnología          |
| ------------------ | ------------------- |
| **Framework**      | Angular 20.x        |
| **Lenguaje**       | TypeScript 5.9      |
| **Estilos**        | Tailwind CSS + SCSS |
| **UI Components**  | Angular Material    |
| **Iconos**         | Lucide Angular      |
| **Notificaciones** | ngx-toastr          |
| **Animaciones**    | Angular Animations  |
| **Build Tool**     | Angular CLI 20.3.7  |

---

## 📚 Documentación

| Documento                                            | Descripción                        |
| ---------------------------------------------------- | ---------------------------------- |
| [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md)       | 🛠️ Guía para continuar desarrollo  |
| [validation_checklist.md](./validation_checklist.md) | ✅ Checklist de validación         |
| [VALIDATION_REPORT.md](./VALIDATION_REPORT.md)       | � Reporte de validación           |
| [src/app/README.md](./src/app/README.md)             | 🏗️ Arquitectura del proyecto       |

---

## 🧠 Migración de Estado y Lógica

Esta fase implementa el Punto 6 de la guía de migración (estado, formularios, efectos RxJS y API) en arquitectura standalone.

### Servicios actualizados/creados

- `core/services/modal.service.ts`
   - Mantiene Angular Material `MatDialog` para UI.
   - Añade estado global con `BehaviorSubject` por modal (`login`, `register`, `contact`).
   - Expone `loginOpen$`, `registerOpen$`, `contactOpen$` para reaccionar en otros componentes.

- `core/services/scroll.service.ts` (nuevo)
   - `scrollY$` y `scrolled$` basados en `fromEvent(window,'scroll')` + `throttleTime(50)`.
   - Helpers `scrollToElement`, `scrollToTop`, `scrollToY`.

- `core/services/api.service.ts` (nuevo)
   - Endpoints: `login`, `register`, `contact` usando `HttpClient`.
   - Manejo de errores con `catchError` y notificación mediante `ToastService`.
   - Interfaces: `LoginRequest/LoginResponse`, `RegisterRequest/RegisterResponse`, `ContactRequest`.

- `core/services/auth.service.ts` (nuevo)
   - Centraliza la lógica de autenticación: `login`, `register`, `logout`.
   - Expone estado reactivo (`state$`) con `isAuthenticated`, `token`, `user`.
   - Persiste token en `localStorage` y emite toasts de éxito.

### Formularios Reactivos

- `LoginModalComponent`, `RegisterModalComponent`, `ContactModalComponent` usan Reactive Forms con validaciones:
   - `required`, `email`, `minLength(6)` donde aplica.
   - Estados de error visibles con clases Tailwind.
   - Botón deshabilitado mientras el formulario es inválido o durante `loading`.
   - Toggle de visibilidad de contraseña (login y register).
   - Submit: `Login/Register` usan `AuthService` (toasts de éxito centralizados); `Contact` usa `ApiService`.

### Efectos con RxJS

- `HeaderComponent` ahora consume `ScrollService.scrolled$` convertido a señal con `toSignal` para marcar `isScrolled` sin `HostListener` manual.
   - Optimizado con `throttleTime` para evitar trabajo innecesario durante scroll.

### HTTP Client

- Configuración en `app.config.ts` agregando `provideHttpClient()`.
- `provideAnimations()` y `provideToastr()` ya estaban configurados; se mantienen.

### Auth Enhancements

- Interceptor HTTP: `core/interceptors/auth.interceptor.ts`
   - Adjunta `Authorization: Bearer <token>` automáticamente a todas las peticiones.
   - Maneja 401/403 sin afectar la UI (listo para ampliar con refresh/redirect).
   - Registrado en `app.config.ts` usando `HTTP_INTERCEPTORS` junto con `provideHttpClient(withInterceptorsFromDi())`.

- AuthService `getUser()` con caché: `core/services/auth.service.ts`
   - Retorna el usuario actual como `Observable<User | null>`.
   - Evita solicitudes duplicadas (cachea resultado e in-flight request con `shareReplay`).
   - Se limpia correctamente en `logout()` y al perder token.

---

## 🔐 Cómo consumir AuthService (snippets rápidos)

### 1) Estado de autenticación (state$)

TypeScript (componente standalone):

```ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from 'src/app/core/services/auth.service';

@Component({
   selector: 'app-mini-auth-status',
   standalone: true,
   imports: [CommonModule],
   template: `
      <ng-container *ngIf="auth.state$ | async as s">
         <p *ngIf="s.isAuthenticated; else loggedOut" class="text-green-400">
            Sesión iniciada {{ s.user?.name ? '(' + s.user.name + ')' : '' }}
         </p>
         <ng-template #loggedOut>
            <p class="text-yellow-400">Sesión no iniciada</p>
         </ng-template>
      </ng-container>
   `,
})
export class MiniAuthStatusComponent {
   auth = inject(AuthService);
}
```

### 2) Cargar usuario con caché (getUser())

Uso típico (servicio/guard/efecto) sin tocar la UI:

```ts
import { Injectable, inject } from '@angular/core';
import { AuthService } from 'src/app/core/services/auth.service';
import { map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ExampleGuardLike {
   private auth = inject(AuthService);

   canActivate() {
      return this.auth.getUser().pipe(
         map(user => !!user) // true si hay usuario autenticado
      );
   }
}
```

Para forzar refresco del usuario (ignora caché):

```ts
this.auth.getUser({ forceRefresh: true }).subscribe();
```

### 3) Cerrar sesión

```ts
auth.logout(); // Limpia token y estado; emite toast informativo
```

### 4) 🛡️ AuthGuard (standalone) para rutas protegidas

Guard funcional listo para usar en `app.routes.ts` sin tocar la UI:

```ts
// src/app/core/guards/auth.guard.ts (ejemplo)
import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { map } from 'rxjs/operators';

export const authGuard: CanActivateFn = () => {
   const auth = inject(AuthService);
   const router = inject(Router);
   return auth.getUser().pipe(
      map(user => (user ? true : router.parseUrl('/')) as boolean | UrlTree)
   );
};
```

Uso en rutas (standalone):

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from 'src/app/core/guards/auth.guard';

export const routes: Routes = [
   {
      path: 'dashboard',
      canActivate: [authGuard],
      loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
   },
];
```

### Verificación

- Build: PASS (ver notas de entorno si PowerShell bloquea scripts: usar `npx`/Node o habilitar `ExecutionPolicy`).
- Flujos de usuario: Login/Registro/Contacto realizan validación y disparan llamadas a API (endpoints de ejemplo `/api/...`).
   - Interceptor adjunta token en requests; `getUser()` disponible para consumo reactivo.

### Commits sugeridos

- `chore: migrate ModalService and Reactive Forms`
- `feat(core): add ScrollService and ApiService`
- `refactor(layout): Header uses ScrollService (RxJS + toSignal)`
- `feat(modals): integrate ApiService + loading + password toggle`
- `docs: add Migración de Estado y Lógica to README`
- `feat: add AuthInterceptor to attach Bearer token`
- `feat: add getUser() with caching in AuthService`

---

## 🎨 Paleta de Colores

```scss
// Colores principales
$background: #0f0f0f; // Negro profundo
$background-secondary: #1c1c1c; // Gris oscuro
$foreground: #f9f9f9; // Blanco roto
$primary: #ffd8a9; // Honey (miel)
$secondary: #c9d6a5; // Verde suave
$accent: #eba94e; // Naranja cálido
```

---

## 🔧 Comandos Disponibles

```bash
# Desarrollo
ng serve                    # Servidor local
ng serve --open             # Abre en navegador automáticamente

# Generación de código
ng g c components/nombre    # Nuevo componente
ng g s services/nombre      # Nuevo servicio
ng g m modules/nombre       # Nuevo módulo

# Testing
ng test                     # Tests unitarios
ng test --code-coverage     # Tests con coverage
ng e2e                      # Tests E2E

# Build
ng build                    # Build de desarrollo
ng build --prod             # Build de producción
ng build --configuration production  # Optimizado

# Linting
ng lint                     # Ejecutar linter
```

---

## 📦 Dependencias Principales

```json
{
   "@angular/core": "^20.3.0",
   "@angular/material": "^20.2.11",
   "@angular/cdk": "^20.2.11",
   "@angular/animations": "^20.3.9",
   "rxjs": "~7.8.0",
   "tailwindcss": "^3.4.x",
   "ngx-toastr": "^19.1.0",
   "lucide-angular": "^0.552.0"
}
```

---

## 🚧 Próximos Pasos

### Prioridad Alta

1. **Completar Home** (3 horas)
   - Hero con parallax
   - Features con iconos
   - Componentes restantes

2. **Protección de rutas** (2 horas)
   - Implementar `AuthGuard` usando `AuthService.state$` y/o `getUser()`
   - Redirecciones básicas para rutas privadas

### Prioridad Media

3. **Environments y configuración** (1 hora)
   - Definir `apiUrl` por entorno

4. **Mejorar Animaciones** (2 horas)
5. **Testing** (2 horas)
6. **Optimización** (1 hora)

Ver [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) para detalles.

---

## � Receta: Integrar AnimatedBackground en Hero

Esta receta deja listo cómo integrar el componente `AnimatedBackground` cuando el equipo implemente la parte visual.
---

## Migración de Componentes

Este proyecto fue migrado a arquitectura basada en Standalone Components (Angular 20+), sin AppModule.

- Componentes migrados/confirmados como standalone:
   - Layout: `HeaderComponent`, `FooterComponent`
   - Home: `HeroComponent`, `FeaturesComponent`, `WhyUseComponent`, `HowItWorksComponent`, `TestimonialsComponent`, `CtaSectionComponent`, `HomeComponent`
   - Modales: `LoginModalComponent`, `RegisterModalComponent`, `ContactModalComponent`
   - Compartidos: `LogoComponent`, `AnimatedBackgroundComponent` (stub)

- Módulos eliminados/obsoletos: No hay módulos en uso. Bootstrap con `bootstrapApplication(App, appConfig)` en `src/main.ts`.

- Limpieza realizada:
   - Se retiraron archivos SCSS vacíos y referencias en: `App`, `Header`, `Footer`, `Home`.
   - Estilos vía TailwindCSS en plantillas.

- Verificación de compilación:
   - `ng build` -> PASS (advertencia de budget inicial conocida; no afecta funcionalidad).

La navegación y los modales siguen funcionando como antes, manteniendo la identidad visual (paleta miel/negro) y animaciones.

---


1) Ubicación del stub
- Archivo: `src/app/shared/components/animated-background/animated-background.component.ts`
- API disponible (inputs):
   - `intensity`: 'low' | 'medium' | 'high' (por defecto: 'medium')
   - `colorA`: string (por defecto: `#FFD8A9`)
   - `colorB`: string (por defecto: `#EBA94E`)
   - `blur`: boolean (por defecto: `true`)

2) Importar en el componente objetivo (ej. Hero)

TypeScript (añadir a `imports`):

```ts
import { AnimatedBackgroundComponent } from '../../shared/components/animated-background/animated-background.component';

@Component({
   // ...
   standalone: true,
   imports: [CommonModule, AnimatedBackgroundComponent],
   // ...
})
export class HeroComponent {}
```

3) Usar en la plantilla (colocar al fondo del section)

Recomendaciones de layout: el contenedor que envuelve el fondo debe ser `relative` y el background `absolute` para no afectar el flujo.

```html
<section class="relative min-h-[80vh] flex items-center justify-center pt-20">
   <!-- Fondo animado (no interactivo) -->
   <app-animated-background
      class="absolute inset-0"
      [intensity]="'medium'"
      [colorA]="'#FFD8A9'"
      [colorB]="'#EBA94E'"
      [blur]="true"
   ></app-animated-background>

   <!-- Contenido -->
   <div class="relative z-10 container mx-auto px-4 md:px-8 lg:px-24 py-12 md:py-20">
      <!-- ... contenido del hero ... -->
   </div>
</section>
```

4) Notas de implementación visual (para el equipo)
- Agregar figuras con `position: absolute` dentro del template del componente.
- Usar utilidades Tailwind (`blur-3xl`, `rounded-full`, `opacity`, `animate-[keyframes]`).
- Exponer presets por `intensity` (cantidad/tamaño/velocidad de elementos) y por colores (`colorA/colorB`).
- Mantener `pointer-events: none` para no bloquear interacción del contenido.

5) Rendimiento
- Limitar número de elementos y animaciones.
- Considerar `prefers-reduced-motion` para accesibilidad.
- Evaluar usar `will-change: transform` con moderación.

Con esto, cuando el equipo implemente la parte visual del componente, sólo tendrá que editar su template y estilos internos, sin tocar el resto de la app.

---

## �🤝 Contribución

Para contribuir al proyecto:

1. Lee la documentación completa
2. Revisa el [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md)
3. Sigue las convenciones de código
4. Crea tests para nuevas funcionalidades
5. Actualiza la documentación

---

## 📄 Licencia

Este proyecto es una transformación del proyecto React original HoneyBalance.

---

## 🔗 Enlaces Útiles

- [Angular Documentation](https://angular.dev/)
- [Angular Material](https://material.angular.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)
- [ngx-toastr](https://www.npmjs.com/package/ngx-toastr)

---

## 📧 Contacto

Para preguntas o sugerencias sobre el proyecto, consulta la documentación o abre un issue.

---

**Generado con Angular CLI version 20.3.7**

---

## 🎯 Resumen Visual

```
┌─────────────────────────────────────────────┐
│  🍯 HoneyBalance Angular                    │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│                                             │
│  ✅ Base Funcional Completa (85%)          │
│                                             │
│  📦 Componentes: 15                         │
│  🔧 Servicios: 5                           │
│  📝 Documentación: 4 archivos              │
│                                             │
│  🚀 Listo para desarrollo continuo         │
└─────────────────────────────────────────────┘
```

---

**¡Bienvenido a HoneyBalance Angular!** 🚀🍯

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
