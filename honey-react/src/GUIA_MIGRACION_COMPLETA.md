# Guía Completa de Migración: React → Angular
## HoneyBalance - Modo Claro

**Última actualización:** 31 de octubre de 2025  
**Versión:** 1.0.0

---

## Tabla de Contenidos

1. [Análisis del Proyecto React Actual](#1-análisis-del-proyecto-react-actual)
2. [Plan de Migración Paso a Paso](#2-plan-de-migración-paso-a-paso)
3. [Equivalencias React ↔ Angular](#3-equivalencias-react--angular)
4. [Migración Visual (UI) - Modo Claro](#4-migración-visual-ui---modo-claro)
5. [Migración de Componentes](#5-migración-de-componentes)
6. [Migración de Estado y Lógica](#6-migración-de-estado-y-lógica)
7. [Configuración de Estilos - Modo Claro](#7-configuración-de-estilos---modo-claro)
8. [Optimización y Pruebas](#8-optimización-y-pruebas)
9. [Diagrama Visual de Arquitectura](#9-diagrama-visual-de-arquitectura)
10. [Timeline y Notas Finales](#10-timeline-y-notas-finales)

---

## 1. Análisis del Proyecto React Actual

### Estructura de Carpetas

```
HoneyBalance-React/
├── App.tsx                         # Componente raíz, maneja estado de modales
├── components/
│   ├── Header.tsx                  # Navegación sticky con scroll detection
│   ├── Hero.tsx                    # Hero section con CTAs
│   ├── Features.tsx                # Características del producto (3 cards)
│   ├── WhyUse.tsx                  # Beneficios de usar HoneyBalance
│   ├── HowItWorks.tsx             # Pasos de uso (3 steps)
│   ├── Testimonials.tsx           # Testimonios de usuarios
│   ├── CTASection.tsx             # Call to action final
│   ├── Footer.tsx                  # Footer con enlaces y contacto
│   ├── LoginModal.tsx             # Modal de login con validación
│   ├── RegisterModal.tsx          # Modal de registro con validación
│   ├── ContactModal.tsx           # Modal de contacto
│   ├── Logo.tsx                    # Componente de logo SVG
│   ├── AnimatedBackground.tsx     # Fondo animado con partículas
│   ├── OptimizedBackground.tsx    # Fondo optimizado para performance
│   ├── figma/
│   │   └── ImageWithFallback.tsx  # Wrapper de imágenes con fallback
│   └── ui/                         # 40+ componentes UI reutilizables
│       ├── button.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── sonner.tsx              # Toast notifications
│       └── ...
└── styles/
    └── globals.css                 # Estilos globales, variables CSS
```

### Dependencias Principales

**React y Core:**
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^5.0.0"
}
```

**UI y Animaciones:**
```json
{
  "motion": "^10.16.0",              // Framer Motion (ahora Motion)
  "lucide-react": "^0.263.1",        // Iconos
  "sonner": "^2.0.3"                 // Notificaciones toast
}
```

**Estilos:**
```json
{
  "tailwindcss": "^4.0.0"            // Utility-first CSS
}
```

### Puntos Clave a Revisar Antes de Migrar

**Estado y Props:**
- `App.tsx` maneja estado de modales con `useState`
- Props se pasan mediante funciones callback (`onLoginClick`, `onRegisterClick`, etc.)
- No hay Context API ni Redux, todo es prop drilling

**Animaciones:**
- Uso extensivo de `motion` (Framer Motion) para animaciones de entrada
- `whileInView`, `initial`, `animate` en múltiples componentes
- Animaciones de scroll en Header

**Formularios:**
- Validación manual con `useState` para errores
- Componentes controlados (email, password)
- Pattern matching para validación de email

**Modales:**
- Dialog component de UI library
- Control de apertura/cierre mediante props `open` y `onOpenChange`

**Estilos (Modo Oscuro Actual):**
- Fondo principal: `#0E0E0E` / `#0F0F0F` / `#1C1C1C`
- Texto: `#F9F9F9`
- Colores de marca: `#FFD8A9` (melocotón), `#F6C667` (miel), `#EBA94E` (caramelo), `#C9D6A5` (verde oliva)

---

## 2. Plan de Migración Paso a Paso

### Fase 1: Configuración Inicial

#### Paso 1.1: Instalar Angular CLI

```bash
# Instalar Angular CLI globalmente
npm install -g @angular/cli

# Verificar instalación
ng version
```

#### Paso 1.2: Crear Proyecto Angular

```bash
# Crear nuevo proyecto con routing y SCSS
ng new honeybalance-angular --routing --style=scss

# Durante la configuración, seleccionar:
# ? Would you like to add Angular routing? Yes
# ? Which stylesheet format would you like to use? SCSS
# ? Do you want to enable Server-Side Rendering (SSR) and Static Site Generation (SSG/Prerendering)? No

cd honeybalance-angular
```

#### Paso 1.3: Instalar Dependencias Equivalentes

```bash
# Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init

# Angular Animations
npm install @angular/animations

# Iconos (equivalente a lucide-react)
npm install lucide-angular

# Notificaciones (equivalente a sonner)
npm install ngx-toastr
npm install @angular/animations

# RxJS (ya viene con Angular, pero verificar versión)
npm install rxjs@^7.8.0
```

#### Paso 1.4: Configurar Tailwind CSS

**tailwind.config.js:**
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Modo Claro
        background: '#FFFFFF',
        foreground: '#1E1E1E',
        card: '#FFFFFF',
        'card-foreground': '#1E1E1E',
        
        // Colores de marca HoneyBalance (mantener)
        primary: '#F6C667',          // Miel suave
        'primary-foreground': '#1E1E1E',
        secondary: '#C9D6A5',        // Verde oliva claro
        'secondary-foreground': '#1E1E1E',
        accent: '#EBA94E',           // Caramelo suave
        'accent-foreground': '#1E1E1E',
        peach: '#FFD8A9',            // Melocotón
        
        // Colores UI
        muted: '#F5F5F5',
        'muted-foreground': '#6B7280',
        border: 'rgba(0, 0, 0, 0.1)',
        input: 'rgba(0, 0, 0, 0.05)',
        ring: '#F6C667',
        
        // Estados
        destructive: '#DC2626',
        'destructive-foreground': '#FFFFFF',
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
    },
  },
  plugins: [],
}
```

**src/styles.scss:**
```scss
@tailwind base;
@tailwind components;
@tailwind utilities;

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap');

:root {
  /* Modo Claro */
  --background: #FFFFFF;
  --foreground: #1E1E1E;
  --card: #FFFFFF;
  --card-foreground: #1E1E1E;
  --primary: #F6C667;
  --primary-foreground: #1E1E1E;
  --secondary: #C9D6A5;
  --accent: #EBA94E;
  --peach: #FFD8A9;
  --muted: #F5F5F5;
  --muted-foreground: #6B7280;
  --border: rgba(0, 0, 0, 0.1);
  --radius: 0.75rem;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
  background-color: var(--background);
  color: var(--foreground);
  font-size: 16px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

html {
  scroll-behavior: smooth;
}
```

**angular.json** (agregar Tailwind):
```json
{
  "projects": {
    "honeybalance-angular": {
      "architect": {
        "build": {
          "options": {
            "styles": [
              "src/styles.scss"
            ]
          }
        }
      }
    }
  }
}
```

#### Paso 1.5: Configurar ngx-toastr

**app.module.ts:**
```typescript
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ToastrModule } from 'ngx-toastr';

@NgModule({
  imports: [
    BrowserAnimationsModule,
    ToastrModule.forRoot({
      positionClass: 'toast-top-center',
      preventDuplicates: true,
      timeOut: 3000,
      closeButton: true,
    })
  ]
})
export class AppModule { }
```

### Fase 2: Estructura de Módulos

#### Paso 2.1: Crear Módulos Principales

```bash
# Core module (servicios singleton)
ng generate module core

# Shared module (componentes reutilizables)
ng generate module shared
ng generate module shared/ui

# Features modules
ng generate module features/home --routing
ng generate module features/auth
```

#### Paso 2.2: Crear Servicios Core

```bash
# Servicios principales
ng generate service core/services/modal
ng generate service core/services/scroll
ng generate service core/services/toast
```

#### Paso 2.3: Estructura Propuesta

```
src/app/
├── core/
│   ├── services/
│   │   ├── modal.service.ts
│   │   ├── scroll.service.ts
│   │   └── toast.service.ts
│   └── core.module.ts
│
├── shared/
│   ├── components/
│   │   ├── logo/
│   │   ├── animated-background/
│   │   └── optimized-background/
│   ├── ui/
│   │   ├── button/
│   │   ├── dialog/
│   │   ├── input/
│   │   └── label/
│   └── shared.module.ts
│
├── features/
│   ├── home/
│   │   ├── components/
│   │   │   ├── header/
│   │   │   ├── hero/
│   │   │   ├── features/
│   │   │   ├── why-use/
│   │   │   ├── how-it-works/
│   │   │   ├── testimonials/
│   │   │   ├── cta-section/
│   │   │   └── footer/
│   │   ├── home.component.ts
│   │   ├── home.component.html
│   │   └── home.module.ts
│   │
│   └── auth/
│       ├── components/
│       │   ├── login-modal/
│       │   ├── register-modal/
│       │   └── contact-modal/
│       └── auth.module.ts
│
├── app.component.ts
├── app.component.html
├── app.module.ts
└── app-routing.module.ts
```

---

## 3. Equivalencias React ↔ Angular

### Tabla de Equivalencias

| Concepto | React | Angular |
|----------|-------|---------|
| **Estado local** | `useState` | Variables de clase / `BehaviorSubject` |
| **Ciclo de vida (mount)** | `useEffect(() => {}, [])` | `ngOnInit()` |
| **Ciclo de vida (unmount)** | `useEffect(() => () => cleanup, [])` | `ngOnDestroy()` |
| **Referencia DOM** | `useRef` | `@ViewChild` / `ElementRef` |
| **Props (entrada)** | `props.value` | `@Input() value` |
| **Callbacks (salida)** | `props.onClick()` | `@Output() clicked = new EventEmitter()` |
| **Estado global** | Context API / Redux | Servicios inyectables / NgRx |
| **Routing** | React Router | `@angular/router` |
| **Animaciones** | Framer Motion | `@angular/animations` |
| **HTTP** | fetch / axios | `HttpClient` |
| **Formularios** | Controlled components | Reactive Forms |
| **Optimización** | `memo`, `useMemo` | `OnPush` Change Detection |

### Ejemplo 1: Estado Local

**React:**
```tsx
import { useState } from 'react';

function LoginModal() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log({ email, password });
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input 
        value={email} 
        onChange={(e) => setEmail(e.target.value)} 
      />
      <input 
        type={showPassword ? 'text' : 'password'}
        value={password} 
        onChange={(e) => setPassword(e.target.value)} 
      />
      <button type="button" onClick={() => setShowPassword(!showPassword)}>
        Toggle
      </button>
    </form>
  );
}
```

**Angular:**
```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'app-login-modal',
  templateUrl: './login-modal.component.html'
})
export class LoginModalComponent {
  email = '';
  password = '';
  showPassword = false;
  
  handleSubmit(event: Event) {
    event.preventDefault();
    console.log({ email: this.email, password: this.password });
  }
  
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
}
```

**Angular Template:**
```html
<form (ngSubmit)="handleSubmit($event)">
  <input [(ngModel)]="email" name="email" />
  <input 
    [type]="showPassword ? 'text' : 'password'"
    [(ngModel)]="password" 
    name="password"
  />
  <button type="button" (click)="togglePasswordVisibility()">
    Toggle
  </button>
</form>
```

### Ejemplo 2: Props e Inputs

**React:**
```tsx
interface HeaderProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onContactClick: () => void;
}

function Header({ onLoginClick, onRegisterClick, onContactClick }: HeaderProps) {
  return (
    <header>
      <button onClick={onLoginClick}>Login</button>
      <button onClick={onRegisterClick}>Register</button>
      <button onClick={onContactClick}>Contact</button>
    </header>
  );
}

// Uso
<Header 
  onLoginClick={() => setIsLoginOpen(true)}
  onRegisterClick={() => setIsRegisterOpen(true)}
  onContactClick={() => setIsContactOpen(true)}
/>
```

**Angular:**
```typescript
import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-header',
  template: `
    <header>
      <button (click)="loginClick.emit()">Login</button>
      <button (click)="registerClick.emit()">Register</button>
      <button (click)="contactClick.emit()">Contact</button>
    </header>
  `
})
export class HeaderComponent {
  @Output() loginClick = new EventEmitter<void>();
  @Output() registerClick = new EventEmitter<void>();
  @Output() contactClick = new EventEmitter<void>();
}
```

**Uso en template padre:**
```html
<app-header
  (loginClick)="openLoginModal()"
  (registerClick)="openRegisterModal()"
  (contactClick)="openContactModal()"
></app-header>
```

### Ejemplo 3: useEffect → Lifecycle Hooks

**React (Scroll Detection):**
```tsx
import { useState, useEffect } from 'react';

function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    
    window.addEventListener('scroll', handleScroll);
    
    // Cleanup
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  return (
    <header className={isScrolled ? 'scrolled' : ''}>
      {/* content */}
    </header>
  );
}
```

**Angular (con RxJS):**
```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { fromEvent, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-header',
  template: `
    <header [ngClass]="{'scrolled': isScrolled}">
      <!-- content -->
    </header>
  `
})
export class HeaderComponent implements OnInit, OnDestroy {
  isScrolled = false;
  private scrollSubscription?: Subscription;
  
  ngOnInit() {
    this.scrollSubscription = fromEvent(window, 'scroll')
      .pipe(
        map(() => window.scrollY > 20)
      )
      .subscribe(scrolled => this.isScrolled = scrolled);
  }
  
  ngOnDestroy() {
    this.scrollSubscription?.unsubscribe();
  }
}
```

---

## 4. Migración Visual (UI) - Modo Claro

### Conversión de Paleta de Colores

**Tabla de Conversión:**

| Uso | React (Modo Oscuro) | Angular (Modo Claro) | CSS Variable |
|-----|---------------------|---------------------|--------------|
| Fondo principal | `#0E0E0E` / `#0F0F0F` | `#FFFFFF` | `--background` |
| Fondo tarjetas | `#1C1C1C` | `#FFFFFF` (con borde) | `--card` |
| Texto principal | `#F9F9F9` | `#1E1E1E` | `--foreground` |
| Texto secundario | `#F9F9F9/80` | `#6B7280` | `--muted-foreground` |
| Bordes | `rgba(255,255,255,0.1)` | `rgba(0,0,0,0.1)` | `--border` |
| Fondo muted | `#2A2A2A` | `#F5F5F5` | `--muted` |
| **Colores de marca (mantener)** | | | |
| Miel | `#F6C667` | `#F6C667` | `--primary` |
| Melocotón | `#FFD8A9` | `#FFD8A9` | `--peach` |
| Caramelo | `#EBA94E` | `#EBA94E` | `--accent` |
| Verde oliva | `#C9D6A5` | `#C9D6A5` | `--secondary` |

### Ejemplos de Componentes UI (Modo Claro)

#### Botón Primario

**HTML/Tailwind:**
```html
<button class="
  bg-peach 
  text-gray-900 
  hover:bg-accent 
  shadow-md 
  hover:shadow-lg 
  px-6 py-3 
  rounded-lg 
  transition-all 
  duration-150
">
  Usar ahora
</button>
```

**SCSS Component:**
```scss
.btn-primary {
  background-color: var(--peach);
  color: var(--foreground);
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
  transition: all 0.15s ease-in-out;
  
  &:hover {
    background-color: var(--accent);
    box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
  }
}
```

#### Botón Outline

```html
<button class="
  border-2 
  border-peach 
  text-peach 
  hover:bg-peach/10 
  px-6 py-3 
  rounded-lg 
  transition-all
">
  Ver más
</button>
```

#### Tarjeta (Card)

```html
<div class="
  bg-white 
  border 
  border-gray-200 
  rounded-2xl 
  p-8 
  shadow-sm 
  hover:shadow-xl 
  transition-all 
  duration-300
">
  <div class="
    w-12 h-12 
    rounded-full 
    bg-peach/30 
    flex items-center justify-center 
    mb-4
  ">
    <!-- Icono -->
  </div>
  <h3 class="text-gray-900 mb-2">Título</h3>
  <p class="text-gray-600">Descripción de la característica...</p>
</div>
```

#### Header (Modo Claro)

```html
<header class="
  fixed top-0 left-0 right-0 z-50 
  bg-white/90 
  backdrop-blur-md 
  border-b 
  border-gray-200 
  shadow-sm
">
  <div class="container mx-auto px-4 md:px-8 lg:px-24">
    <div class="flex items-center justify-between h-20">
      <!-- Logo y navegación -->
    </div>
  </div>
</header>
```

### Integración de Estilos en Angular

**Paso 1: Configurar Tailwind (ya hecho en Fase 1)**

**Paso 2: Crear utilities SCSS**

**src/styles/utilities.scss:**
```scss
/* Botones */
.btn-primary {
  @apply bg-peach text-gray-900 hover:bg-accent;
  @apply shadow-md hover:shadow-lg;
  @apply px-6 py-3 rounded-lg;
  @apply transition-all duration-150;
  @apply font-medium;
}

.btn-outline {
  @apply border-2 border-peach text-peach;
  @apply hover:bg-peach/10;
  @apply px-6 py-3 rounded-lg;
  @apply transition-all duration-150;
}

/* Cards */
.card {
  @apply bg-white border border-gray-200;
  @apply rounded-2xl p-8;
  @apply shadow-sm hover:shadow-xl;
  @apply transition-all duration-300;
}

/* Inputs */
.input-field {
  @apply w-full px-4 py-3;
  @apply border border-gray-300 rounded-lg;
  @apply bg-white text-gray-900;
  @apply focus:border-primary focus:ring-2 focus:ring-primary/20;
  @apply outline-none transition-all;
}

/* Containers */
.section-container {
  @apply container mx-auto px-4 md:px-8 lg:px-24 py-20;
}
```

**Paso 3: Importar en styles.scss**

```scss
@import './styles/utilities.scss';
```

---

## 5. Migración de Componentes

### Mapa de Componentes

| React | Angular | Comando |
|-------|---------|---------|
| `App.tsx` | `app.component.ts` | (ya existe) |
| `Header.tsx` | `header.component.ts` | `ng g c features/home/components/header` |
| `Hero.tsx` | `hero.component.ts` | `ng g c features/home/components/hero` |
| `Features.tsx` | `features.component.ts` | `ng g c features/home/components/features` |
| `WhyUse.tsx` | `why-use.component.ts` | `ng g c features/home/components/why-use` |
| `HowItWorks.tsx` | `how-it-works.component.ts` | `ng g c features/home/components/how-it-works` |
| `Testimonials.tsx` | `testimonials.component.ts` | `ng g c features/home/components/testimonials` |
| `CTASection.tsx` | `cta-section.component.ts` | `ng g c features/home/components/cta-section` |
| `Footer.tsx` | `footer.component.ts` | `ng g c features/home/components/footer` |
| `LoginModal.tsx` | `login-modal.component.ts` | `ng g c features/auth/components/login-modal` |
| `RegisterModal.tsx` | `register-modal.component.ts` | `ng g c features/auth/components/register-modal` |
| `ContactModal.tsx` | `contact-modal.component.ts` | `ng g c features/auth/components/contact-modal` |
| `Logo.tsx` | `logo.component.ts` | `ng g c shared/components/logo` |
| `AnimatedBackground.tsx` | `animated-background.component.ts` | `ng g c shared/components/animated-background` |
| `OptimizedBackground.tsx` | `optimized-background.component.ts` | `ng g c shared/components/optimized-background` |

### Componente: App

**React - App.tsx:**
```tsx
import React, { useState } from 'react';
import { Toaster } from './components/ui/sonner';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { WhyUse } from './components/WhyUse';
import { HowItWorks } from './components/HowItWorks';
import { Testimonials } from './components/Testimonials';
import { CTASection } from './components/CTASection';
import { Footer } from './components/Footer';
import { LoginModal } from './components/LoginModal';
import { RegisterModal } from './components/RegisterModal';
import { ContactModal } from './components/ContactModal';

export default function App() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <Header
        onLoginClick={() => setIsLoginOpen(true)}
        onRegisterClick={() => setIsRegisterOpen(true)}
        onContactClick={() => setIsContactOpen(true)}
      />

      <main>
        <Hero
          onLoginClick={() => setIsLoginOpen(true)}
          onRegisterClick={() => setIsRegisterOpen(true)}
        />
        <Features />
        <WhyUse />
        <HowItWorks />
        <Testimonials />
        <CTASection onRegisterClick={() => setIsRegisterOpen(true)} />
      </main>

      <Footer onContactClick={() => setIsContactOpen(true)} />

      <LoginModal
        open={isLoginOpen}
        onOpenChange={setIsLoginOpen}
        onRegisterClick={() => setIsRegisterOpen(true)}
      />

      <RegisterModal
        open={isRegisterOpen}
        onOpenChange={setIsRegisterOpen}
        onLoginClick={() => setIsLoginOpen(true)}
      />

      <ContactModal open={isContactOpen} onOpenChange={setIsContactOpen} />

      <Toaster richColors position="top-center" />
    </div>
  );
}
```

**Angular - app.component.ts:**
```typescript
import { Component } from '@angular/core';
import { ModalService } from './core/services/modal.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  constructor(private modalService: ModalService) {}

  openLogin() {
    this.modalService.openLogin();
  }

  openRegister() {
    this.modalService.openRegister();
  }

  openContact() {
    this.modalService.openContact();
  }
}
```

**Angular - app.component.html:**
```html
<div class="min-h-screen bg-white">
  <app-header
    (loginClick)="openLogin()"
    (registerClick)="openRegister()"
    (contactClick)="openContact()"
  ></app-header>

  <main>
    <app-hero
      (loginClick)="openLogin()"
      (registerClick)="openRegister()"
    ></app-hero>
    
    <app-features></app-features>
    <app-why-use></app-why-use>
    <app-how-it-works></app-how-it-works>
    <app-testimonials></app-testimonials>
    
    <app-cta-section
      (registerClick)="openRegister()"
    ></app-cta-section>
  </main>

  <app-footer
    (contactClick)="openContact()"
  ></app-footer>

  <!-- Modales controlados por servicio -->
  <app-login-modal></app-login-modal>
  <app-register-modal></app-register-modal>
  <app-contact-modal></app-contact-modal>
</div>
```

### Componente: Header

**Generar componente:**
```bash
ng generate component features/home/components/header --skip-tests
```

**header.component.ts:**
```typescript
import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { fromEvent, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @Output() loginClick = new EventEmitter<void>();
  @Output() registerClick = new EventEmitter<void>();
  @Output() contactClick = new EventEmitter<void>();

  isScrolled = false;
  isMobileMenuOpen = false;
  
  private scrollSubscription?: Subscription;

  ngOnInit() {
    // Detectar scroll
    this.scrollSubscription = fromEvent(window, 'scroll')
      .pipe(map(() => window.scrollY > 20))
      .subscribe(scrolled => this.isScrolled = scrolled);
  }

  ngOnDestroy() {
    this.scrollSubscription?.unsubscribe();
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.isMobileMenuOpen = false;
    }
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }
}
```

**header.component.html:**
```html
<header 
  class="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
  [ngClass]="{
    'bg-white/90 backdrop-blur-md shadow-sm border-b border-gray-200': isScrolled,
    'bg-white/25 backdrop-blur-sm': !isScrolled
  }"
>
  <div class="container mx-auto px-4 md:px-8 lg:px-24">
    <div class="flex items-center justify-between h-20">
      
      <!-- Logo -->
      <div 
        class="flex items-center gap-3 cursor-pointer"
        (click)="scrollToSection('hero')"
      >
        <app-logo class="w-11 h-11"></app-logo>
        <span class="text-xl font-semibold text-peach hidden sm:block">
          HoneyBalance
        </span>
      </div>

      <!-- Desktop Navigation -->
      <nav class="hidden md:flex items-center gap-8">
        <button
          (click)="scrollToSection('features')"
          class="text-gray-700 hover:text-peach transition-colors relative group"
        >
          Características
          <span class="absolute bottom-0 left-0 w-0 h-0.5 bg-peach group-hover:w-full transition-all duration-300"></span>
        </button>
        
        <button
          (click)="scrollToSection('how-it-works')"
          class="text-gray-700 hover:text-peach transition-colors relative group"
        >
          ¿Cómo funciona?
          <span class="absolute bottom-0 left-0 w-0 h-0.5 bg-peach group-hover:w-full transition-all duration-300"></span>
        </button>
        
        <button
          (click)="contactClick.emit()"
          class="text-gray-700 hover:text-peach transition-colors relative group"
        >
          Contacto
          <span class="absolute bottom-0 left-0 w-0 h-0.5 bg-peach group-hover:w-full transition-all duration-300"></span>
        </button>
      </nav>

      <!-- CTA Buttons - Desktop -->
      <div class="hidden md:flex items-center gap-3">
        <button
          (click)="loginClick.emit()"
          class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
        >
          Iniciar sesión
        </button>
        
        <button
          (click)="registerClick.emit()"
          class="px-6 py-2 bg-peach text-gray-900 hover:bg-accent rounded-lg shadow-md hover:shadow-lg transition-all"
        >
          Registro
        </button>
      </div>

      <!-- Mobile Menu Toggle -->
      <button
        class="md:hidden p-2 text-gray-700"
        (click)="toggleMobileMenu()"
      >
        <svg 
          *ngIf="!isMobileMenuOpen"
          xmlns="http://www.w3.org/2000/svg" 
          width="24" 
          height="24" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2"
        >
          <line x1="4" x2="20" y1="12" y2="12"/>
          <line x1="4" x2="20" y1="6" y2="6"/>
          <line x1="4" x2="20" y1="18" y2="18"/>
        </svg>
        
        <svg 
          *ngIf="isMobileMenuOpen"
          xmlns="http://www.w3.org/2000/svg" 
          width="24" 
          height="24" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2"
        >
          <path d="M18 6 6 18"/>
          <path d="m6 6 12 12"/>
        </svg>
      </button>
    </div>

    <!-- Mobile Menu -->
    <div 
      *ngIf="isMobileMenuOpen"
      class="md:hidden pb-6 bg-white/98 backdrop-blur-sm -mx-4 px-4 border-t border-gray-200"
    >
      <nav class="flex flex-col gap-4 mt-4">
        <button
          (click)="scrollToSection('features')"
          class="text-left py-2 text-gray-700 hover:text-peach transition-colors"
        >
          Características
        </button>
        
        <button
          (click)="scrollToSection('how-it-works')"
          class="text-left py-2 text-gray-700 hover:text-peach transition-colors"
        >
          ¿Cómo funciona?
        </button>
        
        <button
          (click)="contactClick.emit()"
          class="text-left py-2 text-gray-700 hover:text-peach transition-colors"
        >
          Contacto
        </button>
        
        <div class="flex flex-col gap-2 pt-2">
          <button
            (click)="loginClick.emit()"
            class="w-full px-4 py-2 border-2 border-peach text-peach hover:bg-peach/10 rounded-lg transition-all"
          >
            Iniciar sesión
          </button>
          
          <button
            (click)="registerClick.emit()"
            class="w-full px-4 py-2 bg-peach text-gray-900 hover:bg-accent rounded-lg transition-all"
          >
            Registro
          </button>
        </div>
      </nav>
    </div>
  </div>
</header>
```

### Componente: Hero

**Generar:**
```bash
ng generate component features/home/components/hero --skip-tests
```

**hero.component.ts:**
```typescript
import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-hero',
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.scss']
})
export class HeroComponent {
  @Output() loginClick = new EventEmitter<void>();
  @Output() registerClick = new EventEmitter<void>();

  scrollToHowItWorks() {
    const section = document.getElementById('how-it-works');
    section?.scrollIntoView({ behavior: 'smooth' });
  }
}
```

**hero.component.html:**
```html
<section 
  id="hero" 
  class="relative min-h-screen flex items-center pt-20 overflow-hidden bg-gradient-to-b from-gray-50 to-white"
>
  <!-- Animated Background -->
  <div class="absolute inset-0">
    <app-animated-background></app-animated-background>
  </div>

  <div class="container relative z-10 mx-auto px-4 md:px-8 lg:px-24 py-12 md:py-20">
    <div class="grid md:grid-cols-2 gap-12 items-center">
      
      <!-- Left Column - Content -->
      <div class="space-y-6">
        <div>
          <h1 class="text-gray-900 mb-4">
            Finanzas simples, decisiones inteligentes
          </h1>
          <p class="text-gray-600 max-w-lg">
            Organiza tus ingresos, gastos e inventario con facilidad.
            HoneyBalance simplifica tus números para que te enfoques en crecer.
          </p>
        </div>

        <div class="flex flex-col sm:flex-row gap-4">
          <button
            (click)="registerClick.emit()"
            class="bg-peach text-gray-900 hover:bg-accent shadow-lg hover:shadow-xl transition-all px-8 py-3 rounded-lg group flex items-center justify-center gap-2"
          >
            Usar ahora
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="16" 
              height="16" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              stroke-width="2"
              class="group-hover:translate-x-1 transition-transform"
            >
              <path d="M5 12h14"/>
              <path d="m12 5 7 7-7 7"/>
            </svg>
          </button>
          
          <button
            (click)="scrollToHowItWorks()"
            class="border-2 border-peach text-peach hover:bg-peach/10 transition-all px-8 py-3 rounded-lg"
          >
            Ver cómo funciona
          </button>
        </div>
      </div>

      <!-- Right Column - Image -->
      <div class="relative">
        <div class="relative rounded-2xl overflow-hidden shadow-2xl">
          <img
            src="https://images.unsplash.com/photo-1551288049-bebda4e38f71"
            alt="HoneyBalance Dashboard"
            class="w-full h-auto"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-peach/20 to-transparent"></div>
        </div>
      </div>
    </div>
  </div>
</section>
```

### Modales con Angular Material Dialog

**Instalar Angular Material (opcional):**
```bash
ng add @angular/material
```

**Alternativa sin Material: crear componente dialog propio**

**login-modal.component.ts:**
```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { ModalService } from '../../../core/services/modal.service';

@Component({
  selector: 'app-login-modal',
  templateUrl: './login-modal.component.html',
  styleUrls: ['./login-modal.component.scss']
})
export class LoginModalComponent implements OnInit, OnDestroy {
  isOpen = false;
  private modalSubscription?: Subscription;

  constructor(private modalService: ModalService) {}

  ngOnInit() {
    this.modalSubscription = this.modalService.modalState$
      .subscribe(state => {
        this.isOpen = state.isLoginOpen;
      });
  }

  ngOnDestroy() {
    this.modalSubscription?.unsubscribe();
  }

  close() {
    this.modalService.closeLogin();
  }

  openRegister() {
    this.modalService.closeLogin();
    this.modalService.openRegister();
  }
}
```

---

## 6. Migración de Estado y Lógica

### Servicio de Modales (Estado Global)

**core/services/modal.service.ts:**
```typescript
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ModalState {
  isLoginOpen: boolean;
  isRegisterOpen: boolean;
  isContactOpen: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private modalStateSubject = new BehaviorSubject<ModalState>({
    isLoginOpen: false,
    isRegisterOpen: false,
    isContactOpen: false
  });

  modalState$: Observable<ModalState> = this.modalStateSubject.asObservable();

  // Login
  openLogin() {
    this.updateModalState({ isLoginOpen: true });
  }

  closeLogin() {
    this.updateModalState({ isLoginOpen: false });
  }

  // Register
  openRegister() {
    this.updateModalState({ isRegisterOpen: true });
  }

  closeRegister() {
    this.updateModalState({ isRegisterOpen: false });
  }

  // Contact
  openContact() {
    this.updateModalState({ isContactOpen: true });
  }

  closeContact() {
    this.updateModalState({ isContactOpen: false });
  }

  private updateModalState(partialState: Partial<ModalState>) {
    const currentState = this.modalStateSubject.value;
    this.modalStateSubject.next({
      ...currentState,
      ...partialState
    });
  }
}
```

### Formularios Reactivos (Reactive Forms)

**React (Validación Manual):**
```tsx
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [errors, setErrors] = useState<{email?: string; password?: string}>({});

const validateForm = () => {
  const newErrors: {email?: string; password?: string} = {};
  
  if (!email) {
    newErrors.email = 'El email es requerido';
  } else if (!/\S+@\S+\.\S+/.test(email)) {
    newErrors.email = 'Email inválido';
  }
  
  if (!password) {
    newErrors.password = 'La contraseña es requerida';
  } else if (password.length < 6) {
    newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
  }
  
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  if (validateForm()) {
    // Submit
  }
};
```

**Angular (Reactive Forms):**
```typescript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login-modal',
  templateUrl: './login-modal.component.html'
})
export class LoginModalComponent implements OnInit {
  loginForm!: FormGroup;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get emailControl() {
    return this.loginForm.get('email');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  onSubmit() {
    if (this.loginForm.valid) {
      const { email, password } = this.loginForm.value;
      
      // Aquí iría la llamada al API
      console.log({ email, password });
      
      this.toastr.success('¡Inicio de sesión exitoso!', 'Bienvenido');
      
      this.loginForm.reset();
    } else {
      this.loginForm.markAllAsTouched();
    }
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
}
```

**login-modal.component.html:**
```html
<form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
  <!-- Email -->
  <div class="space-y-2 mb-4">
    <label for="email" class="text-gray-700">Email</label>
    <div class="relative">
      <input
        id="email"
        type="email"
        formControlName="email"
        placeholder="tu@email.com"
        class="w-full px-4 py-3 border rounded-lg transition-all"
        [ngClass]="{
          'border-red-500': emailControl?.invalid && emailControl?.touched,
          'border-gray-300': !emailControl?.invalid || !emailControl?.touched,
          'focus:border-primary focus:ring-2 focus:ring-primary/20': emailControl?.valid
        }"
      />
    </div>
    
    <p 
      *ngIf="emailControl?.invalid && emailControl?.touched"
      class="text-sm text-red-500"
    >
      <span *ngIf="emailControl?.errors?.['required']">
        El email es requerido
      </span>
      <span *ngIf="emailControl?.errors?.['email']">
        Email inválido
      </span>
    </p>
  </div>

  <!-- Password -->
  <div class="space-y-2 mb-6">
    <label for="password" class="text-gray-700">Contraseña</label>
    <div class="relative">
      <input
        id="password"
        [type]="showPassword ? 'text' : 'password'"
        formControlName="password"
        placeholder="••••••••"
        class="w-full px-4 py-3 border rounded-lg pr-12 transition-all"
        [ngClass]="{
          'border-red-500': passwordControl?.invalid && passwordControl?.touched,
          'border-gray-300': !passwordControl?.invalid || !passwordControl?.touched
        }"
      />
      
      <button
        type="button"
        (click)="togglePasswordVisibility()"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
      >
        <!-- Icono Eye/EyeOff -->
      </button>
    </div>
    
    <p 
      *ngIf="passwordControl?.invalid && passwordControl?.touched"
      class="text-sm text-red-500"
    >
      <span *ngIf="passwordControl?.errors?.['required']">
        La contraseña es requerida
      </span>
      <span *ngIf="passwordControl?.errors?.['minlength']">
        La contraseña debe tener al menos 6 caracteres
      </span>
    </p>
  </div>

  <!-- Submit -->
  <button 
    type="submit" 
    [disabled]="loginForm.invalid"
    class="w-full bg-peach text-gray-900 hover:bg-accent px-6 py-3 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
  >
    Iniciar sesión
  </button>
</form>
```

**app.module.ts (importar ReactiveFormsModule):**
```typescript
import { ReactiveFormsModule } from '@angular/forms';

@NgModule({
  imports: [
    ReactiveFormsModule,
    // ...
  ]
})
```

### Manejo de Efectos con RxJS

**Scroll Service:**
```typescript
import { Injectable } from '@angular/core';
import { fromEvent, Observable } from 'rxjs';
import { map, throttleTime } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class ScrollService {
  scroll$: Observable<number>;

  constructor() {
    this.scroll$ = fromEvent(window, 'scroll').pipe(
      throttleTime(100),
      map(() => window.scrollY)
    );
  }

  scrollTo(elementId: string) {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
```

### HTTP Client (API Calls)

**core/services/api.service.ts:**
```typescript
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'https://api.honeybalance.com'; // URL de ejemplo

  constructor(private http: HttpClient) {}

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/auth/login`,
      credentials
    ).pipe(
      catchError(error => {
        console.error('Login error:', error);
        throw error;
      })
    );
  }

  // Otros métodos API...
}
```

**app.module.ts (importar HttpClientModule):**
```typescript
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  imports: [
    HttpClientModule,
    // ...
  ]
})
```

**Uso en componente:**
```typescript
import { ApiService } from '../../../core/services/api.service';

export class LoginModalComponent {
  constructor(
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  onSubmit() {
    if (this.loginForm.valid) {
      const credentials = this.loginForm.value;
      
      this.apiService.login(credentials).subscribe({
        next: (response) => {
          this.toastr.success('¡Inicio de sesión exitoso!');
          // Guardar token, redirigir, etc.
        },
        error: (error) => {
          this.toastr.error('Error al iniciar sesión', 'Error');
        }
      });
    }
  }
}
```

---

## 7. Configuración de Estilos - Modo Claro

### Tailwind Config Completo

**tailwind.config.js:**
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Modo Claro Base
        background: '#FFFFFF',
        foreground: '#1E1E1E',
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#1E1E1E',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#1E1E1E',
        },
        
        // Colores de marca HoneyBalance
        primary: {
          DEFAULT: '#F6C667',
          foreground: '#1E1E1E',
        },
        secondary: {
          DEFAULT: '#C9D6A5',
          foreground: '#1E1E1E',
        },
        accent: {
          DEFAULT: '#EBA94E',
          foreground: '#1E1E1E',
        },
        peach: '#FFD8A9',
        
        // UI
        muted: {
          DEFAULT: '#F5F5F5',
          foreground: '#6B7280',
        },
        destructive: {
          DEFAULT: '#DC2626',
          foreground: '#FFFFFF',
        },
        border: 'rgba(0, 0, 0, 0.1)',
        input: 'rgba(0, 0, 0, 0.05)',
        ring: '#F6C667',
        
        // Grays adicionales
        gray: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#1E1E1E',
        },
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'sans-serif'],
      },
      boxShadow: {
        'peach': '0 10px 40px rgba(255, 216, 169, 0.3)',
        'peach-sm': '0 4px 12px rgba(255, 216, 169, 0.2)',
      },
    },
  },
  plugins: [],
}
```

### Estilos Globales SCSS

**src/styles.scss:**
```scss
@tailwind base;
@tailwind components;
@tailwind utilities;

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap');

/* ===== VARIABLES CSS - MODO CLARO ===== */
:root {
  /* Colores base */
  --background: #FFFFFF;
  --foreground: #1E1E1E;
  --card: #FFFFFF;
  --card-foreground: #1E1E1E;
  --popover: #FFFFFF;
  --popover-foreground: #1E1E1E;
  
  /* Colores de marca HoneyBalance */
  --primary: #F6C667;           /* Miel suave */
  --primary-foreground: #1E1E1E;
  --secondary: #C9D6A5;         /* Verde oliva claro */
  --secondary-foreground: #1E1E1E;
  --accent: #EBA94E;            /* Caramelo suave */
  --accent-foreground: #1E1E1E;
  --peach: #FFD8A9;             /* Melocotón */
  
  /* Colores UI */
  --muted: #F5F5F5;
  --muted-foreground: #6B7280;
  --border: rgba(0, 0, 0, 0.1);
  --input: rgba(0, 0, 0, 0.05);
  --input-background: #FFFFFF;
  --ring: #F6C667;
  
  /* Destructive */
  --destructive: #DC2626;
  --destructive-foreground: #FFFFFF;
  
  /* Radius */
  --radius: 0.75rem;
  --radius-sm: 0.5rem;
  --radius-md: 0.625rem;
  --radius-lg: 0.75rem;
  
  /* Tipografía */
  --font-size: 16px;
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
}

/* ===== RESET Y BASE ===== */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background-color: var(--background);
  color: var(--foreground);
  font-size: var(--font-size);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

html {
  scroll-behavior: smooth;
}

/* ===== TIPOGRAFÍA ===== */
h1 {
  font-size: 2.5rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1.2;
  color: var(--foreground);
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
}

h2 {
  font-size: 2rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1.3;
  color: var(--foreground);
  
  @media (max-width: 768px) {
    font-size: 1.75rem;
  }
}

h3 {
  font-size: 1.5rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--foreground);
  
  @media (max-width: 768px) {
    font-size: 1.25rem;
  }
}

p {
  font-size: 1rem;
  font-weight: var(--font-weight-normal);
  line-height: 1.6;
  color: var(--muted-foreground);
}

/* ===== ANIMACIONES ===== */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInLeft {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes fadeInRight {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-fade-in-up {
  animation: fadeInUp 0.6s ease-out;
}

.animate-fade-in-left {
  animation: fadeInLeft 0.8s ease-out;
}

.animate-fade-in-right {
  animation: fadeInRight 0.8s ease-out;
}

/* ===== SCROLL BAR (Opcional) ===== */
::-webkit-scrollbar {
  width: 10px;
}

::-webkit-scrollbar-track {
  background: var(--muted);
}

::-webkit-scrollbar-thumb {
  background: var(--primary);
  border-radius: 5px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--accent);
}
```

### Utilities SCSS

**src/styles/utilities.scss:**
```scss
/* ===== BOTONES ===== */
.btn-primary {
  @apply bg-peach text-gray-900 hover:bg-accent;
  @apply shadow-md hover:shadow-lg;
  @apply px-6 py-3 rounded-lg;
  @apply transition-all duration-150 ease-in-out;
  @apply font-medium;
  @apply disabled:opacity-50 disabled:cursor-not-allowed;
}

.btn-outline {
  @apply border-2 border-peach text-peach;
  @apply hover:bg-peach/10;
  @apply px-6 py-3 rounded-lg;
  @apply transition-all duration-150;
  @apply font-medium;
}

.btn-ghost {
  @apply text-gray-700 hover:bg-gray-100;
  @apply px-4 py-2 rounded-lg;
  @apply transition-all duration-150;
}

.btn-link {
  @apply text-peach hover:text-accent;
  @apply underline-offset-4 hover:underline;
  @apply transition-colors;
}

/* ===== TARJETAS ===== */
.card {
  @apply bg-white border border-gray-200;
  @apply rounded-2xl p-8;
  @apply shadow-sm hover:shadow-xl;
  @apply transition-all duration-300;
}

.card-feature {
  @apply card;
  @apply hover:shadow-peach;
}

/* ===== INPUTS ===== */
.input-field {
  @apply w-full px-4 py-3;
  @apply border border-gray-300 rounded-lg;
  @apply bg-white text-gray-900;
  @apply placeholder:text-gray-400;
  @apply focus:border-primary focus:ring-2 focus:ring-primary/20;
  @apply outline-none transition-all;
}

.input-error {
  @apply border-red-500;
  @apply focus:border-red-500 focus:ring-red-500/20;
}

/* ===== CONTAINERS ===== */
.section-container {
  @apply container mx-auto px-4 md:px-8 lg:px-24 py-20;
}

.container-narrow {
  @apply max-w-4xl mx-auto px-4;
}

/* ===== GRADIENTES ===== */
.gradient-hero {
  @apply bg-gradient-to-b from-gray-50 to-white;
}

.gradient-peach {
  @apply bg-gradient-to-br from-peach to-accent;
}

.gradient-overlay {
  @apply absolute inset-0 bg-gradient-to-t from-peach/20 to-transparent;
}

/* ===== SOMBRAS ===== */
.shadow-peach {
  box-shadow: 0 10px 40px rgba(255, 216, 169, 0.3);
}

.shadow-peach-sm {
  box-shadow: 0 4px 12px rgba(255, 216, 169, 0.2);
}

/* ===== BADGES ===== */
.badge {
  @apply inline-flex items-center gap-1;
  @apply px-3 py-1 rounded-full;
  @apply text-sm font-medium;
}

.badge-primary {
  @apply badge bg-peach/20 text-peach;
}

.badge-secondary {
  @apply badge bg-secondary/20 text-secondary;
}

/* ===== DIVIDERS ===== */
.divider {
  @apply h-px bg-border;
}

.divider-vertical {
  @apply w-px bg-border;
}
```

**Importar en styles.scss:**
```scss
@import './styles/utilities.scss';
```

### Consistencia Responsive

**Breakpoints Tailwind (ya configurados):**
```scss
// sm: 640px
// md: 768px
// lg: 1024px
// xl: 1280px
// 2xl: 1536px
```

**Ejemplo de uso responsive:**
```html
<div class="
  px-4           <!-- Mobile: padding 1rem -->
  md:px-8        <!-- Tablet: padding 2rem -->
  lg:px-24       <!-- Desktop: padding 6rem -->
  
  text-2xl       <!-- Mobile: text-2xl -->
  md:text-3xl    <!-- Tablet: text-3xl -->
  lg:text-4xl    <!-- Desktop: text-4xl -->
">
  Contenido responsive
</div>
```

---

## 8. Optimización y Pruebas

### Checklist de Verificación

#### Funcionalidad
- [ ] Navegación entre secciones funciona (smooth scroll)
- [ ] Modales se abren y cierran correctamente
- [ ] Formularios validan datos (email, password, etc.)
- [ ] Notificaciones toast aparecen
- [ ] Scroll detection en header funciona
- [ ] Menu mobile responsive se despliega
- [ ] Botones CTAs emiten eventos correctamente
- [ ] Suscripciones RxJS se desuscriben en ngOnDestroy

#### Visual (Modo Claro)
- [ ] Fondos son blancos/claros (#FFFFFF, #F9FAFB)
- [ ] Textos son oscuros y legibles (#1E1E1E, #6B7280)
- [ ] Botones usan paleta melocotón (#FFD8A9, #EBA94E)
- [ ] Tarjetas tienen bordes claros y sombras apropiadas
- [ ] Contraste cumple WCAG AA (mínimo 4.5:1)
- [ ] No hay referencias a modo oscuro en código
- [ ] Colores de marca se mantienen (#F6C667, #FFD8A9, etc.)
- [ ] Hover states visibles en modo claro

#### Responsive
- [ ] Desktop (1920px+) se ve correctamente
- [ ] Laptop (1440px) se ve correctamente
- [ ] Tablet (768px) se ve correctamente
- [ ] Mobile (375px) se ve correctamente
- [ ] Menu mobile funciona en pantallas pequeñas
- [ ] Grid layouts se adaptan correctamente
- [ ] Imágenes son responsive

#### Accesibilidad
- [ ] Etiquetas semánticas HTML (<header>, <main>, <footer>, <section>)
- [ ] Atributos ARIA donde sea necesario
- [ ] Navegación por teclado funciona
- [ ] Focus states visibles
- [ ] Alt text en imágenes
- [ ] Labels asociados a inputs (for/id)
- [ ] Contraste de color WCAG AA

### Comandos de Testing

**Servidor de desarrollo:**
```bash
# Ejecutar servidor
ng serve

# Servidor con puerto específico
ng serve --port 4300

# Abrir automáticamente en navegador
ng serve --open

# URL: http://localhost:4200
```

**Tests unitarios:**
```bash
# Ejecutar todos los tests
ng test

# Tests con cobertura
ng test --code-coverage

# Tests en modo headless (CI/CD)
ng test --watch=false --browsers=ChromeHeadless
```

**Tests E2E (si está configurado):**
```bash
# Con Cypress (instalar primero)
npm install -D cypress
npx cypress open

# Con Protractor (deprecated)
ng e2e
```

**Build de producción:**
```bash
# Build optimizado
ng build --configuration production

# Build con análisis de bundle
ng build --configuration production --stats-json

# Output en /dist/honeybalance-angular/
```

**Analizar bundle size:**
```bash
# Generar estadísticas
ng build --stats-json

# Instalar webpack-bundle-analyzer
npm install -g webpack-bundle-analyzer

# Analizar
webpack-bundle-analyzer dist/honeybalance-angular/stats.json
```

**Linting:**
```bash
# Si tienes ESLint configurado
ng lint

# Autofix
ng lint --fix
```

### Optimización de Performance

#### Lazy Loading de Módulos

**app-routing.module.ts:**
```typescript
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/home/home.module')
      .then(m => m.HomeModule)
  },
  {
    path: 'dashboard',
    loadChildren: () => import('./features/dashboard/dashboard.module')
      .then(m => m.DashboardModule)
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
```

#### OnPush Change Detection

**Para componentes que no cambian frecuentemente:**
```typescript
import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-features',
  templateUrl: './features.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeaturesComponent {
  // ...
}
```

#### TrackBy en *ngFor

**Evitar re-renderizados innecesarios:**
```typescript
export class FeaturesComponent {
  features = [
    { id: 1, title: 'Control de ventas', icon: 'trending-up' },
    { id: 2, title: 'Registro de gastos', icon: 'receipt' },
    { id: 3, title: 'Gestión de inventario', icon: 'package' }
  ];
  
  trackByFeatureId(index: number, feature: any): number {
    return feature.id;
  }
}
```

**Template:**
```html
<div *ngFor="let feature of features; trackBy: trackByFeatureId">
  {{ feature.title }}
</div>
```

#### Eliminar Dependencias No Usadas

**Revisar package.json y remover:**
```bash
# Ver dependencias no usadas
npm install -g depcheck
depcheck

# Remover dependencia
npm uninstall nombre-paquete
```

### Accesibilidad (WCAG AA)

**Lighthouse Audit:**
```bash
# Instalar Lighthouse
npm install -g lighthouse

# Ejecutar auditoría
lighthouse http://localhost:4200 --view

# Generar reporte
lighthouse http://localhost:4200 --output html --output-path ./lighthouse-report.html
```

**Objetivos Lighthouse:**
- Performance: >90
- Accessibility: >90
- Best Practices: >90
- SEO: >90

**Herramientas adicionales:**
```bash
# axe DevTools (extensión Chrome/Firefox)
# WAVE Web Accessibility Evaluation Tool
# Contraste Checker
```

---

## 9. Diagrama Visual de Arquitectura

### Arquitectura de Módulos

```
┌─────────────────────────────────────────────────────────────┐
│                     APP MODULE                              │
│                  (Bootstrap principal)                      │
└─────────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ CORE MODULE  │  │SHARED MODULE │  │HOME MODULE   │
│ (Singleton)  │  │(Reutilizable)│  │ (Feature)    │
└──────────────┘  └──────────────┘  └──────────────┘
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Services    │  │UI Components │  │ Components   │
│              │  │              │  │              │
│• ModalService│  │• Logo        │  │• Header      │
│• ScrollSvc   │  │• Button      │  │• Hero        │
│• ToastSvc    │  │• Dialog      │  │• Features    │
│• ApiService  │  │• Input       │  │• WhyUse      │
└──────────────┘  │• Label       │  │• HowItWorks  │
                  │• Animated BG │  │• Testimonials│
                  └──────────────┘  │• CTASection  │
                                    │• Footer      │
                                    └──────────────┘
```

### Flujo de Datos (Modal Service)

```
┌─────────────────────────────────────────────────────────────┐
│                    APP COMPONENT                            │
│                   (Container principal)                     │
└─────────────────────────────────────────────────────────────┘
        │
        │ Inyecta ModalService
        │
        ▼
┌─────────────────────────────────────────────────────────────┐
│               MODAL SERVICE                                 │
│           (Estado global de modales)                        │
│                                                             │
│  ┌────────────────────────────────────────────────────┐   │
│  │  BehaviorSubject<ModalState>                       │   │
│  │  {                                                  │   │
│  │    isLoginOpen: false,                             │   │
│  │    isRegisterOpen: false,                          │   │
│  │    isContactOpen: false                            │   │
│  │  }                                                  │   │
│  └────────────────────────────────────────────────────┘   │
│                                                             │
│  Métodos:                                                  │
│  • openLogin()     • closeLogin()                          │
│  • openRegister()  • closeRegister()                       │
│  • openContact()   • closeContact()                        │
└─────────────────────────────────────────────────────────────┘
        │
        │ Observable modalState$
        │
        ▼
┌─────────────────────────────────────────────────────────────┐
│              MODAL COMPONENTS                               │
│           (Suscritos al estado)                            │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │ LoginModal   │  │RegisterModal │  │ContactModal  │    │
│  │              │  │              │  │              │    │
│  │ isOpen (sub) │  │ isOpen (sub) │  │ isOpen (sub) │    │
│  │ close()      │  │ close()      │  │ close()      │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
└─────────────────────────────────────────────────────────────┘
        │
        │ ngOnDestroy()
        │
        ▼
   Unsubscribe
```

### Mapa de Componentes React → Angular

```
REACT COMPONENT              ANGULAR COMPONENT
══════════════════════════════════════════════════════════

App.tsx                  →   app.component.ts
  │                            │
  ├─ Header.tsx          →   ├─ header.component.ts
  │   └─ Logo.tsx        →   │   └─ logo.component.ts
  │                            │
  ├─ Hero.tsx            →   ├─ hero.component.ts
  │                            │
  ├─ Features.tsx        →   ├─ features.component.ts
  │   └─ OptimizedBG     →   │   └─ optimized-background
  │                            │
  ├─ WhyUse.tsx          →   ├─ why-use.component.ts
  │                            │
  ├─ HowItWorks.tsx      →   ├─ how-it-works.component.ts
  │                            │
  ├─ Testimonials.tsx    →   ├─ testimonials.component.ts
  │                            │
  ├─ CTASection.tsx      →   ├─ cta-section.component.ts
  │                            │
  ├─ Footer.tsx          →   ├─ footer.component.ts
  │                            │
  ├─ LoginModal.tsx      →   ├─ login-modal.component.ts
  │   └─ Dialog          →   │   └─ (dialog propio o Material)
  │                            │
  ├─ RegisterModal.tsx   →   ├─ register-modal.component.ts
  │                            │
  └─ ContactModal.tsx    →   └─ contact-modal.component.ts
```

### Flujo de Comunicación Padre-Hijo

```
┌─────────────────────────────────────────────────────────────┐
│                   PARENT COMPONENT                          │
│               (app.component.ts)                            │
└─────────────────────────────────────────────────────────────┘
        │
        │ @Output() Events
        │
        ▼
┌─────────────────────────────────────────────────────────────┐
│                  CHILD COMPONENT                            │
│               (header.component.ts)                         │
│                                                             │
│  Template:                                                  │
│  <button (click)="loginClick.emit()">Login</button>        │
│                                                             │
│  TypeScript:                                                │
│  @Output() loginClick = new EventEmitter<void>();          │
└─────────────────────────────────────────────────────────────┘
        │
        │ EventEmitter
        │
        ▼
┌─────────────────────────────────────────────────────────────┐
│              PARENT COMPONENT (Listener)                    │
│                                                             │
│  Template:                                                  │
│  <app-header (loginClick)="openLogin()"></app-header>      │
│                                                             │
│  TypeScript:                                                │
│  openLogin() {                                              │
│    this.modalService.openLogin();                          │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 10. Timeline y Notas Finales

### Timeline Sugerido (4 Semanas)

#### Semana 1: Configuración y Setup

**Día 1-2:**
- [ ] Instalar Angular CLI
- [ ] Crear proyecto con routing y SCSS
- [ ] Configurar Tailwind CSS
- [ ] Instalar dependencias (lucide-angular, ngx-toastr, etc.)
- [ ] Configurar variables CSS modo claro

**Día 3-4:**
- [ ] Crear estructura de módulos (core, shared, features)
- [ ] Crear servicios principales (ModalService, ScrollService)
- [ ] Configurar routing básico

**Día 5:**
- [ ] Configurar estilos globales modo claro
- [ ] Crear utilities SCSS
- [ ] Testing de configuración

#### Semana 2: Componentes Core

**Día 1:**
- [ ] Migrar Logo component
- [ ] Migrar AnimatedBackground
- [ ] Migrar OptimizedBackground
- [ ] Crear componentes UI base (Button, Input, Label)

**Día 2:**
- [ ] Migrar Header component
- [ ] Implementar scroll detection con RxJS
- [ ] Implementar mobile menu

**Día 3:**
- [ ] Migrar Hero component
- [ ] Implementar CTAs
- [ ] Agregar imágenes y gradientes modo claro

**Día 4:**
- [ ] Migrar Footer component
- [ ] Implementar enlaces y redes sociales

**Día 5:**
- [ ] Testing de componentes core
- [ ] Verificar responsive
- [ ] Ajustes visuales modo claro

#### Semana 3: Componentes de Contenido

**Día 1:**
- [ ] Migrar Features component
- [ ] Crear feature cards con iconos lucide-angular

**Día 2:**
- [ ] Migrar WhyUse component
- [ ] Implementar reason cards

**Día 3:**
- [ ] Migrar HowItWorks component
- [ ] Crear step cards con conectores

**Día 4:**
- [ ] Migrar Testimonials component
- [ ] Implementar testimonial cards

**Día 5:**
- [ ] Migrar CTASection component
- [ ] Testing de todas las secciones
- [ ] Verificar scroll suave entre secciones

#### Semana 4: Modales y Finalización

**Día 1:**
- [ ] Migrar LoginModal
- [ ] Implementar Reactive Forms
- [ ] Validación de formularios
- [ ] Integrar con ModalService

**Día 2:**
- [ ] Migrar RegisterModal
- [ ] Implementar validaciones
- [ ] Agregar toast notifications

**Día 3:**
- [ ] Migrar ContactModal
- [ ] Testing de todos los modales
- [ ] Verificar apertura/cierre

**Día 4:**
- [ ] Optimización: OnPush, lazy loading, trackBy
- [ ] Analizar bundle size
- [ ] Lighthouse audit
- [ ] Accesibilidad WCAG AA

**Día 5:**
- [ ] Build de producción
- [ ] Testing final en múltiples dispositivos
- [ ] Documentación
- [ ] Deploy

### Notas Finales

#### Ventajas de Angular

**✅ Pros:**
- **TypeScript Nativo**: Todo el ecosistema está diseñado para TypeScript
- **Dependency Injection**: Sistema robusto de inyección de dependencias
- **RxJS Integrado**: Programación reactiva de primera clase
- **CLI Poderoso**: Generación automática de código con `ng generate`
- **Estructura Opinionada**: Menos decisiones de arquitectura, más productividad
- **Formularios Reactivos**: Sistema de validación robusto built-in
- **Herramientas de Testing**: Jasmine y Karma incluidos
- **Angular Material**: Biblioteca UI completa y probada
- **Long-term Support**: Versiones LTS con soporte extendido

#### Consideraciones

**⚠️ Contras:**
- **Curva de Aprendizaje**: Más complejo que React, especialmente RxJS
- **Boilerplate**: Más código inicial necesario (decorators, modules, etc.)
- **Bundle Size**: Angular es más pesado que React (aunque con Ivy mejoró)
- **Ecosistema de Librerías**: Menor que React/npm
- **Flexibilidad**: Más opinionado, menos libertad arquitectónica

#### Riesgos y Mitigaciones

**Riesgo: Tiempo de Migración**
- Mitigación: Seguir el timeline propuesto, asignar recursos dedicados

**Riesgo: Pérdida de Funcionalidad**
- Mitigación: Checklist exhaustivo de features, testing continuo

**Riesgo: Performance Degradation**
- Mitigación: OnPush change detection, lazy loading, análisis de bundle

**Riesgo: Breaking Changes en Futuras Versiones**
- Mitigación: Usar versiones LTS, mantener dependencias actualizadas

#### Recomendaciones

1. **Empezar con un Módulo Pequeño**: Migrar primero una feature completa antes de migrar todo
2. **Invertir en Aprendizaje de RxJS**: Es fundamental para Angular
3. **Usar Angular DevTools**: Extensión de Chrome para debugging
4. **Configurar Pre-commit Hooks**: Linting y testing automático
5. **Documentar Decisiones de Arquitectura**: Mantener ADRs (Architecture Decision Records)
6. **Code Reviews Rigurosos**: Especialmente en las primeras semanas
7. **Testing desde el Inicio**: No dejar testing para el final
8. **Monitorear Bundle Size**: Usar webpack-bundle-analyzer regularmente

#### Recursos Oficiales

**Documentación:**
- Angular: https://angular.io/docs
- RxJS: https://rxjs.dev/
- Tailwind CSS: https://tailwindcss.com/
- Lucide Angular: https://lucide.dev/guide/packages/lucide-angular
- ngx-toastr: https://www.npmjs.com/package/ngx-toastr

**Tutoriales:**
- Angular University: https://angular-university.io/
- RxJS Marbles: https://rxmarbles.com/
- Deborah Kurata (Pluralsight): Angular courses

**Herramientas:**
- StackBlitz: https://stackblitz.com/ (IDE online)
- CodeSandbox: https://codesandbox.io/
- Compodoc: https://compodoc.app/ (documentación automática)

---

**Última actualización:** 31 de octubre de 2025  
**Versión:** 1.0.0  
**Proyecto:** HoneyBalance - Migración React → Angular (Modo Claro)

---

**¡Migración exitosa!** 🚀

Esta guía proporciona todos los pasos necesarios para migrar HoneyBalance de React a Angular manteniendo la funcionalidad completa y aplicando el modo claro en todos los componentes.
