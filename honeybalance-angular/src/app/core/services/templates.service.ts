import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Template,
  CreateTemplateRequest,
  UpdateTemplateRequest,
} from '../models/template.models';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root',
})
export class TemplatesService {
  private readonly API_URL = `${environment.apiBase}/templates`;

  // Signals para estado reactivo
  private templatesSignal = signal<Template[]>([]);
  private loadingSignal = signal<boolean>(false);
  private errorSignal = signal<string | null>(null);

  // Computed signals
  public templates = this.templatesSignal.asReadonly();
  public loading = this.loadingSignal.asReadonly();
  public error = this.errorSignal.asReadonly();
  public isEmpty = computed(() => this.templatesSignal().length === 0);
  public totalTemplates = computed(() => this.templatesSignal().length);

  // Filtros por categoría
  public incomeTemplates = computed(() =>
    this.templatesSignal().filter((t) => t.categoria === 'Ingreso')
  );
  public expenseTemplates = computed(() =>
    this.templatesSignal().filter((t) => t.categoria !== 'Ingreso')
  );

  constructor(private http: HttpClient, private toast: ToastService) {}

  /**
   * Obtener todas las plantillas del usuario autenticado
   */
  getTemplates(): Observable<Template[]> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http.get<Template[]>(this.API_URL).pipe(
      tap({
        next: (templates) => {
          this.templatesSignal.set(templates);
          this.loadingSignal.set(false);
        },
        error: (error) => {
          this.errorSignal.set(error.message || 'Error al cargar plantillas');
          this.loadingSignal.set(false);
          this.toast.error('No se pudieron cargar las plantillas', 'Error');
        },
      })
    );
  }

  /**
   * Obtener plantilla por ID
   */
  getTemplateById(id: number): Observable<Template> {
    return this.http.get<Template>(`${this.API_URL}/${id}`);
  }

  /**
   * Crear nueva plantilla
   */
  createTemplate(data: CreateTemplateRequest): Observable<Template> {
    this.loadingSignal.set(true);

    return this.http.post<Template>(this.API_URL, data).pipe(
      tap({
        next: (newTemplate) => {
          // Agregar al estado local
          this.templatesSignal.update((current) => [...current, newTemplate]);
          this.loadingSignal.set(false);
          this.toast.success('Plantilla creada exitosamente', '¡Listo!');
        },
        error: (error) => {
          this.loadingSignal.set(false);
          this.toast.error('No se pudo crear la plantilla', 'Error');
        },
      })
    );
  }

  /**
   * Actualizar plantilla existente
   */
  updateTemplate(id: number, data: UpdateTemplateRequest): Observable<Template> {
    this.loadingSignal.set(true);

    return this.http.put<Template>(`${this.API_URL}/${id}`, data).pipe(
      tap({
        next: (updatedTemplate) => {
          // Actualizar en el estado local
          this.templatesSignal.update((current) =>
            current.map((t) => (t.templateId === id ? updatedTemplate : t))
          );
          this.loadingSignal.set(false);
          this.toast.success('Plantilla actualizada exitosamente', '¡Listo!');
        },
        error: (error) => {
          this.loadingSignal.set(false);
          this.toast.error('No se pudo actualizar la plantilla', 'Error');
        },
      })
    );
  }

  /**
   * Eliminar plantilla
   */
  deleteTemplate(id: number): Observable<void> {
    this.loadingSignal.set(true);

    return this.http.delete<void>(`${this.API_URL}/${id}`).pipe(
      tap({
        next: () => {
          // Remover del estado local
          this.templatesSignal.update((current) =>
            current.filter((t) => t.templateId !== id)
          );
          this.loadingSignal.set(false);
          this.toast.success('Plantilla eliminada exitosamente', '¡Listo!');
        },
        error: (error) => {
          this.loadingSignal.set(false);
          this.toast.error('No se pudo eliminar la plantilla', 'Error');
        },
      })
    );
  }

  /**
   * Activar/desactivar plantilla
   */
  toggleTemplateStatus(id: number, active: boolean): Observable<Template> {
    return this.updateTemplate(id, { activo: active });
  }

  /**
   * Limpiar estado (útil al cerrar sesión)
   */
  clearTemplates(): void {
    this.templatesSignal.set([]);
    this.errorSignal.set(null);
    this.loadingSignal.set(false);
  }
}
