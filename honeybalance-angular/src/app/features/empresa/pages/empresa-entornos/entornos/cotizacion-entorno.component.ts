import { Component, signal, computed, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EntornoStorageService } from '../../../../entornos-personales/services/entorno-storage.service';
import { ExportPdfService } from '../../../../entornos-personales/services/export-pdf.service';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { HistorialPanelComponent } from '../../../../entornos-personales/components/historial-panel/historial-panel.component';
import { RegistroGuardado } from '../../../../entornos-personales/models/registro-guardado.model';
import { PdfSection } from '../../../../entornos-personales/models/pdf.model';

interface ItemCotizacion {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
}

type CotTab = 'formulario' | 'preview';


@Component({
  selector: 'app-cotizacion-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  templateUrl: './cotizacion-entorno.component.html',
  styleUrl: './cotizacion-entorno.component.scss',
})
export class CotizacionEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);
  private cfg = inject(EmpresaConfigService);

  tab = signal<CotTab>('formulario');
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  numeroCotizacion = '001';
  emisorNombre = '';
  emisorNit = '';
  emisorDireccion = '';
  emisorTelefono = '';
  clienteNombre = '';
  clienteNit = '';
  clienteDireccion = '';
  condiciones = '';
  iva = 19;

  items = signal<ItemCotizacion[]>([
    { descripcion: '', cantidad: 1, precioUnitario: 0, descuento: 0 },
  ]);

  itemTotal(item: ItemCotizacion): number {
    const bruto = item.cantidad * item.precioUnitario;
    return bruto * (1 - (item.descuento || 0) / 100);
  }

  readonly subtotal = computed(() =>
    this.items().reduce((s, i) => s + i.cantidad * i.precioUnitario, 0),
  );
  readonly totalDescuento = computed(() =>
    this.items().reduce(
      (s, i) => s + (i.cantidad * i.precioUnitario * (i.descuento || 0)) / 100,
      0,
    ),
  );
  readonly baseIva = computed(() => this.subtotal() - this.totalDescuento());
  readonly montoIva = computed(() => (this.baseIva() * (+this.iva || 0)) / 100);
  readonly total = computed(() => this.baseIva() + this.montoIva());

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-cotizacion'));
    this.entornoStorage
      .obtenerRegistros$('emp-cotizacion')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  agregarItem() {
    this.items.update((list) => [
      ...list,
      { descripcion: '', cantidad: 1, precioUnitario: 0, descuento: 0 },
    ]);
  }
  eliminarItem(i: number) {
    this.items.update((list) => list.filter((_, idx) => idx !== i));
  }

  guardar(): void {
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Cotización #${this.numeroCotizacion || '001'}`,
      subtitulo: `${this.emisorNombre || 'Emisor'} → ${this.clienteNombre || 'Cliente'}`,
      valorPrincipal: this.cfg.formatMonto(this.total()),
      etiqueta: 'Cotización',
      datos: {
        numeroCotizacion: this.numeroCotizacion,
        emisorNombre: this.emisorNombre,
        emisorNit: this.emisorNit,
        emisorDireccion: this.emisorDireccion,
        emisorTelefono: this.emisorTelefono,
        clienteNombre: this.clienteNombre,
        clienteNit: this.clienteNit,
        clienteDireccion: this.clienteDireccion,
        condiciones: this.condiciones,
        iva: this.iva,
        items: this.items(),
        resultado: {
          subtotal: this.subtotal(),
          totalDescuento: this.totalDescuento(),
          baseIva: this.baseIva(),
          montoIva: this.montoIva(),
          total: this.total(),
        },
      },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-cotizacion', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-cotizacion', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos;
    this.numeroCotizacion = (d['numeroCotizacion'] as string) ?? '001';
    this.emisorNombre = (d['emisorNombre'] as string) ?? '';
    this.emisorNit = (d['emisorNit'] as string) ?? '';
    this.emisorDireccion = (d['emisorDireccion'] as string) ?? '';
    this.emisorTelefono = (d['emisorTelefono'] as string) ?? '';
    this.clienteNombre = (d['clienteNombre'] as string) ?? '';
    this.clienteNit = (d['clienteNit'] as string) ?? '';
    this.clienteDireccion = (d['clienteDireccion'] as string) ?? '';
    this.condiciones = (d['condiciones'] as string) ?? '';
    this.iva = (d['iva'] as number) ?? 19;
    this.items.set((d['items'] as ItemCotizacion[]) ?? []);
    this.editandoId.set(registro.id);
    this.tab.set('formulario');
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-cotizacion', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-cotizacion');
  }

  async exportarPdf(dados?: Record<string, unknown>): Promise<void> {
    const d = dados ?? null;
    const items: ItemCotizacion[] = d ? (d['items'] as ItemCotizacion[]) : this.items();
    const res = d
      ? (d['resultado'] as Record<string, number>)
      : {
          subtotal: this.subtotal(),
          totalDescuento: this.totalDescuento(),
          baseIva: this.baseIva(),
          montoIva: this.montoIva(),
          total: this.total(),
        };
    const emisorNombre = d ? (d['emisorNombre'] as string) : this.emisorNombre;
    const clienteNombre = d ? (d['clienteNombre'] as string) : this.clienteNombre;
    const clienteNit = d ? (d['clienteNit'] as string) : this.clienteNit;
    const numeroCotizacion = d ? (d['numeroCotizacion'] as string) : this.numeroCotizacion;
    const ivaVal = d ? (d['iva'] as number) : this.iva;

    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: `Cotización #${numeroCotizacion || '001'}`,
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `Emisor: ${emisorNombre || 'Mi Empresa'} · Cliente: ${clienteNombre || '—'}${clienteNit ? ' · NIT ' + clienteNit : ''}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            { label: 'Subtotal', value: this.cfg.formatMonto(res['subtotal']), highlight: false },
            { label: 'Descuentos', value: this.cfg.formatMonto(res['totalDescuento']) },
            { label: 'Total', value: this.cfg.formatMonto(res['total']), highlight: true },
          ],
        },
      },
      { type: 'divider', data: { label: 'Ítems' } },
      {
        type: 'table',
        data: {
          headers: ['Descripción', 'Cant.', 'P. Unit.', 'Desc.', 'Total'],
          rows: items.map((i) => [
            i.descripcion || '—',
            String(i.cantidad),
            this.cfg.formatMonto(i.precioUnitario),
            i.descuento > 0 ? i.descuento + '%' : '—',
            this.cfg.formatMonto(i.cantidad * i.precioUnitario * (1 - (i.descuento || 0) / 100)),
          ]),
          columnWidths: [40, 10, 20, 10, 20],
        },
      },
      {
        type: 'summary-box',
        data: {
          label: 'Total Cotización',
          value: this.cfg.formatMonto(res['total']),
          variant: 'positive',
          description: `Base IVA: ${this.cfg.formatMonto(res['baseIva'])} · IVA (${ivaVal}%): ${this.cfg.formatMonto(res['montoIva'])}`,
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-cotizacion', sections);
  }
}
