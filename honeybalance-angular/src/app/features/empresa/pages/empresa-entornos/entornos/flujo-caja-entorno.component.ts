import { Component, signal, computed, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { MontoEmpresaDirective } from '../../../directives/monto-empresa.directive';

interface CategoriaFlujo {
  nombre: string;
  valores: number[];
}

const MESES_LABELS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];
const PERIODOS_OPS = [3, 6, 9, 12];

@Component({
  selector: 'app-flujo-caja-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MontoEmpresaDirective],
  templateUrl: './flujo-caja-entorno.component.html',
  styleUrl: './flujo-caja-entorno.component.scss',
})
export class FlujoCajaEntornoComponent {
  readonly mesesLabels = MESES_LABELS;
  readonly periodosOps = PERIODOS_OPS;

  saldoInicial = 0;
  periodos = 6;
  mesBase = 0; // índice del mes (0=Ene)
  anioBase = new Date().getFullYear();
  mostrarResultado = signal(false);

  ingresos = signal<CategoriaFlujo[]>([{ nombre: 'Ventas', valores: Array(6).fill(0) }]);
  egresos = signal<CategoriaFlujo[]>([
    { nombre: 'Nómina', valores: Array(6).fill(0) },
    { nombre: 'Arriendo', valores: Array(6).fill(0) },
  ]);

  colLabels = computed(() => {
    const labels: string[] = [];
    for (let i = 0; i < this.periodos; i++) {
      const mesIdx = (this.mesBase + i) % 12;
      const anio = this.anioBase + Math.floor((this.mesBase + i) / 12);
      labels.push(`${MESES_LABELS[mesIdx]} ${anio}`);
    }
    return labels;
  });

  readonly filas = computed(() => {
    let saldo = +this.saldoInicial || 0;
    const rows = [];
    for (let i = 0; i < this.periodos; i++) {
      const ingresos = this.ingresos().reduce((s, c) => s + (+c.valores[i] || 0), 0);
      const egresos = this.egresos().reduce((s, c) => s + (+c.valores[i] || 0), 0);
      const neto = ingresos - egresos;
      saldo += neto;
      rows.push({ label: this.colLabels()[i], ingresos, egresos, neto, saldo });
    }
    return rows;
  });

  readonly totalIngresos = computed(() => this.filas().reduce((s, r) => s + r.ingresos, 0));
  readonly totalEgresos = computed(() => this.filas().reduce((s, r) => s + r.egresos, 0));
  readonly saldoFinal = computed(() => {
    const rows = this.filas();
    return rows.length ? rows[rows.length - 1].saldo : +this.saldoInicial || 0;
  });

  onPeriodosChange() {
    const n = this.periodos;
    this.ingresos.update((cats) =>
      cats.map((c) => ({ ...c, valores: Array.from({ length: n }, (_, i) => c.valores[i] ?? 0) })),
    );
    this.egresos.update((cats) =>
      cats.map((c) => ({ ...c, valores: Array.from({ length: n }, (_, i) => c.valores[i] ?? 0) })),
    );
    this.mostrarResultado.set(false);
  }

  agregarCategoria(tipo: 'ingresos' | 'egresos') {
    const nueva: CategoriaFlujo = { nombre: '', valores: Array(this.periodos).fill(0) };
    if (tipo === 'ingresos') this.ingresos.update((l) => [...l, nueva]);
    else this.egresos.update((l) => [...l, nueva]);
  }

  eliminarCategoria(tipo: 'ingresos' | 'egresos', i: number) {
    if (tipo === 'ingresos') this.ingresos.update((l) => l.filter((_, idx) => idx !== i));
    else this.egresos.update((l) => l.filter((_, idx) => idx !== i));
  }

  proyectar() {
    this.mostrarResultado.set(true);
  }

  volverAEditar(): void {
    this.mostrarResultado.set(false);
  }

  private cfg = inject(EmpresaConfigService);
  formatMoney(n: number): string { return this.cfg.formatMonto(n); }
  formatSaldo(n: number): string { return this.cfg.formatSaldo(n); }
}
