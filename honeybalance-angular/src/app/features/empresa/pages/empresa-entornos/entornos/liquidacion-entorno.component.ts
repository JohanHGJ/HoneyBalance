import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EntornoStorageService } from '../../../../entornos-personales/services/entorno-storage.service';
import { FormatoReporte, ReportesService } from '../../../../../core/services/reportes.service';
import { EmpresaConfigService } from '../../../services/empresa-config.service';
import { HistorialPanelComponent } from '../../../../entornos-personales/components/historial-panel/historial-panel.component';
import { RegistroGuardado } from '../../../../entornos-personales/models/registro-guardado.model';
import { COLOMBIA_LABORAL } from '../../../../../core/constants/colombia-laboral';
import { MontoEmpresaDirective } from '../../../directives/monto-empresa.directive';

interface LiqInp {
  nombre: string;
  salario: number;
  fechaIngreso: string;
  fechaRetiro: string;
  auxTransporte: 'si' | 'no';
  hePromedio: number;
  vacacionesDisfrutadas: number;
  primaPagada: number;
  motivo: 'renuncia' | 'despido_sin_causa' | 'despido_con_causa' | 'mutuo_acuerdo';
}

interface LiqResultado {
  diasTrabajados: number;
  anyosTrabajados: number;
  cesantias: number;
  interesesCesantias: number;
  prima: number;
  vacaciones: number;
  indemnizacion: number;
  total: number;
}


@Component({
  selector: 'app-liquidacion-entorno',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, HistorialPanelComponent, MontoEmpresaDirective],
  templateUrl: './liquidacion-entorno.component.html',
  styleUrl: './liquidacion-entorno.component.scss',
})
export class LiquidacionEntornoComponent {
  private entornoStorage = inject(EntornoStorageService);
  protected readonly reportes = inject(ReportesService);
  cfg = inject(EmpresaConfigService);
  readonly laboral = COLOMBIA_LABORAL;

  registros = signal<RegistroGuardado[]>([]);
  guardadoExitoso = signal(false);
  editandoId = signal<string | null>(null);

  inp: LiqInp = {
    nombre: '',
    salario: 0,
    fechaIngreso: '',
    fechaRetiro: '',
    auxTransporte: 'si',
    hePromedio: 0,
    vacacionesDisfrutadas: 0,
    primaPagada: 0,
    motivo: 'renuncia',
  };

  resultado = signal<LiqResultado | null>(null);

  constructor() {
    this.registros.set(this.entornoStorage.obtenerRegistros('emp-liquidacion'));
    this.entornoStorage
      .obtenerRegistros$('emp-liquidacion')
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
      titulo: `Liquidación: ${this.inp.nombre || 'Empleado'}`,
      subtitulo: `${this.inp.fechaIngreso} al ${this.inp.fechaRetiro} · ${this.inp.motivo.replace(/_/g, ' ')}`,
      valorPrincipal: this.cfg.formatMonto(r.total),
      etiqueta: 'Liquidación',
      datos: { inp: { ...this.inp }, resultado: { ...r } },
    };
    if (this.editandoId()) {
      this.entornoStorage.actualizar('emp-liquidacion', this.editandoId()!, registro);
      this.editandoId.set(null);
    } else {
      this.entornoStorage.guardar('emp-liquidacion', registro);
    }
    this.guardadoExitoso.set(true);
    setTimeout(() => this.guardadoExitoso.set(false), 2500);
  }

  cargarDesdeRegistro(registro: RegistroGuardado): void {
    const d = registro.datos as { inp: LiqInp; resultado: LiqResultado };
    Object.assign(this.inp, d.inp);
    this.resultado.set(d.resultado);
    this.editandoId.set(registro.id);
  }

  onEliminar(id: string): void {
    this.entornoStorage.eliminar('emp-liquidacion', id);
    if (this.editandoId() === id) this.editandoId.set(null);
  }

  onLimpiar(): void {
    this.entornoStorage.limpiar('emp-liquidacion');
  }

  async exportar(formato: FormatoReporte, datos?: Record<string, unknown>): Promise<void> {
    const resultado = this.resultado();
    if (!datos && !resultado) return;
    await this.reportes.descargarEntorno('emp-liquidacion', formato, datos ?? { inp: { ...this.inp }, resultado });
  }

  calcular() {
    if (!this.inp.fechaIngreso || !this.inp.fechaRetiro) return;
    const inicio = new Date(this.inp.fechaIngreso);
    const fin = new Date(this.inp.fechaRetiro);
    const msDay = 86_400_000;
    const diasTrabajados = Math.max(0, Math.round((fin.getTime() - inicio.getTime()) / msDay));
    const anyosTrabajados = diasTrabajados / 365;
    const salario = +this.inp.salario || COLOMBIA_LABORAL.smmlv;

    const cesantias = Math.round((salario * diasTrabajados) / 360);
    const interesesCesantias = Math.round(cesantias * 0.12 * (diasTrabajados / 360));
    const primaCalculada = Math.round((salario * diasTrabajados) / 360);
    const prima = Math.max(0, primaCalculada - (+this.inp.primaPagada || 0));

    const diasVacPendientes = Math.max(
      0,
      Math.round((diasTrabajados * 15) / 365) - (+this.inp.vacacionesDisfrutadas || 0),
    );
    const vacaciones = Math.round((salario / 30) * diasVacPendientes);

    let indemnizacion = 0;
    if (this.inp.motivo === 'despido_sin_causa') {
      if (anyosTrabajados <= 1) {
        indemnizacion = Math.round((salario * 30) / 30);
      } else {
        indemnizacion = Math.round(salario + (salario * 20 * (anyosTrabajados - 1)) / 30);
      }
    }

    const total = cesantias + interesesCesantias + prima + vacaciones + indemnizacion;
    this.resultado.set({
      diasTrabajados,
      anyosTrabajados,
      cesantias,
      interesesCesantias,
      prima,
      vacaciones,
      indemnizacion,
      total,
    });
  }
}
