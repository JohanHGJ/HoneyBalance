import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <img
      [src]="logoSrc"
      alt="HoneyBalance Logo"
      [class]="className + ' logo-filter object-contain'"
      loading="eager"
      fetchpriority="high"
      decoding="async"
    />
  `,
  styles: [`
    .logo-filter {
      filter: brightness(0) saturate(100%) invert(85%) sepia(15%) saturate(800%) hue-rotate(330deg) brightness(105%) contrast(100%);
    }
  `],
})
export class LogoComponent {
  @Input() className: string = 'w-12 h-12';
  @Input() variant: 'auto' | 'light' | 'dark' = 'auto';

  logoSrc = '/logo-landing.webp';
}
