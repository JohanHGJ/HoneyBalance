import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';

export interface Feature {
  icon: string;
  title: string;
  description: string;
  color: string;
}

@Component({
  selector: 'app-features-content',
  standalone: true,
  imports: [CommonModule, InViewportDirective, IconComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './features-content.component.html',
  styleUrls: ['./features-content.component.scss'],
})
export class FeaturesContentComponent {
  features: Feature[] = [
    {
      icon: 'trending-up',
      title: 'Control de ventas',
      description: 'Registra y visualiza tus ventas diarias de forma simple y rápida.',
      color: '#FFD8A9',
    },
    {
      icon: 'receipt',
      title: 'Registro de gastos',
      description: 'Mantén un seguimiento claro de todos tus gastos operativos.',
      color: '#C9D6A5',
    },
    {
      icon: 'package',
      title: 'Gestión de inventario',
      description: 'Control básico y efectivo de tu stock y productos.',
      color: '#EBA94E',
    },
  ];

  // Función para obtener el índice (útil para animaciones)
  trackByIndex(index: number): number {
    return index;
  }
}
