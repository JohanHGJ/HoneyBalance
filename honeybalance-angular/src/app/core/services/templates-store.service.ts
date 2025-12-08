import { Injectable, signal } from '@angular/core';
import { CustomTemplate, Template, CustomTemplateUse, DEFAULT_FIELDS } from '../models/template.models';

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

  createCustomTemplate(template: Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'>): void {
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

  useInitialTemplate(template: Template): void {
    const fields = template.fields && template.fields.length > 0 ? template.fields : DEFAULT_FIELDS;
    this.createCustomTemplate({ name: template.title, description: template.description, color: '#FFD8A9', fields });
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