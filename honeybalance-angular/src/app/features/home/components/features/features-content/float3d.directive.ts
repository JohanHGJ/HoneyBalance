import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit } from '@angular/core';

@Directive({
  selector: '[appFloat3d]',
  standalone: true,
})
export class Float3dDirective implements OnInit, OnDestroy {
  @Input('appFloat3d') floatIndex = 0;

  private rafId = 0;
  private startTime = 0;

  constructor(
    private el: ElementRef<HTMLElement>,
    private zone: NgZone,
  ) {}

  ngOnInit(): void {
    this.startTime = Date.now();
    const host = this.el.nativeElement;
    host.style.transformStyle = 'preserve-3d';
    host.style.willChange = 'transform';

    this.zone.runOutsideAngular(() => this.tick());
  }

  private tick(): void {
    const t = (Date.now() - this.startTime) / 1000 + this.floatIndex * 0.5;
    const x = Math.sin(t) * 30;
    const y = Math.cos(t * 1.2) * 20;
    const rx = Math.sin(t * 0.8) * 10;
    const ry = Math.sin(t * 0.6) * 15;

    this.el.nativeElement.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;

    this.rafId = requestAnimationFrame(() => this.tick());
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
