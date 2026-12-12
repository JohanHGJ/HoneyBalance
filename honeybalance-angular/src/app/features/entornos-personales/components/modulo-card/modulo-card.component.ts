import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ModuloDef, ModuloClave } from '../../models/modulo-def.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-modulo-card',
  standalone: true,
  templateUrl: './modulo-card.component.html',
  styleUrl: './modulo-card.component.scss',
})
export class ModuloCardComponent {
  modulo = input.required<ModuloDef>();
  badge = input<number>(0);

  seleccionar = output<ModuloClave>();

  onSeleccionar(): void {
    if (this.modulo().activo) {
      this.seleccionar.emit(this.modulo().clave);
    }
  }

  /** SVG path data mapped by module clave */
  getIconPath(): string {
    const icons: Record<string, string> = {
      presupuesto:
        'M9 7h6m0 10v-3m-3 3h.01M9 17v-3m3 3h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
      'ahorro-meta':
        'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      deudas:
        'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
      'gastos-hormiga': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
      'fondo-emergencia':
        'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
      suscripciones:
        'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
      hipotecaria:
        'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
      pension:
        'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H11.5v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.87 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.65c.09 1.72 1.38 2.69 2.85 2.99V19h1.72v-1.69c1.53-.33 2.72-1.33 2.72-2.86 0-2.22-1.86-2.98-3.63-3.31z',
    };
    return icons[this.modulo().clave] || icons['presupuesto'] || '';
  }
}
