import { useEffect, useRef } from 'react';
import { WeatherCondition } from '../tycoon/types';

interface WeatherParticleOverlayProps {
  condition: WeatherCondition;
  disabled?: boolean;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
  size: number;
}

export function WeatherParticleOverlay({
  condition,
  disabled = false,
}: WeatherParticleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const w = canvas.parentElement?.clientWidth || 600;
    const h = canvas.parentElement?.clientHeight || 400;

    const count = condition === 'storm' ? 120 : condition === 'rain' ? 75 : condition === 'wind' ? 38 : 18;
    const particles: WeatherParticle[] = [];

    for (let i = 0; i < count; i++) {
      if (condition === 'storm') {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: -185 - Math.random() * 80,
          vy: 680 + Math.random() * 260,
          len: 18 + Math.random() * 14,
          alpha: 0.35 + Math.random() * 0.4,
          size: 1.7,
        });
      } else if (condition === 'rain') {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: -95 - Math.random() * 45,
          vy: 520 + Math.random() * 220,
          len: 14 + Math.random() * 12,
          alpha: 0.28 + Math.random() * 0.35,
          size: 1.4,
        });
      } else if (condition === 'wind') {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 190 + Math.random() * 140,
          vy: 18 + (Math.random() - 0.5) * 26,
          len: 22 + Math.random() * 28,
          alpha: 0.2 + Math.random() * 0.25,
          size: 1.8,
        });
      } else {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 14 + (Math.random() - 0.5) * 16,
          vy: -12 - Math.random() * 14,
          len: 0,
          alpha: 0.16 + Math.random() * 0.2,
          size: 2 + Math.random() * 2,
        });
      }
    }

    let raf = 0;
    let last = performance.now();
    let lightningAlpha = 0;
    let nextLightningAt = performance.now() + 3500;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const cw = canvas.parentElement?.clientWidth || 600;
      const ch = canvas.parentElement?.clientHeight || 400;
      ctx.clearRect(0, 0, cw, ch);

      if (condition === 'storm') {
        ctx.fillStyle = 'rgba(4, 12, 38, 0.24)';
        ctx.fillRect(0, 0, cw, ch);
        if (now >= nextLightningAt) {
          lightningAlpha = 0.22;
          nextLightningAt = now + 3200 + Math.random() * 4800;
        }
        if (lightningAlpha > 0.01) {
          ctx.fillStyle = `rgba(224, 242, 254, ${lightningAlpha})`;
          ctx.fillRect(0, 0, cw, ch);
          lightningAlpha *= 0.85;
        }
      } else if (condition === 'rain') {
        ctx.fillStyle = 'rgba(7, 20, 58, 0.12)';
        ctx.fillRect(0, 0, cw, ch);
      }

      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.x < -40) p.x = cw + 30;
        if (p.x > cw + 40) p.x = -30;
        if (p.y < -40) p.y = ch + 30;
        if (p.y > ch + 40) {
          p.y = -20;
          p.x = Math.random() * cw;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        if (condition === 'rain' || condition === 'storm') {
          ctx.strokeStyle = condition === 'storm' ? '#7DD3FC' : '#38BDF8';
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 0.032, p.y + p.vy * 0.032);
          ctx.stroke();
        } else if (condition === 'wind') {
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.len, p.y - p.vy * 0.08);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FCD34D';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [condition]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-10 pointer-events-none w-full h-full"
    />
  );
}
