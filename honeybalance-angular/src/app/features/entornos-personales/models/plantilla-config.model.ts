import { TipoVinculacionLaboral } from './presupuesto.model';
import { TipoDeuda } from './deuda.model';
import { SituacionLaboral, EstabilidadIngresos, TipoContrato } from './fondo-emergencia.model';
import { MonedaSuscripcion } from './suscripcion.model';

export interface PlantillaPersonalizada<TConfig> {
  moduloClave: string;
  creadaEn: string;
  actualizadaEn: string;
  config: TConfig;
}

// --- Presupuesto ---
export interface PlantillaConfigPresupuesto {
  perfil: 'asalariado' | 'freelancer' | 'estudiante' | 'jubilado' | 'personalizado';
  tipoVinculacionLaboral: TipoVinculacionLaboral;
  porcentajeNecesidades: number;
  porcentajeDeseos: number;
  porcentajeAhorro: number;
  fuentesIngreso: { campo: 'neto' | 'pareja' | 'otros'; etiqueta: string }[];
  subcategoriasNecesidades: { id: string; etiqueta: string; visible: boolean }[];
  subcategoriasDeseos: { id: string; etiqueta: string; visible: boolean }[];
  subcategoriasAhorro: { id: string; etiqueta: string; visible: boolean }[];
}

// --- Ahorro Meta ---
export interface PlantillaConfigAhorroMeta {
  numMetas: 1 | 2 | 3;
  tipoAhorro: 'emergencia' | 'corto-plazo' | 'largo-plazo' | 'inversion' | 'personalizado';
  tasaRendimientoDefault: number;
  frecuenciaAporte: 'mensual' | 'quincenal' | 'semanal';
  mostrarGrafico: boolean;
  mostrarHitos: boolean;
}

// --- Deudas ---
export interface PlantillaConfigDeudas {
  tiposDeuda: TipoDeuda[];
  estrategiaPreferida: 'comparar' | 'avalancha' | 'bola-de-nieve';
  pagoExtraFijo: number | null;
}

// --- Gastos Hormiga ---
export interface PlantillaConfigGastosHormiga {
  perfil: 'oficina' | 'remoto' | 'estudiante' | 'viajero' | 'personalizado';
  presetsActivos: string[];
  limiteMensual: number | null;
  tasaInversionDefault: number;
  gastosCustomFijos: { nombre: string; monto: number; frecuencia: number }[];
}

// --- Fondo de Emergencia ---
export interface PlantillaConfigFondoEmergencia {
  situacionLaboral: SituacionLaboral;
  estabilidad: EstabilidadIngresos;
  tipoContrato: TipoContrato | null;
  dependientes: 0 | 1 | 2 | 3;
  distribucion: { nombre: string; porcentaje: number; color: string }[];
  vistaInicial: 1 | 2 | 3;
}

// --- Suscripciones ---
export interface PlantillaConfigSuscripciones {
  categoriasVisibles: string[];
  umbralAlertaPorcentaje: number;
  monedaDefault: MonedaSuscripcion;
  suscripcionesFijas: {
    nombre: string;
    monto: number;
    frecuencia: 'mensual' | 'anual';
    categoria: string;
    moneda: MonedaSuscripcion;
  }[];
}
