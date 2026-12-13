import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

// El dibujo es el mismo de public/logo.svg (gota, panal de tres celdas y guion). Va en línea para que
// tome el color por CSS y no dependa de una descarga. El viewBox conserva el margen que tenía
// logo-landing.webp (144 px con el dibujo desplazado 16 px), así ocupa exactamente el mismo sitio.
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-logo',
  standalone: true,
  template: `
    <svg
      [attr.class]="className + ' logo-marca'"
      viewBox="-16 -16 144 144"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      role="img"
      aria-label="HoneyBalance Logo"
    >
      <path stroke-width="6" d="M56.3 8.3l13.3 16.4c7.8 9.65 23.3 24.15 23.3 44a36.6 36.6 0 0 1-73.2 0c0-19.85 15.5-34.35 23.3-44z" />
      <path stroke-width="4" d="M56.3 34.85l11.78 6.8v13.6l11.78 6.8v13.6l-11.78 6.8-11.78-6.8-11.78 6.8-11.78-6.8v-13.6l11.78-6.8v-13.6zM44.52 55.25l11.78 6.8 11.78-6.8M56.3 62.05v13.6" />
      <path stroke-width="6" d="M51.65 90.1h9.3" />
    </svg>
  `,
  styles: [`
    /* Mismo tono que daba el filtro CSS aplicado antes sobre la imagen. Quien lo aloja sobre un fondo claro define --hb-logo. */
    .logo-marca {
      color: var(--hb-logo, #ffdbba);
    }
  `],
})
export class LogoComponent {
  @Input() className: string = 'w-12 h-12';
  @Input() variant: 'auto' | 'light' | 'dark' = 'auto';
}
