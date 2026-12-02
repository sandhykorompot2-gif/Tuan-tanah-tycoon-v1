export type TycoonTab =
  | 'dashboard'
  | 'buy'
  | 'portfolio'
  | 'feed'
  | 'marketplace'
  | 'shop'
  | 'skills'
  | 'rank';

export type SkillId =
  | 'explorer'
  | 'lawyer'
  | 'banker'
  | 'innovator'
  | 'speculator'
  | 'landlord'
  | 'accountant'
  | 'tycoon_magnet';

export type AgentSkillId =
  | 'navigator'
  | 'negotiator'
  | 'treasure_hunter'
  | 'collector'
  | 'radar_analyst'
  | 'stamina_master';

export type FrameId =
  | 'wood'
  | 'wicker'
  | 'iron'
  | 'bronze'
  | 'leather'
  | 'steel'
  | 'gold'
  | 'sapphire'
  | 'veteran'
  | 'rank_bronze'
  | 'silver'
  | 'rank_gold'
  | 'platinum'
  | 'emerald'
  | 'diamond'
  | 'master_royal'
  | 'master'
  | 'master_gold'
  | 'grandmaster'
  | 'mythic'
  | 'mythic_ember'
  | 'royal'
  | 'mythic_wings'
  | 'immortal'
  | 'common'
  | 'uncommon'
  | 'epic'
  | 'legendary'
  | 'mythical'
  | 'cosmic'
  | 'prismatic'
  | 'divine';

export interface GlobalChatMessage {
  id: string;
  uid: string;
  senderId: string;
  senderName: string;
  senderAvatarId: string;
  senderFrameId: FrameId;
  isVip: boolean;
  isDeveloper?: boolean;
  isHuman: true;
  text: string;
  createdAt: number;
}

export type AmenityId = 'wifi' | 'vip' | 'security' | 'signage' | 'renovation';

export type WeatherCondition = 'clear' | 'rain' | 'storm' | 'wind';

export type FeedReactionType = 'fire' | 'clap' | 'gem' | 'wow';

export interface FeedComment {
  id: string;
  authorId: string;
  authorName: string;
  avatarId: string;
  frameId?: FrameId;
  text: string;
  timestamp: number;
}

export interface GlobalFeedItem {
  id: string;
  type: 'sale' | 'auction_win' | 'auction_list' | 'buyout' | 'upgrade';
  actorId: string;
  actorName: string;
  actorAvatarId: string;
  actorFrameId?: FrameId;
  propertyName: string;
  category: string;
  amount: number;
  sharePercent?: number;
  isRare?: boolean;
  isLegendary?: boolean;
  summary: string;
  timestamp: number;
  reactions: Record<FeedReactionType, string[]>;
  comments: FeedComment[];
}

export interface WeatherInfo {
  condition: WeatherCondition;
  tempC: number;
  locationLabel: string;
  checkinMultiplier: number;
  rentMultiplier: number;
  isAuto: boolean;
}

export interface AgentTravelState {
  fromLat: number;
  fromLng: number;
  targetLat: number;
  targetLng: number;
  targetLabel: string;
  startedAt: number;
  arrivesAt: number;
  distanceMeters: number;
  speedKmh: number;
}

export type TerritoryTier = 'city' | 'regency' | 'country';

export interface DiscoveredVenue {
  placeId: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
  googleMapsUri?: string;
  valuation: number;
  dailyCheckins: number;
  rivalPercent: number;
  rivalOwnerName: string | null;
  rivalAvatarId?: string | null;
  isSynthetic?: boolean;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  diamondCostPer10Pct?: number;
  regionLabel?: string;
  totalCards?: number;
  territoryTier?: TerritoryTier;
  countryCode?: string;
  capitalName?: string;
  capitalLat?: number;
  capitalLng?: number;
  areaKm2?: number;
}

export interface OwnedProperty {
  placeId: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  googleMapsUri?: string;
  baseValuation: number;
  ownedPercent: number; // 0.1 to 100+ (with printed Share Cards)
  paperworkRemainingSec: number;
  paperworkTotalSec: number;
  amenities: Record<AmenityId, number>;
  totalRentEarned: number;
  dailyCheckins: number;
  rivalPercent?: number;
  rivalOwnerName?: string | null;
  rivalAvatarId?: string | null;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  diamondCostPer10Pct?: number;
  lastUpgradedAt?: number;
  regionLabel?: string;
  totalCards?: number;
  printedBonusPercent?: number;
  territoryTier?: TerritoryTier;
  countryCode?: string;
}

export interface AutoInvestRule {
  placeId: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  googleMapsUri?: string;
  baseValuation: number;
  dailyCheckins: number;
  rivalPercent: number;
  rivalOwnerName?: string | null;
  rivalAvatarId?: string | null;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  diamondCostPer10Pct?: number;
  territoryTier?: TerritoryTier;
  countryCode?: string;
  shareStepPercent: number;
  cashThreshold: number;
  enabled: boolean;
  lastTriggeredAt?: number;
}

export interface RentHistoryPoint {
  timestamp: number;
  totalRent: number;
  avgPropertyYieldPct: number;
}

export interface AuctionBidEntry {
  bidderId: string;
  bidderName: string;
  avatarId?: string;
  amount: number;
  timestamp: number;
}

export interface AuctionListing {
  id: string;
  placeId: string;
  name: string;
  category: string;
  valuation: number;
  sharePercent: number;
  currentBid: number;
  minIncrement: number;
  highestBidder: string;
  highestBidderId?: string;
  secondsRemaining: number;
  bidCount: number;
  isPlayerListing: boolean;
  lat: number;
  lng: number;
  googleMapsUri?: string;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  regionLabel?: string;
  totalCards?: number;
  bidHistory?: AuctionBidEntry[];
  savedPropertySnapshot?: OwnedProperty;
}

export interface ActivityEntry {
  id: string;
  type:
    | 'rent'
    | 'paperwork'
    | 'upkeep'
    | 'auction'
    | 'buyout'
    | 'reward'
    | 'upgrade'
    | 'agent'
    | 'autoinvest'
    | 'dev';
  title: string;
  detail: string;
  amountDelta?: number;
  coinsDelta?: number;
  diamondsDelta?: number;
  timestamp: number;
}

export interface BuyoutOffer {
  id: string;
  placeId: string;
  propertyName: string;
  buyerName: string;
  sharePercent: number;
  offerAmount: number;
  expiresInSec: number;
}

export interface PlayerShareOffer {
  id: string;
  placeId: string;
  propertyName: string;
  category: string;
  fromPlayerId: string;
  fromPlayerName: string;
  fromAvatarId: string;
  toPlayerId: string;
  sharePercent: number;
  offerAmount: number;
  createdAt: number;
  expiresAt: number;
}

export interface TimedRandomEvent {
  id: string;
  title: string;
  description: string;
  targetCategoryKey: string;
  targetCategoryLabel: string;
  targetPlaceId?: string;
  rewardCash: number;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardShareCards: number;
  startedAt: number;
  expiresAt: number;
  completed: boolean;
  claimed: boolean;
}

export interface PlayerPropertySummary {
  placeId?: string;
  name: string;
  category: string;
  percent: number;
  value: number;
  valuation?: number;
  dailyCheckins?: number;
  isRare?: boolean;
  isLegendary?: boolean;
}

export interface LocalRival {
  id: string;
  name: string;
  avatarId: string;
  frameId?: FrameId;
  gender: 'male' | 'female';
  archetype?: 'agresif' | 'kolektor' | 'spekulan' | 'sultan';
  netWorth: number;
  propertyWealth?: number;
  level: number;
  agentLevel?: number;
  propertiesCount?: number;
  totalRentCollected?: number;
  propertiesSummary?: PlayerPropertySummary[];
}

export interface OnlinePlayerInfo {
  id: string;
  firebaseUid?: string;
  friendCode?: string;
  emailHash?: string;
  name: string;
  avatarId: string;
  frameId?: FrameId;
  netWorth: number;
  propertyWealth?: number;
  isDeveloper?: boolean;
  level: number;
  agentLevel: number;
  lat: number;
  lng: number;
  lastActive: number;
  propertiesCount?: number;
  totalRentCollected?: number;
  propertiesSummary?: PlayerPropertySummary[];
  isBot?: boolean;
}

export interface InspectablePlayerProfile {
  id: string;
  friendCode?: string;
  name: string;
  avatarId: string;
  frameId?: FrameId;
  rank?: number;
  isSelf: boolean;
  isOnline: boolean;
  isBot?: boolean;
  isDeveloper?: boolean;
  level: number;
  agentLevel: number;
  netWorth: number;
  propertyWealth?: number;
  cash?: number;
  coins?: number;
  diamonds?: number;
  propertiesCount: number;
  totalRentCollected: number;
  totalCheckinsCollected?: number;
  totalAuctionsWon?: number;
  dailyStreak?: number;
  propertiesSummary: PlayerPropertySummary[];
  highestPropertyName?: string;
  highestPropertyValue?: number;
  avgCheckinPerDay?: number;
  avgCheckinIntervalMin?: number;
  skills?: Record<SkillId, number>;
  agentSkills?: Record<AgentSkillId, number>;
}

export interface SharedShareholder {
  ownerId: string;
  ownerName: string;
  avatarId: string;
  frameId?: FrameId;
  percent: number;
}

export interface ShareholderDisplay {
  id: string;
  name: string;
  avatarId?: string;
  percent: number;
  role: 'you' | 'online' | 'rival' | 'open';
}

export interface WorldSnapshot {
  seasonNumber: number;
  seasonEndsAt: number;
  players: OnlinePlayerInfo[];
  totalPlayersCount?: number;
  propertyHolders: Record<string, SharedShareholder[]>;
  auctions: AuctionListing[];
  globalFeed?: GlobalFeedItem[];
}

export interface SeasonWinner {
  rank: number;
  id: string;
  name: string;
  avatarId?: string;
  netWorth: number;
  rewardCash: number;
  rewardCoins: number;
  rewardDiamonds?: number;
}

export interface MarketNotification {
  id: string;
  title: string;
  detail: string;
  type: 'market' | 'season' | 'reward' | 'alert';
  timestamp: number;
}

export interface GiftBoxReward {
  cash: number;
  coins: number;
  diamonds: number;
  shareCards?: number;
  agentXp: number;
  label: string;
}

export interface PendingRentDrop {
  id: string;
  placeId: string;
  propertyName: string;
  category: string;
  baseAmount: number;
  visitors: number;
  createdAt: number;
  expiresAt: number;
}

export interface TycoonState {
  playerId: string;
  friendCode?: string;
  playerName: string;
  avatarId: string;
  frameId: FrameId;
  unlockedAvatarIds: string[];
  unlockedFrameIds: FrameId[];
  claimedEventIds: string[];
  tutorialCompleted: boolean;
  authPromptSeen: boolean;
  onlineMode: boolean;
  marketNotificationsEnabled: boolean;
  touchEffectsEnabled: boolean;
  batterySaverEnabled: boolean;
  vipExpiresAt: number;
  musicEnabled: boolean;
  muted: boolean;
  cash: number;
  coins: number;
  diamonds: number;
  shareCards: number;
  lawyersCount: number;
  skills: Record<SkillId, number>;
  agentLevel: number;
  agentXp: number;
  agentSkillPoints: number;
  agentSkills: Record<AgentSkillId, number>;
  playerLat: number | null;
  playerLng: number | null;
  gpsEnabled: boolean;
  agentLat: number;
  agentLng: number;
  agentTravel: AgentTravelState | null;
  agentCooldownUntil: number;
  agentDispatchCount: number;
  bidsPlacedCount: number;
  nextGiftBoxAt: number;
  properties: OwnedProperty[];
  pendingRentDrops: PendingRentDrop[];
  rentComboCount: number;
  rentComboExpiresAt: number;
  bestRentCombo: number;
  autoInvestRules: Record<string, AutoInvestRule>;
  rentHistory: RentHistoryPoint[];
  dailyStreak: number;
  lastDailyBonusDate: string | null;
  dailyTargetsDate: string | null;
  dailyRentEarnedToday: number;
  dailyPropertiesBoughtToday: number;
  dailySharesBoughtToday: number;
  dailyCombosToday: number;
  dailyAuctionsUpgradesToday: number;
  claimedDailyTargetIds: string[];
  yesterdayNetWorth: number;
  yesterdayPropertiesCount: number;
  propertyFeverEndsAt: number;
  lastUpkeepWarningAt: number;
  timedRandomEvent: TimedRandomEvent | null;
  incomingShareOffers: PlayerShareOffer[];
  auctions: AuctionListing[];
  activities: ActivityEntry[];
  localFeed: GlobalFeedItem[];
  buyoutOffers: BuyoutOffer[];
  claimedTaskIds: string[];
  totalCheckinsCollected: number;
  totalAuctionsWon: number;
  totalRentCollected: number;
  localRivals: LocalRival[];
  localSeasonNumber: number;
  localSeasonEndsAt: number;
  devModeUnlocked: boolean;
  weatherOverride: WeatherCondition | null;
  recentUpgrades: Record<string, number>;
}
