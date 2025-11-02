# Guía para Continuar el Desarrollo de HoneyBalance Angular

Esta guía te ayudará a completar la transformación de HoneyBalance de React a Angular.

---

## 🎯 Estado Actual

El proyecto tiene implementado:

- ✅ Estructura base de Angular 17+
- ✅ Configuración de Tailwind CSS
- ✅ Servicios core (Modal y Toast)
- ✅ Componentes de layout (Header y Footer)
- ✅ Página home básica
- ✅ Sistema de rutas

---

## 📋 Tareas Pendientes (Prioridad Alta)

### 1. Implementar Modales (2-3 horas)

#### LoginModal

```bash
ng generate component layout/modals/login-modal --standalone
```

**Archivo: `login-modal.component.ts`**

```typescript
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-4 text-[#FFD8A9]">Iniciar Sesión</h2>
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
        <div class="mb-4">
          <label class="block text-sm font-medium mb-2">Email</label>
          <input
            type="email"
            formControlName="email"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] border border-[#F9F9F9]/10"
          />
        </div>
        <div class="mb-6">
          <label class="block text-sm font-medium mb-2">Contraseña</label>
          <input
            type="password"
            formControlName="password"
            class="w-full px-4 py-2 rounded-lg bg-[#1C1C1C] border border-[#F9F9F9]/10"
          />
        </div>
        <button
          type="submit"
          class="w-full bg-[#FFD8A9] text-[#0F0F0F] py-2 rounded-lg hover:bg-[#EBA94E]"
        >
          Entrar
        </button>
      </form>
    </div>
  `,
})
export class LoginModalComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<LoginModalComponent>);
  private toastService = inject(ToastService);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  onSubmit() {
    if (this.loginForm.valid) {
      this.toastService.success('Login exitoso');
      this.dialogRef.close();
    }
  }
}
```

Repite similar para `RegisterModalComponent` y `ContactModalComponent`.

#### Conectar modales con Header

En `header.component.ts`:

```typescript
import { ModalService } from '../../core/services/modal.service';
import { LoginModalComponent } from '../modals/login-modal/login-modal.component';

constructor(private modalService: ModalService) {}

onLoginClick(): void {
  this.modalService.openLogin(LoginModalComponent);
}
```

---

### 2. Integrar Lucide Icons (1 hora)

Instalar y configurar:

```bash
npm install lucide-angular
```

**Uso en componentes:**

```typescript
import { LucideAngularModule, TrendingUp, Receipt, Package } from 'lucide-angular';

@Component({
  imports: [LucideAngularModule],
  template: ` <lucide-icon [img]="TrendingUp" class="w-8 h-8"></lucide-icon> `,
})
export class FeaturesComponent {
  readonly TrendingUp = TrendingUp;
}
```

---

### 3. Separar Componentes de Home (2 horas)

Crear componentes individuales:

```bash
ng g c features/home/components/hero --standalone
ng g c features/home/components/features --standalone
ng g c features/home/components/why-use --standalone
ng g c features/home/components/how-it-works --standalone
ng g c features/home/components/testimonials --standalone
ng g c features/home/components/cta-section --standalone
```

Cada componente debe:

- Usar datos del proyecto React original
- Implementar animaciones de entrada
- Ser responsive
- Usar la paleta de colores correcta

---

### 4. Implementar Animaciones (2 horas)

**Archivo: `animations.ts` (crear en `shared/`)**

```typescript
import { trigger, transition, style, animate } from '@angular/animations';

export const fadeInUp = trigger('fadeInUp', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(30px)' }),
    animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

export const scaleIn = trigger('scaleIn', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.9)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
  ]),
]);
```

**Uso:**

```typescript
@Component({
  animations: [fadeInUp, scaleIn]
})
```

---

### 5. Crear Backgrounds Animados (1 hora)

**AnimatedBackground:**

```typescript
@Component({
  selector: 'app-animated-background',
  standalone: true,
  template: `
    <div class="absolute inset-0 overflow-hidden">
      <div class="absolute w-96 h-96 bg-[#FFD8A9]/10 rounded-full blur-3xl animate-pulse"></div>
      <!-- Más elementos animados -->
    </div>
  `
})
```

---

## 🔧 Comandos Útiles

### Desarrollo

```bash
ng serve                    # Servidor de desarrollo
ng build                    # Build de producción
ng test                     # Ejecutar tests
ng lint                     # Linter
```

### Generación de Código

```bash
ng g c nombre-componente --standalone    # Nuevo componente
ng g s nombre-servicio                   # Nuevo servicio
ng g guard nombre-guard                  # Nuevo guard
ng g pipe nombre-pipe                    # Nuevo pipe
```

---

## 📝 Checklist de Completación

### Componentes

- [ ] Hero completo con parallax
- [ ] Features con iconos lucide
- [ ] WhyUse
- [ ] HowItWorks con steps
- [ ] Testimonials con cards
- [ ] CTASection
- [ ] LoginModal con validaciones
- [ ] RegisterModal con validaciones
- [ ] ContactModal con validaciones

### Preparación para próximos pasos (equipo)

- [ ] Implementar `AnimatedBackgroundComponent` en `src/app/shared/components/animated-background/animated-background.component.ts` (stub creado).
- [ ] Añadir validaciones avanzadas utilizando contratos en `src/app/shared/validation/validation.types.ts`.
- [ ] Integrar mensajes por campo en los formularios de los modales.

### Funcionalidad

- [ ] Navegación entre modales
- [ ] Formularios con validación en tiempo real
- [ ] Toasts para acciones
- [ ] Scroll suave entre secciones
- [ ] Menú móvil funcional
- [ ] Animaciones de entrada por sección

### UI/UX

- [ ] Todos los colores coinciden con React
- [ ] Tipografía correcta (Inter)
- [ ] Espaciados consistentes
- [ ] Responsive en todos los breakpoints
- [ ] Hover states en botones y links
- [ ] Focus states para accesibilidad

### Testing

- [ ] Tests unitarios para servicios
- [ ] Tests de componentes principales
- [ ] E2E test del flujo principal
- [ ] Build de producción sin errores

---

## 🎨 Recursos de Diseño

### Paleta de Colores

```scss
$background: #0f0f0f;
$background-secondary: #1c1c1c;
$foreground: #f9f9f9;
$primary: #ffd8a9; // Honey
$secondary: #c9d6a5; // Green
$accent: #eba94e; // Orange
```

### Tipografía

```css
font-family: 'Inter', system-ui, sans-serif;
```

### Breakpoints (Tailwind)

```
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

---

## 🐛 Debugging

### Problemas Comunes

1. **Error: Can't bind to 'formGroup'**

   - Solución: Importar `ReactiveFormsModule`

2. **Error: No provider for MatDialog**

   - Solución: Asegurar que `provideAnimations()` esté en `app.config.ts`

3. **Estilos de Tailwind no se aplican**

   - Solución: Verificar `tailwind.config.js` y que los paths incluyan `./src/**/*.{html,ts}`

4. **Iconos lucide no se muestran**
   - Solución: Importar `LucideAngularModule` en el componente

---

## 📚 Referencias

- [Angular Documentation](https://angular.dev/)
- [Angular Material](https://material.angular.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)
- [ngx-toastr](https://www.npmjs.com/package/ngx-toastr)

---

## 🚀 Deployment

### Build para Producción

```bash
ng build --configuration production
```

### Deploy en Vercel/Netlify

1. Conectar repo de Git
2. Configurar build command: `ng build`
3. Configurar output directory: `dist/honeybalance-angular/browser`

---

**¡Buena suerte completando el proyecto!** 🍯

Si tienes dudas, revisa los archivos de documentación:

- `TRANSFORMATION_LOG.md`
- `react-angular-map.md`
- `validation_checklist.md`
