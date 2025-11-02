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

export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dataLinesRef = useRef<DataLine[]>([]);
  const animationFrameRef = useRef<number>();
  const scrollOffsetRef = useRef(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initialize particles (increased count and speed)
    const particleCount = 80;
    const colors = ['#F6C667', '#FFD8A9', '#EBA94E', '#FFF0DC', '#C9D6A5'];

    for (let i = 0; i < particleCount; i++) {
      particlesRef.current.push({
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

    // Initialize data flow lines
    const lineCount = 15;
    for (let i = 0; i < lineCount; i++) {
      dataLinesRef.current.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        length: Math.random() * 100 + 50,
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 2 + 1,
        opacity: Math.random() * 0.3 + 0.1,
        width: Math.random() * 2 + 1,
      });
    }

    // Handle scroll for parallax effect
    const handleScroll = () => {
      scrollOffsetRef.current = window.scrollY * 0.3;
    };

    window.addEventListener('scroll', handleScroll);

    // Animation loop
    const animate = () => {
      if (!canvas || !ctx) return;

      timeRef.current += 0.016; // Approximate 60fps timing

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
      particlesRef.current.forEach((particle) => {
        // Update position with faster movement
        particle.x += particle.speedX;
        particle.y += particle.speedY - scrollOffsetRef.current * 0.002;

        // Wrap around edges
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.x < 0) particle.x = canvas.width;
        if (particle.y > canvas.height) particle.y = 0;
        if (particle.y < 0) particle.y = canvas.height;

        // Pulsing opacity effect
        const pulseOpacity = particle.opacity + Math.sin(timeRef.current * particle.pulseSpeed + particle.pulseOffset) * 0.2;

        // Draw particle with glow for honey pastel particles
        if (particle.color === '#F6C667' || particle.color === '#FFD8A9' || particle.color === '#EBA94E') {
          // Outer glow
          const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, particle.size * 3
          );
          gradient.addColorStop(0, `${particle.color}${Math.floor(pulseOpacity * 255).toString(16).padStart(2, '0')}`);
          gradient.addColorStop(1, 'rgba(246, 198, 103, 0)');
          
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 3, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }

        // Main particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = pulseOpacity;
        ctx.fill();

        // Draw connections between nearby particles
        particlesRef.current.forEach((otherParticle) => {
          const dx = particle.x - otherParticle.x;
          const dy = particle.y - otherParticle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 120) {
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(otherParticle.x, otherParticle.y);
            ctx.strokeStyle = particle.color;
            ctx.globalAlpha = (1 - distance / 120) * 0.15;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      ctx.globalAlpha = 1;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', handleScroll);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.7 }}
    />
  );
}
