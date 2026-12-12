import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DatosTributarios } from '../models/empresa.models';
import { EmpresaConfigService } from '../services/empresa-config.service';
import { totalRetenciones } from '../utils/impuestos';

/** Valores que devolvió el servidor para un registro con impuestos. Sin IVA ni retenciones no pinta nada. */
@Component({
  selector: 'app-empresa-impuestos-detalle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <span class="eimpd">
        Base {{ cfg.formatMonto(m().base ?? 0) }}
        @if (m().iva) { · IVA {{ m().tarifaIva }} % {{ cfg.formatMonto(m().iva ?? 0) }} }
        @if (m().reteFuente) { · Retefuente {{ cfg.formatMonto(m().reteFuente ?? 0) }} }
        @if (m().reteIva) { · ReteIVA {{ cfg.formatMonto(m().reteIva ?? 0) }} }
        @if (m().reteIca) { · ReteICA {{ cfg.formatMonto(m().reteIca ?? 0) }} }
        · Neto {{ cfg.formatMonto(neto()) }}
      </span>
    }
  `,
  styles: [`
    .eimpd {
      display: block; margin-top: 3px;
      color: var(--hb-e-text-muted); font-size: 11px; font-weight: 400; line-height: 1.4;
      font-family: 'Inter', sans-serif;
    }
  `],
})
export class EmpresaImpuestosDetalleComponent {
  protected readonly cfg = inject(EmpresaConfigService);

  readonly m = input.required<DatosTributarios>();
  /** Monto del registro: el neto que guardó el servidor. */
  readonly neto = input.required<number>();

  protected readonly visible = computed(() => !!this.m().iva || totalRetenciones(this.m()) > 0);
}
