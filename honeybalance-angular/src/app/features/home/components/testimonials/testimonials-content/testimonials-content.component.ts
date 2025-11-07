import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StarRatingComponent } from '../star-rating/star-rating.component';
import { QuoteIconComponent } from '../quote-icon/quote-icon.component';
import { AnimateOnScrollDirective } from '../../../../../shared/directives/animate-on-scroll.directive';

interface Testimonial {
  rating: number;
  comment: string;
  name: string;
  business: string;
  avatar: string;
}

@Component({
  selector: 'app-testimonials-content',
  standalone: true,
  imports: [CommonModule, StarRatingComponent, QuoteIconComponent, AnimateOnScrollDirective],
  templateUrl: './testimonials-content.component.html',
  styleUrls: ['./testimonials-content.component.scss'],
})
export class TestimonialsContentComponent {
  testimonials: Testimonial[] = [
    {
      rating: 5,
      comment:
        'HoneyBalance transformó la manera en que llevo las cuentas de mi negocio. Ahora todo es más claro y organizado.',
      name: 'María González',
      business: 'Repostería casera',
      avatar: '🧁',
    },
    {
      rating: 5,
      comment:
        'Finalmente encontré una herramienta que no es complicada. Perfecta para emprendedores como yo.',
      name: 'Carlos Ruiz',
      business: 'Artesanías',
      avatar: '🎨',
    },
    {
      rating: 5,
      comment:
        'Me ayudó a tener control real sobre mis finanzas sin necesitar un contador. ¡Súper recomendado!',
      name: 'Ana Torres',
      business: 'Tienda online',
      avatar: '🛍️',
    },
  ];

  trackByIndex(index: number): number {
    return index;
  }

  // Generar array para las estrellas
  getStarsArray(rating: number): number[] {
    return Array(rating).fill(0);
  }
}
