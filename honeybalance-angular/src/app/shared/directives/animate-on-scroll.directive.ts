import { Directive, ElementRef, OnInit, OnDestroy, Renderer2, Input } from '@angular/core';

/**
 * Directiva para activar animaciones Angular cuando el elemento entra en viewport
 * Usa IntersectionObserver para detectar visibilidad
 * Solo ejecuta la animación una vez
 */
@Directive({
  selector: '[appAnimateOnScroll]',
  standalone: true,
})
export class AnimateOnScrollDirective implements OnInit, OnDestroy {
  @Input() threshold = 0.2; // Porcentaje de visibilidad para activar (20% por defecto)
  @Input() animateOnce = true; // Solo animar una vez

  private observer?: IntersectionObserver;
  private hasAnimated = false;

  constructor(private elementRef: ElementRef, private renderer: Renderer2) {}

  ngOnInit(): void {
    // Ocultar inicialmente el elemento
    this.renderer.setStyle(this.elementRef.nativeElement, 'opacity', '0');

    // Crear IntersectionObserver
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && (!this.hasAnimated || !this.animateOnce)) {
            // Activar animación removiendo opacity
            this.renderer.setStyle(this.elementRef.nativeElement, 'opacity', '1');

            // Marcar como animado
            this.hasAnimated = true;

            // Si solo se anima una vez, dejar de observar
            if (this.animateOnce && this.observer) {
              this.observer.unobserve(entry.target);
            }
          }
        });
      },
      {
        threshold: this.threshold,
        rootMargin: '0px',
      }
    );

    // Comenzar a observar
    this.observer.observe(this.elementRef.nativeElement);
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
