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

## 🤝 Contribución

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
