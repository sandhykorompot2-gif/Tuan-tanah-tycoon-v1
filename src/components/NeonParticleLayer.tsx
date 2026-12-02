import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
  kind?: 'dot' | 'warp';
}

const NEON_PALETTE = ['#22D3EE', '#34D399', '#38BDF8', '#E879F9', '#FBBF24'];
const WARP_PALETTE = ['#22D3EE', '#FDE047', '#34D399', '#38BDF8', '#E879F9'];

export function triggerNeonBurst(x: number, y: number, color?: string, count: number = 14): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('tycoon:neon-burst', {
      detail: { x, y, color, count },
    })
  );
}

export function triggerWarpTrail(
  x: number,
  y: number,
  vx: number,
  vy: number,
  count: number = 3
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('tycoon:warp-trail', {
      detail: { x, y, vx, vy, count },
    })
  );
}

interface NeonParticleLayerProps {
  touchEffectsEnabled?: boolean;
  disabled?: boolean;
}

export function NeonParticleLayer({
  touchEffectsEnabled = true,
  disabled = false,
}: NeonParticleLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchEnabledRef = useRef(touchEffectsEnabled);
  touchEnabledRef.current = touchEffectsEnabled;

  useEffect(() => {
    if (disabled) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: Particle[] = [];
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawnBurst = (x: number, y: number, color?: string, count = 12) => {
      if (particles.length > 160) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
        const speed = 1.2 + Math.random() * 3.4;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          radius: 1.6 + Math.random() * 2.4,
          alpha: 0.95,
          decay: 0.025 + Math.random() * 0.02,
          color: color || NEON_PALETTE[Math.floor(Math.random() * NEON_PALETTE.length)],
          kind: 'dot',
        });
      }
    };

    const spawnWarp = (x: number, y: number, vx: number, vy: number, count = 3) => {
      if (particles.length > 180) return;
      for (let i = 0; i < count; i++) {
        const jitterX = (Math.random() - 0.5) * 14;
        const jitterY = (Math.random() - 0.5) * 14;
        const speedMult = 0.85 + Math.random() * 0.65;
        particles.push({
          x: x + jitterX,
          y: y + jitterY,
          vx: vx * speedMult + (Math.random() - 0.5) * 1.4,
          vy: vy * speedMult + (Math.random() - 0.5) * 1.4,
          radius: 1.8 + Math.random() * 1.8,
          alpha: 0.98,
          decay: 0.042 + Math.random() * 0.02,
          color: WARP_PALETTE[Math.floor(Math.random() * WARP_PALETTE.length)],
          kind: 'warp',
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!touchEnabledRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('.btn-3d, .neon-card, .card-3d, button');
      if (!interactive) return;
      const isNeonBtn = Boolean(target.closest('.btn-3d'));
      const isCard = Boolean(target.closest('.neon-card'));
      spawnBurst(
        e.clientX,
        e.clientY,
        isNeonBtn ? '#22D3EE' : isCard ? '#34D399' : undefined,
        isNeonBtn || isCard ? 14 : 7
      );
    };

    const onCustomBurst = (e: Event) => {
      const ce = e as CustomEvent<{ x?: number; y?: number; color?: string; count?: number }>;
      const x = ce.detail?.x ?? window.innerWidth / 2;
      const y = ce.detail?.y ?? window.innerHeight / 3;
      spawnBurst(x, y, ce.detail?.color, ce.detail?.count ?? 16);
    };

    const onWarpTrail = (e: Event) => {
      const ce = e as CustomEvent<{
        x?: number;
        y?: number;
        vx?: number;
        vy?: number;
        count?: number;
      }>;
      if (typeof ce.detail?.x !== 'number' || typeof ce.detail?.y !== 'number') return;
      spawnWarp(
        ce.detail.x,
        ce.detail.y,
        ce.detail.vx ?? -4,
        ce.detail.vy ?? 2,
        ce.detail.count ?? 3
      );
    };

    const ambientInterval = window.setInterval(() => {
      if (document.hidden || particles.length > 90) return;
      const nodes = document.querySelectorAll('.neon-card');
      if (nodes.length === 0) return;
      const pick = nodes[Math.floor(Math.random() * nodes.length)] as HTMLElement;
      const rect = pick.getBoundingClientRect();
      if (
        rect.width <= 0 ||
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      ) {
        return;
      }
      const onEdge = Math.random() < 0.7;
      const px = onEdge
        ? rect.left + (Math.random() < 0.5 ? Math.random() * rect.width : Math.random() < 0.5 ? 2 : rect.width - 2)
        : rect.left + Math.random() * rect.width;
      const py = onEdge
        ? rect.top + (Math.random() < 0.5 ? 2 : rect.height - 2)
        : rect.top + Math.random() * rect.height;

      particles.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.35 - Math.random() * 0.65,
        radius: 1.3 + Math.random() * 1.5,
        alpha: 0.7,
        decay: 0.016,
        color: NEON_PALETTE[Math.floor(Math.random() * 3)],
        kind: 'dot',
      });
    }, 360);

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (particles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.kind !== 'warp') {
            p.vx *= 0.96;
            p.vy *= 0.96;
          }
          p.alpha -= p.decay;

          if (p.alpha <= 0.02) {
            particles.splice(i, 1);
            continue;
          }

          ctx.globalAlpha = p.alpha;
          ctx.shadowBlur = p.kind === 'warp' ? 16 : 12;
          ctx.shadowColor = p.color;

          if (p.kind === 'warp') {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.radius;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 3.8, p.y - p.vy * 3.8);
            ctx.stroke();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('tycoon:neon-burst', onCustomBurst);
    window.addEventListener('tycoon:warp-trail', onWarpTrail);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(ambientInterval);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('tycoon:neon-burst', onCustomBurst);
      window.removeEventListener('tycoon:warp-trail', onWarpTrail);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[130]"
    />
  );
}
