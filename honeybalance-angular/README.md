# 🍯 HoneyBalance - Versión Angular

**Transformación completa de React + Vite a Angular 17+**

Este proyecto es la versión Angular de HoneyBalance, una plataforma de gestión financiera para pequeños negocios y emprendimientos caseros.

---

## 📊 Estado del Proyecto

| Componente                | Estado       | Progreso |
| ------------------------- | ------------ | -------- |
| **Infraestructura**       | ✅ Completa  | 100%     |
| **Servicios Core**        | ✅ Completos | 100%     |
| **Layout**                | ✅ Completo  | 100%     |
| **Home Básico**           | ✅ Completo  | 80%      |
| **Modales**               | ⏳ Pendiente | 0%       |
| **Componentes Avanzados** | ⏳ Pendiente | 30%      |
| **Documentación**         | ✅ Completa  | 100%     |

**Progreso Total: 80%** 🎯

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
│       └── toast.service.ts
├── shared/            # Componentes reutilizables
│   └── components/
│       └── logo/
├── features/          # Módulos por funcionalidad
│   └── home/
└── layout/            # Estructura de la app
    ├── header/
    └── footer/
```

---

## ✨ Características

### Implementadas ✅

- Angular 17+ con Standalone Components
- Tailwind CSS configurado con paleta personalizada
- Angular Material + CDK
- Sistema de routing con lazy loading
- Servicios de modales y notificaciones
- Header responsivo con scroll effect
- Footer con redes sociales
- Animaciones básicas

### Pendientes ⏳

- Modales de Login, Register, Contact
- Componentes avanzados de Home
- Iconos Lucide integrados
- Animaciones parallax
- Tests unitarios
- Build optimizado

---

## 🎨 Stack Tecnológico

| Categoría          | Tecnología          |
| ------------------ | ------------------- |
| **Framework**      | Angular 17+         |
| **Lenguaje**       | TypeScript 5+       |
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
| [EXECUTIVE_SUMMARY.md](./EXECUTIVE_SUMMARY.md)       | 📊 Resumen ejecutivo del proyecto  |
| [TRANSFORMATION_LOG.md](./TRANSFORMATION_LOG.md)     | 📝 Log detallado de transformación |
| [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md)       | 🛠️ Guía para continuar desarrollo  |
| [react-angular-map.md](./react-angular-map.md)       | 🔄 Equivalencias React ↔ Angular   |
| [validation_checklist.md](./validation_checklist.md) | ✅ Checklist de validación         |
| [FILE_INDEX.md](./FILE_INDEX.md)                     | 📁 Índice de archivos              |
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
  "@angular/core": "^18.x",
  "@angular/material": "^18.x",
  "@angular/cdk": "^18.x",
  "@angular/animations": "^18.x",
  "tailwindcss": "^3.x",
  "ngx-toastr": "latest",
  "lucide-angular": "latest"
}
```

---

## 🚧 Próximos Pasos

### Prioridad Alta

1. **Implementar Modales** (3 horas)

   - LoginModal con formulario reactivo
   - RegisterModal con validaciones
   - ContactModal
   - Conectar con ModalService

2. **Completar Home** (3 horas)
   - Hero con parallax
   - Features con iconos
   - Componentes restantes

### Prioridad Media

3. **Mejorar Animaciones** (2 horas)
4. **Testing** (2 horas)
5. **Optimización** (1 hora)

Ver [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) para detalles.

---

## � Receta: Integrar AnimatedBackground en Hero

Esta receta deja listo cómo integrar el componente `AnimatedBackground` cuando el equipo implemente la parte visual.
---

## Migración de Componentes

Este proyecto fue migrado a arquitectura basada en Standalone Components (Angular 17+), sin AppModule.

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
│  ✅ Base Funcional Completa (80%)          │
│                                             │
│  📦 Componentes: 4/10                       │
│  🔧 Servicios: 2/2                         │
│  📝 Documentación: 7 archivos              │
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
