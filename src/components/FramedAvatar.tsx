import { Crown, Flame, Gem, Orbit, Shield, Sparkles, Star } from 'lucide-react';
import { getAvatarById, getFrameById } from '../tycoon/avatars';
import { FrameId } from '../tycoon/types';

interface FramedAvatarProps {
  avatarId?: string;
  src?: string;
  alt: string;
  frameId?: FrameId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isDeveloper?: boolean;
  className?: string;
}

export function FramedAvatar({
  avatarId,
  src,
  alt,
  frameId = 'wood',
  size = 'md',
  isDeveloper = false,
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
  const isMediumOrLarger = size === 'md' || isLarge;
  const eff = frame.effectType;
  const hasEffect = frame.hasEffect;

  const hasWings =
    hasEffect &&
    (eff === 'silver_wings' ||
      eff === 'gold_shield' ||
      eff === 'master_wings' ||
      eff === 'mythic_ember' ||
      eff === 'mythic_crown' ||
      eff === 'mythic_wings' ||
      eff === 'immortal_wings' ||
      eff === 'divine_halo' ||
      eff === 'sapphire_gem' ||
      eff === 'veteran_laurel' ||
      eff === 'emerald_spark');

  const wingColor =
    eff === 'divine_halo'
      ? '#FFFFFF'
      : eff === 'immortal_wings'
        ? '#FDE68A'
        : eff === 'mythic_wings'
          ? '#38BDF8'
          : eff === 'mythic_crown'
            ? '#FB7185'
            : eff === 'mythic_ember'
              ? '#FB923C'
              : eff === 'emerald_spark'
                ? '#34D399'
                : eff === 'sapphire_gem'
                  ? '#60A5FA'
                  : eff === 'gold_shield' || eff === 'veteran_laurel'
                    ? '#FBBF24'
                    : '#E2E8F0';

  const effectExtraClass = !hasEffect
    ? ''
    : eff === 'legendary_fire' || eff === 'grandmaster_flame'
      ? 'animate-flame-flicker'
      : eff === 'divine_halo'
        ? 'animate-divine-radiate'
        : eff === 'prismatic_chroma'
          ? 'animate-prismatic-spin'
          : '';

  const TopBadgeIcon =
    eff === 'legendary_fire' || eff === 'grandmaster_flame'
      ? Flame
      : eff === 'celestial_galaxy' || eff === 'mythic_wings' || eff === 'mythic_orb'
        ? Orbit
        : eff === 'divine_halo' || eff === 'immortal_wings' || eff === 'mythic_crown' || eff === 'veteran_laurel' || eff === 'master_crest'
          ? Crown
          : eff === 'diamond_prism' || eff === 'sapphire_gem' || eff === 'emerald_spark' || eff === 'epic_crystal'
            ? Gem
            : eff === 'ice_crystal' || eff === 'prismatic_chroma' || eff === 'mythical_rune'
              ? Sparkles
              : eff === 'gold_sheen' || eff === 'gold_shield' || eff === 'master_gold'
                ? Star
                : Shield;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {/* Aura luar khusus bingkai ber-efek (tidak muncul untuk bingkai rendah) */}
      {hasEffect && (
        <span
          aria-hidden="true"
          className={`absolute -inset-[2px] rounded-full bg-gradient-to-tr ${frame.ringGradient} opacity-45 blur-[3px] pointer-events-none ${
            eff === 'celestial_galaxy' || eff === 'mythical_rune' ? 'animate-slow-orbit' : ''
          }`}
        />
      )}

      {/* Ornamen sayap / daun SVG untuk bingkai bertingkat tinggi */}
      {hasWings && isMediumOrLarger && (
        <svg
          aria-hidden="true"
          viewBox="0 0 80 64"
          className="absolute -inset-x-2.5 top-1/2 -translate-y-1/2 w-[calc(100%+20px)] h-[calc(100%+6px)] pointer-events-none drop-shadow-[0_0_5px_rgba(255,255,255,0.45)]"
        >
          <path
            d="M16 32 C8 28, 4 20, 2 14 C8 18, 12 22, 16 24 C10 28, 7 34, 4 40 C10 38, 14 36, 17 34 Z"
            fill={wingColor}
            fillOpacity="0.92"
          />
          <path
            d="M64 32 C72 28, 76 20, 78 14 C72 18, 68 22, 64 24 C70 28, 73 34, 76 40 C70 38, 66 36, 63 34 Z"
            fill={wingColor}
            fillOpacity="0.92"
          />
        </svg>
      )}

      {/* Bingkai utama */}
      <div
        className={`relative ${boxClass} rounded-full bg-gradient-to-tr ${frame.ringGradient} ${
          hasEffect ? frame.glowShadow : ''
        } ${frame.outerAuraClass} ${
          hasEffect && frame.shimmer ? 'animate-legendary-shimmer' : ''
        } ${effectExtraClass} flex items-center justify-center`}
      >
        <div
          className={`w-full h-full rounded-full overflow-hidden bg-[#0D1E54] ${frame.innerRingClass}`}
        >
          <img
            src={imgSrc}
            alt={alt}
            className="w-full h-full rounded-full object-cover"
          />
        </div>

        {/* Efek bintang berkedip di pinggir untuk bingkai kosmik / berlian / ilahi */}
        {hasEffect && isLarge && (eff === 'celestial_galaxy' || eff === 'diamond_prism' || eff === 'divine_halo' || eff === 'prismatic_chroma') && (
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

        {/* Aksen chevron bawah untuk Rank 11 Bronze & Rank 13 Gold */}
        {hasEffect && isLarge && (eff === 'chevron_glint' || eff === 'gold_shield') && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-2 bg-gradient-to-b from-amber-300 to-amber-700 rotate-45 border border-slate-950/70"
          />
        )}
      </div>

      {/* Lencana atas khusus bingkai ber-efek (tidak muncul untuk bingkai rendah) */}
      {hasEffect && isLarge && (
        <span
          aria-hidden="true"
          className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full flex items-center justify-center shadow-md border border-slate-950/60 ${frame.badgeBg}`}
        >
          <TopBadgeIcon className="w-2.5 h-2.5" />
        </span>
      )}

      {/* Penanda tingkat di bagian bawah untuk ukuran xl (geser saat badge Dev aktif) */}
      {size === 'xl' && !isDeveloper && (
        <span
          aria-hidden="true"
          className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full text-[8px] font-mono font-extrabold border border-slate-950/70 shadow ${frame.badgeBg}`}
        >
          {frame.category === 'rarity' ? frame.name.slice(0, 4).toUpperCase() : `T${frame.tierOrder}`}
        </span>
      )}

      {/* Lencana Dev tepat di bawah bingkai untuk akun Developer terverifikasi */}
      {isDeveloper && (
        <span
          aria-label="Developer"
          className={`absolute left-1/2 -translate-x-1/2 z-[6] rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400 text-slate-950 font-mono font-extrabold tracking-wide border border-slate-950/80 shadow-[0_0_8px_rgba(34,211,238,0.85)] leading-none whitespace-nowrap ${
            size === 'xl' || size === 'lg'
              ? '-bottom-2 px-1.5 py-[2px] text-[8.5px]'
              : size === 'xs'
                ? '-bottom-1.5 px-1 py-[1px] text-[6.5px]'
                : '-bottom-1.5 px-1.5 py-[1.5px] text-[7.5px]'
          }`}
        >
          Dev
        </span>
      )}
    </div>
  );
}
