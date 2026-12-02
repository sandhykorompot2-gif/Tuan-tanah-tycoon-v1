import {
  createInitialGlobalFeed,
  createInitialLocalRivals,
  deriveFriendCode,
  SEASON_DURATION_MS,
  STARTING_CASH,
  STARTING_COINS,
  STARTING_DIAMONDS,
  STARTING_SHARE_CARDS,
  WORLD_CITY_HUBS,
} from './economy';
import { TycoonState } from './types';

const STORAGE_KEY = 'landlord_tycoon_save_v3';

function makePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tycoon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createInitialTycoonState(): TycoonState {
  const now = Date.now();
  const playerId = makePlayerId();
  return {
    playerId,
    friendCode: deriveFriendCode(playerId),
    playerName: 'Tuan Tanah Baru',
    avatarId: 'male_1',
    frameId: 'wood',
    unlockedAvatarIds: [],
    unlockedFrameIds: ['wood', 'wicker', 'iron', 'bronze', 'common'],
    claimedEventIds: [],
    tutorialCompleted: false,
    authPromptSeen: false,
    onlineMode: true,
    marketNotificationsEnabled: true,
    touchEffectsEnabled: true,
    batterySaverEnabled: false,
    vipExpiresAt: 0,
    musicEnabled: true,
    muted: false,
    cash: STARTING_CASH,
    coins: STARTING_COINS,
    diamonds: STARTING_DIAMONDS,
    shareCards: STARTING_SHARE_CARDS,
    lawyersCount: 2,
    skills: {
      explorer: 0,
      lawyer: 0,
      banker: 0,
      innovator: 0,
      speculator: 0,
      landlord: 0,
      accountant: 0,
      tycoon_magnet: 0,
    },
    agentLevel: 1,
    agentXp: 0,
    agentSkillPoints: 0,
    agentSkills: {
      navigator: 0,
      negotiator: 0,
      treasure_hunter: 0,
      collector: 0,
      radar_analyst: 0,
      stamina_master: 0,
    },
    playerLat: null,
    playerLng: null,
    gpsEnabled: true,
    agentLat: WORLD_CITY_HUBS[0].center.lat,
    agentLng: WORLD_CITY_HUBS[0].center.lng,
    agentTravel: null,
    agentCooldownUntil: 0,
    agentDispatchCount: 0,
    bidsPlacedCount: 0,
    nextGiftBoxAt: now,
    properties: [],
    pendingRentDrops: [],
    rentComboCount: 0,
    rentComboExpiresAt: 0,
    bestRentCombo: 0,
    autoInvestRules: {},
    rentHistory: [{ timestamp: now, totalRent: 0, avgPropertyYieldPct: 12.0 }],
    dailyStreak: 0,
    lastDailyBonusDate: null,
    dailyTargetsDate: null,
    dailyRentEarnedToday: 0,
    dailyPropertiesBoughtToday: 0,
    dailySharesBoughtToday: 0,
    dailyCombosToday: 0,
    dailyAuctionsUpgradesToday: 0,
    claimedDailyTargetIds: [],
    yesterdayNetWorth: STARTING_CASH,
    yesterdayPropertiesCount: 0,
    propertyFeverEndsAt: 0,
    lastUpkeepWarningAt: 0,
    timedRandomEvent: null,
    incomingShareOffers: [],
    auctions: [],
    activities: [
      {
        id: 'welcome-1',
        type: 'reward',
        title: 'Modal Awal Level 1 Diterima',
        detail:
          'Lokasi Anda mengikuti GPS nyata. Tugaskan Agen terpisah untuk memindai & membeli properti di seluruh dunia.',
        amountDelta: STARTING_CASH,
        coinsDelta: STARTING_COINS,
        diamondsDelta: STARTING_DIAMONDS,
        timestamp: now,
      },
    ],
    localFeed: createInitialGlobalFeed(),
    buyoutOffers: [],
    claimedTaskIds: [],
    totalCheckinsCollected: 0,
    totalAuctionsWon: 0,
    totalRentCollected: 0,
    localRivals: createInitialLocalRivals(),
    localSeasonNumber: 1,
    localSeasonEndsAt: now + SEASON_DURATION_MS,
    devModeUnlocked: false,
    weatherOverride: null,
    recentUpgrades: {},
  };
}

export function loadTycoonState(): TycoonState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialTycoonState();
    const parsed = JSON.parse(raw) as Partial<TycoonState>;
    const base = createInitialTycoonState();
    return {
      ...base,
      ...parsed,
      playerId: parsed.playerId || base.playerId,
      friendCode: parsed.friendCode || deriveFriendCode(parsed.playerId || base.playerId),
      avatarId: parsed.avatarId || base.avatarId,
      frameId: parsed.frameId || base.frameId,
      unlockedAvatarIds: Array.isArray(parsed.unlockedAvatarIds)
        ? parsed.unlockedAvatarIds
        : base.unlockedAvatarIds,
      unlockedFrameIds: Array.isArray(parsed.unlockedFrameIds)
        ? parsed.unlockedFrameIds
        : base.unlockedFrameIds,
      claimedEventIds: Array.isArray(parsed.claimedEventIds)
        ? parsed.claimedEventIds
        : base.claimedEventIds,
      tutorialCompleted:
        typeof parsed.tutorialCompleted === 'boolean' ? parsed.tutorialCompleted : true,
      authPromptSeen:
        typeof parsed.authPromptSeen === 'boolean' ? parsed.authPromptSeen : false,
      batterySaverEnabled:
        typeof parsed.batterySaverEnabled === 'boolean' ? parsed.batterySaverEnabled : false,
      vipExpiresAt:
        typeof parsed.vipExpiresAt === 'number' && Number.isFinite(parsed.vipExpiresAt)
          ? parsed.vipExpiresAt
          : 0,
      diamonds: typeof parsed.diamonds === 'number' ? parsed.diamonds : base.diamonds,
      shareCards:
        typeof parsed.shareCards === 'number'
          ? Math.max(0, parsed.shareCards)
          : base.shareCards,
      lawyersCount:
        typeof parsed.lawyersCount === 'number' ? Math.max(1, parsed.lawyersCount) : base.lawyersCount,
      skills: { ...base.skills, ...(parsed.skills || {}) },
      agentSkills: { ...base.agentSkills, ...(parsed.agentSkills || {}) },
      agentLevel: Math.max(1, parsed.agentLevel ?? 1),
      playerLat: typeof parsed.playerLat === 'number' ? parsed.playerLat : null,
      playerLng: typeof parsed.playerLng === 'number' ? parsed.playerLng : null,
      gpsEnabled: typeof parsed.gpsEnabled === 'boolean' ? parsed.gpsEnabled : true,
      agentTravel: parsed.agentTravel || null,
      agentCooldownUntil: typeof parsed.agentCooldownUntil === 'number' ? parsed.agentCooldownUntil : 0,
      agentDispatchCount: typeof parsed.agentDispatchCount === 'number' ? parsed.agentDispatchCount : 0,
      bidsPlacedCount: typeof parsed.bidsPlacedCount === 'number' ? parsed.bidsPlacedCount : 0,
      properties: Array.isArray(parsed.properties) ? parsed.properties : [],
      pendingRentDrops: Array.isArray(parsed.pendingRentDrops) ? parsed.pendingRentDrops : [],
      rentComboCount: typeof parsed.rentComboCount === 'number' ? parsed.rentComboCount : 0,
      rentComboExpiresAt:
        typeof parsed.rentComboExpiresAt === 'number' ? parsed.rentComboExpiresAt : 0,
      bestRentCombo: typeof parsed.bestRentCombo === 'number' ? parsed.bestRentCombo : 0,
      autoInvestRules:
        parsed.autoInvestRules && typeof parsed.autoInvestRules === 'object'
          ? parsed.autoInvestRules
          : {},
      rentHistory:
        Array.isArray(parsed.rentHistory) && parsed.rentHistory.length > 0
          ? parsed.rentHistory.slice(-40)
          : base.rentHistory,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      dailyTargetsDate: typeof parsed.dailyTargetsDate === 'string' ? parsed.dailyTargetsDate : null,
      dailyRentEarnedToday:
        typeof parsed.dailyRentEarnedToday === 'number' ? parsed.dailyRentEarnedToday : 0,
      dailyPropertiesBoughtToday:
        typeof parsed.dailyPropertiesBoughtToday === 'number'
          ? parsed.dailyPropertiesBoughtToday
          : 0,
      dailySharesBoughtToday:
        typeof parsed.dailySharesBoughtToday === 'number'
          ? parsed.dailySharesBoughtToday
          : 0,
      dailyCombosToday: typeof parsed.dailyCombosToday === 'number' ? parsed.dailyCombosToday : 0,
      dailyAuctionsUpgradesToday:
        typeof parsed.dailyAuctionsUpgradesToday === 'number'
          ? parsed.dailyAuctionsUpgradesToday
          : 0,
      claimedDailyTargetIds: Array.isArray(parsed.claimedDailyTargetIds)
        ? parsed.claimedDailyTargetIds
        : [],
      touchEffectsEnabled:
        typeof parsed.touchEffectsEnabled === 'boolean' ? parsed.touchEffectsEnabled : true,
      yesterdayNetWorth:
        typeof parsed.yesterdayNetWorth === 'number' && parsed.yesterdayNetWorth > 0
          ? parsed.yesterdayNetWorth
          : STARTING_CASH,
      yesterdayPropertiesCount:
        typeof parsed.yesterdayPropertiesCount === 'number' && parsed.yesterdayPropertiesCount >= 0
          ? parsed.yesterdayPropertiesCount
          : 0,
      propertyFeverEndsAt:
        typeof parsed.propertyFeverEndsAt === 'number' ? parsed.propertyFeverEndsAt : 0,
      lastUpkeepWarningAt:
        typeof parsed.lastUpkeepWarningAt === 'number' ? parsed.lastUpkeepWarningAt : 0,
      timedRandomEvent: parsed.timedRandomEvent ?? null,
      incomingShareOffers: Array.isArray(parsed.incomingShareOffers)
        ? parsed.incomingShareOffers
        : [],
      auctions: Array.isArray(parsed.auctions) ? parsed.auctions : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities.slice(0, 40) : base.activities,
      localFeed:
        Array.isArray(parsed.localFeed) && parsed.localFeed.length > 0
          ? parsed.localFeed.slice(0, 40)
          : base.localFeed,
      buyoutOffers: Array.isArray(parsed.buyoutOffers) ? parsed.buyoutOffers : [],
      claimedTaskIds: Array.isArray(parsed.claimedTaskIds) ? parsed.claimedTaskIds : [],
      localRivals:
        Array.isArray(parsed.localRivals) && parsed.localRivals.length >= 90
          ? parsed.localRivals
          : base.localRivals,
      localSeasonEndsAt:
        typeof parsed.localSeasonEndsAt === 'number' && parsed.localSeasonEndsAt > Date.now()
          ? parsed.localSeasonEndsAt
          : Date.now() + SEASON_DURATION_MS,
      devModeUnlocked: Boolean(parsed.devModeUnlocked),
      weatherOverride: parsed.weatherOverride ?? null,
      recentUpgrades:
        parsed.recentUpgrades && typeof parsed.recentUpgrades === 'object'
          ? parsed.recentUpgrades
          : {},
    };
  } catch {
    return createInitialTycoonState();
  }
}

export function saveTycoonState(state: TycoonState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export function resetTycoonState(): TycoonState {
  const fresh = createInitialTycoonState();
  saveTycoonState(fresh);
  return fresh;
}
