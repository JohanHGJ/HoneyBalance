import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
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
      class="absolute inset-0 w-full h-full pointer-events-none"
      style="opacity: 0.7"
    ></canvas>
  `,
})
export class AnimatedBackgroundComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private particles: Particle[] = [];
  private dataLines: DataLine[] = [];
  private animationFrameId?: number;
  private scrollOffset = 0;
  private time = 0;
  private ctx?: CanvasRenderingContext2D | null;

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');

    if (!this.ctx) return;

    this.resizeCanvas();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('scroll', this.handleScroll);

    this.initParticles();
    this.initDataLines();
    this.animate();
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('scroll', this.handleScroll);
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private handleScroll = (): void => {
    this.scrollOffset = window.scrollY * 0.3;
  };

  private resizeCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  private initParticles(): void {
    const canvas = this.canvasRef.nativeElement;
    const particleCount = 80;
    const colors = ['#F6C667', '#FFD8A9', '#EBA94E', '#FFF0DC', '#C9D6A5'];

    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 4 + 1,
        speedX: (Math.random() - 0.5) * 1.5,
        speedY: (Math.random() - 0.5) * 1.5,
        opacity: Math.random() * 0.4 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.02 + 0.01,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }
  }

  private initDataLines(): void {
    const canvas = this.canvasRef.nativeElement;
    const lineCount = 15;

    for (let i = 0; i < lineCount; i++) {
      this.dataLines.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        length: Math.random() * 100 + 50,
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 2 + 1,
        opacity: Math.random() * 0.3 + 0.1,
        width: Math.random() * 2 + 1,
      });
    }
  }

  private animate = (): void => {
    const canvas = this.canvasRef.nativeElement;
    if (!canvas || !this.ctx) return;

    this.time += 0.016;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Render data lines
    this.dataLines.forEach((line) => {
      line.x += Math.cos(line.angle) * line.speed;
      line.y += Math.sin(line.angle) * line.speed;

      // Wrap around screen
      if (line.x > canvas.width + line.length) line.x = -line.length;
      if (line.x < -line.length) line.x = canvas.width + line.length;
      if (line.y > canvas.height + line.length) line.y = -line.length;
      if (line.y < -line.length) line.y = canvas.height + line.length;

      const gradient = this.ctx!.createLinearGradient(
        line.x,
        line.y,
        line.x + Math.cos(line.angle) * line.length,
        line.y + Math.sin(line.angle) * line.length
      );
      gradient.addColorStop(0, 'rgba(246, 198, 103, 0)');
      gradient.addColorStop(0.5, `rgba(246, 198, 103, ${line.opacity})`);
      gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');

      this.ctx!.beginPath();
      this.ctx!.moveTo(line.x, line.y);
      this.ctx!.lineTo(
        line.x + Math.cos(line.angle) * line.length,
        line.y + Math.sin(line.angle) * line.length
      );
      this.ctx!.strokeStyle = gradient;
      this.ctx!.lineWidth = line.width;
      this.ctx!.stroke();
    });

    // Render particles
    this.particles.forEach((particle) => {
      particle.x += particle.speedX;
      particle.y += particle.speedY - this.scrollOffset * 0.002;

      // Wrap around screen
      if (particle.x > canvas.width) particle.x = 0;
      if (particle.x < 0) particle.x = canvas.width;
      if (particle.y > canvas.height) particle.y = 0;
      if (particle.y < 0) particle.y = canvas.height;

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
          particle.size * 3
        );
        gradient.addColorStop(
          0,
          `${particle.color}${Math.floor(pulseOpacity * 255)
            .toString(16)
            .padStart(2, '0')}`
        );
        gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
        this.ctx!.beginPath();
        this.ctx!.arc(particle.x, particle.y, particle.size * 3, 0, Math.PI * 2);
        this.ctx!.fillStyle = gradient;
        this.ctx!.fill();
      }

      // Render particle
      this.ctx!.beginPath();
      this.ctx!.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx!.fillStyle = particle.color;
      this.ctx!.globalAlpha = pulseOpacity;
      this.ctx!.fill();

      // Draw connections between nearby particles
      this.particles.forEach((otherParticle) => {
        const dx = particle.x - otherParticle.x;
        const dy = particle.y - otherParticle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 120) {
          this.ctx!.beginPath();
          this.ctx!.moveTo(particle.x, particle.y);
          this.ctx!.lineTo(otherParticle.x, otherParticle.y);
          this.ctx!.strokeStyle = particle.color;
          this.ctx!.globalAlpha = (1 - distance / 120) * 0.15;
          this.ctx!.lineWidth = 0.5;
          this.ctx!.stroke();
        }
      });
    });

    this.ctx!.globalAlpha = 1;
    this.animationFrameId = requestAnimationFrame(this.animate);
  };
}
