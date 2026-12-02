import {
  ArrowUp,
  BedDouble,
  Building2,
  Coffee,
  Gem,
  Globe,
  Landmark,
  MapPin,
  Printer,
  ShoppingBag,
  Star,
  Train,
  Trees,
  Utensils,
} from 'lucide-react';
import { computeStarRating } from '../tycoon/economy';
import { TerritoryTier } from '../tycoon/types';

export function CountryFlagSvg({
  countryCode = 'ID',
  className = 'w-5 h-3.5',
}: {
  countryCode?: string;
  className?: string;
}) {
  const code = countryCode.toUpperCase();
  if (code === 'ID') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="24" height="8" fill="#E11D48" />
        <rect y="8" width="24" height="8" fill="#FFFFFF" />
      </svg>
    );
  }
  if (code === 'SG') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="24" height="8" fill="#EF4444" />
        <rect y="8" width="24" height="8" fill="#FFFFFF" />
        <circle cx="6.2" cy="4.2" r="2.3" fill="#FFFFFF" />
        <circle cx="7.1" cy="4.2" r="1.9" fill="#EF4444" />
        <circle cx="8.8" cy="3.1" r="0.45" fill="#FFFFFF" />
        <circle cx="9.8" cy="4.4" r="0.45" fill="#FFFFFF" />
        <circle cx="8.2" cy="5.5" r="0.45" fill="#FFFFFF" />
      </svg>
    );
  }
  if (code === 'JP') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-slate-300/60`}>
        <rect width="24" height="16" fill="#FFFFFF" />
        <circle cx="12" cy="8" r="4.2" fill="#DC2626" />
      </svg>
    );
  }
  if (code === 'FR') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="8" height="16" fill="#1D4ED8" />
        <rect x="8" width="8" height="16" fill="#FFFFFF" />
        <rect x="16" width="8" height="16" fill="#DC2626" />
      </svg>
    );
  }
  if (code === 'GB') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="24" height="16" fill="#1E3A8A" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#DC2626" strokeWidth="1.5" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.6" />
        <path d="M12 0V16M0 8H24" stroke="#DC2626" strokeWidth="2.6" />
      </svg>
    );
  }
  if (code === 'AE') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect x="6" width="18" height="5.33" fill="#16A34A" />
        <rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF" />
        <rect x="6" y="10.67" width="18" height="5.33" fill="#111827" />
        <rect width="6.5" height="16" fill="#DC2626" />
      </svg>
    );
  }
  if (code === 'MY') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect width="24" height="2.3" fill="#DC2626" />
        <rect y="4.6" width="24" height="2.3" fill="#DC2626" />
        <rect y="9.2" width="24" height="2.3" fill="#DC2626" />
        <rect y="13.8" width="24" height="2.2" fill="#DC2626" />
        <rect width="12" height="9" fill="#1E3A8A" />
        <circle cx="5.2" cy="4.5" r="2.3" fill="#FACC15" />
        <circle cx="6.2" cy="4.5" r="1.9" fill="#1E3A8A" />
        <circle cx="8.3" cy="4.5" r="1.1" fill="#FACC15" />
      </svg>
    );
  }
  if (code === 'US') {
    return (
      <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect width="24" height="2.3" fill="#DC2626" />
        <rect y="4.6" width="24" height="2.3" fill="#DC2626" />
        <rect y="9.2" width="24" height="2.3" fill="#DC2626" />
        <rect y="13.8" width="24" height="2.2" fill="#DC2626" />
        <rect width="11" height="9" fill="#1E3A8A" />
        <circle cx="3" cy="2.5" r="0.6" fill="#FFFFFF" />
        <circle cx="5.5" cy="2.5" r="0.6" fill="#FFFFFF" />
        <circle cx="8" cy="2.5" r="0.6" fill="#FFFFFF" />
        <circle cx="4.2" cy="4.8" r="0.6" fill="#FFFFFF" />
        <circle cx="6.8" cy="4.8" r="0.6" fill="#FFFFFF" />
        <circle cx="3" cy="7" r="0.6" fill="#FFFFFF" />
        <circle cx="5.5" cy="7" r="0.6" fill="#FFFFFF" />
        <circle cx="8" cy="7" r="0.6" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-sm border border-white/40`}>
      <rect width="24" height="16" fill="#0EA5E9" />
      <circle cx="12" cy="8" r="5" fill="#FACC15" />
    </svg>
  );
}

export function TerritoryLuxuryIcon({
  tier,
  className = 'w-5 h-5',
}: {
  tier: 'city' | 'regency';
  className?: string;
}) {
  if (tier === 'city') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path
          d="M7 3L9 5L12 2L15 5L17 3L16 7H8L7 3Z"
          fill="#FEF08A"
          stroke="#0F172A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="4" y="11" width="4.5" height="10" rx="0.8" fill="#0F172A" fillOpacity="0.85" />
        <rect x="9.5" y="8" width="5" height="13" rx="0.9" fill="#0F172A" />
        <rect x="15.5" y="10" width="4.5" height="11" rx="0.8" fill="#0F172A" fillOpacity="0.85" />
        <path d="M11 10.5H13M11 13H13M11 15.5H13" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M5.5 13.5H7M5.5 16H7M17 12.5H18.5M17 15H18.5" stroke="#FDE047" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path
        d="M12 2.5L19.5 5.5V11.2C19.5 16.1 16.3 19.9 12 21.6C7.7 19.9 4.5 16.1 4.5 11.2V5.5L12 2.5Z"
        fill="#0F172A"
        fillOpacity="0.88"
        stroke="#FDE047"
        strokeWidth="1.4"
      />
      <path d="M8.5 15V10.5L12 8L15.5 10.5V15H8.5Z" fill="#34D399" stroke="#F8FAFC" strokeWidth="1" />
      <circle cx="12" cy="5.6" r="1.1" fill="#FDE047" />
    </svg>
  );
}

export interface HexTheme {
  bg: string;
  border: string;
  Icon: typeof Building2;
  stars: number;
}

export function getCategoryHexTheme(
  category: string,
  isOwned: boolean,
  isFullRival: boolean,
  valuation: number = 50000,
  isRare: boolean = false,
  isLegendary: boolean = false,
  upgradeLevel: number = 0,
  justUpgraded: boolean = false,
  explicitStars?: number
): HexTheme {
  const cat = category.toLowerCase();
  let Icon = Building2;
  let bg = 'from-cyan-400 to-blue-600';
  let border = 'border-cyan-200';

  if (
    cat.includes('kafe') ||
    cat.includes('kopi') ||
    cat.includes('roti') ||
    cat.includes('cafe') ||
    cat.includes('coffee') ||
    cat.includes('bakery')
  ) {
    Icon = Coffee;
    bg = 'from-amber-400 to-orange-600';
    border = 'border-amber-200';
  } else if (cat.includes('restoran') || cat.includes('restaurant')) {
    Icon = Utensils;
    bg = 'from-orange-400 to-rose-600';
    border = 'border-orange-200';
  } else if (
    cat.includes('stasiun') ||
    cat.includes('transit') ||
    cat.includes('bandara') ||
    cat.includes('station') ||
    cat.includes('airport')
  ) {
    Icon = Train;
    bg = 'from-blue-400 to-indigo-700';
    border = 'border-sky-200';
  } else if (cat.includes('hotel')) {
    Icon = BedDouble;
    bg = 'from-purple-400 to-fuchsia-700';
    border = 'border-purple-200';
  } else if (
    cat.includes('belanja') ||
    cat.includes('mall') ||
    cat.includes('toko') ||
    cat.includes('market') ||
    cat.includes('toserba')
  ) {
    Icon = ShoppingBag;
    bg = 'from-violet-400 to-indigo-700';
    border = 'border-violet-200';
  } else if (cat.includes('taman') || cat.includes('park')) {
    Icon = Trees;
    bg = 'from-emerald-400 to-teal-700';
    border = 'border-emerald-200';
  } else if (cat.includes('negara') || cat.includes('country')) {
    Icon = Globe;
    bg = 'from-indigo-400 via-sky-500 to-blue-700';
    border = 'border-sky-200';
  } else if (cat.includes('kabupaten') || cat.includes('regency')) {
    Icon = MapPin;
    bg = 'from-teal-400 to-emerald-700';
    border = 'border-teal-200';
  } else if (cat === 'kota' || cat.includes('kota ') || cat.includes('city')) {
    Icon = Building2;
    bg = 'from-cyan-400 to-blue-700';
    border = 'border-cyan-200';
  } else if (
    cat.includes('ikon') ||
    cat.includes('bintang 5') ||
    cat.includes('museum') ||
    cat.includes('wisata') ||
    cat.includes('keuangan') ||
    cat.includes('landmark')
  ) {
    Icon = Landmark;
    bg = 'from-emerald-400 to-emerald-700';
    border = 'border-emerald-200';
  }

  if (justUpgraded) {
    bg = 'from-amber-300 via-yellow-300 to-emerald-400';
    border = 'border-amber-100';
  } else if (isLegendary) {
    bg = 'from-amber-300 via-yellow-400 to-fuchsia-500';
    border = 'border-amber-100';
  } else if (isOwned && upgradeLevel > 0) {
    bg = 'from-amber-300 to-emerald-500';
    border = 'border-amber-200';
  } else if (isOwned) {
    bg = 'from-emerald-300 to-emerald-600';
    border = 'border-emerald-100';
  } else if (isRare) {
    bg = 'from-fuchsia-400 via-violet-500 to-amber-400';
    border = 'border-fuchsia-200';
  } else if (isFullRival) {
    bg = 'from-rose-400 to-red-700';
    border = 'border-rose-200';
  }

  const stars = explicitStars ?? computeStarRating(valuation, isLegendary, isRare);

  return { bg, border, Icon, stars };
}

interface HexPropertyBadgeProps {
  category: string;
  isOwned?: boolean;
  isFullRival?: boolean;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  upgradeLevel?: number;
  justUpgraded?: boolean;
  valuation?: number;
  badgeText?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  countryCode?: string;
  territoryTier?: TerritoryTier;
}

export function HexPropertyBadge({
  category,
  isOwned = false,
  isFullRival = false,
  isRare = false,
  isLegendary = false,
  starRating,
  upgradeLevel = 0,
  justUpgraded = false,
  valuation = 50000,
  badgeText,
  size = 'md',
  countryCode,
  territoryTier,
}: HexPropertyBadgeProps) {
  const { bg, Icon, stars } = getCategoryHexTheme(
    category,
    isOwned,
    isFullRival,
    valuation,
    isRare,
    isLegendary,
    upgradeLevel,
    justUpgraded,
    starRating
  );

  const legendaryActive = isLegendary || stars >= 5;

  const dims =
    size === 'lg'
      ? 'w-12 h-14'
      : size === 'sm'
        ? 'w-8 h-9'
        : size === 'xs'
          ? 'w-7 h-8'
          : 'w-10 h-11';
  const iconDim =
    size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3.5 h-3.5' : size === 'xs' ? 'w-3 h-3' : 'w-4 h-4';

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${
        justUpgraded ? 'scale-110 transition-transform duration-300' : ''
      }`}
    >
      {legendaryActive && (
        <span
          aria-hidden="true"
          className="absolute inset-0 -m-1.5 rounded-full bg-gradient-to-tr from-amber-300/45 via-fuchsia-400/35 to-cyan-300/45 animate-legendary-pulse pointer-events-none"
        />
      )}

      {(justUpgraded || upgradeLevel > 0) && (
        <div
          className={`relative z-[2] mb-0.5 px-1 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[8px] font-extrabold flex items-center gap-0.5 shadow-[0_0_12px_rgba(251,191,36,0.9)] ${
            justUpgraded ? 'animate-bounce' : ''
          }`}
        >
          <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
          {upgradeLevel > 0 && <span>{upgradeLevel}</span>}
        </div>
      )}

      <div className="relative z-[2] prop-3d-hex">
        <div
          className={`${dims} hex-badge p-[2px] flex items-center justify-center ${
            justUpgraded
              ? 'bg-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.9)]'
              : legendaryActive
                ? 'bg-gradient-to-r from-amber-200 via-yellow-300 to-fuchsia-300 animate-legendary-shimmer shadow-[0_0_18px_rgba(251,191,36,0.9)]'
                : isRare
                  ? 'bg-fuchsia-300 shadow-[0_0_14px_rgba(217,70,239,0.7)]'
                  : 'bg-slate-950 shadow-[0_4px_10px_rgba(0,0,0,0.45)]'
          }`}
        >
          <div
            className={`w-full h-full hex-badge bg-gradient-to-b ${bg} flex items-center justify-center text-slate-950`}
          >
            {(territoryTier === 'country' || (category.toLowerCase().includes('negara') && countryCode)) ? (
              <CountryFlagSvg
                countryCode={countryCode || 'ID'}
                className={
                  size === 'lg'
                    ? 'w-7 h-5'
                    : size === 'sm'
                      ? 'w-5 h-3.5'
                      : size === 'xs'
                        ? 'w-4 h-3'
                        : 'w-6 h-4'
                }
              />
            ) : territoryTier === 'city' || category.toLowerCase().startsWith('kota') ? (
              <TerritoryLuxuryIcon tier="city" className={iconDim} />
            ) : territoryTier === 'regency' || category.toLowerCase().includes('kabupaten') ? (
              <TerritoryLuxuryIcon tier="regency" className={iconDim} />
            ) : (
              <Icon className={`${iconDim} stroke-[2.2]`} />
            )}
          </div>
        </div>

        {badgeText && (
          <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded bg-slate-950 border border-cyan-300/70 text-white font-mono text-[9px] font-bold flex items-center justify-center shadow">
            {badgeText}
          </span>
        )}

        {(isRare || legendaryActive) && (
          <span
            title={
              legendaryActive
                ? 'Ikon Bintang 5 Legendaris (2 Mata Uang)'
                : 'Properti Langka (2 Mata Uang)'
            }
            className={`absolute -top-1 -left-1.5 w-4 h-4 rounded-full border border-white text-white flex items-center justify-center shadow ${
              legendaryActive ? 'bg-amber-500' : 'bg-fuchsia-500'
            }`}
          >
            <Gem className="w-2.5 h-2.5" />
          </span>
        )}
      </div>

      <div className="relative z-[2] flex items-center -mt-1 gap-0.5">
        {Array.from({ length: stars }).map((_, idx) => (
          <Star
            key={idx}
            className={`${
              stars >= 5 ? 'w-2 h-2' : 'w-2.5 h-2.5'
            } text-amber-400 fill-amber-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Ilustrasi 3D Bangunan Isometrik yang diskalakan sesuai tingkat bintang (1★ hingga 5★ Mega)
 * dan level peningkatan properti ala Landlord Go.
 */
export function PropertyHeroArt({
  name,
  category,
  isRare = false,
  isLegendary = false,
  starRating,
  upgradeLevel = 0,
  justUpgraded = false,
}: {
  name: string;
  category: string;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  upgradeLevel?: number;
  justUpgraded?: boolean;
}) {
  const effectiveStars = starRating ?? (isLegendary ? 5 : isRare ? 4 : 2);
  const tier = Math.max(1, Math.min(5, effectiveStars));

  return (
    <div
      className={`prop-3d-hero relative h-36 w-full overflow-hidden flex items-start justify-between transition-colors duration-500 ${
        justUpgraded
          ? 'bg-gradient-to-b from-amber-800/95 via-[#1C388C] to-[#0B1E59]'
          : tier >= 5 || isLegendary
            ? 'bg-gradient-to-b from-[#2A1359] via-[#1C2A78] to-[#0B1E59]'
            : tier === 4 || isRare
              ? 'bg-gradient-to-b from-[#3A1361] via-[#1A2975] to-[#0B1E59]'
              : 'bg-gradient-to-b from-[#081748] via-[#122D7A] to-[#0B1E59]'
      }`}
    >
      {/* Blueprint Floor Grid */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.35) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Ambient Spotlight for 4★-5★ Mega */}
      {tier >= 4 && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-full pointer-events-none"
          style={{
            background:
              tier >= 5
                ? 'radial-gradient(circle at 50% 42%, rgba(251,191,36,0.32), rgba(168,85,247,0.12) 45%, transparent 72%)'
                : 'radial-gradient(circle at 50% 45%, rgba(217,70,239,0.26), transparent 65%)',
          }}
        />
      )}

      {/* 3D Isometric Architectural SVG */}
      <svg
        viewBox="0 0 360 150"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="leftWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tier >= 5 ? '#F59E0B' : tier >= 4 ? '#E879F9' : '#38BDF8'} />
            <stop offset="100%" stopColor={tier >= 5 ? '#92400E' : tier >= 4 ? '#6B21A8' : '#1D4ED8'} />
          </linearGradient>
          <linearGradient id="rightWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tier >= 5 ? '#B45309' : tier >= 4 ? '#9333EA' : '#1E40AF'} />
            <stop offset="100%" stopColor="#09153E" />
          </linearGradient>
          <linearGradient id="roofTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier >= 5 ? '#FDE68A' : '#A5F3FC'} />
            <stop offset="100%" stopColor={tier >= 5 ? '#F59E0B' : '#38BDF8'} />
          </linearGradient>
          <linearGradient id="holoPad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(34,211,238,0.1)" />
            <stop offset="50%" stopColor={tier >= 5 ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.4)'} />
            <stop offset="100%" stopColor="rgba(34,211,238,0.1)" />
          </linearGradient>
        </defs>

        {/* Background Skyline Silhouettes */}
        <g opacity="0.22" fill="#60A5FA">
          <rect x="18" y="64" width="24" height="70" rx="2" />
          <rect x="48" y="48" width="22" height="86" rx="2" />
          <rect x="290" y="54" width="24" height="80" rx="2" />
          <rect x="318" y="70" width="22" height="64" rx="2" />
        </g>

        {/* Isometric Base Platform */}
        <ellipse
          cx="180"
          cy="126"
          rx={tier >= 5 ? 118 : tier >= 3 ? 96 : 74}
          ry="16"
          fill="url(#holoPad)"
          stroke={tier >= 5 ? '#FBBF24' : '#38BDF8'}
          strokeWidth="1.3"
          strokeOpacity="0.65"
        />

        {/* 1★ Cozy Kiosk / Boutique */}
        {tier === 1 && (
          <g>
            <polygon points="145,86 180,72 215,86 180,100" fill="url(#roofTop)" stroke="#E0F2FE" strokeWidth="1" />
            <polygon points="145,86 180,100 180,126 145,112" fill="url(#leftWall)" stroke="#BAE6FD" strokeWidth="0.9" />
            <polygon points="215,86 180,100 180,126 215,112" fill="url(#rightWall)" stroke="#60A5FA" strokeWidth="0.9" />
            <rect x="155" y="98" width="12" height="10" rx="1.5" fill="#FEF08A" opacity="0.9" transform="skewY(21) translate(0,-58)" />
          </g>
        )}

        {/* 2★ Two-Story Commercial House */}
        {tier === 2 && (
          <g>
            <polygon points="138,70 180,53 222,70 180,87" fill="url(#roofTop)" stroke="#E0F2FE" strokeWidth="1" />
            <polygon points="138,70 180,87 180,126 138,109" fill="url(#leftWall)" stroke="#BAE6FD" strokeWidth="0.9" />
            <polygon points="222,70 180,87 180,126 222,109" fill="url(#rightWall)" stroke="#60A5FA" strokeWidth="0.9" />
            <g fill="#E0F2FE" opacity="0.85">
              <rect x="148" y="82" width="8" height="10" rx="1" />
              <rect x="161" y="87" width="8" height="10" rx="1" />
              <rect x="191" y="87" width="8" height="10" rx="1" />
              <rect x="204" y="82" width="8" height="10" rx="1" />
            </g>
          </g>
        )}

        {/* 3★ Modern Commercial Plaza */}
        {tier === 3 && (
          <g>
            {/* Side Wing */}
            <polygon points="116,86 146,74 176,86 146,98" fill="#7DD3FC" opacity="0.9" />
            <polygon points="116,86 146,98 146,124 116,112" fill="#0284C7" />
            <polygon points="176,86 146,98 146,124 176,112" fill="#1E3A8A" />
            {/* Main Tower */}
            <polygon points="146,48 184,33 222,48 184,63" fill="url(#roofTop)" stroke="#E0F2FE" strokeWidth="1" />
            <polygon points="146,48 184,63 184,126 146,111" fill="url(#leftWall)" stroke="#BAE6FD" strokeWidth="0.9" />
            <polygon points="222,48 184,63 184,126 222,111" fill="url(#rightWall)" stroke="#60A5FA" strokeWidth="0.9" />
            <g fill="#E0F2FE" opacity="0.88">
              <rect x="155" y="62" width="7" height="11" rx="1" />
              <rect x="167" y="67" width="7" height="11" rx="1" />
              <rect x="155" y="80" width="7" height="11" rx="1" />
              <rect x="167" y="85" width="7" height="11" rx="1" />
              <rect x="193" y="67" width="7" height="11" rx="1" />
              <rect x="206" y="62" width="7" height="11" rx="1" />
              <rect x="193" y="85" width="7" height="11" rx="1" />
              <rect x="206" y="80" width="7" height="11" rx="1" />
            </g>
          </g>
        )}

        {/* 4★ Executive Skyscraper Complex */}
        {tier === 4 && (
          <g>
            {/* Left Podium */}
            <polygon points="104,78 138,65 172,78 138,91" fill="#F0ABFC" />
            <polygon points="104,78 138,91 138,125 104,112" fill="#C026D3" />
            <polygon points="172,78 138,91 138,125 172,112" fill="#4C1D95" />
            {/* Right Podium */}
            <polygon points="188,78 222,65 256,78 222,91" fill="#A5F3FC" />
            <polygon points="188,78 222,91 222,125 188,112" fill="#7E22CE" />
            <polygon points="256,78 222,91 222,125 256,112" fill="#312E81" />
            {/* Center Tower */}
            <polygon points="146,34 180,20 214,34 180,48" fill="url(#roofTop)" stroke="#FAE8FF" strokeWidth="1" />
            <polygon points="146,34 180,48 180,126 146,112" fill="url(#leftWall)" stroke="#F5D0FE" strokeWidth="1" />
            <polygon points="214,34 180,48 180,126 214,112" fill="url(#rightWall)" stroke="#C084FC" strokeWidth="1" />
            <line x1="180" y1="20" x2="180" y2="8" stroke="#FDE047" strokeWidth="2.5" />
            <circle cx="180" cy="7" r="3" fill="#FDE047" />
            <g fill="#FEF9C3" opacity="0.9">
              <rect x="155" y="48" width="6" height="9" rx="1" />
              <rect x="166" y="53" width="6" height="9" rx="1" />
              <rect x="155" y="64" width="6" height="9" rx="1" />
              <rect x="166" y="69" width="6" height="9" rx="1" />
              <rect x="189" y="53" width="6" height="9" rx="1" />
              <rect x="200" y="48" width="6" height="9" rx="1" />
              <rect x="189" y="69" width="6" height="9" rx="1" />
              <rect x="200" y="64" width="6" height="9" rx="1" />
            </g>
          </g>
        )}

        {/* 5★ MEGA LANDMARK CITADEL (Menara Kembar + Kubah Emas + Sorot Cahaya) */}
        {tier >= 5 && (
          <g>
            {/* Spotlight Beams */}
            <polygon points="180,124 105,8 135,8" fill="#FBBF24" opacity="0.14" />
            <polygon points="180,124 225,8 255,8" fill="#38BDF8" opacity="0.14" />
            {/* Hologram Halo Ring */}
            <ellipse
              cx="180"
              cy="60"
              rx="86"
              ry="13"
              fill="none"
              stroke="#FDE047"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.7"
            />
            {/* Left Grand Wing */}
            <polygon points="88,68 122,54 156,68 122,82" fill="#FDE68A" />
            <polygon points="88,68 122,82 122,124 88,110" fill="#D97706" stroke="#FDE68A" strokeWidth="0.8" />
            <polygon points="156,68 122,82 122,124 156,110" fill="#78350F" />
            {/* Right Grand Wing */}
            <polygon points="204,68 238,54 272,68 238,82" fill="#FDE68A" />
            <polygon points="204,68 238,82 238,124 204,110" fill="#B45309" />
            <polygon points="272,68 238,82 238,124 272,110" fill="#451A03" stroke="#FBBF24" strokeWidth="0.8" />
            {/* Mega Center Citadel */}
            <polygon points="140,34 180,18 220,34 180,50" fill="url(#roofTop)" stroke="#FEF3C7" strokeWidth="1.2" />
            <polygon points="140,34 180,50 180,128 140,112" fill="url(#leftWall)" stroke="#FEF08A" strokeWidth="1.1" />
            <polygon points="220,34 180,50 180,128 220,112" fill="url(#rightWall)" stroke="#F59E0B" strokeWidth="1.1" />
            {/* Golden Dome + Mega Spire */}
            <path d="M162 32 C162 15 198 15 198 32 Z" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1" />
            <line x1="180" y1="18" x2="180" y2="3" stroke="#FEF08A" strokeWidth="3" />
            <circle cx="180" cy="4" r="4" fill="#FFFFFF" />
            {/* Glowing Penthouse & Mega Windows */}
            <g fill="#FEF9C3" opacity="0.95">
              <rect x="148" y="48" width="7" height="10" rx="1" />
              <rect x="160" y="53" width="7" height="10" rx="1" />
              <rect x="148" y="65" width="7" height="10" rx="1" />
              <rect x="160" y="70" width="7" height="10" rx="1" />
              <rect x="148" y="82" width="7" height="10" rx="1" />
              <rect x="160" y="87" width="7" height="10" rx="1" />
              <rect x="193" y="53" width="7" height="10" rx="1" />
              <rect x="205" y="48" width="7" height="10" rx="1" />
              <rect x="193" y="70" width="7" height="10" rx="1" />
              <rect x="205" y="65" width="7" height="10" rx="1" />
              <rect x="193" y="87" width="7" height="10" rx="1" />
              <rect x="205" y="82" width="7" height="10" rx="1" />
            </g>
            {/* Golden Sparkles */}
            <circle cx="96" cy="36" r="2" fill="#FEF08A" />
            <circle cx="264" cy="34" r="2.2" fill="#67E8F9" />
            <circle cx="132" cy="18" r="1.8" fill="#FDE047" />
            <circle cx="230" cy="22" r="1.8" fill="#FDE047" />
          </g>
        )}
      </svg>

      {/* Top Tag Badge */}
      <div className="relative z-[2] m-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-cyan-400/45 text-[9px] font-bold uppercase tracking-wider text-cyan-200 max-w-[78%] truncate shadow">
        {(isRare || isLegendary || tier >= 5) && (
          <Gem
            className={`w-3 h-3 shrink-0 ${
              tier >= 5 || isLegendary ? 'text-amber-300' : 'text-fuchsia-300'
            }`}
          />
        )}
        <span className="truncate">
          {tier >= 5 ? 'MEGA 5★ · ' : tier === 4 ? 'ELIT 4★ · ' : `${tier}★ · `}
          {category} · {name.slice(0, 18)}
        </span>
        {upgradeLevel > 0 && (
          <span className="px-1 rounded bg-amber-400 text-slate-950 font-mono font-extrabold">
            +{upgradeLevel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Ikon diagram lingkaran saham 4 warna ala Landlord Go.
 */
export function PieShareIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]`}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10.5" fill="#0F172A" />
      <path d="M12,12 L12,2 A10,10 0 0,1 22,12 Z" fill="#22D3EE" />
      <path d="M12,12 L22,12 A10,10 0 0,1 12,22 Z" fill="#EF4444" />
      <path d="M12,12 L12,22 A10,10 0 0,1 2,12 Z" fill="#FACC15" />
      <path d="M12,12 L2,12 A10,10 0 0,1 12,2 Z" fill="#93C5FD" />
      <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
    </svg>
  );
}

/**
 * Visual Kartu Saham & Mesin Pencetak Saham 3D ala Gambar Referensi #2.
 * Digunakan untuk mencetak kartu saham tambahan (+10%) saat properti sudah 100% dimiliki.
 */
export function SharePrinterCardVisual({
  shareCardsCount,
  totalPropertyCards,
  propertyName,
  disabled = false,
  onPrint,
}: {
  shareCardsCount: number;
  totalPropertyCards: number;
  propertyName?: string;
  disabled?: boolean;
  onPrint?: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-300/45 bg-gradient-to-b from-[#2A9BFF] via-[#1262D6] to-[#082259] p-3 shadow-[0_10px_24px_rgba(3,18,66,0.65)]">
      {/* Header Badge Pill (Gaya Gambar #2) */}
      <div className="relative z-10 mx-auto max-w-[260px] rounded-xl bg-[#1D6EF2] border border-sky-200/45 px-3 py-1.5 flex items-center justify-center gap-2 text-white shadow-md">
        <span className="font-display text-xs font-extrabold tracking-tight">
          Kartu Saham x{shareCardsCount}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-amber-200 tabular-nums">
          <PieShareIcon className="w-4 h-4" />
          <span>{totalPropertyCards.toLocaleString('id-ID')}</span>
        </span>
      </div>

      {/* Ilustrasi 3D Printer Putih + Tumpukan Kertas + Lembar Pie-Chart Saham */}
      <div className="relative flex justify-center mt-1.5">
        <svg viewBox="0 0 280 124" className="w-full max-w-[250px] h-[106px]" aria-hidden="true">
          <defs>
            <linearGradient id="printerBodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id="paperSheetGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>

          {/* Tumpukan kertas saham di belakang */}
          <g opacity="0.9">
            <rect x="26" y="16" width="84" height="38" rx="3" fill="#CBD5E1" />
            <rect x="28" y="13" width="84" height="38" rx="3" fill="#E2E8F0" />
            <rect x="30" y="10" width="84" height="38" rx="3" fill="#F8FAFC" />
            <rect x="116" y="15" width="76" height="34" rx="3" fill="#E2E8F0" />
            <rect x="118" y="12" width="76" height="34" rx="3" fill="#FFFFFF" />
            <circle cx="156" cy="24" r="9" fill="#FACC15" opacity="0.7" />
          </g>

          {/* Badan Printer 3D Putih */}
          <rect x="36" y="34" width="208" height="44" rx="14" fill="url(#printerBodyGrad)" stroke="#BAE6FD" strokeWidth="1.2" />
          <rect x="52" y="39" width="176" height="10" rx="5" fill="#F1F5F9" />
          {/* Layar Status Kecil */}
          <rect x="122" y="47" width="28" height="14" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
          <circle cx="164" cy="54" r="3" fill="#22C55E" />
          {/* Slot Keluar Kertas */}
          <rect x="64" y="64" width="152" height="10" rx="4" fill="#0F172A" />

          {/* Lembar Kertas Keluar dengan Grafik Pie-Chart */}
          <path d="M74,69 L206,69 L186,118 L52,110 Z" fill="url(#paperSheetGrad)" stroke="#93C5FD" strokeWidth="1.2" />
          <g transform="translate(128, 92) scale(1.25, 0.72)">
            <circle cx="0" cy="0" r="24" fill="#93C5FD" />
            <path d="M0,0 L0,-24 A24,24 0 0,1 23,-7 Z" fill="#2DD4BF" />
            <path d="M0,0 L23,-7 A24,24 0 0,1 21,12 Z" fill="#EF4444" />
            <path d="M0,0 L21,12 A24,24 0 0,1 -20,13 Z" fill="#FACC15" />
            <path d="M0,0 L-20,13 A24,24 0 0,1 0,-24 Z" fill="#BFDBFE" />
          </g>
        </svg>
      </div>

      {onPrint && (
        <div className="mt-1 space-y-1.5">
          {propertyName && (
            <div className="text-[10px] text-center text-sky-100/95">
              Gunakan 1 Kartu Saham untuk mencetak <strong className="text-amber-200">+10% Saham Baru</strong> di {propertyName} meski 100% dimiliki pemain lain.
            </div>
          )}
          <button
            type="button"
            disabled={disabled || shareCardsCount <= 0}
            onClick={onPrint}
            className="btn-3d w-full min-h-[38px] rounded-xl bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-400 text-slate-950 font-display font-extrabold text-[11px] tracking-wide uppercase hover:brightness-105 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 cursor-pointer inline-flex items-center justify-center gap-1.5 shadow"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              {shareCardsCount > 0
                ? `Cetak +10% Dengan Kartu Saham (Sisa ${shareCardsCount})`
                : 'Kartu Saham Habis (Beli di Bank / Kotak Hadiah)'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
