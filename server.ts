import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SEASON_DURATION_MS = 15 * 60 * 1000; // 15 menit

interface PropertySummary {
  name: string;
  category: string;
  percent: number;
  value: number;
  isRare?: boolean;
  isLegendary?: boolean;
}

interface OnlinePlayer {
  id: string;
  friendCode?: string;
  name: string;
  avatarId: string;
  frameId?: string;
  archetype?: 'agresif' | 'kolektor' | 'spekulan' | 'sultan';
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
  propertiesSummary?: PropertySummary[];
  isBot?: boolean;
}

function getPlayerPropertyWealth(p: Pick<OnlinePlayer, 'propertyWealth' | 'netWorth'>): number {
  if (typeof p.propertyWealth === 'number' && Number.isFinite(p.propertyWealth)) {
    return Math.max(0, p.propertyWealth);
  }
  return Math.max(0, p.netWorth - 50000);
}

interface SharedShareholder {
  ownerId: string;
  ownerName: string;
  avatarId: string;
  frameId?: string;
  percent: number;
}

interface AuctionBidEntry {
  bidderId: string;
  bidderName: string;
  avatarId?: string;
  amount: number;
  timestamp: number;
}

interface SharedAuction {
  id: string;
  placeId: string;
  name: string;
  category: string;
  valuation: number;
  sharePercent: number;
  currentBid: number;
  minIncrement: number;
  highestBidderId: string;
  highestBidder: string;
  secondsRemaining: number;
  bidCount: number;
  lat: number;
  lng: number;
  googleMapsUri?: string;
  isRare?: boolean;
  isLegendary?: boolean;
  starRating?: number;
  regionLabel?: string;
  totalCards?: number;
  bidHistory?: AuctionBidEntry[];
}

type FeedReactionType = 'fire' | 'clap' | 'gem' | 'wow';

interface FeedComment {
  id: string;
  authorId: string;
  authorName: string;
  avatarId: string;
  frameId?: string;
  text: string;
  timestamp: number;
}

interface GlobalFeedItem {
  id: string;
  type: 'sale' | 'auction_win' | 'auction_list' | 'buyout' | 'upgrade';
  actorId: string;
  actorName: string;
  actorAvatarId: string;
  actorFrameId?: string;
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

interface ClientMessage {
  type:
    | 'player:sync'
    | 'property:buy'
    | 'property:sell'
    | 'share:offer'
    | 'share:offer_respond'
    | 'auction:list'
    | 'auction:bid'
    | 'feed:react'
    | 'feed:comment'
    | 'season:force_reset'
    | 'dev:gift_player';
  payload?: Record<string, unknown>;
}

const FIRST_M = [
  'Raka', 'Dimas', 'Bima', 'Bagas', 'Fajar', 'Reza', 'Hendro', 'Galih', 'Arif', 'Bayu',
  'Yoga', 'Dika', 'Ilham', 'Farhan', 'Kevin', 'Lucas', 'Marcus', 'Kenji', 'Tariq', 'Reno',
];
const FIRST_F = [
  'Sari', 'Nadia', 'Putri', 'Dewi', 'Citra', 'Maya', 'Tari', 'Rina', 'Nabila', 'Ayu',
  'Laras', 'Bella', 'Astrid', 'Camila', 'Elena', 'Amara', 'Kartika', 'Vina', 'Intan', 'Kirana',
];
const LAST_NAMES = [
  'Pratama', 'Wijaya', 'Kusuma', 'Saputra', 'Mahendra', 'Hidayat', 'Santoso', 'Gunawan',
  'Permana', 'Nugroho', 'Lestari', 'Maharani', 'Anggraini', 'Azzahra', 'Siregar', 'Hakim',
];
const HUB_COORDS = [
  { lat: -6.1754, lng: 106.8272 },
  { lat: 25.1972, lng: 55.2744 },
  { lat: 48.8584, lng: 2.2945 },
  { lat: 40.758, lng: -73.9855 },
  { lat: 35.6586, lng: 139.7454 },
  { lat: 1.2834, lng: 103.8607 },
  { lat: 51.5007, lng: -0.1246 },
];
const SEED_PROPS: PropertySummary[] = [
  { name: 'Monumen Nasional (Monas)', category: 'Ikon Bintang 5', percent: 20, value: 420000, isRare: true, isLegendary: true },
  { name: 'Menara Eiffel', category: 'Ikon Bintang 5', percent: 15, value: 950000, isRare: true, isLegendary: true },
  { name: 'Burj Khalifa', category: 'Ikon Bintang 5', percent: 10, value: 1200000, isRare: true, isLegendary: true },
  { name: 'Marina Bay Sands', category: 'Ikon Bintang 5', percent: 15, value: 680000, isRare: true, isLegendary: true },
  { name: 'Kota Jakarta Pusat', category: 'Kota', percent: 10, value: 4200000, isRare: true, isLegendary: false },
  { name: 'Republik Indonesia', category: 'Negara', percent: 5, value: 62500000, isRare: true, isLegendary: true },
  { name: 'Plaza Senayan Nusantara', category: 'Pusat Perbelanjaan', percent: 25, value: 85000 },
  { name: 'Hotel Bintang Timur', category: 'Hotel', percent: 30, value: 64000 },
];

const players = new Map<string, OnlinePlayer>();
const propertyHolders = new Map<string, SharedShareholder[]>();
let sharedAuctions: SharedAuction[] = [];
let globalFeed: GlobalFeedItem[] = [];
let seasonNumber = 1;
let seasonEndsAt = Date.now() + SEASON_DURATION_MS;

const AUCTION_LOT_TEMPLATES = [
  { placeId: 'srv-auc-monas', name: 'Monumen Nasional (Monas)', regionLabel: 'Jakarta, ID', category: 'Ikon Bintang 5', valuation: 2200000, totalCards: 850, lat: -6.1754, lng: 106.8272, isRare: true, isLegendary: true, starRating: 5 },
  { placeId: 'srv-auc-eiffel', name: 'Menara Eiffel', regionLabel: 'Paris, FR', category: 'Ikon Bintang 5', valuation: 4800000, totalCards: 1420, lat: 48.8584, lng: 2.2945, isRare: true, isLegendary: true, starRating: 5 },
  { placeId: 'srv-auc-burj', name: 'Burj Khalifa', regionLabel: 'Dubai, AE', category: 'Ikon Bintang 5', valuation: 6200000, totalCards: 2150, lat: 25.1972, lng: 55.2744, isRare: true, isLegendary: true, starRating: 5 },
  { placeId: 'srv-auc-mbs', name: 'Marina Bay Sands', regionLabel: 'Singapura, SG', category: 'Ikon Bintang 5', valuation: 3600000, totalCards: 1080, lat: 1.2834, lng: 103.8607, isRare: true, isLegendary: true, starRating: 5 },
  { placeId: 'srv-auc-jakarta', name: 'Kota Jakarta Pusat', regionLabel: 'Jakarta, ID', category: 'Kota', valuation: 42000000, totalCards: 18570, lat: -6.1805, lng: 106.8284, isRare: true, isLegendary: false, starRating: 4 },
  { placeId: 'srv-auc-tokyo', name: 'Kota Metropolitan Tokyo', regionLabel: 'Tokyo, JP', category: 'Kota', valuation: 96000000, totalCards: 49375, lat: 35.6762, lng: 139.6503, isRare: true, isLegendary: true, starRating: 5 },
  { placeId: 'srv-auc-senayan', name: 'Plaza Senayan Nusantara', regionLabel: 'Jakarta, ID', category: 'Pusat Perbelanjaan', valuation: 420000, totalCards: 240, lat: -6.2255, lng: 106.7991, isRare: true, isLegendary: false, starRating: 4 },
  { placeId: 'srv-auc-surabaya', name: 'Kota Surabaya', regionLabel: 'Surabaya, ID', category: 'Kota', valuation: 34500000, totalCards: 14439, lat: -7.2575, lng: 112.7521, isRare: true, isLegendary: false, starRating: 4 },
  { placeId: 'srv-auc-statue', name: 'Patung Liberty', regionLabel: 'New York, US', category: 'Ikon Bintang 5', valuation: 5400000, totalCards: 1750, lat: 40.6892, lng: -74.0445, isRare: true, isLegendary: true, starRating: 5 },
];

const BOT_FEED_COMMENTS = [
  'Langkah ekspansi yang sangat cerdas!',
  'Valuasi aset ini bakal naik pesat!',
  'Siap bersaing di lelang berikutnya!',
  'Pendapatan sewanya pasti deras sekali.',
  'Luar biasa, aku juga mengincar sektor itu!',
  'Strategi akuisisi yang patut ditiru.',
];

function computeLevel(netWorth: number): number {
  const thresholds = [
    0, 65000, 110000, 180000, 300000, 500000, 850000, 1400000, 2400000, 4200000,
    7500000, 13000000, 22000000, 38000000, 65000000,
  ];
  let lvl = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (netWorth >= thresholds[i]) lvl = i + 1;
    else break;
  }
  return lvl;
}

function seedGlobalFeed() {
  const now = Date.now();
  globalFeed = [
    {
      id: 'srv-feed-1',
      type: 'auction_win',
      actorId: 'global-rival-1',
      actorName: 'Sandhy Korompot',
      actorAvatarId: 'male_1',
      actorFrameId: 'royal',
      propertyName: 'Menara Eiffel',
      category: 'Ikon Bintang 5',
      amount: 1425000,
      sharePercent: 15,
      isRare: true,
      isLegendary: true,
      summary: 'Memenangkan lelang global 15% saham ikon bintang 5 Menara Eiffel.',
      timestamp: now - 120_000,
      reactions: { fire: ['global-rival-2', 'global-rival-3'], clap: [], gem: ['global-rival-4'], wow: [] },
      comments: [
        {
          id: 'srv-c-1',
          authorId: 'global-rival-2',
          authorName: 'Sari Wijaya',
          avatarId: 'female_1',
          frameId: 'diamond',
          text: 'Investasi ikon bintang 5 memang paling menguntungkan!',
          timestamp: now - 80_000,
        },
      ],
    },
    {
      id: 'srv-feed-2',
      type: 'sale',
      actorId: 'global-rival-2',
      actorName: 'Sari Wijaya',
      actorAvatarId: 'female_1',
      actorFrameId: 'diamond',
      propertyName: 'Monumen Nasional (Monas)',
      category: 'Ikon Bintang 5',
      amount: 840000,
      sharePercent: 20,
      isRare: true,
      isLegendary: true,
      summary: 'Mengakuisisi 20% saham Monumen Nasional (Monas) dengan Kas & Berlian.',
      timestamp: now - 260_000,
      reactions: { fire: [], clap: ['global-rival-1'], gem: [], wow: ['global-rival-5'] },
      comments: [],
    },
  ];
}

function pushFeedItem(item: Omit<GlobalFeedItem, 'id' | 'timestamp' | 'reactions' | 'comments'>) {
  const next: GlobalFeedItem = {
    ...item,
    id: `srv-feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    reactions: { fire: [], clap: [], gem: [], wow: [] },
    comments: [],
  };
  globalFeed = [next, ...globalFeed].slice(0, 40);
}

function seedBotsForSeason() {
  const archetypes = ['sultan', 'agresif', 'kolektor', 'spekulan'] as const;
  for (let i = 0; i < 99; i++) {
    const isFemale = i % 2 === 1;
    const fPool = isFemale ? FIRST_F : FIRST_M;
    const name = `${fPool[i % fPool.length]} ${LAST_NAMES[(i * 5 + 1) % LAST_NAMES.length]}`;
    const avatarNum = (i % 13) + 1;
    const avatarId = `${isFemale ? 'female' : 'male'}_${avatarNum}`;
    const hub = HUB_COORDS[i % HUB_COORDS.length];
    const startWorth = 50000 + (99 - i) * 850 + (i < 10 ? (10 - i) * 9500 : 0);
    const pSample = SEED_PROPS[i % SEED_PROPS.length];
    const frameId =
      i === 0
        ? 'immortal'
        : i < 3
          ? 'cosmic'
          : i < 8
            ? 'royal'
            : i < 18
              ? 'diamond'
              : i < 35
                ? 'emerald'
                : i < 55
                  ? 'gold'
                  : i < 78
                    ? 'silver'
                    : 'bronze';
    const archetype = archetypes[i % archetypes.length];

    players.set(`global-rival-${i + 1}`, {
      id: `global-rival-${i + 1}`,
      name,
      avatarId,
      frameId,
      archetype,
      netWorth: startWorth,
      propertyWealth: Math.max(10000, startWorth - 50000),
      level: computeLevel(startWorth),
      agentLevel: 1 + (i % 5),
      lat: hub.lat + ((i % 9) - 4) * 0.002,
      lng: hub.lng + (((i * 3) % 9) - 4) * 0.002,
      lastActive: Date.now(),
      propertiesCount: i % 3 === 0 ? 3 : 2,
      totalRentCollected: (99 - i) * 380,
      propertiesSummary: [pSample],
      isBot: true,
    });
  }
}

function seedSharedAuctionsIfNeeded() {
  if (sharedAuctions.length >= 6) return;
  const botList = Array.from(players.values()).filter((p) => p.isBot);
  if (botList.length === 0) return;

  const existingPlaceIds = new Set(sharedAuctions.map((a) => a.placeId));
  const candidates = AUCTION_LOT_TEMPLATES.filter((t) => !existingPlaceIds.has(t.placeId));
  const shareOptions = [10, 15, 25, 40, 60, 75];
  for (let i = 0; i < candidates.length && sharedAuctions.length < 7; i++) {
    const tpl = candidates[i];
    const sharePercent = shareOptions[Math.floor(Math.random() * shareOptions.length)];
    const stakeVal = Math.round((tpl.valuation * sharePercent) / 100);
    const startBid = Math.round(stakeVal * 0.78);
    const minIncrement = Math.max(1000, Math.round(stakeVal * 0.07));
    const starter = botList[Math.floor(Math.random() * Math.min(25, botList.length))];
    sharedAuctions.push({
      id: `srv-auc-${tpl.placeId}-${Date.now()}-${i}`,
      placeId: tpl.placeId,
      name: tpl.name,
      category: tpl.category,
      valuation: tpl.valuation,
      sharePercent,
      currentBid: startBid,
      minIncrement,
      highestBidderId: starter.id,
      highestBidder: starter.name,
      secondsRemaining: 38 + i * 16,
      bidCount: 1,
      lat: tpl.lat,
      lng: tpl.lng,
      isRare: tpl.isRare,
      isLegendary: tpl.isLegendary,
      starRating: tpl.starRating,
      regionLabel: tpl.regionLabel,
      totalCards: tpl.totalCards,
      bidHistory: [
        {
          bidderId: starter.id,
          bidderName: starter.name,
          avatarId: starter.avatarId,
          amount: startBid,
          timestamp: Date.now(),
        },
      ],
    });
  }
}

seedBotsForSeason();
seedGlobalFeed();
seedSharedAuctionsIfNeeded();

function getWorldSnapshot() {
  const all = Array.from(players.values());
  const humans = all.filter((p) => !p.isBot);
  const bots = all
    .filter((p) => p.isBot)
    .sort((a, b) => getPlayerPropertyWealth(b) - getPlayerPropertyWealth(a));
  const humanIds = new Set(humans.map((h) => h.id));
  const combined = [...humans, ...bots.filter((b) => !humanIds.has(b.id))].sort(
    (a, b) => getPlayerPropertyWealth(b) - getPlayerPropertyWealth(a)
  );
  const top100 = combined.slice(0, 100);
  const top100Ids = new Set(top100.map((p) => p.id));
  const extraHumans = humans.filter((h) => !top100Ids.has(h.id));
  const leaderboard = [...top100, ...extraHumans];

  const holdersObj: Record<string, SharedShareholder[]> = {};
  propertyHolders.forEach((list, placeId) => {
    holdersObj[placeId] = list;
  });

  return {
    type: 'world:state',
    payload: {
      seasonNumber,
      seasonEndsAt,
      players: leaderboard,
      totalPlayersCount: players.size,
      propertyHolders: holdersObj,
      auctions: sharedAuctions,
      globalFeed,
    },
  };
}

function broadcast(wss: WebSocketServer, data: unknown) {
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

function triggerSeasonReset(wss: WebSocketServer) {
  const now = Date.now();
  const ranked = Array.from(players.values()).sort(
    (a, b) => getPlayerPropertyWealth(b) - getPlayerPropertyWealth(a)
  );
  const winners = ranked.slice(0, 3).map((p, idx) => ({
    rank: idx + 1,
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    netWorth: getPlayerPropertyWealth(p),
    rewardCash: idx === 0 ? 150000 : idx === 1 ? 85000 : 45000,
    rewardCoins: idx === 0 ? 80 : idx === 1 ? 45 : 25,
    rewardDiamonds: idx === 0 ? 35 : idx === 1 ? 20 : 10,
  }));

  // Pertahankan kepemilikan properti & kekayaan pemain agar aset tidak pernah hilang saat pembagian hadiah 15 menit
  for (const w of winners) {
    const winnerPlayer = players.get(w.id);
    if (winnerPlayer && winnerPlayer.isBot) {
      winnerPlayer.netWorth += w.rewardCash;
      winnerPlayer.propertyWealth = getPlayerPropertyWealth(winnerPlayer) + Math.round(w.rewardCash * 0.5);
    }
  }
  sharedAuctions = [];
  seedSharedAuctionsIfNeeded();
  seasonNumber += 1;
  seasonEndsAt = now + SEASON_DURATION_MS;

  broadcast(wss, {
    type: 'season:reset',
    payload: {
      completedSeason: seasonNumber - 1,
      seasonEndsAt,
      winners,
    },
  });
  broadcast(wss, getWorldSnapshot());
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, onlinePlayers: players.size, seasonNumber });
  });

  app.get('/api/players/search', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = Array.from(players.values());
    const matches = q
      ? list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            (p.friendCode && p.friendCode.toLowerCase().includes(q))
        )
      : list.filter((p) => !p.isBot);
    res.json({
      players: matches
        .sort(
          (a, b) =>
            Number(Boolean(a.isBot)) - Number(Boolean(b.isBot)) ||
            getPlayerPropertyWealth(b) - getPlayerPropertyWealth(a)
        )
        .slice(0, 60),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let clientPlayerId = '';

    ws.send(JSON.stringify(getWorldSnapshot()));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as ClientMessage;
        const payload = msg.payload || {};

        if (msg.type === 'player:sync') {
          const id = String(payload.id || '');
          if (!id) return;
          clientPlayerId = id;
          const netWorth = Math.max(50000, Number(payload.netWorth || 50000));
          const propsSummary = Array.isArray(payload.propertiesSummary)
            ? (payload.propertiesSummary as PropertySummary[]).slice(0, 12)
            : [];
          const summaryWealth = propsSummary.reduce((s, p) => s + Number(p.value || 0), 0);
          const propertyWealth =
            typeof payload.propertyWealth === 'number' && Number.isFinite(payload.propertyWealth)
              ? Math.max(0, Math.round(payload.propertyWealth))
              : summaryWealth > 0
                ? summaryWealth
                : Math.max(0, netWorth - 50000);
          players.set(id, {
            id,
            friendCode: payload.friendCode ? String(payload.friendCode).slice(0, 24) : undefined,
            name: String(payload.name || 'Tuan Tanah').slice(0, 24),
            avatarId: String(payload.avatarId || 'male_1'),
            frameId: payload.frameId ? String(payload.frameId) : 'bronze',
            netWorth,
            propertyWealth,
            isDeveloper: Boolean(payload.isDeveloper),
            level: computeLevel(netWorth),
            agentLevel: Math.max(1, Number(payload.agentLevel || 1)),
            lat: Number(payload.lat || -6.1754),
            lng: Number(payload.lng || 106.8272),
            lastActive: Date.now(),
            propertiesCount: Number(payload.propertiesCount || propsSummary.length),
            totalRentCollected: Number(payload.totalRentCollected || 0),
            propertiesSummary: propsSummary,
            isBot: false,
          });
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'property:buy') {
          const placeId = String(payload.placeId || '');
          const ownerId = String(payload.ownerId || '');
          const ownerName = String(payload.ownerName || 'Tuan Tanah');
          const avatarId = String(payload.avatarId || 'male_1');
          const frameId = payload.frameId ? String(payload.frameId) : 'bronze';
          const percent = Math.max(0.1, Math.min(100, Number(payload.percent || 0)));
          const venueName = String(payload.venueName || 'Properti');
          const category = String(payload.category || 'Properti Komersial');
          const amount = Math.max(0, Number(payload.amount || 10000));
          const isRare = Boolean(payload.isRare);
          const isLegendary = Boolean(payload.isLegendary);
          if (!placeId || !ownerId || percent <= 0) return;

          const current = propertyHolders.get(placeId) || [];
          const existingIdx = current.findIndex((h) => h.ownerId === ownerId);
          if (existingIdx >= 0) {
            current[existingIdx] = {
              ...current[existingIdx],
              ownerName,
              avatarId,
              frameId,
              percent: Math.min(100, Math.round((current[existingIdx].percent + percent) * 10) / 10),
            };
          } else {
            current.push({ ownerId, ownerName, avatarId, frameId, percent });
          }
          propertyHolders.set(placeId, current);

          pushFeedItem({
            type: isLegendary ? 'buyout' : 'sale',
            actorId: ownerId,
            actorName: ownerName,
            actorAvatarId: avatarId,
            actorFrameId: frameId,
            propertyName: venueName,
            category,
            amount,
            sharePercent: percent,
            isRare,
            isLegendary,
            summary: `${ownerName} mengakuisisi ${percent.toFixed(1)}% saham ${venueName}.`,
          });

          broadcast(wss, {
            type: 'market:event',
            payload: {
              title: `${ownerName} membeli ${percent.toFixed(1)}% saham ${venueName}`,
              placeId,
              ownerId,
              ownerName,
              venueName,
              percent,
              amount,
            },
          });
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'property:sell') {
          const placeId = String(payload.placeId || '');
          const ownerId = String(payload.ownerId || '');
          const percent = Number(payload.percent || 0);
          if (!placeId || !ownerId) return;

          const current = propertyHolders.get(placeId) || [];
          const next = current
            .map((h) =>
              h.ownerId === ownerId
                ? { ...h, percent: Math.round((h.percent - percent) * 10) / 10 }
                : h
            )
            .filter((h) => h.percent > 0.05);
          propertyHolders.set(placeId, next);
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'share:offer') {
          const offer = payload.offer as Record<string, unknown> | undefined;
          if (!offer || !offer.toPlayerId || !offer.fromPlayerId) return;
          broadcast(wss, {
            type: 'share:offer_received',
            payload: offer,
          });
        } else if (msg.type === 'share:offer_respond') {
          const offer = payload.offer as {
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
          } | undefined;
          const accepted = Boolean(payload.accepted);
          const sellerName = String(payload.sellerName || 'Pemilik Saham');
          if (!offer || !offer.placeId) return;

          if (accepted) {
            const current = propertyHolders.get(offer.placeId) || [];
            const sellerPlayer = players.get(offer.toPlayerId);
            const buyerPlayer = players.get(offer.fromPlayerId);

            const afterDeduction = current
              .map((h) =>
                h.ownerId === offer.toPlayerId
                  ? { ...h, percent: Math.round((h.percent - offer.sharePercent) * 10) / 10 }
                  : h
              )
              .filter((h) => h.percent > 0.05);

            const buyerIdx = afterDeduction.findIndex((h) => h.ownerId === offer.fromPlayerId);
            if (buyerIdx >= 0) {
              afterDeduction[buyerIdx] = {
                ...afterDeduction[buyerIdx],
                percent: Math.round((afterDeduction[buyerIdx].percent + offer.sharePercent) * 10) / 10,
              };
            } else {
              afterDeduction.push({
                ownerId: offer.fromPlayerId,
                ownerName: offer.fromPlayerName,
                avatarId: offer.fromAvatarId || buyerPlayer?.avatarId || 'male_1',
                frameId: buyerPlayer?.frameId,
                percent: offer.sharePercent,
              });
            }
            propertyHolders.set(offer.placeId, afterDeduction);

            pushFeedItem({
              type: 'buyout',
              actorId: offer.fromPlayerId,
              actorName: offer.fromPlayerName,
              actorAvatarId: offer.fromAvatarId || 'male_1',
              actorFrameId: buyerPlayer?.frameId,
              propertyName: offer.propertyName,
              category: offer.category,
              amount: offer.offerAmount,
              sharePercent: offer.sharePercent,
              isRare: Boolean(payload.isRare),
              isLegendary: Boolean(payload.isLegendary),
              summary: `${offer.fromPlayerName} membeli ${offer.sharePercent.toFixed(1)}% saham ${offer.propertyName} dari ${sellerPlayer?.name || sellerName}.`,
            });
          }

          broadcast(wss, {
            type: 'share:offer_resolved',
            payload: {
              offer,
              accepted,
              sellerName,
              valuation: payload.valuation,
              lat: payload.lat,
              lng: payload.lng,
              isRare: payload.isRare,
              isLegendary: payload.isLegendary,
              starRating: payload.starRating,
              regionLabel: payload.regionLabel,
              totalCards: payload.totalCards,
            },
          });
          if (accepted) {
            broadcast(wss, getWorldSnapshot());
          }
        } else if (msg.type === 'auction:list') {
          const lot = payload.lot as SharedAuction | undefined;
          const sellerName = String(payload.sellerName || 'Tuan Tanah');
          const sellerAvatarId = String(payload.sellerAvatarId || 'male_1');
          const sellerFrameId = payload.sellerFrameId ? String(payload.sellerFrameId) : 'bronze';
          const sellerId = String(payload.sellerId || '');
          if (!lot || !lot.id) return;
          if (!sharedAuctions.some((a) => a.id === lot.id)) {
            sharedAuctions = [lot, ...sharedAuctions].slice(0, 24);
            pushFeedItem({
              type: 'auction_list',
              actorId: sellerId,
              actorName: sellerName,
              actorAvatarId: sellerAvatarId,
              actorFrameId: sellerFrameId,
              propertyName: lot.name,
              category: lot.category,
              amount: lot.currentBid,
              sharePercent: lot.sharePercent,
              isRare: lot.isRare,
              isLegendary: lot.isLegendary,
              summary: `Membuka lelang ${lot.sharePercent.toFixed(1)}% saham ${lot.name}.`,
            });
            broadcast(wss, {
              type: 'market:event',
              payload: {
                title: `Lelang Baru: ${lot.name} (${lot.sharePercent}%)`,
                placeId: lot.placeId,
              },
            });
            broadcast(wss, getWorldSnapshot());
          }
        } else if (msg.type === 'auction:bid') {
          const auctionId = String(payload.auctionId || '');
          const bidderId = String(payload.bidderId || '');
          const bidderName = String(payload.bidderName || 'Tuan Tanah');
          const avatarId = String(payload.avatarId || 'male_1');
          const lot = sharedAuctions.find((a) => a.id === auctionId);
          if (!lot || !bidderId) return;

          const customAmount = Number(payload.bidAmount || 0);
          const nextBid = Math.max(lot.currentBid + lot.minIncrement, customAmount);
          const prevLeaderId = lot.highestBidderId;
          const prevBid = lot.currentBid;

          lot.currentBid = nextBid;
          lot.highestBidderId = bidderId;
          lot.highestBidder = bidderName;
          lot.bidCount += 1;
          lot.secondsRemaining = Math.max(lot.secondsRemaining, 20);
          lot.bidHistory = [
            {
              bidderId,
              bidderName,
              avatarId,
              amount: nextBid,
              timestamp: Date.now(),
            },
            ...(lot.bidHistory || []),
          ].slice(0, 12);

          broadcast(wss, {
            type: 'auction:outbid',
            payload: {
              auctionId,
              placeId: lot.placeId,
              venueName: lot.name,
              prevLeaderId,
              prevBid,
              newBidderName: bidderName,
              newBid: lot.currentBid,
            },
          });
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'feed:react') {
          const itemId = String(payload.itemId || '');
          const reaction = String(payload.reaction || '') as FeedReactionType;
          const reactorId = String(payload.playerId || '');
          if (!itemId || !reactorId || !['fire', 'clap', 'gem', 'wow'].includes(reaction)) return;
          globalFeed = globalFeed.map((item) => {
            if (item.id !== itemId) return item;
            const curList = item.reactions[reaction] || [];
            const exists = curList.includes(reactorId);
            const nextList = exists ? curList.filter((x) => x !== reactorId) : [...curList, reactorId];
            return {
              ...item,
              reactions: { ...item.reactions, [reaction]: nextList },
            };
          });
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'feed:comment') {
          const itemId = String(payload.itemId || '');
          const authorId = String(payload.authorId || '');
          const authorName = String(payload.authorName || 'Tuan Tanah').slice(0, 24);
          const avatarId = String(payload.avatarId || 'male_1');
          const frameId = payload.frameId ? String(payload.frameId) : 'bronze';
          const text = String(payload.text || '').trim().slice(0, 160);
          if (!itemId || !authorId || !text) return;

          globalFeed = globalFeed.map((item) => {
            if (item.id !== itemId) return item;
            const comment: FeedComment = {
              id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              authorId,
              authorName,
              avatarId,
              frameId,
              text,
              timestamp: Date.now(),
            };
            return {
              ...item,
              comments: [...item.comments, comment].slice(-25),
            };
          });
          broadcast(wss, getWorldSnapshot());
        } else if (msg.type === 'season:force_reset') {
          triggerSeasonReset(wss);
        } else if (msg.type === 'dev:gift_player') {
          const targetId = String(payload.targetId || '').trim();
          const targetName = String(payload.targetName || '').trim();
          const giftCash = Math.max(0, Math.round(Number(payload.cash || 0)));
          const giftCoins = Math.max(0, Math.round(Number(payload.coins || 0)));
          const senderName = String(payload.senderName || 'Pengembang').slice(0, 24);
          if ((!targetId && !targetName) || (giftCash <= 0 && giftCoins <= 0)) return;

          let matchedPlayer = targetId ? players.get(targetId) : undefined;
          if (!matchedPlayer && targetName) {
            const lower = targetName.toLowerCase();
            for (const p of players.values()) {
              if (p.name.toLowerCase() === lower || p.id.toLowerCase() === lower) {
                matchedPlayer = p;
                break;
              }
            }
          }

          if (matchedPlayer) {
            matchedPlayer.netWorth += giftCash + giftCoins * 500;
            matchedPlayer.level = computeLevel(matchedPlayer.netWorth);
            matchedPlayer.lastActive = Date.now();
          }

          const finalTargetId = matchedPlayer?.id || targetId;
          const finalTargetName = matchedPlayer?.name || targetName || targetId;

          broadcast(wss, {
            type: 'dev:gift_received',
            payload: {
              targetId: finalTargetId,
              targetName: finalTargetName,
              cash: giftCash,
              coins: giftCoins,
              senderName,
            },
          });
          broadcast(wss, {
            type: 'market:event',
            payload: {
              title: `Hadiah Pengembang untuk ${finalTargetName}: +$${giftCash.toLocaleString('id-ID')} & +${giftCoins} Koin`,
              ownerId: senderName,
            },
          });
          broadcast(wss, getWorldSnapshot());
        }
      } catch {
        // Abaikan paket rusak
      }
    });

    ws.on('close', () => {
      if (clientPlayerId) {
        const p = players.get(clientPlayerId);
        if (p) {
          p.lastActive = Date.now();
        }
      }
    });
  });

  // Loop 1-detik untuk 99 pemain global, feed transaksi besar, lelang & reset musim 15 menit
  let loopTick = 0;
  setInterval(() => {
    const now = Date.now();
    loopTick += 1;

    if (loopTick % 5 === 0) {
      const multMap = { sultan: 1.68, agresif: 1.5, kolektor: 1.34, spekulan: 1.28 };
      const allBots: OnlinePlayer[] = [];
      for (const p of players.values()) {
        if (p.isBot) {
          const mult = p.archetype ? multMap[p.archetype] : 1.2;
          const upgradeBoost = p.archetype === 'kolektor' || p.archetype === 'sultan' ? 1.14 : 1.05;
          const delta = Math.round(
            (540 + p.netWorth * 0.0032 + Math.random() * 1650) * mult * upgradeBoost
          );
          p.netWorth += delta;
          p.propertyWealth = getPlayerPropertyWealth(p) + Math.round(delta * 0.85);
          p.level = computeLevel(p.netWorth);
          p.agentLevel = Math.max(p.agentLevel, Math.min(25, 1 + Math.floor(p.level / 1.3)));
          p.totalRentCollected = (p.totalRentCollected || 0) + Math.round(delta * 0.68);
          if (Math.random() < (p.archetype === 'agresif' || p.archetype === 'kolektor' ? 0.08 : 0.04)) {
            p.propertiesCount = Math.min(24, (p.propertiesCount || 1) + 1);
          }
          p.lastActive = now;
          allBots.push(p);
        }
      }
      // Promosikan bingkai bot secara dinamis sesuai peringkat kekayaan properti
      allBots.sort((a, b) => getPlayerPropertyWealth(b) - getPlayerPropertyWealth(a));
      allBots.forEach((b, idx) => {
        b.frameId =
          idx === 0
            ? 'immortal'
            : idx < 3
              ? 'cosmic'
              : idx < 8
                ? 'royal'
                : idx < 18
                  ? 'diamond'
                  : idx < 35
                    ? 'emerald'
                    : idx < 55
                      ? 'gold'
                      : idx < 78
                        ? 'silver'
                        : 'bronze';
      });

      if (loopTick % 20 === 0 && allBots.length > 0) {
        const pick = allBots[Math.floor(Math.random() * Math.min(30, allBots.length))];
        const prop = SEED_PROPS[Math.floor(Math.random() * SEED_PROPS.length)];
        pick.propertiesCount = Math.min(24, (pick.propertiesCount || 1) + 1);
        pick.propertyWealth = getPlayerPropertyWealth(pick) + Math.round(prop.value * 0.25);
        if (pick.propertiesSummary && !pick.propertiesSummary.some((s) => s.name === prop.name)) {
          pick.propertiesSummary = [prop, ...pick.propertiesSummary].slice(0, 10);
        }
        pushFeedItem({
          type: prop.isLegendary ? 'buyout' : 'sale',
          actorId: pick.id,
          actorName: pick.name,
          actorAvatarId: pick.avatarId,
          actorFrameId: pick.frameId,
          propertyName: prop.name,
          category: prop.category,
          amount: prop.value,
          sharePercent: prop.percent,
          isRare: prop.isRare,
          isLegendary: prop.isLegendary,
          summary: `${pick.name} mengakuisisi & meng-upgrade ${prop.percent}% di ${prop.name}.`,
        });
      }

      if (loopTick % 15 === 0 && globalFeed.length > 0 && allBots.length > 0) {
        const targetPost = globalFeed[Math.floor(Math.random() * Math.min(5, globalFeed.length))];
        const commenter = allBots[Math.floor(Math.random() * Math.min(35, allBots.length))];
        if (targetPost && commenter && commenter.id !== targetPost.actorId) {
          const reactPool = ['fire', 'clap', 'gem', 'wow'] as const;
          const rk = reactPool[Math.floor(Math.random() * reactPool.length)];
          if (!targetPost.reactions[rk].includes(commenter.id)) {
            targetPost.reactions[rk].push(commenter.id);
          }
          if (targetPost.comments.length < 4 && Math.random() < 0.7) {
            targetPost.comments.push({
              id: `srv-botc-${now}-${Math.random().toString(36).slice(2, 6)}`,
              authorId: commenter.id,
              authorName: commenter.name,
              avatarId: commenter.avatarId,
              frameId: commenter.frameId,
              text: BOT_FEED_COMMENTS[Math.floor(Math.random() * BOT_FEED_COMMENTS.length)],
              timestamp: now,
            });
          }
        }
      }
      broadcast(wss, getWorldSnapshot());
    }

    // Seluruh akun pemain manusia tetap dipertahankan agar teman selalu dapat dicari kapan saja

    // Countdown lelang bersama + penawaran cerdas AI (evaluasi nilai wajar, snipe, & lonjakan taktis)
    let auctionChanged = false;
    const remaining: SharedAuction[] = [];
    const smartBots = Array.from(players.values())
      .filter(
        (p) =>
          p.isBot &&
          (p.archetype === 'spekulan' ||
            p.archetype === 'sultan' ||
            p.archetype === 'agresif' ||
            p.netWorth > 75000)
      )
      .sort((a, b) => b.netWorth - a.netWorth)
      .slice(0, 40);

    for (const lot of sharedAuctions) {
      lot.secondsRemaining -= 1;
      auctionChanged = true;

      if (lot.secondsRemaining > 2 && lot.bidCount < 12 && smartBots.length > 0) {
        const fairValue =
          lot.valuation *
          (lot.sharePercent / 100) *
          (lot.isLegendary ? 1.55 : lot.isRare ? 1.32 : 1.12);
        const isSnipeWindow = lot.secondsRemaining <= 16;
        const doubleJump = lot.currentBid + lot.minIncrement * 2;
        const useDoubleJump = isSnipeWindow && doubleJump <= fairValue && Math.random() < 0.35;
        const nextBid = useDoubleJump ? doubleJump : lot.currentBid + lot.minIncrement;
        const bidChance = isSnipeWindow ? 0.32 : 0.1;

        if (nextBid <= fairValue && Math.random() < bidChance) {
          const bidder = smartBots[Math.floor(Math.random() * smartBots.length)];
          if (bidder && bidder.id !== lot.highestBidderId) {
            const prevLeaderId = lot.highestBidderId;
            const prevBid = lot.currentBid;

            lot.currentBid = nextBid;
            lot.highestBidderId = bidder.id;
            lot.highestBidder = bidder.name;
            lot.bidCount += 1;
            lot.secondsRemaining = Math.max(lot.secondsRemaining, 18);
            lot.bidHistory = [
              {
                bidderId: bidder.id,
                bidderName: bidder.name,
                avatarId: bidder.avatarId,
                amount: nextBid,
                timestamp: now,
              },
              ...(lot.bidHistory || []),
            ].slice(0, 12);

            broadcast(wss, {
              type: 'auction:outbid',
              payload: {
                auctionId: lot.id,
                placeId: lot.placeId,
                venueName: lot.name,
                prevLeaderId,
                prevBid,
                newBidderName: bidder.name,
                newBid: lot.currentBid,
              },
            });
          }
        }
      }

      if (lot.secondsRemaining <= 0) {
        if (lot.bidCount > 0) {
          const winner = players.get(lot.highestBidderId);
          pushFeedItem({
            type: 'auction_win',
            actorId: lot.highestBidderId,
            actorName: lot.highestBidder,
            actorAvatarId: winner?.avatarId || 'male_2',
            actorFrameId: winner?.frameId,
            propertyName: lot.name,
            category: lot.category,
            amount: lot.currentBid,
            sharePercent: lot.sharePercent,
            isRare: lot.isRare,
            isLegendary: lot.isLegendary,
            summary: `${lot.highestBidder} memenangkan lelang ${lot.sharePercent}% ${lot.name}.`,
          });
        }
        broadcast(wss, {
          type: 'auction:settled',
          payload: lot,
        });
      } else {
        remaining.push(lot);
      }
    }
    if (auctionChanged) {
      sharedAuctions = remaining;
      seedSharedAuctionsIfNeeded();
      broadcast(wss, getWorldSnapshot());
    } else if (sharedAuctions.length < 4) {
      seedSharedAuctionsIfNeeded();
      broadcast(wss, getWorldSnapshot());
    }

    // Reset peringkat global tiap 15 menit
    if (now >= seasonEndsAt) {
      triggerSeasonReset(wss);
    }
  }, 1000);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Tuan Tanah Tycoon 1.0 server aktif di http://0.0.0.0:${PORT}`);
  });
}

void startServer();
