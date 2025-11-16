import { Directive, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appInViewport]',
  standalone: true,
})
export class InViewportDirective implements OnInit, OnDestroy {
  @Input('appInViewportThreshold') threshold: number | number[] = 0.2;
  @Input('appInViewportOnce') once = true;
  @Input('appInViewportClass') inViewClass = 'in-view';
  @Input('appInViewportRootMargin') rootMargin?: string;
  @Output('appInViewportEntered') entered = new EventEmitter<IntersectionObserverEntry>();
  @Output('appInViewportExited') exited = new EventEmitter<IntersectionObserverEntry>();

  private observer?: IntersectionObserver;
  private isInView = false;

  constructor(private el: ElementRef<HTMLElement>, private renderer: Renderer2) {}

  ngOnInit(): void {
    const opts: IntersectionObserverInit = {
      threshold: this.threshold as number | number[],
      rootMargin: this.rootMargin,
    };

    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (!this.isInView) {
            this.renderer.addClass(this.el.nativeElement, this.inViewClass);
            this.isInView = true;
          }
          this.entered.emit(entry);
          if (this.once && this.observer) {
            this.observer.unobserve(this.el.nativeElement);
          }
        } else if (!this.once) {
          if (this.isInView) {
            this.renderer.removeClass(this.el.nativeElement, this.inViewClass);
            this.isInView = false;
          }
          this.exited.emit(entry);
        }
      }
    }, opts);

    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
