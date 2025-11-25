// Modelos para el sistema de Plantillas de HoneyBalance

export interface Template {
  templateId: number;
  usuarioId: number;
  nombre: string;
  categoria: TemplateCategory;
  monto: number;
  descripcion?: string;
  fechaCreacion: string;
  activo: boolean;
}

export interface CreateTemplateRequest {
  nombre: string;
  categoria: TemplateCategory;
  monto: number;
  descripcion?: string;
}

export interface UpdateTemplateRequest {
  nombre?: string;
  categoria?: TemplateCategory;
  monto?: number;
  descripcion?: string;
  activo?: boolean;
}

export enum TemplateCategory {
  INGRESO = 'Ingreso',
  GASTO_ALIMENTACION = 'Alimentación',
  GASTO_TRANSPORTE = 'Transporte',
  GASTO_VIVIENDA = 'Vivienda',
  GASTO_SALUD = 'Salud',
  GASTO_EDUCACION = 'Educación',
  GASTO_ENTRETENIMIENTO = 'Entretenimiento',
  GASTO_OTROS = 'Otros',
}

export const TEMPLATE_CATEGORIES = [
  { value: TemplateCategory.INGRESO, label: 'Ingreso', icon: 'trending-up', color: '#4ADE80' },
  { value: TemplateCategory.GASTO_ALIMENTACION, label: 'Alimentación', icon: 'utensils', color: '#F97316' },
  { value: TemplateCategory.GASTO_TRANSPORTE, label: 'Transporte', icon: 'car', color: '#3B82F6' },
  { value: TemplateCategory.GASTO_VIVIENDA, label: 'Vivienda', icon: 'home', color: '#8B5CF6' },
  { value: TemplateCategory.GASTO_SALUD, label: 'Salud', icon: 'heart-pulse', color: '#EF4444' },
  { value: TemplateCategory.GASTO_EDUCACION, label: 'Educación', icon: 'graduation-cap', color: '#14B8A6' },
  { value: TemplateCategory.GASTO_ENTRETENIMIENTO, label: 'Entretenimiento', icon: 'sparkles', color: '#EC4899' },
  { value: TemplateCategory.GASTO_OTROS, label: 'Otros', icon: 'more-horizontal', color: '#6B7280' },
];
