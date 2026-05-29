import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  AfterViewInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  /** Transient cursor-repulsion velocity — decays to zero when cursor leaves */
  vx: number;
  vy: number;
  opacity: number;
  color: string;
  pulseSpeed: number;
  pulseOffset: number;
  /** 0–1 phase driving the smooth connection pulse cycle */
  connPhase: number;
  clusterId?: number;
}

interface DataLine {
  x: number;
  y: number;
  length: number;
  angle: number;
  speed: number;
  opacity: number;
  width: number;
}

@Component({
  selector: 'app-animated-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <canvas
      #canvas
      class="absolute inset-0 w-full h-full pointer-events-none"
      style="z-index: 0;"
    ></canvas>
  `,
  styles: [
    `
      :host {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
      }
    `,
  ],
})
export class AnimatedBackgroundComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private particles: Particle[] = [];
  private dataLines: DataLine[] = [];
  private animationFrameId?: number;
  private isAnimating = false;
  private time = 0;
  private ctx?: CanvasRenderingContext2D | null;
  private dpr = 1;
  private vpWidth = 0;
  private vpHeight = 0;
  private isTabVisible = typeof document !== 'undefined' ? document.visibilityState === 'visible' : false;
  private isMobile = false;
  private readonly BG_COLOR = 'rgb(10, 10, 10)';

  // ── Cursor repulsion ────────────────────────────────────────────────────────
  private mouseX = -9999;
  private mouseY = -9999;
  private readonly CURSOR_RADIUS = 170;
  private readonly CURSOR_RADIUS_SQ = this.CURSOR_RADIUS * this.CURSOR_RADIUS;
  private readonly CURSOR_FORCE = 0.56;
  private readonly CURSOR_DECAY = 0.92;
  private readonly MAX_CURSOR_SPEED = 1.4;
  private readonly MAX_TOTAL_SPEED = 2.6;
  private readonly MAX_TOTAL_SPEED_SQ = this.MAX_TOTAL_SPEED * this.MAX_TOTAL_SPEED;
  private readonly CURSOR_EPS = 0.001;

  constructor(private ngZone: NgZone) {}

  private readonly COLORS = ['#F6C667', '#FFD8A9', '#EBA94E', '#FFF0DC'];
  private readonly MAX_DPR = 1.5;
  private frameToggle = false;
  private gridCache: Map<string, Particle[]> = new Map();
  // Adaptive counts — mobile check happens before init
  private PARTICLE_COUNT = 110;
  private LINE_COUNT = 9;

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;

    // Detect mobile via pointer/hover (more reliable than hardwareConcurrency)
    this.isMobile = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    this.PARTICLE_COUNT = this.isMobile ? 58 : 110;
    this.LINE_COUNT = this.isMobile ? 4 : 9;

    this.resizeCanvas();

    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('resize', this.handleResize);
      if (!this.isMobile) {
        window.addEventListener('mousemove', this.handleMouseMove);
      }
    });

    this.initParticles();
    this.initDataLines();
    this.setupVisibilityObserver();
    this.updateAnimationState();
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    if (!this.isMobile) {
      window.removeEventListener('mousemove', this.handleMouseMove);
    }
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.stopAnimation();
  }

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private handleMouseMove = (e: MouseEvent): void => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
  };

  private resizeCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.0 : this.MAX_DPR);
    this.vpWidth = window.innerWidth;
    this.vpHeight = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(this.vpWidth * this.dpr));
    canvas.height = Math.max(1, Math.floor(this.vpHeight * this.dpr));
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  private initParticles(): void {
    const { vpWidth: width, vpHeight: height } = this;
    const colors = this.COLORS;
    const clusterCount = 4;
    const clusterCenters: { x: number; y: number }[] = [];
    for (let c = 0; c < clusterCount; c++) {
      clusterCenters.push({
        x: Math.random() * width * 0.8 + width * 0.1,
        y: Math.random() * height * 0.6 + height * 0.2,
      });
    }
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      let clusterId: number | undefined;
      let x = Math.random() * width;
      let y = Math.random() * height;
      if (Math.random() < 0.3) {
        clusterId = Math.floor(Math.random() * clusterCount);
        const c = clusterCenters[clusterId];
        x = c.x + (Math.random() - 0.5) * 90;
        y = c.y + (Math.random() - 0.5) * 90;
      }
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: Math.random() * 4.2 + 1.5,
        speedX: (Math.random() - 0.5) * 1.6,
        speedY: (Math.random() - 0.5) * 1.6,
        opacity: Math.random() * 0.35 + 0.18,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.02 + 0.01,
        pulseOffset: Math.random() * Math.PI * 2,
        connPhase: Math.random(),
        clusterId,
      });
    }
  }

  private initDataLines(): void {
    const { vpWidth: width, vpHeight: height } = this;
    for (let i = 0; i < this.LINE_COUNT; i++) {
      this.dataLines.push({
        x: Math.random() * width,
        y: Math.random() * height,
        length: Math.random() * 100 + 50,
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.6 + 0.9,
        opacity: Math.random() * 0.25 + 0.1,
        width: Math.random() * 1.5 + 0.5,
      });
    }
  }

  // ── Adaptive quality ────────────────────────────────────────────────────────
  private frameCounter = 0;
  private lastFrameTime = performance.now();
  private avgFrameMs = 16.6;
  private quality = { maxLinks: 8, lineGradient: true };

  /** Returns 0–1 envelope for smooth connection pulse (2.5s cycle). */
  private connectionWave(phase: number): number {
    if (phase < 0.35) return phase / 0.35;        // fade in  ~0.875s
    if (phase < 0.55) return 1.0;                  // hold     ~0.5s
    if (phase < 0.80) return 1.0 - (phase - 0.55) / 0.25; // fade out ~0.625s
    return 0.0;                                    // dark     ~0.5s
  }

  private adjustQuality(): void {
    if (this.avgFrameMs > 26) {
      this.quality.maxLinks = Math.max(4, this.quality.maxLinks - 1);
      if (this.avgFrameMs > 40) this.quality.lineGradient = false;
    } else if (this.avgFrameMs < 18) {
      this.quality.maxLinks = Math.min(10, this.quality.maxLinks + 1);
      this.quality.lineGradient = true;
    }
  }

  // ── Visibility (tab only — fixed element is always in viewport) ────────────
  private setupVisibilityObserver(): void {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleVisibilityChange = (): void => {
    this.isTabVisible = document.visibilityState === 'visible';
    this.updateAnimationState();
  };

  private updateAnimationState = (): void => {
    if (this.isTabVisible) {
      this.startAnimation();
    } else {
      this.stopAnimation();
    }
  };

  private startAnimation(): void {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this.lastFrameTime = performance.now();
    this.ngZone.runOutsideAngular(() => {
      this.animationFrameId = requestAnimationFrame(this.animate);
    });
  }

  private stopAnimation(): void {
    this.isAnimating = false;
    if (this.animationFrameId !== undefined) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = undefined;
    }
  }

  private animate = (): void => {
    const canvas = this.canvasRef.nativeElement;
    if (!canvas || !this.ctx || !this.isAnimating) return;
    const width = this.vpWidth;
    const height = this.vpHeight;

    const now = performance.now();
    const dt = now - this.lastFrameTime;
    this.lastFrameTime = now;
    this.avgFrameMs = this.avgFrameMs * 0.9 + dt * 0.1;
    this.adjustQuality();
    this.time += 0.016;

    this.ctx.fillStyle = this.BG_COLOR;
    this.ctx.fillRect(0, 0, width, height);

    this.frameCounter++;
    const skipHeavy = this.frameCounter % 2 === 0;

    // ── Data lines (every other frame) ────────────────────────────────────────
    if (!skipHeavy) {
      this.dataLines.forEach((line) => {
        line.x += Math.cos(line.angle) * line.speed;
        line.y += Math.sin(line.angle) * line.speed;

        if (line.x > width + line.length) line.x = -line.length;
        if (line.x < -line.length) line.x = width + line.length;
        if (line.y > height + line.length) line.y = -line.length;
        if (line.y < -line.length) line.y = height + line.length;

        let strokeStyle: CanvasGradient | string;
        if (this.quality.lineGradient) {
          const gradient = this.ctx!.createLinearGradient(
            line.x,
            line.y,
            line.x + Math.cos(line.angle) * line.length,
            line.y + Math.sin(line.angle) * line.length,
          );
          gradient.addColorStop(0, 'rgba(246, 198, 103, 0)');
          gradient.addColorStop(0.5, `rgba(246, 198, 103, ${line.opacity})`);
          gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
          strokeStyle = gradient;
        } else {
          strokeStyle = `rgba(246,198,103,${line.opacity})`;
        }
        this.ctx!.beginPath();
        this.ctx!.moveTo(line.x, line.y);
        this.ctx!.lineTo(
          line.x + Math.cos(line.angle) * line.length,
          line.y + Math.sin(line.angle) * line.length,
        );
        this.ctx!.strokeStyle = strokeStyle;
        this.ctx!.lineWidth = line.width;
        this.ctx!.stroke();
      });
    }

    // ── Spatial grid (alternating frames) ────────────────────────────────────
    const cellSize = 200;
    if (this.frameToggle) {
      this.gridCache = new Map();
      for (const p of this.particles) {
        const cx = Math.floor(p.x / cellSize);
        const cy = Math.floor(p.y / cellSize);
        const key = `${cx},${cy}`;
        if (!this.gridCache.has(key)) this.gridCache.set(key, []);
        this.gridCache.get(key)!.push(p);
      }
    }
    this.frameToggle = !this.frameToggle;

    const isMobile = this.isMobile;
    const mx = this.mouseX;
    const my = this.mouseY;
    const rSq = this.CURSOR_RADIUS_SQ;
    const force = this.CURSOR_FORCE;
    const decay = this.CURSOR_DECAY;
    const maxSpd = this.MAX_CURSOR_SPEED;
    const maxTotalSq = this.MAX_TOTAL_SPEED_SQ;
    const maxTotal = this.MAX_TOTAL_SPEED;
    const eps = this.CURSOR_EPS;

    this.particles.forEach((particle) => {
      if (!isMobile) {
        // ── Cursor repulsion ─────────────────────────────────────────────────
        const cdx = particle.x - mx;
        const cdy = particle.y - my;
        const cDist2 = cdx * cdx + cdy * cdy;
        if (cDist2 < rSq && cDist2 > 0) {
          const cDist = Math.sqrt(cDist2);
          const f = (1 - cDist / this.CURSOR_RADIUS) * force;
          particle.vx += (cdx / cDist) * f;
          particle.vy += (cdy / cDist) * f;
        }

        // Decay and clamp cursor influence
        if (Math.abs(particle.vx) > eps || Math.abs(particle.vy) > eps) {
          particle.vx *= decay;
          particle.vy *= decay;
          if (Math.abs(particle.vx) < eps) particle.vx = 0;
          if (Math.abs(particle.vy) < eps) particle.vy = 0;
          if (particle.vx > maxSpd) particle.vx = maxSpd;
          else if (particle.vx < -maxSpd) particle.vx = -maxSpd;
          if (particle.vy > maxSpd) particle.vy = maxSpd;
          else if (particle.vy < -maxSpd) particle.vy = -maxSpd;
        }

        // Move: base autonomous speed + cursor influence, capped at MAX_TOTAL_SPEED
        const totalDx = particle.speedX + particle.vx;
        const totalDy = particle.speedY + particle.vy;
        const totalSpd2 = totalDx * totalDx + totalDy * totalDy;
        if (totalSpd2 > maxTotalSq) {
          const scale = maxTotal / Math.sqrt(totalSpd2);
          particle.x += totalDx * scale;
          particle.y += totalDy * scale;
        } else {
          particle.x += totalDx;
          particle.y += totalDy;
        }
      } else {
        // Mobile: autonomous movement only, no cursor or speed cap
        particle.x += particle.speedX;
        particle.y += particle.speedY;
      }

      // Wrap around viewport
      if (particle.x > width) particle.x = 0;
      if (particle.x < 0) particle.x = width;
      if (particle.y > height) particle.y = 0;
      if (particle.y < 0) particle.y = height;

      // Advance connection phase: full cycle ~2.5s at 60fps
      particle.connPhase = (particle.connPhase + 0.0064) % 1;

      const pulseOpacity =
        particle.opacity + Math.sin(this.time * particle.pulseSpeed + particle.pulseOffset) * 0.1;

      // Radial glow — desktop only (createRadialGradient is expensive on mobile GPUs)
      if (
        !isMobile &&
        (particle.color === '#F6C667' ||
          particle.color === '#FFD8A9' ||
          particle.color === '#EBA94E')
      ) {
        const gradient = this.ctx!.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size * 3.5,
        );
        gradient.addColorStop(
          0,
          `${particle.color}${Math.floor(pulseOpacity * 200).toString(16).padStart(2, '0')}`,
        );
        gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
        this.ctx!.beginPath();
        this.ctx!.arc(particle.x, particle.y, particle.size * 2.8, 0, Math.PI * 2);
        this.ctx!.fillStyle = gradient;
        this.ctx!.fill();
      }

      // Particle dot
      this.ctx!.beginPath();
      this.ctx!.arc(particle.x, particle.y, particle.size * 1.05, 0, Math.PI * 2);
      this.ctx!.fillStyle = particle.color;
      this.ctx!.globalAlpha = pulseOpacity;
      this.ctx!.fill();

      // Connections (every other frame)
      if (!skipHeavy) {
        const cx = Math.floor(particle.x / cellSize);
        const cy = Math.floor(particle.y / cellSize);
        const maxLinks = this.quality.maxLinks;
        let links = 0;
        outerCells: for (let gx = cx - 1; gx <= cx + 1; gx++) {
          for (let gy = cy - 1; gy <= cy + 1; gy++) {
            const key = `${gx},${gy}`;
            const cellParticles = this.gridCache.get(key);
            if (!cellParticles) continue;
            for (const other of cellParticles) {
              if (other === particle) continue;
              const dx = particle.x - other.x;
              const dy = particle.y - other.y;
              const dist2 = dx * dx + dy * dy;
              const maxDist =
                particle.clusterId !== undefined && other.clusterId === particle.clusterId
                  ? 150
                  : 120;
              const maxDist2 = maxDist * maxDist;
              if (dist2 < maxDist2) {
                const strength = 1 - dist2 / maxDist2;
                const wave = (this.connectionWave(particle.connPhase) + this.connectionWave(other.connPhase)) * 0.5;
                if (wave <= 0) { links++; if (links >= maxLinks) break outerCells; continue; }
                this.ctx!.strokeStyle = particle.color;
                this.ctx!.beginPath();
                this.ctx!.moveTo(particle.x, particle.y);
                this.ctx!.lineTo(other.x, other.y);
                this.ctx!.lineWidth = 0.5 + strength * 0.7;
                this.ctx!.globalAlpha = (0.13 + strength * 0.25) * wave;
                this.ctx!.stroke();
                links++;
                if (links >= maxLinks) break outerCells;
              }
            }
          }
        }
      }
    });

    this.ctx!.globalAlpha = 1;
    if (!this.isAnimating) return;
    this.animationFrameId = requestAnimationFrame(this.animate);
  };
}
