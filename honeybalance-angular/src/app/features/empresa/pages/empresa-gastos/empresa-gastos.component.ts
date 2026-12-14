import {
  Component, inject, signal, computed, ViewChild, ElementRef,
  AfterViewInit, OnDestroy, ChangeDetectionStrategy, Injector } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MontoEmpresaDirective } from '../../directives/monto-empresa.directive';
import { Chart, registerables } from 'chart.js';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { Gasto, CATEGORIAS_GASTO, CategoriaGasto, COLORES_CATEGORIA } from '../../models/empresa.models';
import { EmpresaImpuestosFormComponent } from '../../components/empresa-impuestos-form/empresa-impuestos-form.component';
import { EmpresaImpuestosDetalleComponent } from '../../components/empresa-impuestos-detalle.component';
import { RegistroRapidoComponent } from '../../../transacciones/registro-rapido/registro-rapido.component';
import { interpretarFraseEmpresa, MovimientoEmpresa } from '../../utils/interpretar-frase-empresa';
import { MovimientoInterpretado } from '../../../transacciones/registro-rapido/interpretar-frase';
import { ToastService } from '../../../../core/services/toast.service';
import { AvisoFactura, ErrorFactura, leerArchivoFactura, MotivoFactura } from '../../utils/leer-factura';
import { IMPUESTOS_VACIO, ImpuestosForm, camposTributarios, formularioDe } from '../../utils/impuestos';

Chart.register(...registerables);

const NO_LEIDA: Record<MotivoFactura, string> = {
  ilegible: 'No se pudo leer el archivo. Usa el XML o el ZIP que llegó con la factura.',
  'no-factura': 'El archivo no es una factura electrónica de la DIAN.',
  'nota-credito': 'El archivo es una nota crédito, no una factura. Regístrala a mano.',
  'zip-sin-xml': 'El ZIP no trae el XML de la factura.',
  'muy-grande': 'El archivo pesa demasiado para ser una factura electrónica.',
};
const REVISAR: Record<AvisoFactura, string> = {
  'impuestos-mixtos': 'La factura tiene varias tarifas o partes sin IVA: se puso el total a pagar, sin desglosar el impuesto.',
  'otra-moneda': 'La factura no está en pesos: revisa el monto antes de guardar.',
};

type GastoForm = { fecha: string; proveedor: string; concepto: string; monto: string; categoria: CategoriaGasto; cuentaId: string };
const EMPTY_FORM: GastoForm = { fecha: '', proveedor: '', concepto: '', monto: '', categoria: 'Personal', cuentaId: '' };

function formatDate(iso: string): string {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}

@Component({
  selector: 'app-empresa-gastos',
  standalone: true,
  imports: [CommonModule, FormsModule, MontoEmpresaDirective, EmpresaSectionCardComponent, EmpresaImpuestosFormComponent, EmpresaImpuestosDetalleComponent, RegistroRapidoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-gastos.component.html',
  styleUrl: './empresa-gastos.component.scss',
})
export class EmpresaGastosComponent implements AfterViewInit, OnDestroy {
  @ViewChild('pieChart') pieChartRef!: ElementRef<HTMLCanvasElement>;

  store       = inject(EmpresaStoreService);
  cfg         = inject(EmpresaConfigService);
  private injector = inject(Injector);
  showModal   = signal(false);
  editId      = signal<string | null>(null);
  deleteTarget = signal<string | null>(null);
  search      = '';
  filterCat   = '';
  form        = signal<GastoForm>({ ...EMPTY_FORM });
  impuestos   = signal<ImpuestosForm>({ ...IMPUESTOS_VACIO });
  categorias  = CATEGORIAS_GASTO;
  formatDate  = formatDate;

  private pieChart?: Chart<'doughnut'>;

  summaryCards = computed(() => {
    const gastos = this.store.gastos();
    const total  = gastos.reduce((s, g) => s + g.monto, 0);
    const max    = gastos.length ? Math.max(...gastos.map(g => g.monto)) : 0;
    return [
      { label: 'Total gastado',  value: this.cfg.formatMonto(total), color: 'var(--hb-e-danger)',   iconBg: 'rgba(244,63,94,0.12)' },
      { label: 'Mayor gasto',    value: this.cfg.formatMonto(max),   color: 'var(--hb-e-warning)',               iconBg: 'rgba(245,158,11,0.12)' },
      { label: 'Categorías',     value: String(this.store.gastosCategoriasEsteMes().length), color: 'var(--hb-e-primary)', iconBg: 'rgba(var(--hb-e-primary-rgb),0.12)' },
      { label: 'Transacciones',  value: String(gastos.length), color: '#a855f7',               iconBg: 'rgba(168,85,247,0.12)' },
    ];
  });

  filtered = computed(() => {
    const q = this.search.toLowerCase();
    return this.store.gastos().filter(g => {
      const matchQ = !q || g.proveedor.toLowerCase().includes(q) || g.concepto.toLowerCase().includes(q) || g.categoria.toLowerCase().includes(q);
      const matchC = !this.filterCat || g.categoria === this.filterCat;
      return matchQ && matchC;
    });
  });

  colorOf(cat: CategoriaGasto): string { return COLORES_CATEGORIA[cat] ?? '#6B7280'; }

  ngAfterViewInit(): void { this.buildPie(); }

  private buildPie(): void {
    if (!this.pieChartRef?.nativeElement) return;
    const cats = this.store.gastosCategoriasEsteMes();
    if (!cats.length) return;
    this.pieChart?.destroy();
    this.pieChart = new Chart(this.pieChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: cats.map(c => c.name),
        datasets: [{
          data: cats.map(c => c.value),
          backgroundColor: cats.map(c => c.color),
          borderWidth: 2,
          borderColor: '#000',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // @ts-ignore
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: { label: (ctx: import('chart.js').TooltipItem<'doughnut'>) => ` ${ctx.label}: ${ctx.parsed}%` },
          },
        },
      },
    });
  }

  openModal(): void { this.editId.set(null); this.form.set({ ...EMPTY_FORM }); this.impuestos.set({ ...IMPUESTOS_VACIO }); this.showModal.set(true); }

  readonly formatoMonto = (valor: number) => this.cfg.formatMonto(valor);
  readonly leerFrase = (texto: string, hoy: string) => interpretarFraseEmpresa(texto, hoy, 'gasto', this.store.terceros());

  /** Abre el formulario con lo entendido de la frase. Con IVA, el monto dictado es la base y el servidor suma el impuesto. */
  abrirRapido(leido: MovimientoInterpretado): void {
    const m = leido as MovimientoEmpresa;
    const conIva = m.tarifaIva !== null && m.monto !== null;
    this.openModal();
    this.form.update(f => ({ ...f, fecha: m.fecha, proveedor: m.tercero, concepto: m.nombre, monto: m.monto === null ? '' : String(m.monto), categoria: m.categoriaGasto }));
    if (conIva || m.terceroId) {
      this.impuestos.set({ ...IMPUESTOS_VACIO, abierto: true, terceroId: m.terceroId, ...(conIva ? { base: m.monto, claseIva: 'gravado' as const, tarifaIva: m.tarifaIva! } : {}) });
    }
    // El formulario no guarda sin tercero: si la frase no lo trajo, el cursor queda en ese campo.
    if (!m.tercero) setTimeout(() => document.querySelector<HTMLInputElement>('.egastos__modal input')?.focus());
  }

  /** Llena el formulario con la factura electrónica (XML o ZIP) elegida. El archivo no sale del dispositivo. */
  async importarFactura(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    const toast = this.injector.get(ToastService);
    try {
      const f = await leerArchivoFactura(archivo);
      const tercero = this.store.terceros().find(t => t.numeroDocumento === f.nit);
      const proveedor = tercero?.nombre ?? f.emisor;
      const concepto = `Factura ${f.numero}`;
      const repetida = this.store.gastos().some(g => g.concepto === concepto && g.proveedor === proveedor);
      this.openModal();
      this.form.update(v => ({ ...v, fecha: f.fecha, proveedor, concepto, monto: String(f.monto), categoria: 'Proveedor' }));
      if (f.tarifaIva !== null || tercero) {
        this.impuestos.set({ ...IMPUESTOS_VACIO, abierto: true, terceroId: tercero?.id ?? '', ...(f.tarifaIva !== null ? { base: f.monto, claseIva: 'gravado' as const, tarifaIva: f.tarifaIva } : {}) });
      }
      if (repetida) toast.warning('Ya hay un gasto registrado con esta factura de este proveedor. Guárdalo solo si no es el mismo.', 'Posible duplicado');
      for (const aviso of f.avisos) toast.warning(REVISAR[aviso], 'Revisa la factura');
    } catch (error) {
      toast.error(NO_LEIDA[error instanceof ErrorFactura ? error.motivo : 'ilegible'], 'Factura no importada');
    }
  }

  openEdit(g: Gasto): void {
    this.editId.set(g.id);
    this.form.set({ fecha: g.fecha, proveedor: g.proveedor, concepto: g.concepto, monto: String(g.monto), categoria: g.categoria, cuentaId: g.cuentaId });
    this.impuestos.set(formularioDe(g));
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    const impuestos = camposTributarios(this.impuestos());
    // Igual que el servidor: sin nombre escrito, el registro lleva el del tercero.
    const proveedor = f.proveedor.trim() ? f.proveedor : this.store.terceros().find(t => t.id === impuestos.terceroId)?.nombre ?? '';
    if (!proveedor || !f.concepto.trim() || (!f.monto && impuestos.base == null) || !f.fecha) return;
    const data = { fecha: f.fecha, proveedor, concepto: f.concepto, monto: impuestos.base ?? parseFloat(f.monto), categoria: f.categoria, cuentaId: f.cuentaId, ...impuestos };
    if (this.editId()) { this.store.updateGasto(this.editId()!, data); }
    else               { this.store.addGasto(data); }
    this.closeModal();
  }

  confirmDelete(id: string): void { this.deleteTarget.set(id); }

  doDelete(): void {
    if (this.deleteTarget()) { this.store.deleteGasto(this.deleteTarget()!); this.deleteTarget.set(null); }
  }

  ngOnDestroy(): void { this.pieChart?.destroy(); }
}
