import {
  Award,
  Building2,
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  Crown,
  Flame,
  Gem,
  Globe,
  Shield,
  Sparkles,
  Trophy,
  User,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getFrameById } from '../tycoon/avatars';
import {
  AGENT_SKILLS_CATALOG,
  formatMoney,
  getLeaderboardWealth,
  SKILLS_CATALOG,
  TOP_RANK_REWARDS,
} from '../tycoon/economy';
import { InspectablePlayerProfile } from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface PlayerProfileModalProps {
  profile: InspectablePlayerProfile;
  onGoToPortfolio?: () => void;
  onClose: () => void;
}

export function PlayerProfileModal({
  profile,
  onGoToPortfolio,
  onClose,
}: PlayerProfileModalProps) {
  const [selectedPropIdx, setSelectedPropIdx] = useState<number | null>(null);
  const frameDef = getFrameById(profile.frameId);
  const rankPrize = profile.rank ? TOP_RANK_REWARDS.find((r) => r.rank === profile.rank) : undefined;
  const propertyWealthValue = profile.propertyWealth ?? getLeaderboardWealth(profile);

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md card-3d text-white rounded-t-[26px] sm:rounded-[26px] overflow-hidden max-h-[90vh] overflow-y-auto animate-sheet-up">
        <div className="bg-gradient-to-r from-[#122B78] via-[#1B3A94] to-[#0E215E] px-4 py-4 border-b border-cyan-400/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <FramedAvatar
              avatarId={profile.avatarId}
              frameId={profile.frameId}
              alt={profile.name}
              size="xl"
              isDeveloper={profile.isDeveloper}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                  {profile.name}
                </h3>
                {profile.isDeveloper && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[9px] font-extrabold shrink-0 shadow-[0_0_10px_rgba(34,211,238,0.55)]">
                    <Code2 className="w-2.5 h-2.5" />
                    <span>Developer</span>
                  </span>
                )}
                {profile.isSelf && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-extrabold shrink-0">
                    ANDA
                  </span>
                )}
                {profile.rank && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-400/45 text-amber-300 font-mono text-[9px] font-extrabold shrink-0">
                    Rank #{profile.rank}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-cyan-200 mt-0.5 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  {profile.isOnline ? (
                    <Globe className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-3 h-3 text-blue-300" />
                  )}
                  <span>
                    {profile.isOnline
                      ? profile.isBot
                        ? 'Rival Global'
                        : 'Pemain Daring'
                      : 'Rival Lokal'}
                  </span>
                </span>
                <span>·</span>
                <span className="font-mono font-bold text-amber-300">Lv.{profile.level}</span>
                <span>·</span>
                <span className="font-mono font-bold text-violet-300">
                  Agen Lv.{profile.agentLevel}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/55 border border-cyan-400/30 text-[9px] font-bold text-cyan-200">
                  <Shield className="w-2.5 h-2.5 text-amber-300" />
                  <span>{frameDef.name}</span>
                </div>
                {profile.friendCode && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 font-mono text-[9px] font-extrabold text-cyan-200">
                    {profile.friendCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil pemain"
            className="w-8 h-8 rounded-full bg-slate-950/60 border border-white/15 text-blue-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Hadiah Rank 1, 2, 3 Langsung Ditampilkan di Dalam Profil Rank Tersebut */}
          {rankPrize && (
            <div className="card-3d-sub rounded-2xl border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-[#162C6E] to-amber-500/15 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>Hadiah {rankPrize.label} Musim Ini</span>
                </span>
                <span className="text-[9px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-400/40">
                  Reset 15m
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-center pt-1">
                <div className="rounded-xl bg-[#0B1A49] border border-emerald-400/30 p-2">
                  <div className="font-sans text-[9px] text-blue-200">Kas Tunai</div>
                  <div className="text-xs font-extrabold text-emerald-300">
                    +{formatMoney(rankPrize.rewardCash)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0B1A49] border border-amber-400/30 p-2">
                  <div className="font-sans text-[9px] text-blue-200">Koin Emas</div>
                  <div className="text-xs font-extrabold text-amber-300">
                    +{rankPrize.rewardCoins}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0B1A49] border border-fuchsia-400/30 p-2">
                  <div className="font-sans text-[9px] text-blue-200">Berlian</div>
                  <div className="text-xs font-extrabold text-fuchsia-300">
                    +{rankPrize.rewardDiamonds} 💎
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
            <div className="card-3d-sub rounded-xl border-cyan-400/40 p-2.5">
              <div className="font-sans text-[9.5px] text-cyan-200 flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">Aset Properti</span>
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-cyan-300 mt-0.5 truncate">
                {formatMoney(propertyWealthValue)}
              </div>
            </div>

            <div className="card-3d-sub rounded-xl p-2.5">
              <div className="font-sans text-[9.5px] text-blue-200 flex items-center gap-1">
                <Wallet className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">Total Kekayaan</span>
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-emerald-400 mt-0.5 truncate">
                {formatMoney(profile.netWorth)}
              </div>
            </div>

            <div className="card-3d-sub rounded-xl p-2.5">
              <div className="font-sans text-[9.5px] text-blue-200 flex items-center gap-1">
                <Building2 className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="truncate">Total Sewa</span>
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5 truncate">
                {formatMoney(profile.totalRentCollected)}
              </div>
            </div>
          </div>

          {(profile.cash !== undefined ||
            profile.diamonds !== undefined ||
            profile.coins !== undefined) && (
            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
              <div className="card-3d-sub rounded-xl p-2 text-center">
                <div className="font-sans text-[9px] text-blue-200 flex items-center justify-center gap-1">
                  <Wallet className="w-3 h-3 text-emerald-400" />
                  <span>Kas</span>
                </div>
                <div className="text-xs font-bold text-white mt-0.5">
                  {formatMoney(profile.cash ?? 0)}
                </div>
              </div>
              <div className="card-3d-sub rounded-xl border-fuchsia-400/30 p-2 text-center">
                <div className="font-sans text-[9px] text-fuchsia-200 flex items-center justify-center gap-1">
                  <Gem className="w-3 h-3 text-fuchsia-400" />
                  <span>Berlian</span>
                </div>
                <div className="text-xs font-bold text-fuchsia-300 mt-0.5">
                  {profile.diamonds ?? 0}
                </div>
              </div>
              <div className="card-3d-sub rounded-xl border-amber-400/30 p-2 text-center">
                <div className="font-sans text-[9px] text-amber-200 flex items-center justify-center gap-1">
                  <Coins className="w-3 h-3 text-amber-400" />
                  <span>Koin</span>
                </div>
                <div className="text-xs font-bold text-amber-300 mt-0.5">
                  {profile.coins ?? 0}
                </div>
              </div>
            </div>
          )}

          <div className="card-3d-sub rounded-xl p-2.5 grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
            <div>
              <div className="font-sans text-[9px] text-blue-200">Properti</div>
              <div className="text-xs font-bold text-white">{profile.propertiesCount}</div>
            </div>
            <div>
              <div className="font-sans text-[9px] text-blue-200">Kunjungan</div>
              <div className="text-xs font-bold text-cyan-300">
                {profile.totalCheckinsCollected ?? profile.propertiesCount * 14}
              </div>
            </div>
            <div>
              <div className="font-sans text-[9px] text-blue-200 flex items-center justify-center gap-0.5">
                <Flame className="w-3 h-3 text-amber-400" />
                <span>Lelang / Hari</span>
              </div>
              <div className="text-xs font-bold text-amber-300">
                {profile.totalAuctionsWon ?? 0} / {profile.dailyStreak ?? 1}h
              </div>
            </div>
          </div>

          {(() => {
            const topProp =
              profile.highestPropertyName && profile.highestPropertyValue !== undefined
                ? { name: profile.highestPropertyName, value: profile.highestPropertyValue }
                : [...profile.propertiesSummary].sort((a, b) => b.value - a.value)[0];
            const totalCheckinRate =
              profile.avgCheckinPerDay ??
              Math.max(12, profile.propertiesCount * 42);
            const avgIntervalMin =
              profile.avgCheckinIntervalMin ??
              Math.max(2, Math.round(1440 / Math.max(1, totalCheckinRate)));
            return (
              <div className="card-3d-sub rounded-xl p-3 border-cyan-400/30 bg-gradient-to-br from-[#13296B] to-[#0B1B4B] space-y-2">
                <div className="text-[11px] font-bold text-cyan-200 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Ringkasan Kinerja Ekonomi</span>
                  </span>
                  <span className="text-[9px] font-mono text-emerald-300">
                    {profile.propertiesCount} Aset Aktif
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono tabular-nums">
                  <div className="rounded-lg bg-[#0A1742] border border-blue-400/20 p-2">
                    <div className="font-sans text-[9px] text-blue-200">Properti Dikuasai</div>
                    <div className="text-xs font-extrabold text-white mt-0.5">
                      {profile.propertiesCount} Lokasi
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#0A1742] border border-emerald-400/25 p-2 min-w-0">
                    <div className="font-sans text-[9px] text-blue-200">Aset Tertinggi</div>
                    <div className="text-[11px] font-extrabold text-emerald-300 mt-0.5 truncate">
                      {topProp ? formatMoney(topProp.value) : '$0'}
                    </div>
                    <div className="font-sans text-[8.5px] text-cyan-200/80 truncate">
                      {topProp ? topProp.name : 'Belum ada'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#0A1742] border border-amber-400/25 p-2">
                    <div className="font-sans text-[9px] text-blue-200">Rata2 Check-in</div>
                    <div className="text-[11px] font-extrabold text-amber-300 mt-0.5">
                      {avgIntervalMin} mnt
                    </div>
                    <div className="font-sans text-[8.5px] text-blue-200/80">
                      ~{totalCheckinRate}/hr
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="card-3d-sub rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-cyan-200">
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span>Daftar Properti Dimiliki</span>
              </span>
              <span className="font-mono text-[10px]">
                {profile.propertiesSummary.length} Lokasi · Klik untuk detail
              </span>
            </div>

            {profile.propertiesSummary.length === 0 ? (
              <div className="text-[11px] text-blue-200/75 py-1">
                Belum memiliki properti pada musim aktif saat ini.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {profile.propertiesSummary.map((prop, idx) => {
                  const isExpanded = selectedPropIdx === idx;
                  const baseVal =
                    prop.valuation ??
                    (prop.percent > 0 ? Math.round((prop.value * 100) / prop.percent) : prop.value);
                  const rarityLabel = prop.isLegendary
                    ? 'Ikon Bintang 5'
                    : prop.isRare
                      ? 'Langka'
                      : 'Reguler';

                  return (
                    <div
                      key={`${prop.name}-${idx}`}
                      className={`rounded-lg border transition-colors ${
                        isExpanded
                          ? 'bg-[#102563] border-cyan-400/60'
                          : 'bg-[#0D1E54] border-blue-400/20 hover:border-cyan-400/45'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPropIdx(isExpanded ? null : idx)}
                        className="w-full text-left flex items-center justify-between gap-2 text-[11px] px-2.5 py-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate flex items-center gap-1">
                            {(prop.isRare || prop.isLegendary) && (
                              <Gem className="w-3 h-3 text-fuchsia-400 shrink-0" />
                            )}
                            <span className="truncate">{prop.name}</span>
                          </div>
                          <div className="text-[9px] text-blue-200">
                            {prop.category} · {prop.percent.toFixed(1)}% Saham
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono font-bold text-emerald-400 tabular-nums">
                            {formatMoney(prop.value)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-cyan-300" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-blue-300/70" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-cyan-400/25 space-y-2 text-[10px]">
                          <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums">
                            <div className="rounded bg-[#08153E] px-2 py-1 border border-blue-400/20">
                              <div className="font-sans text-[8.5px] text-blue-200">Valuasi Properti</div>
                              <div className="font-bold text-white">{formatMoney(baseVal)}</div>
                            </div>
                            <div className="rounded bg-[#08153E] px-2 py-1 border border-blue-400/20">
                              <div className="font-sans text-[8.5px] text-blue-200">Saham Dimiliki</div>
                              <div className="font-bold text-cyan-300">
                                {prop.percent.toFixed(1)}% ({formatMoney(prop.value)})
                              </div>
                            </div>
                            <div className="rounded bg-[#08153E] px-2 py-1 border border-blue-400/20">
                              <div className="font-sans text-[8.5px] text-blue-200">Tingkat Kelangkaan</div>
                              <div
                                className={`font-sans font-bold ${
                                  prop.isLegendary
                                    ? 'text-amber-300'
                                    : prop.isRare
                                      ? 'text-fuchsia-300'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {rarityLabel}
                              </div>
                            </div>
                            <div className="rounded bg-[#08153E] px-2 py-1 border border-blue-400/20">
                              <div className="font-sans text-[8.5px] text-blue-200">Kunjungan / Hari</div>
                              <div className="font-bold text-amber-200">
                                {prop.dailyCheckins ?? Math.max(12, Math.round(prop.percent * 2.5))}/hr
                              </div>
                            </div>
                          </div>

                          {profile.isSelf && onGoToPortfolio && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onGoToPortfolio();
                              }}
                              className="btn-3d w-full min-h-[34px] rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-display text-[10px] font-extrabold cursor-pointer"
                            >
                              Kelola Properti di Portofolio
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {profile.skills && (
            <div className="card-3d-sub rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold text-cyan-200 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Level Keahlian Tuan Tanah & Agen</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                {SKILLS_CATALOG.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between bg-[#0D1E54] px-2 py-1 rounded border border-blue-400/15"
                  >
                    <span className="text-blue-100 truncate">{s.name}</span>
                    <span className="font-mono font-bold text-cyan-300">
                      Lv.{profile.skills?.[s.id] ?? 0}
                    </span>
                  </div>
                ))}
                {profile.agentSkills &&
                  AGENT_SKILLS_CATALOG.map((as) => (
                    <div
                      key={as.id}
                      className="flex items-center justify-between bg-[#0D1E54] px-2 py-1 rounded border border-violet-400/20"
                    >
                      <span className="text-violet-100 truncate flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5 text-violet-400 shrink-0" />
                        <span className="truncate">{as.name}</span>
                      </span>
                      <span className="font-mono font-bold text-violet-300">
                        Lv.{profile.agentSkills?.[as.id] ?? 0}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
