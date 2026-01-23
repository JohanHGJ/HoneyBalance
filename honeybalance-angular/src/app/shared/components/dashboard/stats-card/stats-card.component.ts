import { Component, input, OnInit, signal, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserPreferencesService } from '../../../../core/services/user-preferences.service';

export interface StatsCardData {
  title: string;
  value: string;
  icon: string;
  trend?: number; // Porcentaje de cambio (positivo o negativo)
  color?: string; // Color personalizado para el card
}

@Component({
  selector: 'app-stats-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stats-card" [class.has-glow]="data().color">
      <!-- Decorative glow -->
      @if (data().color) {
        <div
          class="stats-card-glow"
          [style.background]="
            'radial-gradient(circle at top right, ' + data().color + '15, transparent)'
          "
        ></div>
      }

      <div class="stats-card-content">
        <!-- Icon -->
        <div class="stats-icon" [style.background-color]="data().color + '20'">
          <svg
            class="w-6 h-6"
            [style.color]="data().color || '#FFD8A9'"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              [attr.d]="getIconPath(data().icon)"
            ></path>
          </svg>
        </div>

        <!-- Content -->
        <div class="stats-content">
          <h3 class="stats-title">{{ data().title }}</h3>
          <p class="stats-value">{{ animatedValue() }}</p>

          <!-- Trend -->
          @if (data().trend !== undefined) {
            <div
              class="stats-trend"
              [class.positive]="data().trend! > 0"
              [class.negative]="data().trend! < 0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                @if (data().trend! > 0) {
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  ></path>
                } @else if (data().trend! < 0) {
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                  ></path>
                } @else {
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 12h14"
                  ></path>
                }
              </svg>
              <span>{{ data().trend! > 0 ? '+' : '' }}{{ data().trend }}%</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: './stats-card.component.scss',
})
export class StatsCardComponent implements OnInit {
  private prefs = inject(UserPreferencesService);

  data = input.required<StatsCardData>();
  animatedValue = signal<string>('$0');

  constructor() {
    // Effect que se ejecuta cuando cambia el valor
    effect(() => {
      const value = this.data().value;
      this.animateValue(value);
    });
  }

  ngOnInit(): void {
    this.animateValue(this.data().value);
  }

  private animateValue(targetValue: string): void {
    // Extraer el número del string (ej: "$1,234,567" -> 1234567)
    const numericValue = parseFloat(targetValue.replace(/[^0-9.-]/g, ''));

    if (isNaN(numericValue)) {
      this.animatedValue.set(targetValue);
      return;
    }

    const duration = 1200; // 1.2 segundos
    const steps = 60;
    const increment = numericValue / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current += increment;

      if (step >= steps) {
        clearInterval(timer);
        this.animatedValue.set(targetValue);
      } else {
        // Formatear usando el servicio de preferencias del usuario
        const formatted = this.prefs.formatCurrency(current);
        this.animatedValue.set(formatted);
      }
    }, duration / steps);
  }

  // Mapeo de iconos a paths SVG
  getIconPath(icon: string): string {
    const icons: Record<string, string> = {
      wallet:
        'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
      'trending-up': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
      'trending-down': 'M13 17h8m0 0V9m0 8l-8-8-4 4-6-6',
      'dollar-sign':
        'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      piggy:
        'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      chart:
        'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    };
    return icons[icon] || icons['wallet'];
  }
}
