import { Component, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigGastosHormiga } from '../../models/plantilla-config.model';
import { GASTOS_HORMIGA_PRESETS } from '../../constants/gastos-hormiga.presets';
import { IPC_ANUAL_REFERENCIA_DEFAULT } from '../../services/ipc.service';
import { CurrencyInputDirective } from '../../directives/currency-input.directive';

/** Palabras clave para preseleccionar presets segun el perfil de consumo elegido en el wizard. */
const KEYWORDS_POR_PERFIL: Record<string, string[]> = {
  oficina: ['café', 'almuerzo', 'transporte', 'parqueo'],
  remoto: ['domicilios', 'streaming', 'snacks', 'café'],
  estudiante: ['café', 'transporte', 'snacks', 'recargas'],
  viajero: ['transporte', 'parqueo', 'almuerzo', 'domicilios'],
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-gastos-hormiga',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent, CurrencyInputDirective],
  templateUrl: './wizard-gastos-hormiga.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardGastosHormigaComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  readonly ipcReferencia = IPC_ANUAL_REFERENCIA_DEFAULT;

  pasos: PasoStepper[] = [
    { etiqueta: 'Perfil de consumo' },
    { etiqueta: 'Presupuesto máximo' },
    { etiqueta: 'Análisis' },
  ];
  pasoActual = signal(0);

  perfil = signal<PlantillaConfigGastosHormiga['perfil']>('personalizado');
  presets = GASTOS_HORMIGA_PRESETS;
  presetsActivos = signal<string[]>([]);

  tieneLimite = signal(false);
  limiteMensual = signal<number | null>(null);
  tasaInversionDefault = signal(0);
  gastosCustomFijos = signal<PlantillaConfigGastosHormiga['gastosCustomFijos']>([]);

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigGastosHormiga>('gastos-hormiga');
    if (existente) {
      const c = existente.config;
      this.perfil.set(c.perfil);
      this.presetsActivos.set(c.presetsActivos);
      this.tieneLimite.set(c.limiteMensual !== null);
      this.limiteMensual.set(c.limiteMensual);
      this.tasaInversionDefault.set(c.tasaInversionDefault);
      this.gastosCustomFijos.set(c.gastosCustomFijos);
    }
  }

  elegirPerfil(perfil: PlantillaConfigGastosHormiga['perfil']): void {
    this.perfil.set(perfil);
    const keywords = KEYWORDS_POR_PERFIL[perfil] ?? [];
    this.presetsActivos.set(
      this.presets
        .filter((p) => keywords.some((k) => p.nombre.toLowerCase().includes(k)))
        .map((p) => p.nombre),
    );
  }

  togglePreset(nombre: string): void {
    this.presetsActivos.update((list) =>
      list.includes(nombre) ? list.filter((n) => n !== nombre) : [...list, nombre],
    );
  }

  agregarGastoCustom(): void {
    if (this.gastosCustomFijos().length >= 3) return;
    this.gastosCustomFijos.update((list) => [...list, { nombre: '', monto: 0, frecuencia: 1 }]);
  }

  actualizarGastoCustom(index: number, campo: 'nombre' | 'monto' | 'frecuencia', valor: string | number): void {
    this.gastosCustomFijos.update((list) =>
      list.map((g, i) => {
        if (i !== index) return g;
        if (campo === 'nombre') return { ...g, nombre: valor as string };
        const num = typeof valor === 'string' ? parseFloat(valor) || 0 : valor;
        return { ...g, [campo]: num };
      }),
    );
  }

  eliminarGastoCustom(index: number): void {
    this.gastosCustomFijos.update((list) => list.filter((_, i) => i !== index));
  }

  irAPaso(paso: number): void {
    this.pasoActual.set(paso);
  }

  siguiente(): void {
    if (this.pasoActual() < this.pasos.length - 1) this.pasoActual.update((p) => p + 1);
  }

  anterior(): void {
    if (this.pasoActual() > 0) this.pasoActual.update((p) => p - 1);
  }

  guardar(): void {
    const config: PlantillaConfigGastosHormiga = {
      perfil: this.perfil(),
      presetsActivos: this.presetsActivos(),
      limiteMensual: this.tieneLimite() ? this.limiteMensual() : null,
      tasaInversionDefault: this.tasaInversionDefault(),
      gastosCustomFijos: this.gastosCustomFijos().filter((g) => g.nombre.trim().length > 0),
    };
    this.plantillaSvc.guardar('gastos-hormiga', config);
    this.guardado.emit();
  }
}
