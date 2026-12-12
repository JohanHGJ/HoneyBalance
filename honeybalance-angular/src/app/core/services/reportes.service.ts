import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from './toast.service';

export type FormatoReporte = 'pdf' | 'xlsx';
export type TipoReporte = 'transacciones' | 'resumen-mensual' | 'metas' | 'empresa' | 'datos' | 'entorno';

export interface FiltrosReporte {
  desde?: string;
  hasta?: string;
  id?: number;
  empresa?: string;
}

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly api = `${environment.apiBase}/Reportes`;

  readonly generando = signal(false);

  descargar(tipo: TipoReporte, formato: FormatoReporte, filtros: FiltrosReporte = {}): Promise<void> {
    const params: Record<string, string | number> = { formato };
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') params[clave] = valor;
    }
    return this.guardar(this.http.get(`${this.api}/${tipo}`, { params, observe: 'response', responseType: 'blob' }));
  }

  /** Reporte de una calculadora con los resultados que hay en pantalla; la API no los guarda. */
  descargarEntorno(clave: string, formato: FormatoReporte, datos: object): Promise<void> {
    return this.guardar(
      this.http.post(`${this.api}/entorno/${clave}`, datos, { params: { formato }, observe: 'response', responseType: 'blob' }),
    );
  }

  private async guardar(peticion: Observable<HttpResponse<Blob>>): Promise<void> {
    if (this.generando()) return;
    this.generando.set(true);
    try {
      const respuesta = await firstValueFrom(peticion);
      const nombre = /filename="?([^";]+)"?/.exec(respuesta.headers.get('Content-Disposition') ?? '')?.[1];
      const url = URL.createObjectURL(respuesta.body as Blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombre ?? 'HoneyBalance-reporte';
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.toast.error('No se pudo generar el reporte. Intenta de nuevo.');
    } finally {
      this.generando.set(false);
    }
  }
}
