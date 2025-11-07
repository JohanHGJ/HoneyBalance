import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonComponent } from '../../../../../shared/components/button/button.component';
import { AnimateOnScrollDirective } from '../../../../../shared/directives/animate-on-scroll.directive';

@Component({
  selector: 'app-cta-section-content',
  standalone: true,
  imports: [CommonModule, ButtonComponent, AnimateOnScrollDirective],
  templateUrl: './cta-section-content.component.html',
  styleUrls: ['./cta-section-content.component.scss'],
})
export class CtaSectionContentComponent {
  @Output() registerClick = new EventEmitter<void>();

  benefits: string[] = [
    'Gratis para siempre',
    'Sin tarjeta de crédito',
    'Soporte en español',
    'Configura en minutos',
  ];

  onRegisterClick(): void {
    this.registerClick.emit();
  }

  trackByIndex(index: number): number {
    return index;
  }
}
