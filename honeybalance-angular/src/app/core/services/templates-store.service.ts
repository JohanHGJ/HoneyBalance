import { Injectable, signal, inject } from '@angular/core';
import {
  CustomTemplate,
  Template,
  CustomTemplateUse,
  DEFAULT_FIELDS,
  CustomField,
} from '../models/template.models';
import { UserStorageService, StorageKey } from './user-storage.service';

@Injectable({ providedIn: 'root' })
export class TemplatesStoreService {
  private userStorage = inject(UserStorageService);

  customTemplates = signal<CustomTemplate[]>([]);
  initialTemplates = signal<Template[]>([]);

  /** ID del usuario actual cargado */
  private loadedUserId: number | null = null;

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Recarga los templates si el usuario cambió
   * Debe llamarse después de login/logout
   */
  reloadForCurrentUser(): void {
    const currentUserId = this.userStorage.getCurrentUserId();
    if (currentUserId !== this.loadedUserId) {
      this.loadFromStorage();
    }
  }

  /**
   * Limpia los templates en memoria (para logout)
   */
  clear(): void {
    this.customTemplates.set([]);
    this.loadedUserId = null;
  }

  initInitial(templates: Template[]): void {
    this.initialTemplates.set(templates);
  }

  createCustomTemplate(template: Omit<CustomTemplate, 'id' | 'uses' | 'createdAt'>): number {
    const current = this.customTemplates();
    const nextId = Math.max(0, ...current.map((t) => t.id)) + 1;
    const newT: CustomTemplate = {
      ...template,
      id: nextId,
      uses: [],
      createdAt: new Date().toISOString(),
    };
    this.customTemplates.set([newT, ...current]);
    this.saveToStorage();
    return nextId;
  }

  updateCustomTemplate(id: number, updated: Partial<Omit<CustomTemplate, 'id' | 'uses'>>): void {
    this.customTemplates.set(
      this.customTemplates().map((t) =>
        t.id === id
          ? { ...t, ...updated, id, uses: t.uses, fields: updated.fields ?? t.fields }
          : t,
      ),
    );
    this.saveToStorage();
  }

  deleteCustomTemplate(id: number): void {
    this.customTemplates.set(this.customTemplates().filter((t) => t.id !== id));
    this.saveToStorage();
  }

  toggleFavorite(id: number): void {
    this.customTemplates.set(
      this.customTemplates().map((t) =>
        t.id === id ? { ...t, isFavorite: !t.isFavorite } : t,
      ),
    );
    this.saveToStorage();
  }

  duplicateTemplate(id: number): number {
    const original = this.customTemplates().find((t) => t.id === id);
    if (!original) return -1;
    const current = this.customTemplates();
    const nextId = Math.max(0, ...current.map((t) => t.id)) + 1;
    const copy: CustomTemplate = {
      ...JSON.parse(JSON.stringify(original)),
      id: nextId,
      name: `${original.name} (copia)`,
      uses: [],
      usageCount: 0,
      isFavorite: false,
      createdAt: new Date().toISOString(),
    };
    this.customTemplates.set([copy, ...current]);
    this.saveToStorage();
    return nextId;
  }

  incrementUsageCount(id: number): void {
    this.customTemplates.set(
      this.customTemplates().map((t) =>
        t.id === id ? { ...t, usageCount: (t.usageCount ?? 0) + 1 } : t,
      ),
    );
    this.saveToStorage();
  }

  addUse(templateId: number, data: Record<string, any>): void {
    const list = this.customTemplates();
    const idx = list.findIndex((t) => t.id === templateId);
    if (idx < 0) return;
    const t = list[idx];
    const nextUseId = Math.max(0, ...t.uses.map((u) => u.id), 0) + 1;
    // Guardar una copia de los campos actuales de la plantilla en el uso
    const use: CustomTemplateUse = {
      id: nextUseId,
      data,
      fields: JSON.parse(JSON.stringify(t.fields)), // Copia profunda de los campos
      createdAt: new Date().toISOString(),
    };
    const updated = { ...t, uses: [...t.uses, use] };
    const next = [...list];
    next[idx] = updated;
    this.customTemplates.set(next);
    this.saveToStorage();
  }

  editUse(templateId: number, useId: number, data: Record<string, any>): void {
    this.customTemplates.set(
      this.customTemplates().map((t) =>
        t.id === templateId
          ? {
              ...t,
              uses: t.uses.map((u) =>
                u.id === useId
                  ? { ...u, data, createdAt: new Date().toISOString() } // Actualizar fecha al editar
                  : u,
              ),
            }
          : t,
      ),
    );
    this.saveToStorage();
  }

  deleteUse(templateId: number, useId: number): void {
    this.customTemplates.set(
      this.customTemplates().map((t) =>
        t.id === templateId ? { ...t, uses: t.uses.filter((u) => u.id !== useId) } : t,
      ),
    );
    this.saveToStorage();
  }

  useInitialTemplate(template: Template): number {
    // Siempre usar los campos predeterminados con IDs especiales para protegerlos
    let fields: CustomField[] = [
      { id: 'default-name', name: 'Nombre', type: 'text', required: true },
      { id: 'default-category', name: 'Categoría', type: 'category', required: true },
      {
        id: 'default-type',
        name: 'Tipo',
        type: 'options',
        required: true,
        defaultValue: ['Ingreso', 'Gasto'],
      },
    ];

    // Si el template tiene campos adicionales, agregarlos
    if (template.fields && template.fields.length > 0) {
      const additionalFields = template.fields.filter(
        (f) => !['Nombre', 'Categoría', 'Tipo'].includes(f.name),
      );
      fields = [...fields, ...additionalFields];
    }

    return this.createCustomTemplate({
      name: template.title,
      description: template.description,
      color: '#FFD8A9',
      fields,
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
    const templateIndex = list.findIndex((t) => t.id === templateId);
    if (templateIndex < 0) return;

    const template = list[templateIndex];
    const oldFields = template.fields; // Los campos ANTES de la actualización

    // Crear un mapa de campos antiguos por ID para comparación
    const oldFieldsById = new Map(oldFields.map((f) => [f.id, f]));
    const newFieldsById = new Map(newFields.map((f) => [f.id, f]));

    // Crear nueva lista de usos actualizados
    const updatedUses = template.uses.map((use) => {
      // Solo actualizar los usos seleccionados
      if (!useIds.includes(use.id)) {
        return use; // Retornar el uso sin cambios
      }

      console.log(`Updating use ${use.id} with new fields`);

      // Empezar con un objeto vacío
      const updatedData: Record<string, any> = {};

      // Procesar cada campo nuevo
      newFields.forEach((newField) => {
        const oldField = oldFieldsById.get(newField.id);

        // CASO 1: Campo completamente nuevo (no existía antes)
        if (!oldField) {
          console.log(`Adding new field "${newField.name}" to use ${use.id}`);
          // Agregar con valor inicial según el tipo
          switch (newField.type) {
            case 'boolean':
              updatedData[newField.name] = false;
              break;
            case 'number':
              updatedData[newField.name] = 0;
              break;
            default:
              updatedData[newField.name] = '';
          }
        }
        // CASO 2: Campo existente que pudo haber cambiado de nombre
        else {
          // Si el campo cambió de nombre, mover el valor de la clave antigua a la nueva
          if (oldField.name !== newField.name) {
            console.log(`Renaming field "${oldField.name}" to "${newField.name}" in use ${use.id}`);
            updatedData[newField.name] = use.data[oldField.name] ?? '';
          } else {
            // El campo existe y no cambió de nombre, mantener su valor
            updatedData[newField.name] = use.data[oldField.name] ?? '';
          }
        }
      });

      return { ...use, data: updatedData };
    });

    console.log('Updated uses count:', updatedUses.filter((u) => useIds.includes(u.id)).length);

    // Actualizar el template con los usos modificados
    const updatedTemplate = { ...template, uses: updatedUses };
    const updatedList = [...list];
    updatedList[templateIndex] = updatedTemplate;

    this.customTemplates.set(updatedList);
    this.saveToStorage();
  }

  applyFieldChangesToUsesWithOldFields(
    templateId: number,
    useIds: number[],
    oldFields: CustomField[],
    newFields: CustomField[],
  ): void {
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

    console.log(
      'Applying field changes to',
      useIds.length,
      'selected uses with old fields comparison',
    );

    // Obtener la lista actualizada de templates
    const list = this.customTemplates();
    const templateIndex = list.findIndex((t) => t.id === templateId);
    if (templateIndex < 0) return;

    const template = list[templateIndex];

    // Crear un mapa de campos antiguos por ID para comparación
    const oldFieldsById = new Map(oldFields.map((f) => [f.id, f]));

    // Crear nueva lista de usos actualizados
    const updatedUses = template.uses.map((use) => {
      // Solo actualizar los usos seleccionados
      if (!useIds.includes(use.id)) {
        return use; // Retornar el uso sin cambios
      }

      console.log(`Updating use ${use.id} with field changes`);

      // Empezar con un objeto vacío
      const updatedData: Record<string, any> = {};

      // Procesar cada campo nuevo
      newFields.forEach((newField) => {
        const oldField = oldFieldsById.get(newField.id);

        // CASO 1: Campo completamente nuevo (no existía antes)
        if (!oldField) {
          console.log(`Adding new field "${newField.name}" to use ${use.id}`);
          // Agregar con valor inicial según el tipo
          switch (newField.type) {
            case 'boolean':
              updatedData[newField.name] = false;
              break;
            case 'number':
              updatedData[newField.name] = 0;
              break;
            default:
              updatedData[newField.name] = '';
          }
        }
        // CASO 2: Campo existente que pudo haber cambiado de nombre
        else {
          // Si el campo cambió de nombre, mover el valor de la clave antigua a la nueva
          if (oldField.name !== newField.name) {
            console.log(`Renaming field "${oldField.name}" to "${newField.name}" in use ${use.id}`);
            updatedData[newField.name] = use.data[oldField.name] ?? '';
          } else {
            // El campo existe y no cambió de nombre, mantener su valor
            updatedData[newField.name] = use.data[oldField.name] ?? '';
          }
        }
      });

      // Actualizar el uso con los nuevos datos Y los nuevos campos
      return {
        ...use,
        data: updatedData,
        fields: JSON.parse(JSON.stringify(newFields)), // Actualizar campos del uso
      };
    });

    console.log('Updated uses count:', updatedUses.filter((u) => useIds.includes(u.id)).length);

    // Actualizar el template con los usos modificados
    const updatedTemplate = { ...template, uses: updatedUses };
    const updatedList = [...list];
    updatedList[templateIndex] = updatedTemplate;

    this.customTemplates.set(updatedList);
    this.saveToStorage();
  }

  preserveUsesFieldsBeforeTemplateUpdate(
    templateId: number,
    currentFields: CustomField[],
    useIds?: number[],
  ): void {
    console.log('Preserving original fields for uses before template update');

    const list = this.customTemplates();
    const templateIndex = list.findIndex((t) => t.id === templateId);
    if (templateIndex < 0) return;

    const template = list[templateIndex];

    // Si no se especifican useIds, preservar para TODOS los usos
    const targetUseIds = useIds || template.uses.map((u) => u.id);

    const updatedUses = template.uses.map((use) => {
      // Solo preservar campos en los usos indicados
      if (!targetUseIds.includes(use.id)) {
        return use;
      }

      // Si el uso ya tiene campos guardados, no sobrescribir
      if (use.fields) {
        return use;
      }

      // Guardar una copia de los campos actuales de la plantilla
      console.log(`Preserving current fields for use ${use.id}`);
      return {
        ...use,
        fields: JSON.parse(JSON.stringify(currentFields)),
      };
    });

    // Actualizar el template con los usos que tienen campos preservados
    const updatedTemplate = { ...template, uses: updatedUses };
    const updatedList = [...list];
    updatedList[templateIndex] = updatedTemplate;

    this.customTemplates.set(updatedList);
    this.saveToStorage();
  }

  private loadFromStorage(): void {
    try {
      this.loadedUserId = this.userStorage.getCurrentUserId();
      const raw = this.userStorage.getItem<CustomTemplate[]>(StorageKey.TEMPLATES);
      if (raw) {
        let needsSave = false;

        // Migración: agregar createdAt y fields a usos existentes
        const migrated = raw.map((t) => {
          if (!t.createdAt) needsSave = true;

          // Migrar usos: asignar campos actuales de la plantilla a usos que no los tengan
          const migratedUses = t.uses.map((use) => {
            if (!use.fields) {
              needsSave = true;
              return {
                ...use,
                fields: JSON.parse(JSON.stringify(t.fields)), // Copia profunda
              };
            }
            return use;
          });

          return {
            ...t,
            createdAt: t.createdAt || new Date().toISOString(),
            uses: migratedUses,
          };
        });

        this.customTemplates.set(migrated);
        console.log(
          `[TemplatesStore] Cargados ${migrated.length} templates para usuario ${this.loadedUserId}`,
        );

        // Guardar la migración si hubo cambios
        if (needsSave) {
          console.log('[TemplatesStore] Migrating existing uses with current template fields');
          this.saveToStorage();
        }
      } else {
        this.customTemplates.set([]);
      }
    } catch (error) {
      console.error('[TemplatesStore] Error cargando templates:', error);
      this.customTemplates.set([]);
    }
  }

  private saveToStorage(): void {
    try {
      this.userStorage.setItem(StorageKey.TEMPLATES, this.customTemplates());
    } catch (error) {
      console.error('[TemplatesStore] Error guardando templates:', error);
    }
  }
}
