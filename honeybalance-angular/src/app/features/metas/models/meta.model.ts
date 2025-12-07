/**
 * Modelo de datos para las metas de ahorro
 */
export interface Meta {
  id: string;
  nombre: string;
  categoria: MetaCategoria;
  montoObjetivo: number;
  montoActual: number;
  fechaObjetivo?: string; // ISO date string
  fechaCreacion: string;
  color: string;
  icono: string;
}

export type MetaCategoria =
  | 'ahorro'
  | 'vivienda'
  | 'vacaciones'
  | 'educacion'
  | 'vehiculo'
  | 'emergencia'
  | 'tecnologia'
  | 'otro';

export interface MetaCategoriaInfo {
  id: MetaCategoria;
  nombre: string;
  icono: string;
  color: string;
}

export const CATEGORIAS_META: MetaCategoriaInfo[] = [
  { id: 'ahorro', nombre: 'Ahorro General', icono: 'piggy-bank', color: '#4ADE80' },
  { id: 'vivienda', nombre: 'Vivienda', icono: 'home', color: '#8B5CF6' },
  { id: 'vacaciones', nombre: 'Vacaciones', icono: 'plane', color: '#3B82F6' },
  { id: 'educacion', nombre: 'Educación', icono: 'graduation-cap', color: '#14B8A6' },
  { id: 'vehiculo', nombre: 'Vehículo', icono: 'car', color: '#F97316' },
  { id: 'emergencia', nombre: 'Fondo de Emergencia', icono: 'shield', color: '#EF4444' },
  { id: 'tecnologia', nombre: 'Tecnología', icono: 'laptop', color: '#EC4899' },
  { id: 'otro', nombre: 'Otro', icono: 'target', color: '#FFD8A9' },
];

export function getCategoriaInfo(categoria: MetaCategoria): MetaCategoriaInfo {
  return (
    CATEGORIAS_META.find((c) => c.id === categoria) || CATEGORIAS_META[CATEGORIAS_META.length - 1]
  );
}
