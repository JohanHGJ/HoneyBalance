import { Injectable, signal } from '@angular/core';
import { CustomTemplate, Template, CustomTemplateUse, DEFAULT_FIELDS, CustomField } from '../models/template.models';

@Injectable({ providedIn: 'root' })
export class TemplatesStoreService {
  customTemplates = signal<CustomTemplate[]>([]);
  initialTemplates = signal<Template[]>([]);

  private STORAGE_KEY = 'hb_templates_custom';

  constructor() {
    this.loadFromStorage();
  }

  initInitial(templates: Template[]): void {
    this.initialTemplates.set(templates);
  }

  createCustomTemplate(template: Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'>): number {
    const current = this.customTemplates();
    const nextId = Math.max(0, ...current.map(t => t.id)) + 1;
    const newT: CustomTemplate = { 
      ...template, 
      id: nextId, 
      uses: [],
      createdAt: new Date().toISOString()
    };
    this.customTemplates.set([newT, ...current]);
    this.saveToStorage();
    return nextId;
  }

  updateCustomTemplate(id: number, updated: Partial<Omit<CustomTemplate, 'id' | 'uses'>>): void {
    this.customTemplates.set(
      this.customTemplates().map(t => (
        t.id === id ? { ...t, ...updated, id, uses: t.uses, fields: updated.fields ?? t.fields } : t
      ))
    );
    this.saveToStorage();
  }

  deleteCustomTemplate(id: number): void {
    this.customTemplates.set(this.customTemplates().filter(t => t.id !== id));
    this.saveToStorage();
  }

  addUse(templateId: number, data: Record<string, any>): void {
    const list = this.customTemplates();
    const idx = list.findIndex(t => t.id === templateId);
    if (idx < 0) return;
    const t = list[idx];
    const nextUseId = Math.max(0, ...t.uses.map(u => u.id), 0) + 1;
    const use: CustomTemplateUse = { id: nextUseId, data, createdAt: new Date().toISOString() };
    const updated = { ...t, uses: [...t.uses, use] };
    const next = [...list];
    next[idx] = updated;
    this.customTemplates.set(next);
    this.saveToStorage();
  }

  editUse(templateId: number, useId: number, data: Record<string, any>): void {
    this.customTemplates.set(
      this.customTemplates().map(t =>
        t.id === templateId ? { 
          ...t, 
          uses: t.uses.map(u => (
            u.id === useId 
              ? { ...u, data, createdAt: new Date().toISOString() } // Actualizar fecha al editar
              : u
          ))
        } : t
      )
    );
    this.saveToStorage();
  }

  deleteUse(templateId: number, useId: number): void {
    this.customTemplates.set(
      this.customTemplates().map(t =>
        t.id === templateId ? { ...t, uses: t.uses.filter(u => u.id !== useId) } : t
      )
    );
    this.saveToStorage();
  }

  useInitialTemplate(template: Template): number {
    // Siempre usar los campos predeterminados con IDs especiales para protegerlos
    let fields: CustomField[] = [
      { id: 'default-name', name: 'Nombre', type: 'text', required: true },
      { id: 'default-category', name: 'Categoría', type: 'category', required: true },
      { id: 'default-type', name: 'Tipo', type: 'options', required: true, defaultValue: ['Ingreso', 'Gasto'] },
    ];
    
    // Si el template tiene campos adicionales, agregarlos
    if (template.fields && template.fields.length > 0) {
      const additionalFields = template.fields.filter(f => 
        !['Nombre', 'Categoría', 'Tipo'].includes(f.name)
      );
      fields = [...fields, ...additionalFields];
    }
    
    return this.createCustomTemplate({ 
      name: template.title, 
      description: template.description, 
      color: '#FFD8A9', 
      fields 
    });
  }

  applyFieldChangesToUses(templateId: number, useIds: number[], newFields: CustomField[]): void {
    // Validación de parámetros
    if (!newFields || !Array.isArray(newFields)) {
      console.error('newFields is undefined or not an array:', newFields);
      return;
    }

    // Si no hay usos seleccionados, no hacer nada
    if (!useIds || useIds.length === 0) {
      console.log('No use IDs provided - skipping field changes');
      return;
    }

    console.log('Applying field changes to', useIds.length, 'selected uses');

    // Obtener la lista actualizada de templates
    const list = this.customTemplates();
    const templateIndex = list.findIndex(t => t.id === templateId);
    if (templateIndex < 0) return;

    const template = list[templateIndex];
    
    // Crear nueva lista de usos actualizados
    const updatedUses = template.uses.map(use => {
      // Solo actualizar los usos seleccionados
      if (!useIds.includes(use.id)) {
        return use; // Retornar el uso sin cambios
      }

      console.log(`Updating use ${use.id} with new fields`);

      // Empezar con todos los datos existentes del uso
      const updatedData: Record<string, any> = { ...use.data };
      
      // Agregar solo los campos NUEVOS que no existían antes
      newFields.forEach(field => {
        // Si el campo NO existía en el uso, agregarlo con valor inicial
        if (!use.data.hasOwnProperty(field.name)) {
          console.log(`Adding new field "${field.name}" to use ${use.id}`);
          switch (field.type) {
            case 'boolean':
              updatedData[field.name] = false;
              break;
            case 'number':
              updatedData[field.name] = 0;
              break;
            default:
              updatedData[field.name] = '';
          }
        }
        // Si el campo ya existía, mantener su valor (no hacer nada)
      });

      return { ...use, data: updatedData };
    });

    console.log('Updated uses count:', updatedUses.filter((use, idx) => useIds.includes(template.uses[idx].id)).length);

    // Actualizar el template con los usos modificados
    const updatedTemplate = { ...template, uses: updatedUses };
    const updatedList = [...list];
    updatedList[templateIndex] = updatedTemplate;
    
    this.customTemplates.set(updatedList);
    this.saveToStorage();
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CustomTemplate[];
        // Migración: agregar createdAt a plantillas existentes que no lo tengan
        const migrated = parsed.map(t => ({
          ...t,
          createdAt: t.createdAt || new Date().toISOString()
        }));
        this.customTemplates.set(migrated);
        // Guardar la migración
        if (parsed.some(t => !t.createdAt)) {
          this.saveToStorage();
        }
      }
    } catch {}
  }

  private saveToStorage(): void {
    try {
      const data = JSON.stringify(this.customTemplates());
      localStorage.setItem(this.STORAGE_KEY, data);
    } catch {}
  }
}