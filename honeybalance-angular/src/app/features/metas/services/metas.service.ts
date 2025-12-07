import { Injectable, signal, computed } from '@angular/core';
import { Meta, MetaCategoria, getCategoriaInfo, CATEGORIAS_META } from '../models/meta.model';

const STORAGE_KEY = 'honeybalance_metas';

@Injectable({
  providedIn: 'root',
})
export class MetasService {
  private metasSignal = signal<Meta[]>([]);

  // Computed signals para estadísticas
  readonly metas = this.metasSignal.asReadonly();

  readonly totalAhorrado = computed(() =>
    this.metasSignal().reduce((sum, meta) => sum + meta.montoActual, 0)
  );

  readonly totalObjetivo = computed(() =>
    this.metasSignal().reduce((sum, meta) => sum + meta.montoObjetivo, 0)
  );

  readonly progresoGeneral = computed(() => {
    const total = this.totalObjetivo();
    if (total === 0) return 0;
    return Math.min((this.totalAhorrado() / total) * 100, 100);
  });

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Carga las metas desde localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const metas = JSON.parse(stored) as Meta[];
        this.metasSignal.set(metas);
      }
    } catch (error) {
      console.error('Error al cargar metas desde localStorage:', error);
      this.metasSignal.set([]);
    }
  }

  /**
   * Guarda las metas en localStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.metasSignal()));
    } catch (error) {
      console.error('Error al guardar metas en localStorage:', error);
    }
  }

  /**
   * Genera un ID único para una nueva meta
   */
  private generateId(): string {
    return `meta_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Crea una nueva meta
   */
  createMeta(data: {
    nombre: string;
    categoria: MetaCategoria;
    montoObjetivo: number;
    montoInicial?: number;
    fechaObjetivo?: string;
  }): Meta {
    const categoriaInfo = getCategoriaInfo(data.categoria);

    const nuevaMeta: Meta = {
      id: this.generateId(),
      nombre: data.nombre.trim(),
      categoria: data.categoria,
      montoObjetivo: data.montoObjetivo,
      montoActual: data.montoInicial || 0,
      fechaObjetivo: data.fechaObjetivo || undefined,
      fechaCreacion: new Date().toISOString(),
      color: categoriaInfo.color,
      icono: categoriaInfo.icono,
    };

    this.metasSignal.update((metas) => [...metas, nuevaMeta]);
    this.saveToStorage();

    return nuevaMeta;
  }

  /**
   * Actualiza una meta existente
   */
  updateMeta(id: string, data: Partial<Meta>): boolean {
    const index = this.metasSignal().findIndex((m) => m.id === id);
    if (index === -1) return false;

    this.metasSignal.update((metas) => {
      const updated = [...metas];
      updated[index] = { ...updated[index], ...data };

      // Si se cambió la categoría, actualizar color e icono
      if (data.categoria) {
        const categoriaInfo = getCategoriaInfo(data.categoria);
        updated[index].color = categoriaInfo.color;
        updated[index].icono = categoriaInfo.icono;
      }

      return updated;
    });

    this.saveToStorage();
    return true;
  }

  /**
   * Elimina una meta
   */
  deleteMeta(id: string): boolean {
    const index = this.metasSignal().findIndex((m) => m.id === id);
    if (index === -1) return false;

    this.metasSignal.update((metas) => metas.filter((m) => m.id !== id));
    this.saveToStorage();
    return true;
  }

  /**
   * Obtiene una meta por ID
   */
  getMeta(id: string): Meta | undefined {
    return this.metasSignal().find((m) => m.id === id);
  }

  /**
   * Verifica si una meta está vencida
   */
  isMetaVencida(meta: Meta): boolean {
    if (!meta.fechaObjetivo) return false;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaObjetivo = new Date(meta.fechaObjetivo);
    return fechaObjetivo < hoy && meta.montoActual < meta.montoObjetivo;
  }

  /**
   * Calcula el porcentaje de progreso de una meta
   */
  getProgreso(meta: Meta): number {
    if (meta.montoObjetivo === 0) return 0;
    return Math.min((meta.montoActual / meta.montoObjetivo) * 100, 100);
  }

  /**
   * Obtiene las categorías disponibles
   */
  getCategorias() {
    return CATEGORIAS_META;
  }
}
