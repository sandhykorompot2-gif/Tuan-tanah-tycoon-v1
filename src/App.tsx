import { APIProvider } from '@vis.gl/react-google-maps';
import { User } from 'firebase/auth';
import { Bell, Navigation, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AgentGiftBoxesModal } from './components/AgentGiftBoxesModal';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { BuyPropertiesMap } from './components/BuyPropertiesMap';
import { DashboardView } from './components/DashboardView';
import { GameLoadingScreen } from './components/GameLoadingScreen';
import { GlobalFeedView } from './components/GlobalFeedView';
import { MarketplaceView } from './components/MarketplaceView';
import { NeonParticleLayer, triggerNeonBurst } from './components/NeonParticleLayer';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { PortfolioView } from './components/PortfolioView';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { RankLeaderboardView } from './components/RankLeaderboardView';
import { RentComboBar } from './components/RentComboBar';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { SkillsUpgradeView } from './components/SkillsUpgradeView';
import { TutorialModal } from './components/TutorialModal';
import { TycoonHeader } from './components/TycoonHeader';
import { TycoonNav } from './components/TycoonNav';
import {
  AVATAR_CATALOG,
  FRAME_CATALOG,
  isAvatarUnlocked,
  isFrameUnlocked,
} from './tycoon/avatars';
import {
  AGENT_SKILLS_CATALOG,
  AMENITIES_CATALOG,
  BANK_EXCHANGE_PACKS,
  computeAgentFlightSpeedKmh,
  computeAgentTravelDurationSec,
  computeLevelProgress,
  computeNetWorth,
  computePropertyWealth,
  computeSkipDiamondCost,
  createInitialLocalRivals,
  DAILY_TARGETS_CATALOG,
  deriveFriendCode,
  distanceMeters,
  doesVenueMatchTimedEvent,
  evaluateAiShareOffer,
  EVENTS_CATALOG,
  fetchRealtimeLocationWeather,
  formatMoney,
  generateTimedRandomEvent,
  getAgentCooldownMs,
  getAgentNegotiatorDiscount,
  getAgentTravelModeLabel,
  getAgentXpNeeded,
  getAmenityUpgradeCost,
  getBankSellTaxRate,
  getCashTankCap,
  getDateOffsetStr,
  getDynamicDiamondCashRate,
  getLawyerHireCost,
  getLeaderboardWealth,
  getMarketplaceFeeRate,
  getMaxPropertySlots,
  getPaperworkSeconds,
  getPortfolioSetBonus,
  getPropertyDailyRentEstimate,
  getPropertyDailyUpkeep,
  getPropertyEffectiveValuation,
  getPropertyStakeValue,
  getPropertyTotalCards,
  getRentComboMultiplier,
  getStreakRewardForDay,
  getTerritoryShareCardCost,
  getWeatherModifiers,
  GIFT_BOX_COOLDOWN_MS,
  isAgentInCountryCapital,
  isDeveloperEmail,
  isVipActive,
  PROPERTY_FEVER_DURATION_MS,
  RENT_COMBO_WINDOW_MS,
  RENT_DROP_LIFETIME_MS,
  RIVAL_PROFILES,
  SEASON_DURATION_MS,
  SHARE_CARD_PACKS,
  shareGameInvite,
  SKILLS_CATALOG,
  STARTING_CASH,
  syncDailyTargetsDate,
  TOP_RANK_REWARDS,
  TYCOON_TASKS,
  VIP_PACKS,
  WORLD_TERRITORIES,
} from './tycoon/economy';
import {
  deleteGlobalChatMessage,
  isFirebaseConfigured,
  loadPrivateSaveFromFirestore,
  reloadCurrentUser,
  resendVerificationEmail,
  searchPlayersInFirestore,
  sendGlobalChatMessage,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  signUpWithEmail,
  subscribeAuthState,
  subscribeGlobalChat,
  subscribeGlobalPlayersFromFirestore,
  syncPlayerDirectoryToFirestore,
  syncPrivateSaveToFirestore,
} from './tycoon/firebase';
import { tycoonSound } from './tycoon/sound';
import { loadTycoonState, resetTycoonState, saveTycoonState } from './tycoon/storage';
import {
  ActivityEntry,
  AgentSkillId,
  AmenityId,
  AuctionListing,
  AutoInvestRule,
  DiscoveredVenue,
  FeedComment,
  FeedReactionType,
  FrameId,
  GiftBoxReward,
  GlobalChatMessage,
  GlobalFeedItem,
  InspectablePlayerProfile,
  MarketNotification,
  OnlinePlayerInfo,
  OwnedProperty,
  PendingRentDrop,
  PlayerShareOffer,
  SeasonWinner,
  SharedShareholder,
  SkillId,
  TycoonState,
  TycoonTab,
  WeatherCondition,
  WeatherInfo,
  WorldSnapshot,
} from './tycoon/types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

function appendActivity(
  list: ActivityEntry[],
  entry: Omit<ActivityEntry, 'id' | 'timestamp'>
): ActivityEntry[] {
  const next: ActivityEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  return [next, ...list].slice(0, 40);
}

function appendFeedItem(
  list: GlobalFeedItem[],
  entry: Omit<GlobalFeedItem, 'id' | 'timestamp' | 'reactions' | 'comments'>
): GlobalFeedItem[] {
  const next: GlobalFeedItem = {
    ...entry,
    id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    reactions: { fire: [], clap: [], gem: [], wow: [] },
    comments: [],
  };
  return [next, ...list].slice(0, 40);
}

function applyAgentXp(
  curLevel: number,
  curXp: number,
  curPoints: number,
  gainedXp: number
): { agentLevel: number; agentXp: number; agentSkillPoints: number; leveledUp: boolean } {
  let lvl = curLevel;
  let xp = curXp + gainedXp;
  let pts = curPoints;
  let leveledUp = false;

  while (xp >= getAgentXpNeeded(lvl)) {
    xp -= getAgentXpNeeded(lvl);
    lvl += 1;
    pts += 1;
    leveledUp = true;
  }

  return { agentLevel: lvl, agentXp: xp, agentSkillPoints: pts, leveledUp };
}

export default function App() {
  const [state, setState] = useState<TycoonState>(() => {
    const loaded = loadTycoonState();
    tycoonSound.setMuted(loaded.muted);
    tycoonSound.setMusicEnabled(loaded.musicEnabled);
    return loaded;
  });

  const [activeTab, setActiveTab] = useState<TycoonTab>('buy');
  const [discoveredVenues, setDiscoveredVenues] = useState<DiscoveredVenue[]>([]);
  const [weatherInfo, setWeatherInfo] = useState<WeatherInfo>(() => {
    const mods = getWeatherModifiers('clear');
    return {
      condition: 'clear',
      tempC: 28,
      locationLabel: 'Jakarta',
      checkinMultiplier: mods.checkinMultiplier,
      rentMultiplier: mods.rentMultiplier,
      isAuto: true,
    };
  });
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState(true);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [arrivalLabel, setArrivalLabel] = useState('Lokasi Saat Ini');
  const [inspectedProfile, setInspectedProfile] = useState<InspectablePlayerProfile | null>(null);

  // Status multiplayer online & Firebase lintas perangkat
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firestorePlayers, setFirestorePlayers] = useState<OnlinePlayerInfo[]>([]);
  const [globalChatMessages, setGlobalChatMessages] = useState<GlobalChatMessage[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerInfo[]>([]);
  const [totalOnlinePlayersCount, setTotalOnlinePlayersCount] = useState<number>(100);
  const [onlineFeed, setOnlineFeed] = useState<GlobalFeedItem[]>([]);
  const [propertyHolders, setPropertyHolders] = useState<Record<string, SharedShareholder[]>>({});
  const [onlineSeasonNumber, setOnlineSeasonNumber] = useState(1);
  const [onlineSeasonEndsAt, setOnlineSeasonEndsAt] = useState(
    () => Date.now() + SEASON_DURATION_MS
  );
  const [marketNotifications, setMarketNotifications] = useState<MarketNotification[]>([]);
  const [arcadeAnnouncement, setArcadeAnnouncement] = useState<{
    id: number;
    kind: string;
    text: string;
  } | null>(null);
  const [gpsPromptDismissed, setGpsPromptDismissed] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const tickCounterRef = useRef(0);
  const lastCloudSyncAtRef = useRef(0);
  const authSessionDismissedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const propertyHoldersRef = useRef(propertyHolders);
  propertyHoldersRef.current = propertyHolders;
  const weatherInfoRef = useRef(weatherInfo);
  weatherInfoRef.current = weatherInfo;
  const lastWeatherCoordRef = useRef<{ lat: number; lng: number } | null>(null);
  const playerLabelRef = useRef<string>('Lokasi GPS Anda');
  const hasInitialGpsSnapRef = useRef(false);

  const pushMarketNotification = useCallback(
    (title: string, detail: string, type: MarketNotification['type'] = 'market') => {
      if (!stateRef.current.marketNotificationsEnabled) return;
      const item: MarketNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        detail,
        type,
        timestamp: Date.now(),
      };
      setMarketNotifications((prev) => [item, ...prev].slice(0, 6));
    },
    []
  );

  // Real-time location weather + Dev Mode weather override
  useEffect(() => {
    if (state.weatherOverride) {
      const mods = getWeatherModifiers(state.weatherOverride);
      setWeatherInfo({
        condition: state.weatherOverride,
        tempC:
          state.weatherOverride === 'storm'
            ? 24
            : state.weatherOverride === 'rain'
              ? 25
              : state.weatherOverride === 'wind'
                ? 27
                : 30,
        locationLabel: 'Pengaturan Pengembang',
        checkinMultiplier: mods.checkinMultiplier,
        rentMultiplier: mods.rentMultiplier,
        isAuto: false,
      });
      return;
    }

    const lat = state.playerLat ?? state.agentLat;
    const lng = state.playerLng ?? state.agentLng;
    const label = state.playerLat !== null ? playerLabelRef.current : 'Lokasi Agen';

    const prevCoord = lastWeatherCoordRef.current;
    const movedFar =
      !prevCoord || distanceMeters(prevCoord.lat, prevCoord.lng, lat, lng) > 2500;

    if (movedFar) {
      lastWeatherCoordRef.current = { lat, lng };
      void fetchRealtimeLocationWeather(lat, lng, label).then((info) => {
        if (!stateRef.current.weatherOverride) {
          setWeatherInfo(info);
        }
      });
    }
  }, [state.playerLat, state.playerLng, state.agentLat, state.agentLng, state.weatherOverride]);

  // Refresh real-time weather every 5 minutes
  useEffect(() => {
    const timer = setInterval(() => {
      const s = stateRef.current;
      if (s.weatherOverride) return;
      const lat = s.playerLat ?? s.agentLat;
      const lng = s.playerLng ?? s.agentLng;
      const label = s.playerLat !== null ? playerLabelRef.current : 'Lokasi Agen';
      void fetchRealtimeLocationWeather(lat, lng, label).then((info) => {
        if (!stateRef.current.weatherOverride) {
          setWeatherInfo(info);
        }
      });
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (marketNotifications.length === 0) return;
    const timer = setTimeout(() => {
      setMarketNotifications((prev) => prev.slice(0, -1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [marketNotifications]);

  useEffect(() => {
    const unlock = () => {
      tycoonSound.unlockAndStartMusic();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      tycoonSound.stopMusic();
    };
  }, []);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    saveTycoonState(state);
  }, [state]);

  // Sinkronisasi Firebase Auth & Cloud Profile (agar teman lintas perangkat dapat saling menemukan akun)
  useEffect(() => {
    const unsub = subscribeAuthState(async (user) => {
      setFirebaseUser(user);
      if (!user || !user.emailVerified) return;
      lastCloudSyncAtRef.current = Date.now();

      const cloud = await loadPrivateSaveFromFirestore(user.uid);
      setState((prev) => {
        const fc = cloud?.friendCode || prev.friendCode || deriveFriendCode(user.uid);
        if (
          cloud &&
          prev.properties.length === 0 &&
          prev.totalRentCollected === 0 &&
          (cloud.cash > prev.cash || cloud.coins > prev.coins || cloud.diamonds > prev.diamonds)
        ) {
          return {
            ...prev,
            friendCode: fc,
            playerName: cloud.playerName || prev.playerName,
            avatarId: cloud.avatarId || prev.avatarId,
            frameId: cloud.frameId || prev.frameId,
            cash: cloud.cash,
            coins: cloud.coins,
            diamonds: cloud.diamonds,
            shareCards: cloud.shareCards,
            lawyersCount: cloud.lawyersCount,
            agentLevel: Math.max(prev.agentLevel, cloud.agentLevel),
          };
        }
        return prev.friendCode === fc ? prev : { ...prev, friendCode: fc };
      });

      const cur = stateRef.current;
      const fcNow = cloud?.friendCode || cur.friendCode || deriveFriendCode(user.uid);
      const nw = computeNetWorth(cur);
      const pw = computePropertyWealth(cur);
      await syncPlayerDirectoryToFirestore({
        uid: user.uid,
        playerId: cur.playerId,
        friendCode: fcNow,
        email: user.email,
        name: cur.playerName,
        avatarId: cur.avatarId,
        frameId: cur.frameId,
        netWorth: nw,
        propertyWealth: pw,
        isDeveloper: isDeveloperEmail(user.email),
        level: computeLevelProgress(nw).level,
        agentLevel: cur.agentLevel,
        lat: cur.agentLat,
        lng: cur.agentLng,
        propertiesCount: cur.properties.length,
        totalRentCollected: cur.totalRentCollected,
        isOnline: cur.onlineMode,
      });
      await syncPrivateSaveToFirestore(user.uid, cur, fcNow);
    });
    return unsub;
  }, []);

  // Berlangganan Direktori Pemain Global Firestore secara real-time
  useEffect(() => {
    if (!state.onlineMode) return;
    const unsub = subscribeGlobalPlayersFromFirestore((players) => {
      setFirestorePlayers(players);
    });
    return unsub;
  }, [state.onlineMode]);

  // Berlangganan Chat Global Pemain Manusia (Firestore)
  useEffect(() => {
    if (!firebaseUser) {
      setGlobalChatMessages([]);
      return;
    }
    const unsub = subscribeGlobalChat((messages) => {
      setGlobalChatMessages(messages);
    });
    return unsub;
  }, [firebaseUser?.uid]);

  // Sinkron berkala status pemain ke Firestore saat sudah masuk akun terverifikasi
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const now = Date.now();
    if (now - lastCloudSyncAtRef.current < 10_000) return;
    lastCloudSyncAtRef.current = now;

    const fc = state.friendCode || deriveFriendCode(firebaseUser.uid);
    const nw = computeNetWorth(state);
    const pw = computePropertyWealth(state);
    void syncPlayerDirectoryToFirestore({
      uid: firebaseUser.uid,
      playerId: state.playerId,
      friendCode: fc,
      email: firebaseUser.email,
      name: state.playerName,
      avatarId: state.avatarId,
      frameId: state.frameId,
      netWorth: nw,
      propertyWealth: pw,
      isDeveloper: isDeveloperEmail(firebaseUser.email),
      level: computeLevelProgress(nw).level,
      agentLevel: state.agentLevel,
      lat: state.agentLat,
      lng: state.agentLng,
      propertiesCount: state.properties.length,
      totalRentCollected: state.totalRentCollected,
      isOnline: state.onlineMode,
    });
    void syncPrivateSaveToFirestore(firebaseUser.uid, state, fc);
  }, [
    firebaseUser,
    state.playerId,
    state.friendCode,
    state.playerName,
    state.avatarId,
    state.frameId,
    state.cash,
    state.coins,
    state.diamonds,
    state.shareCards,
    state.properties.length,
    state.totalRentCollected,
    state.agentLevel,
    state.agentLat,
    state.agentLng,
    state.onlineMode,
  ]);

  // Dengarkan pengumuman suara & teks arcade
  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const onAnnouncement = (ev: Event) => {
      const detail = (ev as CustomEvent<{ kind: string; text: string }>).detail;
      if (!detail?.text) return;
      setArcadeAnnouncement({
        id: Date.now(),
        kind: detail.kind || 'arrival',
        text: detail.text,
      });
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setArcadeAnnouncement(null), 2900);
    };
    window.addEventListener('tycoon:announcement', onAnnouncement);
    return () => {
      window.removeEventListener('tycoon:announcement', onAnnouncement);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  const sendWs = useCallback((type: string, payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, payload }));
    }
  }, []);

  // WebSocket Multiplayer Connection
  useEffect(() => {
    if (!state.onlineMode) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      return;
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        const s = stateRef.current;
        ws.send(
          JSON.stringify({
            type: 'player:sync',
            payload: {
              id: s.playerId,
              friendCode: s.friendCode || deriveFriendCode(s.playerId),
              name: s.playerName,
              avatarId: s.avatarId,
              frameId: s.frameId,
              netWorth: computeNetWorth(s),
              propertyWealth: computePropertyWealth(s),
              isDeveloper: isDeveloperEmail(firebaseUser?.email),
              agentLevel: s.agentLevel,
              lat: s.agentLat,
              lng: s.agentLng,
              propertiesCount: s.properties.length,
              totalRentCollected: s.totalRentCollected,
              propertiesSummary: s.properties.slice(0, 12).map((p) => ({
                placeId: p.placeId,
                name: p.name,
                category: p.category,
                percent: p.ownedPercent,
                valuation: p.baseValuation,
                value: getPropertyStakeValue(p),
                isRare: p.isRare,
                isLegendary: p.isLegendary,
                dailyCheckins: p.dailyCheckins,
              })),
            },
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type: string;
            payload?: unknown;
          };

          if (msg.type === 'world:state' && msg.payload) {
            const snap = msg.payload as WorldSnapshot;
            setOnlinePlayers(snap.players || []);
            if (typeof snap.totalPlayersCount === 'number') {
              setTotalOnlinePlayersCount(snap.totalPlayersCount);
            }
            if (Array.isArray(snap.globalFeed)) {
              setOnlineFeed(snap.globalFeed);
            }
            setPropertyHolders(snap.propertyHolders || {});
            setOnlineSeasonNumber(snap.seasonNumber || 1);
            setOnlineSeasonEndsAt(snap.seasonEndsAt || Date.now() + SEASON_DURATION_MS);

            if (Array.isArray(snap.auctions) && snap.auctions.length > 0) {
              setState((prev) => {
                const incomingMap = new Map(snap.auctions.map((sa) => [sa.id, sa]));
                const existingIds = new Set(prev.auctions.map((a) => a.id));
                const mergedExisting = prev.auctions.map((a) => {
                  const fresh = incomingMap.get(a.id);
                  if (!fresh) return a;
                  return {
                    ...a,
                    currentBid: Math.max(a.currentBid, fresh.currentBid),
                    highestBidder:
                      fresh.bidCount >= a.bidCount ? fresh.highestBidder : a.highestBidder,
                    highestBidderId:
                      fresh.bidCount >= a.bidCount ? fresh.highestBidderId : a.highestBidderId,
                    bidCount: Math.max(a.bidCount, fresh.bidCount),
                    bidHistory: fresh.bidHistory ?? a.bidHistory,
                  };
                });
                const newLots = snap.auctions
                  .filter((sa) => !existingIds.has(sa.id))
                  .map((sa) => ({ ...sa, isPlayerListing: false }));
                return { ...prev, auctions: [...newLots, ...mergedExisting] };
              });
            }
          } else if (msg.type === 'market:event' && msg.payload) {
            const ev = msg.payload as {
              title?: string;
              ownerId?: string;
              ownerName?: string;
              placeId?: string;
              venueName?: string;
              percent?: number;
              amount?: number;
            };
            if (ev.ownerId !== stateRef.current.playerId) {
              const isCoOwned =
                ev.placeId &&
                stateRef.current.properties.some((p) => p.placeId === ev.placeId);
              if (isCoOwned && ev.percent && ev.venueName) {
                const buyer = ev.ownerName || 'Pemain Online';
                const valStr = ev.amount ? formatMoney(ev.amount) : '';
                const detailMsg = `${buyer} membeli +${ev.percent.toFixed(1)}% saham di ${ev.venueName}${
                  valStr ? ` senilai ${valStr}` : ''
                }!`;
                pushMarketNotification(
                  'Pesaing Beli Saham Propertimu!',
                  detailMsg,
                  'alert'
                );
                tycoonSound.playBid();
                setState((prev) => ({
                  ...prev,
                  activities: appendActivity(prev.activities, {
                    type: 'buyout',
                    title: `Pesaing Beli Saham · ${ev.venueName}`,
                    detail: detailMsg,
                  }),
                }));
              } else if (ev.title) {
                pushMarketNotification('Aktivitas Pasar Online', ev.title, 'market');
              }
            }
          } else if (msg.type === 'auction:outbid' && msg.payload) {
            const ob = msg.payload as {
              auctionId: string;
              venueName: string;
              prevLeaderId: string;
              prevBid: number;
              newBidderName: string;
              newBid: number;
            };
            if (ob.prevLeaderId === stateRef.current.playerId) {
              setState((prev) => {
                const feeRate = getMarketplaceFeeRate(prev.skills);
                const refund = Math.round(ob.prevBid * (1 + feeRate));
                return {
                  ...prev,
                  cash: prev.cash + refund,
                  activities: appendActivity(prev.activities, {
                    type: 'auction',
                    title: `Tersalip di Lelang · ${ob.venueName}`,
                    detail: `${ob.newBidderName} menawar ${formatMoney(ob.newBid)}. Dana dikembalikan.`,
                    amountDelta: refund,
                  }),
                };
              });
              pushMarketNotification(
                'Tawaran Lelang Tersalip!',
                `${ob.newBidderName} menawar lebih tinggi di ${ob.venueName}.`,
                'alert'
              );
            }
          } else if (msg.type === 'season:reset' && msg.payload) {
            const data = msg.payload as {
              completedSeason: number;
              seasonEndsAt: number;
              winners: SeasonWinner[];
            };
            setOnlineSeasonEndsAt(data.seasonEndsAt);
            setState((prev) => {
              const myPrize = data.winners.find((w) => w.id === prev.playerId);
              const bonusCash = myPrize ? myPrize.rewardCash : 0;
              const bonusCoins = myPrize ? myPrize.rewardCoins : 0;
              const bonusDiamonds = myPrize?.rewardDiamonds ?? 0;
              const nextCash = prev.cash + bonusCash;

              tycoonSound.playLevelUp();

              return {
                ...prev,
                cash: nextCash,
                coins: prev.coins + bonusCoins,
                diamonds: prev.diamonds + bonusDiamonds,
                activities: appendActivity(prev.activities, {
                  type: 'reward',
                  title: `Hadiah Rank Musim #${data.completedSeason} · Aset Terjaga`,
                  detail: myPrize
                    ? `Selamat! Peringkat #${myPrize.rank} meraih ${formatMoney(bonusCash)}, ${bonusCoins} Koin & ${bonusDiamonds} Berlian. Seluruh properti tetap aman.`
                    : 'Siklus peringkat 15 menit selesai. Seluruh properti & portofolio Anda tetap terjaga.',
                  amountDelta: bonusCash > 0 ? bonusCash : undefined,
                  coinsDelta: bonusCoins > 0 ? bonusCoins : undefined,
                  diamondsDelta: bonusDiamonds > 0 ? bonusDiamonds : undefined,
                }),
              };
            });

            const topSummary = data.winners
              .map((w) => `#${w.rank} ${w.name}`)
              .join(' · ');
            pushMarketNotification(
              `Musim #${data.completedSeason} Selesai!`,
              topSummary
                ? `Juara Top 3: ${topSummary}. Seluruh properti pemain tetap aman.`
                : 'Siklus hadiah rank 15 menit selesai.',
              'season'
            );
          } else if (msg.type === 'dev:gift_received' && msg.payload) {
            const gift = msg.payload as {
              targetId: string;
              targetName: string;
              cash: number;
              coins: number;
              senderName?: string;
            };
            const cur = stateRef.current;
            if (
              gift.targetId === cur.playerId ||
              gift.targetName.toLowerCase() === cur.playerName.toLowerCase()
            ) {
              setState((prev) => ({
                ...prev,
                cash: prev.cash + (gift.cash || 0),
                coins: prev.coins + (gift.coins || 0),
                activities: appendActivity(prev.activities, {
                  type: 'dev',
                  title: `Kiriman Pengembang dari ${gift.senderName || 'Pengembang'}`,
                  detail: 'Dana Kas & Koin langsung diterima.',
                  amountDelta: gift.cash || undefined,
                  coinsDelta: gift.coins || undefined,
                }),
              }));
              tycoonSound.playArcadeVoice(
                'target',
                `Anda menerima kiriman ${formatMoney(gift.cash || 0)} & ${gift.coins || 0} Koin!`
              );
              pushMarketNotification(
                'Kiriman Pengembang Diterima!',
                `+${formatMoney(gift.cash || 0)} Kas & +${gift.coins || 0} Koin masuk ke akun Anda.`,
                'reward'
              );
            }
          } else if (msg.type === 'share:offer_received' && msg.payload) {
            const offer = msg.payload as PlayerShareOffer;
            if (offer && offer.toPlayerId === stateRef.current.playerId) {
              setState((prev) => {
                const exists = (prev.incomingShareOffers ?? []).some((o) => o.id === offer.id);
                if (exists) return prev;
                return {
                  ...prev,
                  incomingShareOffers: [offer, ...(prev.incomingShareOffers ?? [])].slice(0, 12),
                };
              });
              tycoonSound.playBid();
              pushMarketNotification(
                'Tawaran Saham Masuk!',
                `${offer.fromPlayerName} menawar ${formatMoney(offer.offerAmount)} untuk ${offer.sharePercent.toFixed(1)}% ${offer.propertyName}.`,
                'market'
              );
            }
          } else if (msg.type === 'share:offer_resolved' && msg.payload) {
            const res = msg.payload as {
              offer: PlayerShareOffer;
              accepted: boolean;
              sellerName?: string;
              valuation?: number;
              lat?: number;
              lng?: number;
              isRare?: boolean;
              isLegendary?: boolean;
              starRating?: number;
              regionLabel?: string;
              totalCards?: number;
            };
            const cur = stateRef.current;
            if (res.offer && res.offer.fromPlayerId === cur.playerId) {
              if (res.accepted) {
                setState((prev) => {
                  if (prev.cash < res.offer.offerAmount) return prev;
                  const existing = prev.properties.find((p) => p.placeId === res.offer.placeId);
                  if (!existing && prev.properties.length >= getMaxPropertySlots(prev.skills)) {
                    return prev;
                  }
                  const val = res.valuation || Math.round((res.offer.offerAmount * 100) / Math.max(1, res.offer.sharePercent));
                  const pwSec = getPaperworkSeconds(
                    prev.skills,
                    val,
                    undefined,
                    isVipActive(prev)
                  );
                  const nextProps = existing
                    ? prev.properties.map((p) =>
                        p.placeId === res.offer.placeId
                          ? { ...p, ownedPercent: Math.min(100, Math.round((p.ownedPercent + res.offer.sharePercent) * 10) / 10) }
                          : p
                      )
                    : [
                        ...prev.properties,
                        {
                          placeId: res.offer.placeId,
                          name: res.offer.propertyName,
                          category: res.offer.category,
                          lat: res.lat ?? prev.agentLat,
                          lng: res.lng ?? prev.agentLng,
                          baseValuation: val,
                          ownedPercent: res.offer.sharePercent,
                          paperworkRemainingSec: pwSec,
                          paperworkTotalSec: pwSec,
                          amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                          totalRentEarned: 0,
                          dailyCheckins: 40,
                          isRare: res.isRare,
                          isLegendary: res.isLegendary,
                          starRating: res.starRating,
                          regionLabel: res.regionLabel,
                          totalCards: res.totalCards ?? getPropertyTotalCards(val, Boolean(res.isLegendary), Boolean(res.isRare)),
                        },
                      ];
                  const matchEv = doesVenueMatchTimedEvent(res.offer.category, prev.timedRandomEvent);
                  return {
                    ...prev,
                    cash: prev.cash - res.offer.offerAmount,
                    dailySharesBoughtToday:
                      (prev.dailySharesBoughtToday ?? 0) + res.offer.sharePercent,
                    properties: nextProps,
                    timedRandomEvent:
                      matchEv && prev.timedRandomEvent
                        ? { ...prev.timedRandomEvent, completed: true }
                        : prev.timedRandomEvent,
                    activities: appendActivity(prev.activities, {
                      type: 'buyout',
                      title: `Negosiasi Saham Disetujui · ${res.offer.propertyName}`,
                      detail: `${res.sellerName || 'Pemilik'} menerima tawaran ${formatMoney(res.offer.offerAmount)} untuk ${res.offer.sharePercent.toFixed(1)}%.`,
                      amountDelta: -res.offer.offerAmount,
                    }),
                  };
                });
                tycoonSound.playPurchase();
                pushMarketNotification(
                  'Tawaran Saham Diterima!',
                  `${res.sellerName || 'Pemilik'} melepas ${res.offer.sharePercent.toFixed(1)}% ${res.offer.propertyName}.`,
                  'reward'
                );
              } else {
                pushMarketNotification(
                  'Tawaran Saham Ditolak',
                  `${res.sellerName || 'Pemilik'} menolak tawaranmu untuk ${res.offer.propertyName}.`,
                  'alert'
                );
              }
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        reconnectTimer = setTimeout(connect, 3500);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
    };
  }, [state.onlineMode, pushMarketNotification]);

  useEffect(() => {
    if (!state.onlineMode || !wsConnected) return;
    sendWs('player:sync', {
      id: state.playerId,
      friendCode: state.friendCode || deriveFriendCode(state.playerId),
      name: state.playerName,
      avatarId: state.avatarId,
      frameId: state.frameId,
      netWorth: computeNetWorth(state),
      propertyWealth: computePropertyWealth(state),
      isDeveloper: isDeveloperEmail(firebaseUser?.email),
      agentLevel: state.agentLevel,
      lat: state.agentLat,
      lng: state.agentLng,
      propertiesCount: state.properties.length,
      totalRentCollected: state.totalRentCollected,
      propertiesSummary: state.properties.slice(0, 12).map((p) => ({
        placeId: p.placeId,
        name: p.name,
        category: p.category,
        percent: p.ownedPercent,
        valuation: p.baseValuation,
        value: getPropertyStakeValue(p),
        isRare: p.isRare,
        isLegendary: p.isLegendary,
        dailyCheckins: p.dailyCheckins,
      })),
    });
  }, [
    state.onlineMode,
    wsConnected,
    firebaseUser?.email,
    state.playerId,
    state.friendCode,
    state.playerName,
    state.avatarId,
    state.frameId,
    state.cash,
    state.properties,
    state.totalRentCollected,
    state.agentLevel,
    state.agentLat,
    state.agentLng,
    sendWs,
  ]);

  const prevFeverRef = useRef(state.propertyFeverEndsAt ?? 0);
  const prevUpkeepWarnRef = useRef(state.lastUpkeepWarningAt ?? 0);
  const prevAgentTravelRef = useRef(state.agentTravel);
  const prevCoOwnerActIdRef = useRef<string | null>(null);

  useEffect(() => {
    const top = state.activities[0];
    if (
      top &&
      top.id !== prevCoOwnerActIdRef.current &&
      top.title.startsWith('Pesaing Beli Saham (Offline)')
    ) {
      prevCoOwnerActIdRef.current = top.id;
      tycoonSound.playBid();
      pushMarketNotification(
        'Pesaing Beli Saham Propertimu!',
        top.detail,
        'alert'
      );
    }
  }, [state.activities, pushMarketNotification]);

  useEffect(() => {
    const curFever = state.propertyFeverEndsAt ?? 0;
    if (curFever > prevFeverRef.current && curFever > Date.now()) {
      prevFeverRef.current = curFever;
      tycoonSound.playArcadeVoice('fever', 'Property Fever! Sewa Check-in 2 Kali Lipat!');
      pushMarketNotification(
        'PROPERTY FEVER 2X (60d)!',
        'Pendapatan sewa check-in seluruh properti digandakan selama 60 detik!',
        'reward'
      );
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 90, '#F59E0B', 28);
      }
    }
  }, [state.propertyFeverEndsAt, pushMarketNotification]);

  useEffect(() => {
    const curWarn = state.lastUpkeepWarningAt ?? 0;
    if (curWarn > prevUpkeepWarnRef.current) {
      prevUpkeepWarnRef.current = curWarn;
      const estUpkeep = state.properties.reduce(
        (sum, p) => sum + Math.round(getPropertyDailyUpkeep(p, state.skills) / 20),
        0
      );
      tycoonSound.playArcadeVoice(
        'alert',
        'Peringatan! Saldo kas hampir habis untuk biaya perawatan!'
      );
      pushMarketNotification(
        'Kas Hampir Tidak Cukup untuk Perawatan!',
        `Tagihan berikutnya ${formatMoney(estUpkeep)}, Kas saat ini ${formatMoney(
          state.cash
        )}. Jual 10% saham atau klaim sewa segera.`,
        'alert'
      );
    }
  }, [state.lastUpkeepWarningAt, state.properties, state.skills, state.cash, pushMarketNotification]);

  useEffect(() => {
    const wasTraveling = prevAgentTravelRef.current;
    prevAgentTravelRef.current = state.agentTravel;
    if (wasTraveling && !state.agentTravel) {
      setArrivalLabel(wasTraveling.targetLabel);
      tycoonSound.playArcadeVoice('arrival', `Agen tiba di ${wasTraveling.targetLabel}!`);
      if (Date.now() >= state.nextGiftBoxAt) {
        setGiftModalOpen(true);
      }
    }
  }, [state.agentTravel, state.nextGiftBoxAt]);

  // 1-second simulation tick (travel, rent + weather + fever, auto-invest, paperwork, upkeep warning, auctions, rivals, 15-min reset)
  useEffect(() => {
    const interval = setInterval(() => {
      tickCounterRef.current += 1;
      const tickNum = tickCounterRef.current;

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        let changed = prev !== prevRaw;
        let cash = prev.cash;
        let coins = prev.coins;
        let diamonds = prev.diamonds;
        let shareCards = prev.shareCards ?? 0;
        let agentLat = prev.agentLat;
        let agentLng = prev.agentLng;
        let agentTravel = prev.agentTravel;
        let agentLevel = prev.agentLevel;
        let agentXp = prev.agentXp;
        let agentSkillPoints = prev.agentSkillPoints;
        let activities = prev.activities;
        let totalCheckinsCollected = prev.totalCheckinsCollected;
        let totalRentCollected = prev.totalRentCollected;
        let totalAuctionsWon = prev.totalAuctionsWon;
        let localRivals = prev.localRivals;
        let localFeed = prev.localFeed;
        let localSeasonNumber = prev.localSeasonNumber;
        let localSeasonEndsAt = prev.localSeasonEndsAt;
        let rentHistory = prev.rentHistory;
        let autoInvestRules = prev.autoInvestRules;
        let dailyRentEarnedToday = prev.dailyRentEarnedToday ?? 0;
        let dailyPropertiesBoughtToday = prev.dailyPropertiesBoughtToday ?? 0;
        let dailySharesBoughtToday = prev.dailySharesBoughtToday ?? 0;
        let propertyFeverEndsAt = prev.propertyFeverEndsAt ?? 0;
        let lastUpkeepWarningAt = prev.lastUpkeepWarningAt ?? 0;
        let pendingRentDrops: PendingRentDrop[] = (prev.pendingRentDrops ?? []).filter(
          (d) => d.expiresAt > Date.now()
        );
        if (pendingRentDrops.length !== (prev.pendingRentDrops ?? []).length) {
          changed = true;
        }
        let rentComboCount = prev.rentComboCount ?? 0;
        let rentComboExpiresAt = prev.rentComboExpiresAt ?? 0;
        if (rentComboCount > 0 && rentComboExpiresAt > 0 && Date.now() >= rentComboExpiresAt) {
          rentComboCount = 0;
          rentComboExpiresAt = 0;
          changed = true;
        }
        let timedRandomEvent = prev.timedRandomEvent ?? null;
        const nowTickMs = Date.now();
        if (
          !timedRandomEvent ||
          (timedRandomEvent.claimed && nowTickMs >= timedRandomEvent.expiresAt + 12_000) ||
          (!timedRandomEvent.completed && nowTickMs >= timedRandomEvent.expiresAt + 20_000)
        ) {
          timedRandomEvent = generateTimedRandomEvent();
          changed = true;
        }
        const incomingShareOffers = (prev.incomingShareOffers ?? []).filter(
          (o) => o.expiresAt > nowTickMs
        );
        if (incomingShareOffers.length !== (prev.incomingShareOffers ?? []).length) {
          changed = true;
        }
        const tankCap = getCashTankCap(prev.skills);
        const curWeather = weatherInfoRef.current;

        // 0. Agent travel completion check
        if (agentTravel && Date.now() >= agentTravel.arrivesAt) {
          changed = true;
          agentLat = agentTravel.targetLat;
          agentLng = agentTravel.targetLng;
          const xpRes = applyAgentXp(agentLevel, agentXp, agentSkillPoints, 10);
          agentLevel = xpRes.agentLevel;
          agentXp = xpRes.agentXp;
          agentSkillPoints = xpRes.agentSkillPoints;
          if (xpRes.leveledUp) {
            tycoonSound.playLevelUp();
          } else {
            tycoonSound.playCashIn();
          }
          activities = appendActivity(activities, {
            type: 'agent',
            title: `Agen Tiba di ${agentTravel.targetLabel}`,
            detail: `+10 XP Agen. Siap memindai dan membeli saham area baru.`,
          });
          agentTravel = null;
        }

        // 1. Paperwork countdowns
        let properties = prev.properties.map((prop) => {
          if (prop.paperworkRemainingSec > 0) {
            changed = true;
            const rem = prop.paperworkRemainingSec - 1;
            if (rem === 0) {
              activities = appendActivity(activities, {
                type: 'paperwork',
                title: 'Berkas Disetujui',
                detail: `${prop.name} resmi terdaftar dan mulai menghasilkan sewa check-in.`,
              });
              const nowMs = Date.now();
              const welcomeDropAmount = Math.max(
                90,
                Math.round(
                  getPropertyDailyRentEstimate(
                    prop,
                    prev.skills,
                    prev.agentSkills,
                    curWeather.rentMultiplier,
                    1,
                    isVipActive(prev)
                  ) / 18
                )
              );
              pendingRentDrops = [
                ...pendingRentDrops,
                {
                  id: `drop-${prop.placeId}-${nowMs}`,
                  placeId: prop.placeId,
                  propertyName: prop.name,
                  category: prop.category,
                  baseAmount: welcomeDropAmount,
                  visitors: 2,
                  createdAt: nowMs,
                  expiresAt: nowMs + RENT_DROP_LIFETIME_MS,
                },
              ].slice(-6);
              tycoonSound.playCashIn();
            }
            return { ...prop, paperworkRemainingSec: rem };
          }
          return prop;
        });

        // 2. Every 6 seconds: visitor check-in rent payouts + Property Fever 2x + Rent Combo drops
        const activeReadyProps = properties.filter((p) => p.paperworkRemainingSec <= 0);
        if (
          activeReadyProps.length > 0 &&
          Date.now() > propertyFeverEndsAt + 25_000 &&
          Math.random() < 0.012
        ) {
          propertyFeverEndsAt = Date.now() + PROPERTY_FEVER_DURATION_MS;
          changed = true;
          activities = appendActivity(activities, {
            type: 'reward',
            title: 'PROPERTY FEVER AKTIF! (60 Detik)',
            detail: 'Seluruh pendapatan sewa check-in dilipatgandakan 2x selama 60 detik!',
          });
        }

        if (tickNum % 6 === 0 && properties.length > 0) {
          if (activeReadyProps.length > 0) {
            const setBonus = getPortfolioSetBonus(properties);
            const luckyIdx = Math.floor(Math.random() * activeReadyProps.length);
            const target = activeReadyProps[luckyIdx];
            const dailyRent = getPropertyDailyRentEstimate(
              target,
              prev.skills,
              prev.agentSkills,
              curWeather.rentMultiplier,
              setBonus.bonusMultiplier,
              isVipActive(prev)
            );
            const magnetVisitors = 1 + (prev.skills.tycoon_magnet ?? 0) * 0.1;
            const visitors = Math.max(
              1,
              Math.round((1 + Math.random() * 2.5) * curWeather.checkinMultiplier * magnetVisitors)
            );
            const feverMult = Date.now() < propertyFeverEndsAt ? 2 : 1;
            const fullPayout = Math.max(60, Math.round((dailyRent / 30) * visitors * feverMult));
            const autoPayout = Math.max(30, Math.round(fullPayout * 0.6));
            const dropBonusBase = Math.max(40, Math.round(fullPayout * 0.5));
            const nowMs = Date.now();

            if (pendingRentDrops.length < 6) {
              pendingRentDrops = [
                ...pendingRentDrops,
                {
                  id: `drop-${target.placeId}-${nowMs}-${Math.random().toString(36).slice(2, 5)}`,
                  placeId: target.placeId,
                  propertyName: target.name,
                  category: target.category,
                  baseAmount: dropBonusBase,
                  visitors,
                  createdAt: nowMs,
                  expiresAt: nowMs + RENT_DROP_LIFETIME_MS,
                },
              ];
              changed = true;
            }

            if (cash < tankCap) {
              const credited = Math.min(autoPayout, tankCap - cash);
              cash += credited;
              totalCheckinsCollected += visitors;
              totalRentCollected += credited;
              dailyRentEarnedToday += credited;
              changed = true;

              properties = properties.map((p) =>
                p.placeId === target.placeId
                  ? { ...p, totalRentEarned: p.totalRentEarned + credited }
                  : p
              );

              const avgYieldPct =
                Math.round(
                  (12 +
                    Math.min(18, totalRentCollected / 3200) +
                    (prev.skills.innovator ?? 0) * 1.4) *
                    10
                ) / 10;
              rentHistory = [
                ...rentHistory,
                {
                  timestamp: nowMs,
                  totalRent: totalRentCollected,
                  avgPropertyYieldPct: avgYieldPct,
                },
              ].slice(-30);

              activities = appendActivity(activities, {
                type: 'rent',
                title: `Sewa Check-in · ${target.name}`,
                detail: `${visitors} check-in (Cuaca ${getWeatherModifiers(curWeather.condition).label}).`,
                amountDelta: credited,
              });
            }
          }
        }

        // 3. Auto-Invest execution every 4 seconds (respects Pengacara capacity & Cash-only rules)
        if (tickNum % 4 === 0) {
          const discount = getAgentNegotiatorDiscount(prev.agentSkills);
          const maxSlots = getMaxPropertySlots(prev.skills);

          for (const rule of Object.values(autoInvestRules)) {
            if (!rule.enabled) continue;
            if (cash < rule.cashThreshold) continue;

            const existing = properties.find((p) => p.placeId === rule.placeId);
            if (!existing && properties.length >= maxSlots) continue;
            const busyLawyersNow = properties.filter((p) => p.paperworkRemainingSec > 0).length;
            if (!existing && busyLawyersNow >= prev.lawyersCount) continue;

            const myPct = existing ? existing.ownedPercent : 0;
            const onlineUsed = (propertyHoldersRef.current[rule.placeId] || [])
              .filter((h) => h.ownerId !== prev.playerId)
              .reduce((s, h) => s + h.percent, 0);
            const openAvail = Math.max(
              0,
              Math.round((100 - myPct - rule.rivalPercent - onlineUsed) * 10) / 10
            );
            if (openAvail < 1) {
              autoInvestRules = {
                ...autoInvestRules,
                [rule.placeId]: { ...rule, enabled: false },
              };
              changed = true;
              continue;
            }

            const buyPct = Math.min(rule.shareStepPercent, openAvail);
            const cost = Math.round(((rule.baseValuation * buyPct) / 100) * (1 - discount));
            const shareCardCost = rule.territoryTier
              ? getTerritoryShareCardCost(rule.territoryTier, buyPct)
              : 0;
            if (cash < cost || shareCards < shareCardCost) continue;

            cash -= cost;
            shareCards -= shareCardCost;
            dailyPropertiesBoughtToday += 1;
            dailySharesBoughtToday += buyPct;
            changed = true;
            const pwSec = getPaperworkSeconds(
              prev.skills,
              rule.baseValuation,
              rule.territoryTier,
              isVipActive(prev)
            );
            if (existing) {
              properties = properties.map((p) =>
                p.placeId === rule.placeId
                  ? {
                      ...p,
                      ownedPercent: Math.min(100, Math.round((p.ownedPercent + buyPct) * 10) / 10),
                    }
                  : p
              );
            } else {
              properties = [
                ...properties,
                {
                  placeId: rule.placeId,
                  name: rule.name,
                  category: rule.category,
                  lat: rule.lat,
                  lng: rule.lng,
                  googleMapsUri: rule.googleMapsUri,
                  baseValuation: rule.baseValuation,
                  ownedPercent: buyPct,
                  paperworkRemainingSec: pwSec,
                  paperworkTotalSec: pwSec,
                  amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                  totalRentEarned: 0,
                  dailyCheckins: rule.dailyCheckins,
                  rivalPercent: rule.rivalPercent,
                  rivalOwnerName: rule.rivalOwnerName,
                  rivalAvatarId: rule.rivalAvatarId,
                  isRare: rule.isRare,
                  isLegendary: rule.isLegendary,
                  starRating: rule.starRating,
                  diamondCostPer10Pct: rule.diamondCostPer10Pct,
                  territoryTier: rule.territoryTier,
                  countryCode: rule.countryCode,
                },
              ];
            }

            activities = appendActivity(activities, {
              type: 'autoinvest',
              title: `Investasi Otomatis · ${rule.name}`,
              detail: `Membeli otomatis ${buyPct.toFixed(1)}% saham karena Kas ≥ ${formatMoney(
                rule.cashThreshold
              )}${shareCardCost > 0 ? ` (-${shareCardCost} Kartu Saham)` : ''}.`,
              amountDelta: -cost,
            });
            tycoonSound.playPurchase();

            if (prev.onlineMode) {
              sendWs('property:buy', {
                placeId: rule.placeId,
                ownerId: prev.playerId,
                ownerName: prev.playerName,
                avatarId: prev.avatarId,
                frameId: prev.frameId,
                percent: buyPct,
                venueName: rule.name,
                category: rule.category,
                amount: cost,
                isRare: Boolean(rule.isRare),
                isLegendary: Boolean(rule.isLegendary),
              });
            }
            break;
          }
        }

        // 4. Every 30 seconds: upkeep settlement + proactive low-cash warning
        if (tickNum % 5 === 0 && properties.length > 0) {
          const upcomingUpkeep = properties.reduce(
            (sum, p) => sum + Math.round(getPropertyDailyUpkeep(p, prev.skills) / 20),
            0
          );
          if (
            upcomingUpkeep > 0 &&
            cash < upcomingUpkeep * 1.4 &&
            Date.now() - lastUpkeepWarningAt > 45_000
          ) {
            lastUpkeepWarningAt = Date.now();
            changed = true;
            activities = appendActivity(activities, {
              type: 'upkeep',
              title: 'Peringatan Biaya Perawatan Mendatang!',
              detail: `Kas (${formatMoney(cash)}) hampir tidak cukup untuk tagihan ${formatMoney(
                upcomingUpkeep
              )}. Segera klaim sewa atau jual 10% saham.`,
            });
          }
        }

        if (tickNum % 30 === 0 && properties.length > 0) {
          const totalUpkeep = properties.reduce(
            (sum, p) => sum + Math.round(getPropertyDailyUpkeep(p, prev.skills) / 20),
            0
          );
          if (totalUpkeep > 0) {
            const deducted = Math.min(cash, totalUpkeep);
            cash -= deducted;
            changed = true;
            activities = appendActivity(activities, {
              type: 'upkeep',
              title: 'Biaya Perawatan Portofolio',
              detail: `Manajemen & pajak properti (${properties.length} lokasi).`,
              amountDelta: -deducted,
            });
          }
        }

        // 5. Offline AI Rivals progression (cerdas, agresif, dinamis, naik bingkai sesuai peringkat)
        if (!prev.onlineMode && tickNum % 5 === 0) {
          changed = true;
          const archMultMap: Record<string, number> = {
            sultan: 1.65,
            agresif: 1.48,
            kolektor: 1.32,
            spekulan: 1.28,
          };
          const evolvedRivals = prev.localRivals.map((r) => {
            const mult = r.archetype ? archMultMap[r.archetype] ?? 1.2 : 1.2;
            const upgradeBoost = r.archetype === 'kolektor' || r.archetype === 'sultan' ? 1.12 : 1.04;
            const growth = Math.round(
              (480 + r.netWorth * 0.0032 + Math.random() * 1450) * mult * upgradeBoost
            );
            const nextWorth = r.netWorth + growth;
            const nextLvl = computeLevelProgress(nextWorth).level;
            const acquireChance = r.archetype === 'agresif' || r.archetype === 'kolektor' ? 0.08 : 0.05;
            return {
              ...r,
              netWorth: nextWorth,
              level: nextLvl,
              agentLevel: Math.max(r.agentLevel ?? 1, Math.min(25, 1 + Math.floor(nextLvl / 1.3))),
              propertiesCount: Math.min(24, (r.propertiesCount ?? 1) + (Math.random() < acquireChance ? 1 : 0)),
              totalRentCollected: (r.totalRentCollected ?? 0) + Math.round(growth * 0.64),
            };
          });

          // Urutkan & promosikan bingkai unik sesuai tingkat peringkat rival
          const sortedDesc = [...evolvedRivals].sort((a, b) => b.netWorth - a.netWorth);
          const rankFrameMap = new Map<string, FrameId>();
          sortedDesc.forEach((r, idx) => {
            const nextFrame: FrameId =
              idx === 0
                ? 'divine'
                : idx < 3
                  ? 'immortal'
                  : idx < 6
                    ? 'cosmic'
                    : idx < 12
                      ? 'royal'
                      : idx < 20
                        ? 'grandmaster'
                        : idx < 32
                          ? 'diamond'
                          : idx < 48
                            ? 'emerald'
                            : idx < 65
                              ? 'rank_gold'
                              : idx < 82
                                ? 'silver'
                                : 'bronze';
            rankFrameMap.set(r.id, nextFrame);
          });
          localRivals = evolvedRivals.map((r) => ({
            ...r,
            frameId: rankFrameMap.get(r.id) ?? r.frameId,
          }));

          if (tickNum % 25 === 0 && sortedDesc.length > 0) {
            const mover = sortedDesc[Math.floor(Math.random() * Math.min(20, sortedDesc.length))];
            // Cek apakah ada properti pemain dengan saham terbuka yang bisa dibeli sebagian oleh rival AI
            const coCandidates = properties.filter((p) => {
              const openPct = Math.max(0, 100 - p.ownedPercent - (p.rivalPercent ?? 0));
              return openPct >= 5;
            });

            if (coCandidates.length > 0 && Math.random() < 0.42) {
              const targetProp = coCandidates[Math.floor(Math.random() * coCandidates.length)];
              const openPct = Math.max(0, 100 - targetProp.ownedPercent - (targetProp.rivalPercent ?? 0));
              const buyPct = Math.min(openPct, [5, 10, 15][Math.floor(Math.random() * 3)]);
              const txValue = Math.round((targetProp.baseValuation * buyPct) / 100);

              properties = properties.map((p) =>
                p.placeId === targetProp.placeId
                  ? {
                      ...p,
                      rivalPercent: Math.round(((p.rivalPercent ?? 0) + buyPct) * 10) / 10,
                      rivalOwnerName: p.rivalOwnerName ?? mover.name,
                      rivalAvatarId: p.rivalAvatarId ?? mover.avatarId,
                    }
                  : p
              );

              activities = appendActivity(activities, {
                type: 'buyout',
                title: `Pesaing Beli Saham (Offline) · ${targetProp.name}`,
                detail: `${mover.name} membeli +${buyPct.toFixed(1)}% saham di ${targetProp.name} senilai ${formatMoney(txValue)}!`,
              });

              localFeed = appendFeedItem(localFeed, {
                type: 'sale',
                actorId: mover.id,
                actorName: mover.name,
                actorAvatarId: mover.avatarId,
                actorFrameId: mover.frameId,
                propertyName: targetProp.name,
                category: targetProp.category,
                amount: txValue,
                sharePercent: buyPct,
                isRare: targetProp.isRare,
                isLegendary: targetProp.isLegendary,
                summary: `${mover.name} membeli +${buyPct.toFixed(1)}% saham bersama di ${targetProp.name} (${formatMoney(txValue)}).`,
              });
            } else {
              const landmarkSpots = [
                { name: 'Menara Finansial Nusantara', category: 'perkantoran', val: 420000, rare: true, leg: false },
                { name: 'Distrik Kuliner Grand Boulevard', category: 'restoran', val: 280000, rare: false, leg: false },
                { name: 'Monumen Ikonik Ibu Kota', category: 'landmark', val: 1250000, rare: true, leg: true },
                { name: 'Skyline Hotel & Convention', category: 'hotel', val: 560000, rare: true, leg: false },
              ];
              const useTerritory = (mover.archetype === 'sultan' || mover.archetype === 'kolektor') && Math.random() < 0.35;
              const terrPick = WORLD_TERRITORIES[Math.floor(Math.random() * WORLD_TERRITORIES.length)];
              const spot = useTerritory
                ? {
                    name: terrPick.name,
                    category: terrPick.category,
                    val: Math.round(terrPick.valuation * 0.1),
                    rare: true,
                    leg: Boolean(terrPick.isLegendary),
                  }
                : landmarkSpots[Math.floor(Math.random() * landmarkSpots.length)];

              localRivals = localRivals.map((r) =>
                r.id === mover.id
                  ? {
                      ...r,
                      propertiesSummary: [
                        {
                          name: spot.name,
                          category: spot.category,
                          percent: spot.leg ? 15 : 20,
                          value: spot.val,
                          isRare: spot.rare,
                          isLegendary: spot.leg,
                        },
                        ...(r.propertiesSummary ?? []).filter((s) => s.name !== spot.name),
                      ].slice(0, 6),
                    }
                  : r
              );

              localFeed = appendFeedItem(localFeed, {
                type: spot.leg ? 'buyout' : 'sale',
                actorId: mover.id,
                actorName: mover.name,
                actorAvatarId: mover.avatarId,
                actorFrameId: mover.frameId,
                propertyName: spot.name,
                category: spot.category,
                amount: spot.val,
                sharePercent: spot.leg ? 15 : 20,
                isRare: spot.rare,
                isLegendary: spot.leg,
                summary: `${mover.name} mengakuisisi & meng-upgrade saham ${spot.name} secara agresif!`,
              });
            }
          }

          // Reaksi & komentar otomatis antar pemain AI di Global Activity Feed
          if (tickNum % 15 === 0 && localFeed.length > 0 && sortedDesc.length > 1) {
            const targetIdx = Math.floor(Math.random() * Math.min(5, localFeed.length));
            const targetItem = localFeed[targetIdx];
            const botPool = sortedDesc.slice(0, 35).filter((r) => r.id !== targetItem.actorId);
            if (botPool.length > 0) {
              const bot = botPool[Math.floor(Math.random() * botPool.length)];
              const rxKeys: FeedReactionType[] = ['fire', 'clap', 'gem', 'wow'];
              const rx = rxKeys[Math.floor(Math.random() * rxKeys.length)];
              const botComments = [
                'Akuisisi yang sangat agresif, mantap!',
                'ROI aset ini pasti cepat melonjak!',
                'Siap-siap aku salip di bursa lelang nanti!',
                'Strategi diversifikasi kelas atas!',
                'Harga sahamnya makin panas di pasar!',
                'Mantap sekali pergerakan ekspansinya!',
              ];
              const shouldComment = Math.random() < 0.48 && targetItem.comments.length < 15;
              localFeed = localFeed.map((item, idx) => {
                if (idx !== targetIdx) return item;
                const existingRx = item.reactions[rx] || [];
                const nextRx = existingRx.includes(bot.id)
                  ? existingRx
                  : [...existingRx, bot.id].slice(-25);
                const nextComments = shouldComment
                  ? [
                      ...item.comments,
                      {
                        id: `c-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        authorId: bot.id,
                        authorName: bot.name,
                        avatarId: bot.avatarId,
                        frameId: bot.frameId,
                        text: botComments[Math.floor(Math.random() * botComments.length)],
                        timestamp: Date.now(),
                      },
                    ].slice(-25)
                  : item.comments;
                return {
                  ...item,
                  reactions: { ...item.reactions, [rx]: nextRx },
                  comments: nextComments,
                };
              });
            }
          }
        }

        // 6. Offline 15-minute Global Season Rewards (peringkat berdasarkan total kekayaan properti yang dibeli)
        if (!prev.onlineMode && Date.now() >= prev.localSeasonEndsAt) {
          changed = true;
          const myPropWealth = computePropertyWealth({ ...prev, properties });
          const allRankings = [
            ...localRivals.map((r) => ({ id: r.id, name: r.name, wealth: getLeaderboardWealth(r) })),
            { id: prev.playerId, name: prev.playerName, wealth: myPropWealth },
          ].sort((a, b) => b.wealth - a.wealth);

          const myRankIdx = allRankings.findIndex((r) => r.id === prev.playerId);
          const prize = myRankIdx >= 0 && myRankIdx < 3 ? TOP_RANK_REWARDS[myRankIdx] : null;
          const rewardCash = prize ? prize.rewardCash : 0;
          const rewardCoins = prize ? prize.rewardCoins : 0;
          const rewardDiamonds = prize ? prize.rewardDiamonds : 0;

          cash = cash + rewardCash;
          coins = coins + rewardCoins;
          diamonds = diamonds + rewardDiamonds;
          localSeasonNumber = prev.localSeasonNumber + 1;
          localSeasonEndsAt = Date.now() + SEASON_DURATION_MS;

          tycoonSound.playLevelUp();

          activities = appendActivity(activities, {
            type: 'reward',
            title: `Hadiah Rank Musim #${prev.localSeasonNumber} · Aset Terjaga`,
            detail: prize
              ? `${prize.label}! Hadiah ${formatMoney(rewardCash)}, ${rewardCoins} Koin & ${rewardDiamonds} Berlian. Properti Anda tetap utuh.`
              : 'Siklus peringkat 15 menit berakhir. Seluruh properti Anda tetap tersimpan aman.',
            amountDelta: rewardCash > 0 ? rewardCash : undefined,
            coinsDelta: rewardCoins > 0 ? rewardCoins : undefined,
            diamondsDelta: rewardDiamonds > 0 ? rewardDiamonds : undefined,
          });
        }

        // 7. Live Marketplace Auctions countdown + Tactical AI Bidding (lonjakan taktis & evaluasi nilai wajar)
        let auctions: AuctionListing[] = [];
        const smartRivalPool =
          localRivals.length > 0
            ? localRivals.filter(
                (r) =>
                  r.archetype === 'spekulan' ||
                  r.archetype === 'sultan' ||
                  r.archetype === 'agresif' ||
                  r.level >= 2
              )
            : [];
        const fallbackPool = smartRivalPool.length > 0 ? smartRivalPool : localRivals;

        for (const lot of prev.auctions) {
          let nextLot = { ...lot, secondsRemaining: lot.secondsRemaining - 1 };
          changed = true;

          const fairValue =
            nextLot.valuation *
            (nextLot.sharePercent / 100) *
            (nextLot.isLegendary ? 1.58 : nextLot.isRare ? 1.34 : 1.14);
          const isSnipeWindow = nextLot.secondsRemaining <= 16;
          const doubleJumpVal = nextLot.currentBid + nextLot.minIncrement * 2;
          const shouldDoubleJump =
            (isSnipeWindow || nextLot.highestBidder === prev.playerName) &&
            doubleJumpVal <= fairValue &&
            Math.random() < 0.36;
          const nextBidVal = shouldDoubleJump
            ? doubleJumpVal
            : nextLot.currentBid + nextLot.minIncrement;

          if (
            !nextLot.isPlayerListing &&
            !prev.onlineMode &&
            nextLot.secondsRemaining > 2 &&
            nextLot.bidCount < 11 &&
            nextBidVal <= fairValue &&
            Math.random() < (isSnipeWindow ? 0.30 : 0.11)
          ) {
            const rival =
              fallbackPool.length > 0
                ? fallbackPool[Math.floor(Math.random() * Math.min(30, fallbackPool.length))]
                : RIVAL_PROFILES[Math.floor(Math.random() * RIVAL_PROFILES.length)];

            if (rival && nextLot.highestBidder !== rival.name) {
              if (nextLot.highestBidder === prev.playerName) {
                const feeRate = getMarketplaceFeeRate(prev.skills);
                cash += Math.round(nextLot.currentBid * (1 + feeRate));
                activities = appendActivity(activities, {
                  type: 'auction',
                  title: `Tersalip di ${nextLot.name}`,
                  detail: `${rival.name} melakukan ${
                    shouldDoubleJump ? 'lonjakan penawaran taktis' : 'penawaran balik'
                  } ${formatMoney(nextBidVal)}. Dana eskro dikembalikan.`,
                  amountDelta: Math.round(nextLot.currentBid * (1 + feeRate)),
                });
              }
              nextLot = {
                ...nextLot,
                currentBid: nextBidVal,
                highestBidder: rival.name,
                highestBidderId: rival.id,
                bidCount: nextLot.bidCount + 1,
                secondsRemaining: Math.max(nextLot.secondsRemaining, 18),
                bidHistory: [
                  ...(nextLot.bidHistory || []),
                  {
                    bidderId: rival.id,
                    bidderName: rival.name,
                    avatarId: rival.avatarId,
                    amount: nextBidVal,
                    timestamp: Date.now(),
                  },
                ].slice(-12),
              };
            }
          } else if (
            nextLot.isPlayerListing &&
            !prev.onlineMode &&
            nextLot.secondsRemaining > 2 &&
            nextLot.bidCount < 9 &&
            nextBidVal <= fairValue &&
            Math.random() < (isSnipeWindow ? 0.32 : 0.16)
          ) {
            const rival =
              fallbackPool.length > 0
                ? fallbackPool[Math.floor(Math.random() * Math.min(30, fallbackPool.length))]
                : RIVAL_PROFILES[Math.floor(Math.random() * RIVAL_PROFILES.length)];
            if (rival && nextLot.highestBidder !== rival.name) {
              nextLot = {
                ...nextLot,
                currentBid: nextBidVal,
                highestBidder: rival.name,
                highestBidderId: rival.id,
                bidCount: nextLot.bidCount + 1,
                secondsRemaining: Math.max(nextLot.secondsRemaining, 18),
                bidHistory: [
                  ...(nextLot.bidHistory || []),
                  {
                    bidderId: rival.id,
                    bidderName: rival.name,
                    avatarId: rival.avatarId,
                    amount: nextBidVal,
                    timestamp: Date.now(),
                  },
                ].slice(-12),
              };
            }
          }

          if (nextLot.secondsRemaining <= 0) {
            if (nextLot.isPlayerListing) {
              if (nextLot.bidCount > 0) {
                const feeRate = getMarketplaceFeeRate(prev.skills);
                const payout = Math.round(nextLot.currentBid * (1 - feeRate));
                cash += payout;
                activities = appendActivity(activities, {
                  type: 'auction',
                  title: `Terjual di Pasar: ${nextLot.name}`,
                  detail: `Dimenangkan ${nextLot.highestBidder} sebesar ${formatMoney(nextLot.currentBid)}.`,
                  amountDelta: payout,
                });
                tycoonSound.playCashIn();
              } else {
                const snap = nextLot.savedPropertySnapshot;
                if (snap) {
                  const exSnap = properties.find((p) => p.placeId === snap.placeId);
                  if (exSnap) {
                    properties = properties.map((p) =>
                      p.placeId === snap.placeId
                        ? {
                            ...p,
                            ownedPercent: Math.min(
                              100,
                              Math.round((p.ownedPercent + snap.ownedPercent) * 10) / 10
                            ),
                          }
                        : p
                    );
                  } else {
                    properties = [...properties, { ...snap, paperworkRemainingSec: 0 }];
                  }
                }
                activities = appendActivity(activities, {
                  type: 'auction',
                  title: `Lelang Berakhir: ${nextLot.name}`,
                  detail: snap
                    ? 'Tidak ada penawar. Properti dikembalikan ke portofolio Anda.'
                    : 'Tidak ada penawar.',
                });
              }
            } else if (nextLot.highestBidder === prev.playerName) {
              totalAuctionsWon += 1;
              dailySharesBoughtToday += nextLot.sharePercent;
              const existing = properties.find((p) => p.placeId === nextLot.placeId);
              if (existing) {
                properties = properties.map((p) =>
                  p.placeId === nextLot.placeId
                    ? { ...p, ownedPercent: Math.min(100, p.ownedPercent + nextLot.sharePercent) }
                    : p
                );
              } else if (properties.length < getMaxPropertySlots(prev.skills)) {
                const pwSec = getPaperworkSeconds(
                  prev.skills,
                  nextLot.valuation,
                  undefined,
                  isVipActive(prev)
                );
                properties = [
                  ...properties,
                  {
                    placeId: nextLot.placeId,
                    name: nextLot.name,
                    category: nextLot.category,
                    lat: nextLot.lat,
                    lng: nextLot.lng,
                    googleMapsUri: nextLot.googleMapsUri,
                    baseValuation: nextLot.valuation,
                    ownedPercent: nextLot.sharePercent,
                    paperworkRemainingSec: pwSec,
                    paperworkTotalSec: pwSec,
                    amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                    totalRentEarned: 0,
                    dailyCheckins: 45,
                    isRare: nextLot.isRare,
                    isLegendary: nextLot.isLegendary,
                    starRating: nextLot.starRating,
                    regionLabel: nextLot.regionLabel,
                    totalCards:
                      nextLot.totalCards ??
                      getPropertyTotalCards(
                        nextLot.valuation,
                        Boolean(nextLot.isLegendary),
                        Boolean(nextLot.isRare)
                      ),
                  },
                ];
              }
              activities = appendActivity(activities, {
                type: 'auction',
                title: `Menang Lelang: ${nextLot.name}`,
                detail: `Mendapatkan ${nextLot.sharePercent}% saham senilai ${formatMoney(nextLot.currentBid)}.`,
              });
              tycoonSound.playPurchase();
            } else if (!prev.onlineMode && nextLot.bidCount > 0) {
              const rivalWinner = localRivals.find((r) => r.id === nextLot.highestBidderId);
              localFeed = appendFeedItem(localFeed, {
                type: 'auction_win',
                actorId: nextLot.highestBidderId || 'rival',
                actorName: nextLot.highestBidder,
                actorAvatarId: rivalWinner?.avatarId || 'male_2',
                actorFrameId: rivalWinner?.frameId,
                propertyName: nextLot.name,
                category: nextLot.category,
                amount: nextLot.currentBid,
                sharePercent: nextLot.sharePercent,
                isRare: nextLot.isRare,
                isLegendary: nextLot.isLegendary,
                summary: `${nextLot.highestBidder} memenangkan lelang ${nextLot.sharePercent}% ${nextLot.name}.`,
              });
            }
          } else {
            auctions.push(nextLot);
          }
        }

        // 8. Rival Buyout Offers
        let buyoutOffers = prev.buyoutOffers
          .map((o) => ({ ...o, expiresInSec: o.expiresInSec - 1 }))
          .filter((o) => o.expiresInSec > 0);
        if (buyoutOffers.length !== prev.buyoutOffers.length) changed = true;

        if (
          tickNum % 25 === 0 &&
          properties.length > 0 &&
          buyoutOffers.length < 2 &&
          Math.random() < 0.55
        ) {
          const eligible = properties.filter(
            (p) => p.paperworkRemainingSec <= 0 && !buyoutOffers.some((o) => o.placeId === p.placeId)
          );
          if (eligible.length > 0) {
            const pick = eligible[Math.floor(Math.random() * eligible.length)];
            const rival = RIVAL_PROFILES[Math.floor(Math.random() * RIVAL_PROFILES.length)];
            const specBonus = 1.18 + (prev.skills.speculator ?? 0) * 0.04;
            const offerAmount = Math.round(getPropertyStakeValue(pick) * specBonus);
            buyoutOffers = [
              ...buyoutOffers,
              {
                id: `offer-${Date.now()}`,
                placeId: pick.placeId,
                propertyName: pick.name,
                buyerName: rival.name,
                sharePercent: pick.ownedPercent,
                offerAmount,
                expiresInSec: 90,
              },
            ];
            changed = true;
          }
        }

        if (!changed) return prev;
        return {
          ...prev,
          cash,
          coins,
          diamonds,
          shareCards,
          agentLat,
          agentLng,
          agentTravel,
          agentLevel,
          agentXp,
          agentSkillPoints,
          properties,
          pendingRentDrops,
          rentComboCount,
          rentComboExpiresAt,
          autoInvestRules,
          rentHistory,
          auctions,
          activities,
          buyoutOffers,
          totalCheckinsCollected,
          totalRentCollected,
          totalAuctionsWon,
          localRivals,
          localFeed,
          localSeasonNumber,
          localSeasonEndsAt,
          dailyTargetsDate: prev.dailyTargetsDate,
          dailyRentEarnedToday,
          dailyPropertiesBoughtToday,
          dailySharesBoughtToday,
          dailyCombosToday: prev.dailyCombosToday,
          dailyAuctionsUpgradesToday: prev.dailyAuctionsUpgradesToday,
          claimedDailyTargetIds: prev.claimedDailyTargetIds,
          propertyFeverEndsAt,
          lastUpkeepWarningAt,
          timedRandomEvent,
          incomingShareOffers,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [sendWs]);

  // Handlers
  const handleToggleMute = useCallback(() => {
    setState((prev) => {
      const nextMuted = !prev.muted;
      tycoonSound.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    tycoonSound.unlockAndStartMusic();
    setState((prev) => {
      const nextMusic = !prev.musicEnabled;
      tycoonSound.setMusicEnabled(nextMusic);
      return { ...prev, musicEnabled: nextMusic };
    });
  }, []);

  const handleToggleMarketNotifications = useCallback(() => {
    setState((prev) => ({
      ...prev,
      marketNotificationsEnabled: !prev.marketNotificationsEnabled,
    }));
  }, []);

  const handleToggleTouchEffects = useCallback(() => {
    setState((prev) => ({
      ...prev,
      touchEffectsEnabled: !prev.touchEffectsEnabled,
    }));
  }, []);

  const handleToggleBatterySaver = useCallback(() => {
    setState((prev) => ({
      ...prev,
      batterySaverEnabled: !prev.batterySaverEnabled,
    }));
  }, []);

  const handleToggleOnlineMode = useCallback((online: boolean) => {
    setState((prev) => ({
      ...prev,
      onlineMode: online,
      activities: appendActivity(prev.activities, {
        type: 'agent',
        title: online ? 'Beralih ke Mode Online' : 'Beralih ke Mode Offline',
        detail: online
          ? 'Terhubung dengan pemain asli & bursa global real-time.'
          : 'Bermain mandiri melawan rival AI lokal mulai dari Level 1.',
      }),
    }));
  }, []);

  const handleUpdateProfile = useCallback((name: string, avatarId: string) => {
    setState((prev) => ({
      ...prev,
      playerName: name,
      avatarId,
    }));
  }, []);

  const handleSelectFrame = useCallback((frameId: FrameId) => {
    setState((prev) => ({
      ...prev,
      frameId,
    }));
  }, []);

  const handleCompleteTutorial = useCallback(() => {
    setTutorialOpen(false);
    setState((prev) => ({
      ...prev,
      tutorialCompleted: true,
    }));
  }, []);

  const requestRealTimeGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsPromptDismissed(true);
        playerLabelRef.current = 'Lokasi GPS Anda';
        setState((prev) => {
          const shouldSnapAgent =
            !hasInitialGpsSnapRef.current &&
            prev.playerLat === null &&
            !prev.agentTravel &&
            prev.properties.length === 0 &&
            (prev.agentDispatchCount ?? 0) === 0;
          hasInitialGpsSnapRef.current = true;
          return {
            ...prev,
            playerLat: pos.coords.latitude,
            playerLng: pos.coords.longitude,
            gpsEnabled: true,
            ...(shouldSnapAgent
              ? { agentLat: pos.coords.latitude, agentLng: pos.coords.longitude }
              : {}),
          };
        });
      },
      () => {
        // Izin ditolak atau tertunda; banner tetap tersedia bila user ingin mengizinkan lagi
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, []);

  useEffect(() => {
    requestRealTimeGps();
  }, [requestRealTimeGps]);

  const handleLoadingComplete = useCallback(() => {
    setShowLoadingScreen(false);
    requestRealTimeGps();
    if (isFirebaseConfigured() && !firebaseUser && !authSessionDismissedRef.current) {
      setAuthModalOpen(true);
      setState((prev) => ({ ...prev, authPromptSeen: true }));
      return;
    }
    if (!stateRef.current.tutorialCompleted) {
      setTutorialOpen(true);
    }
  }, [requestRealTimeGps, firebaseUser]);

  const handleDismissAuthModal = useCallback(() => {
    authSessionDismissedRef.current = true;
    setAuthModalOpen(false);
    if (!stateRef.current.tutorialCompleted) {
      setTutorialOpen(true);
    }
  }, []);

  const handleCollectRentDrop = useCallback(
    (dropId: string, origin?: { x: number; y: number }) => {
      const nowClick = Date.now();
      const s = stateRef.current;
      const nextComboEst =
        (s.rentComboExpiresAt ?? 0) > nowClick ? (s.rentComboCount ?? 0) + 1 : 1;
      const burstColor = nextComboEst >= 3 ? '#FBBF24' : '#22D3EE';
      const burstCount = nextComboEst >= 3 ? 24 : 16;

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        const now = Date.now();
        const drop = (prev.pendingRentDrops ?? []).find(
          (d) => d.id === dropId && d.expiresAt > now
        );
        if (!drop) return prev;

        const isChainActive = (prev.rentComboExpiresAt ?? 0) > now;
        const nextCombo = isChainActive ? (prev.rentComboCount ?? 0) + 1 : 1;
        const mult = getRentComboMultiplier(nextCombo);
        const feverMult = now < (prev.propertyFeverEndsAt ?? 0) ? 2 : 1;
        const grossBonus = Math.round(drop.baseAmount * mult * feverMult);
        const tankCap = getCashTankCap(prev.skills);
        const credited =
          prev.cash < tankCap ? Math.min(grossBonus, Math.max(drop.baseAmount, tankCap - prev.cash)) : grossBonus;

        if (nextCombo >= 3) {
          tycoonSound.playArcadeVoice(
            'combo',
            `Rent Combo ${nextCombo} kali! Bonus ${mult.toFixed(2)} kali lipat!`
          );
        } else {
          tycoonSound.playCashIn();
        }

        const nextRentTotal = prev.totalRentCollected + credited;
        return {
          ...prev,
          cash: prev.cash + credited,
          totalRentCollected: nextRentTotal,
          totalCheckinsCollected: prev.totalCheckinsCollected + 1,
          dailyRentEarnedToday: (prev.dailyRentEarnedToday ?? 0) + credited,
          dailyCombosToday: (prev.dailyCombosToday ?? 0) + 1,
          rentComboCount: nextCombo,
          rentComboExpiresAt: now + RENT_COMBO_WINDOW_MS,
          bestRentCombo: Math.max(prev.bestRentCombo ?? 0, nextCombo),
          pendingRentDrops: (prev.pendingRentDrops ?? []).filter(
            (d) => d.id !== dropId && d.expiresAt > now
          ),
          properties: prev.properties.map((p) =>
            p.placeId === drop.placeId
              ? { ...p, totalRentEarned: p.totalRentEarned + credited }
              : p
          ),
          activities: appendActivity(prev.activities, {
            type: 'rent',
            title:
              nextCombo >= 2
                ? `RENT COMBO x${mult.toFixed(2)}! · ${drop.propertyName}`
                : `Klaim Sewa Cepat · ${drop.propertyName}`,
            detail: `Pengumpulan beruntun ke-${nextCombo} (${drop.visitors} tamu VIP).`,
            amountDelta: credited,
          }),
        };
      });

      if (origin) {
        triggerNeonBurst(origin.x, origin.y, burstColor, burstCount);
      } else if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 120, burstColor, burstCount);
      }
    },
    []
  );

  const handlePlayerLocationUpdate = useCallback((lat: number, lng: number, label?: string) => {
    if (label) playerLabelRef.current = label;
    setState((prev) => {
      const moved =
        prev.playerLat === null ||
        prev.playerLng === null ||
        distanceMeters(prev.playerLat, prev.playerLng, lat, lng) > 20;
      if (!moved && prev.gpsEnabled && hasInitialGpsSnapRef.current) return prev;

      const shouldSnapInitialAgent =
        !hasInitialGpsSnapRef.current &&
        prev.playerLat === null &&
        !prev.agentTravel &&
        prev.properties.length === 0 &&
        (prev.agentDispatchCount ?? 0) === 0;
      hasInitialGpsSnapRef.current = true;

      return {
        ...prev,
        playerLat: lat,
        playerLng: lng,
        gpsEnabled: true,
        ...(shouldSnapInitialAgent ? { agentLat: lat, agentLng: lng } : {}),
      };
    });
  }, []);

  const handleDispatchAgent = useCallback(
    (lat: number, lng: number, label: string) => {
      const s = stateRef.current;
      const now = Date.now();
      if (s.agentCooldownUntil > now) {
        const rem = Math.ceil((s.agentCooldownUntil - now) / 1000);
        pushMarketNotification(
          'Agen Sedang Masa Jeda',
          `Tunggu ${rem} detik atau lewati jeda dengan Berlian.`,
          'alert'
        );
        return;
      }

      const dist = distanceMeters(s.agentLat, s.agentLng, lat, lng);
      const navLvl = s.agentSkills.navigator ?? 0;
      const staminaLvl = s.agentSkills.stamina_master ?? 0;
      const cooldownMs = getAgentCooldownMs(staminaLvl);
      const durationSec = computeAgentTravelDurationSec(dist, navLvl);
      const speedKmh = computeAgentFlightSpeedKmh(navLvl, dist);
      const modeLabel = getAgentTravelModeLabel(dist);

      if (durationSec <= 0) {
        setArrivalLabel(label);
        const isBoxReady = now >= s.nextGiftBoxAt;
        setState((prev) => {
          const xpRes = applyAgentXp(prev.agentLevel, prev.agentXp, prev.agentSkillPoints, 10);
          if (xpRes.leveledUp) tycoonSound.playLevelUp();
          return {
            ...prev,
            agentLat: lat,
            agentLng: lng,
            agentTravel: null,
            agentDispatchCount: (prev.agentDispatchCount ?? 0) + 1,
            agentCooldownUntil: now + cooldownMs,
            agentLevel: xpRes.agentLevel,
            agentXp: xpRes.agentXp,
            agentSkillPoints: xpRes.agentSkillPoints,
          };
        });
        if (isBoxReady) {
          setGiftModalOpen(true);
        }
        return;
      }

      // Hilangkan seluruh properti di peta segera saat Agen berangkat ke lokasi baru
      setDiscoveredVenues([]);
      tycoonSound.playBid();
      setState((prev) => ({
        ...prev,
        agentDispatchCount: (prev.agentDispatchCount ?? 0) + 1,
        agentCooldownUntil: now + cooldownMs,
        agentTravel: {
          fromLat: prev.agentLat,
          fromLng: prev.agentLng,
          targetLat: lat,
          targetLng: lng,
          targetLabel: label,
          startedAt: now,
          arrivesAt: now + durationSec * 1000,
          distanceMeters: dist,
          speedKmh,
        },
        activities: appendActivity(prev.activities, {
          type: 'agent',
          title: `${modeLabel} Agen Berangkat ke ${label}`,
          detail: `Kecepatan ${speedKmh} km/j · Estimasi tiba ${durationSec} detik (bisa dilewati pakai Berlian).`,
        }),
      }));
    },
    [pushMarketNotification]
  );

  const handleSkipAgentTravel = useCallback(() => {
    const s = stateRef.current;
    if (!s.agentTravel) return;
    const remSec = Math.max(0, Math.ceil((s.agentTravel.arrivesAt - Date.now()) / 1000));
    const cost = computeSkipDiamondCost(remSec);
    if (s.diamonds < cost) {
      pushMarketNotification(
        'Berlian Tidak Cukup',
        `Butuh ${cost} Berlian untuk mempercepat penerbangan Agen.`,
        'alert'
      );
      return;
    }

    const label = s.agentTravel.targetLabel;
    const targetLat = s.agentTravel.targetLat;
    const targetLng = s.agentTravel.targetLng;
    const isBoxReady = Date.now() >= s.nextGiftBoxAt;
    setArrivalLabel(label);

    tycoonSound.playCashIn();
    setState((prev) => {
      if (!prev.agentTravel) return prev;
      const xpRes = applyAgentXp(prev.agentLevel, prev.agentXp, prev.agentSkillPoints, 10);
      return {
        ...prev,
        diamonds: Math.max(0, prev.diamonds - cost),
        agentLat: targetLat,
        agentLng: targetLng,
        agentTravel: null,
        agentLevel: xpRes.agentLevel,
        agentXp: xpRes.agentXp,
        agentSkillPoints: xpRes.agentSkillPoints,
        activities: appendActivity(prev.activities, {
          type: 'agent',
          title: `Penerbangan Dipercepat · ${label}`,
          detail: `Menggunakan ${cost} Berlian agar Agen langsung tiba di lokasi.`,
          diamondsDelta: -cost,
        }),
      };
    });

    if (isBoxReady) {
      setGiftModalOpen(true);
    }
  }, [pushMarketNotification]);

  const handleSkipAgentCooldown = useCallback(() => {
    const s = stateRef.current;
    const remSec = Math.max(0, Math.ceil((s.agentCooldownUntil - Date.now()) / 1000));
    if (remSec <= 0) return;
    const cost = Math.max(1, Math.ceil(remSec / 10));
    if (s.diamonds < cost) {
      pushMarketNotification(
        'Berlian Tidak Cukup',
        `Butuh ${cost} Berlian untuk melewati masa jeda Agen.`,
        'alert'
      );
      return;
    }
    tycoonSound.playCashIn();
    setState((prev) => ({
      ...prev,
      diamonds: Math.max(0, prev.diamonds - cost),
      agentCooldownUntil: 0,
      activities: appendActivity(prev.activities, {
        type: 'agent',
        title: 'Masa Jeda Agen Dilewati',
        detail: `Menggunakan ${cost} Berlian agar Agen siap diterbangkan kembali.`,
        diamondsDelta: -cost,
      }),
    }));
  }, [pushMarketNotification]);

  const handleExchangeDiamonds = useCallback(
    (packId: string) => {
      const pack = BANK_EXCHANGE_PACKS.find((p) => p.id === packId);
      if (!pack) return;
      const s = stateRef.current;
      if (s.diamonds < pack.diamondCost) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${pack.diamondCost} Berlian untuk menukar ${pack.label}.`,
          'alert'
        );
        return;
      }
      tycoonSound.playCashIn();
      setState((prev) => {
        if (prev.diamonds < pack.diamondCost) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds - pack.diamondCost,
          cash: prev.cash + pack.cashGain,
          coins: prev.coins + pack.coinsGain,
          shareCards: (prev.shareCards ?? 0) + (pack.shareCardsGain ?? 0),
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Tukar Bank · ${pack.label}`,
            detail: `Menukar ${pack.diamondCost} Berlian menjadi ${
              pack.shareCardsGain
                ? `${pack.shareCardsGain} Kartu Saham`
                : 'modal ekspansi'
            }.`,
            amountDelta: pack.cashGain > 0 ? pack.cashGain : undefined,
            coinsDelta: pack.coinsGain > 0 ? pack.coinsGain : undefined,
            diamondsDelta: -pack.diamondCost,
          }),
        };
      });
    },
    [pushMarketNotification]
  );

  const handleBuyShareCardPack = useCallback(
    (packId: string) => {
      const pack = SHARE_CARD_PACKS.find((p) => p.id === packId);
      if (!pack) return;
      const s = stateRef.current;
      if (s.diamonds < pack.diamondCost) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${pack.diamondCost} Berlian untuk membeli ${pack.cards.toLocaleString('id-ID')} Kartu Saham.`,
          'alert'
        );
        return;
      }
      tycoonSound.playCashIn();
      setState((prev) => {
        if (prev.diamonds < pack.diamondCost) return prev;
        const nextTotal = (prev.shareCards ?? 0) + pack.cards;
        return {
          ...prev,
          diamonds: prev.diamonds - pack.diamondCost,
          shareCards: nextTotal,
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Toko · Beli ${pack.cards.toLocaleString('id-ID')} Kartu Saham`,
            detail: `Gudang tak terbatas · Total stok kini ${nextTotal.toLocaleString('id-ID')} Kartu.`,
            diamondsDelta: -pack.diamondCost,
          }),
        };
      });
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 180, '#22D3EE', 26);
      }
      pushMarketNotification(
        `+${pack.cards.toLocaleString('id-ID')} Kartu Saham Dibeli!`,
        `Gunakan Kartu Saham untuk membeli Kota/Kabupaten/Negara atau cetak +10% saham ekstra.`,
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const handleExchangeDiamondDynamic = useCallback(
    (diamondsToSpend: number) => {
      const s = stateRef.current;
      if (diamondsToSpend <= 0 || s.diamonds < diamondsToSpend) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${diamondsToSpend} Berlian untuk ditukar ke Kas.`,
          'alert'
        );
        return;
      }
      const { ratePerDiamond, trend } = getDynamicDiamondCashRate(Date.now());
      const cashGain = diamondsToSpend * ratePerDiamond;
      tycoonSound.playCashIn();
      setState((prev) => {
        if (prev.diamonds < diamondsToSpend) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds - diamondsToSpend,
          cash: prev.cash + cashGain,
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Kurs Dinamis · ${diamondsToSpend} 💎 → Kas`,
            detail: `Kurs ${formatMoney(ratePerDiamond)}/💎 (${trend === 'up' ? 'Tren Naik' : 'Tren Turun'}).`,
            amountDelta: cashGain,
            diamondsDelta: -diamondsToSpend,
          }),
        };
      });
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 200, '#34D399', 22);
      }
      pushMarketNotification(
        `Tukar ${diamondsToSpend} 💎 Berhasil!`,
        `Menerima ${formatMoney(cashGain)} (Kurs ${formatMoney(ratePerDiamond)}/💎).`,
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const handleExchangeDiamondsForCoins = useCallback(
    (diamondsToSpend: number, coinsGain: number) => {
      const s = stateRef.current;
      if (diamondsToSpend <= 0 || s.diamonds < diamondsToSpend) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${diamondsToSpend} Berlian untuk menukar ${coinsGain} Koin Emas.`,
          'alert'
        );
        return;
      }
      tycoonSound.playCashIn();
      setState((prev) => {
        if (prev.diamonds < diamondsToSpend) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds - diamondsToSpend,
          coins: prev.coins + coinsGain,
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Toko · +${coinsGain} Koin Emas`,
            detail: `Menukar ${diamondsToSpend} Berlian untuk modal skill & lelang.`,
            coinsDelta: coinsGain,
            diamondsDelta: -diamondsToSpend,
          }),
        };
      });
      pushMarketNotification(
        `+${coinsGain} Koin Emas Masuk!`,
        `Ditukar menggunakan ${diamondsToSpend} Berlian.`,
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const handleHireLawyer = useCallback(
    (paymentType: 'cash' | 'diamonds') => {
      const s = stateRef.current;
      const cost = getLawyerHireCost(s.lawyersCount ?? 2);
      if (paymentType === 'cash' && s.cash < cost.cash) {
        pushMarketNotification(
          'Kas Tidak Cukup',
          `Butuh ${formatMoney(cost.cash)} untuk merekrut Pengacara baru.`,
          'alert'
        );
        return;
      }
      if (paymentType === 'diamonds' && s.diamonds < cost.diamonds) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${cost.diamonds} Berlian untuk merekrut Pengacara baru.`,
          'alert'
        );
        return;
      }
      tycoonSound.playLevelUp();
      setState((prev) => {
        const c = getLawyerHireCost(prev.lawyersCount ?? 2);
        if (paymentType === 'cash' && prev.cash < c.cash) return prev;
        if (paymentType === 'diamonds' && prev.diamonds < c.diamonds) return prev;
        const nextCount = (prev.lawyersCount ?? 2) + 1;
        return {
          ...prev,
          cash: paymentType === 'cash' ? prev.cash - c.cash : prev.cash,
          diamonds: paymentType === 'diamonds' ? prev.diamonds - c.diamonds : prev.diamonds,
          lawyersCount: nextCount,
          activities: appendActivity(prev.activities, {
            type: 'upgrade',
            title: `Biro Pengacara · ${nextCount} Pengacara Aktif`,
            detail: `Kapasitas proses berkas simultan kini ${nextCount} properti sekaligus.`,
            amountDelta: paymentType === 'cash' ? -c.cash : undefined,
            diamondsDelta: paymentType === 'diamonds' ? -c.diamonds : undefined,
          }),
        };
      });
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 200, '#F59E0B', 24);
      }
      pushMarketNotification(
        `Pengacara Baru Direkrut!`,
        `Kapasitas berkas aktif meningkat menjadi ${(s.lawyersCount ?? 2) + 1} simultan.`,
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const handleBuyVipPack = useCallback(
    (packId: string) => {
      const pack = VIP_PACKS.find((p) => p.id === packId);
      if (!pack) return;
      const s = stateRef.current;
      if (s.diamonds < pack.diamondCost) {
        pushMarketNotification(
          'Berlian Tidak Cukup',
          `Butuh ${pack.diamondCost} Berlian untuk mengaktifkan ${pack.label}.`,
          'alert'
        );
        return;
      }
      tycoonSound.playLevelUp();
      const durationMs = pack.days * 86_400_000;
      setState((prev) => {
        if (prev.diamonds < pack.diamondCost) return prev;
        const baseTime = Math.max(Date.now(), prev.vipExpiresAt ?? 0);
        return {
          ...prev,
          diamonds: prev.diamonds - pack.diamondCost,
          vipExpiresAt: baseTime + durationMs,
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Keanggotaan ${pack.label} Aktif!`,
            detail: '+25% Sewa Properti, -20% Waktu Berkas Pengacara, & Lencana VIP.',
            diamondsDelta: -pack.diamondCost,
          }),
        };
      });
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 180, '#FBBF24', 28);
      }
      pushMarketNotification(
        `${pack.label} Aktif!`,
        'Nikmati bonus +25% Sewa, berkas 20% lebih cepat, & Mahkota VIP.',
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const handleShareGame = useCallback(async () => {
    const s = stateRef.current;
    const fc = s.friendCode || deriveFriendCode(s.playerId);
    const result = await shareGameInvite(s.playerName, fc);
    if (result === 'shared') {
      pushMarketNotification(
        'Undangan Dibagikan!',
        'Link permainan Tuan Tanah Tycoon berhasil dibagikan ke temanmu.',
        'reward'
      );
    } else if (result === 'copied') {
      pushMarketNotification(
        'Link Game Disalin!',
        `Tautan undangan & Kode Teman (${fc}) disalin ke clipboard. Tempel ke WhatsApp/grup!`,
        'reward'
      );
    } else {
      pushMarketNotification(
        'Bagikan Link Game',
        `Ajak teman lewat Kode Teman: ${fc}`,
        'market'
      );
    }
  }, [pushMarketNotification]);

  const handleReactFeed = useCallback(
    (itemId: string, reaction: FeedReactionType) => {
      const s = stateRef.current;
      if (s.onlineMode && wsConnected) {
        sendWs('feed:react', { itemId, reaction, playerId: s.playerId });
        return;
      }
      setState((prev) => ({
        ...prev,
        localFeed: prev.localFeed.map((item) => {
          if (item.id !== itemId) return item;
          const curList = item.reactions[reaction] || [];
          const exists = curList.includes(prev.playerId);
          const nextList = exists
            ? curList.filter((x) => x !== prev.playerId)
            : [...curList, prev.playerId];
          return {
            ...item,
            reactions: { ...item.reactions, [reaction]: nextList },
          };
        }),
      }));
    },
    [wsConnected, sendWs]
  );

  const handleCommentFeed = useCallback(
    (itemId: string, text: string) => {
      const trimmed = text.trim().slice(0, 160);
      if (!trimmed) return;
      const s = stateRef.current;
      if (s.onlineMode && wsConnected) {
        sendWs('feed:comment', {
          itemId,
          authorId: s.playerId,
          authorName: s.playerName,
          avatarId: s.avatarId,
          frameId: s.frameId,
          text: trimmed,
        });
        return;
      }
      setState((prev) => ({
        ...prev,
        localFeed: prev.localFeed.map((item) => {
          if (item.id !== itemId) return item;
          const newComment: FeedComment = {
            id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authorId: prev.playerId,
            authorName: prev.playerName,
            avatarId: prev.avatarId,
            frameId: prev.frameId,
            text: trimmed,
            timestamp: Date.now(),
          };
          return {
            ...item,
            comments: [...item.comments, newComment].slice(-25),
          };
        }),
      }));
    },
    [wsConnected, sendWs]
  );

  const handleClaimGiftBoxes = useCallback(
    (rewards: GiftBoxReward[]) => {
      const totalCash = rewards.reduce((s, r) => s + r.cash, 0);
      const totalCoins = rewards.reduce((s, r) => s + r.coins, 0);
      const totalDiamonds = rewards.reduce((s, r) => s + r.diamonds, 0);
      const totalShareCards = rewards.reduce((s, r) => s + (r.shareCards ?? 0), 0);
      const totalXp = rewards.reduce((s, r) => s + r.agentXp, 0);

      tycoonSound.playGiftOpen();
      setGiftModalOpen(false);

      setState((prev) => {
        const xpRes = applyAgentXp(prev.agentLevel, prev.agentXp, prev.agentSkillPoints, totalXp);
        if (xpRes.leveledUp) tycoonSound.playLevelUp();

        return {
          ...prev,
          cash: prev.cash + totalCash,
          coins: prev.coins + totalCoins,
          diamonds: prev.diamonds + totalDiamonds,
          shareCards: (prev.shareCards ?? 0) + totalShareCards,
          agentLevel: xpRes.agentLevel,
          agentXp: xpRes.agentXp,
          agentSkillPoints: xpRes.agentSkillPoints,
          nextGiftBoxAt: Date.now() + GIFT_BOX_COOLDOWN_MS,
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: '3 Kotak Hadiah Agen Dibuka!',
            detail: `Ditemukan di ${arrivalLabel} (+${totalXp} XP Agen${
              totalShareCards > 0 ? `, +${totalShareCards} Kartu Saham` : ''
            }${xpRes.leveledUp ? ` · Naik ke Agen Lv.${xpRes.agentLevel}!` : ''}).`,
            amountDelta: totalCash,
            coinsDelta: totalCoins > 0 ? totalCoins : undefined,
            diamondsDelta: totalDiamonds > 0 ? totalDiamonds : undefined,
          }),
        };
      });

      pushMarketNotification(
        'Hadiah Kedatangan Agen!',
        `3 kotak hadiah: +${formatMoney(totalCash)}, +${totalCoins} Koin, +${totalDiamonds} Berlian${
          totalShareCards > 0 ? ` & +${totalShareCards} Kartu Saham` : ''
        }.`,
        'reward'
      );
    },
    [arrivalLabel, pushMarketNotification]
  );

  const handleToggleAutoInvest = useCallback(
    (rule: Omit<AutoInvestRule, 'enabled'>, enabled: boolean) => {
      setState((prev) => ({
        ...prev,
        autoInvestRules: {
          ...prev.autoInvestRules,
          [rule.placeId]: { ...rule, enabled },
        },
        activities: appendActivity(prev.activities, {
          type: 'autoinvest',
          title: enabled
            ? `Auto-Invest Aktif · ${rule.name}`
            : `Auto-Invest Dimatikan · ${rule.name}`,
          detail: enabled
            ? `Akan membeli ${rule.shareStepPercent}% otomatis saat Kas ≥ ${formatMoney(
                rule.cashThreshold
              )}.`
            : 'Pembelian otomatis dihentikan.',
        }),
      }));
    },
    []
  );

  const handleDisableAutoInvest = useCallback((placeId: string) => {
    setState((prev) => {
      const rule = prev.autoInvestRules[placeId];
      if (!rule) return prev;
      return {
        ...prev,
        autoInvestRules: {
          ...prev.autoInvestRules,
          [placeId]: { ...rule, enabled: false },
        },
      };
    });
  }, []);

  const handleBuyShares = useCallback(
    (venue: DiscoveredVenue, sharePercent: number, _isBuyout: boolean) => {
      const snap = stateRef.current;
      const snapExisting = snap.properties.find((p) => p.placeId === venue.placeId);
      if (venue.territoryTier === 'country') {
        const capCheck = isAgentInCountryCapital(snap.agentLat, snap.agentLng, venue);
        if (!capCheck.ok) {
          pushMarketNotification(
            'Wajib Berada di Ibu Kota Negara',
            `Kirim Agen ke ${capCheck.capitalName} (radius ≤ 45 km) untuk membeli saham ${venue.name}.`,
            'alert'
          );
          return;
        }
      }
      const snapBusyLawyers = snap.properties.filter((p) => p.paperworkRemainingSec > 0).length;
      if (!snapExisting && snapBusyLawyers >= (snap.lawyersCount ?? 2)) {
        pushMarketNotification(
          'Semua Pengacara Sedang Sibuk!',
          `Kapasitas berkas penuh (${snapBusyLawyers}/${snap.lawyersCount ?? 2}). Rekrut Pengacara baru di Toko atau tunggu selesai.`,
          'alert'
        );
        return;
      }

      let acquiredLegendaryName: string | null = null;
      let completedTimedEventTitle: string | null = null;

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        const existing = prev.properties.find((p) => p.placeId === venue.placeId);
        if (venue.territoryTier === 'country') {
          const capCheck = isAgentInCountryCapital(prev.agentLat, prev.agentLng, venue);
          if (!capCheck.ok) return prev;
        }
        const busyLawyers = prev.properties.filter((p) => p.paperworkRemainingSec > 0).length;
        if (!existing && busyLawyers >= (prev.lawyersCount ?? 2)) return prev;

        const myPct = existing ? existing.ownedPercent : 0;
        const onlineUsed = (propertyHolders[venue.placeId] || [])
          .filter((h) => h.ownerId !== prev.playerId)
          .reduce((s, h) => s + h.percent, 0);
        const availPct = Math.max(0, 100 - myPct - venue.rivalPercent - onlineUsed);
        // Tidak boleh beli paksa 50% jika saham sudah 100% dimiliki pemain lain
        if (availPct < 1) return prev;

        const pct = Math.max(1, Math.min(availPct, sharePercent));
        const discount = getAgentNegotiatorDiscount(prev.agentSkills);
        const cost = Math.round(((venue.valuation * pct) / 100) * (1 - discount));
        // Wilayah (Kota, Kabupaten, Negara) memakai Kas + Kartu Saham sesuai tier; Negara fokus Kas besar + sedikit Kartu
        const shareCardCost = venue.territoryTier
          ? getTerritoryShareCardCost(venue.territoryTier, pct)
          : 0;

        if (prev.cash < cost || (prev.shareCards ?? 0) < shareCardCost) return prev;
        if (!existing && prev.properties.length >= getMaxPropertySlots(prev.skills)) {
          return prev;
        }

        const totalCards =
          venue.totalCards ??
          getPropertyTotalCards(
            venue.valuation,
            Boolean(venue.isLegendary),
            Boolean(venue.isRare),
            venue.territoryTier
          );
        const pwSec = getPaperworkSeconds(
          prev.skills,
          venue.valuation,
          venue.territoryTier,
          isVipActive(prev)
        );
        const nextProperties = existing
          ? prev.properties.map((p) =>
              p.placeId === venue.placeId
                ? {
                    ...p,
                    ownedPercent: Math.round((p.ownedPercent + pct) * 10) / 10,
                    regionLabel: p.regionLabel ?? venue.regionLabel,
                    totalCards: p.totalCards ?? totalCards,
                    territoryTier: p.territoryTier ?? venue.territoryTier,
                    countryCode: p.countryCode ?? venue.countryCode,
                  }
                : p
            )
          : [
              ...prev.properties,
              {
                placeId: venue.placeId,
                name: venue.name,
                category: venue.category,
                lat: venue.lat,
                lng: venue.lng,
                googleMapsUri: venue.googleMapsUri,
                baseValuation: venue.valuation,
                ownedPercent: pct,
                paperworkRemainingSec: pwSec,
                paperworkTotalSec: pwSec,
                amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                totalRentEarned: 0,
                dailyCheckins: venue.dailyCheckins,
                rivalPercent: venue.rivalPercent,
                rivalOwnerName: venue.rivalOwnerName,
                rivalAvatarId: venue.rivalAvatarId,
                isRare: venue.isRare,
                isLegendary: venue.isLegendary,
                starRating: venue.starRating,
                diamondCostPer10Pct: venue.diamondCostPer10Pct,
                regionLabel: venue.regionLabel,
                totalCards,
                territoryTier: venue.territoryTier,
                countryCode: venue.countryCode,
              },
            ];

        const xpRes = applyAgentXp(prev.agentLevel, prev.agentXp, prev.agentSkillPoints, 18);
        tycoonSound.playPurchase();
        if (venue.isLegendary) {
          acquiredLegendaryName = venue.name;
        }

        const matchTimed = doesVenueMatchTimedEvent(venue.category, prev.timedRandomEvent);
        const nextTimedEvent =
          matchTimed && prev.timedRandomEvent
            ? { ...prev.timedRandomEvent, completed: true }
            : prev.timedRandomEvent;
        if (matchTimed && prev.timedRandomEvent) {
          completedTimedEventTitle = prev.timedRandomEvent.title;
        }

        if (prev.onlineMode) {
          sendWs('property:buy', {
            placeId: venue.placeId,
            ownerId: prev.playerId,
            ownerName: prev.playerName,
            avatarId: prev.avatarId,
            frameId: prev.frameId,
            percent: pct,
            venueName: venue.name,
            category: venue.category,
            amount: cost,
            isRare: Boolean(venue.isRare),
            isLegendary: Boolean(venue.isLegendary),
          });
        }

        const nextLocalFeed =
          cost >= 5000 || venue.isRare || venue.isLegendary
            ? appendFeedItem(prev.localFeed, {
                type: venue.isLegendary ? 'buyout' : 'sale',
                actorId: prev.playerId,
                actorName: prev.playerName,
                actorAvatarId: prev.avatarId,
                actorFrameId: prev.frameId,
                propertyName: venue.name,
                category: venue.category,
                amount: cost,
                sharePercent: pct,
                isRare: venue.isRare,
                isLegendary: venue.isLegendary,
                summary: `${prev.playerName} membeli ${pct.toFixed(1)}% saham ${venue.name}.`,
              })
            : prev.localFeed;

        return {
          ...prev,
          cash: prev.cash - cost,
          shareCards: Math.max(0, (prev.shareCards ?? 0) - shareCardCost),
          dailyPropertiesBoughtToday: (prev.dailyPropertiesBoughtToday ?? 0) + 1,
          dailySharesBoughtToday: (prev.dailySharesBoughtToday ?? 0) + pct,
          agentLevel: xpRes.agentLevel,
          agentXp: xpRes.agentXp,
          agentSkillPoints: xpRes.agentSkillPoints,
          properties: nextProperties,
          timedRandomEvent: nextTimedEvent,
          localFeed: nextLocalFeed,
          activities: appendActivity(prev.activities, {
            type: 'paperwork',
            title: `Beli ${pct}% · ${venue.name}${
              venue.territoryTier
                ? ` (${venue.category})`
                : venue.isLegendary
                  ? ' (5★ Ikon)'
                  : venue.isRare
                    ? ' (Langka)'
                    : ''
            }`,
            detail: `Berkas diproses (${pwSec}d). +18 XP Agen${
              shareCardCost > 0 ? ` · -${shareCardCost} Kartu Saham` : ''
            }.`,
            amountDelta: -cost,
          }),
        };
      });
      if (acquiredLegendaryName) {
        tycoonSound.playArcadeVoice('milestone', `Akuisisi Ikon Bintang 5: ${acquiredLegendaryName}!`);
      }
      if (completedTimedEventTitle) {
        tycoonSound.playArcadeVoice('target', `Misi Kilat Selesai: ${completedTimedEventTitle}!`);
        pushMarketNotification(
          `Misi Kilat Selesai: ${completedTimedEventTitle}`,
          'Buka Dasbor untuk mengklaim hadiah Kas, Koin, Berlian, & Kartu Saham!',
          'reward'
        );
      }
    },
    [propertyHolders, sendWs, pushMarketNotification]
  );

  const handleQuickBuyPercent = useCallback(
    (prop: OwnedProperty, sharePercent: number) => {
      const venue: DiscoveredVenue = {
        placeId: prop.placeId,
        name: prop.name,
        address: prop.regionLabel || 'Properti Portofolio',
        regionLabel: prop.regionLabel,
        category: prop.category,
        lat: prop.lat,
        lng: prop.lng,
        googleMapsUri: prop.googleMapsUri,
        valuation: prop.baseValuation,
        dailyCheckins: prop.dailyCheckins,
        rivalPercent: prop.rivalPercent ?? 0,
        rivalOwnerName: prop.rivalOwnerName ?? null,
        rivalAvatarId: prop.rivalAvatarId ?? null,
        isRare: prop.isRare,
        isLegendary: prop.isLegendary,
        starRating: prop.starRating,
        diamondCostPer10Pct: prop.diamondCostPer10Pct,
        totalCards: prop.totalCards,
        territoryTier: prop.territoryTier,
        countryCode: prop.countryCode,
      };
      handleBuyShares(venue, sharePercent, false);
    },
    [handleBuyShares]
  );

  const handlePrintShareCard = useCallback(
    (target: DiscoveredVenue | OwnedProperty) => {
      const snap = stateRef.current;
      const snapExisting = snap.properties.find((p) => p.placeId === target.placeId);
      const onlineUsed = (propertyHolders[target.placeId] || [])
        .filter((h) => h.ownerId !== snap.playerId)
        .reduce((s, h) => s + h.percent, 0);
      const otherOwnersPct = (target.rivalPercent ?? 0) + onlineUsed;
      if (otherOwnersPct > 0.05) {
        pushMarketNotification(
          'Kartu Saham Ditolak',
          'Properti dimiliki pemain lain. Gunakan fitur Tawar Saham untuk menegosiasikan harga!',
          'alert'
        );
        return;
      }
      const busyLawyersSnap = snap.properties.filter((p) => p.paperworkRemainingSec > 0).length;
      if (!snapExisting && busyLawyersSnap >= (snap.lawyersCount ?? 2)) {
        pushMarketNotification(
          'Semua Pengacara Sedang Sibuk!',
          `Kapasitas berkas penuh (${busyLawyersSnap}/${snap.lawyersCount ?? 2}). Rekrut Pengacara di Toko.`,
          'alert'
        );
        return;
      }

      let printedName: string | null = null;
      let completedEventName: string | null = null;

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        if ((prev.shareCards ?? 0) < 1) return prev;
        const onl = (propertyHolders[target.placeId] || [])
          .filter((h) => h.ownerId !== prev.playerId)
          .reduce((s, h) => s + h.percent, 0);
        if ((target.rivalPercent ?? 0) + onl > 0.05) return prev;

        const existing = prev.properties.find((p) => p.placeId === target.placeId);
        if (!existing && prev.properties.length >= getMaxPropertySlots(prev.skills)) {
          return prev;
        }
        const busyLawyers = prev.properties.filter((p) => p.paperworkRemainingSec > 0).length;
        if (!existing && busyLawyers >= (prev.lawyersCount ?? 2)) return prev;

        const baseValuation =
          'baseValuation' in target ? target.baseValuation : target.valuation;
        const nextBonusPct = (existing?.printedBonusPercent ?? 0) + 10;
        const newTotalCards = getPropertyTotalCards(
          baseValuation,
          Boolean(target.isLegendary),
          Boolean(target.isRare),
          target.territoryTier,
          nextBonusPct
        );
        const pwSec = getPaperworkSeconds(
          prev.skills,
          baseValuation,
          target.territoryTier,
          isVipActive(prev)
        );

        const nextProperties = existing
          ? prev.properties.map((p) =>
              p.placeId === target.placeId
                ? {
                    ...p,
                    ownedPercent: Math.round((p.ownedPercent + 10) * 10) / 10,
                    printedBonusPercent: nextBonusPct,
                    totalCards: newTotalCards,
                  }
                : p
            )
          : [
              ...prev.properties,
              {
                placeId: target.placeId,
                name: target.name,
                category: target.category,
                lat: target.lat,
                lng: target.lng,
                googleMapsUri: target.googleMapsUri,
                baseValuation,
                ownedPercent: 10,
                paperworkRemainingSec: pwSec,
                paperworkTotalSec: pwSec,
                amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                totalRentEarned: 0,
                dailyCheckins: target.dailyCheckins,
                rivalPercent: target.rivalPercent ?? 0,
                rivalOwnerName: target.rivalOwnerName ?? null,
                rivalAvatarId: target.rivalAvatarId ?? null,
                isRare: target.isRare,
                isLegendary: target.isLegendary,
                starRating: target.starRating,
                diamondCostPer10Pct: target.diamondCostPer10Pct,
                regionLabel: target.regionLabel,
                totalCards: newTotalCards,
                printedBonusPercent: 10,
                territoryTier: target.territoryTier,
                countryCode: target.countryCode,
              },
            ];

        const matchTimed = doesVenueMatchTimedEvent(target.category, prev.timedRandomEvent);
        if (matchTimed && prev.timedRandomEvent) {
          completedEventName = prev.timedRandomEvent.title;
        }
        printedName = target.name;

        return {
          ...prev,
          shareCards: Math.max(0, (prev.shareCards ?? 0) - 1),
          dailySharesBoughtToday: (prev.dailySharesBoughtToday ?? 0) + 10,
          properties: nextProperties,
          timedRandomEvent:
            matchTimed && prev.timedRandomEvent
              ? { ...prev.timedRandomEvent, completed: true }
              : prev.timedRandomEvent,
          localFeed: appendFeedItem(prev.localFeed, {
            type: 'sale',
            actorId: prev.playerId,
            actorName: prev.playerName,
            actorAvatarId: prev.avatarId,
            actorFrameId: prev.frameId,
            propertyName: target.name,
            category: target.category,
            amount: Math.round(baseValuation * 0.1),
            sharePercent: 10,
            isRare: target.isRare,
            isLegendary: target.isLegendary,
            summary: `${prev.playerName} mencetak +10% saham baru di ${target.name} memakai Kartu Saham.`,
          }),
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Cetak Kartu Saham (+10%) · ${target.name}`,
            detail: `Menggunakan 1 Kartu Saham untuk mencetak +10% saham ekstra.`,
          }),
        };
      });

      if (printedName) {
        tycoonSound.playPurchase();
        pushMarketNotification(
          `Kartu Saham Dicetak! (+10%)`,
          `Berhasil mencetak +10% saham tambahan di ${printedName}.`,
          'reward'
        );
        if (typeof window !== 'undefined') {
          triggerNeonBurst(window.innerWidth / 2, window.innerHeight / 2, '#34D399', 24);
        }
      }
      if (completedEventName) {
        tycoonSound.playArcadeVoice('target', `Misi Kilat Selesai: ${completedEventName}!`);
      }
    },
    [propertyHolders, pushMarketNotification]
  );

  const handleMakeShareOffer = useCallback(
    (
      target: DiscoveredVenue | OwnedProperty,
      targetOwnerId: string,
      targetOwnerName: string,
      isOnlinePlayer: boolean,
      sharePercent: number,
      offerAmount: number
    ): { ok: boolean; message: string } => {
      const s = stateRef.current;
      const existing = s.properties.find((p) => p.placeId === target.placeId);
      if (!existing && s.properties.length >= getMaxPropertySlots(s.skills)) {
        return { ok: false, message: 'Slot properti penuh! Tingkatkan keahlian Tuan Tanah.' };
      }
      const busyLawyers = s.properties.filter((p) => p.paperworkRemainingSec > 0).length;
      if (!existing && busyLawyers >= (s.lawyersCount ?? 2)) {
        return {
          ok: false,
          message: `Semua Pengacara sibuk (${busyLawyers}/${s.lawyersCount ?? 2}). Rekrut Pengacara di Toko atau tunggu selesai.`,
        };
      }
      if (offerAmount <= 0 || s.cash < offerAmount) {
        return {
          ok: false,
          message: `Kas tidak mencukupi (butuh ${formatMoney(offerAmount)}).`,
        };
      }

      const valuation = 'baseValuation' in target ? target.baseValuation : target.valuation;
      const rivalPercent = target.rivalPercent ?? 0;

      if (isOnlinePlayer && s.onlineMode && wsConnected) {
        const offer: PlayerShareOffer = {
          id: `so-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          placeId: target.placeId,
          propertyName: target.name,
          category: target.category,
          fromPlayerId: s.playerId,
          fromPlayerName: s.playerName,
          fromAvatarId: s.avatarId,
          toPlayerId: targetOwnerId,
          sharePercent,
          offerAmount,
          createdAt: Date.now(),
          expiresAt: Date.now() + 90_000,
        };
        sendWs('share:offer', { offer });
        tycoonSound.playBid();
        return {
          ok: true,
          message: `Penawaran ${formatMoney(offerAmount)} untuk ${sharePercent.toFixed(1)}% dikirim ke ${targetOwnerName}.`,
        };
      }

      const evalRes = evaluateAiShareOffer({
        rivalName: targetOwnerName,
        valuation,
        sharePercent,
        offerAmount,
        isRare: target.isRare,
        isLegendary: target.isLegendary,
        territoryTier: target.territoryTier,
        rivals: s.localRivals,
      });

      if (!evalRes.accepted) {
        tycoonSound.playBid();
        return { ok: false, message: evalRes.reason };
      }

      const pwSec = getPaperworkSeconds(
        s.skills,
        valuation,
        target.territoryTier,
        isVipActive(s)
      );
      const totalCards =
        target.totalCards ??
        getPropertyTotalCards(
          valuation,
          Boolean(target.isLegendary),
          Boolean(target.isRare),
          target.territoryTier
        );

      setDiscoveredVenues((prevVenues) =>
        prevVenues.map((v) =>
          v.placeId === target.placeId
            ? {
                ...v,
                rivalPercent: Math.max(0, Math.round((v.rivalPercent - sharePercent) * 10) / 10),
              }
            : v
        )
      );

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        if (prev.cash < offerAmount) return prev;
        const ex = prev.properties.find((p) => p.placeId === target.placeId);
        const matchTimed = doesVenueMatchTimedEvent(target.category, prev.timedRandomEvent);
        const nextProps = ex
          ? prev.properties.map((p) =>
              p.placeId === target.placeId
                ? {
                    ...p,
                    ownedPercent: Math.round((p.ownedPercent + sharePercent) * 10) / 10,
                    rivalPercent: Math.max(
                      0,
                      Math.round(((p.rivalPercent ?? rivalPercent) - sharePercent) * 10) / 10
                    ),
                  }
                : p
            )
          : [
              ...prev.properties,
              {
                placeId: target.placeId,
                name: target.name,
                category: target.category,
                lat: target.lat,
                lng: target.lng,
                googleMapsUri: target.googleMapsUri,
                baseValuation: valuation,
                ownedPercent: sharePercent,
                paperworkRemainingSec: pwSec,
                paperworkTotalSec: pwSec,
                amenities: { wifi: 0, vip: 0, security: 0, signage: 0, renovation: 0 },
                totalRentEarned: 0,
                dailyCheckins: target.dailyCheckins,
                rivalPercent: Math.max(0, Math.round((rivalPercent - sharePercent) * 10) / 10),
                rivalOwnerName: target.rivalOwnerName ?? null,
                rivalAvatarId: target.rivalAvatarId ?? null,
                isRare: target.isRare,
                isLegendary: target.isLegendary,
                starRating: target.starRating,
                diamondCostPer10Pct: target.diamondCostPer10Pct,
                regionLabel: target.regionLabel,
                totalCards,
                territoryTier: target.territoryTier,
                countryCode: target.countryCode,
              },
            ];

        return {
          ...prev,
          cash: prev.cash - offerAmount,
          dailyPropertiesBoughtToday: (prev.dailyPropertiesBoughtToday ?? 0) + 1,
          dailySharesBoughtToday: (prev.dailySharesBoughtToday ?? 0) + sharePercent,
          properties: nextProps,
          timedRandomEvent:
            matchTimed && prev.timedRandomEvent
              ? { ...prev.timedRandomEvent, completed: true }
              : prev.timedRandomEvent,
          localFeed: appendFeedItem(prev.localFeed, {
            type: 'buyout',
            actorId: prev.playerId,
            actorName: prev.playerName,
            actorAvatarId: prev.avatarId,
            actorFrameId: prev.frameId,
            propertyName: target.name,
            category: target.category,
            amount: offerAmount,
            sharePercent,
            isRare: target.isRare,
            isLegendary: target.isLegendary,
            summary: `${prev.playerName} bernegosiasi & membeli ${sharePercent.toFixed(1)}% saham ${target.name} dari ${targetOwnerName}.`,
          }),
          activities: appendActivity(prev.activities, {
            type: 'buyout',
            title: `Negosiasi Sukses · ${target.name}`,
            detail: `${targetOwnerName} menerima ${formatMoney(offerAmount)} untuk ${sharePercent.toFixed(1)}%.`,
            amountDelta: -offerAmount,
          }),
        };
      });

      tycoonSound.playPurchase();
      return { ok: true, message: evalRes.reason };
    },
    [wsConnected, sendWs]
  );

  const handleRespondPlayerShareOffer = useCallback(
    (offerId: string, accept: boolean) => {
      const s = stateRef.current;
      const offer = (s.incomingShareOffers ?? []).find((o) => o.id === offerId);
      if (!offer) return;
      const prop = s.properties.find((p) => p.placeId === offer.placeId);

      setState((prev) => {
        const remainingOffers = (prev.incomingShareOffers ?? []).filter((o) => o.id !== offerId);
        if (!accept || !prop || prop.ownedPercent < offer.sharePercent) {
          return { ...prev, incomingShareOffers: remainingOffers };
        }
        const remPct = Math.round((prop.ownedPercent - offer.sharePercent) * 10) / 10;
        const nextProps =
          remPct <= 0.05
            ? prev.properties.filter((p) => p.placeId !== offer.placeId)
            : prev.properties.map((p) =>
                p.placeId === offer.placeId ? { ...p, ownedPercent: remPct } : p
              );
        return {
          ...prev,
          cash: prev.cash + offer.offerAmount,
          properties: nextProps,
          incomingShareOffers: remainingOffers,
          activities: appendActivity(prev.activities, {
            type: 'buyout',
            title: `Saham Dijual ke ${offer.fromPlayerName}`,
            detail: `Melepas ${offer.sharePercent.toFixed(1)}% ${offer.propertyName}.`,
            amountDelta: offer.offerAmount,
          }),
        };
      });

      if (accept) {
        tycoonSound.playCashIn();
      }
      if (s.onlineMode && wsConnected) {
        sendWs('share:offer_respond', {
          offer,
          accepted: accept && Boolean(prop && prop.ownedPercent >= offer.sharePercent),
          sellerName: s.playerName,
          valuation: prop?.baseValuation,
          lat: prop?.lat,
          lng: prop?.lng,
          isRare: prop?.isRare,
          isLegendary: prop?.isLegendary,
          starRating: prop?.starRating,
          regionLabel: prop?.regionLabel,
          totalCards: prop?.totalCards,
        });
      }
    },
    [wsConnected, sendWs]
  );

  const handleClaimTimedEvent = useCallback(() => {
    const ev = stateRef.current.timedRandomEvent;
    if (!ev || !ev.completed || ev.claimed) return;
    setState((prev) => {
      const curEv = prev.timedRandomEvent;
      if (!curEv || !curEv.completed || curEv.claimed) return prev;
      return {
        ...prev,
        cash: prev.cash + curEv.rewardCash,
        coins: prev.coins + curEv.rewardCoins,
        diamonds: prev.diamonds + curEv.rewardDiamonds,
        shareCards: (prev.shareCards ?? 0) + curEv.rewardShareCards,
        timedRandomEvent: { ...curEv, claimed: true },
        activities: appendActivity(prev.activities, {
          type: 'reward',
          title: `Hadiah Misi Kilat · ${curEv.title}`,
          detail: `Meraih +${curEv.rewardShareCards} Kartu Saham & bonus berwaktu!`,
          amountDelta: curEv.rewardCash,
          coinsDelta: curEv.rewardCoins,
          diamondsDelta: curEv.rewardDiamonds,
        }),
      };
    });
    tycoonSound.playLevelUp();
    pushMarketNotification(
      `Hadiah Misi Kilat Diklaim!`,
      `+${formatMoney(ev.rewardCash)} · +${ev.rewardCoins} Koin · +${ev.rewardDiamonds} 💎 · +${ev.rewardShareCards} Kartu Saham`,
      'reward'
    );
    if (typeof window !== 'undefined') {
      triggerNeonBurst(window.innerWidth / 2, 160, '#34D399', 26);
    }
  }, [pushMarketNotification]);

  const handleRefreshTimedEvent = useCallback(() => {
    setState((prev) => ({
      ...prev,
      timedRandomEvent: generateTimedRandomEvent(),
    }));
  }, []);

  const handleQuickSellPercent = useCallback(
    (placeId: string, sharePercent: number) => {
      setState((prev) => {
        const prop = prev.properties.find((p) => p.placeId === placeId);
        if (!prop || prop.ownedPercent <= 0) return prev;

        const sellPct = Math.min(sharePercent, prop.ownedPercent);
        const taxRate = getBankSellTaxRate(prev.skills);
        const effectiveVal = getPropertyEffectiveValuation(prop);
        const payout = Math.round(((effectiveVal * sellPct) / 100) * (1 - taxRate));
        const remaining = Math.round((prop.ownedPercent - sellPct) * 10) / 10;

        tycoonSound.playCashIn();

        if (prev.onlineMode) {
          sendWs('property:sell', {
            placeId,
            ownerId: prev.playerId,
            percent: sellPct,
          });
        }

        const nextProperties =
          remaining <= 0.05
            ? prev.properties.filter((p) => p.placeId !== placeId)
            : prev.properties.map((p) =>
                p.placeId === placeId ? { ...p, ownedPercent: remaining } : p
              );

        return {
          ...prev,
          cash: prev.cash + payout,
          properties: nextProperties,
          activities: appendActivity(prev.activities, {
            type: 'buyout',
            title: `Jual ${sellPct.toFixed(1)}% · ${prop.name}`,
            detail: `Dijual cepat ke Bank (-${Math.round(taxRate * 100)}% pajak).`,
            amountDelta: payout,
          }),
        };
      });
    },
    [sendWs]
  );

  const handleSpeedUpPaperwork = useCallback((placeId: string) => {
    setState((prev) => {
      const prop = prev.properties.find((p) => p.placeId === placeId);
      if (!prop || prop.paperworkRemainingSec <= 0) return prev;
      const coinCost = Math.max(1, Math.ceil(prop.paperworkRemainingSec / 12));
      if (prev.coins < coinCost) return prev;

      tycoonSound.playCashIn();
      return {
        ...prev,
        coins: prev.coins - coinCost,
        properties: prev.properties.map((p) =>
          p.placeId === placeId ? { ...p, paperworkRemainingSec: 0 } : p
        ),
        activities: appendActivity(prev.activities, {
          type: 'paperwork',
          title: `Percepat Berkas · ${prop.name}`,
          detail: 'Izin legal langsung selesai.',
          coinsDelta: -coinCost,
        }),
      };
    });
  }, []);

  const handleUpgradeAmenity = useCallback(
    (placeId: string, amenityId: AmenityId, origin?: { x: number; y: number }) => {
      const snap = stateRef.current;
      const snapProp = snap.properties.find((p) => p.placeId === placeId);
      const snapDef = AMENITIES_CATALOG.find((a) => a.id === amenityId);
      const willUpgrade =
        snapProp &&
        snapDef &&
        (snapProp.amenities[amenityId] ?? 0) < snapDef.maxLevel &&
        snap.cash >= getAmenityUpgradeCost(snapProp, amenityId);

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        const prop = prev.properties.find((p) => p.placeId === placeId);
        const def = AMENITIES_CATALOG.find((a) => a.id === amenityId);
        if (!prop || !def) return prev;
        const curLvl = prop.amenities[amenityId] ?? 0;
        if (curLvl >= def.maxLevel) return prev;
        const cost = getAmenityUpgradeCost(prop, amenityId);
        if (prev.cash < cost) return prev;

        const now = Date.now();
        tycoonSound.playLevelUp();
        return {
          ...prev,
          cash: prev.cash - cost,
          dailyAuctionsUpgradesToday: (prev.dailyAuctionsUpgradesToday ?? 0) + 1,
          recentUpgrades: { ...prev.recentUpgrades, [placeId]: now },
          properties: prev.properties.map((p) =>
            p.placeId === placeId
              ? {
                  ...p,
                  lastUpgradedAt: now,
                  amenities: { ...p.amenities, [amenityId]: curLvl + 1 },
                }
              : p
          ),
          activities: appendActivity(prev.activities, {
            type: 'upgrade',
            title: `Upgrade ${prop.name}`,
            detail: `Memasang ${def.name} Lv.${curLvl + 1}.`,
            amountDelta: -cost,
          }),
        };
      });

      if (willUpgrade && typeof window !== 'undefined') {
        const cx = origin?.x ?? window.innerWidth / 2;
        const cy = origin?.y ?? window.innerHeight / 2;
        triggerNeonBurst(cx, cy, '#22D3EE', 24);
        setTimeout(() => triggerNeonBurst(cx, cy - 12, '#FBBF24', 20), 90);
        setTimeout(() => triggerNeonBurst(cx, cy + 8, '#E879F9', 18), 180);
      }
    },
    []
  );

  const handleSellToBank = useCallback(
    (placeId: string) => {
      setState((prev) => {
        const prop = prev.properties.find((p) => p.placeId === placeId);
        if (!prop) return prev;
        const taxRate = getBankSellTaxRate(prev.skills);
        const payout = Math.round(getPropertyStakeValue(prop) * (1 - taxRate));

        tycoonSound.playCashIn();
        if (prev.onlineMode) {
          sendWs('property:sell', {
            placeId,
            ownerId: prev.playerId,
            percent: prop.ownedPercent,
          });
        }

        return {
          ...prev,
          cash: prev.cash + payout,
          properties: prev.properties.filter((p) => p.placeId !== placeId),
          buyoutOffers: prev.buyoutOffers.filter((o) => o.placeId !== placeId),
          activities: appendActivity(prev.activities, {
            type: 'buyout',
            title: `Jual Semua ke Bank · ${prop.name}`,
            detail: `Mencairkan ${prop.ownedPercent.toFixed(1)}% setelah pajak ${Math.round(taxRate * 100)}%.`,
            amountDelta: payout,
          }),
        };
      });
    },
    [sendWs]
  );

  const handleListOnMarketplace = useCallback(
    (placeId: string) => {
      setState((prev) => {
        const prop = prev.properties.find((p) => p.placeId === placeId);
        if (!prop || prev.coins < 5) return prev;
        if (prev.auctions.some((a) => a.placeId === placeId && a.isPlayerListing)) {
          return prev;
        }

        const stakeVal = getPropertyStakeValue(prop);
        const startBid = Math.round(stakeVal * 0.95);
        const minInc = Math.max(500, Math.round(stakeVal * 0.08));

        const listing: AuctionListing = {
          id: `auc-player-${Date.now()}`,
          placeId: prop.placeId,
          name: prop.name,
          category: prop.category,
          valuation: prop.baseValuation,
          sharePercent: prop.ownedPercent,
          currentBid: startBid,
          minIncrement: minInc,
          highestBidder: 'Harga Dasar',
          secondsRemaining: 45,
          bidCount: 0,
          isPlayerListing: true,
          lat: prop.lat,
          lng: prop.lng,
          googleMapsUri: prop.googleMapsUri,
          isRare: prop.isRare,
          isLegendary: prop.isLegendary,
          starRating: prop.starRating,
          regionLabel: prop.regionLabel,
          totalCards:
            prop.totalCards ??
            getPropertyTotalCards(
              prop.baseValuation,
              Boolean(prop.isLegendary),
              Boolean(prop.isRare),
              prop.territoryTier
            ),
          bidHistory: [],
          savedPropertySnapshot: prop,
        };

        tycoonSound.playBid();
        if (prev.onlineMode) {
          sendWs('auction:list', {
            lot: listing,
            sellerId: prev.playerId,
            sellerName: prev.playerName,
            sellerAvatarId: prev.avatarId,
            sellerFrameId: prev.frameId,
          });
        }

        return {
          ...prev,
          coins: prev.coins - 5,
          properties: prev.properties.filter((p) => p.placeId !== placeId),
          auctions: [listing, ...prev.auctions],
          localFeed: appendFeedItem(prev.localFeed, {
            type: 'auction_list',
            actorId: prev.playerId,
            actorName: prev.playerName,
            actorAvatarId: prev.avatarId,
            actorFrameId: prev.frameId,
            propertyName: prop.name,
            category: prop.category,
            amount: startBid,
            sharePercent: prop.ownedPercent,
            isRare: prop.isRare,
            isLegendary: prop.isLegendary,
            summary: `${prev.playerName} melelang ${prop.ownedPercent.toFixed(1)}% saham ${prop.name}.`,
          }),
          activities: appendActivity(prev.activities, {
            type: 'auction',
            title: `Lelang di Pasar · ${prop.name}`,
            detail: `Harga buka ${formatMoney(startBid)} untuk ${prop.ownedPercent.toFixed(1)}%.`,
            coinsDelta: -5,
          }),
        };
      });
    },
    [sendWs]
  );

  const handleSeedAuctions = useCallback((venues: DiscoveredVenue[]) => {
    setState((prev) => {
      const existingIds = new Set(prev.auctions.map((a) => a.placeId));
      const newLots: AuctionListing[] = venues
        .filter((v) => !existingIds.has(v.placeId))
        .slice(0, 6)
        .map((v, idx) => {
          const sharePct = [10, 20, 25, 15, 30, 50][idx % 6];
          const stakeVal = Math.round((v.valuation * sharePct) / 100);
          const starter = RIVAL_PROFILES[(idx + 2) % RIVAL_PROFILES.length];
          const startBid = Math.round(stakeVal * 0.82);
          return {
            id: `auc-${v.placeId}-${Date.now()}-${idx}`,
            placeId: v.placeId,
            name: v.name,
            category: v.category,
            valuation: v.valuation,
            sharePercent: sharePct,
            currentBid: startBid,
            minIncrement: Math.max(500, Math.round(stakeVal * 0.08)),
            highestBidder: starter.name,
            highestBidderId: starter.id,
            secondsRemaining: 35 + idx * 14,
            bidCount: 1,
            isPlayerListing: false,
            lat: v.lat,
            lng: v.lng,
            googleMapsUri: v.googleMapsUri,
            isRare: v.isRare,
            isLegendary: v.isLegendary,
            starRating: v.starRating,
            regionLabel: v.regionLabel,
            totalCards:
              v.totalCards ??
              getPropertyTotalCards(
                v.valuation,
                Boolean(v.isLegendary),
                Boolean(v.isRare),
                v.territoryTier
              ),
            bidHistory: [
              {
                bidderId: starter.id,
                bidderName: starter.name,
                avatarId: starter.avatarId,
                amount: startBid,
                timestamp: Date.now(),
              },
            ],
          };
        });

      if (newLots.length === 0) return prev;
      return {
        ...prev,
        auctions: [...prev.auctions, ...newLots],
      };
    });
  }, []);

  const handlePlaceBid = useCallback(
    (auctionId: string, bidAmount: number) => {
      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        const lot = prev.auctions.find((a) => a.id === auctionId);
        if (!lot || lot.isPlayerListing || lot.highestBidder === prev.playerName) {
          return prev;
        }

        const minAllowed = lot.currentBid + lot.minIncrement;
        const nextBid = Math.max(minAllowed, Math.round(bidAmount));
        const feeRate = getMarketplaceFeeRate(prev.skills);
        const totalWithFee = Math.round(nextBid * (1 + feeRate));
        if (prev.cash < totalWithFee) return prev;

        tycoonSound.playBid();
        if (prev.onlineMode) {
          sendWs('auction:bid', {
            auctionId,
            bidderId: prev.playerId,
            bidderName: prev.playerName,
            avatarId: prev.avatarId,
            bidAmount: nextBid,
          });
        }

        return {
          ...prev,
          cash: prev.cash - totalWithFee,
          bidsPlacedCount: (prev.bidsPlacedCount ?? 0) + 1,
          dailyAuctionsUpgradesToday: (prev.dailyAuctionsUpgradesToday ?? 0) + 1,
          auctions: prev.auctions.map((a) =>
            a.id === auctionId
              ? {
                  ...a,
                  currentBid: nextBid,
                  highestBidder: prev.playerName,
                  highestBidderId: prev.playerId,
                  bidCount: a.bidCount + 1,
                  secondsRemaining: Math.max(a.secondsRemaining, 20),
                  bidHistory: [
                    ...(a.bidHistory || []),
                    {
                      bidderId: prev.playerId,
                      bidderName: prev.playerName,
                      avatarId: prev.avatarId,
                      amount: nextBid,
                      timestamp: Date.now(),
                    },
                  ].slice(-12),
                }
              : a
          ),
          activities: appendActivity(prev.activities, {
            type: 'auction',
            title: `Tawar Lelang · ${lot.name}`,
            detail: `Memimpin di ${formatMoney(nextBid)}.`,
            amountDelta: -totalWithFee,
          }),
        };
      });
    },
    [sendWs]
  );

  const handleUpgradeSkill = useCallback((skillId: SkillId) => {
    setState((prev) => {
      const def = SKILLS_CATALOG.find((s) => s.id === skillId);
      if (!def) return prev;
      const curLvl = prev.skills[skillId] ?? 0;
      if (curLvl >= def.maxLevel) return prev;
      const cost = def.coinCostBase * (curLvl + 1);
      if (prev.coins < cost) return prev;

      tycoonSound.playLevelUp();
      return {
        ...prev,
        coins: prev.coins - cost,
        skills: { ...prev.skills, [skillId]: curLvl + 1 },
        activities: appendActivity(prev.activities, {
          type: 'upgrade',
          title: `Skill Tycoon · ${def.name}`,
          detail: `Mencapai Level ${curLvl + 1}.`,
          coinsDelta: -cost,
        }),
      };
    });
  }, []);

  const handleUpgradeAgentSkill = useCallback((skillId: AgentSkillId) => {
    setState((prev) => {
      const def = AGENT_SKILLS_CATALOG.find((s) => s.id === skillId);
      if (!def || prev.agentSkillPoints < 1) return prev;
      const curLvl = prev.agentSkills[skillId] ?? 0;
      if (curLvl >= def.maxLevel) return prev;

      tycoonSound.playLevelUp();
      return {
        ...prev,
        agentSkillPoints: prev.agentSkillPoints - 1,
        agentSkills: { ...prev.agentSkills, [skillId]: curLvl + 1 },
        activities: appendActivity(prev.activities, {
          type: 'agent',
          title: `Upgrade Skill Agen · ${def.name}`,
          detail: `Naik ke Level ${curLvl + 1} (${def.effectPerLevel}).`,
        }),
      };
    });
  }, []);

  const handleClaimDailyBonus = useCallback(() => {
    const todayStr = getDateOffsetStr(0);
    const yesterdayStr = getDateOffsetStr(1);

    setState((prev) => {
      if (prev.lastDailyBonusDate === todayStr) return prev;
      const nextStreak =
        prev.lastDailyBonusDate === yesterdayStr
          ? Math.min(7, prev.dailyStreak + 1)
          : 1;
      const reward = getStreakRewardForDay(nextStreak);

      tycoonSound.playCashIn();
      return {
        ...prev,
        cash: prev.cash + reward.cash,
        coins: prev.coins + reward.coins,
        diamonds: prev.diamonds + reward.diamonds,
        dailyStreak: nextStreak,
        lastDailyBonusDate: todayStr,
        activities: appendActivity(prev.activities, {
          type: 'reward',
          title: `Login Streak Hari ke-${nextStreak} Diklaim!`,
          detail: 'Menerima bonus harian beruntun ke saldo empire.',
          amountDelta: reward.cash,
          coinsDelta: reward.coins,
          diamondsDelta: reward.diamonds,
        }),
      };
    });
  }, []);

  const handleClaimDailyTarget = useCallback(
    (targetId: string) => {
      const def = DAILY_TARGETS_CATALOG.find((t) => t.id === targetId);
      if (!def) return;
      const curSynced = syncDailyTargetsDate(stateRef.current);
      if ((curSynced.claimedDailyTargetIds ?? []).includes(targetId)) return;
      const curCheck = def.check(curSynced);
      if (curCheck.current < curCheck.target) return;

      setState((prevRaw) => {
        const prev = syncDailyTargetsDate(prevRaw);
        if ((prev.claimedDailyTargetIds ?? []).includes(targetId)) return prev;
        const { current, target } = def.check(prev);
        if (current < target) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds + def.rewardDiamonds,
          cash: prev.cash + def.rewardCash,
          coins: prev.coins + def.rewardCoins,
          claimedDailyTargetIds: [...(prev.claimedDailyTargetIds ?? []), targetId],
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Target Harian Selesai · ${def.title}`,
            detail: 'Bonus Berlian Target Harian langsung masuk!',
            diamondsDelta: def.rewardDiamonds,
            amountDelta: def.rewardCash > 0 ? def.rewardCash : undefined,
            coinsDelta: def.rewardCoins > 0 ? def.rewardCoins : undefined,
          }),
        };
      });
      tycoonSound.playArcadeVoice('target', `Target Harian Selesai! Bonus ${def.rewardDiamonds} Berlian!`);
      pushMarketNotification(
        `Target Harian: ${def.title}`,
        `+${def.rewardDiamonds} Berlian${def.rewardCash > 0 ? ` · +${formatMoney(def.rewardCash)}` : ''}${
          def.rewardCoins > 0 ? ` · +${def.rewardCoins} Koin` : ''
        }`,
        'reward'
      );
      if (typeof window !== 'undefined') {
        triggerNeonBurst(window.innerWidth / 2, 160, '#E879F9', 24);
      }
    },
    [pushMarketNotification]
  );

  const handleClaimTask = useCallback((taskId: string) => {
    const task = TYCOON_TASKS.find((t) => t.id === taskId);
    if (!task) return;
    setState((prev) => {
      if (prev.claimedTaskIds.includes(taskId)) return prev;
      const { current, target } = task.check(prev);
      if (current < target) return prev;

      tycoonSound.playLevelUp();
      return {
        ...prev,
        cash: prev.cash + task.rewardCash,
        coins: prev.coins + task.rewardCoins,
        claimedTaskIds: [...prev.claimedTaskIds, taskId],
        activities: appendActivity(prev.activities, {
          type: 'reward',
          title: `Misi Selesai · ${task.title}`,
          detail: 'Hadiah masuk ke saldo empire.',
          amountDelta: task.rewardCash,
          coinsDelta: task.rewardCoins,
        }),
      };
    });
  }, []);

  const handleRespondBuyout = useCallback((offerId: string, accept: boolean) => {
    setState((prev) => {
      const offer = prev.buyoutOffers.find((o) => o.id === offerId);
      if (!offer) return prev;

      if (!accept) {
        return {
          ...prev,
          buyoutOffers: prev.buyoutOffers.filter((o) => o.id !== offerId),
        };
      }

      tycoonSound.playCashIn();
      return {
        ...prev,
        cash: prev.cash + offer.offerAmount,
        properties: prev.properties.filter((p) => p.placeId !== offer.placeId),
        buyoutOffers: prev.buyoutOffers.filter((o) => o.id !== offerId),
        localFeed: appendFeedItem(prev.localFeed, {
          type: 'buyout',
          actorId: prev.playerId,
          actorName: prev.playerName,
          actorAvatarId: prev.avatarId,
          propertyName: offer.propertyName,
          category: 'Ambil Alih Saham',
          amount: offer.offerAmount,
          sharePercent: offer.sharePercent,
          summary: `${prev.playerName} melepas ${offer.sharePercent.toFixed(1)}% ${offer.propertyName} kepada ${offer.buyerName}.`,
        }),
        activities: appendActivity(prev.activities, {
          type: 'buyout',
          title: `Ambil Alih Diterima · ${offer.propertyName}`,
          detail: `Menjual ${offer.sharePercent.toFixed(1)}% saham ke ${offer.buyerName}.`,
          amountDelta: offer.offerAmount,
        }),
      };
    });
  }, []);

  const handleClaimEvent = useCallback(
    (eventId: string) => {
      const ev = EVENTS_CATALOG.find((e) => e.id === eventId);
      if (!ev) return;
      setState((prev) => {
        if ((prev.claimedEventIds ?? []).includes(eventId)) return prev;
        const { current, target } = ev.check(prev);
        if (current < target) return prev;

        const nextUnlockedAvatars = Array.from(
          new Set([...(prev.unlockedAvatarIds ?? []), ...ev.unlockAvatars])
        );
        const nextUnlockedFrames = ev.unlockFrame
          ? Array.from(new Set([...(prev.unlockedFrameIds ?? []), ev.unlockFrame]))
          : prev.unlockedFrameIds ?? [];

        tycoonSound.playLevelUp();
        return {
          ...prev,
          cash: prev.cash + ev.rewardCash,
          coins: prev.coins + ev.rewardCoins,
          diamonds: prev.diamonds + ev.rewardDiamonds,
          unlockedAvatarIds: nextUnlockedAvatars,
          unlockedFrameIds: nextUnlockedFrames,
          claimedEventIds: [...(prev.claimedEventIds ?? []), eventId],
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Event Selesai · ${ev.title}`,
            detail: `Membuka ${ev.unlockLabel}!`,
            amountDelta: ev.rewardCash,
            coinsDelta: ev.rewardCoins,
            diamondsDelta: ev.rewardDiamonds,
          }),
        };
      });
      pushMarketNotification(
        `Event Selesai: ${ev.title}`,
        `Hadiah & ${ev.unlockLabel} berhasil dibuka!`,
        'reward'
      );
    },
    [pushMarketNotification]
  );

  const mergedOnlinePlayers = useMemo(() => {
    const byKey = new Map<string, OnlinePlayerInfo>();
    for (const fp of firestorePlayers) {
      const key = fp.firebaseUid || fp.id;
      byKey.set(key, fp);
    }
    for (const op of onlinePlayers) {
      const key = op.firebaseUid || op.id;
      const existing = byKey.get(key);
      if (existing) {
        byKey.set(key, {
          ...existing,
          ...op,
          friendCode: op.friendCode || existing.friendCode,
          firebaseUid: op.firebaseUid || existing.firebaseUid,
          netWorth: Math.max(op.netWorth, existing.netWorth),
          propertyWealth: Math.max(op.propertyWealth ?? 0, existing.propertyWealth ?? 0),
          isDeveloper: Boolean(op.isDeveloper || existing.isDeveloper),
        });
      } else {
        byKey.set(key, op);
      }
    }
    return Array.from(byKey.values());
  }, [onlinePlayers, firestorePlayers]);

  const handleSignInGoogle = useCallback(async () => {
    const user = await signInWithGoogle();
    if (user) {
      tycoonSound.playLevelUp();
      pushMarketNotification(
        'Akun Google Terhubung!',
        `Selamat datang ${user.displayName || user.email || 'Tuan Tanah'}. Akun & Kode Teman Anda kini tersinkron lintas perangkat!`,
        'reward'
      );
    }
  }, [pushMarketNotification]);

  const handleSignUpEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      const user = await signUpWithEmail(email, password, displayName);
      if (displayName.trim()) {
        setState((prev) => ({
          ...prev,
          playerName: displayName.trim().slice(0, 24),
        }));
      }
      if (user) {
        tycoonSound.playLevelUp();
        pushMarketNotification(
          'Pendaftaran Email Berhasil!',
          `Cek inbox ${user.email} untuk klik link verifikasi agar akunmu muncul di pencarian teman.`,
          'reward'
        );
      }
    },
    [pushMarketNotification]
  );

  const handleSignInEmail = useCallback(
    async (email: string, password: string) => {
      const user = await signInWithEmail(email, password);
      if (user) {
        tycoonSound.playLevelUp();
        pushMarketNotification(
          'Berhasil Masuk Email!',
          `Selamat datang kembali ${user.email || 'Tuan Tanah'}.`,
          'reward'
        );
      }
    },
    [pushMarketNotification]
  );

  const handleResendVerification = useCallback(async () => {
    await resendVerificationEmail();
  }, []);

  const handleRefreshAuthUser = useCallback(async () => {
    const u = await reloadCurrentUser();
    setFirebaseUser(u ? ({ ...u } as User) : null);
    if (u?.emailVerified) {
      tycoonSound.playLevelUp();
      const cur = stateRef.current;
      const fc = cur.friendCode || deriveFriendCode(u.uid);
      const nw = computeNetWorth(cur);
      const pw = computePropertyWealth(cur);
      await syncPlayerDirectoryToFirestore({
        uid: u.uid,
        playerId: cur.playerId,
        friendCode: fc,
        email: u.email,
        name: cur.playerName,
        avatarId: cur.avatarId,
        frameId: cur.frameId,
        netWorth: nw,
        propertyWealth: pw,
        isDeveloper: isDeveloperEmail(u.email),
        level: computeLevelProgress(nw).level,
        agentLevel: cur.agentLevel,
        lat: cur.agentLat,
        lng: cur.agentLng,
        propertiesCount: cur.properties.length,
        totalRentCollected: cur.totalRentCollected,
        isOnline: cur.onlineMode,
      });
      await syncPrivateSaveToFirestore(u.uid, cur, fc);
      pushMarketNotification(
        'Email Terverifikasi!',
        'Akun Anda kini aktif sepenuhnya di Global Chat & Pencarian Teman.',
        'reward'
      );
    }
  }, [pushMarketNotification]);

  const handleSendGlobalChat = useCallback(
    async (text: string): Promise<{ ok: boolean; error?: string }> => {
      const s = stateRef.current;
      return sendGlobalChatMessage({
        senderId: s.playerId,
        senderName: s.playerName,
        senderAvatarId: s.avatarId,
        senderFrameId: s.frameId,
        isVip: isVipActive(s),
        text,
      });
    },
    []
  );

  const handleDeleteGlobalChat = useCallback((msgId: string) => {
    void deleteGlobalChatMessage(msgId);
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    try {
      await signOutFirebase();
      pushMarketNotification(
        'Keluar dari Akun Cloud',
        'Progres permainan lokal tetap aman tersimpan di perangkat ini.',
        'market'
      );
    } catch {
      // ignore
    }
  }, [pushMarketNotification]);

  const handleSearchGlobalPlayers = useCallback(
    async (qText: string): Promise<OnlinePlayerInfo[]> => {
      const needle = qText.trim().toLowerCase();
      if (!needle) return [];
      const [fsMatches, apiMatches] = await Promise.all([
        searchPlayersInFirestore(needle).catch(() => [] as OnlinePlayerInfo[]),
        fetch(`/api/players/search?q=${encodeURIComponent(needle)}`)
          .then((r) =>
            r.ok ? (r.json() as Promise<{ players?: OnlinePlayerInfo[] }>) : { players: [] }
          )
          .then((d) => d.players || [])
          .catch(() => [] as OnlinePlayerInfo[]),
      ]);
      const localMatches = mergedOnlinePlayers.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          (p.friendCode && p.friendCode.toLowerCase().includes(needle)) ||
          p.id.toLowerCase().includes(needle)
      );
      const combined = [...fsMatches, ...apiMatches, ...localMatches];
      const dedup = new Map<string, OnlinePlayerInfo>();
      for (const p of combined) {
        const k = p.firebaseUid || p.id;
        if (!dedup.has(k)) {
          dedup.set(k, p);
        }
      }
      return Array.from(dedup.values()).sort(
        (a, b) => getLeaderboardWealth(b) - getLeaderboardWealth(a)
      );
    },
    [mergedOnlinePlayers]
  );

  const computePlayerRank = useCallback(
    (s: TycoonState): number => {
      const myPropWealth = computePropertyWealth(s);
      if (s.onlineMode && mergedOnlinePlayers.length > 0) {
        const others = mergedOnlinePlayers.filter((p) => p.id !== s.playerId);
        const merged = [
          ...others.map((p) => ({ id: p.id, wealth: getLeaderboardWealth(p) })),
          { id: s.playerId, wealth: myPropWealth },
        ].sort((a, b) => b.wealth - a.wealth);
        const idx = merged.findIndex((p) => p.id === s.playerId);
        return idx >= 0 ? idx + 1 : 100;
      }
      const merged = [
        ...s.localRivals.map((r) => ({ id: r.id, wealth: getLeaderboardWealth(r) })),
        { id: s.playerId, wealth: myPropWealth },
      ].sort((a, b) => b.wealth - a.wealth);
      const idx = merged.findIndex((p) => p.id === s.playerId);
      return idx >= 0 ? idx + 1 : 100;
    },
    [mergedOnlinePlayers]
  );

  const handleOpenSelfProfile = useCallback(() => {
    const s = stateRef.current;
    const netWorth = computeNetWorth(s);
    const propertyWealth = computePropertyWealth(s);
    const { level } = computeLevelProgress(netWorth);
    const rank = computePlayerRank(s);
    const propValues = s.properties
      .map((p) => ({ name: p.name, value: getPropertyStakeValue(p), dailyCheckins: p.dailyCheckins }))
      .sort((a, b) => b.value - a.value);
    const highest = propValues[0];
    const avgCheckinPerDay =
      s.properties.length > 0
        ? Math.round(s.properties.reduce((sum, p) => sum + p.dailyCheckins, 0) / s.properties.length)
        : 0;
    const avgCheckinIntervalMin =
      avgCheckinPerDay > 0 ? Math.max(1, Math.round((24 * 60) / avgCheckinPerDay)) : 0;

    setInspectedProfile({
      id: s.playerId,
      friendCode: s.friendCode || deriveFriendCode(s.playerId),
      name: s.playerName,
      avatarId: s.avatarId,
      frameId: s.frameId,
      rank,
      isSelf: true,
      isOnline: s.onlineMode,
      isDeveloper: isDeveloperEmail(firebaseUser?.email),
      level,
      agentLevel: s.agentLevel,
      netWorth,
      propertyWealth,
      cash: s.cash,
      coins: s.coins,
      diamonds: s.diamonds,
      propertiesCount: s.properties.length,
      totalRentCollected: s.totalRentCollected,
      totalCheckinsCollected: s.totalCheckinsCollected,
      totalAuctionsWon: s.totalAuctionsWon,
      dailyStreak: s.dailyStreak,
      highestPropertyName: highest?.name,
      highestPropertyValue: highest?.value ?? 0,
      avgCheckinPerDay,
      avgCheckinIntervalMin,
      propertiesSummary: s.properties.map((p) => ({
        placeId: p.placeId,
        name: p.name,
        category: p.category,
        percent: p.ownedPercent,
        valuation: p.baseValuation,
        value: getPropertyStakeValue(p),
        isRare: p.isRare,
        isLegendary: p.isLegendary,
        dailyCheckins: p.dailyCheckins,
      })),
      skills: s.skills,
      agentSkills: s.agentSkills,
    });
  }, [computePlayerRank, firebaseUser?.email]);

  const handleInspectOnlinePlayer = useCallback(
    (p: OnlinePlayerInfo) => {
      if (p.id === stateRef.current.playerId) {
        handleOpenSelfProfile();
        return;
      }
      const sorted = [...mergedOnlinePlayers].sort(
        (a, b) => getLeaderboardWealth(b) - getLeaderboardWealth(a)
      );
      const rankIdx = sorted.findIndex((x) => x.id === p.id);
      const summarySorted = [...(p.propertiesSummary ?? [])].sort((a, b) => b.value - a.value);
      const highest = summarySorted[0];
      const estAvgCheckin = Math.max(28, Math.round(35 + p.level * 14));
      setInspectedProfile({
        id: p.id,
        friendCode: p.friendCode || (!p.isBot ? deriveFriendCode(p.id) : undefined),
        name: p.name,
        avatarId: p.avatarId,
        frameId: p.frameId,
        rank: rankIdx >= 0 ? rankIdx + 1 : undefined,
        isSelf: false,
        isOnline: true,
        isBot: p.isBot,
        isDeveloper: p.isDeveloper,
        level: p.level,
        agentLevel: p.agentLevel,
        netWorth: p.netWorth,
        propertyWealth: getLeaderboardWealth(p),
        propertiesCount: p.propertiesCount ?? p.propertiesSummary?.length ?? 0,
        totalRentCollected: p.totalRentCollected ?? Math.round(p.netWorth * 0.08),
        highestPropertyName: highest?.name,
        highestPropertyValue: highest?.value ?? 0,
        avgCheckinPerDay: estAvgCheckin,
        avgCheckinIntervalMin: Math.max(1, Math.round((24 * 60) / estAvgCheckin)),
        propertiesSummary: p.propertiesSummary ?? [],
      });
    },
    [handleOpenSelfProfile, mergedOnlinePlayers]
  );

  const handleInspectBidderName = useCallback(
    (bidderName: string, bidderId?: string) => {
      const s = stateRef.current;
      if (bidderId === s.playerId || bidderName === s.playerName) {
        handleOpenSelfProfile();
        return;
      }

      const onlineMatch = mergedOnlinePlayers.find(
        (p) => (bidderId && p.id === bidderId) || p.name === bidderName
      );
      if (onlineMatch) {
        handleInspectOnlinePlayer(onlineMatch);
        return;
      }

      const localMatch = s.localRivals.find(
        (r) => (bidderId && r.id === bidderId) || r.name === bidderName
      );
      if (localMatch) {
        const sortedLocal = [...s.localRivals].sort(
          (a, b) => getLeaderboardWealth(b) - getLeaderboardWealth(a)
        );
        const rIdx = sortedLocal.findIndex((r) => r.id === localMatch.id);
        const summarySorted = [...(localMatch.propertiesSummary ?? [])].sort(
          (a, b) => b.value - a.value
        );
        const highest = summarySorted[0];
        const estAvgCheckin = Math.max(30, Math.round(38 + localMatch.level * 15));
        setInspectedProfile({
          id: localMatch.id,
          name: localMatch.name,
          avatarId: localMatch.avatarId,
          frameId: localMatch.frameId,
          rank: rIdx >= 0 ? rIdx + 1 : undefined,
          isSelf: false,
          isOnline: false,
          isBot: true,
          level: localMatch.level,
          agentLevel: localMatch.agentLevel ?? 1,
          netWorth: localMatch.netWorth,
          propertyWealth: getLeaderboardWealth(localMatch),
          propertiesCount: localMatch.propertiesCount ?? localMatch.propertiesSummary?.length ?? 1,
          totalRentCollected: localMatch.totalRentCollected ?? 0,
          highestPropertyName: highest?.name,
          highestPropertyValue: highest?.value ?? 0,
          avgCheckinPerDay: estAvgCheckin,
          avgCheckinIntervalMin: Math.max(1, Math.round((24 * 60) / estAvgCheckin)),
          propertiesSummary: localMatch.propertiesSummary ?? [],
        });
        return;
      }

      const profileSeed = RIVAL_PROFILES.find((r) => r.name === bidderName) ?? RIVAL_PROFILES[0];
      setInspectedProfile({
        id: bidderId || profileSeed.id,
        name: bidderName,
        avatarId: profileSeed.avatarId,
        frameId: 'gold',
        isSelf: false,
        isOnline: s.onlineMode,
        isBot: true,
        level: 2,
        agentLevel: 2,
        netWorth: STARTING_CASH + 24000,
        propertiesCount: 1,
        totalRentCollected: 4200,
        highestPropertyName: 'Metro Landmark',
        highestPropertyValue: 18500,
        avgCheckinPerDay: 64,
        avgCheckinIntervalMin: 22,
        propertiesSummary: [
          {
            name: 'Metro Landmark',
            category: 'Commercial Venue',
            percent: 20,
            value: 18500,
          },
        ],
      });
    },
    [mergedOnlinePlayers, handleInspectOnlinePlayer, handleOpenSelfProfile]
  );

  // Developer Mode handlers (code: 2710)
  const handleUnlockDevMode = useCallback(() => {
    tycoonSound.playLevelUp();
    setState((prev) => ({
      ...prev,
      devModeUnlocked: true,
      activities: appendActivity(prev.activities, {
        type: 'dev',
        title: 'Mode Pengembangan Diaktifkan',
        detail: 'Akses kontrol Dev Mode berhasil dibuka dengan kode 2710.',
      }),
    }));
  }, []);

  const handleLockDevMode = useCallback(() => {
    setState((prev) => ({ ...prev, devModeUnlocked: false }));
  }, []);

  const handleDevAction = useCallback(
    (
      action:
        | { type: 'add_cash'; amount: number }
        | { type: 'add_coins'; amount: number }
        | { type: 'add_diamonds'; amount: number }
        | { type: 'boost_agent' }
        | { type: 'reset_gifts' }
        | { type: 'finish_travel' }
        | { type: 'set_weather'; weather: WeatherCondition | null }
        | { type: 'force_season_reset' }
        | { type: 'trigger_fever' }
        | { type: 'gift_player'; targetId: string; targetName: string; cash: number; coins: number }
    ) => {
      if (action.type === 'force_season_reset' && stateRef.current.onlineMode && wsConnected) {
        sendWs('season:force_reset', {});
        pushMarketNotification(
          'Dev: Reset Musim Online',
          'Memicu reset musim 15 menit & pembagian hadiah.',
          'season'
        );
        return;
      }

      if (action.type === 'trigger_fever') {
        setState((prev) => ({
          ...prev,
          propertyFeverEndsAt: Date.now() + PROPERTY_FEVER_DURATION_MS,
          activities: appendActivity(prev.activities, {
            type: 'dev',
            title: 'Pengembang: Property Fever Aktif!',
            detail: 'Sewa Check-in 2x selama 60 detik.',
          }),
        }));
        return;
      }

      if (action.type === 'gift_player') {
        const isOnline = stateRef.current.onlineMode && wsConnected;
        if (isOnline) {
          sendWs('dev:gift_player', {
            targetId: action.targetId,
            targetName: action.targetName,
            cash: action.cash,
            coins: action.coins,
            senderName: stateRef.current.playerName,
          });
        }

        tycoonSound.playCashIn();
        setState((prev) => {
          const isSelf =
            action.targetId === prev.playerId ||
            action.targetName.toLowerCase() === prev.playerName.toLowerCase();
          const worthGain = action.cash + action.coins * 500;
          const updatedRivals = prev.localRivals.map((r) => {
            if (
              r.id === action.targetId ||
              r.name.toLowerCase() === action.targetName.toLowerCase()
            ) {
              const nextWorth = r.netWorth + worthGain;
              return {
                ...r,
                netWorth: nextWorth,
                level: computeLevelProgress(nextWorth).level,
              };
            }
            return r;
          });

          return {
            ...prev,
            cash: isSelf ? prev.cash + action.cash : prev.cash,
            coins: isSelf ? prev.coins + action.coins : prev.coins,
            localRivals: updatedRivals,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: `Kirim ke ${action.targetName} (${isOnline ? 'Online' : 'Offline'})`,
              detail: `Mengirim ${formatMoney(action.cash)} Kas & ${action.coins} Koin.`,
              amountDelta: isSelf && action.cash > 0 ? action.cash : undefined,
              coinsDelta: isSelf && action.coins > 0 ? action.coins : undefined,
            }),
          };
        });
        pushMarketNotification(
          `Kiriman Terkirim ke ${action.targetName}`,
          `+${formatMoney(action.cash)} Kas & +${action.coins} Koin (${
            stateRef.current.onlineMode && wsConnected ? 'Online' : 'Offline'
          }).`,
          'reward'
        );
        return;
      }

      tycoonSound.playCashIn();
      setState((prev) => {
        if (action.type === 'add_cash') {
          return {
            ...prev,
            cash: prev.cash + action.amount,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Tambah Kas',
              detail: `Injeksi saldo tunai pengembang.`,
              amountDelta: action.amount,
            }),
          };
        }
        if (action.type === 'add_coins') {
          return {
            ...prev,
            coins: prev.coins + action.amount,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Tambah Koin',
              detail: `Injeksi Koin pengembang.`,
              coinsDelta: action.amount,
            }),
          };
        }
        if (action.type === 'add_diamonds') {
          return {
            ...prev,
            diamonds: prev.diamonds + action.amount,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Tambah Berlian',
              detail: `Injeksi Berlian pengembang.`,
              diamondsDelta: action.amount,
            }),
          };
        }
        if (action.type === 'boost_agent') {
          return {
            ...prev,
            agentLevel: prev.agentLevel + 1,
            agentSkillPoints: prev.agentSkillPoints + 1,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Naik Level Agen',
              detail: `Agen langsung naik ke Lv.${prev.agentLevel + 1} (+1 Poin Skill).`,
            }),
          };
        }
        if (action.type === 'reset_gifts') {
          return {
            ...prev,
            nextGiftBoxAt: 0,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Reset Jeda Kotak Hadiah',
              detail: '3 Kotak Hadiah siap dibuka pada kedatangan Agen.',
            }),
          };
        }
        if (action.type === 'finish_travel') {
          if (!prev.agentTravel) return prev;
          return {
            ...prev,
            agentLat: prev.agentTravel.targetLat,
            agentLng: prev.agentTravel.targetLng,
            agentTravel: null,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: 'Pengembang: Agen Tiba Instan',
              detail: `Agen dipindahkan ke ${prev.agentTravel.targetLabel}.`,
            }),
          };
        }
        if (action.type === 'set_weather') {
          return {
            ...prev,
            weatherOverride: action.weather,
            activities: appendActivity(prev.activities, {
              type: 'dev',
              title: action.weather ? `Pengembang: Cuaca → ${action.weather}` : 'Pengembang: Cuaca GPS Otomatis',
              detail: action.weather
                ? 'Pengaturan cuaca aktif secara manual.'
                : 'Kembali mengikuti cuaca lokasi real-time.',
            }),
          };
        }
        if (action.type === 'force_season_reset') {
          return {
            ...prev,
            localSeasonEndsAt: Date.now() - 1000,
          };
        }
        return prev;
      });
    },
    [wsConnected, sendWs, pushMarketNotification]
  );

  const handleConfirmReset = () => {
    const fresh = resetTycoonState();
    setState(fresh);
    setDiscoveredVenues([]);
    setResetConfirmOpen(false);
    setActiveTab('buy');
  };

  const activeSeasonNumber = state.onlineMode ? onlineSeasonNumber : state.localSeasonNumber;
  const activeSeasonEndsAt = state.onlineMode ? onlineSeasonEndsAt : state.localSeasonEndsAt;
  const activeFeedItems =
    state.onlineMode && onlineFeed.length > 0 ? onlineFeed : state.localFeed;
  const currentRank = computePlayerRank(state);

  const handleSelectOrBuyFrame = useCallback(
    (frameId: FrameId) => {
      const frame = FRAME_CATALOG.find((f) => f.id === frameId);
      if (!frame) return;
      const s = stateRef.current;
      const lvl = computeLevelProgress(computeNetWorth(s)).level;
      if (isFrameUnlocked(frame, s, lvl, currentRank)) {
        handleSelectFrame(frameId);
        tycoonSound.playBid();
        pushMarketNotification('Bingkai Dipasang', `${frame.name} kini aktif di profilmu.`, 'market');
        return;
      }
      const price = frame.diamondPrice ?? 0;
      if (price <= 0 || s.diamonds < price) {
        pushMarketNotification(
          'Bingkai Terkunci',
          price > 0
            ? `Butuh ${price} Berlian untuk membuka ${frame.name}.`
            : `Syarat buka: ${frame.unlockLabel}`,
          'alert'
        );
        return;
      }
      tycoonSound.playLevelUp();
      setState((prev) => {
        if (prev.diamonds < price) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds - price,
          frameId,
          unlockedFrameIds: Array.from(new Set([...(prev.unlockedFrameIds ?? []), frameId])),
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Toko · Buka ${frame.name}`,
            detail: `Membuka & memasang bingkai dengan efek ${frame.effectLabel}.`,
            diamondsDelta: -price,
          }),
        };
      });
      pushMarketNotification('Bingkai Baru Dibuka!', `${frame.name} telah dibuka dan dipasang.`, 'reward');
    },
    [currentRank, handleSelectFrame, pushMarketNotification]
  );

  const handleSelectOrBuyAvatar = useCallback(
    (avatarId: string) => {
      const av = AVATAR_CATALOG.find((a) => a.id === avatarId);
      if (!av) return;
      const s = stateRef.current;
      if (isAvatarUnlocked(av, s, currentRank)) {
        setState((prev) => ({ ...prev, avatarId }));
        tycoonSound.playBid();
        pushMarketNotification('Wajah 3D Dipasang', `Karakter ${av.label} kini aktif.`, 'market');
        return;
      }
      const price = av.diamondPrice ?? 0;
      if (price <= 0 || s.diamonds < price) {
        pushMarketNotification(
          'Wajah 3D Terkunci',
          price > 0 ? `Butuh ${price} Berlian untuk membuka ${av.label}.` : av.unlockLabel,
          'alert'
        );
        return;
      }
      tycoonSound.playLevelUp();
      setState((prev) => {
        if (prev.diamonds < price) return prev;
        return {
          ...prev,
          diamonds: prev.diamonds - price,
          avatarId,
          unlockedAvatarIds: Array.from(new Set([...(prev.unlockedAvatarIds ?? []), avatarId])),
          activities: appendActivity(prev.activities, {
            type: 'reward',
            title: `Toko · Buka Wajah 3D ${av.label}`,
            detail: 'Karakter 3D baru langsung terpasang di profilmu.',
            diamondsDelta: -price,
          }),
        };
      });
      pushMarketNotification('Wajah 3D Dibuka!', `${av.label} berhasil dibuka dan dipasang.`, 'reward');
    },
    [currentRank, pushMarketNotification]
  );

  const useGoogleMapsProvider = Boolean(MAPS_API_KEY) && !quotaExceeded;
  const effectiveTotalOnlineCount = Math.max(totalOnlinePlayersCount, mergedOnlinePlayers.length);

  const appShell = (
    <>
      <NeonParticleLayer
        touchEffectsEnabled={state.touchEffectsEnabled}
        disabled={state.batterySaverEnabled}
      />
      {showLoadingScreen && <GameLoadingScreen onComplete={handleLoadingComplete} />}
      {!showLoadingScreen && authModalOpen && (
        <AuthOnboardingModal
          firebaseUser={firebaseUser}
          defaultDisplayName={state.playerName}
          onSignUpEmail={handleSignUpEmail}
          onSignInEmail={handleSignInEmail}
          onSignInGoogle={handleSignInGoogle}
          onResendVerification={handleResendVerification}
          onRefreshAuthUser={handleRefreshAuthUser}
          onDismiss={handleDismissAuthModal}
        />
      )}
      {!showLoadingScreen && !authModalOpen && tutorialOpen && (
        <TutorialModal onClose={handleCompleteTutorial} />
      )}
      <div
        className={`min-h-screen bg-[#07143A] text-slate-50 flex flex-col ${
          state.batterySaverEnabled ? 'battery-saver' : ''
        }`}
      >
        <TycoonHeader
          state={state}
          wsConnected={wsConnected}
          isDeveloper={isDeveloperEmail(firebaseUser?.email)}
          onToggleMusic={handleToggleMusic}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSelfProfile={handleOpenSelfProfile}
          onQuickBuyJump={() => setActiveTab('buy')}
          onQuickShopJump={() => setActiveTab('shop')}
          onQuickSkillsJump={() => setActiveTab('skills')}
        />

        <RentComboBar
          drops={state.pendingRentDrops ?? []}
          comboCount={state.rentComboCount ?? 0}
          comboExpiresAt={state.rentComboExpiresAt ?? 0}
          bestCombo={state.bestRentCombo ?? 0}
          onCollectDrop={handleCollectRentDrop}
        />

        {/* Pengumuman Suara & Teks Arcade */}
        {arcadeAnnouncement && (
          <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-[65] w-[92%] max-w-md px-2">
            <div
              key={arcadeAnnouncement.id}
              className="rounded-xl bg-gradient-to-r from-indigo-950/95 via-[#0F2364]/95 to-fuchsia-950/95 border border-cyan-400/70 shadow-[0_8px_28px_rgba(34,211,238,0.45)] px-3.5 py-2 flex items-center justify-center gap-2 text-center animate-arcade-slide-in"
            >
              <Volume2 className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
              <span className="font-display text-xs font-extrabold text-white tracking-wide">
                {arcadeAnnouncement.text}
              </span>
            </div>
          </div>
        )}

        {/* Banner Permintaan Izin GPS Otomatis */}
        {!showLoadingScreen &&
          !tutorialOpen &&
          state.playerLat === null &&
          !gpsPromptDismissed && (
            <div className="bg-gradient-to-r from-cyan-950/95 to-indigo-950/95 border-b border-cyan-400/35 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-cyan-400/20 border border-cyan-400/45 flex items-center justify-center shrink-0">
                  <Navigation className="w-3.5 h-3.5 text-cyan-300" />
                </span>
                <div className="text-[11px] text-cyan-100 leading-snug">
                  <strong className="text-white">Nyalakan GPS Anda:</strong> Game ini melacak posisi nyata Anda di peta dunia.
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={requestRealTimeGps}
                  className="btn-3d px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:bg-emerald-300 cursor-pointer"
                >
                  Izinkan GPS
                </button>
                <button
                  type="button"
                  onClick={() => setGpsPromptDismissed(true)}
                  aria-label="Tutup banner GPS"
                  className="p-1 text-blue-200 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

        {/* Notifikasi Pasar Melayang (Slide-in Arcade Futuristik) */}
        {state.marketNotificationsEnabled && marketNotifications.length > 0 && (
          <div className="fixed top-14 right-3 z-40 max-w-xs w-full pointer-events-auto">
            <div
              key={marketNotifications[0].id}
              className="market-notif-neon relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0B1E5C]/98 via-[#0F276E]/98 to-[#132E7C]/98 backdrop-blur-md text-white p-2.5 border border-cyan-300/75 border-l-4 border-l-emerald-400 flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-emerald-400/20 border border-emerald-400/45 flex items-center justify-center shrink-0 mt-0.5 shadow-[0_0_10px_rgba(52,211,153,0.45)]">
                  <Bell className="w-3.5 h-3.5 text-emerald-400" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate text-cyan-100">
                    {marketNotifications[0].title}
                  </div>
                  <div className="text-[10px] text-blue-200 mt-0.5 leading-snug">
                    {marketNotifications[0].detail}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMarketNotifications((prev) =>
                    prev.filter((n) => n.id !== marketNotifications[0].id)
                  )
                }
                aria-label="Tutup notifikasi"
                className="text-blue-300 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-950/60">
                <div className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-fuchsia-400 animate-arcade-timer" />
              </div>
            </div>
          </div>
        )}

        <main className="flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              discoveredVenues={discoveredVenues}
              weatherInfo={weatherInfo}
              marketNotifications={marketNotifications}
              onDismissNotification={(id) =>
                setMarketNotifications((prev) => prev.filter((n) => n.id !== id))
              }
              onNavigate={setActiveTab}
              onClaimDailyBonus={handleClaimDailyBonus}
              onClaimDailyTarget={handleClaimDailyTarget}
              onClaimTask={handleClaimTask}
              onClaimEvent={handleClaimEvent}
              onClaimTimedEvent={handleClaimTimedEvent}
              onRefreshTimedEvent={handleRefreshTimedEvent}
              onRespondBuyout={handleRespondBuyout}
              onRespondPlayerShareOffer={handleRespondPlayerShareOffer}
              onDisableAutoInvest={handleDisableAutoInvest}
              onExchangeDiamonds={handleExchangeDiamonds}
            />
          )}

          {activeTab === 'buy' && (
            <BuyPropertiesMap
              state={state}
              venues={discoveredVenues}
              onlinePlayers={mergedOnlinePlayers}
              propertyHolders={propertyHolders}
              weatherInfo={weatherInfo}
              useFallbackMap={!useGoogleMapsProvider}
              onVenuesDiscovered={setDiscoveredVenues}
              onPlayerLocationUpdate={handlePlayerLocationUpdate}
              onDispatchAgent={handleDispatchAgent}
              onSkipAgentTravel={handleSkipAgentTravel}
              onSkipAgentCooldown={handleSkipAgentCooldown}
              onOpenGiftBoxes={() => setGiftModalOpen(true)}
              onBuyShares={handleBuyShares}
              onPrintShareCard={handlePrintShareCard}
              onMakeShareOffer={handleMakeShareOffer}
              onQuickSellShares={(placeId, pct) => handleQuickSellPercent(placeId, pct)}
              onToggleAutoInvest={handleToggleAutoInvest}
              onInspectOnlinePlayer={handleInspectOnlinePlayer}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioView
              state={state}
              propertyHolders={propertyHolders}
              weatherRentMultiplier={weatherInfo.rentMultiplier}
              onNavigate={setActiveTab}
              onSpeedUpPaperwork={handleSpeedUpPaperwork}
              onUpgradeAmenity={handleUpgradeAmenity}
              onQuickBuyPercent={handleQuickBuyPercent}
              onQuickSellPercent={handleQuickSellPercent}
              onPrintShareCard={handlePrintShareCard}
              onMakeShareOffer={handleMakeShareOffer}
              onToggleAutoInvest={handleToggleAutoInvest}
              onSellToBank={handleSellToBank}
              onListOnMarketplace={handleListOnMarketplace}
              onCollectRentDrop={handleCollectRentDrop}
            />
          )}

          {activeTab === 'feed' && (
            <GlobalFeedView
              state={state}
              feedItems={activeFeedItems}
              chatMessages={globalChatMessages}
              firebaseUser={firebaseUser}
              onSendChatMessage={handleSendGlobalChat}
              onDeleteChatMessage={handleDeleteGlobalChat}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onReact={handleReactFeed}
              onComment={handleCommentFeed}
              onInspectActor={handleInspectBidderName}
            />
          )}

          {activeTab === 'marketplace' && (
            <MarketplaceView
              state={state}
              discoveredVenues={discoveredVenues}
              onSeedAuctions={handleSeedAuctions}
              onPlaceBid={handlePlaceBid}
              onInspectBidderName={handleInspectBidderName}
            />
          )}

          {activeTab === 'shop' && (
            <ShopView
              state={state}
              currentRank={currentRank}
              onBuyShareCardPack={handleBuyShareCardPack}
              onExchangeDiamondDynamic={handleExchangeDiamondDynamic}
              onExchangeDiamondsForCoins={handleExchangeDiamondsForCoins}
              onHireLawyer={handleHireLawyer}
              onBuyVipPack={handleBuyVipPack}
              onSelectOrBuyFrame={handleSelectOrBuyFrame}
              onSelectOrBuyAvatar={handleSelectOrBuyAvatar}
            />
          )}

          {activeTab === 'skills' && (
            <SkillsUpgradeView
              state={state}
              onUpgradeSkill={handleUpgradeSkill}
              onUpgradeAgentSkill={handleUpgradeAgentSkill}
            />
          )}

          {activeTab === 'rank' && (
            <RankLeaderboardView
              state={state}
              onlinePlayers={mergedOnlinePlayers}
              totalPlayersCount={effectiveTotalOnlineCount}
              seasonNumber={activeSeasonNumber}
              seasonEndsAt={activeSeasonEndsAt}
              firebaseUser={firebaseUser}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onSearchGlobalPlayers={handleSearchGlobalPlayers}
              onInspectPlayer={setInspectedProfile}
            />
          )}
        </main>

        <TycoonNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          portfolioCount={state.properties.length}
          offersCount={state.buyoutOffers.length + (state.incomingShareOffers ?? []).length}
          auctionsCount={state.auctions.length}
          feedCount={activeFeedItems.length}
        />

        {giftModalOpen && (
          <AgentGiftBoxesModal
            agentLevel={state.agentLevel}
            treasureHunterLevel={state.agentSkills.treasure_hunter ?? 0}
            locationLabel={arrivalLabel}
            onClose={() => setGiftModalOpen(false)}
            onClaimAll={handleClaimGiftBoxes}
          />
        )}

        {inspectedProfile && (
          <PlayerProfileModal
            profile={inspectedProfile}
            onGoToPortfolio={() => setActiveTab('portfolio')}
            onClose={() => setInspectedProfile(null)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            state={state}
            wsConnected={wsConnected}
            onlinePlayers={mergedOnlinePlayers}
            firebaseUser={firebaseUser}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onSignOutGoogle={() => void handleSignOutGoogle()}
            onClose={() => setSettingsOpen(false)}
            onUpdateProfile={handleUpdateProfile}
            onOpenShop={() => setActiveTab('shop')}
            onShareGame={() => void handleShareGame()}
            onOpenTutorial={() => {
              setSettingsOpen(false);
              setTutorialOpen(true);
            }}
            onToggleOnlineMode={handleToggleOnlineMode}
            onToggleMarketNotifications={handleToggleMarketNotifications}
            onToggleTouchEffects={handleToggleTouchEffects}
            onToggleBatterySaver={handleToggleBatterySaver}
            onToggleMusic={handleToggleMusic}
            onToggleMute={handleToggleMute}
            onOpenResetConfirm={() => setResetConfirmOpen(true)}
            onUnlockDevMode={handleUnlockDevMode}
            onLockDevMode={handleLockDevMode}
            onDevAction={handleDevAction}
          />
        )}

        <OfflineIndicator />

        {resetConfirmOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-[#0D1E54] text-white rounded-2xl border border-cyan-400/35 p-5 animate-sheet-up shadow-2xl">
              <h3 className="font-display text-base font-bold text-white">
                Ulang Kerajaan Bisnis ke Level 1?
              </h3>
              <p className="text-xs text-blue-200 mt-1.5 mb-4">
                Kas kembali ke $50,000, Koin ke 50, Berlian ke 25, serta seluruh properti, Agen, dan keahlian diulang dari Level 1.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="flex-1 min-h-[38px] rounded-xl border border-blue-400/30 text-blue-200 text-xs font-semibold hover:bg-white/5 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="flex-1 min-h-[38px] rounded-xl bg-rose-500 text-white text-xs font-bold hover:bg-rose-400 cursor-pointer"
                >
                  Ulang Sekarang
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return useGoogleMapsProvider ? (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'marker']}>
      {appShell}
    </APIProvider>
  ) : (
    appShell
  );
}
