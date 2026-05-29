import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';

interface Particle {
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
}

@Component({
  selector: 'app-background-particles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      @for (p of particles; track $index) {
        <span
          class="particle"
          [style.left.%]="p.x"
          [style.top.%]="p.y"
          [style.width.px]="p.size"
          [style.height.px]="p.size"
          [style.animation-duration]="p.duration + 's'"
          [style.animation-delay]="p.delay + 's'"
        ></span>
      }
    </div>
  `,
  styles: [
    `
      :host { display: contents; }
      .particle {
        position: absolute;
        background: #f6c667;
        border-radius: 50%;
        will-change: transform, opacity;
        animation: particleFloat ease-in-out infinite;
        animation-play-state: paused;
      }
      :host.is-visible .particle {
        animation-play-state: running;
      }
      @keyframes particleFloat {
        0%   { transform: translateY(0);     opacity: 0.15; }
        50%  { transform: translateY(-30px); opacity: 0.3;  }
        100% { transform: translateY(0);     opacity: 0.15; }
      }
    `,
  ],
})
export class BackgroundParticlesComponent implements OnInit, AfterViewInit, OnDestroy {
  private host = inject(ElementRef<HTMLElement>);
  particles: Particle[] = [];
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    this.particles = Array.from({ length: 20 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1,
      duration: Math.random() * 4 + 3,
      delay: Math.random() * 2,
    }));
  }

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver(
      ([entry]) => {
        this.host.nativeElement.classList.toggle('is-visible', entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
