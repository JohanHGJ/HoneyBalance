import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EntornoStorageService } from '../../../../entornos-personales/services/entorno-storage.service';
import { ExportPdfService } from '../../../../entornos-personales/services/export-pdf.service';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { HistorialPanelComponent } from '../../../../entornos-personales/components/historial-panel/historial-panel.component';
import { RegistroGuardado } from '../../../../entornos-personales/models/registro-guardado.model';
import { PdfSection } from '../../../../entornos-personales/models/pdf.model';

type TipoTasa = 'mensual_efectiva' | 'anual_nominal' | 'anual_efectiva'; // ponytail: mensual_efectiva = usuario ingresa tasa mensual directa, sin conversión

interface CreditoInp {
  capital: number;
  tasa: number;
  tipoTasa: TipoTasa;
  plazo: number;
  tipo: 'frances' | 'aleman';
}

interface CreditoResultado {
  cuota: number;
  interesTotal: number;
  montoTotal: number;
  tabla: { mes: number; cuota: number; capital: number; interes: number; saldo: number }[];
}

function tasaMensual(tasa: number, tipo: TipoTasa): number {
  const r = tasa / 100;
  if (tipo === 'mensual_efectiva') return r;
  if (tipo === 'anual_nominal') return r / 12;
  // anual efectiva → mensual efectiva
  return Math.pow(1 + r, 1 / 12) - 1;
}

@Component({
  selector: 'app-credito-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  templateUrl: './credito-entorno.component.html',
  styleUrl: './credito-entorno.component.scss',
})
export class CreditoEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);

  readonly Math = Math;
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: CreditoInp = {
    capital: 0,
    tasa: 0,
    tipoTasa: 'mensual_efectiva',
    plazo: 12,
    tipo: 'frances',
  };

  resultado = signal<CreditoResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-credito'));
    this.entornoStorage
      .obtenerRegistros$('emp-credito')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  volverAEditar(): void {
    this.resultado.set(null);
  }

  private cfg = inject(EmpresaConfigService);
  private fmtC(n: number) { return this.cfg.formatMonto(n); }

  guardar(): void {
    const r = this.resultado();
    if (!r) return;
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Crédito ${this.inp.tipo === 'frances' ? 'Francés' : 'Alemán'} · ${this.inp.plazo} meses`,
      subtitulo: `Capital: ${this.fmtC(this.inp.capital)} · Tasa: ${this.inp.tasa}% ${this.inp.tipoTasa.replace(/_/g, ' ')}`,
      valorPrincipal: this.fmtC(r.montoTotal),
      etiqueta: 'Crédito',
      datos: { inp: { ...this.inp }, resultado: { ...r, tabla: r.tabla.slice(0, 60) } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-credito', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-credito', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(reg: RegistroGuardado): void {
    const d = reg.datos as { inp: CreditoInp; resultado: CreditoResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(reg.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-credito', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-credito');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const r = datos ? (datos['resultado'] as CreditoResultado) : this.resultado();
    const i = datos ? (datos['inp'] as CreditoInp) : this.inp;
    if (!r) return;
    const tablaRows = r.tabla
      .slice(0, 12)
      .map((row) => [
        String(row.mes),
        this.fmtC(row.cuota),
        this.fmtC(row.capital),
        this.fmtC(row.interes),
        this.fmtC(row.saldo),
      ]);
    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: 'Simulador de Crédito',
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `Sistema ${i.tipo === 'frances' ? 'Francés' : 'Alemán'} · Capital: ${this.fmtC(i.capital)} · ${i.plazo} meses · Tasa: ${i.tasa}% ${i.tipoTasa.replace(/_/g, ' ')}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            {
              label: i.tipo === 'frances' ? 'Cuota fija' : 'Primera cuota',
              value: this.fmtC(r.cuota),
            },
            { label: 'Interés total', value: this.fmtC(r.interesTotal) },
            { label: 'Total a pagar', value: this.fmtC(r.montoTotal), highlight: true },
          ],
        },
      },
      {
        type: 'divider',
        data: { label: `Tabla de amortización (primeras ${tablaRows.length} cuotas)` },
      },
      {
        type: 'table',
        data: {
          headers: ['Mes', 'Cuota', 'Capital', 'Interés', 'Saldo'],
          rows: tablaRows,
          columnWidths: [10, 22, 22, 22, 24],
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-credito', sections);
  }

  calcular() {
    const M = +this.inp.capital || 0;
    const r = tasaMensual(+this.inp.tasa || 0, this.inp.tipoTasa);
    const n = +this.inp.plazo || 1;
    let tabla: CreditoResultado['tabla'] = [];

    if (this.inp.tipo === 'frances') {
      const cuota = r === 0 ? M / n : (M * r) / (1 - Math.pow(1 + r, -n));
      let saldo = M;
      for (let mes = 1; mes <= n; mes++) {
        const interes = saldo * r;
        const capital = cuota - interes;
        saldo -= capital;
        tabla.push({
          mes,
          cuota: Math.round(cuota),
          capital: Math.round(capital),
          interes: Math.round(interes),
          saldo: Math.max(0, Math.round(saldo)),
        });
      }
      const interesTotal = Math.round(cuota * n - M);
      this.resultado.set({
        cuota: Math.round(cuota),
        interesTotal,
        montoTotal: Math.round(cuota * n),
        tabla,
      });
    } else {
      const capitalFijo = M / n;
      let saldo = M;
      let interesTotal = 0;
      for (let mes = 1; mes <= n; mes++) {
        const interes = saldo * r;
        const cuota = capitalFijo + interes;
        interesTotal += interes;
        saldo -= capitalFijo;
        tabla.push({
          mes,
          cuota: Math.round(cuota),
          capital: Math.round(capitalFijo),
          interes: Math.round(interes),
          saldo: Math.max(0, Math.round(saldo)),
        });
      }
      this.resultado.set({
        cuota: Math.round(tabla[0]?.cuota ?? 0),
        interesTotal: Math.round(interesTotal),
        montoTotal: Math.round(M + interesTotal),
        tabla,
      });
    }
  }
}
