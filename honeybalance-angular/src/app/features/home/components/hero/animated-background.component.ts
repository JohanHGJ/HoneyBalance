import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
  color: string;
  pulseSpeed: number;
  pulseOffset: number;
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
  imports: [CommonModule],
  template: `
    <canvas
      #canvas
      class="fixed inset-0 w-full h-full pointer-events-none"
      style="opacity: 0.6; z-index: 0;"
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
  // Estandarización global: animación continua, sin depender del scroll/visibilidad
  private time = 0;
  private ctx?: CanvasRenderingContext2D | null;
  private zone =
    (window as any).ng && (window as any).ng.coreTokens?.NgZone
      ? (window as any).ng.coreTokens.NgZone
      : undefined;
  constructor(private ngZone: NgZone) {}

  // Configuración estandarizada (colores/intensidad/velocidad)
  private readonly COLORS = ['#F6C667', '#FFD8A9', '#EBA94E', '#FFF0DC'];
  private readonly PARTICLE_COUNT = 110; // restauramos densidad original
  private readonly LINE_COUNT = 10; // restauramos líneas
  private frameToggle = false;
  private gridCache: Map<string, Particle[]> = new Map();
  // Estado cursor y parallax
  private cursor = { x: 0, y: 0, active: false };
  private pointerNX = 0; // normalizado [-1,1]
  private pointerNY = 0; // normalizado [-1,1]
  private parallaxX = 0; // px
  private parallaxY = 0; // px
  private handlePointerMove = (e: PointerEvent) => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const nx = (e.clientX - cx) / cx;
    const ny = (e.clientY - cy) / cy;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    this.pointerNX = clamp(nx);
    this.pointerNY = clamp(ny);
    this.cursor.x = e.clientX;
    this.cursor.y = e.clientY;
    this.cursor.active = true;
  };
  private handlePointerLeave = () => {
    this.pointerNX = 0;
    this.pointerNY = 0;
    this.cursor.active = false;
  };

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');

    if (!this.ctx) return;

    this.resizeCanvas();
    window.addEventListener('resize', this.handleResize);

    this.initParticles();
    this.initDataLines();
    this.setupVisibilityObserver();
    // Listeners fuera de Angular para no disparar CD
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
      window.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    });
    this.animate();
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerleave', this.handlePointerLeave);
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
  }

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private resizeCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  private initParticles(): void {
    const canvas = this.canvasRef.nativeElement;
    const colors = this.COLORS;
    const clusterCount = 4;
    const clusterCenters: { x: number; y: number }[] = [];
    for (let c = 0; c < clusterCount; c++) {
      clusterCenters.push({
        x: Math.random() * canvas.width * 0.8 + canvas.width * 0.1,
        y: Math.random() * canvas.height * 0.6 + canvas.height * 0.2,
      });
    }
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      let clusterId: number | undefined;
      let x = Math.random() * canvas.width;
      let y = Math.random() * canvas.height;
      if (Math.random() < 0.3) {
        clusterId = Math.floor(Math.random() * clusterCount);
        const c = clusterCenters[clusterId];
        x = c.x + (Math.random() - 0.5) * 90;
        y = c.y + (Math.random() - 0.5) * 90;
      }
      this.particles.push({
        x,
        y,
        size: Math.random() * 4.2 + 1.5,
        speedX: (Math.random() - 0.5) * 1.6,
        speedY: (Math.random() - 0.5) * 1.6,
        opacity: Math.random() * 0.45 + 0.28,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.02 + 0.01,
        pulseOffset: Math.random() * Math.PI * 2,
        clusterId,
      });
    }
  }

  private initDataLines(): void {
    const canvas = this.canvasRef.nativeElement;
    const lineCount = this.LINE_COUNT;

    for (let i = 0; i < lineCount; i++) {
      this.dataLines.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        length: Math.random() * 100 + 50,
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.6 + 0.9,
        opacity: Math.random() * 0.25 + 0.1,
        width: Math.random() * 1.5 + 0.5,
      });
    }
  }

  // Flags de visibilidad y degradación / calidad adaptativa
  private isVisible = true; // se actualizará con IntersectionObserver
  private lowPower = false; // activado fuera de viewport/tab oculta
  private frameCounter = 0;
  private observer?: IntersectionObserver;
  private lastFrameTime = performance.now();
  private avgFrameMs = 16.6;
  private quality = {
    maxLinks: 8,
    aura: true,
    cursorLinks: true,
    lineGradient: true,
  };
  private adjustQuality() {
    // Si el promedio de frameMs sube, reducimos detalles; si baja, los recuperamos
    if (this.avgFrameMs > 26) {
      this.quality.maxLinks = Math.max(4, this.quality.maxLinks - 1);
      if (this.avgFrameMs > 32) {
        this.quality.cursorLinks = false;
        this.quality.aura = false;
      }
      if (this.avgFrameMs > 40) {
        this.quality.lineGradient = false;
      }
    } else if (this.avgFrameMs < 18) {
      // Mejoramos gradualmente
      this.quality.maxLinks = Math.min(10, this.quality.maxLinks + 1);
      this.quality.cursorLinks = true;
      this.quality.aura = true;
      this.quality.lineGradient = true;
    }
  }

  private setupVisibilityObserver() {
    const host = this.canvasRef.nativeElement.parentElement;
    if (!host || typeof IntersectionObserver === 'undefined') return;
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          this.isVisible = entry.isIntersecting;
          this.lowPower = !this.isVisible;
        });
      },
      { threshold: 0.1 },
    );
    this.observer.observe(host);
    document.addEventListener('visibilitychange', () => {
      this.lowPower = document.visibilityState !== 'visible';
    });
  }

  private animate = (): void => {
    const canvas = this.canvasRef.nativeElement;
    if (!canvas || !this.ctx) return;

    const now = performance.now();
    const dt = now - this.lastFrameTime;
    this.lastFrameTime = now;
    // Exponencial simple para promedio
    this.avgFrameMs = this.avgFrameMs * 0.9 + dt * 0.1;
    this.adjustQuality();
    this.time += 0.016;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Parallax suave: integramos hacia el objetivo
    const maxOffset = 16; // px
    const targetX = this.pointerNX * maxOffset;
    const targetY = this.pointerNY * maxOffset;
    const ease = 0.08;
    // Reducir parallax cálculo en modo lowPower
    const parallaxEase = this.lowPower ? ease * 0.3 : ease;
    this.parallaxX += (targetX - this.parallaxX) * parallaxEase;
    this.parallaxY += (targetY - this.parallaxY) * parallaxEase;
    this.ctx.save();
    this.ctx.translate(this.parallaxX, this.parallaxY);

    // Posible frame skipping para conexiones pesado
    this.frameCounter++;
    const skipHeavy = this.lowPower || this.frameCounter % 2 === 0;

    // Render data lines (menos frecuencia si lowPower)
    if (!skipHeavy) {
      this.dataLines.forEach((line) => {
        line.x += Math.cos(line.angle) * line.speed;
        line.y += Math.sin(line.angle) * line.speed;

        // Wrap around screen
        if (line.x > canvas.width + line.length) line.x = -line.length;
        if (line.x < -line.length) line.x = canvas.width + line.length;
        if (line.y > canvas.height + line.length) line.y = -line.length;
        if (line.y < -line.length) line.y = canvas.height + line.length;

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

    // Grid espacial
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

    // Render particles sin interacción cursor
    this.particles.forEach((particle) => {
      particle.x += particle.speedX;
      particle.y += particle.speedY;

      // Wrap around screen
      if (particle.x > canvas.width) particle.x = 0;
      if (particle.x < 0) particle.x = canvas.width;
      if (particle.y > canvas.height) particle.y = 0;
      if (particle.y < 0) particle.y = canvas.height;

      // Sin interacción de cursor: partículas autónomas

      const pulseOpacity =
        particle.opacity + Math.sin(this.time * particle.pulseSpeed + particle.pulseOffset) * 0.2;

      // Render glow effect for specific colors
      if (
        particle.color === '#F6C667' ||
        particle.color === '#FFD8A9' ||
        particle.color === '#EBA94E'
      ) {
        const gradient = this.ctx!.createRadialGradient(
          particle.x,
          particle.y,
          0,
          particle.x,
          particle.y,
          particle.size * 4.2,
        );
        gradient.addColorStop(
          0,
          `${particle.color}${Math.floor(pulseOpacity * 255)
            .toString(16)
            .padStart(2, '0')}`,
        );
        gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
        this.ctx!.beginPath();
        this.ctx!.arc(particle.x, particle.y, particle.size * 4.2, 0, Math.PI * 2);
        this.ctx!.fillStyle = gradient;
        this.ctx!.fill();
      }

      // Render particle
      this.ctx!.beginPath();
      this.ctx!.arc(particle.x, particle.y, particle.size * 1.05, 0, Math.PI * 2);
      this.ctx!.fillStyle = particle.color;
      this.ctx!.globalAlpha = pulseOpacity;
      this.ctx!.fill();

      // Draw connections entre partículas (optimizado)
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
                this.ctx!.strokeStyle = particle.color;
                this.ctx!.beginPath();
                this.ctx!.moveTo(particle.x, particle.y);
                this.ctx!.lineTo(other.x, other.y);
                this.ctx!.lineWidth = 0.55 + strength * 0.95;
                this.ctx!.globalAlpha = 0.23 + strength * 0.32;
                this.ctx!.stroke();
                links++;
                if (links >= maxLinks) break outerCells;
              }
            }
          }
        }
      }

      // Conexión al cursor (restaurada) si calidad lo permite
      if (this.cursor.active && this.quality.cursorLinks && !this.lowPower) {
        const dxCur = particle.x - this.cursor.x;
        const dyCur = particle.y - this.cursor.y;
        const dist2Cur = dxCur * dxCur + dyCur * dyCur;
        const cursorLinkRadius = 150;
        const cursorLinkRadius2 = cursorLinkRadius * cursorLinkRadius;
        if (dist2Cur < cursorLinkRadius2) {
          const strength = 1 - dist2Cur / cursorLinkRadius2;
          this.ctx!.beginPath();
          this.ctx!.moveTo(particle.x, particle.y);
          this.ctx!.lineTo(this.cursor.x, this.cursor.y);
          this.ctx!.strokeStyle = `rgba(255,216,169,${0.25 + strength * 0.35})`;
          this.ctx!.lineWidth = 0.7 + strength * 1.2;
          this.ctx!.globalAlpha = 1;
          this.ctx!.stroke();
        }
      }
    });

    // Aura al cursor (si activo y calidad suficiente)
    if (this.cursor.active && this.quality.aura && !this.lowPower) {
      const aura = this.ctx!.createRadialGradient(
        this.cursor.x,
        this.cursor.y,
        0,
        this.cursor.x,
        this.cursor.y,
        90,
      );
      aura.addColorStop(0, 'rgba(255,216,169,0.28)');
      aura.addColorStop(0.6, 'rgba(235,169,78,0.10)');
      aura.addColorStop(1, 'rgba(235,169,78,0)');
      this.ctx!.beginPath();
      this.ctx!.arc(this.cursor.x, this.cursor.y, 90, 0, Math.PI * 2);
      this.ctx!.fillStyle = aura;
      this.ctx!.fill();
    }

    this.ctx!.globalAlpha = 1;
    this.ctx.restore();
    this.animationFrameId = requestAnimationFrame(this.animate);
  };
}
