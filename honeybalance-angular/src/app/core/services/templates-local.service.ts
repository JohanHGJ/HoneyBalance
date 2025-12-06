import { Injectable, signal } from '@angular/core';

export type TemplateField = { id: string; label: string; type: 'text' | 'number' | 'date'; value?: any };
export type TemplateItem = {
  templateId: number;
  nombre: string;
  categoria: string;
  descripcion?: string;
  monto?: number;
  campos?: TemplateField[];
};

@Injectable({ providedIn: 'root' })
export class TemplatesLocalService {
  private seq = 1;
  private templatesSignal = signal<TemplateItem[]>([]);

  templates = this.templatesSignal.asReadonly();
  isEmpty = signal(true);
  loading = signal(false);

  constructor() {}

  list(): TemplateItem[] { return this.templatesSignal(); }

  create(partial: Omit<TemplateItem, 'templateId'>): TemplateItem {
    const item: TemplateItem = { templateId: this.seq++, ...partial };
    this.templatesSignal.update((curr) => [...curr, item]);
    this.isEmpty.set(this.templatesSignal().length === 0);
    return item;
  }

  update(id: number, patch: Partial<TemplateItem>): TemplateItem | null {
    let updated: TemplateItem | null = null;
    this.templatesSignal.update((curr) => curr.map(t => {
      if (t.templateId === id) { updated = { ...t, ...patch }; return updated; }
      return t;
    }));
    return updated;
  }

  remove(id: number): void {
    this.templatesSignal.update((curr) => curr.filter(t => t.templateId !== id));
    this.isEmpty.set(this.templatesSignal().length === 0);
  }
}
