import { Component, computed, inject, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StepperComponent, PasoStepper } from '../../components/stepper/stepper.component';
import { PlantillaPersonalizadaService } from '../../services/plantilla-personalizada.service';
import { PlantillaConfigSuscripciones } from '../../models/plantilla-config.model';
import { MonedaSuscripcion } from '../../models/suscripcion.model';
import { SUSCRIPCIONES_PRESETS } from '../../constants/suscripciones.presets';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-wizard-suscripciones',
  standalone: true,
  imports: [CommonModule, FormsModule, StepperComponent],
  templateUrl: './wizard-suscripciones.component.html',
  styleUrl: '../wizard-shared.scss',
})
export class WizardSuscripcionesComponent {
  private plantillaSvc = inject(PlantillaPersonalizadaService);

  guardado = output<void>();
  cancelado = output<void>();

  pasos: PasoStepper[] = [
    { etiqueta: 'Categorías' },
    { etiqueta: 'Alertas y moneda' },
    { etiqueta: 'Suscripciones fijas' },
  ];
  pasoActual = signal(0);

  categorias = [
    'Streaming', 'Música', 'Productividad', 'IA', 'Diseño', 'Educación', 'Gaming', 'Almacenamiento', 'Salud', 'Otro',
  ];
  categoriasVisibles = signal<string[]>([]);

  umbralAlertaPorcentaje = signal(15);
  monedaDefault = signal<MonedaSuscripcion>('COP');

  presets = SUSCRIPCIONES_PRESETS;
  presetsFiltrados = computed(() => {
    const cats = this.categoriasVisibles();
    if (cats.length === 0) return this.presets;
    return this.presets.filter((p) => cats.includes(p.categoria));
  });

  suscripcionesFijas = signal<PlantillaConfigSuscripciones['suscripcionesFijas']>([]);

  constructor() {
    const existente = this.plantillaSvc.obtener<PlantillaConfigSuscripciones>('suscripciones');
    if (existente) {
      const c = existente.config;
      this.categoriasVisibles.set(c.categoriasVisibles);
      this.umbralAlertaPorcentaje.set(c.umbralAlertaPorcentaje);
      this.monedaDefault.set(c.monedaDefault);
      this.suscripcionesFijas.set(c.suscripcionesFijas);
    }
  }

  toggleCategoria(cat: string): void {
    this.categoriasVisibles.update((cats) =>
      cats.includes(cat) ? cats.filter((c) => c !== cat) : [...cats, cat],
    );
  }

  estaAgregada(nombre: string): boolean {
    return this.suscripcionesFijas().some((s) => s.nombre === nombre);
  }

  toggleSuscripcionFija(preset: (typeof SUSCRIPCIONES_PRESETS)[number]): void {
    if (this.estaAgregada(preset.nombre)) {
      this.suscripcionesFijas.update((list) => list.filter((s) => s.nombre !== preset.nombre));
      return;
    }
    this.suscripcionesFijas.update((list) => [
      ...list,
      {
        nombre: preset.nombre,
        monto: preset.monto,
        frecuencia: preset.frecuencia,
        categoria: preset.categoria,
        moneda: this.monedaDefault(),
      },
    ]);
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
    const config: PlantillaConfigSuscripciones = {
      categoriasVisibles: this.categoriasVisibles(),
      umbralAlertaPorcentaje: this.umbralAlertaPorcentaje(),
      monedaDefault: this.monedaDefault(),
      suscripcionesFijas: this.suscripcionesFijas(),
    };
    this.plantillaSvc.guardar('suscripciones', config);
    this.guardado.emit();
  }
}
