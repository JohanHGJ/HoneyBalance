import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  trigger,
  transition,
  style,
  animate,
} from '@angular/animations';

/* ── Types ── */
interface Step {
  id: string;
  title: string;
  text: string;
  action: string;
}

/* ── Steps data ── */
const STEPS: Step[] = [
  {
    id: 'intro',
    title: 'Bienvenido a HoneyBalance',
    text: 'Esta es una simulación rápida de cómo tomarías el control de tus finanzas en 30 segundos.',
    action: 'Iniciar Tour  \u2192',
  },
  {
    id: 'transaction',
    title: 'Registra un Gasto',
    text: 'Imagina que acabas de comprar un café. Regístralo para ver cómo afecta tu balance.',
    action: 'Registrar Gasto  \u2192',
  },
  {
    id: 'analysis',
    title: 'Análisis Instantáneo',
    text: 'HoneyBalance detectó un patrón. Has gastado $150.000 en café este mes.',
    action: 'Ver Sugerencia  \u2192',
  },
  {
    id: 'goal',
    title: 'Convierte Gastos en Metas',
    text: '¿Y si reducimos el café y ahorramos para ese viaje?',
    action: 'Crear Meta de Ahorro  \u2192',
  },
  {
    id: 'success',
    title: '¡Todo Listo!',
    text: 'Así de fácil es transformar tus hábitos.',
    action: 'Entrar a HoneyBalance  \u2192',
  },
];

/* ── Overlay & modal enter/leave (Angular animations only for mount/unmount) ── */
const overlayAnim = trigger('overlayAnim', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('250ms ease-out', style({ opacity: 1 })),
  ]),
  transition(':leave', [
    animate('180ms ease-in', style({ opacity: 0 })),
  ]),
]);

const modalAnim = trigger('modalAnim', [
  transition(':enter', [
    style({ transform: 'scale(0.92) translateY(12px)', opacity: 0 }),
    animate('250ms cubic-bezier(.2,.8,.2,1)', style({ transform: 'scale(1) translateY(0)', opacity: 1 })),
  ]),
  transition(':leave', [
    animate('180ms ease-in', style({ transform: 'scale(0.95) translateY(8px)', opacity: 0 })),
  ]),
]);

@Component({
  selector: 'app-interactive-demo',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [overlayAnim, modalAnim],
  template: `
    @if (isOpen) {
      <div
        @overlayAnim
        class="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-title"
      >
        <!-- Backdrop -->
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          (click)="onClose()"
        ></div>

        <!-- Modal — fixed max-width, never resizes -->
        <div
          @modalAnim
          class="demo-modal relative w-full max-w-[420px] bg-[#111] border border-white/10 rounded-2xl shadow-2xl z-10"
        >
          <!-- Header -->
          <div class="flex items-center justify-between px-6 pt-5 pb-3">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-[#f6c667] animate-pulse"></span>
              <span class="text-xs text-gray-400 font-mono tracking-wider">DEMO</span>
            </div>
            <button
              (click)="onClose()"
              aria-label="Cerrar demo"
              class="text-gray-500 hover:text-white transition-colors duration-150 p-1 -mr-1"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
              </svg>
            </button>
          </div>

          <!-- Content — FIXED height prevents layout shift -->
          <div class="demo-content-area relative overflow-hidden">

            <!-- All 5 steps layered; CSS opacity+transform for transitions -->
            @for (step of steps; track step.id; let i = $index) {
              <div
                class="demo-step"
                [class.demo-step--active]="i === currentStep"
                [class.demo-step--prev]="i < currentStep"
                [class.demo-step--next]="i > currentStep"
              >
                <!-- INTRO -->
                @if (i === 0) {
                  <h3 id="demo-title" class="text-[1.4rem] font-bold text-white mb-3 leading-snug">
                    {{ step.title }}
                  </h3>
                  <p class="text-gray-400 text-sm leading-relaxed">
                    {{ step.text }}
                  </p>
                }

                <!-- TRANSACTION -->
                @if (i === 1) {
                  <h3 class="text-[1.4rem] font-bold text-white mb-2 leading-snug">
                    {{ step.title }}
                  </h3>
                  <p class="text-gray-400 text-sm leading-relaxed mb-5">
                    {{ step.text }}
                  </p>
                  <div class="bg-[#1a1a1a] border border-white/10 rounded-xl p-4">
                    <div class="mb-3">
                      <span class="text-xs text-gray-500 block mb-1">Concepto</span>
                      <div class="flex items-center gap-2">
                        <span class="text-base">&#9749;</span>
                        <span class="text-white text-sm font-medium">Cappuccino Grande</span>
                      </div>
                    </div>
                    <div>
                      <span class="text-xs text-gray-500 block mb-1">Monto</span>
                      <span class="text-red-400 font-mono text-sm font-semibold">-$12.500</span>
                    </div>
                  </div>
                }

                <!-- ANALYSIS -->
                @if (i === 2) {
                  <h3 class="text-[1.4rem] font-bold text-white mb-2 leading-snug">
                    {{ step.title }}
                  </h3>
                  <p class="text-gray-400 text-sm leading-relaxed mb-5">
                    {{ step.text }}
                  </p>
                  <div class="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                    <div class="flex items-center gap-2 mb-3">
                      <svg class="w-4 h-4 text-blue-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>
                      </svg>
                      <span class="text-white text-sm font-medium">Esto representa el 5% de tus ingresos.</span>
                    </div>
                    <div class="w-full h-2 bg-blue-900/40 rounded-full overflow-hidden">
                      <div
                        class="demo-bar h-full bg-blue-500 rounded-full"
                        [style.width]="currentStep >= 2 ? '65%' : '0%'"
                      ></div>
                    </div>
                  </div>
                }

                <!-- GOAL -->
                @if (i === 3) {
                  <h3 class="text-[1.4rem] font-bold text-white mb-2 leading-snug">
                    {{ step.title }}
                  </h3>
                  <p class="text-gray-400 text-sm leading-relaxed mb-5">
                    {{ step.text }}
                  </p>
                  <div class="bg-[#1a1a1a] border border-white/10 rounded-xl p-5 flex flex-col items-center text-center">
                    <div class="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mb-3">
                      <svg class="w-6 h-6 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-0.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2z"/>
                        <path d="M2 9.1C3 6.6 5 5 8 4"/>
                      </svg>
                    </div>
                    <span class="text-white font-semibold text-sm mb-1">Viaje a Europa</span>
                    <span class="text-green-400 text-xs italic">Ahorrar $40.000 / mes</span>
                  </div>
                }

                <!-- SUCCESS -->
                @if (i === 4) {
                  <h3 class="text-[1.4rem] font-bold text-white mb-2 leading-snug">
                    {{ step.title }}
                  </h3>
                  <p class="text-gray-400 text-sm leading-relaxed mb-6">
                    {{ step.text }}
                  </p>
                  <div class="flex justify-center">
                    <div
                      class="w-16 h-16 rounded-full bg-[#f6c667] flex items-center justify-center"
                      [class.scale-animate]="currentStep === 4"
                    >
                      <svg class="w-8 h-8 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="px-6 pb-5 pt-4">
            <button
              (click)="handleNext()"
              class="w-full py-3 rounded-xl bg-[#f6c667] text-black font-semibold text-sm tracking-wide hover:bg-[#eba94e] active:scale-[0.98] transition-all duration-150 shadow-lg shadow-[#f6c667]/20"
            >
              {{ steps[currentStep].action }}
            </button>

            <!-- Progress dots -->
            <div class="flex items-center justify-center gap-1.5 mt-4">
              @for (step of steps; track step.id; let i = $index) {
                <div
                  class="h-1 rounded-full transition-all duration-300 ease-out"
                  [class]="'h-1 rounded-full transition-all duration-300 ease-out ' + (i <= currentStep ? 'bg-[#f6c667]' : 'bg-[#333]')"
                  [style.width]="i === currentStep ? '28px' : '8px'"
                ></div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }

    .demo-modal {
      will-change: transform, opacity;
    }

    /* ─── Fixed-height content area ─── */
    .demo-content-area {
      height: 300px;
      position: relative;
    }

    /* ─── Step layers ─── */
    .demo-step {
      position: absolute;
      inset: 0;
      padding: 0 24px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      opacity: 0;
      transform: translateX(16px);
      pointer-events: none;
      transition: opacity 200ms ease, transform 200ms ease;
      will-change: opacity, transform;
    }

    .demo-step--active {
      opacity: 1;
      transform: translateX(0);
      pointer-events: auto;
      z-index: 1;
    }

    .demo-step--prev {
      opacity: 0;
      transform: translateX(-16px);
    }

    .demo-step--next {
      opacity: 0;
      transform: translateX(16px);
    }

    /* ─── Animated bar ─── */
    .demo-bar {
      transition: width 600ms cubic-bezier(.4,0,.2,1);
    }

    /* ─── Checkmark bounce ─── */
    .scale-animate {
      animation: scaleIn 350ms cubic-bezier(.34,1.56,.64,1) forwards;
    }

    @keyframes scaleIn {
      0%   { transform: scale(0); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
  `],
})
export class InteractiveDemoComponent implements OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();

  readonly steps = STEPS;
  currentStep = 0;

  private animFrame?: number;

  @HostListener('document:keydown.escape')
  onEscKey(): void {
    if (this.isOpen) this.onClose();
  }

  constructor(private cd: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      this.currentStep = 0;
    }
  }

  handleNext(): void {
    if (this.currentStep < STEPS.length - 1) {
      this.currentStep++;
      this.cd.markForCheck();
    } else {
      this.onClose();
    }
  }

  onClose(): void {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.close.emit();
  }

  ngOnDestroy(): void {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
  }
}
