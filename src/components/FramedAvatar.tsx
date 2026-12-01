import { Crown, Flame, Gem, Orbit, Shield, Sparkles, Star } from 'lucide-react';
import { getAvatarById, getFrameById } from '../tycoon/avatars';
import { FrameId } from '../tycoon/types';

interface FramedAvatarProps {
  avatarId?: string;
  src?: string;
  alt: string;
  frameId?: FrameId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function FramedAvatar({
  avatarId,
  src,
  alt,
  frameId = 'bronze',
  size = 'md',
  className = '',
}: FramedAvatarProps) {
  const frame = getFrameById(frameId);
  const imgSrc = src ?? getAvatarById(avatarId).src;

  const boxClass =
    size === 'xl'
      ? 'w-14 h-14 p-[3.5px]'
      : size === 'lg'
        ? 'w-12 h-12 p-[3px]'
        : size === 'md'
          ? 'w-9 h-9 p-[2.5px]'
          : size === 'sm'
            ? 'w-8 h-8 p-[2px]'
            : 'w-6 h-6 p-[1.5px]';

  const isLarge = size === 'lg' || size === 'xl';
  const tier = frame.tierOrder;

  const TopBadgeIcon =
    tier >= 8
      ? Flame
      : tier === 7
        ? Orbit
        : tier === 6
          ? Crown
          : tier === 5
            ? Gem
            : tier === 4
              ? Sparkles
              : tier === 3
                ? Star
                : Shield;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {/* Aura luar berjenjang untuk bingkai tingkat tinggi */}
      {tier >= 5 && (
        <span
          aria-hidden="true"
          className={`absolute -inset-[2px] rounded-full bg-gradient-to-tr ${frame.ringGradient} opacity-45 blur-[3px] pointer-events-none ${
            tier >= 7 ? 'animate-pulse' : ''
          }`}
        />
      )}

      {/* Bingkai utama bertingkat */}
      <div
        className={`relative ${boxClass} rounded-full bg-gradient-to-tr ${frame.ringGradient} ${frame.glowShadow} ${frame.outerAuraClass} ${
          frame.shimmer ? 'animate-legendary-shimmer' : ''
        } flex items-center justify-center`}
      >
        {/* Cincin dalam pemisah elegan */}
        <div
          className={`w-full h-full rounded-full overflow-hidden bg-[#0D1E54] ${frame.innerRingClass}`}
        >
          <img
            src={imgSrc}
            alt={alt}
            className="w-full h-full rounded-full object-cover"
          />
        </div>

        {/* Ornamen sudut kemilau untuk tingkat >= 4 */}
        {tier >= 4 && isLarge && (
          <>
            <span
              aria-hidden="true"
              className="absolute -left-0.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#fff]"
            />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#fff]"
            />
          </>
        )}
      </div>

      {/* Lencana mahkota/bintang/kristal sesuai tingkatan bingkai */}
      {isLarge && tier >= 2 && (
        <span
          aria-hidden="true"
          className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full flex items-center justify-center shadow-md border border-slate-950/60 ${frame.badgeBg}`}
        >
          <TopBadgeIcon className="w-2.5 h-2.5" />
        </span>
      )}

      {/* Penanda angka tingkat di bagian bawah untuk ukuran besar */}
      {size === 'xl' && (
        <span
          aria-hidden="true"
          className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full text-[8px] font-mono font-extrabold border border-slate-950/70 shadow ${frame.badgeBg}`}
        >
          T{tier}
        </span>
      )}
    </div>
  );
}
