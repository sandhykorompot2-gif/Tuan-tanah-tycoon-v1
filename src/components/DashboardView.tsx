import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  CloudLightning,
  CloudRain,
  Coins,
  Flame,
  Gem,
  Gift,
  Handshake,
  Landmark,
  Layers,
  MapPin,
  Repeat,
  Sparkles,
  Sun,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BANK_EXCHANGE_PACKS,
  computeNetWorth,
  DAILY_STREAK_REWARDS,
  DAILY_TARGETS_CATALOG,
  EVENTS_CATALOG,
  formatCountdown,
  formatMoney,
  getAgentXpNeeded,
  getDateOffsetStr,
  getDynamicDiamondCashRate,
  getMaxPropertySlots,
  getPortfolioSetBonus,
  getPropertyDailyRentEstimate,
  getPropertyDailyUpkeep,
  getPropertyStakeValue,
  getStreakRewardForDay,
  getWeatherModifiers,
  isVipActive,
  TYCOON_TASKS,
} from '../tycoon/economy';
import {
  DiscoveredVenue,
  MarketNotification,
  TycoonState,
  TycoonTab,
  WeatherInfo,
} from '../tycoon/types';
import { AnimatedNumber } from './AnimatedNumber';
import { PieShareIcon } from './LandlordPropertyVisuals';
import { PropertyTrendPanel } from './PropertyTrendPanel';

interface DashboardViewProps {
  state: TycoonState;
  discoveredVenues: DiscoveredVenue[];
  weatherInfo: WeatherInfo;
  marketNotifications: MarketNotification[];
  onDismissNotification: (id: string) => void;
  onNavigate: (tab: TycoonTab) => void;
  onClaimDailyBonus: () => void;
  onClaimDailyTarget: (targetId: string) => void;
  onClaimTask: (taskId: string) => void;
  onClaimEvent: (eventId: string) => void;
  onClaimTimedEvent: () => void;
  onRefreshTimedEvent: () => void;
  onRespondBuyout: (offerId: string, accept: boolean) => void;
  onRespondPlayerShareOffer: (offerId: string, accept: boolean) => void;
  onDisableAutoInvest: (placeId: string) => void;
  onExchangeDiamonds: (packId: string) => void;
}

export function DashboardView({
  state,
  discoveredVenues,
  weatherInfo,
  marketNotifications,
  onDismissNotification,
  onNavigate,
  onClaimDailyBonus,
  onClaimDailyTarget,
  onClaimTask,
  onClaimEvent,
  onClaimTimedEvent,
  onRefreshTimedEvent,
  onRespondBuyout,
  onRespondPlayerShareOffer,
  onDisableAutoInvest,
  onExchangeDiamonds,
}: DashboardViewProps) {
  const [nowDate, setNowDate] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNowDate(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const netWorth = computeNetWorth(state);
  const portfolioValue = state.properties.reduce(
    (sum, p) => sum + getPropertyStakeValue(p),
    0
  );
  const setBonus = getPortfolioSetBonus(state.properties);

  const dailyGrossRent = state.properties
    .filter((p) => p.paperworkRemainingSec <= 0)
    .reduce(
      (sum, p) =>
        sum +
        getPropertyDailyRentEstimate(
          p,
          state.skills,
          state.agentSkills,
          weatherInfo.rentMultiplier,
          setBonus.bonusMultiplier,
          isVipActive(state)
        ),
      0
    );
  const dailyUpkeep = state.properties.reduce(
    (sum, p) => sum + getPropertyDailyUpkeep(p, state.skills),
    0
  );
  const dailyNet = dailyGrossRent - dailyUpkeep;
  const maxSlots = getMaxPropertySlots(state.skills);

  const todayStr = getDateOffsetStr(0);
  const yesterdayStr = getDateOffsetStr(1);
  const dailyClaimed = state.lastDailyBonusDate === todayStr;

  const effectiveStreak =
    state.lastDailyBonusDate === todayStr
      ? Math.max(1, state.dailyStreak)
      : state.lastDailyBonusDate === yesterdayStr
        ? state.dailyStreak
        : 0;
  const nextStreakDay = dailyClaimed
    ? Math.min(7, effectiveStreak)
    : Math.min(7, effectiveStreak + 1);
  const todayReward = getStreakRewardForDay(nextStreakDay);

  const xpNeeded = getAgentXpNeeded(state.agentLevel);
  const nowMs = nowDate.getTime();
  const giftReady = nowMs >= state.nextGiftBoxAt;
  const giftRemainMin = Math.max(0, Math.ceil((state.nextGiftBoxAt - nowMs) / 60000));

  const activeAutoRules = Object.values(state.autoInvestRules).filter((r) => r.enabled);
  const baseYesterdayWorth = Math.max(1, state.yesterdayNetWorth || 50000);
  const worthDelta = netWorth - baseYesterdayWorth;
  const worthGrowthPct = ((netWorth - baseYesterdayWorth) / baseYesterdayWorth) * 100;
  const yesterdayProps = state.yesterdayPropertiesCount ?? 0;
  const todayProps = state.properties.length;
  const propsDelta = todayProps - yesterdayProps;
  const weatherMods = getWeatherModifiers(weatherInfo.condition);
  const WeatherIcon =
    weatherInfo.condition === 'storm'
      ? CloudLightning
      : weatherInfo.condition === 'rain'
        ? CloudRain
        : weatherInfo.condition === 'wind'
          ? Wind
          : Sun;

  const hour = nowDate.getHours();
  const greeting =
    hour < 11 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 19 ? 'Selamat Sore' : 'Selamat Malam';
  const clockFormatted = nowDate.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateFormatted = nowDate.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-4">
      {/* Banner Jam Dunia Nyata & Status Koleksi */}
      <section className="card-3d rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-white">
        <div className="min-w-0">
          <div className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider">
            {greeting}, {state.playerName}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm sm:text-base font-extrabold text-white tabular-nums">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>{clockFormatted}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-blue-200">
              <Calendar className="w-3 h-3 text-blue-300" />
              <span>{dateFormatted}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="card-3d-sub rounded-xl px-3 py-1.5 text-right">
            <div className="text-[9px] text-cyan-200 flex items-center justify-end gap-1">
              <Layers className="w-3 h-3 text-amber-300" />
              <span>Bonus Koleksi Kategori</span>
            </div>
            <div className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">
              +{setBonus.bonusPct}% Sewa ({setBonus.activeSetsCount} Set)
            </div>
          </div>
        </div>
      </section>

      {/* Notifikasi Pasar */}
      {state.marketNotificationsEnabled && marketNotifications.length > 0 && (
        <section className="space-y-1.5">
          {marketNotifications.slice(0, 2).map((notif) => (
            <div
              key={notif.id}
              className="card-3d-sub neon-card rounded-xl text-white px-3 py-2 flex items-center justify-between gap-2 market-notif-neon border-l-4 border-l-cyan-400"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(52,211,153,0.4)]">
                  <Bell className="w-3.5 h-3.5 text-emerald-400" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate">{notif.title}</div>
                  <div className="text-[10px] text-blue-200 truncate">{notif.detail}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismissNotification(notif.id)}
                className="btn-3d text-[10px] font-semibold text-cyan-200 bg-cyan-400/15 rounded-lg py-1 hover:text-white cursor-pointer shrink-0 px-2"
              >
                Tutup
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Ringkasan Kekayaan & Arus Kas 3D */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="card-3d rounded-2xl p-3">
          <div className="text-[10px] font-medium text-blue-200 mb-0.5">Total Kekayaan Bersih</div>
          <div className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
            <AnimatedNumber value={netWorth} />
          </div>
          <div className="mt-1 text-[10px] text-cyan-300 font-mono tabular-nums truncate">
            Kas <AnimatedNumber value={state.cash} /> · Aset <AnimatedNumber value={portfolioValue} />
          </div>
        </div>

        <div className="card-3d rounded-2xl p-3">
          <div className="text-[10px] font-medium text-blue-200 mb-0.5 flex items-center justify-between">
            <span>Arus Kas / Hari</span>
            <span className="inline-flex items-center gap-0.5 text-[9px] text-amber-300">
              <WeatherIcon className="w-3 h-3" />
              {weatherMods.label}
            </span>
          </div>
          <div
            className={`font-mono text-base sm:text-lg font-bold tabular-nums flex items-center gap-1 ${
              dailyNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {dailyNet >= 0 ? (
              <ArrowUpRight className="w-4 h-4" />
            ) : (
              <ArrowDownRight className="w-4 h-4" />
            )}
            <span>{formatMoney(dailyNet)}/hr</span>
          </div>
          <div className="mt-1 text-[10px] text-blue-200 font-mono tabular-nums truncate">
            {weatherMods.effectText}
          </div>
        </div>

        <div className="card-3d rounded-2xl p-3">
          <div className="text-[10px] font-medium text-blue-200 mb-0.5">
            Agen Lv.{state.agentLevel} · Properti
          </div>
          <div className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
            {state.properties.length} / {maxSlots}
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-blue-200">
            <span className="font-mono tabular-nums text-amber-300">
              {giftReady ? '3 Kotak Siap!' : `Hadiah ${giftRemainMin}m`}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('buy')}
              className="text-cyan-300 font-bold hover:underline cursor-pointer"
            >
              Peta
            </button>
          </div>
        </div>

        {/* Klaim Hadiah Login Beruntun */}
        <div className="card-3d rounded-2xl border-amber-400/45 p-3 flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-bold text-amber-300 flex items-center justify-between gap-1 mb-0.5">
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-400" />
                <span>Harian Ke-{nextStreakDay}</span>
              </span>
              <Gift className={`w-3.5 h-3.5 ${dailyClaimed ? 'text-slate-500' : 'text-amber-400'}`} />
            </div>
            <div className="font-mono text-[11px] font-bold text-white tabular-nums">
              +{formatMoney(todayReward.cash)} · +{todayReward.coins} Koin · +{todayReward.diamonds}💎
            </div>
          </div>
          <button
            type="button"
            disabled={dailyClaimed}
            onClick={onClaimDailyBonus}
            className={`mt-2 w-full min-h-[32px] rounded-lg font-extrabold text-[10px] transition-all cursor-pointer ${
              dailyClaimed
                ? 'bg-[#162C6E] text-blue-300 cursor-not-allowed'
                : 'btn-3d bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 hover:brightness-105'
            }`}
          >
            {dailyClaimed ? 'Sudah Diklaim' : `Klaim Hari #${nextStreakDay}`}
          </button>
        </div>
      </section>

      {/* Ringkasan Statistik Harian (Pertumbuhan Kekayaan & Perbandingan Properti) */}
      <section className="card-3d rounded-2xl border-cyan-400/35 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Ringkasan Statistik Harian</span>
          </h2>
          <span className="font-mono text-[10px] text-cyan-300">
            Hari Ini vs Kemarin
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Pertumbuhan Total Kekayaan */}
          <div className="card-3d-sub rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-blue-200 font-medium">Pertumbuhan Total Kekayaan</span>
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-mono font-extrabold tabular-nums ${
                  worthGrowthPct >= 0
                    ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                }`}
              >
                {worthGrowthPct >= 0 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                <span>
                  {worthGrowthPct >= 0 ? '+' : ''}
                  {worthGrowthPct.toFixed(1)}%
                </span>
              </span>
            </div>
            <div className="flex items-baseline justify-between font-mono tabular-nums">
              <span className="text-sm font-extrabold text-white">
                {worthDelta >= 0 ? '+' : ''}
                {formatMoney(worthDelta)}
              </span>
              <span className="text-[10px] text-blue-200">
                Kemarin: {formatMoney(baseYesterdayWorth)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#091538] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  worthGrowthPct >= 0
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                    : 'bg-rose-400'
                }`}
                style={{ width: `${Math.min(100, Math.max(8, Math.abs(worthGrowthPct) * 2 + 20))}%` }}
              />
            </div>
          </div>

          {/* Perbandingan Properti Hari Ini vs Kemarin */}
          <div className="card-3d-sub rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-blue-200 font-medium">Properti Dimiliki (Hari Ini vs Kemarin)</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono font-extrabold tabular-nums ${
                  propsDelta > 0
                    ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                    : propsDelta < 0
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      : 'bg-slate-700/60 text-blue-200'
                }`}
              >
                {propsDelta > 0 ? `+${propsDelta} Properti` : propsDelta < 0 ? `${propsDelta}` : 'Stabil'}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono tabular-nums text-xs">
              <div>
                <span className="text-[10px] font-sans text-cyan-300 block">Hari Ini</span>
                <span className="text-sm font-extrabold text-white">{todayProps} Properti</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-sans text-blue-200 block">Kemarin</span>
                <span className="text-sm font-bold text-blue-100">{yesterdayProps} Properti</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <div className="h-1.5 rounded-full bg-[#091538] overflow-hidden">
                <div
                  className="h-full bg-cyan-400 rounded-full"
                  style={{ width: `${Math.min(100, (todayProps / Math.max(1, maxSlots)) * 100)}%` }}
                />
              </div>
              <div className="h-1.5 rounded-full bg-[#091538] overflow-hidden">
                <div
                  className="h-full bg-blue-400/60 rounded-full"
                  style={{ width: `${Math.min(100, (yesterdayProps / Math.max(1, maxSlots)) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kalender Login Beruntun + Tren Properti */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 card-3d rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>Kalender Hadiah Masuk Harian (7 Hari)</span>
              </h2>
              <p className="text-[10px] text-blue-200 mt-0.5">
                Masuk berturut-turut setiap hari untuk hadiah Kas, Koin Emas, dan Berlian lebih besar.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 font-mono text-[10px] font-bold text-amber-300 tabular-nums shrink-0">
              {effectiveStreak} Hari
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {DAILY_STREAK_REWARDS.map((item) => {
              const isClaimed = item.day <= effectiveStreak;
              const isTodayTarget = !dailyClaimed && item.day === nextStreakDay;
              return (
                <div
                  key={item.day}
                  className={`rounded-lg p-1.5 text-center border transition-all ${
                    isClaimed
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : isTodayTarget
                        ? 'bg-amber-400/20 border-amber-400 text-white ring-1 ring-amber-400/40'
                        : 'bg-[#162C6E] border-blue-400/20 text-blue-200'
                  }`}
                >
                  <div className="text-[9px] font-bold">H{item.day}</div>
                  <div className="font-mono text-[9px] font-extrabold text-white mt-0.5 tabular-nums">
                    {formatMoney(item.cash).replace('.00', '')}
                  </div>
                  <div className="font-mono text-[8px] text-fuchsia-300 mt-0.5 tabular-nums inline-flex items-center justify-center gap-0.5">
                    <span>+{item.diamonds}</span>
                    <Gem className="w-2 h-2" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <PropertyTrendPanel state={state} nearbyVenues={discoveredVenues} compact />
        </div>
      </section>

      {/* Target Harian (Tantangan Spesifik Berhadiah Berlian · 24 Jam) */}
      <section className="card-3d rounded-2xl border-cyan-400/40 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
              <Target className="w-4 h-4 text-cyan-400" />
              <span>Target Harian (Bonus Berlian)</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Selesaikan tantangan dalam 24 jam (termasuk Total Saham) untuk bonus Berlian harian.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(() => {
              const nowD = new Date(nowMs);
              const nextMidnight = new Date(
                nowD.getFullYear(),
                nowD.getMonth(),
                nowD.getDate() + 1,
                0,
                0,
                0
              ).getTime();
              const remSec = Math.max(0, Math.floor((nextMidnight - nowMs) / 1000));
              const hrs = Math.floor(remSec / 3600);
              const mins = Math.floor((remSec % 3600) / 60);
              return (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 font-mono text-[9px] font-bold text-cyan-200">
                  Reset {hrs}j {mins}m
                </span>
              );
            })()}
            <span className="font-mono text-[10px] text-fuchsia-300 font-bold">
              {(state.claimedDailyTargetIds ?? []).length}/{DAILY_TARGETS_CATALOG.length} Selesai
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {DAILY_TARGETS_CATALOG.map((dt) => {
            const isSameDay = state.dailyTargetsDate === todayStr;
            const claimed = isSameDay && (state.claimedDailyTargetIds ?? []).includes(dt.id);
            const raw = dt.check(state);
            const current = isSameDay ? raw.current : 0;
            const target = raw.target;
            const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
            const ready = !claimed && current >= target;
            const isShareTarget = dt.id === 'daily_total_shares_50';

            return (
              <div
                key={dt.id}
                className={`card-3d-sub neon-card rounded-xl p-3 flex flex-col justify-between gap-2 ${
                  isShareTarget ? 'border-amber-400/45 bg-gradient-to-b from-[#162C6E] to-[#0D1E54]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-extrabold text-white truncate">
                      {dt.title}
                    </span>
                    <span className="font-mono text-[9px] text-fuchsia-300 font-bold shrink-0 inline-flex items-center gap-0.5">
                      +{dt.rewardDiamonds}
                      <Gem className="w-2.5 h-2.5" />
                    </span>
                  </div>
                  <p className="text-[10px] text-blue-200 mt-0.5 leading-snug">{dt.description}</p>

                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#091538] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        isShareTarget
                          ? 'bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400'
                          : 'bg-gradient-to-r from-cyan-400 to-fuchsia-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-cyan-200 tabular-nums">
                    <span>
                      {dt.id === 'daily_rent_500k'
                        ? `${formatMoney(current)} / ${formatMoney(target)}`
                        : isShareTarget
                          ? `${current.toFixed(0)}% / ${target}% Saham`
                          : `${current} / ${target}`}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  {(dt.rewardCash > 0 || dt.rewardCoins > 0) && (
                    <div className="text-[9px] font-mono text-emerald-300 mt-0.5">
                      Bonus: {dt.rewardCash > 0 ? `+${formatMoney(dt.rewardCash)}` : `+${dt.rewardCoins} Koin`}
                    </div>
                  )}
                </div>

                {claimed ? (
                  <span className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Berlian Diklaim</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimDailyTarget(dt.id)}
                    className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                      ready
                        ? 'btn-3d bg-gradient-to-r from-fuchsia-400 to-cyan-400 text-slate-950'
                        : 'bg-[#0D1E54] text-blue-300/60 border border-blue-400/20 cursor-not-allowed'
                    }`}
                  >
                    {ready ? `Klaim +${dt.rewardDiamonds} Berlian` : `Progres ${pct}%`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Event Aktif & Pembuka Foto 3D / Bingkai */}
      <section className="card-3d rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Event Kerajaan & Pembuka Wajah 3D / Bingkai</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Selesaikan misi event untuk membuka foto profil 3D eksklusif dan bingkai elit.
            </p>
          </div>
          <span className="font-mono text-[10px] text-amber-300 font-bold shrink-0">
            {state.claimedEventIds.length}/{EVENTS_CATALOG.length} Selesai
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {EVENTS_CATALOG.map((ev) => {
            const claimed = state.claimedEventIds.includes(ev.id);
            const { current, target } = ev.check(state);
            const ready = !claimed && current >= target;
            return (
              <div
                key={ev.id}
                className="card-3d-sub rounded-xl p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-extrabold text-white truncate">
                      {ev.title}
                    </span>
                    <span className="font-mono text-[9px] text-cyan-300 shrink-0">
                      {current}/{target}
                    </span>
                  </div>
                  <p className="text-[10px] text-blue-200 mt-0.5 leading-snug">{ev.description}</p>
                  <div className="mt-1.5 text-[9px] font-bold text-amber-300">
                    Buka: {ev.unlockLabel}
                  </div>
                  <div className="font-mono text-[9px] text-emerald-300 mt-0.5">
                    +{formatMoney(ev.rewardCash)} · +{ev.rewardCoins} Koin · +{ev.rewardDiamonds}💎
                  </div>
                </div>

                {claimed ? (
                  <span className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Event Selesai</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimEvent(ev.id)}
                    className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                      ready
                        ? 'btn-3d bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950'
                        : 'bg-[#0D1E54] text-blue-300/60 border border-blue-400/20 cursor-not-allowed'
                    }`}
                  >
                    {ready ? 'Klaim Hadiah Event' : `Progres ${current}/${target}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Event Properti Acak Berwaktu */}
      <section className="card-3d rounded-2xl border-emerald-400/40 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Event Properti Acak Berwaktu</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Beli properti sesuai misi acak sebelum timer habis untuk meraih Kas, Koin, Berlian, dan Kartu Saham!
            </p>
          </div>
          {state.timedRandomEvent && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#091538] border border-cyan-400/35 font-mono text-[10px] font-bold text-cyan-300 tabular-nums shrink-0">
              <Timer className="w-3 h-3 text-amber-300" />
              <span>
                {state.timedRandomEvent.completed
                  ? 'Target Tercapai!'
                  : nowMs < state.timedRandomEvent.expiresAt
                    ? formatCountdown(Math.ceil((state.timedRandomEvent.expiresAt - nowMs) / 1000))
                    : 'Waktu Habis'}
              </span>
            </span>
          )}
        </div>

        {state.timedRandomEvent ? (
          (() => {
            const ev = state.timedRandomEvent;
            const expired = !ev.completed && nowMs >= ev.expiresAt;
            return (
              <div className="card-3d-sub rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-white">{ev.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[9px] font-bold text-amber-200">
                      Target: {ev.targetCategoryLabel}
                    </span>
                  </div>
                  <p className="text-[10px] text-blue-200 leading-snug">{ev.description}</p>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold pt-0.5">
                    <span className="text-emerald-300">+{formatMoney(ev.rewardCash)}</span>
                    <span className="text-amber-300">+{ev.rewardCoins} Koin</span>
                    <span className="text-fuchsia-300">+{ev.rewardDiamonds} 💎</span>
                    <span className="inline-flex items-center gap-1 text-cyan-300">
                      <PieShareIcon className="w-3 h-3" />+{ev.rewardShareCards} Kartu Saham
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {ev.claimed ? (
                    <button
                      type="button"
                      onClick={onRefreshTimedEvent}
                      className="btn-3d px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-[11px] font-extrabold hover:bg-cyan-300 cursor-pointer"
                    >
                      Mulai Event Acak Baru
                    </button>
                  ) : ev.completed ? (
                    <button
                      type="button"
                      onClick={onClaimTimedEvent}
                      className="btn-3d px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 text-[11px] font-extrabold hover:brightness-105 cursor-pointer"
                    >
                      Klaim Hadiah Event
                    </button>
                  ) : expired ? (
                    <button
                      type="button"
                      onClick={onRefreshTimedEvent}
                      className="btn-3d px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-extrabold hover:bg-amber-300 cursor-pointer"
                    >
                      Ulangi Event Baru
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('buy')}
                      className="btn-3d px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-400 text-slate-950 text-[11px] font-extrabold hover:brightness-105 cursor-pointer"
                    >
                      Buka Peta Properti
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="card-3d-sub rounded-xl p-3 flex items-center justify-between gap-2">
            <span className="text-[11px] text-blue-200">
              Belum ada misi kilat aktif saat ini.
            </span>
            <button
              type="button"
              onClick={onRefreshTimedEvent}
              className="btn-3d px-3.5 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
            >
              Mulai Event Acak Baru
            </button>
          </div>
        )}
      </section>

      {/* Bank & Penukaran Berlian */}
      <section className="card-3d rounded-2xl border-fuchsia-400/35 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-fuchsia-400" />
              <span>Bank Kerajaan & Penukaran Berlian</span>
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Tukarkan Berlian untuk modal Kas instan, Koin Emas, atau Kartu Saham (Cetak +10% saham properti penuh).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <span className="px-2 py-1 rounded-lg bg-[#091538] border border-emerald-400/35 font-mono text-[10px] font-bold text-emerald-300">
              Kurs: {formatMoney(getDynamicDiamondCashRate().ratePerDiamond)}/💎
            </span>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-display text-[10px] font-extrabold hover:bg-cyan-300 cursor-pointer"
            >
              Buka Toko
            </button>
            <span className="px-2 py-1 rounded-lg bg-[#091538] border border-cyan-400/35 font-mono text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1">
              <PieShareIcon className="w-3.5 h-3.5" />
              <span>{state.shareCards ?? 0} Kartu</span>
            </span>
            <span className="font-mono text-xs font-bold text-fuchsia-300 inline-flex items-center gap-1">
              <Gem className="w-3.5 h-3.5" />
              <span>{state.diamonds}</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {BANK_EXCHANGE_PACKS.map((pack) => {
            const canAfford = state.diamonds >= pack.diamondCost;
            return (
              <div
                key={pack.id}
                className="card-3d-sub rounded-xl p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white truncate">{pack.label}</div>
                  <div className="font-mono text-[10px] text-emerald-300 font-bold tabular-nums">
                    {pack.cashGain > 0
                      ? `+${formatMoney(pack.cashGain)}`
                      : pack.coinsGain > 0
                        ? `+${pack.coinsGain} Koin`
                        : `+${pack.shareCardsGain ?? 0} Kartu Saham`}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onExchangeDiamonds(pack.id)}
                  className="btn-3d px-2.5 py-1.5 rounded-lg bg-fuchsia-500 text-white font-mono text-[10px] font-extrabold hover:bg-fuchsia-400 disabled:bg-slate-700 disabled:text-slate-400 cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  <span>{pack.diamondCost}</span>
                  <Gem className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kolom Kiri: Agen, Investasi Otomatis, Penawaran & Misi | Kanan: Riwayat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          <section className="card-3d rounded-2xl border-cyan-400/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 mb-0.5">
                <Sparkles className="w-3 h-3" />
                <span>
                  Agen Lv.{state.agentLevel} ({state.agentXp}/{xpNeeded} XP)
                  {state.agentSkillPoints > 0 ? ` · ${state.agentSkillPoints} Poin Skill` : ''}
                </span>
              </div>
              <h2 className="font-display text-xs sm:text-sm font-bold text-white">
                {giftReady
                  ? '3 Kotak Hadiah Menunggu Kedatangan Agen!'
                  : 'Jelajahi Peta Penuh & Buru Ikon Bintang 5'}
              </h2>
              <p className="text-[10px] text-blue-200 mt-0.5">
                Ikon Anda mengikuti GPS nyata; Agen bergerak terpisah menuju kota atau daratan mana pun.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('buy')}
              className="btn-3d inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 font-extrabold text-xs hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Buka Peta</span>
            </button>
          </section>

          {activeAutoRules.length > 0 && (
            <section className="card-3d rounded-2xl p-3.5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Investasi Otomatis Aktif</span>
                </h2>
                <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                  {activeAutoRules.length} Properti
                </span>
              </div>
              <div className="divide-y divide-blue-400/20">
                {activeAutoRules.map((rule) => (
                  <div
                    key={rule.placeId}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-white truncate">{rule.name}</div>
                      <div className="font-mono text-[10px] text-blue-200 tabular-nums">
                        Beli {rule.shareStepPercent}% saat Kas ≥ {formatMoney(rule.cashThreshold)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDisableAutoInvest(rule.placeId)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold hover:bg-rose-500/30 cursor-pointer shrink-0"
                    >
                      Matikan
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(state.incomingShareOffers ?? []).length > 0 && (
            <section className="card-3d rounded-2xl border-cyan-400/45 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Tawaran Saham dari Pemain Lain</span>
                </h2>
                <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                  {state.incomingShareOffers.length} Tawaran
                </span>
              </div>
              <div className="divide-y divide-blue-400/20">
                {state.incomingShareOffers.map((offer) => {
                  const remSec = Math.max(0, Math.ceil((offer.expiresAt - nowMs) / 1000));
                  return (
                    <div
                      key={offer.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-semibold text-xs text-white">
                          {offer.propertyName} ({offer.sharePercent.toFixed(1)}%)
                        </div>
                        <div className="text-[10px] text-cyan-200 font-mono tabular-nums mt-0.5">
                          {offer.fromPlayerName} menawar{' '}
                          <strong className="text-emerald-300">{formatMoney(offer.offerAmount)}</strong> ·{' '}
                          {formatCountdown(remSec)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRespondPlayerShareOffer(offer.id, true)}
                          className="btn-3d px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:bg-emerald-300 cursor-pointer"
                        >
                          Terima & Jual
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondPlayerShareOffer(offer.id, false)}
                          className="px-3 py-1.5 rounded-lg border border-blue-400/30 text-blue-200 text-[10px] font-semibold hover:bg-white/5 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {state.buyoutOffers.length > 0 && (
            <section className="card-3d rounded-2xl border-amber-400/40 p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-amber-400" />
                  <span>Penawaran Ambil Alih Masuk</span>
                </h2>
                <span className="font-mono text-[10px] text-amber-300 tabular-nums">
                  {state.buyoutOffers.length} Menunggu
                </span>
              </div>
              <div className="divide-y divide-blue-400/20">
                {state.buyoutOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-xs text-white">{offer.propertyName}</div>
                      <div className="text-[10px] text-blue-200 font-mono tabular-nums mt-0.5">
                        {offer.buyerName} menawar {formatMoney(offer.offerAmount)} ({offer.sharePercent.toFixed(0)}%) · {offer.expiresInSec}d
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondBuyout(offer.id, true)}
                        className="btn-3d px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:bg-emerald-300 cursor-pointer"
                      >
                        Terima
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondBuyout(offer.id, false)}
                        className="px-3 py-1.5 rounded-lg border border-blue-400/30 text-blue-200 text-[10px] font-semibold hover:bg-white/5 cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Misi Kerajaan */}
          <section className="card-3d rounded-2xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Misi Tuan Tanah</span>
              </h2>
              <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                {state.claimedTaskIds.length}/{TYCOON_TASKS.length} Selesai
              </span>
            </div>
            <div className="divide-y divide-blue-400/20">
              {TYCOON_TASKS.map((task) => {
                const claimed = state.claimedTaskIds.includes(task.id);
                const { current, target } = task.check(state);
                const ready = !claimed && current >= target;
                return (
                  <div
                    key={task.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-xs text-white">{task.title}</span>
                        <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                          {current}/{target}
                        </span>
                      </div>
                      <p className="text-[10px] text-blue-200 mt-0.5">{task.description}</p>
                      <div className="font-mono text-[10px] text-emerald-400 font-semibold mt-0.5 tabular-nums">
                        {formatMoney(task.rewardCash)} · {task.rewardCoins} Koin
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Diklaim
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimTask(task.id)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold shrink-0 cursor-pointer ${
                          ready
                            ? 'btn-3d bg-amber-400 text-slate-950 hover:bg-amber-300'
                            : 'bg-[#162C6E] text-blue-300/60 cursor-not-allowed'
                        }`}
                      >
                        Klaim
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Riwayat Sewa & Transaksi */}
        <section className="lg:col-span-5 card-3d rounded-2xl p-3.5 flex flex-col max-h-[540px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xs sm:text-sm font-bold text-white">
              Riwayat Sewa & Transaksi
            </h2>
            <span className="font-mono text-[10px] text-emerald-400 font-semibold tabular-nums">
              Total Sewa <AnimatedNumber value={state.totalRentCollected} />
            </span>
          </div>

          <div className="overflow-y-auto divide-y divide-blue-400/15 pr-1 flex-1">
            {state.activities.map((item, idx) => {
              const isRecent = idx === 0 && nowMs - item.timestamp < 5000;
              return (
                <div
                  key={item.id}
                  className={`py-2 first:pt-0 flex items-start justify-between gap-2 transition-colors rounded-lg ${
                    isRecent ? 'animate-sheet-up bg-emerald-500/15 px-2 -mx-2' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white truncate">{item.title}</div>
                    <p className="text-[10px] text-blue-200 mt-0.5 leading-snug">{item.detail}</p>
                    <div className="font-mono text-[9px] text-blue-300/70 mt-0.5">
                      {new Date(item.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[10px] font-bold tabular-nums">
                    {item.amountDelta !== undefined && item.amountDelta !== 0 && (
                      <div
                        className={`px-1.5 py-0.5 rounded ${
                          item.amountDelta > 0
                            ? 'text-emerald-300 bg-emerald-500/20'
                            : 'text-rose-300 bg-rose-500/20'
                        }`}
                      >
                        <AnimatedNumber
                          value={item.amountDelta}
                          formatter={(v) => `${v > 0 ? '+' : ''}${formatMoney(v)}`}
                        />
                      </div>
                    )}
                    {item.coinsDelta !== undefined && item.coinsDelta !== 0 && (
                      <div className="text-amber-300 flex items-center justify-end gap-0.5 mt-0.5">
                        <Coins className="w-2.5 h-2.5" />
                        <span>
                          {item.coinsDelta > 0 ? '+' : ''}
                          {item.coinsDelta}
                        </span>
                      </div>
                    )}
                    {item.diamondsDelta !== undefined && item.diamondsDelta !== 0 && (
                      <div className="text-fuchsia-300 flex items-center justify-end gap-0.5 mt-0.5">
                        <Gem className="w-2.5 h-2.5" />
                        <span>
                          {item.diamondsDelta > 0 ? '+' : ''}
                          {item.diamondsDelta}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
