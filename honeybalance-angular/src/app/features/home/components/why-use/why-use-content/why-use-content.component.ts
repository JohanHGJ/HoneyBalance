import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';

export interface Reason {
  icon: string;
  title: string;
  description: string;
  color: string;
}

@Component({
  selector: 'app-why-use-content',
  standalone: true,
  imports: [CommonModule, InViewportDirective, HbIconComponent],
  templateUrl: './why-use-content.component.html',
  styleUrls: ['./why-use-content.component.scss'],
})
export class WhyUseContentComponent {
  reasons: Reason[] = [
    {
      icon: 'zap',
      title: 'Fácil de usar',
      description:
        'Interfaz intuitiva diseñada para que cualquiera pueda usarla sin complicaciones.',
      color: '#FFD8A9',
    },
    {
      icon: 'dollar-sign',
      title: 'Totalmente gratis',
      description:
        'Sin costos ocultos, sin suscripciones. Acceso total a todas las funcionalidades.',
      color: '#F6C667',
    },
    {
      icon: 'smartphone',
      title: 'Vista desde cualquier dispositivo',
      description: 'Visita el sitio desde tu pc, móvil o tablet sin problemas.',
      color: '#C9D6A5',
    },
    {
      icon: 'heart',
      title: 'Diseño intutitivo',
      description: 'Pensado para emprendedores, sin tecnicismos ni procesos complicados.',
      color: '#EBA94E',
    },
  ];

  trackByIndex(index: number): number {
    return index;
  }
}
