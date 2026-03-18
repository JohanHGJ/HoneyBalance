import { ModuloClave, ModuloDef } from '../models/modulo-def.model';

export const MODULOS: ModuloDef[] = [
  {
    clave: 'presupuesto',
    nombre: 'Presupuesto 50/30/20',
    descripcion: 'Distribuye tus ingresos entre necesidades, deseos y ahorro con la regla de oro.',
    icono: 'presupuesto',
    color: '#FFD8A9',
    activo: true,
    orden: 1,
  },
  {
    clave: 'ahorro-meta',
    nombre: 'Calculadora de Ahorro',
    descripcion: 'Plan de ahorro con interés compuesto para alcanzar tu meta en el tiempo deseado.',
    icono: 'ahorro-meta',
    color: '#10B981',
    activo: true,
    orden: 2,
  },
  {
    clave: 'deudas',
    nombre: 'Eliminador de Deudas',
    descripcion: 'Compara las estrategias Avalancha y Bola de Nieve para quedar libre de deudas.',
    icono: 'deudas',
    color: '#F43F5E',
    activo: true,
    orden: 3,
  },
  {
    clave: 'gastos-hormiga',
    nombre: 'Gastos Hormiga',
    descripcion: 'Descubre el impacto real de los pequeños gastos y su costo de oportunidad.',
    icono: 'gastos-hormiga',
    color: '#F59E0B',
    activo: true,
    orden: 4,
  },
  {
    clave: 'fondo-emergencia',
    nombre: 'Fondo de Emergencia',
    descripcion: 'Calcula tu colchón ideal según tu perfil laboral y gastos esenciales.',
    icono: 'fondo-emergencia',
    color: '#3B82F6',
    activo: true,
    orden: 5,
  },
  {
    clave: 'suscripciones',
    nombre: 'Control de Suscripciones',
    descripcion: 'Audita todas tus suscripciones, detecta duplicados y optimiza tu gasto.',
    icono: 'suscripciones',
    color: '#8B5CF6',
    activo: true,
    orden: 6,
  },
  {
    clave: 'hipotecaria',
    nombre: 'Calculadora Hipotecaria',
    descripcion: 'Simula el costo real de una vivienda: cuota, seguros, impuestos y más.',
    icono: 'hipotecaria',
    color: '#06B6D4',
    activo: false,
    orden: 7,
  },
  {
    clave: 'pension',
    nombre: 'Pensión y Jubilación',
    descripcion: 'Proyecta tu pensión y calcula cuánto ahorrar para retirarte a tiempo.',
    icono: 'pension',
    color: '#A78BFA',
    activo: false,
    orden: 8,
  },
];

/** All active module keys — single source of truth for iteration */
export const ACTIVE_MODULO_CLAVES: ModuloClave[] = MODULOS.filter((m) => m.activo).map(
  (m) => m.clave,
);
