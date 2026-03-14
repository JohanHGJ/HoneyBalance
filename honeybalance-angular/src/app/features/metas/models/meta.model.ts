import { MetaAhorroResponseDto } from '../../../core/models/api-models';

/**
 * Modelo de datos para las metas de ahorro (uso interno del frontend)
 * Compatible con el modelo del backend (MetaAhorroResponseDto)
 */
export interface Meta {
  // Identificadores
  id: string; // ID local (string) - para compatibilidad
  metaId?: number; // ID del backend (number)
  usuarioId?: number; // FK al usuario

  // Datos principales
  nombre: string;
  descripcion?: string; // Nuevo campo del backend
  categoria: MetaCategoria; // Campo solo del frontend (derivado del icono/color)
  montoObjetivo: number;
  montoActual: number;

  // Fechas
  fechaCreacion: string; // ISO date string (fechaInicio en backend)
  fechaObjetivo?: string; // ISO date string
  fechaCompletada?: string; // ISO DateTime (cuando se completó)

  // Apariencia
  color: string;
  icono: string;

  // Estado
  prioridad?: number; // 0-10
  activa?: boolean; // default true
  completada?: boolean; // default false
  porcentajeAvance?: number; // Calculado

  // Control de sincronización
  sincronizadoConBackend?: boolean;
  pendienteEliminar?: boolean; // Marcado para eliminar cuando haya conexión
}

export type MetaCategoria =
  | 'alimentacion'
  | 'transporte'
  | 'casa_renta'
  | 'entretenimiento'
  | 'salud'
  | 'ropa'
  | 'educacion'
  | 'suscripciones'
  | 'ahorro'
  | 'deudas'
  | 'freelance'
  | 'nomina'
  // Legacy (backward compatibility)
  | 'vivienda'
  | 'vacaciones'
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
  { id: 'alimentacion', nombre: 'Alimentación', icono: 'utensils', color: '#F59E0B' },
  { id: 'transporte', nombre: 'Transporte', icono: 'car', color: '#3B82F6' },
  { id: 'casa_renta', nombre: 'Casa / Renta', icono: 'home', color: '#8B5CF6' },
  { id: 'entretenimiento', nombre: 'Entretenimiento', icono: 'gamepad', color: '#EC4899' },
  { id: 'salud', nombre: 'Salud', icono: 'heart', color: '#EF4444' },
  { id: 'ropa', nombre: 'Ropa', icono: 'shirt', color: '#A855F7' },
  { id: 'educacion', nombre: 'Educación', icono: 'graduation-cap', color: '#14B8A6' },
  { id: 'suscripciones', nombre: 'Suscripciones', icono: 'refresh', color: '#6366F1' },
  { id: 'ahorro', nombre: 'Ahorro', icono: 'piggy-bank', color: '#4ADE80' },
  { id: 'deudas', nombre: 'Deudas', icono: 'credit-card', color: '#F43F5E' },
  { id: 'freelance', nombre: 'Freelance', icono: 'briefcase', color: '#22D3EE' },
  { id: 'nomina', nombre: 'Nómina', icono: 'wallet', color: '#10B981' },
  // Legacy
  { id: 'vivienda', nombre: 'Vivienda', icono: 'home', color: '#8B5CF6' },
  { id: 'vacaciones', nombre: 'Vacaciones', icono: 'plane', color: '#3B82F6' },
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

/**
 * Infiere la categoría basándose en el icono o color
 */
export function inferirCategoria(icono?: string, color?: string): MetaCategoria {
  if (icono) {
    const porIcono = CATEGORIAS_META.find((c) => c.icono === icono);
    if (porIcono) return porIcono.id;
  }
  if (color) {
    const porColor = CATEGORIAS_META.find((c) => c.color.toLowerCase() === color.toLowerCase());
    if (porColor) return porColor.id;
  }
  return 'otro';
}

/**
 * Convierte una respuesta del backend a Meta local
 */
export function fromBackendResponse(dto: MetaAhorroResponseDto): Meta {
  const categoria = inferirCategoria(dto.icono ?? undefined, dto.color ?? undefined);
  const categoriaInfo = getCategoriaInfo(categoria);

  return {
    id: `meta_${dto.metaId}`,
    metaId: dto.metaId,
    usuarioId: dto.usuarioId,
    nombre: dto.nombre,
    descripcion: dto.descripcion ?? undefined,
    categoria,
    montoObjetivo: dto.montoObjetivo,
    montoActual: dto.montoActual,
    fechaCreacion: dto.fechaInicio,
    fechaObjetivo: dto.fechaObjetivo ?? undefined,
    fechaCompletada: dto.fechaCompletada ?? undefined,
    color: dto.color || categoriaInfo.color,
    icono: dto.icono || categoriaInfo.icono,
    prioridad: dto.prioridad ?? undefined,
    activa: dto.activa ?? true,
    completada: dto.completada ?? false,
    porcentajeAvance: dto.porcentajeAvance,
    sincronizadoConBackend: true,
  };
}
