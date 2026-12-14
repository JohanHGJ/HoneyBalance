import { Component, inject, signal, computed, ChangeDetectionStrategy, Injector } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MontoEmpresaDirective } from '../../directives/monto-empresa.directive';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';
import { Ingreso, EstadoIngreso } from '../../models/empresa.models';
import { EmpresaImpuestosFormComponent } from '../../components/empresa-impuestos-form/empresa-impuestos-form.component';
import { EmpresaImpuestosDetalleComponent } from '../../components/empresa-impuestos-detalle.component';
import { RegistroRapidoComponent } from '../../../transacciones/registro-rapido/registro-rapido.component';
import { interpretarFraseEmpresa, MovimientoEmpresa } from '../../utils/interpretar-frase-empresa';
import { MovimientoInterpretado } from '../../../transacciones/registro-rapido/interpretar-frase';
import { ToastService } from '../../../../core/services/toast.service';
import { ErrorFactura, leerArchivoFactura, NO_LEIDA, REVISAR } from '../../utils/leer-factura';
import { IMPUESTOS_VACIO, ImpuestosForm, camposTributarios, formularioDe } from '../../utils/impuestos';

type IngresoForm = { fecha: string; cliente: string; concepto: string; monto: string; estado: EstadoIngreso; cuentaId: string };
const EMPTY_FORM: IngresoForm = { fecha: '', cliente: '', concepto: '', monto: '', estado: 'cobrado', cuentaId: '' };
const ESTADOS: EstadoIngreso[] = ['cobrado', 'pendiente', 'cancelado'];

function formatDate(iso: string): string {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}
function badgeVariant(estado: EstadoIngreso): BadgeVariant {
  return estado === 'cobrado' ? 'success' : estado === 'pendiente' ? 'warning' : 'muted';
}

@Component({
  selector: 'app-empresa-ingresos',
  standalone: true,
  imports: [CommonModule, FormsModule, MontoEmpresaDirective, EmpresaSectionCardComponent, EmpresaBadgeComponent, EmpresaImpuestosFormComponent, EmpresaImpuestosDetalleComponent, RegistroRapidoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-ingresos.component.html',
  styleUrl: './empresa-ingresos.component.scss',
})
export class EmpresaIngresosComponent {
  store        = inject(EmpresaStoreService);
  cfg          = inject(EmpresaConfigService);
  private injector = inject(Injector);
  showModal    = signal(false);
  editId       = signal<string | null>(null);
  deleteTarget = signal<string | null>(null);
  search       = '';
  filterEstado = '';
  form         = signal<IngresoForm>({ ...EMPTY_FORM });
  impuestos    = signal<ImpuestosForm>({ ...IMPUESTOS_VACIO });
  estados      = ESTADOS;
  formatDate   = formatDate;
  badgeVariant = badgeVariant;

  summaryCards = computed(() => {
    const all = this.store.ingresos();
    const cobradosMonto  = all.filter(i => i.estado === 'cobrado').reduce((s, i) => s + i.monto, 0);
    const pendientesMonto = all.filter(i => i.estado === 'pendiente').reduce((s, i) => s + i.monto, 0);
    const clientesUnicos = new Set(all.map(i => i.cliente.trim().toLowerCase())).size;
    return [
      { label: 'Total cobrado',   value: this.cfg.formatMonto(cobradosMonto),   color: 'var(--hb-e-success)', iconBg: 'rgba(16,185,129,0.12)' },
      { label: 'Por cobrar',      value: this.cfg.formatMonto(pendientesMonto), color: 'var(--hb-e-warning)',              iconBg: 'rgba(245,158,11,0.12)' },
      { label: 'Clientes únicos', value: String(clientesUnicos),          color: 'var(--hb-e-primary)',  iconBg: 'rgba(var(--hb-e-primary-rgb),0.12)' },
      { label: 'Transacciones',   value: String(all.length),              color: '#a855f7',              iconBg: 'rgba(168,85,247,0.12)' },
    ];
  });

  filtered = computed(() => {
    const q = this.search.toLowerCase();
    return this.store.ingresos().filter(i => {
      const matchQ = !q || i.cliente.toLowerCase().includes(q) || i.concepto.toLowerCase().includes(q);
      const matchE = !this.filterEstado || i.estado === this.filterEstado;
      return matchQ && matchE;
    });
  });

  openModal(): void { this.editId.set(null); this.form.set({ ...EMPTY_FORM }); this.impuestos.set({ ...IMPUESTOS_VACIO }); this.showModal.set(true); }

  readonly formatoMonto = (valor: number) => this.cfg.formatMonto(valor);
  readonly leerFrase = (texto: string, hoy: string) => interpretarFraseEmpresa(texto, hoy, 'ingreso', this.store.terceros());

  /** Abre el formulario con lo entendido de la frase. Con IVA, el monto dictado es la base y el servidor suma el impuesto. */
  /** Llena el formulario con una factura electrónica emitida (XML o ZIP). El archivo no sale del dispositivo. */
  async importarFactura(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    const toast = this.injector.get(ToastService);
    try {
      const f = await leerArchivoFactura(archivo);
      const tercero = this.store.terceros().find(t => t.numeroDocumento === f.nitCliente);
      const cliente = tercero?.nombre ?? f.cliente;
      const concepto = `Factura ${f.numero}`;
      const repetida = this.store.ingresos().some(i => i.concepto === concepto && i.cliente === cliente);
      this.openModal();
      this.form.update(v => ({ ...v, fecha: f.fecha, cliente, concepto, monto: String(f.monto) }));
      if (f.tarifaIva !== null || tercero) {
        this.impuestos.set({ ...IMPUESTOS_VACIO, abierto: true, terceroId: tercero?.id ?? '', ...(f.tarifaIva !== null ? { base: f.monto, claseIva: 'gravado' as const, tarifaIva: f.tarifaIva } : {}) });
      }
      if (repetida) toast.warning('Ya hay un ingreso registrado con esta factura de este cliente. Guárdalo solo si no es el mismo.', 'Posible duplicado');
      for (const aviso of f.avisos) toast.warning(REVISAR[aviso], 'Revisa la factura');
    } catch (error) {
      toast.error(NO_LEIDA[error instanceof ErrorFactura ? error.motivo : 'ilegible'], 'Factura no importada');
    }
  }

  abrirRapido(leido: MovimientoInterpretado): void {
    const m = leido as MovimientoEmpresa;
    const conIva = m.tarifaIva !== null && m.monto !== null;
    this.openModal();
    this.form.update(f => ({ ...f, fecha: m.fecha, cliente: m.tercero, concepto: m.nombre, monto: m.monto === null ? '' : String(m.monto) }));
    if (conIva || m.terceroId) {
      this.impuestos.set({ ...IMPUESTOS_VACIO, abierto: true, terceroId: m.terceroId, ...(conIva ? { base: m.monto, claseIva: 'gravado' as const, tarifaIva: m.tarifaIva! } : {}) });
    }
    // El formulario no guarda sin tercero: si la frase no lo trajo, el cursor queda en ese campo.
    if (!m.tercero) setTimeout(() => document.querySelector<HTMLInputElement>('.eingresos__modal input')?.focus());
  }

  openEdit(i: Ingreso): void {
    this.editId.set(i.id);
    this.form.set({ fecha: i.fecha, cliente: i.cliente, concepto: i.concepto, monto: String(i.monto), estado: i.estado, cuentaId: i.cuentaId });
    this.impuestos.set(formularioDe(i));
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    const impuestos = camposTributarios(this.impuestos());
    // Igual que el servidor: sin nombre escrito, el registro lleva el del tercero.
    const cliente = f.cliente.trim() ? f.cliente : this.store.terceros().find(t => t.id === impuestos.terceroId)?.nombre ?? '';
    if (!cliente || !f.concepto.trim() || (!f.monto && impuestos.base == null) || !f.fecha) return;
    const data = { fecha: f.fecha, cliente, concepto: f.concepto, monto: impuestos.base ?? parseFloat(f.monto), estado: f.estado, cuentaId: f.cuentaId, ...impuestos };
    if (this.editId()) { this.store.updateIngreso(this.editId()!, data); }
    else               { this.store.addIngreso(data); }
    this.closeModal();
  }

  confirmDelete(id: string): void { this.deleteTarget.set(id); }

  doDelete(): void {
    if (this.deleteTarget()) { this.store.deleteIngreso(this.deleteTarget()!); this.deleteTarget.set(null); }
  }
}
