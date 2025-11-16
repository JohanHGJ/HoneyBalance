import { Component, AfterViewInit, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StepIconComponent } from '../step-icon/step-icon.component';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';

interface Step {
  step: string;
  icon: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-how-it-works-content',
  standalone: true,
  imports: [CommonModule, StepIconComponent, InViewportDirective],
  templateUrl: './how-it-works-content.component.html',
  styleUrls: ['./how-it-works-content.component.scss'],
})
export class HowItWorksContentComponent implements AfterViewInit {
  private hostEl = inject(ElementRef<HTMLElement>);
  // Montaje perezoso por paso: sólo renderiza el paso cuando entra en viewport
  mounted: boolean[] = [];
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

  onTitleEntered(): void {
    // Título en viewport; no requiere montaje.
  }

  onStepSentinelEntered(index: number): void {
    if (!this.mounted[index]) {
      this.mounted[index] = true;
      // Asegurar referencia inmutable si fuera necesario para CD
      this.mounted = [...this.mounted];
    }
  }

  // Evita saltos al recargar estando cerca del footer y scrollear hacia arriba:
  // si la página inicia por debajo de esta sección, montamos todo de una vez
  ngAfterViewInit(): void {
    try {
      const y = window.scrollY || window.pageYOffset || 0;
      const el = this.hostEl.nativeElement;
      const section = el.closest('section');
      const sectionTop = (section as HTMLElement)?.getBoundingClientRect().top ?? el.getBoundingClientRect().top;
      const absSectionTop = y + sectionTop;

      // Umbral: si hemos cargado 300px por debajo del inicio de la sección, monta todo
      if (y > absSectionTop + 300) {
        this.mounted = this.steps.map(() => true);
      }
    } catch {
      // Silenciar en SSR/no-window context
    }
  }
}
