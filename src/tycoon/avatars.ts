import { FrameId, TycoonState } from './types';

export type AvatarGender = 'male' | 'female';
export type AvatarUnlockType = 'starter' | 'rank' | 'event';

export interface AvatarDef {
  id: string;
  label: string;
  gender: AvatarGender;
  src: string;
  unlockType: AvatarUnlockType;
  unlockLabel: string;
  requiredMaxRank?: number;
  requiredEventId?: string;
}

export interface FrameDef {
  id: FrameId;
  name: string;
  tierLabel: string;
  tierOrder: number;
  ringGradient: string;
  innerRingClass: string;
  outerAuraClass: string;
  glowShadow: string;
  badgeBg: string;
  shimmer?: boolean;
  unlockType: AvatarUnlockType;
  unlockLabel: string;
  requiredLevel?: number;
  requiredMaxRank?: number;
  requiredEventId?: string;
}

export const FRAME_CATALOG: FrameDef[] = [
  {
    id: 'bronze',
    name: 'Bingkai Perunggu',
    tierLabel: 'Tingkat 1 · Perunggu',
    tierOrder: 1,
    ringGradient: 'from-amber-800 via-orange-400 to-amber-900',
    innerRingClass: 'border border-amber-300/45',
    outerAuraClass: '',
    glowShadow: 'shadow-[0_0_10px_rgba(217,119,6,0.45)]',
    badgeBg: 'bg-gradient-to-r from-amber-700 to-orange-500 text-white',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'silver',
    name: 'Bingkai Perak',
    tierLabel: 'Tingkat 2 · Perak',
    tierOrder: 2,
    ringGradient: 'from-slate-100 via-slate-400 to-slate-200',
    innerRingClass: 'border border-white/60',
    outerAuraClass: 'ring-1 ring-slate-200/35',
    glowShadow: 'shadow-[0_0_13px_rgba(203,213,225,0.6)]',
    badgeBg: 'bg-gradient-to-r from-slate-200 to-slate-400 text-slate-950',
    unlockType: 'rank',
    unlockLabel: 'Level 3 atau Top 75',
    requiredLevel: 3,
    requiredMaxRank: 75,
  },
  {
    id: 'gold',
    name: 'Bingkai Emas',
    tierLabel: 'Tingkat 3 · Emas',
    tierOrder: 3,
    ringGradient: 'from-yellow-200 via-amber-400 to-yellow-600',
    innerRingClass: 'border border-yellow-100/80',
    outerAuraClass: 'ring-1 ring-amber-300/50',
    glowShadow: 'shadow-[0_0_16px_rgba(251,191,36,0.7)]',
    badgeBg: 'bg-gradient-to-r from-yellow-300 to-amber-500 text-slate-950',
    unlockType: 'rank',
    unlockLabel: 'Level 5 atau Top 30',
    requiredLevel: 5,
    requiredMaxRank: 30,
  },
  {
    id: 'emerald',
    name: 'Bingkai Zamrud',
    tierLabel: 'Tingkat 4 · Zamrud',
    tierOrder: 4,
    ringGradient: 'from-emerald-200 via-teal-400 to-emerald-600',
    innerRingClass: 'border border-emerald-200/80',
    outerAuraClass: 'ring-2 ring-emerald-400/40',
    glowShadow: 'shadow-[0_0_18px_rgba(16,185,129,0.75)]',
    badgeBg: 'bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950',
    shimmer: true,
    unlockType: 'event',
    unlockLabel: 'Event Juragan Properti',
    requiredEventId: 'event_property_baron',
  },
  {
    id: 'diamond',
    name: 'Bingkai Berlian',
    tierLabel: 'Tingkat 5 · Berlian',
    tierOrder: 5,
    ringGradient: 'from-cyan-200 via-sky-400 to-fuchsia-400',
    innerRingClass: 'border-2 border-cyan-100/90',
    outerAuraClass: 'ring-2 ring-cyan-300/55',
    glowShadow: 'shadow-[0_0_20px_rgba(56,189,248,0.85)]',
    badgeBg: 'bg-gradient-to-r from-cyan-300 via-sky-400 to-fuchsia-400 text-slate-950',
    shimmer: true,
    unlockType: 'event',
    unlockLabel: 'Event Raja Lelang atau Top 10',
    requiredMaxRank: 10,
    requiredEventId: 'event_auction_shark',
  },
  {
    id: 'royal',
    name: 'Bingkai Raja Tanah',
    tierLabel: 'Tingkat 6 · Legenda',
    tierOrder: 6,
    ringGradient: 'from-amber-200 via-rose-400 to-yellow-300',
    innerRingClass: 'border-2 border-amber-100',
    outerAuraClass: 'ring-2 ring-amber-400/65',
    glowShadow: 'shadow-[0_0_24px_rgba(251,191,36,0.92)]',
    badgeBg: 'bg-gradient-to-r from-amber-300 via-rose-400 to-yellow-300 text-slate-950',
    shimmer: true,
    unlockType: 'rank',
    unlockLabel: 'Top 5 atau Event Ikon 5★',
    requiredMaxRank: 5,
    requiredEventId: 'event_legend_5star',
  },
  {
    id: 'cosmic',
    name: 'Bingkai Kosmik',
    tierLabel: 'Tingkat 7 · Kosmik',
    tierOrder: 7,
    ringGradient: 'from-violet-300 via-fuchsia-500 to-cyan-300',
    innerRingClass: 'border-2 border-fuchsia-200',
    outerAuraClass: 'ring-2 ring-fuchsia-400/70',
    glowShadow: 'shadow-[0_0_26px_rgba(217,70,239,0.9)]',
    badgeBg: 'bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 text-slate-950',
    shimmer: true,
    unlockType: 'rank',
    unlockLabel: 'Level 8 atau Top 3',
    requiredLevel: 8,
    requiredMaxRank: 3,
  },
  {
    id: 'immortal',
    name: 'Bingkai Kaisar Abadi',
    tierLabel: 'Tingkat 8 · Kaisar',
    tierOrder: 8,
    ringGradient: 'from-yellow-200 via-cyan-300 to-rose-400',
    innerRingClass: 'border-2 border-white',
    outerAuraClass: 'ring-2 ring-amber-300/85',
    glowShadow: 'shadow-[0_0_30px_rgba(250,204,21,0.98)]',
    badgeBg: 'bg-gradient-to-r from-yellow-300 via-white to-cyan-300 text-slate-950',
    shimmer: true,
    unlockType: 'rank',
    unlockLabel: 'Level 10 atau Rank #1',
    requiredLevel: 10,
    requiredMaxRank: 1,
  },
];

export function getFrameById(id?: FrameId): FrameDef {
  return FRAME_CATALOG.find((f) => f.id === id) ?? FRAME_CATALOG[0];
}

export const AVATAR_CATALOG: AvatarDef[] = [
  // Foto Spesial Pengguna & Foto 3D Baru (Terbuka Starter)
  {
    id: 'female_15',
    label: 'Cyahh',
    gender: 'female',
    src: '/src/assets/images/avatar_cyahh_3d_1796045354591.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka (Foto 3D Cyahh)',
  },
  {
    id: 'female_14',
    label: 'Nawang Asih',
    gender: 'female',
    src: '/src/assets/images/avatar_female_seven_1795969043857.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka (Foto 3D Spesial)',
  },
  // Starter Pria & Wanita (Terbuka sejak awal)
  {
    id: 'male_1',
    label: 'Sandhy Korompot',
    gender: 'male',
    src: '/src/assets/images/avatar_male_one_1795962264416.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'male_2',
    label: 'Lucas Vance',
    gender: 'male',
    src: '/src/assets/images/avatar_male_two_1795962265570.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'male_3',
    label: 'Marcus Cole',
    gender: 'male',
    src: '/src/assets/images/avatar_male_three_1795962266020.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'female_1',
    label: 'Sari Wijaya',
    gender: 'female',
    src: '/src/assets/images/avatar_female_one_1795962266211.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'female_2',
    label: 'Astrid Lind',
    gender: 'female',
    src: '/src/assets/images/avatar_female_two_1795962266161.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  {
    id: 'female_3',
    label: 'Camila Vega',
    gender: 'female',
    src: '/src/assets/images/avatar_female_three_1795962266985.jpg',
    unlockType: 'starter',
    unlockLabel: 'Terbuka Sejak Awal',
  },
  // Avatar 3D Eksklusif Event & Rank
  {
    id: 'male_4',
    label: 'Dimas Aditya',
    gender: 'male',
    src: '/src/assets/images/avatar_male_four_1795966603151.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Penjelajah Dunia',
    requiredEventId: 'event_gps_explorer',
  },
  {
    id: 'female_4',
    label: 'Nadia Azzahra',
    gender: 'female',
    src: '/src/assets/images/avatar_female_four_1795966604069.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Penjelajah Dunia',
    requiredEventId: 'event_gps_explorer',
  },
  {
    id: 'male_5',
    label: 'Kenji Tan',
    gender: 'male',
    src: '/src/assets/images/avatar_male_five_1795966603592.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Juragan Properti',
    requiredEventId: 'event_property_baron',
  },
  {
    id: 'female_5',
    label: 'Elena Rostova',
    gender: 'female',
    src: '/src/assets/images/avatar_female_five_1795966605857.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Juragan Properti',
    requiredEventId: 'event_property_baron',
  },
  {
    id: 'male_6',
    label: 'Tariq Al-Mansur',
    gender: 'male',
    src: '/src/assets/images/avatar_male_six_1795966603990.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Raja Lelang',
    requiredEventId: 'event_auction_shark',
  },
  {
    id: 'female_6',
    label: 'Amara Okafor',
    gender: 'female',
    src: '/src/assets/images/avatar_female_six_1795966605699.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Raja Lelang',
    requiredEventId: 'event_auction_shark',
  },
  {
    id: 'male_7',
    label: 'Bima Nusantara',
    gender: 'male',
    src: '/src/assets/images/avatar_male_seven_3d_1796038957169.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 75',
    requiredMaxRank: 75,
  },
  {
    id: 'female_7',
    label: 'Putri Maharani',
    gender: 'female',
    src: '/src/assets/images/avatar_female_seven_3d_1796039032368.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 75',
    requiredMaxRank: 75,
  },
  {
    id: 'male_8',
    label: 'Bagas Saputra',
    gender: 'male',
    src: '/src/assets/images/avatar_male_eight_3d_1796038957111.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 50',
    requiredMaxRank: 50,
  },
  {
    id: 'female_8',
    label: 'Dewi Lestari',
    gender: 'female',
    src: '/src/assets/images/avatar_female_eight_3d_1796039031748.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 50',
    requiredMaxRank: 50,
  },
  {
    id: 'male_9',
    label: 'Fajar Mahendra',
    gender: 'male',
    src: '/src/assets/images/avatar_male_nine_3d_1796039032269.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 30',
    requiredMaxRank: 30,
  },
  {
    id: 'female_9',
    label: 'Citra Kirana',
    gender: 'female',
    src: '/src/assets/images/avatar_female_nine_3d_1796039031500.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 30',
    requiredMaxRank: 30,
  },
  {
    id: 'male_10',
    label: 'Reza Gunawan',
    gender: 'male',
    src: '/src/assets/images/avatar_male_ten_3d_1796038958861.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 20',
    requiredMaxRank: 20,
  },
  {
    id: 'female_10',
    label: 'Maya Puspita',
    gender: 'female',
    src: '/src/assets/images/avatar_female_ten_3d_1796039032280.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 20',
    requiredMaxRank: 20,
  },
  {
    id: 'male_11',
    label: 'Hendro Kusuma',
    gender: 'male',
    src: '/src/assets/images/avatar_male_eleven_3d_1796038959046.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 10',
    requiredMaxRank: 10,
  },
  {
    id: 'female_11',
    label: 'Tari Kartika',
    gender: 'female',
    src: '/src/assets/images/avatar_female_eleven_3d_1796039032309.jpg',
    unlockType: 'rank',
    unlockLabel: 'Peringkat Top 10',
    requiredMaxRank: 10,
  },
  {
    id: 'male_12',
    label: 'Galih Permana',
    gender: 'male',
    src: '/src/assets/images/avatar_male_twelve_3d_1796038959858.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Pemburu Ikon 5★',
    requiredEventId: 'event_legend_5star',
  },
  {
    id: 'female_12',
    label: 'Rina Anggraini',
    gender: 'female',
    src: '/src/assets/images/avatar_female_twelve_3d_1796039031216.jpg',
    unlockType: 'event',
    unlockLabel: 'Event Pemburu Ikon 5★',
    requiredEventId: 'event_legend_5star',
  },
  {
    id: 'male_13',
    label: 'Arif Rahman',
    gender: 'male',
    src: '/src/assets/images/avatar_male_thirteen_3d_1796038962402.jpg',
    unlockType: 'rank',
    unlockLabel: 'Khusus Juara Rank #1–#3',
    requiredMaxRank: 3,
  },
  {
    id: 'female_13',
    label: 'Nabila Syifa',
    gender: 'female',
    src: '/src/assets/images/avatar_female_thirteen_3d_1796039032075.jpg',
    unlockType: 'rank',
    unlockLabel: 'Khusus Juara Rank #1–#3',
    requiredMaxRank: 3,
  },
];

export function isAvatarUnlocked(
  av: AvatarDef,
  state: TycoonState,
  currentRank: number
): boolean {
  if (av.unlockType === 'starter') return true;
  if (state.devModeUnlocked) return true;
  if (state.unlockedAvatarIds?.includes(av.id)) return true;
  if (av.requiredMaxRank && currentRank > 0 && currentRank <= av.requiredMaxRank) return true;
  if (av.requiredEventId && state.claimedEventIds?.includes(av.requiredEventId)) return true;
  return false;
}

export function isFrameUnlocked(
  frame: FrameDef,
  state: TycoonState,
  currentLevel: number,
  currentRank: number
): boolean {
  if (frame.unlockType === 'starter') return true;
  if (state.devModeUnlocked) return true;
  if (state.unlockedFrameIds?.includes(frame.id)) return true;
  if (frame.requiredLevel && currentLevel >= frame.requiredLevel) return true;
  if (frame.requiredMaxRank && currentRank > 0 && currentRank <= frame.requiredMaxRank) return true;
  if (frame.requiredEventId && state.claimedEventIds?.includes(frame.requiredEventId)) return true;
  return false;
}

export function getAvatarById(id?: string): AvatarDef {
  return AVATAR_CATALOG.find((a) => a.id === id) ?? AVATAR_CATALOG[0];
}
