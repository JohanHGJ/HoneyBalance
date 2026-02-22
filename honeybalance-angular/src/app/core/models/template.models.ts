export interface CustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'category' | 'options';
  required: boolean;
  defaultValue?: any;
}

export interface CustomTemplateUse {
  id: number;
  data: Record<string, any>;
  fields?: CustomField[]; // Campos en el momento de crear el uso
  createdAt: string;
}

export interface CustomTemplate {
  id: number;
  name: string;
  description?: string;
  category?: string;
  icon?: string;
  fields: CustomField[];
  color: string;
  uses: CustomTemplateUse[];
  createdAt: string;
  isFavorite?: boolean;
  usageCount?: number;
}

export const TEMPLATE_CATEGORIES: string[] = [
  'Finanzas',
  'Salud',
  'Entretenimiento',
  'Educación',
  'Hogar',
  'Transporte',
  'Trabajo',
  'Negocios',
  'Otro',
];

export interface Template {
  id: number;
  title: string;
  category: string;
  amount: number;
  icon: string;
  description?: string;
  fields?: CustomField[];
}

export const DEFAULT_FIELDS: CustomField[] = [
  { id: 'default-name', name: 'Nombre', type: 'text', required: true },
  { id: 'default-category', name: 'Categoría', type: 'category', required: true },
];/* Modelos para Plantillas eliminados */
