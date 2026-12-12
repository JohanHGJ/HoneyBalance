import { Component, computed, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { ConfirmDeleteRegistroModalComponent } from '../confirm-delete-registro-modal/confirm-delete-registro-modal.component';
import { collapse, staggerFade } from '../../animations/entornos-animations';
import { formatearMoneda, formatearNumero, formatearPorcentaje } from '../../utils/format.util';

interface HistorialDetalle {
  key: string;
  label: string;
  value: string;
  nested: HistorialDetalleAnidado[];
}

interface HistorialDetalleAnidado {
  label: string;
  value: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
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

  formatearValorPrincipalRegistro(registro: RegistroGuardado): string {
    const valor = registro.valorPrincipal?.trim();
    if (!valor) {
      return 'â€”';
    }

    if (valor === '[object Object]') {
      return 'Dato estructurado';
    }

    const coincidenciaConSufijo = valor.match(/^(.+?)\s*(\/\s*[a-zA-Z]+)$/);
    const base = coincidenciaConSufijo ? coincidenciaConSufijo[1].trim() : valor;
    const sufijo = coincidenciaConSufijo?.[2] ?? '';

    const soloNumeros = base.replace(/[^\d,.-]/g, '');
    const tieneDigitos = /\d/.test(soloNumeros);
    const tieneLetras = /[a-zA-Z]/.test(base);

    if (!tieneDigitos || (tieneLetras && !/\$|â‚¬|Â£|Â¥/.test(base))) {
      return valor;
    }

    const numero = this.parsearNumeroTexto(soloNumeros);
    if (Number.isNaN(numero)) {
      return valor;
    }

    const contexto = `${registro.titulo} ${registro.subtitulo ?? ''} ${registro.etiqueta ?? ''}`;
    const esMonetario = /\$|â‚¬|Â£|Â¥/.test(base) || this.esTextoMonetario(contexto);
    const formateado = esMonetario ? formatearMoneda(numero) : formatearNumero(numero);

    return sufijo ? `${formateado} ${sufijo.replace(/\s+/g, '')}` : formateado;
  }

  obtenerDetalles(datos: Record<string, unknown>): HistorialDetalle[] {
    return Object.entries(datos)
      .filter(([key, value]) => this.esEntradaVisible(key, value))
      .map(([key, value]) => ({
        key,
        label: this.formatearClave(key),
        value: this.formatearValor(key, value),
        nested: this.obtenerDetalleAnidado(key, value),
      }))
      .filter((item) => item.value !== 'â€”' || item.nested.length > 0);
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
      return 'â€”';
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return this.formatearNumeroSegunClave(key, value);
    }

    if (typeof value === 'boolean') {
      return value ? 'SÃ­' : 'No';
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
      return 'â€”';
    }

    if (texto === '[object Object]' || texto === '[object Array]') {
      return 'Dato estructurado';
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
        return 'Dato estructurado no legible';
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
    return values.length > 3 ? `${preview} (+${formatearNumero(values.length - 3)} mÃ¡s)` : preview;
  }

  private resumirObjeto(value: Record<string, unknown>): string {
    const entries = Object.entries(value).filter(([key, entryValue]) =>
      this.esEntradaVisible(key, entryValue),
    );
    if (entries.length === 0) {
      return 'Dato resumido';
    }

    const preview = entries
      .slice(0, 3)
      .map(([k, v]) => `${this.formatearClave(k)}: ${this.formatearValorSimple(k, v)}`)
      .join(' Â· ');

    return preview;
  }

  private obtenerDetalleAnidado(key: string, value: unknown): HistorialDetalleAnidado[] {
    if (Array.isArray(value)) {
      return this.detalleDesdeArreglo(key, value);
    }

    if (value && typeof value === 'object') {
      return this.detalleDesdeObjeto(value as Record<string, unknown>);
    }

    if (typeof value === 'string' && this.pareceJson(value.trim())) {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) {
          return this.detalleDesdeArreglo(key, parsed);
        }
        if (parsed && typeof parsed === 'object') {
          return this.detalleDesdeObjeto(parsed as Record<string, unknown>);
        }
      } catch {
        return [];
      }
    }

    return [];
  }

  private detalleDesdeArreglo(key: string, values: unknown[]): HistorialDetalleAnidado[] {
    if (values.length === 0) {
      return [];
    }

    const contieneEstructuras = values.some(
      (item) => item !== null && typeof item === 'object',
    );
    if (contieneEstructuras) {
      return [];
    }

    const detalle = values.slice(0, 4).map((item, index) => ({
      label: `Elemento ${index + 1}`,
      value: this.formatearValorSimple(key, item),
    }));

    if (values.length > 4) {
      detalle.push({
        label: 'Adicionales',
        value: `${formatearNumero(values.length - 4)} mÃ¡s`,
      });
    }

    return detalle.filter((item) => item.value !== 'â€”');
  }

  private detalleDesdeObjeto(value: Record<string, unknown>): HistorialDetalleAnidado[] {
    const entries = Object.entries(value).filter(([entryKey, entryValue]) =>
      this.esEntradaVisible(entryKey, entryValue),
    );
    if (entries.length === 0) {
      return [];
    }

    return entries
      .slice(0, 4)
      .map(([entryKey, entryValue]) => ({
      label: this.formatearClave(entryKey),
      value: this.formatearValorSimple(entryKey, entryValue),
      }))
      .filter((item) => item.value !== 'â€”');
  }

  private formatearValorSimple(key: string, value: unknown): string {
    if (value === null || value === undefined) {
      return 'â€”';
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return this.formatearNumeroSegunClave(key, value);
    }

    if (typeof value === 'boolean') {
      return value ? 'SÃ­' : 'No';
    }

    if (typeof value === 'string') {
      const texto = value.trim();
      if (!texto || this.esValorTecnico(texto)) {
        return 'â€”';
      }
      return texto.length > 24 ? `${texto.slice(0, 21)}...` : texto;
    }

    if (Array.isArray(value)) {
      return `${formatearNumero(value.length)} elementos`;
    }

    if (typeof value === 'object') {
      return this.resumirObjeto(value as Record<string, unknown>);
    }

    return String(value);
  }

  private esCampoMonetario(key: string): boolean {
    return /monto|total|saldo|pago|minimo|ingreso|aporte|ahorro|deuda|interes|costo|fondo|valor|meta/i.test(
      key,
    );
  }

  private esTextoMonetario(texto: string): boolean {
    return /monto|total|saldo|pago|ingreso|ahorro|deuda|fondo|gasto|suscripci|presupuesto|meta/i.test(
      texto,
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

  private esEntradaVisible(key: string, value: unknown): boolean {
    if (this.esClaveTecnica(key) || value === null || value === undefined) {
      return false;
    }

    if (typeof value === 'string') {
      const texto = value.trim();
      if (!texto || this.esValorTecnico(texto)) {
        return false;
      }
      return true;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (typeof value === 'object') {
      return Object.entries(value as Record<string, unknown>).some(([entryKey, entryValue]) =>
        this.esEntradaVisible(entryKey, entryValue),
      );
    }

    return true;
  }

  private esClaveTecnica(key: string): boolean {
    return (
      key.startsWith('_') ||
      /(color|codigoColor|hex|metadata|metaData|json|estructura|raw|interno|debug|trace|campos?|fields?)/i.test(
        key,
      )
    );
  }

  private esValorTecnico(value: string): boolean {
    return (
      value === '[object Object]' ||
      value === '[object Array]' ||
      /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ||
      /^rgba?\(/i.test(value)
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
