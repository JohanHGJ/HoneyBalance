# Estructura del Proyecto HoneyBalance Angular

Este documento describe la organización y arquitectura del proyecto HoneyBalance en Angular 17+.

---

## 📁 Estructura de Carpetas

```
src/app/
├── core/
│   ├── services/          # Servicios singleton globales
│   │   ├── modal.service.ts
│   │   └── toast.service.ts
│   └── models/            # Interfaces y tipos TypeScript
│       └── index.ts
│
├── shared/
│   ├── components/        # Componentes reutilizables
│   │   ├── logo/
│   │   ├── animated-background/
│   │   └── button/
│   └── directives/        # Directivas personalizadas
│
├── features/
│   └── home/              # Módulo de página principal
│       ├── components/
│       │   ├── hero/
│       │   ├── features/
│       │   ├── why-use/
│       │   ├── how-it-works/
│       │   ├── testimonials/
│       │   └── cta-section/
│       └── home.component.ts
│
└── layout/                # Componentes de estructura
    ├── header/
    ├── footer/
    └── modals/
        ├── login-modal/
        ├── register-modal/
        └── contact-modal/
```

---

## 🎯 Propósito de Cada Carpeta

### `/core`

Contiene servicios singleton y modelos que son fundamentales para toda la aplicación.

- **Servicios globales:** ModalService, ToastService
- **Interceptores:** HTTP interceptors si fueran necesarios
- **Guards:** Route guards para protección de rutas
- **Models:** Interfaces TypeScript compartidas

**Regla:** Los servicios en core deben ser `providedIn: 'root'`

### `/shared`

Componentes, directivas y pipes reutilizables en múltiples features.

- **Componentes UI:** Botones, logos, backgrounds
- **Directivas:** Directivas personalizadas
- **Pipes:** Transformación de datos

**Regla:** Todo en shared debe ser standalone y reutilizable

### `/features`

Módulos organizados por funcionalidad de negocio.

- **Home:** Landing page con todas sus secciones
- **Auth:** (Futuro) Autenticación y perfil
- **Dashboard:** (Futuro) Panel de control

**Regla:** Cada feature es independiente y lazy-loadable

### `/layout`

Componentes de estructura que envuelven el contenido.

- **Header:** Navegación principal
- **Footer:** Pie de página
- **Modals:** Diálogos globales

**Regla:** Components de layout se importan en el componente raíz

---

## 🔧 Servicios Principales

### `ModalService`

Gestiona la apertura y cierre de modales usando Angular Material Dialog.

```typescript
@Injectable({ providedIn: 'root' })
export class ModalService {
  openLogin();
  openRegister();
  openContact();
}
```

### `ToastService`

Wrapper de ngx-toastr para notificaciones.

```typescript
@Injectable({ providedIn: 'root' })
export class ToastService {
  success(message: string);
  error(message: string);
  info(message: string);
}
```

---

## 🎨 Convenciones de Estilo

- **Tailwind CSS:** Utility-first para estilos
- **SCSS:** Para estilos con scope de componente
- **BEM:** No necesario con Tailwind
- **Variables:** Definidas en `tailwind.config.js`

### Paleta de Colores

```scss
$background: #0f0f0f;
$background-secondary: #1c1c1c;
$foreground: #f9f9f9;
$primary: #ffd8a9; // Honey
$secondary: #c9d6a5; // Green
$accent: #eba94e; // Orange
```

---

## 🚀 Flujo de Datos

```
Usuario → Header (click) → ModalService → Dialog → Formulario → ToastService
```

### Comunicación entre Componentes

1. **Padre → Hijo:** `@Input()`
2. **Hijo → Padre:** `@Output()` + `EventEmitter`
3. **Hermanos:** `Service` con estado compartido
4. **Global:** `Service` en `core/`

---

## 📦 Componentes Standalone

Este proyecto usa **Standalone Components** (Angular 14+):

```typescript
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header.component.html'
})
```

**Ventajas:**

- No necesita NgModules
- Importación explícita
- Mejor tree-shaking
- Más fácil de entender

---

## 🔄 Ciclo de Vida de Componentes

```typescript
export class MyComponent implements OnInit, OnDestroy {
  ngOnInit() {
    // Inicialización (equivalente a useEffect con [])
  }

  ngOnDestroy() {
    // Limpieza (equivalente a useEffect cleanup)
  }
}
```

---

## 🎬 Animaciones

Uso de Angular Animations en lugar de Framer Motion:

```typescript
@Component({
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms', style({ opacity: 1 }))
      ])
    ])
  ]
})
```

---

## 📝 Formularios

Uso de **Reactive Forms**:

```typescript
export class LoginComponent {
  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor(private fb: FormBuilder) {}
}
```

---

## 🧪 Testing

```bash
# Ejecutar tests
ng test

# Tests con coverage
ng test --code-coverage

# E2E tests (si aplica)
ng e2e
```

---

## 🚀 Build y Deployment

```bash
# Desarrollo
ng serve

# Producción
ng build --configuration production

# Preview de producción
ng serve --configuration production
```

---

## 📚 Recursos Adicionales

- [Angular Documentation](https://angular.dev/)
- [Angular Material](https://material.angular.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [lucide-angular](https://github.com/lucide-icons/lucide)

---

**Última actualización:** 1 de noviembre de 2025
