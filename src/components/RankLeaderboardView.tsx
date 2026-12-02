import {
  Check,
  ChevronRight,
  Clock,
  Cloud,
  Code2,
  Copy,
  Crown,
  LocateFixed,
  LogIn,
  Search,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeLevelProgress,
  computeNetWorth,
  computePropertyWealth,
  deriveFriendCode,
  formatMoney,
  getLeaderboardWealth,
  getPropertyStakeValue,
  isDeveloperEmail,
  TOP_RANK_REWARDS,
} from '../tycoon/economy';
import {
  FrameId,
  InspectablePlayerProfile,
  OnlinePlayerInfo,
  TycoonState,
} from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface RankLeaderboardViewProps {
  state: TycoonState;
  onlinePlayers: OnlinePlayerInfo[];
  totalPlayersCount?: number;
  seasonNumber: number;
  seasonEndsAt: number;
  firebaseUser?: {
    uid: string;
    email?: string | null;
    displayName?: string | null;
    emailVerified?: boolean;
  } | null;
  onOpenAuthModal?: () => void;
  onSearchGlobalPlayers?: (query: string) => Promise<OnlinePlayerInfo[]>;
  onInspectPlayer: (profile: InspectablePlayerProfile) => void;
}

export function RankLeaderboardView({
  state,
  onlinePlayers,
  totalPlayersCount,
  seasonNumber,
  seasonEndsAt,
  firebaseUser,
  onOpenAuthModal,
  onSearchGlobalPlayers,
  onInspectPlayer,
}: RankLeaderboardViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'humans'>('all');
  const [remoteMatches, setRemoteMatches] = useState<OnlinePlayerInfo[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const selfRowRef = useRef<HTMLButtonElement | null>(null);

  const myFriendCode = state.friendCode || deriveFriendCode(state.playerId);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || !onSearchGlobalPlayers) {
      setRemoteMatches([]);
      setSearchingRemote(false);
      return;
    }
    let cancelled = false;
    setSearchingRemote(true);
    const timer = setTimeout(() => {
      void onSearchGlobalPlayers(q)
        .then((res) => {
          if (!cancelled) {
            setRemoteMatches(res);
          }
        })
        .catch(() => {
          if (!cancelled) setRemoteMatches([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingRemote(false);
        });
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, onSearchGlobalPlayers]);

  const handleCopyFriendCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(myFriendCode).catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const playerNetWorth = computeNetWorth(state);
  const playerPropertyWealth = computePropertyWealth(state);
  const selfIsDeveloper = isDeveloperEmail(firebaseUser?.email);
  const { level: playerLevel } = computeLevelProgress(playerNetWorth);
  const remainSec = Math.max(0, Math.floor((seasonEndsAt - nowMs) / 1000));
  const resetMin = Math.floor(remainSec / 60);
  const resetSec = remainSec % 60;

  const sortedSelfProps = [...state.properties]
    .map((p) => ({
      placeId: p.placeId,
      name: p.name,
      category: p.category,
      percent: p.ownedPercent,
      valuation: p.baseValuation,
      value: getPropertyStakeValue(p),
      isRare: p.isRare,
      isLegendary: p.isLegendary,
      dailyCheckins: p.dailyCheckins,
    }))
    .sort((a, b) => b.value - a.value);

  const selfCheckinDay = sortedSelfProps.reduce((s, p) => s + (p.dailyCheckins || 0), 0);
  const selfAvgInterval =
    sortedSelfProps.length > 0
      ? Math.max(1, Math.round(1440 / Math.max(1, selfCheckinDay)))
      : 0;

  const selfProfile: InspectablePlayerProfile = {
    id: state.playerId,
    friendCode: myFriendCode,
    name: state.playerName,
    avatarId: state.avatarId,
    frameId: state.frameId,
    isSelf: true,
    isOnline: state.onlineMode,
    isDeveloper: selfIsDeveloper,
    level: playerLevel,
    agentLevel: state.agentLevel,
    netWorth: playerNetWorth,
    propertyWealth: playerPropertyWealth,
    cash: state.cash,
    coins: state.coins,
    diamonds: state.diamonds,
    propertiesCount: state.properties.length,
    totalRentCollected: state.totalRentCollected,
    totalCheckinsCollected: state.totalCheckinsCollected,
    totalAuctionsWon: state.totalAuctionsWon,
    dailyStreak: state.dailyStreak,
    propertiesSummary: sortedSelfProps,
    highestPropertyName: sortedSelfProps[0]?.name,
    highestPropertyValue: sortedSelfProps[0]?.value,
    avgCheckinPerDay: selfCheckinDay,
    avgCheckinIntervalMin: selfAvgInterval,
    skills: state.skills,
    agentSkills: state.agentSkills,
  };

  type LeaderboardRow = {
    id: string;
    friendCode?: string;
    name: string;
    avatarId: string;
    frameId?: FrameId;
    netWorth: number;
    propertyWealth: number;
    level: number;
    isPlayer: boolean;
    isBot?: boolean;
    isDeveloper?: boolean;
    profile: InspectablePlayerProfile;
  };

  const allCombinedRows: LeaderboardRow[] = useMemo(() => {
    const byKey = new Map<string, LeaderboardRow>();

    const putOnlinePlayer = (p: OnlinePlayerInfo) => {
      const isSelf =
        p.id === state.playerId ||
        (Boolean(firebaseUser?.uid) && p.firebaseUid === firebaseUser?.uid);
      if (isSelf) return;
      const key = p.firebaseUid || p.id;
      const propWealth = getLeaderboardWealth(p);
      const row: LeaderboardRow = {
        id: p.id,
        friendCode: p.friendCode || deriveFriendCode(p.id),
        name: p.name,
        avatarId: p.avatarId,
        frameId: p.frameId,
        netWorth: p.netWorth,
        propertyWealth: propWealth,
        level: p.level,
        isPlayer: false,
        isBot: p.isBot,
        isDeveloper: p.isDeveloper,
        profile: {
          id: p.id,
          friendCode: p.friendCode || deriveFriendCode(p.id),
          name: p.name,
          avatarId: p.avatarId,
          frameId: p.frameId,
          isSelf: false,
          isOnline: true,
          isBot: p.isBot,
          isDeveloper: p.isDeveloper,
          level: p.level,
          agentLevel: p.agentLevel || 1,
          netWorth: p.netWorth,
          propertyWealth: propWealth,
          propertiesCount: p.propertiesCount ?? p.propertiesSummary?.length ?? 0,
          totalRentCollected: p.totalRentCollected ?? Math.round(p.netWorth * 0.14),
          propertiesSummary: p.propertiesSummary ?? [],
        },
      };
      const prev = byKey.get(key);
      if (!prev || (!row.isBot && prev.isBot) || row.propertyWealth > prev.propertyWealth) {
        byKey.set(key, row);
      }
    };

    if (state.onlineMode || remoteMatches.length > 0 || onlinePlayers.length > 0) {
      onlinePlayers.forEach(putOnlinePlayer);
      remoteMatches.forEach(putOnlinePlayer);
    }

    if (!state.onlineMode && onlinePlayers.length === 0) {
      state.localRivals.forEach((r) => {
        const propWealth = getLeaderboardWealth(r);
        byKey.set(r.id, {
          id: r.id,
          name: r.name,
          avatarId: r.avatarId,
          frameId: r.frameId,
          netWorth: r.netWorth,
          propertyWealth: propWealth,
          level: r.level,
          isPlayer: false,
          isBot: true,
          profile: {
            id: r.id,
            name: r.name,
            avatarId: r.avatarId,
            frameId: r.frameId,
            isSelf: false,
            isOnline: false,
            isBot: true,
            level: r.level,
            agentLevel: r.agentLevel ?? 1,
            netWorth: r.netWorth,
            propertyWealth: propWealth,
            propertiesCount: r.propertiesCount ?? r.propertiesSummary?.length ?? 0,
            totalRentCollected: r.totalRentCollected ?? Math.round(r.netWorth * 0.12),
            propertiesSummary: r.propertiesSummary ?? [],
          },
        });
      });
    }

    byKey.set(state.playerId, {
      id: state.playerId,
      friendCode: myFriendCode,
      name: state.playerName,
      avatarId: state.avatarId,
      frameId: state.frameId,
      netWorth: playerNetWorth,
      propertyWealth: playerPropertyWealth,
      level: playerLevel,
      isPlayer: true,
      isBot: false,
      isDeveloper: selfIsDeveloper,
      profile: selfProfile,
    });

    return Array.from(byKey.values()).sort((a, b) => b.propertyWealth - a.propertyWealth);
  }, [
    onlinePlayers,
    remoteMatches,
    state.onlineMode,
    state.localRivals,
    state.playerId,
    state.playerName,
    state.avatarId,
    state.frameId,
    playerNetWorth,
    playerPropertyWealth,
    playerLevel,
    myFriendCode,
    firebaseUser?.uid,
    selfIsDeveloper,
    selfProfile,
  ]);

  const rankedMap = useMemo(() => {
    const map = new Map<string, number>();
    allCombinedRows.forEach((r, idx) => map.set(r.id, idx + 1));
    return map;
  }, [allCombinedRows]);

  const displayedRows = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    let list = allCombinedRows;
    if (filterTab === 'humans') {
      list = list.filter((r) => !r.isBot);
    }
    if (needle) {
      if (needle.includes('@') && remoteMatches.length > 0) {
        const remoteIds = new Set(remoteMatches.map((m) => m.firebaseUid || m.id));
        return list.filter(
          (r) =>
            remoteIds.has(r.id) ||
            r.name.toLowerCase().includes(needle) ||
            r.id.toLowerCase().includes(needle) ||
            (r.friendCode && r.friendCode.toLowerCase().includes(needle))
        );
      }
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(needle) ||
          r.id.toLowerCase().includes(needle) ||
          (r.friendCode && r.friendCode.toLowerCase().includes(needle))
      );
      return list;
    }
    if (filterTab === 'humans') {
      return list;
    }
    const top100 = list.slice(0, 100);
    const topIds = new Set(top100.map((r) => r.id));
    const extraHumans = list.filter((r) => !r.isBot && !topIds.has(r.id));
    return [...top100, ...extraHumans];
  }, [allCombinedRows, filterTab, searchQuery, remoteMatches]);

  const playerRank = rankedMap.get(state.playerId) || 1;
  const displayedTotal = Math.max(allCombinedRows.length, totalPlayersCount ?? allCombinedRows.length);
  const humanCount = allCombinedRows.filter((r) => !r.isBot).length;

  const handleJumpToSelf = () => {
    selfRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-3">
      <section className="card-3d rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Peringkat Global & Cari Teman · Musim #{seasonNumber}</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Peringkat dihitung berdasarkan Total Kekayaan Properti yang dibeli. Hadiah Rank 1–3 tiap 15 menit.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#162C6E] border border-cyan-400/40 text-white font-mono text-[11px] font-bold tabular-nums shrink-0">
            <Clock className="w-3 h-3 text-amber-400" />
            {String(resetMin).padStart(2, '0')}:{String(resetSec).padStart(2, '0')}
          </span>
        </div>

        {/* Kartu Sinkronisasi Cloud & Kode Teman */}
        <div className="rounded-xl bg-[#0C1D52] border border-cyan-400/30 p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-blue-200 font-semibold">Kode Temanmu:</span>
            <button
              type="button"
              onClick={handleCopyFriendCode}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-400/15 border border-cyan-400/45 font-mono text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
            >
              <span>{myFriendCode}</span>
              {copiedCode ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-cyan-300" />
              )}
            </button>
          </div>

          {firebaseUser ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-bold text-emerald-200">
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span className="truncate max-w-[180px]">
                {firebaseUser.emailVerified
                  ? `Tersinkron (${firebaseUser.email || firebaseUser.displayName || 'Akun'})`
                  : 'Menunggu Verifikasi Email'}
              </span>
            </div>
          ) : (
            onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="btn-3d inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[10px] font-extrabold hover:brightness-105 cursor-pointer"
              >
                <LogIn className="w-3 h-3" />
                <span>Masuk Email / Google</span>
              </button>
            )
          )}
        </div>

        {/* Bar Pencarian Teman + Filter Pemain Asli */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-cyan-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari teman (Email asli, Nama, atau Kode TT-...)..."
              className="w-full pl-8 pr-8 py-2 rounded-xl bg-[#0A1845] border border-blue-400/35 text-xs text-white placeholder:text-blue-200/60 focus:outline-none focus:border-cyan-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-200 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-[#0A1845] p-1 rounded-xl border border-blue-400/25 shrink-0">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                filterTab === 'all' ? 'bg-cyan-400 text-slate-950' : 'text-blue-200 hover:text-white'
              }`}
            >
              Semua ({displayedTotal})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('humans')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                filterTab === 'humans'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>Pemain Asli ({humanCount})</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-blue-200 px-0.5">
          <span>
            {state.onlineMode ? 'Daring (Global & Cloud)' : 'Luring (Lokal)'}
            {searchingRemote ? ' · Mencari di server global...' : ''}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-emerald-400 font-bold tabular-nums">
              Peringkatmu #{playerRank}
            </span>
            <button
              type="button"
              onClick={handleJumpToSelf}
              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-cyan-400/20 border border-cyan-400/40 text-cyan-200 text-[9px] font-bold hover:bg-cyan-400/30 cursor-pointer"
            >
              <LocateFixed className="w-2.5 h-2.5" />
              <span>Posisiku</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
          {displayedRows.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-xl bg-[#0C1D52]/70 border border-blue-400/20 space-y-1">
              <div className="text-xs font-bold text-white">Akun tidak ditemukan</div>
              <p className="text-[10px] text-blue-200">
                Pastikan temanmu sudah membuka game dalam Mode Daring atau sudah masuk dengan Akun Google & bagikan Kode Temannya.
              </p>
            </div>
          ) : (
            displayedRows.map((row) => {
              const rankNum = rankedMap.get(row.id) || 1;
              const rankPrize = TOP_RANK_REWARDS.find((p) => p.rank === rankNum);
              const medalBadge =
                rankNum === 1
                  ? 'bg-gradient-to-br from-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                  : rankNum === 2
                    ? 'bg-gradient-to-br from-slate-100 to-slate-400 text-slate-950 shadow-[0_0_10px_rgba(203,213,225,0.5)]'
                    : rankNum === 3
                      ? 'bg-gradient-to-br from-amber-600 to-orange-800 text-white shadow-[0_0_10px_rgba(217,119,6,0.5)]'
                      : 'bg-[#102566] text-blue-200 border border-blue-400/20';

              return (
                <button
                  key={row.id}
                  ref={row.isPlayer ? selfRowRef : undefined}
                  type="button"
                  onClick={() => onInspectPlayer({ ...row.profile, rank: rankNum })}
                  className={`w-full text-left py-2 px-2.5 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    row.isPlayer
                      ? 'bg-gradient-to-r from-emerald-500/25 to-[#162C6E] border border-emerald-400/55 shadow'
                      : !row.isBot
                        ? 'bg-gradient-to-r from-cyan-500/15 to-[#152A6B] border border-cyan-400/40 hover:brightness-110'
                        : rankNum <= 3
                          ? 'card-3d-sub border-amber-400/45 hover:brightness-110'
                          : 'bg-[#132864]/75 border border-blue-400/15 hover:bg-[#18337E]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono text-[10px] font-extrabold w-6 h-6 rounded-lg flex items-center justify-center tabular-nums shrink-0 ${medalBadge}`}
                    >
                      {rankNum <= 3 ? <Crown className="w-3.5 h-3.5" /> : `#${rankNum}`}
                    </span>
                    <div className="my-1 shrink-0">
                      <FramedAvatar
                        avatarId={row.avatarId}
                        frameId={row.frameId}
                        alt={row.name}
                        size="xs"
                        isDeveloper={row.isDeveloper}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span
                          className={`text-xs font-semibold truncate ${
                            row.isPlayer ? 'text-emerald-300' : 'text-white'
                          }`}
                        >
                          {row.name}
                        </span>
                        {row.isDeveloper && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[8px] font-extrabold shrink-0">
                            <Code2 className="w-2.5 h-2.5" />
                            <span>Developer</span>
                          </span>
                        )}
                        {!row.isBot && !row.isPlayer && (
                          <span className="px-1.5 py-0.2 rounded bg-cyan-400/20 border border-cyan-400/45 text-[8px] font-extrabold text-cyan-200 shrink-0">
                            Pemain Asli
                          </span>
                        )}
                        {rankPrize && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-400/45 text-[8px] font-mono font-extrabold text-amber-300 shrink-0">
                            +{formatMoney(rankPrize.rewardCash)}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[9px] text-blue-200 tabular-nums">
                        Lv.{row.level} · {row.profile.propertiesCount} Properti
                        {row.friendCode ? ` · ${row.friendCode}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <div className="text-right">
                      <div className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                        {formatMoney(row.propertyWealth)}
                      </div>
                      <div className="text-[8px] text-cyan-200/75 font-semibold">Aset Properti</div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-blue-300/60" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
