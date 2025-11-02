import React, { useEffect, useRef } from 'react';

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
  hasGlow: boolean;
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

export function OptimizedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dataLinesRef = useRef<DataLine[]>([]);
  const animationFrameRef = useRef<number>();
  const isVisibleRef = useRef(true);
  const lastFrameTimeRef = useRef(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initialize particles - OPTIMIZED: 35 instead of 80
    const particleCount = 35;
    const colors = ['#F6C667', '#FFD8A9', '#EBA94E', '#FFF0DC', '#C9D6A5'];

    for (let i = 0; i < particleCount; i++) {
      particlesRef.current.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 3 + 1, // Slightly smaller
        speedX: (Math.random() - 0.5) * 2.0, // Faster movement
        speedY: (Math.random() - 0.5) * 2.0,
        opacity: Math.random() * 0.35 + 0.15, // More subtle
        color: colors[Math.floor(Math.random() * colors.length)],
        pulseSpeed: Math.random() * 0.02 + 0.01,
        pulseOffset: Math.random() * Math.PI * 2,
        hasGlow: i % 3 === 0, // Only 1/3 of particles have glow
      });
    }

    // Initialize data flow lines - OPTIMIZED: 6 instead of 15
    const lineCount = 6;
    for (let i = 0; i < lineCount; i++) {
      dataLinesRef.current.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        length: Math.random() * 80 + 40, // Slightly shorter
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 2.2 + 1.2, // Faster movement
        opacity: Math.random() * 0.25 + 0.08, // More subtle
        width: Math.random() * 1.5 + 0.5,
      });
    }

    // Intersection Observer to pause when not visible - MAJOR OPTIMIZATION
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisibleRef.current = entry.isIntersecting;
        });
      },
      { threshold: 0 }
    );

    observer.observe(container);

    // Animation loop with FPS throttling - OPTIMIZED: ~30fps instead of 60fps
    const animate = (currentTime: number) => {
      if (!canvas || !ctx) return;

      // Throttle to ~30fps for better performance (33ms per frame)
      if (currentTime - lastFrameTimeRef.current < 33) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      lastFrameTimeRef.current = currentTime;

      // Skip rendering if not visible - MAJOR OPTIMIZATION
      if (!isVisibleRef.current) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      timeRef.current += 0.033; // Approximate 30fps timing

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw data flow lines
      dataLinesRef.current.forEach((line) => {
        // Update line position
        line.x += Math.cos(line.angle) * line.speed;
        line.y += Math.sin(line.angle) * line.speed;

        // Wrap around edges
        if (line.x > canvas.width + line.length) line.x = -line.length;
        if (line.x < -line.length) line.x = canvas.width + line.length;
        if (line.y > canvas.height + line.length) line.y = -line.length;
        if (line.y < -line.length) line.y = canvas.height + line.length;

        // Draw line with gradient
        const gradient = ctx.createLinearGradient(
          line.x,
          line.y,
          line.x + Math.cos(line.angle) * line.length,
          line.y + Math.sin(line.angle) * line.length
        );
        gradient.addColorStop(0, 'rgba(246, 198, 103, 0)');
        gradient.addColorStop(0.5, `rgba(246, 198, 103, ${line.opacity})`);
        gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');

        ctx.beginPath();
        ctx.moveTo(line.x, line.y);
        ctx.lineTo(
          line.x + Math.cos(line.angle) * line.length,
          line.y + Math.sin(line.angle) * line.length
        );
        ctx.strokeStyle = gradient;
        ctx.lineWidth = line.width;
        ctx.stroke();
      });

      // Draw particles
      particlesRef.current.forEach((particle, index) => {
        // Update position
        particle.x += particle.speedX;
        particle.y += particle.speedY;

        // Wrap around edges
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.x < 0) particle.x = canvas.width;
        if (particle.y > canvas.height) particle.y = 0;
        if (particle.y < 0) particle.y = canvas.height;

        // Pulsing opacity effect
        const pulseOpacity = particle.opacity + Math.sin(timeRef.current * particle.pulseSpeed + particle.pulseOffset) * 0.15;

        // Draw particle with glow ONLY for selected honey pastel particles - OPTIMIZED
        if (particle.hasGlow && (particle.color === '#F6C667' || particle.color === '#FFD8A9' || particle.color === '#EBA94E')) {
          const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, particle.size * 2.5
          );
          gradient.addColorStop(0, `${particle.color}${Math.floor(pulseOpacity * 200).toString(16).padStart(2, '0')}`);
          gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
          
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }

        // Main particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = pulseOpacity;
        ctx.fill();

        // Draw connections - OPTIMIZED: only check next 6 particles instead of all
        const checkLimit = Math.min(index + 7, particlesRef.current.length);
        for (let j = index + 1; j < checkLimit; j++) {
          const otherParticle = particlesRef.current[j];
          const dx = particle.x - otherParticle.x;
          const dy = particle.y - otherParticle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 100) { // Slightly shorter connection distance
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(otherParticle.x, otherParticle.y);
            ctx.strokeStyle = particle.color;
            ctx.globalAlpha = (1 - distance / 100) * 0.12; // More subtle
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      });

      ctx.globalAlpha = 1;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      observer.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ opacity: 0.35 }}
      />
    </div>
  );
}
