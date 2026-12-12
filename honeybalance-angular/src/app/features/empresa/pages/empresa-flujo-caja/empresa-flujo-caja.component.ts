import { Component, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaBadgeComponent, BadgeVariant } from '../../components/empresa-badge/empresa-badge.component';

function fmtShort(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return String(n);
}

@Component({
  selector: 'app-empresa-flujo-caja',
  standalone: true,
  imports: [CommonModule, EmpresaBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empresa-flujo-caja.component.html',
  styleUrl: './empresa-flujo-caja.component.scss',
})
export class EmpresaFlujoCajaComponent {
  store    = inject(EmpresaStoreService);
  cfg      = inject(EmpresaConfigService);
  fmtShort = fmtShort;

  maxMonto = computed(() => {
    const data = this.store.monthlyChartData();
    return Math.max(...data.map(d => Math.max(d.ingresos, d.gastos)), 1);
  });

  netoMes = computed(() =>
    this.store.totalIngresosEsteMes() - this.store.totalGastosEsteMes()
  );

  proyeccion = computed(() => {
    const neto = this.netoMes();
    const saldo = this.store.totalDisponible();
    return Math.round(saldo + neto);
  });

  facturasPendientesYVencidas = computed(() => [
    ...this.store.facturasPendientes(),
    ...this.store.facturasVencidas(),
  ]);

  totalPorCobrar = computed(() =>
    this.facturasPendientesYVencidas().reduce((s, f) => s + f.monto, 0)
  );
}
