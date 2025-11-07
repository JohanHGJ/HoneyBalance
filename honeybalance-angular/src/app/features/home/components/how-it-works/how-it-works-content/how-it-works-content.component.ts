import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StepIconComponent } from '../step-icon/step-icon.component';
import { AnimateOnScrollDirective } from '../../../../../shared/directives/animate-on-scroll.directive';

interface Step {
  step: string;
  icon: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-how-it-works-content',
  standalone: true,
  imports: [CommonModule, StepIconComponent, AnimateOnScrollDirective],
  templateUrl: './how-it-works-content.component.html',
  styleUrls: ['./how-it-works-content.component.scss'],
})
export class HowItWorksContentComponent {
  steps: Step[] = [
    {
      step: '01',
      icon: 'user-plus',
      title: 'Crea tu cuenta',
      description: 'Regístrate en segundos sin necesidad de tarjeta de crédito ni datos complejos.',
    },
    {
      step: '02',
      icon: 'pen-tool',
      title: 'Registra tus movimientos',
      description:
        'Añade ventas, gastos e inventario de forma rápida con nuestra interfaz intuitiva.',
    },
    {
      step: '03',
      icon: 'bar-chart-3',
      title: 'Visualiza tus resultados',
      description: 'Accede a reportes claros que te ayuden a tomar mejores decisiones de negocio.',
    },
  ];

  trackByIndex(index: number): number {
    return index;
  }

  isEven(index: number): boolean {
    return index % 2 === 0;
  }
}
