import {
  Component, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MontoEmpresaDirective } from '../../directives/monto-empresa.directive';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';
import { Factura, FacturaEstado } from '../../models/empresa.models';
import { EmpresaImpuestosFormComponent } from '../../components/empresa-impuestos-form/empresa-impuestos-form.component';
import { EmpresaImpuestosDetalleComponent } from '../../components/empresa-impuestos-detalle.component';
import { IMPUESTOS_VACIO, ImpuestosForm, camposTributarios, formularioDe } from '../../utils/impuestos';

type FiltroTab = 'todas' | FacturaEstado;

@Component({
  selector: 'app-empresa-facturacion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MontoEmpresaDirective, EmpresaBadgeComponent, EmpresaImpuestosFormComponent, EmpresaImpuestosDetalleComponent],
  templateUrl: './empresa-facturacion.component.html',
  styleUrl: './empresa-facturacion.component.scss',
})
export class EmpresaFacturacionComponent {
  readonly store = inject(EmpresaStoreService);
  readonly cfg   = inject(EmpresaConfigService);

  filtroActivo = signal<FiltroTab>('todas');
  busqueda     = '';

  modalVisible    = signal(false);
  cobroVisible    = signal(false);
  eliminarVisible = signal(false);
  editando        = signal<Factura | null>(null);
  facturaSeleccionada = signal<Factura | null>(null);
  cuentaCobroId   = '';
  impuestos       = signal<ImpuestosForm>({ ...IMPUESTOS_VACIO });

  form = {
    cliente:     '',
    concepto:    '',
    monto:       0,
    fecha:       new Date().toISOString().split('T')[0],
    vencimiento: '',
    estado:      'pendiente' as FacturaEstado,
  };

  readonly totalPagadas = computed(() =>
    this.store.facturasPagadas().reduce((s, f) => s + f.monto, 0),
  );
  readonly totalPendientes = computed(() =>
    this.store.facturasPendientes().reduce((s, f) => s + f.monto, 0),
  );
  readonly totalVencidas = computed(() =>
    this.store.facturasVencidas().reduce((s, f) => s + f.monto, 0),
  );

  readonly tabs = [
    { key: 'todas'     as FiltroTab, label: 'Todas',     count: computed(() => this.store.facturas().length) },
    { key: 'pendiente' as FiltroTab, label: 'Pendientes', count: computed(() => this.store.facturasPendientes().length) },
    { key: 'pagada'    as FiltroTab, label: 'Pagadas',    count: computed(() => this.store.facturasPagadas().length) },
    { key: 'vencida'   as FiltroTab, label: 'Vencidas',   count: computed(() => this.store.facturasVencidas().length) },
  ];

  readonly facturasFiltradas = computed(() => {
    let list = this.store.facturas();
    if (this.filtroActivo() !== 'todas') {
      list = list.filter(f => f.estado === this.filtroActivo());
    }
    const q = this.busqueda.toLowerCase().trim();
    if (q) {
      list = list.filter(f =>
        f.cliente.toLowerCase().includes(q) ||
        f.concepto.toLowerCase().includes(q) ||
        f.numero.toLowerCase().includes(q),
      );
    }
    return list;
  });

  formularioValido() {
    const impuestos = camposTributarios(this.impuestos());
    return (this.form.cliente.trim() || impuestos.terceroId) && this.form.concepto.trim() &&
           (this.form.monto > 0 || impuestos.base != null) && this.form.fecha;
  }

  badgeVariant(estado: FacturaEstado): BadgeVariant {
    const map: Record<FacturaEstado, BadgeVariant> = {
      pagada:    'success',
      pendiente: 'warning',
      vencida:   'danger',
    };
    return map[estado];
  }

  estadoLabel(estado: FacturaEstado): string {
    const map: Record<FacturaEstado, string> = {
      pagada:    'Pagada',
      pendiente: 'Pendiente',
      vencida:   'Vencida',
    };
    return map[estado];
  }

  abrirModal(factura?: Factura) {
    if (factura) {
      this.editando.set(factura);
      this.form = {
        cliente:     factura.cliente,
        concepto:    factura.concepto,
        monto:       factura.monto,
        fecha:       factura.fecha,
        vencimiento: factura.vencimiento,
        estado:      factura.estado,
      };
      this.impuestos.set(formularioDe(factura));
    } else {
      this.editando.set(null);
      this.form = {
        cliente:     '',
        concepto:    '',
        monto:       0,
        fecha:       new Date().toISOString().split('T')[0],
        vencimiento: '',
        estado:      'pendiente',
      };
      this.impuestos.set({ ...IMPUESTOS_VACIO });
    }
    this.modalVisible.set(true);
  }

  cerrarModal() { this.modalVisible.set(false); }

  guardar() {
    if (!this.formularioValido()) return;
    const impuestos = camposTributarios(this.impuestos());
    const data = {
      // Igual que el servidor: sin nombre escrito, el registro lleva el del tercero.
      cliente:     this.form.cliente.trim() || (this.store.terceros().find(t => t.id === impuestos.terceroId)?.nombre ?? ''),
      concepto:    this.form.concepto.trim(),
      monto:       impuestos.base ?? +this.form.monto,
      fecha:       this.form.fecha,
      vencimiento: this.form.vencimiento,
      estado:      this.form.estado,
      ...impuestos,
    };
    const editando = this.editando();
    if (editando) {
      this.store.updateFactura(editando.id, data);
    } else {
      this.store.addFactura(data);
    }
    this.cerrarModal();
  }

  abrirCobro(factura: Factura) {
    this.facturaSeleccionada.set(factura);
    this.cuentaCobroId = this.store.cuentas()[0]?.id ?? '';
    this.cobroVisible.set(true);
  }

  cerrarCobro() { this.cobroVisible.set(false); this.facturaSeleccionada.set(null); }

  confirmarCobro() {
    const f = this.facturaSeleccionada();
    if (!f) return;
    this.store.marcarFacturaPagada(f.id, this.cuentaCobroId);
    this.cerrarCobro();
  }

  abrirEliminar(factura: Factura) {
    this.facturaSeleccionada.set(factura);
    this.eliminarVisible.set(true);
  }

  cerrarEliminar() { this.eliminarVisible.set(false); this.facturaSeleccionada.set(null); }

  confirmarEliminar() {
    const f = this.facturaSeleccionada();
    if (!f) return;
    this.store.deleteFactura(f.id);
    this.cerrarEliminar();
  }
}
