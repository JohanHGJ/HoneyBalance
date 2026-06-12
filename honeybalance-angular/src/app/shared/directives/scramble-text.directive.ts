import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz@#$!&%*+=';

@Directive({
  selector: '[appScrambleText]',
  standalone: true,
})
export class ScrambleTextDirective implements OnInit, OnDestroy {
  @Input('appScrambleText') text = '';
  @Input() scrambleDuration = 1600;
  @Input() scrambleDelay = 200;

  private el = inject(ElementRef<HTMLElement>);
  private rafId?: number;
  private timeoutId?: ReturnType<typeof setTimeout>;
  private observer?: IntersectionObserver;
  private triggered = false;

  ngOnInit(): void {
    this.el.nativeElement.textContent = this.text;

    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !this.triggered) {
          this.triggered = true;
          this.observer?.disconnect();
          this.timeoutId = setTimeout(() => this.startScramble(), this.scrambleDelay);
        }
      },
      { threshold: 0.4 },
    );
    this.observer.observe(this.el.nativeElement);
  }

  private startScramble(): void {
    const final = this.text;
    const total = final.length;
    let start: number | null = null;

    const tick = (ts: number): void => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / this.scrambleDuration, 1);
      const locked = Math.floor(progress * total);

      let out = '';
      for (let i = 0; i < total; i++) {
        if (final[i] === ' ') out += ' ';
        else if (i < locked) out += final[i];
        else out += CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      this.el.nativeElement.textContent = out;

      if (progress < 1) this.rafId = requestAnimationFrame(tick);
      else this.el.nativeElement.textContent = final;
    };

    this.rafId = requestAnimationFrame(tick);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.timeoutId) clearTimeout(this.timeoutId);
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }
}
