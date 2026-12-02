/// <reference types="google.maps" />
import {
  AgentSkillId,
  AmenityId,
  DiscoveredVenue,
  FeedComment,
  FeedReactionType,
  FrameId,
  GiftBoxReward,
  GlobalFeedItem,
  LocalRival,
  OwnedProperty,
  ShareholderDisplay,
  SharedShareholder,
  SkillId,
  TerritoryTier,
  TimedRandomEvent,
  TycoonState,
  WeatherCondition,
  WeatherInfo,
} from './types';
import { AVATAR_CATALOG } from './avatars';

export const STARTING_CASH = 50000;
export const STARTING_COINS = 50;
export const STARTING_DIAMONDS = 25;
export const STARTING_SHARE_CARDS = 3;
export const SHARE_CARD_PACK_100_DIAMONDS = 40;
export const SHARE_CARD_PACKS: Array<{
  id: string;
  cards: number;
  diamondCost: number;
  label: string;
  tag: string;
}> = [
  { id: 'pack_100', cards: 100, diamondCost: 40, label: 'Pilihan #1 · 100 Kartu Saham', tag: 'Hemat Awal' },
  { id: 'pack_500', cards: 500, diamondCost: 175, label: 'Pilihan #2 · 500 Kartu Saham', tag: 'Populer' },
  { id: 'pack_1000', cards: 1000, diamondCost: 320, label: 'Pilihan #3 · 1.000 Kartu Saham', tag: 'Sultan VIP' },
];
export const SEASON_DURATION_MS = 15 * 60 * 1000; // 15 menit
export const GIFT_BOX_COOLDOWN_MS = 30 * 60 * 1000; // 30 menit
export const AGENT_DISPATCH_COOLDOWN_MS = 20 * 1000; // 20 detik jeda kirim agen
export const AGENT_AIRPLANE_SPEED_KMH = 880; // Kecepatan pesawat jet komersial (~880 km/jam)
export const RENT_COMBO_WINDOW_MS = 10 * 1000; // 10 detik untuk sambung Rent Combo
export const RENT_DROP_LIFETIME_MS = 22 * 1000; // 22 detik sebelum tiket sewa kedaluwarsa
export const DEV_PASSCODE = '2710';

export function getAvailableShareCardCapacity(_currentCards: number): number {
  return Number.POSITIVE_INFINITY;
}

export function deriveFriendCode(seed: string): string {
  const clean = seed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffixA = clean.slice(-3).padStart(3, 'X');
  const suffixB = (Math.abs(hash) % 46656).toString(36).toUpperCase().padStart(3, '0');
  return `TT-${suffixA}${suffixB}`;
}

export interface VipPackDef {
  id: 'vip_7d' | 'vip_30d';
  label: string;
  days: number;
  durationMs: number;
  diamondCost: number;
  tag: string;
  perks: string[];
}

export const VIP_PACKS: VipPackDef[] = [
  {
    id: 'vip_7d',
    label: 'VIP Pass · 7 Hari',
    days: 7,
    durationMs: 7 * 24 * 60 * 60 * 1000,
    diamondCost: 45,
    tag: 'Mingguan',
    perks: ['+25% Sewa Properti', '-20% Waktu Berkas', 'Lencana Mahkota VIP'],
  },
  {
    id: 'vip_30d',
    label: 'VIP Pass · 30 Hari',
    days: 30,
    durationMs: 30 * 24 * 60 * 60 * 1000,
    diamondCost: 140,
    tag: 'Hemat 22% · Bulanan',
    perks: ['+25% Sewa Properti', '-20% Waktu Berkas', 'Lencana Mahkota VIP'],
  },
];

export function isVipActive(state: Pick<TycoonState, 'vipExpiresAt'>, nowMs: number = Date.now()): boolean {
  return typeof state.vipExpiresAt === 'number' && state.vipExpiresAt > nowMs;
}

export function getVipRemainingLabel(vipExpiresAt: number, nowMs: number = Date.now()): string {
  const diff = Math.max(0, vipExpiresAt - nowMs);
  if (diff <= 0) return 'Tidak Aktif';
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days > 0) return `${days}h ${hours}j`;
  const mins = Math.max(1, Math.floor((diff % (60 * 60 * 1000)) / 60000));
  return `${hours}j ${mins}m`;
}

export const DEV_ACCOUNT_EMAIL = 'sandhykorompot2@gmail.com';

export function isDeveloperEmail(email?: string | null): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === DEV_ACCOUNT_EMAIL;
}

export const GAME_SHARE_URL = 'https://ais-pre-no7rzebcctpro3zo7yo7ew-1023110230550.asia-east1.run.app';

export async function shareGameInvite(
  playerName: string,
  friendCode: string
): Promise<'shared' | 'copied' | 'failed'> {
  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const isPrivateOrDevHost =
    !rawOrigin ||
    !rawOrigin.startsWith('http') ||
    rawOrigin.includes('ais-dev-') ||
    rawOrigin.includes('aistudio.google.com') ||
    rawOrigin.includes('localhost') ||
    rawOrigin.includes('127.0.0.1') ||
    rawOrigin.includes('0.0.0.0');
  const shareUrl = isPrivateOrDevHost ? GAME_SHARE_URL : rawOrigin;
  const text = `Ayo main Tuan Tanah Tycoon bareng aku (${playerName})! Bangun kerajaan properti dunia nyata pakai GPS & kalahkan peringkat global. Kode Temanku: ${friendCode}`;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: 'Tuan Tanah Tycoon 1.0',
        text,
        url: shareUrl,
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'failed';
    }
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      return 'copied';
    }
  } catch {
    // ignore
  }
  return 'failed';
}

export function getTerritoryShareCardRatePerPct(territoryTier?: TerritoryTier): number {
  if (!territoryTier) return 0;
  if (territoryTier === 'country') return 5000;
  if (territoryTier === 'regency') return 2500;
  return 1000;
}

export function getTerritoryShareCardCost(
  territoryTier?: TerritoryTier,
  sharePercent: number = 10
): number {
  if (!territoryTier || sharePercent <= 0) return 0;
  const rate = getTerritoryShareCardRatePerPct(territoryTier);
  return Math.max(rate, Math.round(sharePercent * rate));
}

export interface TerritoryShareCalculation {
  territoryTier?: TerritoryTier;
  sharePercent: number;
  shareCardRatePerPct: number;
  shareCardCost: number;
  cashCostBeforeDiscount: number;
  discountRate: number;
  cashCost: number;
  maxAffordablePctByCash: number;
  maxAffordablePctByCards: number;
  maxPurchasablePct: number;
  missingCash: number;
  missingCards: number;
  canAfford: boolean;
}

/**
 * Kalkulasi otomatis pembelian saham berdasarkan tier wilayah:
 * - Negara: 5.000 Kartu Saham per 1% + Kas sesuai valuasi Landlord Go
 * - Kabupaten: 2.500 Kartu Saham per 1% + Kas
 * - Kota: 1.000 Kartu Saham per 1% + Kas
 * - Properti reguler: 0 Kartu Saham + Kas
 */
export function calculateTerritorySharePurchase(params: {
  valuation: number;
  territoryTier?: TerritoryTier;
  sharePercent: number;
  availableSharePercent: number;
  negotiatorDiscountRate?: number;
  playerCash: number;
  playerShareCards: number;
}): TerritoryShareCalculation {
  const maxOpenPct = Math.max(0, Math.floor(params.availableSharePercent));
  const clampedPct = maxOpenPct >= 1 ? Math.max(1, Math.min(maxOpenPct, Math.round(params.sharePercent))) : 0;
  const discountRate = Math.max(0, Math.min(0.6, params.negotiatorDiscountRate ?? 0));
  const shareCardRatePerPct = getTerritoryShareCardRatePerPct(params.territoryTier);

  const cashPer1Pct = (params.valuation / 100) * (1 - discountRate);
  const cashCostBeforeDiscount = clampedPct > 0 ? Math.round((params.valuation * clampedPct) / 100) : 0;
  const cashCost = clampedPct > 0 ? Math.round(cashPer1Pct * clampedPct) : 0;
  const shareCardCost =
    clampedPct > 0 && params.territoryTier
      ? getTerritoryShareCardCost(params.territoryTier, clampedPct)
      : 0;

  const maxAffordablePctByCash =
    cashPer1Pct > 0 ? Math.min(maxOpenPct, Math.floor(Math.max(0, params.playerCash) / cashPer1Pct)) : maxOpenPct;
  const maxAffordablePctByCards =
    shareCardRatePerPct > 0
      ? Math.min(maxOpenPct, Math.floor(Math.max(0, params.playerShareCards) / shareCardRatePerPct))
      : maxOpenPct;
  const maxPurchasablePct = Math.max(0, Math.min(maxOpenPct, maxAffordablePctByCash, maxAffordablePctByCards));

  const missingCash = Math.max(0, cashCost - Math.max(0, params.playerCash));
  const missingCards = Math.max(0, shareCardCost - Math.max(0, params.playerShareCards));

  return {
    territoryTier: params.territoryTier,
    sharePercent: clampedPct,
    shareCardRatePerPct,
    shareCardCost,
    cashCostBeforeDiscount,
    discountRate,
    cashCost,
    maxAffordablePctByCash,
    maxAffordablePctByCards,
    maxPurchasablePct,
    missingCash,
    missingCards,
    canAfford: clampedPct >= 1 && missingCash === 0 && missingCards === 0,
  };
}

export function getLawyerHireCost(currentLawyersCount: number): {
  cash: number;
  diamonds: number;
} {
  const extra = Math.max(0, currentLawyersCount - 2);
  return {
    cash: Math.round(120_000 * Math.pow(1.85, extra)),
    diamonds: 12 + extra * 8,
  };
}

export function getDynamicDiamondCashRate(nowMs: number = Date.now()): {
  ratePerDiamond: number;
  prevRatePerDiamond: number;
  trend: 'up' | 'down';
  deltaPct: number;
  cycleSamples: number[];
} {
  const calcAt = (tMs: number) => {
    const phase = (tMs / 360_000) * Math.PI * 2; // siklus utama 6 menit
    const harmonic = (tMs / 135_000) * Math.PI * 2;
    const wave = Math.sin(phase) * 0.72 + Math.cos(harmonic) * 0.28;
    return Math.round(6500 + wave * 2900); // berkisar $3.600 - $9.400 per 1 Berlian
  };
  const ratePerDiamond = calcAt(nowMs);
  const prevRatePerDiamond = calcAt(nowMs - 15_000);
  const trend: 'up' | 'down' = ratePerDiamond >= prevRatePerDiamond ? 'up' : 'down';
  const deltaPct =
    Math.round(((ratePerDiamond - prevRatePerDiamond) / Math.max(1, prevRatePerDiamond)) * 1000) /
    10;
  const cycleSamples: number[] = [];
  for (let i = 11; i >= 0; i--) {
    cycleSamples.push(calcAt(nowMs - i * 25_000));
  }
  return {
    ratePerDiamond,
    prevRatePerDiamond,
    trend,
    deltaPct,
    cycleSamples,
  };
}

export function getRentComboMultiplier(comboCount: number): number {
  if (comboCount <= 1) return 1.0;
  return Math.min(3.0, Math.round((1 + (comboCount - 1) * 0.25) * 100) / 100);
}

export const TOP_RANK_REWARDS = [
  { rank: 1, label: 'Peringkat #1', rewardCash: 150000, rewardCoins: 80, rewardDiamonds: 35 },
  { rank: 2, label: 'Peringkat #2', rewardCash: 85000, rewardCoins: 45, rewardDiamonds: 20 },
  { rank: 3, label: 'Peringkat #3', rewardCash: 45000, rewardCoins: 25, rewardDiamonds: 10 },
];

export const DAILY_STREAK_REWARDS = [
  { day: 1, cash: 12500, coins: 15, diamonds: 3 },
  { day: 2, cash: 18000, coins: 20, diamonds: 4 },
  { day: 3, cash: 25000, coins: 28, diamonds: 5 },
  { day: 4, cash: 35000, coins: 36, diamonds: 7 },
  { day: 5, cash: 50000, coins: 48, diamonds: 9 },
  { day: 6, cash: 70000, coins: 60, diamonds: 12 },
  { day: 7, cash: 100000, coins: 90, diamonds: 20 },
];

export const BANK_EXCHANGE_PACKS: Array<{
  id: string;
  label: string;
  diamondCost: number;
  cashGain: number;
  coinsGain: number;
  shareCardsGain?: number;
}> = [
  { id: 'cash_small', label: 'Paket Modal Cepat', diamondCost: 5, cashGain: 25000, coinsGain: 0 },
  { id: 'cash_mega', label: 'Brankas Eksekutif', diamondCost: 15, cashGain: 90000, coinsGain: 0 },
  { id: 'coins_pack', label: 'Kantong Koin Emas', diamondCost: 4, cashGain: 0, coinsGain: 35 },
  { id: 'share_cards_pack', label: 'Mesin Cetak 3 Kartu Saham', diamondCost: 8, cashGain: 0, coinsGain: 0, shareCardsGain: 3 },
];

export function getStreakRewardForDay(streakDay: number): {
  day: number;
  cash: number;
  coins: number;
  diamonds: number;
} {
  const idx = Math.max(0, Math.min(DAILY_STREAK_REWARDS.length - 1, streakDay - 1));
  return DAILY_STREAK_REWARDS[idx];
}

export function getDateOffsetStr(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(10, Math.round(meters))} m`;
  if (meters < 100_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 1000)} km`;
}

export function formatCountdown(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}j ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}d`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Menghitung durasi & kecepatan Agen ala Landlord Go:
 * - <= 250 m: Instan (0 detik)
 * - < 15 km: Kurir Kota (~80 km/j)
 * - 15-150 km: Kereta Ekspres (~220 km/j)
 * - > 150 km: Penerbangan Jet (~620 km/j)
 * Navigator mempercepat +15% per level.
 */
export function computeAgentFlightSpeedKmh(
  navigatorLevel: number,
  distMeters: number = 200_000
): number {
  const baseKmh =
    distMeters < 15_000 ? 80 : distMeters < 150_000 ? 220 : 620;
  return Math.round(baseKmh * (1 + navigatorLevel * 0.15));
}

export function getAgentTravelModeLabel(distMeters: number): string {
  if (distMeters < 15_000) return 'Kurir Kota';
  if (distMeters < 150_000) return 'Kereta Ekspres';
  return 'Pesawat Jet';
}

export function computeAgentTravelDurationSec(
  distMeters: number,
  navigatorLevel: number
): number {
  if (distMeters <= 250) return 0;
  const speedKmh = computeAgentFlightSpeedKmh(navigatorLevel, distMeters);
  const speedMps = (speedKmh * 1000) / 3600;
  return Math.max(8, Math.round(distMeters / speedMps));
}

export function getAgentCooldownMs(staminaLevel: number): number {
  return Math.max(4000, AGENT_DISPATCH_COOLDOWN_MS - staminaLevel * 1500);
}

export function computeSkipDiamondCost(remainingSec: number): number {
  if (remainingSec <= 0) return 0;
  return Math.max(1, Math.min(30, Math.ceil(remainingSec / 90)));
}

export function getWeatherModifiers(condition: WeatherCondition): {
  label: string;
  checkinMultiplier: number;
  rentMultiplier: number;
  effectText: string;
} {
  if (condition === 'storm') {
    return {
      label: 'Badai',
      checkinMultiplier: 0.7,
      rentMultiplier: 0.8,
      effectText: 'Kunjungan -30% · Sewa -20%',
    };
  }
  if (condition === 'rain') {
    return {
      label: 'Hujan',
      checkinMultiplier: 0.9,
      rentMultiplier: 1.15,
      effectText: 'Kunjungan -10% · Sewa +15%',
    };
  }
  if (condition === 'wind') {
    return {
      label: 'Berangin',
      checkinMultiplier: 1.0,
      rentMultiplier: 1.05,
      effectText: 'Kunjungan Normal · Sewa +5%',
    };
  }
  return {
    label: 'Cerah',
    checkinMultiplier: 1.15,
    rentMultiplier: 1.1,
    effectText: 'Kunjungan +15% · Sewa +10%',
  };
}

export function mapOpenMeteoWeatherCode(code: number, windSpeedKmh: number): WeatherCondition {
  if (code >= 95 || windSpeedKmh >= 45) return 'storm';
  if ((code >= 51 && code <= 86) || code === 45 || code === 48) return 'rain';
  return 'clear';
}

export async function fetchRealtimeLocationWeather(
  lat: number,
  lng: number,
  locationLabel: string
): Promise<WeatherInfo> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(
      4
    )}&longitude=${lng.toFixed(4)}&current=temperature_2m,weather_code,wind_speed_10m`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Layanan cuaca tidak tersedia');
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };
    const code = Number(data.current?.weather_code ?? 0);
    const wind = Number(data.current?.wind_speed_10m ?? 8);
    const tempC = Math.round(Number(data.current?.temperature_2m ?? 28));
    const condition = mapOpenMeteoWeatherCode(code, wind);
    const mods = getWeatherModifiers(condition);
    return {
      condition,
      tempC,
      locationLabel,
      checkinMultiplier: mods.checkinMultiplier,
      rentMultiplier: mods.rentMultiplier,
      isAuto: true,
    };
  } catch {
    const fallbackMods = getWeatherModifiers('clear');
    return {
      condition: 'clear',
      tempC: 28,
      locationLabel,
      checkinMultiplier: fallbackMods.checkinMultiplier,
      rentMultiplier: fallbackMods.rentMultiplier,
      isAuto: true,
    };
  }
}

export function getRareDiamondCost(sharePercent: number, diamondCostPer10Pct: number = 3): number {
  return Math.max(1, Math.ceil((sharePercent / 10) * diamondCostPer10Pct));
}

export interface SkillDef {
  id: SkillId;
  name: string;
  subtitle: string;
  description: string;
  maxLevel: number;
  coinCostBase: number;
  effectPerLevel: string;
}

export const SKILLS_CATALOG: SkillDef[] = [
  {
    id: 'explorer',
    name: 'Penjelajah',
    subtitle: 'Radius Pindai GPS',
    description: 'Memperluas radius pemindaian properti nyata di sekitar lokasi Agen.',
    maxLevel: 10,
    coinCostBase: 10,
    effectPerLevel: '+350 m radius pindai per level',
  },
  {
    id: 'lawyer',
    name: 'Pengacara',
    subtitle: 'Berkas & Pajak Jual',
    description: 'Mempercepat proses legal berkas akuisisi dan menurunkan pajak jual ke Bank.',
    maxLevel: 10,
    coinCostBase: 12,
    effectPerLevel: '-15% waktu berkas · -1.2% pajak jual',
  },
  {
    id: 'banker',
    name: 'Bankir',
    subtitle: 'Kapasitas Brankas',
    description: 'Meningkatkan batas maksimum kas tunai yang dapat ditampung dari sewa.',
    maxLevel: 10,
    coinCostBase: 10,
    effectPerLevel: '+$125,000 kapasitas per level',
  },
  {
    id: 'innovator',
    name: 'Inovator',
    subtitle: 'Bonus Sewa & Upgrade',
    description: 'Meningkatkan pendapatan sewa kunjungan dan hasil peningkatan fasilitas.',
    maxLevel: 10,
    coinCostBase: 15,
    effectPerLevel: '+12% hasil sewa per level',
  },
  {
    id: 'speculator',
    name: 'Spekulan',
    subtitle: 'Keunggulan Lelang',
    description: 'Mengurangi biaya pasar lelang dan menaikkan daya saing penawaran.',
    maxLevel: 10,
    coinCostBase: 12,
    effectPerLevel: '-1% biaya pasar per level',
  },
  {
    id: 'landlord',
    name: 'Tuan Tanah',
    subtitle: 'Slot Portofolio',
    description: 'Menambah jumlah maksimal properti berbeda yang bisa kamu miliki.',
    maxLevel: 10,
    coinCostBase: 14,
    effectPerLevel: '+3 slot properti per level',
  },
  {
    id: 'accountant',
    name: 'Akuntan',
    subtitle: 'Efisiensi Biaya Rawat',
    description: 'Memangkas biaya perawatan & pajak operasional harian seluruh properti.',
    maxLevel: 10,
    coinCostBase: 11,
    effectPerLevel: '-7% biaya perawatan per level',
  },
  {
    id: 'tycoon_magnet',
    name: 'Magnet Pengunjung',
    subtitle: 'Trafik Check-in VIP',
    description: 'Menarik lebih banyak tamu nyata ke lokasi propertimu untuk sewa ekstra.',
    maxLevel: 10,
    coinCostBase: 16,
    effectPerLevel: '+10% bonus kunjungan per level',
  },
];

export interface AgentSkillDef {
  id: AgentSkillId;
  name: string;
  subtitle: string;
  description: string;
  maxLevel: number;
  effectPerLevel: string;
}

export const AGENT_SKILLS_CATALOG: AgentSkillDef[] = [
  {
    id: 'navigator',
    name: 'Navigator Udara',
    subtitle: 'Kecepatan Transportasi',
    description: 'Mempercepat kurir, kereta ekspres, dan penerbangan jet Agen jarak jauh.',
    maxLevel: 10,
    effectPerLevel: '+15% kecepatan & +250 m radar',
  },
  {
    id: 'negotiator',
    name: 'Negosiator Ulung',
    subtitle: 'Diskon Harga Saham',
    description: 'Agen menawar harga akuisisi properti langsung di lokasi dengan lebih murah.',
    maxLevel: 10,
    effectPerLevel: '-2.5% biaya beli saham per level',
  },
  {
    id: 'treasure_hunter',
    name: 'Pemburu Harta',
    subtitle: 'Bonus 3 Kotak Hadiah',
    description: 'Meningkatkan tunai, Koin Emas, Berlian, dan XP dari 3 kotak hadiah tiap 30 menit.',
    maxLevel: 10,
    effectPerLevel: '+20% isi kotak hadiah per level',
  },
  {
    id: 'collector',
    name: 'Kolektor Sewa',
    subtitle: 'Bonus Sewa Lokasi',
    description: 'Meningkatkan pendapatan sewa pasif dari seluruh properti yang dikelola Agen.',
    maxLevel: 10,
    effectPerLevel: '+6% bonus sewa per level',
  },
  {
    id: 'radar_analyst',
    name: 'Analis Radar',
    subtitle: 'Sewa Aset Langka & 5★',
    description: 'Mengoptimalkan pendapatan khusus untuk properti Langka & Ikon Bintang 5.',
    maxLevel: 10,
    effectPerLevel: '+8% sewa properti Langka/5★ per level',
  },
  {
    id: 'stamina_master',
    name: 'Stamina Agen',
    subtitle: 'Jeda Tugas Lebih Singkat',
    description: 'Mengurangi waktu jeda sebelum Agen bisa diterbangkan ke misi berikutnya.',
    maxLevel: 10,
    effectPerLevel: '-1.5 detik jeda tugas per level',
  },
];

export interface AmenityDef {
  id: AmenityId;
  name: string;
  description: string;
  baseCostRatio: number;
  maxLevel: number;
}

export const AMENITIES_CATALOG: AmenityDef[] = [
  {
    id: 'wifi',
    name: 'Wi-Fi Kecepatan Tinggi',
    description: 'Menarik lebih banyak kunjungan digital harian.',
    baseCostRatio: 0.06,
    maxLevel: 5,
  },
  {
    id: 'signage',
    name: 'Papan Reklame Digital',
    description: 'Meningkatkan visibilitas & arus pengunjung lokal.',
    baseCostRatio: 0.08,
    maxLevel: 5,
  },
  {
    id: 'security',
    name: 'Keamanan Cerdas 24 Jam',
    description: 'Melindungi nilai aset dan menstabilkan tarif sewa.',
    baseCostRatio: 0.1,
    maxLevel: 5,
  },
  {
    id: 'vip',
    name: 'Lounge Eksekutif VIP',
    description: 'Menarik tamu korporat dengan tarif sewa premium.',
    baseCostRatio: 0.14,
    maxLevel: 5,
  },
  {
    id: 'renovation',
    name: 'Renovasi Gedung Utama',
    description: 'Menjadikan properti sebagai destinasi unggulan kota.',
    baseCostRatio: 0.2,
    maxLevel: 5,
  },
];

export function getPropertyOverallLevel(prop: OwnedProperty): number {
  const totalUp = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
  if (totalUp >= 20) return 5;
  if (totalUp >= 14) return 4;
  if (totalUp >= 8) return 3;
  if (totalUp >= 3) return 2;
  return 1;
}

export interface CityHub {
  id: string;
  label: string;
  country: string;
  center: { lat: number; lng: number };
}

export const WORLD_CITY_HUBS: CityHub[] = [
  { id: 'jakarta', label: 'Jakarta', country: 'ID', center: { lat: -6.1754, lng: 106.8272 } },
  { id: 'dubai', label: 'Dubai', country: 'AE', center: { lat: 25.1972, lng: 55.2744 } },
  { id: 'paris', label: 'Paris', country: 'FR', center: { lat: 48.8584, lng: 2.2945 } },
  { id: 'new_york', label: 'New York', country: 'US', center: { lat: 40.758, lng: -73.9855 } },
  { id: 'tokyo', label: 'Tokyo', country: 'JP', center: { lat: 35.6586, lng: 139.7454 } },
  { id: 'singapore', label: 'Singapura', country: 'SG', center: { lat: 1.2834, lng: 103.8607 } },
  { id: 'london', label: 'London', country: 'UK', center: { lat: 51.5007, lng: -0.1246 } },
];

export interface LegendaryLandmarkSeed {
  id: string;
  name: string;
  city: string;
  category: string;
  lat: number;
  lng: number;
  valuation: number;
  dailyCheckins: number;
}

/**
 * Daftar Landmark Ikonik Bintang 5 Dunia & Indonesia (seperti di Landlord Go).
 */
export const LEGENDARY_5_STAR_LANDMARKS: LegendaryLandmarkSeed[] = [
  {
    id: 'legend_monas',
    name: 'Monumen Nasional (Monas)',
    city: 'Jakarta Pusat, Indonesia',
    category: 'Ikon Bintang 5',
    lat: -6.175392,
    lng: 106.827153,
    valuation: 4200000,
    dailyCheckins: 480,
  },
  {
    id: 'legend_bundaran_hi',
    name: 'Bundaran HI & Plaza Indonesia',
    city: 'Jakarta Pusat, Indonesia',
    category: 'Ikon Bintang 5',
    lat: -6.19505,
    lng: 106.823,
    valuation: 3800000,
    dailyCheckins: 410,
  },
  {
    id: 'legend_borobudur',
    name: 'Candi Borobudur',
    city: 'Magelang, Indonesia',
    category: 'Ikon Bintang 5',
    lat: -7.607874,
    lng: 110.203751,
    valuation: 5500000,
    dailyCheckins: 520,
  },
  {
    id: 'legend_soekarno_hatta',
    name: 'Bandara Internasional Soekarno-Hatta',
    city: 'Tangerang, Indonesia',
    category: 'Bandara Bintang 5',
    lat: -6.125556,
    lng: 106.655833,
    valuation: 7200000,
    dailyCheckins: 680,
  },
  {
    id: 'legend_eiffel',
    name: 'Menara Eiffel',
    city: 'Paris, Prancis',
    category: 'Ikon Bintang 5',
    lat: 48.85837,
    lng: 2.294481,
    valuation: 9500000,
    dailyCheckins: 820,
  },
  {
    id: 'legend_burj_khalifa',
    name: 'Burj Khalifa',
    city: 'Dubai, Uni Emirat Arab',
    category: 'Ikon Bintang 5',
    lat: 25.197197,
    lng: 55.274376,
    valuation: 12000000,
    dailyCheckins: 910,
  },
  {
    id: 'legend_marina_bay',
    name: 'Marina Bay Sands',
    city: 'Singapura',
    category: 'Ikon Bintang 5',
    lat: 1.2834,
    lng: 103.8607,
    valuation: 8200000,
    dailyCheckins: 720,
  },
  {
    id: 'legend_tokyo_tower',
    name: 'Menara Tokyo',
    city: 'Tokyo, Jepang',
    category: 'Ikon Bintang 5',
    lat: 35.65858,
    lng: 139.745433,
    valuation: 7600000,
    dailyCheckins: 640,
  },
  {
    id: 'legend_statue_liberty',
    name: 'Patung Liberty',
    city: 'New York, Amerika Serikat',
    category: 'Ikon Bintang 5',
    lat: 40.689249,
    lng: -74.0445,
    valuation: 8800000,
    dailyCheckins: 750,
  },
  {
    id: 'legend_times_square',
    name: 'Times Square New York',
    city: 'New York, Amerika Serikat',
    category: 'Ikon Bintang 5',
    lat: 40.758,
    lng: -73.9855,
    valuation: 9100000,
    dailyCheckins: 860,
  },
  {
    id: 'legend_big_ben',
    name: 'Big Ben & Istana Westminster',
    city: 'London, Inggris',
    category: 'Ikon Bintang 5',
    lat: 51.500729,
    lng: -0.124625,
    valuation: 8400000,
    dailyCheckins: 690,
  },
  {
    id: 'legend_colosseum',
    name: 'Colosseum Roma',
    city: 'Roma, Italia',
    category: 'Ikon Bintang 5',
    lat: 41.89021,
    lng: 12.492231,
    valuation: 8600000,
    dailyCheckins: 710,
  },
  {
    id: 'legend_petronas',
    name: 'Menara Kembar Petronas',
    city: 'Kuala Lumpur, Malaysia',
    category: 'Ikon Bintang 5',
    lat: 3.15785,
    lng: 101.71165,
    valuation: 6900000,
    dailyCheckins: 590,
  },
  {
    id: 'legend_taj_mahal',
    name: 'Taj Mahal',
    city: 'Agra, India',
    category: 'Ikon Bintang 5',
    lat: 27.175145,
    lng: 78.042142,
    valuation: 8100000,
    dailyCheckins: 680,
  },
  {
    id: 'legend_sydney_opera',
    name: 'Gedung Opera Sydney',
    city: 'Sydney, Australia',
    category: 'Ikon Bintang 5',
    lat: -33.856784,
    lng: 151.215297,
    valuation: 7800000,
    dailyCheckins: 630,
  },
];

const LEGENDARY_NAME_KEYWORDS = [
  'eiffel',
  'burj khalifa',
  'monas',
  'monumen nasional',
  'liberty',
  'colosseum',
  'taj mahal',
  'marina bay',
  'petronas',
  'borobudur',
  'big ben',
  'tokyo tower',
  'menara tokyo',
  'opera house',
  'times square',
  'bundaran hi',
  'soekarno',
  'prambanan',
  'louvre',
  'golden gate',
  'empire state',
  'pyramids',
  'bandara internasional',
];

export function isNameLegendary(name: string, primaryType?: string): boolean {
  const lower = name.toLowerCase();
  if (LEGENDARY_NAME_KEYWORDS.some((kw) => lower.includes(kw))) return true;
  if (primaryType === 'airport' || primaryType === 'stadium') return true;
  return false;
}

/**
 * Cek apakah koordinat berada di lautan terbuka agar tidak ada properti muncul di laut.
 * Hanya daratan & wilayah berpenduduk nyata yang dapat memunculkan properti.
 */
export function isLikelyOcean(lat: number, lng: number): boolean {
  // Kutub Utara / Antartika terbuka
  if (lat > 72 || lat < -58) return true;

  // Samudra Pasifik Tengah (antara Asia/Australia dan Amerika)
  if (lng > 155 || lng < -130) {
    // Kecualikan Selandia Baru & Kepulauan Hawaii / Fiji
    const nearNZ = lat >= -47 && lat <= -34 && lng >= 166 && lng <= 179;
    const nearHawaii = lat >= 18.8 && lat <= 22.4 && lng >= -160.5 && lng <= -154.5;
    if (!nearNZ && !nearHawaii) return true;
  }

  // Samudra Atlantik Tengah
  if (lng > -58 && lng < -15 && lat > -55 && lat < 60) {
    // Kecualikan Brasil Timur & Karibia Timur & Islandia & Afrika Barat ujung
    const eastBrazil = lat >= -25 && lat <= 5 && lng >= -58 && lng <= -34.5;
    const iceland = lat >= 63 && lat <= 67 && lng >= -25 && lng <= -13;
    const westAfrica = lat >= 4 && lat <= 20 && lng >= -17.6 && lng <= -15;
    if (!eastBrazil && !iceland && !westAfrica) return true;
  }

  // Samudra Hindia Terbuka (di bawah Asia & barat Australia)
  if (lat < -9 && lat > -58 && lng > 48 && lng < 114) {
    // Kecualikan Madagaskar & Afrika Selatan-Timur & Pulau Jawa/Sumatra Selatan
    const madagascar = lat >= -25.8 && lat <= -11.8 && lng >= 43 && lng <= 50.6;
    const javaBali = lat >= -8.9 && lat <= -5.5 && lng >= 105 && lng <= 116;
    if (!madagascar && !javaBali) return true;
  }

  // Laut Jawa Tengah / Laut Cina Selatan terbuka jauh dari kota
  const inSouthChinaSea = lat >= 3 && lat <= 18 && lng >= 109.5 && lng <= 118.5;
  if (inSouthChinaSea) return true;

  const inBandaSea = lat >= -7.5 && lat <= -4.2 && lng >= 123.5 && lng <= 132;
  if (inBandaSea) return true;

  return false;
}

const RIVAL_FIRST_NAMES_MALE = [
  'Raka', 'Dimas', 'Bima', 'Bagas', 'Fajar', 'Reza', 'Hendro', 'Galih', 'Arif', 'Bayu',
  'Yoga', 'Dika', 'Ilham', 'Farhan', 'Kevin', 'Lucas', 'Marcus', 'Kenji', 'Tariq', 'Adrian',
  'Reno', 'Andra', 'Budi', 'Taufik', 'Iqbal', 'Naufal', 'Hafiz', 'Yusuf', 'Guntur', 'Satria',
];
const RIVAL_FIRST_NAMES_FEMALE = [
  'Sari', 'Nadia', 'Putri', 'Dewi', 'Citra', 'Maya', 'Tari', 'Rina', 'Nabila', 'Ayu',
  'Laras', 'Bella', 'Astrid', 'Camila', 'Elena', 'Amara', 'Kartika', 'Vina', 'Intan', 'Melati',
  'Shinta', 'Gita', 'Zahra', 'Kirana', 'Tiara', 'Fitri', 'Anisa', 'Wulan', 'Mega', 'Selvi',
];
const RIVAL_LAST_NAMES = [
  'Pratama', 'Wijaya', 'Kusuma', 'Saputra', 'Mahendra', 'Hidayat', 'Santoso', 'Gunawan',
  'Permana', 'Nugroho', 'Lestari', 'Maharani', 'Anggraini', 'Azzahra', 'Siregar', 'Nasution',
  'Hakim', 'Setiawan', 'Rahman', 'Puspita', 'Hartono', 'Salim', 'Tanjung', 'Utomo',
];

export const RIVAL_PROFILES: Array<{
  id: string;
  name: string;
  avatarId: string;
  gender: 'male' | 'female';
}> = Array.from({ length: 99 }, (_, idx) => {
  const isFemale = idx % 2 === 1;
  const firstPool = isFemale ? RIVAL_FIRST_NAMES_FEMALE : RIVAL_FIRST_NAMES_MALE;
  const first = firstPool[idx % firstPool.length];
  const last = RIVAL_LAST_NAMES[(idx * 7 + 3) % RIVAL_LAST_NAMES.length];
  const genderAvatars = AVATAR_CATALOG.filter((a) => a.gender === (isFemale ? 'female' : 'male'));
  const av = genderAvatars[idx % genderAvatars.length];
  return {
    id: `rival-${idx + 1}`,
    name: `${first} ${last}`,
    avatarId: av.id,
    gender: isFemale ? 'female' : 'male',
  };
});

export function createInitialLocalRivals(): LocalRival[] {
  const sampleNames = [
    'Plaza Grand Nusantara',
    'Kafe Senopati',
    'Menara Bisnis Sudirman',
    'Hotel Bintang Timur',
    'Stasiun Pusat Kota',
    'Mall Metro Raya',
  ];
  const archetypes: Array<'agresif' | 'kolektor' | 'spekulan' | 'sultan'> = [
    'sultan',
    'agresif',
    'kolektor',
    'spekulan',
  ];
  const getTierFrame = (idx: number): FrameId => {
    if (idx === 0) return 'divine';
    if (idx === 1) return 'immortal';
    if (idx < 4) return 'prismatic';
    if (idx < 7) return 'cosmic';
    if (idx < 12) return 'royal';
    if (idx < 18) return 'grandmaster';
    if (idx < 26) return 'diamond';
    if (idx < 38) return 'emerald';
    if (idx < 52) return 'rank_gold';
    if (idx < 68) return 'silver';
    if (idx < 84) return 'gold';
    return 'bronze';
  };
  return RIVAL_PROFILES.map((r, idx) => {
    const sampleVal = 16000 + (99 - idx) * 750;
    const nw = STARTING_CASH + (99 - idx) * 850 + (idx < 10 ? (10 - idx) * 9500 : 0);
    return {
      id: r.id,
      name: r.name,
      avatarId: r.avatarId,
      frameId: getTierFrame(idx),
      gender: r.gender,
      archetype: archetypes[idx % archetypes.length],
      netWorth: nw,
      propertyWealth: Math.max(sampleVal, Math.round(nw - STARTING_CASH)),
      level: idx < 5 ? 3 : idx < 25 ? 2 : 1,
      agentLevel: 1 + (idx % 5),
      propertiesCount: idx < 10 ? 3 + (idx % 3) : idx % 3 === 0 ? 2 : 1,
      totalRentCollected: (99 - idx) * 320,
      propertiesSummary: [
        {
          name: sampleNames[idx % sampleNames.length],
          category: idx % 5 === 0 ? 'Ikon Bintang 5' : 'Properti Komersial',
          percent: 15 + (idx % 25),
          value: sampleVal,
          isRare: idx % 6 === 0,
          isLegendary: idx < 12 || idx % 15 === 0,
        },
      ],
    };
  });
}

export function getRivalAvatarId(name?: string | null): string {
  if (!name) return 'male_2';
  const match = RIVAL_PROFILES.find((r) => r.name === name);
  return match?.avatarId ?? 'male_2';
}

export interface TaskDef {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardCoins: number;
  check: (state: TycoonState) => { current: number; target: number };
}

export const TYCOON_TASKS: TaskDef[] = [
  {
    id: 'first_deed',
    title: 'Akuisisi Pertama',
    description: 'Miliki saham di minimal 1 properti dunia nyata.',
    rewardCash: 15000,
    rewardCoins: 10,
    check: (s) => ({ current: Math.min(1, s.properties.length), target: 1 }),
  },
  {
    id: 'three_properties',
    title: 'Portofolio Lokal',
    description: 'Miliki saham di 3 properti berbeda sekaligus.',
    rewardCash: 35000,
    rewardCoins: 15,
    check: (s) => ({ current: Math.min(3, s.properties.length), target: 3 }),
  },
  {
    id: 'collect_checkins',
    title: 'Raja Trafik Pengunjung',
    description: 'Terima 25 pembayaran sewa kunjungan.',
    rewardCash: 25000,
    rewardCoins: 12,
    check: (s) => ({ current: Math.min(25, s.totalCheckinsCollected), target: 25 }),
  },
  {
    id: 'upgrade_venue',
    title: 'Rekayasa Nilai Level 5',
    description: 'Pasang total 5 peningkatan fasilitas di portofoliomu.',
    rewardCash: 45000,
    rewardCoins: 20,
    check: (s) => {
      const total = s.properties.reduce(
        (acc, p) => acc + Object.values(p.amenities).reduce((a, b) => a + b, 0),
        0
      );
      return { current: Math.min(5, total), target: 5 };
    },
  },
  {
    id: 'win_auction',
    title: 'Juara Lelang Global',
    description: 'Menangkan 1 perang tawaran di Pasar Lelang Global.',
    rewardCash: 60000,
    rewardCoins: 25,
    check: (s) => ({ current: Math.min(1, s.totalAuctionsWon), target: 1 }),
  },
];

export const PROPERTY_FEVER_DURATION_MS = 60 * 1000; // 60 detik 2x sewa check-in

export interface DailyTargetDef {
  id: string;
  title: string;
  description: string;
  rewardDiamonds: number;
  rewardCash: number;
  rewardCoins: number;
  check: (state: TycoonState) => { current: number; target: number };
}

export const DAILY_TARGETS_CATALOG: DailyTargetDef[] = [
  {
    id: 'daily_rent_500k',
    title: 'Kumpulkan $500k Sewa',
    description: 'Raih total $500.000 pemasukan sewa hari ini.',
    rewardDiamonds: 15,
    rewardCash: 35000,
    rewardCoins: 0,
    check: (s) => ({ current: Math.min(500000, Math.round(s.dailyRentEarnedToday ?? 0)), target: 500000 }),
  },
  {
    id: 'daily_buy_3_props',
    title: 'Kuasai 3 Properti Baru',
    description: 'Beli saham atau akuisisi 3 properti berbeda hari ini.',
    rewardDiamonds: 18,
    rewardCash: 0,
    rewardCoins: 12,
    check: (s) => ({ current: Math.min(3, s.dailyPropertiesBoughtToday ?? 0), target: 3 }),
  },
  {
    id: 'daily_combo_5',
    title: 'Klaim 5x Rent Combo',
    description: 'Ketuk tiket sewa cepat sebanyak 5 kali hari ini.',
    rewardDiamonds: 10,
    rewardCash: 20000,
    rewardCoins: 0,
    check: (s) => ({ current: Math.min(5, s.dailyCombosToday ?? 0), target: 5 }),
  },
  {
    id: 'daily_action_2',
    title: 'Upgrade / Tawar Lelang 2x',
    description: 'Pasang upgrade fasilitas atau ikuti lelang 2 kali hari ini.',
    rewardDiamonds: 12,
    rewardCash: 0,
    rewardCoins: 8,
    check: (s) => ({ current: Math.min(2, s.dailyAuctionsUpgradesToday ?? 0), target: 2 }),
  },
  {
    id: 'daily_total_shares_50',
    title: 'Total Saham (24 Jam)',
    description: 'Kumpulkan atau beli total 50% porsi saham properti dalam 24 jam.',
    rewardDiamonds: 22,
    rewardCash: 45000,
    rewardCoins: 15,
    check: (s) => ({
      current: Math.min(50, Math.round((s.dailySharesBoughtToday ?? 0) * 10) / 10),
      target: 50,
    }),
  },
];

export function syncDailyTargetsDate(state: TycoonState): TycoonState {
  const today = getDateOffsetStr(0);
  if (state.dailyTargetsDate === today) return state;
  const currentWorth = computeNetWorth(state);
  const currentCount = state.properties.length;
  const hadPriorDay = Boolean(state.dailyTargetsDate);
  return {
    ...state,
    dailyTargetsDate: today,
    dailyRentEarnedToday: 0,
    dailyPropertiesBoughtToday: 0,
    dailySharesBoughtToday: 0,
    dailyCombosToday: 0,
    dailyAuctionsUpgradesToday: 0,
    claimedDailyTargetIds: [],
    yesterdayNetWorth: hadPriorDay
      ? currentWorth
      : state.yesterdayNetWorth || STARTING_CASH,
    yesterdayPropertiesCount: hadPriorDay
      ? currentCount
      : state.yesterdayPropertiesCount ?? 0,
  };
}

export interface EventDef {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  rewardCash: number;
  rewardCoins: number;
  rewardDiamonds: number;
  unlockAvatars: string[];
  unlockFrame?: FrameId;
  unlockLabel: string;
  check: (state: TycoonState) => { current: number; target: number };
}

export const EVENTS_CATALOG: EventDef[] = [
  {
    id: 'event_gps_explorer',
    title: 'Event Penjelajah Dunia',
    subtitle: 'Kirim Agen ke 2 Lokasi',
    description: 'Tugaskan Agen memindai kota atau wilayah daratan sebanyak 2 kali.',
    rewardCash: 40000,
    rewardCoins: 15,
    rewardDiamonds: 8,
    unlockAvatars: ['male_4', 'female_4'],
    unlockLabel: 'Avatar Dimas & Nadia',
    check: (s) => ({ current: Math.min(2, s.agentDispatchCount ?? 0), target: 2 }),
  },
  {
    id: 'event_property_baron',
    title: 'Event Juragan Properti',
    subtitle: 'Miliki 3 Properti Aktif',
    description: 'Bangun kerajaan aset di 3 properti berbeda untuk membuka Bingkai Zamrud.',
    rewardCash: 75000,
    rewardCoins: 25,
    rewardDiamonds: 10,
    unlockAvatars: ['male_5', 'female_5'],
    unlockFrame: 'emerald',
    unlockLabel: 'Bingkai Zamrud + Avatar Kenji & Elena',
    check: (s) => ({ current: Math.min(3, s.properties.length), target: 3 }),
  },
  {
    id: 'event_auction_shark',
    title: 'Event Raja Lelang',
    subtitle: 'Ikut Tawar 2 Kali di Lelang',
    description: 'Ajukan minimal 2 penawaran di Pasar Lelang Global melawan rival.',
    rewardCash: 110000,
    rewardCoins: 35,
    rewardDiamonds: 12,
    unlockAvatars: ['male_6', 'female_6'],
    unlockFrame: 'diamond',
    unlockLabel: 'Bingkai Berlian + Avatar Tariq & Amara',
    check: (s) => ({ current: Math.min(2, s.bidsPlacedCount ?? 0), target: 2 }),
  },
  {
    id: 'event_legend_5star',
    title: 'Event Pemburu Ikon 5★',
    subtitle: 'Akuisisi Aset Langka / 5★',
    description: 'Miliki minimal 1 properti Langka atau Ikon Bintang 5 untuk membuka Bingkai Raja Tanah.',
    rewardCash: 180000,
    rewardCoins: 60,
    rewardDiamonds: 20,
    unlockAvatars: ['male_12', 'female_12'],
    unlockFrame: 'royal',
    unlockLabel: 'Bingkai Raja Tanah + Avatar Galih & Rina',
    check: (s) => ({
      current: Math.min(
        1,
        s.properties.filter((p) => p.isRare || p.isLegendary || (p.starRating ?? 1) >= 4).length
      ),
      target: 1,
    }),
  },
];

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function formatCategory(primaryType?: string): string {
  if (!primaryType) return 'Properti Komersial';
  const map: Record<string, string> = {
    cafe: 'Kafe',
    coffee_shop: 'Kedai Kopi',
    restaurant: 'Restoran',
    bakery: 'Toko Roti',
    hotel: 'Hotel',
    lodging: 'Hotel',
    shopping_mall: 'Pusat Perbelanjaan',
    department_store: 'Toserba',
    supermarket: 'Supermarket',
    transit_station: 'Stasiun Transit',
    train_station: 'Stasiun Kereta',
    subway_station: 'Stasiun Metro',
    airport: 'Bandara Internasional',
    museum: 'Museum',
    tourist_attraction: 'Ikon Wisata',
    park: 'Taman Kota',
    bank: 'Pusat Keuangan',
    hospital: 'Rumah Sakit',
    university: 'Universitas',
    gym: 'Klub Kebugaran',
    movie_theater: 'Bioskop',
    store: 'Toko Ritel',
    stadium: 'Stadion Utama',
  };
  if (map[primaryType]) return map[primaryType];
  return primaryType
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function computeStarRating(
  valuation: number,
  isLegendary: boolean,
  isRare: boolean
): number {
  if (isLegendary) return 5;
  if (valuation >= 1200000) return 5;
  if (isRare || valuation >= 350000) return 4;
  if (valuation >= 140000) return 3;
  if (valuation >= 65000) return 2;
  return 1;
}

export function deriveVenueEconomics(
  placeId: string,
  primaryType?: string,
  placeName: string = ''
): {
  valuation: number;
  dailyCheckins: number;
  rivalPercent: number;
  rivalOwnerName: string | null;
  rivalAvatarId: string | null;
  isRare: boolean;
  isLegendary: boolean;
  starRating: number;
  diamondCostPer10Pct: number;
} {
  const h = hashString(placeId);
  const typeMultipliers: Record<string, number> = {
    airport: 24,
    stadium: 18,
    shopping_mall: 10.5,
    tourist_attraction: 14.5,
    train_station: 7.5,
    hotel: 6.2,
    museum: 5.5,
    university: 4.8,
    hospital: 4.4,
    department_store: 3.6,
    bank: 3.2,
    supermarket: 2.6,
    restaurant: 1.9,
    cafe: 1.4,
    coffee_shop: 1.35,
    bakery: 1.2,
    park: 2.3,
  };

  const legendary = isNameLegendary(placeName, primaryType) || (primaryType === 'tourist_attraction' && h % 2 === 0);
  const isRare =
    legendary ||
    primaryType === 'airport' ||
    primaryType === 'tourist_attraction' ||
    primaryType === 'stadium' ||
    h % 5 === 0;

  const mult = ((primaryType && typeMultipliers[primaryType]) || 1.6) * (legendary ? 2.4 : isRare ? 1.55 : 1);
  const baseBand = 24000 + (h % 65) * 1000;
  const valuation = Math.round((baseBand * mult) / 500) * 500;
  const dailyCheckins = Math.max(
    14,
    Math.round((20 + (h % 58)) * Math.sqrt(mult) * (legendary ? 1.5 : isRare ? 1.3 : 1))
  );
  const starRating = computeStarRating(valuation, legendary, isRare);
  const diamondCostPer10Pct = 0;

  const rivalRoll = h % 100;
  let rivalPercent = 0;
  let rivalOwnerName: string | null = null;
  let rivalAvatarId: string | null = null;
  if (rivalRoll < 8) {
    rivalPercent = 100;
    const r = RIVAL_PROFILES[h % RIVAL_PROFILES.length];
    rivalOwnerName = r.name;
    rivalAvatarId = r.avatarId;
  } else if (rivalRoll < 42) {
    rivalPercent = 15 + (h % 45);
    const r = RIVAL_PROFILES[h % RIVAL_PROFILES.length];
    rivalOwnerName = r.name;
    rivalAvatarId = r.avatarId;
  }

  return {
    valuation,
    dailyCheckins,
    rivalPercent,
    rivalOwnerName,
    rivalAvatarId,
    isRare,
    isLegendary: legendary || starRating === 5,
    starRating,
    diamondCostPer10Pct,
  };
}

export function getNearbyLegendaryLandmarks(
  lat: number,
  lng: number,
  maxRadiusMeters: number = 25000
): DiscoveredVenue[] {
  return LEGENDARY_5_STAR_LANDMARKS.filter(
    (lm) => distanceMeters(lat, lng, lm.lat, lm.lng) <= maxRadiusMeters
  ).map((lm) => ({
    placeId: lm.id,
    name: lm.name,
    address: lm.city,
    regionLabel: lm.city,
    category: lm.category,
    lat: lm.lat,
    lng: lm.lng,
    valuation: lm.valuation,
    dailyCheckins: lm.dailyCheckins,
    rivalPercent: 20,
    rivalOwnerName: RIVAL_PROFILES[hashString(lm.id) % RIVAL_PROFILES.length].name,
    rivalAvatarId: RIVAL_PROFILES[hashString(lm.id) % RIVAL_PROFILES.length].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: getPropertyTotalCards(lm.valuation, true, true),
  }));
}

/**
 * Daftar Wilayah Administratif Premium ala Landlord Go (Kota, Kabupaten, & Negara)
 * Negara wajib dikunjungi ke Ibu Kota negaranya oleh Agen dan menampilkan bendera negara.
 * Kota & Kabupaten menyesuaikan wilayah lokal di sekitar lokasi Agen dengan luas wilayah (km²).
 */
export const WORLD_TERRITORIES: DiscoveredVenue[] = [
  // KOTA UTAMA
  {
    placeId: 'terr_city_jakarta',
    name: 'Kota Jakarta Pusat',
    address: 'DKI Jakarta, Indonesia',
    regionLabel: 'Jakarta, ID',
    category: 'Kota',
    territoryTier: 'city',
    countryCode: 'ID',
    areaKm2: 48.13,
    lat: -6.1805,
    lng: 106.8284,
    valuation: 42_000_000,
    dailyCheckins: 1650,
    rivalPercent: 25,
    rivalOwnerName: RIVAL_PROFILES[0].name,
    rivalAvatarId: RIVAL_PROFILES[0].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 300,
  },
  {
    placeId: 'terr_city_surabaya',
    name: 'Kota Surabaya',
    address: 'Jawa Timur, Indonesia',
    regionLabel: 'Surabaya, ID',
    category: 'Kota',
    territoryTier: 'city',
    countryCode: 'ID',
    areaKm2: 335.28,
    lat: -7.2575,
    lng: 112.7521,
    valuation: 34_500_000,
    dailyCheckins: 1320,
    rivalPercent: 100,
    rivalOwnerName: RIVAL_PROFILES[1].name,
    rivalAvatarId: RIVAL_PROFILES[1].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 246,
  },
  {
    placeId: 'terr_city_bandung',
    name: 'Kota Bandung',
    address: 'Jawa Barat, Indonesia',
    regionLabel: 'Bandung, ID',
    category: 'Kota',
    territoryTier: 'city',
    countryCode: 'ID',
    areaKm2: 167.31,
    lat: -6.9175,
    lng: 107.6191,
    valuation: 28_000_000,
    dailyCheckins: 1180,
    rivalPercent: 15,
    rivalOwnerName: RIVAL_PROFILES[2].name,
    rivalAvatarId: RIVAL_PROFILES[2].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 200,
  },
  {
    placeId: 'terr_city_tokyo',
    name: 'Kota Metropolitan Tokyo',
    address: 'Tokyo, Jepang',
    regionLabel: 'Tokyo, JP',
    category: 'Kota',
    territoryTier: 'city',
    countryCode: 'JP',
    areaKm2: 2194.07,
    lat: 35.6762,
    lng: 139.6503,
    valuation: 96_000_000,
    dailyCheckins: 2850,
    rivalPercent: 40,
    rivalOwnerName: RIVAL_PROFILES[4].name,
    rivalAvatarId: RIVAL_PROFILES[4].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 686,
  },
  // KABUPATEN UTAMA
  {
    placeId: 'terr_regency_badung',
    name: 'Kabupaten Badung',
    address: 'Provinsi Bali, Indonesia',
    regionLabel: 'Bali, ID',
    category: 'Kabupaten',
    territoryTier: 'regency',
    countryCode: 'ID',
    areaKm2: 418.62,
    lat: -8.5819,
    lng: 115.177,
    valuation: 62_000_000,
    dailyCheckins: 2150,
    rivalPercent: 30,
    rivalOwnerName: RIVAL_PROFILES[3].name,
    rivalAvatarId: RIVAL_PROFILES[3].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 517,
  },
  {
    placeId: 'terr_regency_bogor',
    name: 'Kabupaten Bogor',
    address: 'Jawa Barat, Indonesia',
    regionLabel: 'Bogor, ID',
    category: 'Kabupaten',
    territoryTier: 'regency',
    countryCode: 'ID',
    areaKm2: 2986.2,
    lat: -6.5971,
    lng: 106.806,
    valuation: 48_500_000,
    dailyCheckins: 1740,
    rivalPercent: 100,
    rivalOwnerName: RIVAL_PROFILES[5].name,
    rivalAvatarId: RIVAL_PROFILES[5].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 404,
  },
  {
    placeId: 'terr_regency_sleman',
    name: 'Kabupaten Sleman',
    address: 'DI Yogyakarta, Indonesia',
    regionLabel: 'Yogyakarta, ID',
    category: 'Kabupaten',
    territoryTier: 'regency',
    countryCode: 'ID',
    areaKm2: 574.82,
    lat: -7.7161,
    lng: 110.3556,
    valuation: 39_000_000,
    dailyCheckins: 1410,
    rivalPercent: 10,
    rivalOwnerName: RIVAL_PROFILES[6].name,
    rivalAvatarId: RIVAL_PROFILES[6].avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: 325,
  },
  // NEGARA (Wajib terbang ke Ibu Kota negara tersebut)
  {
    placeId: 'terr_country_indonesia',
    name: 'Republik Indonesia',
    address: 'Ibu Kota: Jakarta · Asia Tenggara',
    regionLabel: 'ID',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'ID',
    capitalName: 'Jakarta',
    capitalLat: -6.1754,
    capitalLng: 106.8272,
    areaKm2: 1_904_569,
    lat: -6.1754,
    lng: 106.8272,
    valuation: 1_250_000_000,
    dailyCheckins: 14500,
    rivalPercent: 35,
    rivalOwnerName: RIVAL_PROFILES[0].name,
    rivalAvatarId: RIVAL_PROFILES[0].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 400,
  },
  {
    placeId: 'terr_country_singapore',
    name: 'Republik Singapura',
    address: 'Ibu Kota: Singapura · Asia Tenggara',
    regionLabel: 'SG',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'SG',
    capitalName: 'Singapura',
    capitalLat: 1.2903,
    capitalLng: 103.8519,
    areaKm2: 734,
    lat: 1.2903,
    lng: 103.8519,
    valuation: 920_000_000,
    dailyCheckins: 11200,
    rivalPercent: 100,
    rivalOwnerName: RIVAL_PROFILES[7].name,
    rivalAvatarId: RIVAL_PROFILES[7].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 400,
  },
  {
    placeId: 'terr_country_malaysia',
    name: 'Federasi Malaysia',
    address: 'Ibu Kota: Kuala Lumpur · Asia Tenggara',
    regionLabel: 'MY',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'MY',
    capitalName: 'Kuala Lumpur',
    capitalLat: 3.139,
    capitalLng: 101.6869,
    areaKm2: 330_803,
    lat: 3.139,
    lng: 101.6869,
    valuation: 980_000_000,
    dailyCheckins: 12400,
    rivalPercent: 20,
    rivalOwnerName: RIVAL_PROFILES[3].name,
    rivalAvatarId: RIVAL_PROFILES[3].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 400,
  },
  {
    placeId: 'terr_country_japan',
    name: 'Negara Jepang',
    address: 'Ibu Kota: Tokyo · Asia Timur',
    regionLabel: 'JP',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'JP',
    capitalName: 'Tokyo',
    capitalLat: 35.6762,
    capitalLng: 139.6503,
    areaKm2: 377_975,
    lat: 35.6762,
    lng: 139.6503,
    valuation: 2_800_000_000,
    dailyCheckins: 19400,
    rivalPercent: 45,
    rivalOwnerName: RIVAL_PROFILES[8].name,
    rivalAvatarId: RIVAL_PROFILES[8].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 700,
  },
  {
    placeId: 'terr_country_france',
    name: 'Republik Prancis',
    address: 'Ibu Kota: Paris · Eropa Barat',
    regionLabel: 'FR',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'FR',
    capitalName: 'Paris',
    capitalLat: 48.8566,
    capitalLng: 2.3522,
    areaKm2: 551_695,
    lat: 48.8566,
    lng: 2.3522,
    valuation: 2_450_000_000,
    dailyCheckins: 17800,
    rivalPercent: 30,
    rivalOwnerName: RIVAL_PROFILES[2].name,
    rivalAvatarId: RIVAL_PROFILES[2].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 613,
  },
  {
    placeId: 'terr_country_uk',
    name: 'Kerajaan Britania Raya',
    address: 'Ibu Kota: London · Eropa Barat',
    regionLabel: 'GB',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'GB',
    capitalName: 'London',
    capitalLat: 51.5074,
    capitalLng: -0.1278,
    areaKm2: 243_610,
    lat: 51.5074,
    lng: -0.1278,
    valuation: 2_650_000_000,
    dailyCheckins: 18200,
    rivalPercent: 40,
    rivalOwnerName: RIVAL_PROFILES[5].name,
    rivalAvatarId: RIVAL_PROFILES[5].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 663,
  },
  {
    placeId: 'terr_country_uae',
    name: 'Uni Emirat Arab',
    address: 'Ibu Kota: Abu Dhabi · Timur Tengah',
    regionLabel: 'AE',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'AE',
    capitalName: 'Abu Dhabi',
    capitalLat: 24.4539,
    capitalLng: 54.3773,
    areaKm2: 83_600,
    lat: 24.4539,
    lng: 54.3773,
    valuation: 2_150_000_000,
    dailyCheckins: 16300,
    rivalPercent: 25,
    rivalOwnerName: RIVAL_PROFILES[4].name,
    rivalAvatarId: RIVAL_PROFILES[4].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 538,
  },
  {
    placeId: 'terr_country_usa',
    name: 'Amerika Serikat',
    address: 'Ibu Kota: Washington D.C. · Amerika Utara',
    regionLabel: 'US',
    category: 'Negara',
    territoryTier: 'country',
    countryCode: 'US',
    capitalName: 'Washington D.C.',
    capitalLat: 38.9072,
    capitalLng: -77.0369,
    areaKm2: 9_833_517,
    lat: 38.9072,
    lng: -77.0369,
    valuation: 4_500_000_000,
    dailyCheckins: 26800,
    rivalPercent: 55,
    rivalOwnerName: RIVAL_PROFILES[9].name,
    rivalAvatarId: RIVAL_PROFILES[9].avatarId,
    isRare: true,
    isLegendary: true,
    starRating: 5,
    diamondCostPer10Pct: 0,
    totalCards: 1125,
  },
];

export function isAgentInCountryCapital(
  agentLat: number,
  agentLng: number,
  venue: Pick<DiscoveredVenue, 'territoryTier' | 'capitalName' | 'capitalLat' | 'capitalLng' | 'lat' | 'lng'>
): { ok: boolean; distanceKm: number; capitalName: string } {
  if (venue.territoryTier !== 'country') {
    return { ok: true, distanceKm: 0, capitalName: '' };
  }
  const cLat = venue.capitalLat ?? venue.lat;
  const cLng = venue.capitalLng ?? venue.lng;
  const distM = distanceMeters(agentLat, agentLng, cLat, cLng);
  return {
    ok: distM <= 45_000,
    distanceKm: Math.round((distM / 1000) * 10) / 10,
    capitalName: venue.capitalName || 'Ibu Kota',
  };
}

interface RegionalClusterSeed {
  cityName: string;
  cityAreaKm2: number;
  regencyName: string;
  regencyAreaKm2: number;
  provinceLabel: string;
  countryCode: string;
  lat: number;
  lng: number;
}

const REGIONAL_CLUSTERS: RegionalClusterSeed[] = [
  { cityName: 'Kota Jakarta Selatan', cityAreaKm2: 141.27, regencyName: 'Kabupaten Tangerang', regencyAreaKm2: 1011.86, provinceLabel: 'Jabodetabek, ID', countryCode: 'ID', lat: -6.2615, lng: 106.8106 },
  { cityName: 'Kota Bekasi', cityAreaKm2: 210.49, regencyName: 'Kabupaten Bekasi', regencyAreaKm2: 1273.88, provinceLabel: 'Jawa Barat, ID', countryCode: 'ID', lat: -6.2383, lng: 106.9756 },
  { cityName: 'Kota Depok', cityAreaKm2: 200.29, regencyName: 'Kabupaten Karawang', regencyAreaKm2: 1911.09, provinceLabel: 'Jawa Barat, ID', countryCode: 'ID', lat: -6.4025, lng: 106.7942 },
  { cityName: 'Kota Medan', cityAreaKm2: 265.1, regencyName: 'Kabupaten Deli Serdang', regencyAreaKm2: 2497.72, provinceLabel: 'Sumatera Utara, ID', countryCode: 'ID', lat: 3.5952, lng: 98.6722 },
  { cityName: 'Kota Makassar', cityAreaKm2: 175.77, regencyName: 'Kabupaten Gowa', regencyAreaKm2: 1883.33, provinceLabel: 'Sulawesi Selatan, ID', countryCode: 'ID', lat: -5.1477, lng: 119.4327 },
  { cityName: 'Kota Semarang', cityAreaKm2: 373.78, regencyName: 'Kabupaten Semarang', regencyAreaKm2: 950.21, provinceLabel: 'Jawa Tengah, ID', countryCode: 'ID', lat: -6.9667, lng: 110.4167 },
  { cityName: 'Kota Denpasar', cityAreaKm2: 127.78, regencyName: 'Kabupaten Gianyar', regencyAreaKm2: 368.0, provinceLabel: 'Bali, ID', countryCode: 'ID', lat: -8.6705, lng: 115.2126 },
  { cityName: 'Kota Manado', cityAreaKm2: 157.26, regencyName: 'Kabupaten Minahasa', regencyAreaKm2: 1125.85, provinceLabel: 'Sulawesi Utara, ID', countryCode: 'ID', lat: 1.4748, lng: 124.8421 },
  { cityName: 'Kota Singapura Sentral', cityAreaKm2: 132.4, regencyName: 'Distrik Marina & Jurong', regencyAreaKm2: 285.6, provinceLabel: 'Singapura, SG', countryCode: 'SG', lat: 1.3521, lng: 103.8198 },
  { cityName: 'Kota Kuala Lumpur', cityAreaKm2: 243.0, regencyName: 'Distrik Petaling Selangor', regencyAreaKm2: 484.32, provinceLabel: 'Malaysia, MY', countryCode: 'MY', lat: 3.139, lng: 101.6869 },
  { cityName: 'Kota Shinjuku & Shibuya', cityAreaKm2: 33.34, regencyName: 'Prefektur Kanagawa', regencyAreaKm2: 2415.81, provinceLabel: 'Kanto, JP', countryCode: 'JP', lat: 35.6895, lng: 139.6917 },
  { cityName: 'Kota Paris Pusat', cityAreaKm2: 105.4, regencyName: 'Departemen Île-de-France', regencyAreaKm2: 12012.0, provinceLabel: 'Prancis, FR', countryCode: 'FR', lat: 48.8566, lng: 2.3522 },
  { cityName: 'Kota London Raya', cityAreaKm2: 1572.0, regencyName: 'County Surrey', regencyAreaKm2: 1663.0, provinceLabel: 'Inggris, GB', countryCode: 'GB', lat: 51.5074, lng: -0.1278 },
  { cityName: 'Kota Dubai Marina', cityAreaKm2: 128.5, regencyName: 'Emirat Dubai Raya', regencyAreaKm2: 4114.0, provinceLabel: 'UEA, AE', countryCode: 'AE', lat: 25.2048, lng: 55.2708 },
  { cityName: 'Kota Manhattan New York', cityAreaKm2: 59.13, regencyName: 'County Westchester', regencyAreaKm2: 1295.0, provinceLabel: 'New York, US', countryCode: 'US', lat: 40.7128, lng: -74.006 },
];

export function getAgentLocalTerritories(agentLat: number, agentLng: number): DiscoveredVenue[] {
  let nearest = REGIONAL_CLUSTERS[0];
  let bestDist = Infinity;
  for (const cluster of REGIONAL_CLUSTERS) {
    const d = distanceMeters(agentLat, agentLng, cluster.lat, cluster.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = cluster;
    }
  }

  const sectorKey = `${Math.round(agentLat * 20)}_${Math.round(agentLng * 20)}`;
  const useCustomSector = bestDist > 120_000;
  const cityName = useCustomSector
    ? `Kota Sektor (${agentLat.toFixed(1)}, ${agentLng.toFixed(1)})`
    : nearest.cityName;
  const regencyName = useCustomSector
    ? `Kabupaten Sektor (${agentLat.toFixed(1)}, ${agentLng.toFixed(1)})`
    : nearest.regencyName;
  const cityAreaKm2 = useCustomSector
    ? Math.round((110 + (hashString(sectorKey) % 240)) * 10) / 10
    : nearest.cityAreaKm2;
  const regencyAreaKm2 = useCustomSector
    ? Math.round((780 + (hashString(sectorKey + '_kab') % 1650)) * 10) / 10
    : nearest.regencyAreaKm2;

  const cityVal = Math.round((24_000_000 + Math.min(85_000_000, cityAreaKm2 * 65_000)) / 500_000) * 500_000;
  const regencyVal = Math.round((34_000_000 + Math.min(110_000_000, regencyAreaKm2 * 38_000)) / 500_000) * 500_000;

  const r1 = RIVAL_PROFILES[hashString(cityName) % RIVAL_PROFILES.length];
  const r2 = RIVAL_PROFILES[hashString(regencyName) % RIVAL_PROFILES.length];

  const localCity: DiscoveredVenue = {
    placeId: `terr_local_city_${sectorKey}`,
    name: cityName,
    address: `Wilayah Lokasi Agen · Luas ${cityAreaKm2.toLocaleString('id-ID')} km²`,
    regionLabel: useCustomSector ? 'Zona Agen' : nearest.provinceLabel,
    category: 'Kota',
    territoryTier: 'city',
    countryCode: useCustomSector ? undefined : nearest.countryCode,
    areaKm2: cityAreaKm2,
    lat: agentLat + 0.006,
    lng: agentLng + 0.006,
    valuation: cityVal,
    dailyCheckins: Math.round(1150 + cityAreaKm2 * 1.4),
    rivalPercent: 20,
    rivalOwnerName: r1.name,
    rivalAvatarId: r1.avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: getPropertyTotalCards(cityVal, false, true, 'city'),
  };

  const localRegency: DiscoveredVenue = {
    placeId: `terr_local_regency_${sectorKey}`,
    name: regencyName,
    address: `Wilayah Kabupaten Agen · Luas ${regencyAreaKm2.toLocaleString('id-ID')} km²`,
    regionLabel: useCustomSector ? 'Zona Agen' : nearest.provinceLabel,
    category: 'Kabupaten',
    territoryTier: 'regency',
    countryCode: useCustomSector ? undefined : nearest.countryCode,
    areaKm2: regencyAreaKm2,
    lat: agentLat - 0.007,
    lng: agentLng - 0.005,
    valuation: regencyVal,
    dailyCheckins: Math.round(1450 + regencyAreaKm2 * 0.75),
    rivalPercent: 25,
    rivalOwnerName: r2.name,
    rivalAvatarId: r2.avatarId,
    isRare: true,
    isLegendary: false,
    starRating: 4,
    diamondCostPer10Pct: 0,
    totalCards: getPropertyTotalCards(regencyVal, false, true, 'regency'),
  };

  return [localCity, localRegency];
}

export function getPropertyTotalCards(
  valuation: number,
  isLegendary: boolean = false,
  isRare: boolean = false,
  territoryTier?: TerritoryTier,
  printedBonusPercent: number = 0
): number {
  let base = 100;
  if (territoryTier === 'country') {
    base = Math.max(400, Math.round(valuation / 4_000_000));
  } else if (territoryTier === 'regency') {
    base = Math.max(250, Math.round(valuation / 120_000));
  } else if (territoryTier === 'city') {
    base = Math.max(150, Math.round(valuation / 140_000));
  } else if (isLegendary) {
    base = Math.max(500, Math.round(valuation / 12000));
  } else if (isRare) {
    base = Math.max(200, Math.round(valuation / 5000));
  }
  const extra = Math.round((base * Math.max(0, printedBonusPercent)) / 100);
  return base + extra;
}

export function getPropertyOwnedCardsCount(ownedPercent: number, totalCards: number): number {
  if (ownedPercent <= 0) return 0;
  return Math.max(1, Math.round((totalCards * ownedPercent) / 100));
}

export function evaluateAiShareOffer(params: {
  rivalName: string;
  valuation: number;
  sharePercent: number;
  offerAmount: number;
  isRare?: boolean;
  isLegendary?: boolean;
  territoryTier?: TerritoryTier;
  rivals: LocalRival[];
}): { accepted: boolean; minAcceptable: number; reason: string } {
  const {
    rivalName,
    valuation,
    sharePercent,
    offerAmount,
    isRare,
    isLegendary,
    territoryTier,
    rivals,
  } = params;
  const rival = rivals.find((r) => r.name === rivalName);
  const arch = rival?.archetype ?? 'kolektor';
  const baseShareVal = Math.round((valuation * sharePercent) / 100);

  const archPremium: Record<string, number> = {
    sultan: 1.32,
    kolektor: 1.24,
    agresif: 1.18,
    spekulan: 1.1,
  };
  const tierPremium =
    territoryTier === 'country'
      ? 1.25
      : territoryTier === 'city' || territoryTier === 'regency'
        ? 1.16
        : isLegendary
          ? 1.18
          : isRare
            ? 1.1
            : 1.0;

  const h = hashString(`${rivalName}-${Math.round(valuation)}`);
  const moodJitter = 0.96 + (h % 11) * 0.01;
  const minAcceptable = Math.round(
    baseShareVal * (archPremium[arch] ?? 1.18) * tierPremium * moodJitter
  );

  if (offerAmount >= minAcceptable) {
    return {
      accepted: true,
      minAcceptable,
      reason: `${rivalName} menyetujui tawaran ${formatMoney(offerAmount)} dan melepas ${sharePercent}% sahamnya!`,
    };
  }
  return {
    accepted: false,
    minAcceptable,
    reason: `${rivalName} (${arch.toUpperCase()}) menolak tawaranmu! Ia hanya mau melepas jika ditawar minimal ${formatMoney(
      minAcceptable
    )}.`,
  };
}

export function generateTimedRandomEvent(): TimedRandomEvent {
  const now = Date.now();
  const templates = [
    {
      key: 'food',
      label: 'Kafe, Kedai Kopi, atau Restoran',
      title: 'Misi Kilat: Kuliner Kota',
      desc: 'Beli saham properti Kafe, Kedai Kopi, Toko Roti, atau Restoran sebelum waktu habis!',
      cash: 45000,
      coins: 18,
      diamonds: 8,
      cards: 2,
    },
    {
      key: 'stay_retail',
      label: 'Hotel, Mall, atau Supermarket',
      title: 'Misi Kilat: Ritel & Perhotelan',
      desc: 'Akuisisi saham Hotel, Toserba, atau Pusat Perbelanjaan dalam batas waktu!',
      cash: 65000,
      coins: 22,
      diamonds: 10,
      cards: 2,
    },
    {
      key: 'transit_landmark',
      label: 'Stasiun, Taman, atau Ikon Wisata',
      title: 'Misi Kilat: Transportasi & Ikon',
      desc: 'Beli saham di Stasiun Transit, Taman, Museum, atau Ikon Bintang 5!',
      cash: 85000,
      coins: 28,
      diamonds: 12,
      cards: 3,
    },
    {
      key: 'any',
      label: 'Properti Acak Apa Saja',
      title: 'Misi Kilat: Ekspansi Cepat',
      desc: 'Beli saham properti dunia nyata mana saja di sekitar Agen sebelum timer habis!',
      cash: 38000,
      coins: 15,
      diamonds: 6,
      cards: 2,
    },
  ];
  const pick = templates[Math.floor(Math.random() * templates.length)];
  return {
    id: `timed-ev-${now}-${Math.random().toString(36).slice(2, 5)}`,
    title: pick.title,
    description: pick.desc,
    targetCategoryKey: pick.key,
    targetCategoryLabel: pick.label,
    rewardCash: pick.cash,
    rewardCoins: pick.coins,
    rewardDiamonds: pick.diamonds,
    rewardShareCards: pick.cards,
    startedAt: now,
    expiresAt: now + 5 * 60 * 1000,
    completed: false,
    claimed: false,
  };
}

export function doesVenueMatchTimedEvent(
  category: string,
  ev: TimedRandomEvent | null
): boolean {
  if (!ev || ev.completed || Date.now() > ev.expiresAt) return false;
  if (ev.targetCategoryKey === 'any') return true;
  const c = category.toLowerCase();
  if (ev.targetCategoryKey === 'food') {
    return (
      c.includes('kafe') ||
      c.includes('kopi') ||
      c.includes('restoran') ||
      c.includes('roti') ||
      c.includes('cafe') ||
      c.includes('restaurant')
    );
  }
  if (ev.targetCategoryKey === 'stay_retail') {
    return (
      c.includes('hotel') ||
      c.includes('belanja') ||
      c.includes('toserba') ||
      c.includes('supermarket') ||
      c.includes('mall') ||
      c.includes('toko')
    );
  }
  if (ev.targetCategoryKey === 'transit_landmark') {
    return (
      c.includes('stasiun') ||
      c.includes('transit') ||
      c.includes('bandara') ||
      c.includes('ikon') ||
      c.includes('bintang 5') ||
      c.includes('museum') ||
      c.includes('taman') ||
      c.includes('wisata') ||
      c.includes('stadion')
    );
  }
  return true;
}

export function generateSyntheticParcels(
  lat: number,
  lng: number,
  categoryFilter: string = 'all'
): DiscoveredVenue[] {
  if (isLikelyOcean(lat, lng)) {
    return [];
  }

  const templates = [
    { suffix: 'Menara Perdagangan Utama', cat: 'Ikon Bintang 5', type: 'tourist_attraction', filter: 'transit_landmark', dLat: 0.0014, dLng: 0.0012, forceRare: true, forceLegendary: true },
    { suffix: 'Gerai Kopi Nusantara', cat: 'Kedai Kopi', type: 'coffee_shop', filter: 'food', dLat: -0.0009, dLng: 0.0015, forceRare: false, forceLegendary: false },
    { suffix: 'Grand Hotel & Resort Bintang 5', cat: 'Hotel', type: 'hotel', filter: 'stay_retail', dLat: 0.0017, dLng: -0.0008, forceRare: true, forceLegendary: true },
    { suffix: 'Stasiun Transit Sentral', cat: 'Stasiun Transit', type: 'transit_station', filter: 'transit_landmark', dLat: -0.0014, dLng: -0.0013, forceRare: false, forceLegendary: false },
    { suffix: 'Restoran Kuliner Kota', cat: 'Restoran', type: 'restaurant', filter: 'food', dLat: 0.0005, dLng: 0.0021, forceRare: false, forceLegendary: false },
    { suffix: 'Pusat Perbelanjaan Megah', cat: 'Pusat Perbelanjaan', type: 'shopping_mall', filter: 'stay_retail', dLat: -0.0019, dLng: 0.0006, forceRare: true, forceLegendary: false },
    { suffix: 'Taman Kota & Monumen', cat: 'Taman Kota', type: 'park', filter: 'transit_landmark', dLat: 0.0021, dLng: 0.0004, forceRare: false, forceLegendary: false },
    { suffix: 'Toko Roti & Kafe Modern', cat: 'Toko Roti', type: 'bakery', filter: 'food', dLat: -0.0004, dLng: -0.0022, forceRare: false, forceLegendary: false },
  ];

  const latKey = Math.round(lat * 500);
  const lngKey = Math.round(lng * 500);

  const filtered =
    categoryFilter === 'all' || categoryFilter === 'available'
      ? templates
      : categoryFilter === 'rare'
        ? templates.filter((t) => t.forceRare || t.forceLegendary)
        : templates.filter((t) => t.filter === categoryFilter);

  const list = filtered.length > 0 ? filtered : templates;
  const legendaryNearby = getNearbyLegendaryLandmarks(lat, lng, 15000);

  const generated: DiscoveredVenue[] = list.map((tpl, idx) => {
    const placeId = `parcel_${latKey}_${lngKey}_${idx}`;
    const econ = deriveVenueEconomics(placeId, tpl.type, tpl.suffix);
    const isLegendary = tpl.forceLegendary || econ.isLegendary;
    const isRare = isLegendary || tpl.forceRare || econ.isRare;
    const starRating = isLegendary ? 5 : Math.max(econ.starRating, isRare ? 4 : 2);
    const valuation = isLegendary
      ? Math.max(1500000, econ.valuation * 3)
      : isRare
        ? Math.round(econ.valuation * 1.25)
        : econ.valuation;
    return {
      placeId,
      name: tpl.suffix,
      address: `Sektor Daratan (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      regionLabel: `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
      category: tpl.cat,
      lat: lat + tpl.dLat,
      lng: lng + tpl.dLng,
      valuation,
      dailyCheckins: isLegendary
        ? Math.max(240, econ.dailyCheckins * 2)
        : isRare
          ? Math.round(econ.dailyCheckins * 1.4)
          : econ.dailyCheckins,
      rivalPercent: econ.rivalPercent,
      rivalOwnerName: econ.rivalOwnerName,
      rivalAvatarId: econ.rivalAvatarId,
      isSynthetic: true,
      isRare,
      isLegendary,
      starRating,
      diamondCostPer10Pct: 0,
      totalCards: getPropertyTotalCards(valuation, isLegendary, isRare),
    };
  });

  const combined = [...legendaryNearby, ...generated];
  const seen = new Set<string>();
  return combined.filter((v) => {
    if (seen.has(v.placeId)) return false;
    seen.add(v.placeId);
    return true;
  });
}

export function buildVenueShareholders(params: {
  placeId: string;
  myPlayerId: string;
  myPlayerName: string;
  myAvatarId: string;
  myOwnedPercent: number;
  rivalOwnerName?: string | null;
  rivalAvatarId?: string | null;
  rivalPercent?: number;
  onlineHolders?: SharedShareholder[];
}): ShareholderDisplay[] {
  const {
    myPlayerId,
    myPlayerName,
    myAvatarId,
    myOwnedPercent,
    rivalOwnerName,
    rivalAvatarId,
    rivalPercent = 0,
    onlineHolders = [],
  } = params;

  const list: ShareholderDisplay[] = [];
  let totalAllocated = 0;

  if (myOwnedPercent > 0) {
    list.push({
      id: myPlayerId,
      name: `${myPlayerName} (Anda)`,
      avatarId: myAvatarId,
      percent: Math.round(myOwnedPercent * 10) / 10,
      role: 'you',
    });
    totalAllocated += myOwnedPercent;
  }

  for (const oh of onlineHolders) {
    if (oh.ownerId === myPlayerId || oh.percent <= 0) continue;
    const capped = Math.min(oh.percent, Math.max(0, 100 - totalAllocated));
    if (capped <= 0.05) continue;
    list.push({
      id: oh.ownerId,
      name: oh.ownerName,
      avatarId: oh.avatarId,
      percent: Math.round(capped * 10) / 10,
      role: 'online',
    });
    totalAllocated += capped;
  }

  if (rivalPercent > 0 && rivalOwnerName && totalAllocated < 100) {
    const cappedRival = Math.min(rivalPercent, Math.max(0, 100 - totalAllocated));
    if (cappedRival > 0.05) {
      list.push({
        id: `rival-${rivalOwnerName}`,
        name: rivalOwnerName,
        avatarId: rivalAvatarId || getRivalAvatarId(rivalOwnerName),
        percent: Math.round(cappedRival * 10) / 10,
        role: 'rival',
      });
      totalAllocated += cappedRival;
    }
  }

  const openPct = Math.max(0, Math.round((100 - totalAllocated) * 10) / 10);
  if (openPct > 0.05) {
    list.push({
      id: 'bank-open',
      name: 'Bank / Saham Terbuka',
      percent: openPct,
      role: 'open',
    });
  }

  return list;
}

export function getAgentXpNeeded(agentLevel: number): number {
  return 100 + (agentLevel - 1) * 60;
}

export function getAgentNegotiatorDiscount(agentSkills: Record<AgentSkillId, number>): number {
  return Math.min(0.28, (agentSkills.negotiator ?? 0) * 0.025);
}

export function getAgentCollectorBonus(agentSkills: Record<AgentSkillId, number>): number {
  return 1 + (agentSkills.collector ?? 0) * 0.06;
}

export function getPortfolioSetBonus(properties: OwnedProperty[]): {
  bonusMultiplier: number;
  bonusPct: number;
  activeSetsCount: number;
  bestCategory: string | null;
} {
  const counts: Record<string, number> = {};
  for (const p of properties) {
    const key = p.category || 'Lainnya';
    counts[key] = (counts[key] ?? 0) + 1;
  }
  let activeSetsCount = 0;
  let bestCategory: string | null = null;
  let maxCount = 0;
  for (const [cat, count] of Object.entries(counts)) {
    if (count >= 2) {
      activeSetsCount += 1;
      if (count > maxCount) {
        maxCount = count;
        bestCategory = cat;
      }
    }
  }
  const bonusPct = Math.min(45, activeSetsCount * 10 + Math.max(0, maxCount - 2) * 5);
  return {
    bonusMultiplier: 1 + bonusPct / 100,
    bonusPct,
    activeSetsCount,
    bestCategory,
  };
}

export function rollGiftBoxes(agentLevel: number, treasureHunterLvl: number): GiftBoxReward[] {
  const mult = 1 + (agentLevel - 1) * 0.12 + treasureHunterLvl * 0.2;
  const templates: Array<() => GiftBoxReward> = [
    () => {
      const cash = Math.round((5000 + Math.random() * 9000) * mult);
      const cards = 1 + (Math.random() < 0.35 + treasureHunterLvl * 0.05 ? 1 : 0);
      return {
        cash,
        coins: 2,
        diamonds: 1,
        shareCards: cards,
        agentXp: Math.round(30 * mult),
        label: 'Brankas Tunai & Kartu Saham',
      };
    },
    () => {
      const coins = Math.max(5, Math.round((5 + Math.random() * 9) * (1 + treasureHunterLvl * 0.2)));
      const cards = 1 + Math.floor(treasureHunterLvl / 3) + (Math.random() < 0.45 ? 1 : 0);
      return {
        cash: Math.round(2500 * mult),
        coins,
        diamonds: 2,
        shareCards: Math.min(3, cards),
        agentXp: Math.round(25 * mult),
        label: 'Koin, Berlian & Kartu Saham',
      };
    },
    () => {
      const agentXp = Math.round((45 + Math.random() * 35) * (1 + treasureHunterLvl * 0.15));
      const cards = 2 + (Math.random() < 0.3 + treasureHunterLvl * 0.05 ? 1 : 0);
      return {
        cash: Math.round(3500 * mult),
        coins: 3,
        diamonds: 1,
        shareCards: Math.min(3, cards),
        agentXp,
        label: 'Kartu Saham & XP Agen',
      };
    },
    () => {
      const cash = Math.round((8000 + Math.random() * 8000) * mult);
      const coins = Math.max(4, Math.round(4 + treasureHunterLvl * 2));
      const diamonds = 2 + Math.floor(treasureHunterLvl / 2);
      return {
        cash,
        coins,
        diamonds,
        shareCards: 2,
        agentXp: Math.round(35 * mult),
        label: 'Paket Investor & Kartu Saham',
      };
    },
  ];

  return [0, 1, 2].map(() => {
    const pick = templates[Math.floor(Math.random() * templates.length)];
    return pick();
  });
}

export function getCashTankCap(skills: Record<SkillId, number>): number {
  return 125000 + (skills.banker ?? 0) * 125000;
}

export function getMaxPropertySlots(skills: Record<SkillId, number>): number {
  return 6 + (skills.landlord ?? 0) * 3;
}

export function getScanRadiusMeters(
  skills: Record<SkillId, number>,
  agentSkills?: Record<AgentSkillId, number>
): number {
  return 800 + (skills.explorer ?? 0) * 350 + (agentSkills?.navigator ?? 0) * 250;
}

export function getPaperworkSeconds(
  skills: Record<SkillId, number>,
  valuation: number,
  territoryTier?: TerritoryTier,
  isVip: boolean = false
): number {
  const tierFactor =
    territoryTier === 'country'
      ? 3.2
      : territoryTier === 'regency'
        ? 2.2
        : territoryTier === 'city'
          ? 1.9
          : 1;
  const logPart = Math.max(0, Math.log10(Math.max(10_000, valuation) / 10_000));
  const base = Math.round((120 + logPart * 420) * tierFactor);
  const cappedBase = Math.min(5400, Math.max(120, base));
  const reduction = Math.pow(0.86, skills.lawyer ?? 0) * (isVip ? 0.8 : 1);
  return Math.max(60, Math.round(cappedBase * reduction));
}

export function getBankSellTaxRate(skills: Record<SkillId, number>): number {
  return Math.max(0.03, 0.15 - (skills.lawyer ?? 0) * 0.012);
}

export function getMarketplaceFeeRate(skills: Record<SkillId, number>): number {
  return Math.max(0.02, 0.1 - (skills.speculator ?? 0) * 0.01);
}

export function getPropertyEffectiveValuation(prop: OwnedProperty): number {
  const amenityLevels = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
  return Math.round(prop.baseValuation * (1 + amenityLevels * 0.12));
}

export function getPropertyStakeValue(prop: OwnedProperty): number {
  return Math.round((getPropertyEffectiveValuation(prop) * prop.ownedPercent) / 100);
}

export function getPropertyDailyRentEstimate(
  prop: OwnedProperty,
  skills: Record<SkillId, number>,
  agentSkills?: Record<AgentSkillId, number>,
  weatherRentMultiplier: number = 1,
  collectionMultiplier: number = 1,
  isVip: boolean = false
): number {
  const amenityLevels = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
  const innovatorBonus = 1 + (skills.innovator ?? 0) * 0.12;
  const magnetBonus = 1 + (skills.tycoon_magnet ?? 0) * 0.06;
  const collectorBonus = agentSkills ? getAgentCollectorBonus(agentSkills) : 1;
  const radarBonus =
    agentSkills && (prop.isRare || prop.isLegendary)
      ? 1 + (agentSkills.radar_analyst ?? 0) * 0.08
      : 1;
  const rareBonus = prop.isLegendary ? 1.75 : prop.isRare ? 1.45 : 1;
  const amenityBonus = 1 + amenityLevels * 0.18;
  const vipBonus = isVip ? 1.25 : 1;
  const effectiveVal = getPropertyEffectiveValuation(prop);
  const stakeRatio = prop.ownedPercent / 100;
  return Math.round(
    effectiveVal *
      stakeRatio *
      0.12 *
      amenityBonus *
      innovatorBonus *
      magnetBonus *
      collectorBonus *
      radarBonus *
      rareBonus *
      weatherRentMultiplier *
      collectionMultiplier *
      vipBonus
  );
}

export function getPropertyDailyUpkeep(
  prop: OwnedProperty,
  skills?: Record<SkillId, number>
): number {
  const stakeValue = (prop.baseValuation * prop.ownedPercent) / 100;
  const accountantDiscount = Math.max(0.3, 1 - (skills?.accountant ?? 0) * 0.07);
  return Math.max(35, Math.round(stakeValue * 0.032 * accountantDiscount));
}

export function getPropertyAnnualRoiPct(
  prop: OwnedProperty,
  skills: Record<SkillId, number>,
  agentSkills?: Record<AgentSkillId, number>,
  weatherRentMultiplier: number = 1
): number {
  const stake = Math.max(1, getPropertyStakeValue(prop));
  const dailyNet =
    getPropertyDailyRentEstimate(prop, skills, agentSkills, weatherRentMultiplier) -
    getPropertyDailyUpkeep(prop, skills);
  return Math.round(((dailyNet * 365) / stake) * 1000) / 10;
}

export function getAmenityUpgradeCost(prop: OwnedProperty, amenityId: AmenityId): number {
  const def = AMENITIES_CATALOG.find((a) => a.id === amenityId)!;
  const currentLvl = prop.amenities[amenityId] ?? 0;
  return Math.round(prop.baseValuation * def.baseCostRatio * (1 + currentLvl * 0.65));
}

export function computePropertyWealth(state: Pick<TycoonState, 'properties'>): number {
  return state.properties.reduce((sum, p) => sum + getPropertyStakeValue(p), 0);
}

export function getLeaderboardWealth(entry: {
  propertyWealth?: number;
  propertiesSummary?: Array<{ value: number }>;
  netWorth: number;
}): number {
  if (typeof entry.propertyWealth === 'number' && Number.isFinite(entry.propertyWealth)) {
    return Math.max(0, entry.propertyWealth);
  }
  if (Array.isArray(entry.propertiesSummary) && entry.propertiesSummary.length > 0) {
    return entry.propertiesSummary.reduce((s, p) => s + (p.value || 0), 0);
  }
  return Math.max(0, entry.netWorth - STARTING_CASH);
}

export function computeNetWorth(state: TycoonState): number {
  const portfolioVal = computePropertyWealth(state);
  return state.cash + portfolioVal;
}

export interface PortfolioCashflowBreakdown {
  baseDailyRent: number;
  amenitiesBonusDaily: number;
  multiplierBonusDaily: number;
  grossDailyRent: number;
  feverActive: boolean;
  feverGrossDailyRent: number;
  dailyUpkeep: number;
  netDailyCashflow: number;
  hourlyNet: number;
  weeklyNet: number;
  totalAmenitiesInstalled: number;
  combinedMultiplierPct: number;
  setBonusPct: number;
  weatherPct: number;
  readyCount: number;
  processingCount: number;
}

export function getPortfolioCashflowBreakdown(
  state: TycoonState,
  weatherRentMultiplier: number = 1
): PortfolioCashflowBreakdown {
  const setBonus = getPortfolioSetBonus(state.properties);
  const readyProps = state.properties.filter((p) => p.paperworkRemainingSec <= 0);
  const processingCount = state.properties.length - readyProps.length;

  let baseDailyRent = 0;
  let amenitiesOnlyDailyRent = 0;
  let grossDailyRent = 0;
  let totalAmenitiesInstalled = 0;

  for (const prop of readyProps) {
    const amenityLevels = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
    totalAmenitiesInstalled += amenityLevels;
    const rareBonus = prop.isLegendary ? 1.75 : prop.isRare ? 1.45 : 1;
    const stakeRatio = prop.ownedPercent / 100;

    const rawBase = Math.round(prop.baseValuation * stakeRatio * 0.12 * rareBonus);
    const withAmenity = Math.round(
      prop.baseValuation *
        (1 + amenityLevels * 0.12) *
        stakeRatio *
        0.12 *
        (1 + amenityLevels * 0.18) *
        rareBonus
    );
    const fullEstimate = getPropertyDailyRentEstimate(
      prop,
      state.skills,
      state.agentSkills,
      weatherRentMultiplier,
      setBonus.bonusMultiplier,
      isVipActive(state)
    );

    baseDailyRent += rawBase;
    amenitiesOnlyDailyRent += withAmenity;
    grossDailyRent += fullEstimate;
  }

  const amenitiesBonusDaily = Math.max(0, amenitiesOnlyDailyRent - baseDailyRent);
  const multiplierBonusDaily = grossDailyRent - amenitiesOnlyDailyRent;
  const dailyUpkeep = state.properties.reduce(
    (sum, p) => sum + getPropertyDailyUpkeep(p, state.skills),
    0
  );
  const feverActive = Date.now() < (state.propertyFeverEndsAt ?? 0);
  const feverGrossDailyRent = feverActive ? grossDailyRent * 2 : grossDailyRent;
  const effectiveNetDaily = (feverActive ? feverGrossDailyRent : grossDailyRent) - dailyUpkeep;
  const combinedMultiplierPct =
    amenitiesOnlyDailyRent > 0
      ? Math.round(((grossDailyRent - amenitiesOnlyDailyRent) / amenitiesOnlyDailyRent) * 100)
      : 0;

  return {
    baseDailyRent,
    amenitiesBonusDaily,
    multiplierBonusDaily,
    grossDailyRent,
    feverActive,
    feverGrossDailyRent,
    dailyUpkeep,
    netDailyCashflow: effectiveNetDaily,
    hourlyNet: Math.round(effectiveNetDaily / 24),
    weeklyNet: effectiveNetDaily * 7,
    totalAmenitiesInstalled,
    combinedMultiplierPct,
    setBonusPct: setBonus.bonusPct,
    weatherPct: Math.round((weatherRentMultiplier - 1) * 100),
    readyCount: readyProps.length,
    processingCount,
  };
}

export function computeLevelProgress(netWorth: number): {
  level: number;
  currentThreshold: number;
  nextThreshold: number;
  progressPct: number;
} {
  const thresholds = [
    0, 65000, 110000, 180000, 300000, 500000, 850000, 1400000, 2400000, 4200000,
    7500000, 13000000, 22000000, 38000000, 65000000,
  ];
  let level = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (netWorth >= thresholds[i]) {
      level = i + 1;
    } else {
      break;
    }
  }
  const currentThreshold = thresholds[level - 1] ?? 0;
  const nextThreshold = thresholds[level] ?? currentThreshold * 1.8;
  const span = Math.max(1, nextThreshold - currentThreshold);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((netWorth - currentThreshold) / span) * 100))
  );
  return { level, currentThreshold, nextThreshold, progressPct };
}

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000_000_000).toFixed(2)}q`;
  }
  if (abs >= 1_000_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000_000).toFixed(2)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${sign}$${Math.round(abs).toLocaleString('id-ID')}`;
}

export function createInitialGlobalFeed(): GlobalFeedItem[] {
  const now = Date.now();
  const emptyReactions = (): Record<FeedReactionType, string[]> => ({
    fire: [],
    clap: [],
    gem: [],
    wow: [],
  });
  return [
    {
      id: 'feed-seed-1',
      type: 'auction_win',
      actorId: RIVAL_PROFILES[0].id,
      actorName: RIVAL_PROFILES[0].name,
      actorAvatarId: RIVAL_PROFILES[0].avatarId,
      propertyName: 'Menara Eiffel',
      category: 'Ikon Bintang 5',
      amount: 1450000,
      sharePercent: 15,
      isRare: true,
      isLegendary: true,
      summary: `Memenangkan lelang 15% saham ikon bintang 5 Menara Eiffel.`,
      timestamp: now - 140_000,
      reactions: { ...emptyReactions(), fire: ['r1', 'r2'], gem: ['r3'] },
      comments: [
        {
          id: 'c-seed-1',
          authorId: RIVAL_PROFILES[1].id,
          authorName: RIVAL_PROFILES[1].name,
          avatarId: RIVAL_PROFILES[1].avatarId,
          text: 'Persaingan lelangnya sengit sekali!',
          timestamp: now - 90_000,
        } satisfies FeedComment,
      ],
    },
    {
      id: 'feed-seed-2',
      type: 'sale',
      actorId: RIVAL_PROFILES[1].id,
      actorName: RIVAL_PROFILES[1].name,
      actorAvatarId: RIVAL_PROFILES[1].avatarId,
      propertyName: 'Monumen Nasional (Monas)',
      category: 'Ikon Bintang 5',
      amount: 840000,
      sharePercent: 20,
      isRare: true,
      isLegendary: true,
      summary: `Mengakuisisi 20% saham Monumen Nasional (Monas) dengan Kas & Berlian.`,
      timestamp: now - 320_000,
      reactions: { ...emptyReactions(), clap: ['r1'], wow: ['r4', 'r5'] },
      comments: [],
    },
    {
      id: 'feed-seed-3',
      type: 'buyout',
      actorId: RIVAL_PROFILES[2].id,
      actorName: RIVAL_PROFILES[2].name,
      actorAvatarId: RIVAL_PROFILES[2].avatarId,
      propertyName: 'Burj Khalifa',
      category: 'Ikon Bintang 5',
      amount: 2400000,
      sharePercent: 20,
      isRare: true,
      isLegendary: true,
      summary: `Melakukan ambil alih besar 20% saham Burj Khalifa.`,
      timestamp: now - 540_000,
      reactions: { ...emptyReactions(), fire: ['r2'], gem: ['r1', 'r6'] },
      comments: [],
    },
  ];
}

export function buildVenueFromPlace(place: google.maps.places.Place): DiscoveredVenue | null {
  if (!place.id || !place.location || !place.displayName) return null;
  const lat =
    typeof place.location.lat === 'function'
      ? place.location.lat()
      : (place.location.lat as unknown as number);
  const lng =
    typeof place.location.lng === 'function'
      ? place.location.lng()
      : (place.location.lng as unknown as number);

  const primaryType = (place as unknown as { primaryType?: string }).primaryType;
  const econ = deriveVenueEconomics(place.id, primaryType, place.displayName);

  const address = place.formattedAddress || 'Lokasi Terverifikasi';
  const addrParts = address.split(',').map((p) => p.trim()).filter(Boolean);
  const regionLabel =
    addrParts.length >= 2 ? addrParts.slice(-2).join(', ') : addrParts[0] || 'Global';

  return {
    placeId: place.id,
    name: place.displayName,
    address,
    regionLabel,
    category: formatCategory(primaryType),
    lat,
    lng,
    googleMapsUri: place.googleMapsURI || undefined,
    valuation: econ.valuation,
    dailyCheckins: econ.dailyCheckins,
    rivalPercent: econ.rivalPercent,
    rivalOwnerName: econ.rivalOwnerName,
    rivalAvatarId: econ.rivalAvatarId,
    isRare: econ.isRare,
    isLegendary: econ.isLegendary,
    starRating: econ.starRating,
    diamondCostPer10Pct: econ.diamondCostPer10Pct,
    totalCards: getPropertyTotalCards(econ.valuation, econ.isLegendary, econ.isRare),
  };
}
