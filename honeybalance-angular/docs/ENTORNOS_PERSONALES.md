# Entornos Personales — HoneyBalance

Los **Entornos Personales** son módulos financieros interactivos accesibles desde `/dashboard/entornos`. Cada entorno es una herramienta de planificación independiente con su propio modelo de datos, servicio de persistencia y componentes.

---

## 1. Presupuesto 50/30/20

| Campo | Valor |
|-------|-------|
| Clave | `presupuesto` |
| Color | `#FFD8A9` |
| Ruta del componente | `entornos/presupuesto-personal/` |

**Descripción:** Distribuye los ingresos mensuales en tres categorías según la regla 50/30/20: 50% para necesidades esenciales (vivienda, alimentación, transporte), 30% para deseos y ocio, y 20% para ahorro e inversión.

**Modelo de datos principal:**
```typescript
// models/presupuesto.model.ts
interface DatosPresupuesto {
  ingresoMensual: number;
  secciones: SeccionPresupuesto[];
}

interface SeccionPresupuesto {
  nombre: string;
  porcentaje: number;      // 50 | 30 | 20
  montoAsignado: number;
  montoGastado: number;
}
```

---

## 2. Calculadora de Ahorro

| Campo | Valor |
|-------|-------|
| Clave | `ahorro-meta` |
| Color | `#10B981` |
| Ruta del componente | `entornos/ahorro-meta/` |

**Descripción:** Calcula el plan de ahorro con interés compuesto necesario para alcanzar una meta monetaria en un plazo definido. Proyecta el crecimiento del capital mes a mes y permite ajustar la tasa de interés y el aporte periódico.

**Modelo de datos principal:**
```typescript
// models/ahorro-meta.model.ts
interface DatosAhorroMeta {
  metaTotal: number;
  ahorroActual: number;
  aporteMensual: number;
  tasaAnual: number;           // porcentaje
  proyeccion: PuntoProyeccion[];
}

interface PuntoProyeccion {
  mes: number;
  saldo: number;
  interesesAcumulados: number;
}
```

---

## 3. Eliminador de Deudas

| Campo | Valor |
|-------|-------|
| Clave | `deudas` |
| Color | `#F43F5E` |
| Ruta del componente | `entornos/deudas-personales/` |

**Descripción:** Compara las dos estrategias más efectivas para salir de deudas: **Avalancha** (pagar primero la deuda con mayor tasa de interés, minimiza el costo total) y **Bola de Nieve** (pagar primero la deuda más pequeña, maximiza la motivación). Muestra la diferencia en tiempo e intereses entre ambas.

**Modelo de datos principal:**
```typescript
// models/deuda.model.ts
interface DatosDeudas {
  deudas: Deuda[];
  estrategia: EstrategiaDeuda;
  pagoCuotaExtra: number;
}

interface Deuda {
  id: number;
  nombre: string;
  saldo: number;
  tasaInteresMensual: number;
  cuotaMinima: number;
}

type EstrategiaDeuda = 'avalancha' | 'bola-de-nieve';
```

---

## 4. Gastos Hormiga

| Campo | Valor |
|-------|-------|
| Clave | `gastos-hormiga` |
| Color | `#F59E0B` |
| Ruta del componente | `entornos/gastos-hormiga/` |

**Descripción:** Visualiza el impacto real de los pequeños gastos recurrentes ("gastos hormiga") sobre el presupuesto mensual y anual, y calcula su costo de oportunidad si ese dinero se invirtiera en su lugar. Incluye 12 presets de gastos comunes en Colombia (COP).

**Presets incluidos:** Café fuera de casa · Almuerzo fuera · Domicilios/delivery · Snacks y dulces · Transporte por app · Cigarrillos · y 6 más.

**Modelo de datos principal:**
```typescript
// models/gasto-hormiga.model.ts
interface DatosGastosHormiga {
  gastos: GastoHormiga[];
  tasaInversionAnual: number;
  proyeccionAnios: number;
}

interface GastoHormiga {
  id: number;
  nombre: string;
  monto: number;
  frecuencia: 'diario' | 'semanal' | 'mensual';
  vecesEnPeriodo: number;
}
```

---

## 5. Fondo de Emergencia

| Campo | Valor |
|-------|-------|
| Clave | `fondo-emergencia` |
| Color | `#3B82F6` |
| Ruta del componente | `entornos/fondo-emergencia/` |

**Descripción:** Calcula el colchón financiero ideal según el perfil laboral del usuario (empleado formal, independiente, empresario) y sus gastos esenciales mensuales. El monto objetivo varía de 3 a 9 meses de gastos según el nivel de riesgo del perfil.

**Modelo de datos principal:**
```typescript
// models/fondo-emergencia.model.ts
interface DatosFondoEmergencia {
  gastosMensualesEsenciales: number;
  perfilLaboral: PerfilEmergencia;
  ahorroActual: number;
  aporteMensual: number;
}

type PerfilEmergencia =
  | 'empleado-estable'     // 3 meses
  | 'empleado-variable'    // 4-5 meses
  | 'independiente'        // 6 meses
  | 'empresario';          // 9 meses
```

---

## 6. Control de Suscripciones

| Campo | Valor |
|-------|-------|
| Clave | `suscripciones` |
| Color | `#8B5CF6` |
| Ruta del componente | `entornos/suscripciones/` |

**Descripción:** Centraliza y audita todas las suscripciones activas, detecta gastos duplicados o redundantes (ej. dos servicios de streaming similares) y muestra el costo mensual y anual consolidado. Incluye 18 presets de servicios populares.

**Presets incluidos:** Netflix · Disney+ · Prime Video · Max (HBO) · Spotify · Apple Music · Microsoft 365 · Adobe Creative Cloud · ChatGPT Plus · Figma · Duolingo Plus · Coursera Plus · Xbox Game Pass · PlayStation Plus · Google One · iCloud+ · Dropbox · y más.

**Modelo de datos principal:**
```typescript
// models/suscripcion.model.ts
interface DatosSuscripciones {
  suscripciones: Suscripcion[];
}

interface Suscripcion {
  id: number;
  nombre: string;
  monto: number;
  ciclo: 'mensual' | 'anual';
  categoria: string;
  activa: boolean;
}
```

---

## Arquitectura común

Todos los entornos comparten la misma estructura de capas:

```
entornos-personales/
├── constants/
│   ├── modulos.constants.ts        ← definición de los 6 entornos (nombre, color, icono, orden)
│   ├── gastos-hormiga.presets.ts
│   └── suscripciones.presets.ts
├── models/                         ← un archivo .model.ts por entorno
├── services/
│   ├── entorno-storage.service.ts  ← persistencia en localStorage por clave
│   └── entornos-api.service.ts     ← integración con backend (HoneyBack)
├── pages/
│   └── entornos-hub/               ← grid con las 6 tarjetas de acceso
└── entornos/                       ← un subdirectorio por entorno
    ├── presupuesto-personal/
    ├── ahorro-meta/
    ├── deudas-personales/
    ├── gastos-hormiga/
    ├── fondo-emergencia/
    └── suscripciones/
```

**Tipo base para la definición de módulos:**
```typescript
// models/modulo-def.model.ts
export interface ModuloDef {
  clave: ModuloClave;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
  activo: boolean;
  orden: number;
}
```

---

## Módulos inactivos / planificados

Los siguientes entornos están definidos en `ModuloClave` pero aún no están activos (`activo: false`):

| Clave | Nombre tentativo | Alcance |
|-------|-----------------|---------|
| `hipotecaria` | Calculadora Hipotecaria | Personal |
| `pension` | Pensión y Jubilación | Personal |
