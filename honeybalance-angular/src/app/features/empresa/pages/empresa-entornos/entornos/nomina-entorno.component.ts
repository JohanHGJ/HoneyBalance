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
import { COLOMBIA_LABORAL, TOPE_AUXILIO_TRANSPORTE } from '../../../../../core/constants/colombia-laboral';

interface NominaInput {
  nombre: string;
  cargo: string;
  tipoContrato: 'indefinido' | 'fijo' | 'obra';
  periodoInicio: string;
  periodoFin: string;
  salario: number;
  dias: number;
  ausenciasJustificadas: number;
  ausenciasInjustificadas: number;
  heExtra: number;
  heNocturnas: number;
  heFestivas: number;
  bonos: number;
  comisiones: number;
  embargo: number;
  prestamo: number;
  anticipos: number;
}

interface NominaResultado {
  salarioBase: number;
  auxilioTransporte: number;
  devengado: number;
  salud: number;
  pension: number;
  totalDeducciones: number;
  neto: number;
}

const SMMLV = COLOMBIA_LABORAL.smmlv;
const AUX_TRANSPORTE = COLOMBIA_LABORAL.auxilioTransporte;

@Component({
  selector: 'app-nomina-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent],
  templateUrl: './nomina-entorno.component.html',
  styleUrl: './nomina-entorno.component.scss',
})
export class NominaEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  private exportPdfSvc = inject(ExportPdfService);
  cfg = inject(EmpresaConfigService);

  readonly SMMLV = SMMLV;
  readonly laboral = COLOMBIA_LABORAL;
  readonly cop = (valor: number) => '$' + valor.toLocaleString('es-CO');
  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: NominaInput = {
    nombre: '',
    cargo: '',
    tipoContrato: 'indefinido',
    periodoInicio: '',
    periodoFin: '',
    salario: 0,
    dias: 30,
    ausenciasJustificadas: 0,
    ausenciasInjustificadas: 0,
    heExtra: 0,
    heNocturnas: 0,
    heFestivas: 0,
    bonos: 0,
    comisiones: 0,
    embargo: 0,
    prestamo: 0,
    anticipos: 0,
  };

  resultado = signal<NominaResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-nomina'));
    this.entornoStorage
      .obtenerRegistros$('emp-nomina')
      .pipe(takeUntilDestroyed())
      .subscribe((r) => this.registros.set(r));
  }

  volverAEditar(): void {
    this.resultado.set(null);
  }

  guardar(): void {
    const r = this.resultado();
    if (!r) return;
    const registro: RegistroGuardado = {
      id: this.editandoId() ?? crypto.randomUUID(),
      fecha: new Date().toISOString(),
      titulo: `Nómina: ${this.inp.nombre || 'Empleado'}`,
      subtitulo: `${this.inp.periodoInicio || '—'} al ${this.inp.periodoFin || '—'} · ${this.inp.tipoContrato}`,
      valorPrincipal: this.cfg.formatMonto(r.neto),
      etiqueta: 'Nómina',
      datos: { inp: { ...this.inp }, resultado: { ...r } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-nomina', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-nomina', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos as { inp: NominaInput; resultado: NominaResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(registro.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-nomina', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-nomina');
  }

  async exportarPdf(datos?: Record<string, unknown>): Promise<void> {
    const r = datos ? (datos['resultado'] as NominaResultado) : this.resultado();
    const i = datos ? (datos['inp'] as NominaInput) : this.inp;
    if (!r) return;
    const rows: string[][] = [['Salario proporcional', this.cfg.formatMonto(r.salarioBase)]];
    if (r.auxilioTransporte > 0) rows.push(['Auxilio de transporte', this.cfg.formatMonto(r.auxilioTransporte)]);
    if (i.bonos > 0) rows.push(['Bonos', this.cfg.formatMonto(i.bonos)]);
    if (i.comisiones > 0) rows.push(['Comisiones', this.cfg.formatMonto(i.comisiones)]);
    const dedsRows: string[][] = [
      ['Salud (4%)', this.cfg.formatMonto(r.salud)],
      ['Pensión (4%)', this.cfg.formatMonto(r.pension)],
    ];
    if (i.embargo > 0) dedsRows.push(['Embargo', this.cfg.formatMonto(i.embargo)]);
    if (i.prestamo > 0) dedsRows.push(['Préstamo empresa', this.cfg.formatMonto(i.prestamo)]);
    if (i.anticipos > 0) dedsRows.push(['Anticipos', this.cfg.formatMonto(i.anticipos)]);
    const sections: PdfSection[] = [
      {
        type: 'header',
        data: {
          entornoNombre: 'Liquidador de Nómina',
          producto: 'HoneyBalance Empresarial',
          fecha: new Date().toLocaleDateString('es-CO'),
        },
      },
      {
        type: 'text-block',
        data: {
          text: `${i.nombre || 'Empleado'} · ${i.cargo || '—'} · Contrato ${i.tipoContrato}`,
          style: 'subtitle',
        },
      },
      {
        type: 'kpi-row',
        data: {
          items: [
            { label: 'Total Devengado', value: this.cfg.formatMonto(r.devengado), highlight: true },
            { label: 'Total Deducciones', value: this.cfg.formatMonto(r.totalDeducciones) },
            { label: 'Neto a Pagar', value: this.cfg.formatMonto(r.neto), highlight: true },
          ],
        },
      },
      { type: 'divider', data: { label: 'Ingresos' } },
      { type: 'table', data: { headers: ['Concepto', 'Monto'], rows, columnWidths: [70, 30] } },
      { type: 'divider', data: { label: 'Deducciones empleado' } },
      {
        type: 'table',
        data: { headers: ['Concepto', 'Monto'], rows: dedsRows, columnWidths: [70, 30] },
      },
      {
        type: 'summary-box',
        data: {
          label: 'Neto a Pagar',
          value: this.cfg.formatMonto(r.neto),
          variant: 'positive',
          description: `Deducciones: ${this.cfg.formatMonto(r.totalDeducciones)} · Devengado: ${this.cfg.formatMonto(r.devengado)}`,
        },
      },
    ];
    await this.exportPdfSvc.exportSnapshotToPdf('emp-nomina', sections);
  }

  calcular() {
    const salario = +this.inp.salario || SMMLV;
    const dias = Math.min(+this.inp.dias || 30, 30);
    const ausencias =
      (+this.inp.ausenciasJustificadas || 0) + (+this.inp.ausenciasInjustificadas || 0);
    const diasEfectivos = Math.max(dias - ausencias, 0);

    const salarioBase = (salario / 30) * diasEfectivos;
    const heValorHora = salario / 200; // ponytail: Ley 2101/2021 redujo jornada a 46h/semana ≈ 200h/mes
    const valorHEd = heValorHora * 1.25 * (+this.inp.heExtra || 0);
    const valorHEn = heValorHora * 1.75 * (+this.inp.heNocturnas || 0);
    const valorHEf = heValorHora * 2.5 * (+this.inp.heFestivas || 0);
    const bonos = +this.inp.bonos || 0;
    const comisiones = +this.inp.comisiones || 0;

    const auxilioTransporte =
      salario <= TOPE_AUXILIO_TRANSPORTE ? Math.round((AUX_TRANSPORTE / 30) * diasEfectivos) : 0;

    const devengado =
      salarioBase + valorHEd + valorHEn + valorHEf + bonos + comisiones + auxilioTransporte;
    const ibc = devengado - auxilioTransporte; // IBC excluye auxilio de transporte
    const salud = Math.round(ibc * 0.04);
    const pension = Math.round(ibc * 0.04);
    const embargo = +this.inp.embargo || 0;
    const prestamo = +this.inp.prestamo || 0;
    const anticipos = +this.inp.anticipos || 0;
    const totalDeducciones = salud + pension + embargo + prestamo + anticipos;
    const neto = devengado - totalDeducciones;

    this.resultado.set({
      salarioBase: Math.round(salarioBase),
      auxilioTransporte,
      devengado: Math.round(devengado),
      salud,
      pension,
      totalDeducciones,
      neto: Math.round(neto),
    });
  }
}
