# Plan: Sistema de Plantillas Funcionales por Entorno Personal

## Contexto

Cuando el usuario hace click en una tarjeta de entorno personal, aparece un modal con dos opciones:

1. **Plantilla predeterminada** — siempre disponible, comportamiento actual del módulo sin cambios.
2. **Plantilla personalizada** — creada una sola vez por el usuario mediante un wizard específico del módulo.

Si el usuario aún no ha creado una plantilla personalizada para ese entorno, la segunda opción muestra "Crear mi plantilla". Una vez creada, el modal muestra ambas opciones y el usuario elige con cuál entrar. La plantilla personalizada puede editarse en cualquier momento desde el modal.

---

## ¿Es viable sin afectar el backend?

Sí. Las plantillas viven en `localStorage` (lectura síncrona, cero latencia). Se sincronizan al backend en segundo plano usando el mismo patrón optimista que ya implementa `EntornoStorageService`. No se requieren endpoints nuevos ni cambios en los modelos del backend.

---

## Flujo completo

```
Click en tarjeta del módulo
          │
          ▼
  EntornoSelectorModal
          │
   ┌──────┴──────────────────────┐
   │                             │
[Sin plantilla             [Con plantilla
 personalizada]             personalizada]
   │                             │
   ├─ Predeterminada             ├─ Predeterminada
   │   └─ navegar al módulo      │   └─ navegar al módulo
   │                             │
   └─ "Crear mi plantilla"       └─ "Mi plantilla personalizada"
         │                             (+ botón editar)
         ▼                             └─ navegar al módulo
   WizardComponent
   (específico del módulo)
         │
         ▼
   PlantillaPersonalizadaService.guardar()
   → localStorage (síncrono)
   → backend async (usa EntornoStorageService)
         │
         ▼
   Navegar al módulo
         │
         ▼
   Módulo lee PlantillaPersonalizadaService.obtener(clave)
   en ngOnInit() y aplica la configuración
```

---

## Arquitectura

### Servicio: `PlantillaPersonalizadaService`

```typescript
// Clave localStorage: plantilla_{moduloClave}

interface PlantillaPersonalizada<TConfig> {
  moduloClave: string;
  creadaEn: string;
  actualizadaEn: string;
  config: TConfig;
}

class PlantillaPersonalizadaService {
  tienePersonalizada(clave: string): boolean
  obtener<T>(clave: string): PlantillaPersonalizada<T> | null
  guardar<T>(clave: string, config: T): void
  eliminar(clave: string): void
  getSeleccionActiva(): 'predeterminada' | 'personalizada'
  setSeleccionActiva(tipo: 'predeterminada' | 'personalizada'): void
}
```

### Componente: `EntornoSelectorModalComponent`

- Recibe el `ModuloDef` del módulo seleccionado como `@Input()`
- Consulta `PlantillaPersonalizadaService.tienePersonalizada(clave)` para decidir qué mostrar
- Emite `{ tipo: 'predeterminada' | 'personalizada' }` al hub
- Si el usuario elige "Crear mi plantilla" → renderiza el wizard correspondiente dentro del modal

### Wizards por módulo (standalone, lazy-loaded)

| Componente | Módulo |
|---|---|
| `WizardPresupuestoComponent` | presupuesto |
| `WizardAhorroMetaComponent` | ahorro-meta |
| `WizardDeudasComponent` | deudas |
| `WizardGastosHormigaComponent` | gastos-hormiga |
| `WizardFondoEmergenciaComponent` | fondo-emergencia |
| `WizardSuscripcionesComponent` | suscripciones |

Cada wizard tiene su propio `PlantillaConfig*` interface. Se carga solo cuando el usuario lo solicita.

### Interfaces de configuración por módulo

```typescript
// Presupuesto
interface PlantillaConfigPresupuesto {
  perfil: 'asalariado' | 'freelancer' | 'estudiante' | 'jubilado' | 'personalizado';
  porcentajeNecesidades: number;
  porcentajeDeseos: number;
  porcentajeAhorro: number;
  fuentesIngreso: { campo: 'neto' | 'pareja' | 'otros'; etiqueta: string }[];
  subcategoriasNecesidades: { id: string; etiqueta: string; visible: boolean }[];
  subcategoriasDeseos: { id: string; etiqueta: string; visible: boolean }[];
  subcategoriasAhorro: { id: string; etiqueta: string; visible: boolean }[];
}

// Ahorro Meta
interface PlantillaConfigAhorroMeta {
  numMetas: 1 | 2 | 3;
  tipoAhorro: 'emergencia' | 'corto-plazo' | 'largo-plazo' | 'inversion' | 'personalizado';
  tasaRendimientoDefault: number;
  frecuenciaAporte: 'mensual' | 'quincenal' | 'semanal';
  mostrarGrafico: boolean;
  mostrarHitos: boolean;
}

// Deudas
interface PlantillaConfigDeudas {
  tiposDeuda: ('tarjeta' | 'personal' | 'vehiculo' | 'educacion' | 'hipoteca' | 'otro')[];
  estrategiaPreferida: 'comparar' | 'avalancha' | 'bola-de-nieve';
  pagoExtraFijo: number | null;
}

// Gastos Hormiga
interface PlantillaConfigGastosHormiga {
  perfil: 'oficina' | 'remoto' | 'estudiante' | 'viajero' | 'personalizado';
  presetsActivos: string[];
  limiteMensual: number | null;
  tasaInversionDefault: number;
  gastosCustomFijos: { nombre: string; monto: number; frecuencia: number }[];
}

// Fondo de Emergencia
interface PlantillaConfigFondoEmergencia {
  situacionLaboral: 'empleado' | 'independiente' | 'mixto';
  estabilidad: 'alta' | 'media' | 'baja';
  dependientes: 0 | 1 | 2 | 3;
  distribucion: { nombre: string; porcentaje: number; color: string }[];
  vistaInicial: 1 | 2 | 3;
}

// Suscripciones
interface PlantillaConfigSuscripciones {
  categoriasVisibles: string[];
  umbralAlertaPorcentaje: number;
  monedaSimbolo: string;
  suscripcionesFijas: { nombre: string; monto: number; frecuencia: 'mensual' | 'anual'; categoria: string }[];
}
```

### Patrón de aplicación en cada módulo

```typescript
// Patrón uniforme en los 6 módulos
ngOnInit() {
  const seleccion = this.plantillaSvc.getSeleccionActiva();
  if (seleccion === 'personalizada') {
    const plantilla = this.plantillaSvc.obtener<PlantillaConfigPresupuesto>('presupuesto');
    if (plantilla) this.aplicarConfig(plantilla.config);
  }
  // Sin config → comportamiento actual sin cambios (cero regresiones)
}

private aplicarConfig(config: PlantillaConfigPresupuesto): void {
  // Distribuye los valores del config a los signals del componente
}
```

---

## Wizards: pasos y configuraciones por módulo

### Presupuesto 50/30/20 — 4 pasos

**Paso 1: Perfil financiero**

| Opción | Distribución aplicada |
|---|---|
| Empleado / Asalariado | 50% Necesidades / 30% Deseos / 20% Ahorro |
| Freelancer / Independiente | 60% / 20% / 20% |
| Estudiante | 40% / 40% / 20% |
| Jubilado / Pensionado | 55% / 25% / 20% |
| Personalizado | Define en paso 4 |

**Paso 2: Fuentes de ingreso**
- ¿Cuántas fuentes de ingreso tienes? (1 / 2 / varias)
- Nombre personalizado para cada fuente (ej. "Salario", "Arriendo que recibo", "Freelance")
- Oculta los campos de ingreso que no aplican

**Paso 3: Subcategorías relevantes**
- Toggle en cada una de las 15 subcategorías (6 Necesidades + 5 Deseos + 4 Ahorro)
- Campo para renombrar cualquier subcategoría
- Las subcategorías desactivadas no se renderizan en el módulo

**Paso 4: Distribución personalizada** *(solo si eligió "Personalizado" en paso 1)*
- Sliders o inputs numéricos para los 3 porcentajes
- Validación: deben sumar exactamente 100%

**Impacto en el módulo:** carga con porcentajes custom, fuentes de ingreso renombradas, y solo las subcategorías relevantes visibles.

---

### Calculadora de Ahorro (Ahorro Meta) — 3 pasos

**Paso 1: ¿Cuántas metas simultáneas?**
- 1 meta principal
- 2 metas simultáneas
- 3 metas simultáneas

**Paso 2: Tipo de ahorro**

| Opción | Tasa sugerida | Plazo sugerido |
|---|---|---|
| Fondo de emergencia | 4% anual | 12 meses |
| Meta a corto plazo (< 1 año) | 4% anual | 6 meses |
| Meta a largo plazo (> 1 año) | 8% anual | 36 meses |
| Inversión / Retiro | 12% anual | 120 meses |
| Personalizado | El usuario define | El usuario define |

**Paso 3: Frecuencia y secciones**
- Frecuencia de aporte: Mensual / Quincenal / Semanal (ajusta la fórmula de cálculo)
- ¿Mostrar gráfico de proyección? Sí / No
- ¿Mostrar hitos del ahorro? Sí / No

**Impacto en el módulo:** habilita 1–3 formularios de metas en paralelo, pre-llena la tasa y el plazo, calcula con la frecuencia correcta.

---

### Eliminador de Deudas — 3 pasos

**Paso 1: ¿Qué tipos de deuda tienes?** *(multi-select)*
- Tarjeta de crédito
- Préstamo personal
- Vehículo
- Educación
- Hipoteca
- Otro

Crea los slots de deuda pre-tipados con nombre sugerido (ej. "Tarjeta de crédito 1").

**Paso 2: Estrategia de eliminación**
- Ver ambas y comparar (modo por defecto actual)
- Solo Avalancha — pago de mayor interés primero
- Solo Bola de Nieve — pago de menor saldo primero

**Paso 3: ¿Tienes un pago extra fijo mensual?**
- Sí → input para el monto (pre-llena el campo `pagoExtra`)
- No / Varía → deja el campo en cero

**Impacto en el módulo:** slots pre-nombrados según tipos elegidos, estrategia destacada o única, pago extra pre-cargado.

---

### Gastos Hormiga — 3 pasos

**Paso 1: Perfil de consumo**

| Perfil | Presets que activa |
|---|---|
| Trabajo en oficina | Café, Restaurante, Transporte, Eventos |
| Trabajo remoto | Delivery, Suscripciones, Snacks, Café |
| Estudiante | Café, Transporte, Snacks, Entretenimiento |
| Viajero frecuente | Restaurante, Eventos, Parqueo, Transporte |
| Personalizado | El usuario elige de los 12 disponibles |

**Paso 2: Presupuesto máximo**
- ¿Tienes un límite mensual para estos gastos?
  - Sí → input para el monto límite (aparece barra de progreso en el módulo)
  - No → sin seguimiento de límite

**Paso 3: Configuración de análisis**
- Tasa de rendimiento de referencia para el costo de oportunidad (pre-llena el campo)
- ¿Agregar gastos recurrentes propios? (hasta 3 gastos custom que siempre aparecen al abrir)

**Impacto en el módulo:** solo los presets relevantes activados, barra de límite visible, tasa pre-configurada, gastos custom fijos pre-cargados.

---

### Fondo de Emergencia — 2 pasos

**Paso 1: Perfil financiero completo**
- Situación laboral: Empleado / Independiente / Mixto
- Estabilidad de ingresos: Alta / Media / Baja
- Número de dependientes: 0 / 1 / 2 / 3+
- El sistema muestra en tiempo real cuántos meses recomienda con ese perfil

**Paso 2: Preferencias del fondo**
- Distribución de los recursos:
  - Estándar: 40% Liquidez / 35% CDT / 25% Conservador
  - Personalizada: sliders por porcentaje (deben sumar 100%)
- ¿En qué paso quieres iniciar cada vez?
  - Step 1 — Perfil (ver el perfil y la recomendación)
  - Step 2 — Gastos esenciales (ya sé mi recomendación)
  - Step 3 — Ahorro actual y proyección (quiero ir directo a los números)

**Impacto en el módulo:** omite el step 1 (ya está pre-llenado), salta al paso elegido, muestra la distribución personalizada.

---

### Control de Suscripciones — 3 pasos

**Paso 1: Categorías relevantes** *(multi-select)*
- Streaming, Música, Productividad, IA, Diseño, Educación, Gaming, Almacenamiento, Salud, Otro
- Filtra los presets populares para mostrar solo las categorías seleccionadas

**Paso 2: Alertas y moneda**
- % de ingreso a partir del cual las suscripciones se consideran "alto gasto"
  - Slider de 5% a 25% (default: 15%)
- Símbolo de moneda: COP / USD / EUR / Personalizado

**Paso 3: Suscripciones fijas**
- Quick-add de los presets filtrados en paso 1
- Las suscripciones seleccionadas aquí se pre-cargan automáticamente en cada análisis

**Impacto en el módulo:** presets filtrados por categoría, umbral de alerta ajustado, suscripciones fijas pre-cargadas, símbolo de moneda correcto en todos los valores.

---

## Impacto en rendimiento y backend

| Aspecto | Detalle |
|---|---|
| Endpoints nuevos | **Cero** |
| Lectura de config al abrir módulo | **Síncrona** desde localStorage — 0 ms de latencia |
| Peticiones al crear/editar plantilla | 1 PUT async en background via `EntornoStorageService` |
| Cambios en backend / modelos API | **Ninguno** — usa el campo `datosJson` existente con flag `tipo: 'plantilla-config'` |
| Carga de wizards | Lazy-loaded por módulo — se descarga solo cuando el usuario lo solicita |
| Regresiones en módulos actuales | **Ninguna** — `aplicarConfig()` solo se ejecuta si existe plantilla personalizada |

---

## Fases de implementación

### Fase 1 — Infraestructura base *(sin tocar módulos)*
- [ ] `PlantillaPersonalizadaService` con CRUD en localStorage
- [ ] Interfaces `PlantillaConfig*` para los 6 módulos
- [ ] `EntornoSelectorModalComponent` con las 2 opciones visuales
- [ ] Integración en `EntornosHubComponent`: interceptar click en tarjeta y abrir modal

### Fase 2 — Wizards por módulo *(orden sugerido: de menor a mayor complejidad)*
- [ ] `WizardFondoEmergenciaComponent` — 2 pasos, el más sencillo
- [ ] `WizardSuscripcionesComponent` — 3 pasos
- [ ] `WizardGastosHormigaComponent` — 3 pasos
- [ ] `WizardDeudasComponent` — 3 pasos
- [ ] `WizardAhorroMetaComponent` — 3 pasos
- [ ] `WizardPresupuestoComponent` — 4 pasos, el más complejo

### Fase 3 — Módulos aplican la configuración *(mismo orden)*
- [ ] `FondoEmergenciaComponent` — lee config, salta al step elegido, usa perfil pre-llenado
- [ ] `SuscripcionesComponent` — filtra presets, pre-carga suscripciones fijas
- [ ] `GastosHormigaComponent` — activa presets por perfil, muestra barra de límite
- [ ] `DeudasPersonalesComponent` — slots pre-tipados, estrategia pre-seleccionada
- [ ] `AhorroMetaComponent` — multi-meta, frecuencia ajustada, tasa pre-cargada
- [ ] `PresupuestoPersonalComponent` — porcentajes custom, subcategorías filtradas

---

## Estructura de archivos propuesta

```
src/app/features/entornos-personales/
├── services/
│   └── plantilla-personalizada.service.ts       ← nuevo
├── components/
│   └── entorno-selector-modal/                  ← nuevo
│       ├── entorno-selector-modal.component.ts
│       └── entorno-selector-modal.component.html
├── wizards/                                      ← nueva carpeta
│   ├── wizard-presupuesto/
│   │   ├── wizard-presupuesto.component.ts
│   │   └── wizard-presupuesto.component.html
│   ├── wizard-ahorro-meta/
│   ├── wizard-deudas/
│   ├── wizard-gastos-hormiga/
│   ├── wizard-fondo-emergencia/
│   └── wizard-suscripciones/
└── models/
    └── plantilla-config.model.ts                 ← nuevo (todas las interfaces)
```
