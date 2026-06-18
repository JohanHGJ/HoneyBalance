import { Injectable, computed, signal } from '@angular/core';

export interface TourStep {
  id: string;
  targetSelector: string;
  title: string;
  why: string;
  how: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  icon: string;
  completionEvent?: string;
}

const STEPS: TourStep[] = [
  {
    id: 'summary-cards',
    targetSelector: '[data-tour="summary-cards"]',
    title: 'Tu resumen financiero',
    why: 'Aquí ves en tiempo real cuánto tienes, cuánto ganaste y cuánto gastaste en el mes actual.',
    how: 'Estas tarjetas se actualizan automáticamente con cada movimiento que registres.',
    position: 'bottom',
    icon: 'chart-pie',
  },
  {
    id: 'add-movement',
    targetSelector: '[data-tour="nav-transactions"]',
    title: 'Registrar movimientos',
    why: 'Cada ingreso o gasto registrado se categoriza automáticamente y alimenta tu resumen.',
    how: 'Toca "Mis Gastos" para ir al registro. Monto, categoría y descripción. Menos de 10 segundos.',
    position: 'right',
    icon: 'plus',
    completionEvent: 'hb:movement-modal-opened',
  },
  {
    id: 'savings-goals',
    targetSelector: '[data-tour="savings-goals"]',
    title: 'Metas de ahorro',
    why: 'Las metas te ayudan a reservar dinero para objetivos concretos y hacen visible tu progreso.',
    how: 'Ve a "Ahorro" y toca "+ Nueva meta" para definir objetivo y plazo.',
    position: 'top',
    icon: 'target',
    completionEvent: 'hb:savings-modal-opened',
  },
  {
    id: 'entornos',
    targetSelector: '[data-tour="nav-entornos"]',
    title: 'Entornos Personales',
    why: 'Herramientas avanzadas: presupuesto 50/30/20, fondo de emergencia, deudas y más.',
    how: 'Haz clic aquí para explorar cada entorno. Cada uno da una perspectiva diferente de tu salud financiera.',
    position: 'right',
    icon: 'sparkles',
  },
];

@Injectable({ providedIn: 'root' })
export class TourService {
  readonly steps = STEPS;

  readonly showIntro = signal(false);
  readonly showDone  = signal(false);
  readonly currentStepIndex = signal(-1);

  readonly isActive    = computed(() => this.showIntro() || this.currentStepIndex() >= 0 || this.showDone());
  readonly currentStep = computed(() => STEPS[this.currentStepIndex()] ?? null);

  start(): void {
    if (localStorage.getItem('hb-v1-onboarded') === 'true') return;
    this.showIntro.set(true);
    document.dispatchEvent(new CustomEvent('hb:tour-started'));
  }

  comenzar(): void {
    this.showIntro.set(false);
    this.currentStepIndex.set(0);
  }

  next(): void {
    if (this.currentStepIndex() < STEPS.length - 1) {
      this.currentStepIndex.update(i => i + 1);
    } else {
      this.currentStepIndex.set(-1);
      this.showDone.set(true);
      localStorage.setItem('hb-v1-onboarded', 'true');
      document.dispatchEvent(new CustomEvent('hb:tour-ended'));
    }
  }

  prev(): void {
    if (this.currentStepIndex() > 0) this.currentStepIndex.update(i => i - 1);
  }

  end(completed = false): void {
    this.showIntro.set(false);
    this.showDone.set(false);
    this.currentStepIndex.set(-1);
    if (completed) localStorage.setItem('hb-v1-onboarded', 'true');
    document.dispatchEvent(new CustomEvent('hb:tour-ended'));
  }

  skipTour(): void { this.end(true); }

  restartTour(): void {
    localStorage.removeItem('hb-v1-onboarded');
    this.start();
  }
}
