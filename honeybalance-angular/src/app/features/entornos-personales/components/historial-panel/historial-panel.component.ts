import { Component, computed, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { ConfirmDeleteRegistroModalComponent } from '../confirm-delete-registro-modal/confirm-delete-registro-modal.component';
import { collapse, staggerFade } from '../../animations/entornos-animations';
import { formatearMoneda, formatearNumero, formatearPorcentaje } from '../../utils/format.util';

interface HistorialDetalle {
  key: string;
  label: string;
  value: string;
}

@Component({
  selector: 'app-historial-panel',
  standalone: true,
  imports: [DatePipe, ConfirmDeleteRegistroModalComponent],
  templateUrl: './historial-panel.component.html',
  styleUrl: './historial-panel.component.scss',
  animations: [collapse, staggerFade],
})
export class HistorialPanelComponent {
  registros = input.required<RegistroGuardado[]>();

  editar = output<RegistroGuardado>();
  eliminar = output<string>();
  exportar = output<RegistroGuardado>();
  limpiar = output<void>();

  expandidos = signal<Set<string>>(new Set());
  mostrarConfirmarLimpiar = signal(false);
  registroPendienteEliminar = signal<RegistroGuardado | null>(null);

  tieneRegistros = computed(() => this.registros().length > 0);

  toggleExpansion(id: string): void {
    this.expandidos.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  estaExpandido(id: string): boolean {
    return this.expandidos().has(id);
  }

  onEditar(registro: RegistroGuardado): void {
    this.editar.emit(registro);
  }

  onExportar(registro: RegistroGuardado): void {
    this.exportar.emit(registro);
  }

  /** Abre el modal de confirmacion antes de eliminar */
  solicitarEliminar(registro: RegistroGuardado): void {
    this.registroPendienteEliminar.set(registro);
  }

  /** Confirma la eliminacion y emite el evento al padre */
  confirmarEliminar(): void {
    const registro = this.registroPendienteEliminar();
    if (registro) {
      this.eliminar.emit(registro.id);
      this.registroPendienteEliminar.set(null);
    }
  }

  /** Cancela la eliminacion y cierra el modal */
  cancelarEliminar(): void {
    this.registroPendienteEliminar.set(null);
  }

  onLimpiarTodo(): void {
    this.limpiar.emit();
    this.mostrarConfirmarLimpiar.set(false);
  }

  obtenerDetalles(datos: Record<string, unknown>): HistorialDetalle[] {
    return Object.entries(datos)
      .filter(([key]) => !key.startsWith('_'))
      .map(([key, value]) => ({
        key,
        label: this.formatearClave(key),
        value: this.formatearValor(key, value),
      }));
  }

  tieneDatosVisibles(datos: Record<string, unknown>): boolean {
    return this.obtenerDetalles(datos).length > 0;
  }

  private formatearClave(key: string): string {
    return key
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^./, (char) => char.toUpperCase());
  }

  private formatearValor(key: string, value: unknown): string {
    if (value === null || value === undefined) {
      return '—';
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return this.formatearNumeroSegunClave(key, value);
    }

    if (typeof value === 'boolean') {
      return value ? 'Sí' : 'No';
    }

    if (Array.isArray(value)) {
      return this.resumirArreglo(value, key);
    }

    if (typeof value === 'object') {
      return this.resumirObjeto(value as Record<string, unknown>);
    }

    if (typeof value === 'string') {
      return this.formatearTexto(key, value);
    }

    return String(value);
  }

  private formatearNumeroSegunClave(key: string, value: number): string {
    if (this.esCampoMonetario(key)) {
      return formatearMoneda(value);
    }

    if (this.esCampoPorcentaje(key)) {
      const decimales = Number.isInteger(value) ? 0 : 2;
      return formatearPorcentaje(value, decimales);
    }

    return formatearNumero(value);
  }

  private formatearTexto(key: string, value: string): string {
    const texto = value.trim();
    if (!texto) {
      return '—';
    }

    const numero = this.parsearNumeroTexto(texto);
    const esNumeroTexto = /^-?(?:\d+|\d{1,3}(?:[.,]\d{3})+)(?:[.,]\d+)?$/.test(texto);
    if (!Number.isNaN(numero) && esNumeroTexto) {
      return this.formatearNumeroSegunClave(key, numero);
    }

    if (this.esCampoFecha(key) || this.esFechaIso(texto)) {
      const fecha = new Date(texto);
      if (!Number.isNaN(fecha.getTime())) {
        return fecha.toLocaleString('es-CO', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }

    if (this.pareceJson(texto)) {
      try {
        const parsed = JSON.parse(texto) as unknown;
        if (Array.isArray(parsed)) {
          return this.resumirArreglo(parsed, key);
        }
        if (parsed && typeof parsed === 'object') {
          return this.resumirObjeto(parsed as Record<string, unknown>);
        }
      } catch {
        // Si el backend envía texto parecido a JSON, se muestra truncado de forma legible.
      }
    }

    return texto.length > 90 ? `${texto.slice(0, 87)}...` : texto;
  }

  private resumirArreglo(values: unknown[], key: string): string {
    if (values.length === 0) {
      return 'Sin elementos';
    }

    const todosPrimitivos = values.every(
      (item) => item === null || ['string', 'number', 'boolean'].includes(typeof item),
    );
    if (!todosPrimitivos) {
      return `${formatearNumero(values.length)} registros`;
    }

    const preview = values
      .slice(0, 3)
      .map((item) => this.formatearValorSimple(key, item))
      .join(', ');
    return values.length > 3 ? `${preview} (+${formatearNumero(values.length - 3)} más)` : preview;
  }

  private resumirObjeto(value: Record<string, unknown>): string {
    const entries = Object.entries(value).filter(([key]) => !key.startsWith('_'));
    if (entries.length === 0) {
      return 'Sin datos';
    }

    const preview = entries
      .slice(0, 3)
      .map(([k, v]) => `${this.formatearClave(k)}: ${this.formatearValorSimple(k, v)}`)
      .join(' · ');

    if (entries.length > 3) {
      return `${preview} · +${formatearNumero(entries.length - 3)} campos`;
    }

    return preview;
  }

  private formatearValorSimple(key: string, value: unknown): string {
    if (value === null || value === undefined) {
      return '—';
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return this.formatearNumeroSegunClave(key, value);
    }

    if (typeof value === 'boolean') {
      return value ? 'Sí' : 'No';
    }

    if (typeof value === 'string') {
      const texto = value.trim();
      return texto.length > 24 ? `${texto.slice(0, 21)}...` : texto;
    }

    if (Array.isArray(value)) {
      return `${formatearNumero(value.length)} elementos`;
    }

    if (typeof value === 'object') {
      return 'Ver detalle';
    }

    return String(value);
  }

  private esCampoMonetario(key: string): boolean {
    return /monto|total|saldo|pago|minimo|ingreso|aporte|ahorro|deuda|interes|costo|fondo|valor|meta/i.test(
      key,
    );
  }

  private esCampoPorcentaje(key: string): boolean {
    return /porcentaje|tasa|rendimiento|ratio/i.test(key);
  }

  private esCampoFecha(key: string): boolean {
    return /fecha|date|actualizacion/i.test(key);
  }

  private pareceJson(value: string): boolean {
    return (
      (value.startsWith('{') && value.endsWith('}')) ||
      (value.startsWith('[') && value.endsWith(']'))
    );
  }

  private esFechaIso(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value);
  }

  private parsearNumeroTexto(value: string): number {
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) {
      return Number(value.replace(/\./g, '').replace(',', '.'));
    }

    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) {
      return Number(value.replace(/,/g, ''));
    }

    return Number(value.replace(/,/g, '.'));
  }
}
