import { Directive, ElementRef, Input, OnDestroy, OnInit, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appInViewport]',
  standalone: true,
})
export class InViewportDirective implements OnInit, OnDestroy {
  @Input('appInViewportThreshold') threshold: number | number[] = 0.2;
  @Input('appInViewportOnce') once = true;
  @Input('appInViewportClass') inViewClass = 'in-view';

  private observer?: IntersectionObserver;
  private isInView = false;

  constructor(private el: ElementRef<HTMLElement>, private renderer: Renderer2) {}

  ngOnInit(): void {
    const opts: IntersectionObserverInit = {
      threshold: this.threshold as number | number[],
    };

    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (!this.isInView) {
            this.renderer.addClass(this.el.nativeElement, this.inViewClass);
            this.isInView = true;
          }
          if (this.once && this.observer) {
            this.observer.unobserve(this.el.nativeElement);
          }
        } else if (!this.once) {
          if (this.isInView) {
            this.renderer.removeClass(this.el.nativeElement, this.inViewClass);
            this.isInView = false;
          }
        }
      }
    }, opts);

    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
