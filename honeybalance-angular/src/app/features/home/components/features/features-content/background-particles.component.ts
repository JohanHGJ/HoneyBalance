import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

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
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <span
        *ngFor="let p of particles; trackBy: trackByIndex"
        class="particle"
        [style.left.%]="p.x"
        [style.top.%]="p.y"
        [style.width.px]="p.size"
        [style.height.px]="p.size"
        [style.animation-duration]="p.duration + 's'"
        [style.animation-delay]="p.delay + 's'"
      >
      </span>
    </div>
  `,
  styles: [
    `
      .particle {
        position: absolute;
        background: #f6c667;
        border-radius: 50%;
        animation: particleFloat ease-in-out infinite;
      }
      @keyframes particleFloat {
        0% {
          transform: translateY(0);
          opacity: 0.15;
        }
        50% {
          transform: translateY(-30px);
          opacity: 0.3;
        }
        100% {
          transform: translateY(0);
          opacity: 0.15;
        }
      }
    `,
  ],
})
export class BackgroundParticlesComponent implements OnInit {
  particles: Particle[] = [];

  ngOnInit(): void {
    this.particles = Array.from({ length: 20 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1,
      duration: Math.random() * 4 + 3,
      delay: Math.random() * 2,
    }));
  }

  trackByIndex(index: number): number {
    return index;
  }
}
