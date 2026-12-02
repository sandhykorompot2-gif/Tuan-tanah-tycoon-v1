import {
  ArrowUpCircle,
  ArrowUpDown,
  BarChart3,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  ExternalLink,
  Filter,
  Flame,
  Gavel,
  HandCoins,
  Handshake,
  Home,
  Repeat,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getAvatarById } from '../tycoon/avatars';
import {
  AMENITIES_CATALOG,
  buildVenueShareholders,
  formatCountdown,
  formatMoney,
  getAgentNegotiatorDiscount,
  getAmenityUpgradeCost,
  getBankSellTaxRate,
  getMaxPropertySlots,
  getPortfolioCashflowBreakdown,
  getPortfolioSetBonus,
  getPropertyDailyRentEstimate,
  getPropertyDailyUpkeep,
  getPropertyEffectiveValuation,
  getPropertyOverallLevel,
  getPropertyOwnedCardsCount,
  getPropertyStakeValue,
  getPropertyTotalCards,
  getRentComboMultiplier,
  getTerritoryShareCardCost,
  isVipActive,
} from '../tycoon/economy';
import {
  AmenityId,
  AutoInvestRule,
  OwnedProperty,
  SharedShareholder,
  TycoonState,
  TycoonTab,
} from '../tycoon/types';
import { AnimatedNumber } from './AnimatedNumber';
import {
  HexPropertyBadge,
  PieShareIcon,
  PropertyHeroArt,
  SharePrinterCardVisual,
} from './LandlordPropertyVisuals';
import { PropertyComparisonModal } from './PropertyComparisonModal';

interface PortfolioViewProps {
  state: TycoonState;
  propertyHolders: Record<string, SharedShareholder[]>;
  weatherRentMultiplier: number;
  onNavigate: (tab: TycoonTab) => void;
  onSpeedUpPaperwork: (placeId: string) => void;
  onUpgradeAmenity: (placeId: string, amenityId: AmenityId, origin?: { x: number; y: number }) => void;
  onQuickBuyPercent: (prop: OwnedProperty, sharePercent: number) => void;
  onQuickSellPercent: (placeId: string, sharePercent: number) => void;
  onPrintShareCard: (prop: OwnedProperty) => void;
  onMakeShareOffer: (
    prop: OwnedProperty,
    targetOwnerId: string,
    targetOwnerName: string,
    isOnlinePlayer: boolean,
    sharePercent: number,
    offerAmount: number
  ) => { ok: boolean; message: string };
  onToggleAutoInvest: (rule: Omit<AutoInvestRule, 'enabled'>, enabled: boolean) => void;
  onSellToBank: (placeId: string) => void;
  onListOnMarketplace: (placeId: string) => void;
  onCollectRentDrop?: (dropId: string, origin?: { x: number; y: number }) => void;
}

type PortfolioSort = 'value' | 'rent' | 'level' | 'cards';
type PortfolioFilter = 'all' | 'ready' | 'rare_territory' | 'processing';

export function PortfolioView({
  state,
  propertyHolders,
  weatherRentMultiplier,
  onNavigate,
  onSpeedUpPaperwork,
  onUpgradeAmenity,
  onQuickBuyPercent,
  onQuickSellPercent,
  onPrintShareCard,
  onMakeShareOffer,
  onToggleAutoInvest,
  onSellToBank,
  onListOnMarketplace,
  onCollectRentDrop,
}: PortfolioViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [sortBy, setSortBy] = useState<PortfolioSort>('value');
  const [filterBy, setFilterBy] = useState<PortfolioFilter>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const selectedProp = state.properties.find((p) => p.placeId === selectedId) ?? null;

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const setBonus = getPortfolioSetBonus(state.properties);
  const totalStakeValue = state.properties.reduce(
    (sum, p) => sum + getPropertyStakeValue(p),
    0
  );
  const totalDailyRent = state.properties
    .filter((p) => p.paperworkRemainingSec <= 0)
    .reduce(
      (sum, p) =>
        sum +
        getPropertyDailyRentEstimate(
          p,
          state.skills,
          state.agentSkills,
          weatherRentMultiplier,
          setBonus.bonusMultiplier,
          isVipActive(state)
        ),
      0
    );
  const totalDailyUpkeep = state.properties.reduce(
    (sum, p) => sum + getPropertyDailyUpkeep(p, state.skills),
    0
  );
  const maxSlots = getMaxPropertySlots(state.skills);
  const sellTaxRate = getBankSellTaxRate(state.skills);
  const cashflow = getPortfolioCashflowBreakdown(state, weatherRentMultiplier);

  const displayedProps = useMemo(() => {
    const filtered = state.properties.filter((p) => {
      if (filterBy === 'ready') return p.paperworkRemainingSec <= 0;
      if (filterBy === 'processing') return p.paperworkRemainingSec > 0;
      if (filterBy === 'rare_territory') {
        return Boolean(p.isRare || p.isLegendary || p.territoryTier);
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'rent') {
        const ra = getPropertyDailyRentEstimate(
          a,
          state.skills,
          state.agentSkills,
          weatherRentMultiplier,
          setBonus.bonusMultiplier,
          isVipActive(state)
        );
        const rb = getPropertyDailyRentEstimate(
          b,
          state.skills,
          state.agentSkills,
          weatherRentMultiplier,
          setBonus.bonusMultiplier,
          isVipActive(state)
        );
        return rb - ra;
      }
      if (sortBy === 'level') {
        return getPropertyOverallLevel(b) - getPropertyOverallLevel(a);
      }
      if (sortBy === 'cards') {
        return b.ownedPercent - a.ownedPercent;
      }
      return getPropertyStakeValue(b) - getPropertyStakeValue(a);
    });
  }, [
    state.properties,
    state.skills,
    state.agentSkills,
    filterBy,
    sortBy,
    weatherRentMultiplier,
    setBonus.bonusMultiplier,
  ]);

  const sortLabels: Record<PortfolioSort, string> = {
    value: 'Nilai',
    rent: 'Sewa/Hari',
    level: 'Level',
    cards: 'Kartu',
  };
  const filterLabels: Record<PortfolioFilter, string> = {
    all: 'Semua',
    ready: 'Aktif',
    rare_territory: 'Langka/Wilayah',
    processing: 'Berkas',
  };
  const cycleSort = () => {
    const order: PortfolioSort[] = ['value', 'rent', 'level', 'cards'];
    setSortBy(order[(order.indexOf(sortBy) + 1) % order.length]);
  };
  const cycleFilter = () => {
    const order: PortfolioFilter[] = ['all', 'ready', 'rare_territory', 'processing'];
    setFilterBy(order[(order.indexOf(filterBy) + 1) % order.length]);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-4">
      {/* Compact Portfolio Summary Strip */}
      <div className="card-3d rounded-2xl p-3.5 space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
          <div>
            <div className="font-sans text-[10px] text-blue-200">Ekuitas Portofolio</div>
            <div className="text-sm sm:text-base font-bold text-white mt-0.5">
              <AnimatedNumber value={totalStakeValue} />
            </div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-blue-200">Slot · Bonus Koleksi</div>
            <div className="text-sm sm:text-base font-bold text-cyan-300 mt-0.5">
              {state.properties.length}/{maxSlots}{' '}
              <span className="text-[11px] text-amber-300">(+{setBonus.bonusPct}%)</span>
            </div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-blue-200">Sewa Kotor / Hari</div>
            <div className="text-sm sm:text-base font-bold text-emerald-400 mt-0.5">
              +{formatMoney(totalDailyRent)}
            </div>
          </div>
          <div>
            <div className="font-sans text-[10px] text-blue-200">Perawatan / Hari</div>
            <div className="text-sm sm:text-base font-bold text-rose-400 mt-0.5">
              -{formatMoney(totalDailyUpkeep)}
            </div>
          </div>
        </div>

        {/* Estimasi Pendapatan Harian & Proyeksi Arus Kas */}
        <div className="card-3d-sub rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Estimasi Pendapatan Harian & Arus Kas</span>
            </div>
            <div className="flex items-center gap-1.5 text-[9px] font-mono">
              {cashflow.feverActive && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold animate-pulse">
                  <Flame className="w-2.5 h-2.5" />
                  FEVER 2X
                </span>
              )}
              <span className="px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/30 text-cyan-200">
                {cashflow.totalAmenitiesInstalled} Upgrade Fasilitas
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono tabular-nums">
            <div className="rounded-lg bg-[#091538]/80 px-2.5 py-1.5 border border-blue-400/15">
              <div className="font-sans text-[9px] text-blue-200">Sewa Dasar</div>
              <div className="font-bold text-white mt-0.5">
                +{formatMoney(cashflow.baseDailyRent)}
              </div>
            </div>
            <div className="rounded-lg bg-[#091538]/80 px-2.5 py-1.5 border border-emerald-400/25">
              <div className="font-sans text-[9px] text-emerald-200">Bonus Amenities</div>
              <div className="font-bold text-emerald-300 mt-0.5">
                +{formatMoney(cashflow.amenitiesBonusDaily)}
              </div>
            </div>
            <div className="rounded-lg bg-[#091538]/80 px-2.5 py-1.5 border border-cyan-400/25">
              <div className="font-sans text-[9px] text-cyan-200">
                Bonus Skill/Set/Cuaca
              </div>
              <div className="font-bold text-cyan-300 mt-0.5">
                {cashflow.multiplierBonusDaily >= 0 ? '+' : ''}
                {formatMoney(cashflow.multiplierBonusDaily)} ({cashflow.combinedMultiplierPct >= 0 ? '+' : ''}
                {cashflow.combinedMultiplierPct}%)
              </div>
            </div>
            <div className="rounded-lg bg-[#091538]/80 px-2.5 py-1.5 border border-amber-400/35">
              <div className="font-sans text-[9px] text-amber-200">Proyeksi Laba Bersih</div>
              <div
                className={`font-extrabold mt-0.5 ${
                  cashflow.netDailyCashflow >= 0 ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {cashflow.netDailyCashflow >= 0 ? '+' : ''}
                {formatMoney(cashflow.netDailyCashflow)}/hr
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums pt-1 border-t border-blue-400/15 text-blue-200">
            <span>
              Per Jam: <strong className="text-white">{formatMoney(cashflow.hourlyNet)}</strong> · 7 Hari:{' '}
              <strong className="text-emerald-300">{formatMoney(cashflow.weeklyNet)}</strong>
            </span>
            <span>
              Set +{cashflow.setBonusPct}% · Cuaca {cashflow.weatherPct >= 0 ? '+' : ''}
              {cashflow.weatherPct}%
              {cashflow.processingCount > 0 ? ` · ${cashflow.processingCount} berkas diproses` : ''}
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-blue-400/20 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] text-blue-200">
            Tingkatkan fasilitas properti hingga <span className="text-amber-300 font-bold">Level 5</span> atau kumpulkan set kategori untuk bonus sewa!
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 text-[10px] font-extrabold hover:brightness-105 cursor-pointer shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Bandingkan Properti</span>
          </button>
        </div>
      </div>

      {/* Daftar Properti Gaya Landlord Go (Gambar #1) */}
      {state.properties.length === 0 ? (
        <div className="bg-[#0D1E54] rounded-2xl border border-blue-400/25 p-7 text-center">
          <Building2 className="w-8 h-8 text-cyan-400/60 mx-auto mb-2.5" />
          <h2 className="font-display text-sm font-bold text-white">
            Portofolio Masih Kosong
          </h2>
          <p className="text-xs text-blue-200 max-w-md mx-auto mt-1 mb-4">
            Kirim Agen di Peta ke suatu area atau ikuti lelang di Pasar Global untuk mulai membeli saham properti nyata.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('buy')}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 font-extrabold text-xs hover:brightness-105 cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.4)]"
          >
            Buka Peta Properti
          </button>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden border border-[#2855C7]/60 shadow-[0_12px_32px_rgba(4,12,42,0.7)] bg-[#0A1E5E]">
          {/* Header Status Filter/Urut + Kapasitas Pengacara */}
          <div className="px-3.5 py-2 bg-[#081748] border-b border-[#06123A] flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <span className="font-bold text-cyan-200">
              {displayedProps.length} Properti · Urut: {sortLabels[sortBy]} · Filter: {filterLabels[filterBy]}
            </span>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold hover:bg-emerald-500/25 cursor-pointer"
              >
                <Briefcase className="w-3 h-3" />
                <span>
                  Pengacara {cashflow.processingCount}/{state.lawyersCount}
                </span>
              </button>
              <span className="text-amber-300 font-bold">
                Kartu Saham: {state.shareCards ?? 0}
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#071845]">
            {displayedProps.map((prop) => {
              const effectiveVal = getPropertyEffectiveValuation(prop);
              const dailyRent = getPropertyDailyRentEstimate(
                prop,
                state.skills,
                state.agentSkills,
                weatherRentMultiplier,
                setBonus.bonusMultiplier,
                isVipActive(state)
              );
              const isProcessing = prop.paperworkRemainingSec > 0;
              const speedUpCost = Math.max(1, Math.ceil(prop.paperworkRemainingSec / 12));
              const upgradeCount = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
              const propLevel = getPropertyOverallLevel(prop);
              const totalCards =
                prop.totalCards ??
                getPropertyTotalCards(
                  prop.baseValuation,
                  prop.isLegendary,
                  prop.isRare,
                  prop.territoryTier,
                  prop.printedBonusPercent ?? 0
                );
              const ownedCards = getPropertyOwnedCardsCount(prop.ownedPercent, totalCards);
              const upgradedAt = state.recentUpgrades[prop.placeId] || prop.lastUpgradedAt || 0;
              const justUpgraded = upgradedAt > 0 && nowMs - upgradedAt < 25000;
              const readyDrop = (state.pendingRentDrops ?? []).find(
                (d) => d.placeId === prop.placeId && d.expiresAt > nowMs
              );
              const activeCombo = state.rentComboExpiresAt > nowMs ? state.rentComboCount : 0;
              const nextMult = getRentComboMultiplier(activeCombo + 1);

              return (
                <div
                  key={prop.placeId}
                  className={`bg-gradient-to-b ${
                    justUpgraded
                      ? 'from-[#1D4FA8] to-[#12317C] ring-1 ring-inset ring-amber-400/60'
                      : 'from-[#17419C] to-[#0E2B74]'
                  } hover:from-[#1D4EB5] hover:to-[#13358A] transition-colors px-3 py-2.5`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    {/* Kiri: Hex Badge + Level + Bintang + Pie Cards Ratio */}
                    <button
                      type="button"
                      onClick={() => setSelectedId(prop.placeId)}
                      className="flex flex-col items-center shrink-0 cursor-pointer group"
                    >
                      <HexPropertyBadge
                        category={prop.category}
                        isOwned
                        isRare={prop.isRare}
                        isLegendary={prop.isLegendary}
                        starRating={prop.starRating}
                        upgradeLevel={upgradeCount}
                        justUpgraded={justUpgraded}
                        valuation={prop.baseValuation}
                        badgeText={`${propLevel}`}
                        countryCode={prop.countryCode}
                        territoryTier={prop.territoryTier}
                        size="sm"
                      />
                      <div className="mt-1 inline-flex items-center gap-1 font-mono text-[9px] font-bold text-white tabular-nums">
                        <PieShareIcon className="w-3 h-3" />
                        <span>
                          {ownedCards.toLocaleString('id-ID')}/{totalCards.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </button>

                    {/* Tengah: Nama, Wilayah, Nilai Valuasi, Kartu Dimiliki */}
                    <button
                      type="button"
                      onClick={() => setSelectedId(prop.placeId)}
                      className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display text-xs sm:text-sm font-bold text-white truncate">
                          {prop.name}
                        </h3>
                        {justUpgraded && (
                          <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-400 text-slate-950 text-[8px] font-extrabold shrink-0">
                            <ArrowUpCircle className="w-2.5 h-2.5" />
                            NAIK
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-[#8BB6FF] truncate">
                        {prop.regionLabel || prop.category}
                      </div>
                      <div className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-white tabular-nums">
                        <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{formatMoney(effectiveVal)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <Home className="w-3.5 h-3.5 text-sky-100 shrink-0" />
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#081A4B]/90 border border-blue-400/20 font-mono text-[11px] font-extrabold text-emerald-400 tabular-nums">
                          <PieShareIcon className="w-3 h-3" />
                          <span>{ownedCards.toLocaleString('id-ID')}</span>
                          <span className="text-[9px] text-cyan-200">
                            ({prop.ownedPercent.toFixed(0)}%)
                          </span>
                        </span>
                      </div>
                    </button>

                    {/* Kanan: Pendapatan Sewa/Hari + Aksi Cepat */}
                    <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedId(prop.placeId)}
                        className="inline-flex items-center gap-1 font-mono text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums cursor-pointer hover:brightness-110"
                      >
                        <HandCoins className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{formatMoney(dailyRent)}/Hari</span>
                      </button>

                      {isProcessing ? (
                        <button
                          type="button"
                          disabled={state.coins < speedUpCost}
                          onClick={() => onSpeedUpPaperwork(prop.placeId)}
                          className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono text-[9px] font-extrabold hover:bg-amber-300 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                        >
                          <Clock className="w-2.5 h-2.5" />
                          <span>{formatCountdown(prop.paperworkRemainingSec)} ({speedUpCost} Koin)</span>
                        </button>
                      ) : readyDrop && onCollectRentDrop ? (
                        <button
                          type="button"
                          onClick={(e) =>
                            onCollectRentDrop(readyDrop.id, { x: e.clientX, y: e.clientY })
                          }
                          className="btn-3d px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-mono text-[10px] font-extrabold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3 fill-slate-950" />
                          <span>
                            +{formatMoney(Math.round(readyDrop.baseAmount * nextMult))}
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedId(prop.placeId)}
                            className="px-2.5 py-1 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display text-[10px] font-extrabold tracking-wide shadow hover:brightness-110 cursor-pointer"
                          >
                            KELOLA
                          </button>
                          {prop.googleMapsUri && (
                            <a
                              href={prop.googleMapsUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Lihat ${prop.name} di Google Maps`}
                              className="w-6 h-6 inline-flex items-center justify-center rounded-lg border border-blue-400/30 text-cyan-200 hover:bg-white/10"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tombol Mengambang Sort & Filter Hijau ala Landlord Go (Gambar #1) */}
      {state.properties.length > 0 && (
        <div className="fixed bottom-20 right-3.5 z-30 flex flex-col gap-2">
          <button
            type="button"
            onClick={cycleSort}
            title={`Urutkan: ${sortLabels[sortBy]}`}
            aria-label={`Urutkan portofolio (${sortLabels[sortBy]})`}
            className="w-11 h-11 rounded-xl bg-gradient-to-b from-[#39E65B] to-[#139E35] border-2 border-white/75 text-white shadow-[0_6px_18px_rgba(16,185,129,0.55)] flex flex-col items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-transform"
          >
            <ArrowUpDown className="w-4 h-4 stroke-[2.6]" />
            <span className="text-[7px] font-extrabold leading-none mt-0.5 uppercase">
              {sortLabels[sortBy].slice(0, 5)}
            </span>
          </button>
          <button
            type="button"
            onClick={cycleFilter}
            title={`Filter: ${filterLabels[filterBy]}`}
            aria-label={`Filter portofolio (${filterLabels[filterBy]})`}
            className="w-11 h-11 rounded-xl bg-gradient-to-b from-[#39E65B] to-[#139E35] border-2 border-white/75 text-white shadow-[0_6px_18px_rgba(16,185,129,0.55)] flex flex-col items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-transform"
          >
            <Filter className="w-4 h-4 stroke-[2.6]" />
            <span className="text-[7px] font-extrabold leading-none mt-0.5 uppercase">
              {filterLabels[filterBy].slice(0, 5)}
            </span>
          </button>
        </div>
      )}

      {/* Property Comparison Overlay */}
      {compareOpen && (
        <PropertyComparisonModal
          state={state}
          weatherRentMultiplier={weatherRentMultiplier}
          initialLeftId={selectedId ?? undefined}
          onClose={() => setCompareOpen(false)}
          onSelectManage={(placeId) => setSelectedId(placeId)}
        />
      )}

      {/* Compact Property Detail Drawer */}
      {selectedProp && (
        <PropertyDetailModal
          prop={selectedProp}
          state={state}
          onlineHolders={propertyHolders[selectedProp.placeId] || []}
          sellTaxRate={sellTaxRate}
          justUpgraded={
            (state.recentUpgrades[selectedProp.placeId] || 0) > 0 &&
            nowMs - (state.recentUpgrades[selectedProp.placeId] || 0) < 25000
          }
          onClose={() => setSelectedId(null)}
          onUpgradeAmenity={(amenityId, origin) => onUpgradeAmenity(selectedProp.placeId, amenityId, origin)}
          onQuickBuy10={() => onQuickBuyPercent(selectedProp, 10)}
          onQuickSell10={() => onQuickSellPercent(selectedProp.placeId, 10)}
          onPrintShareCard={() => onPrintShareCard(selectedProp)}
          onMakeShareOffer={(targetOwnerId, targetOwnerName, isOnlinePlayer, sharePercent, offerAmount) =>
            onMakeShareOffer(
              selectedProp,
              targetOwnerId,
              targetOwnerName,
              isOnlinePlayer,
              sharePercent,
              offerAmount
            )
          }
          onToggleAutoInvest={onToggleAutoInvest}
          onSellToBank={() => {
            onSellToBank(selectedProp.placeId);
            setSelectedId(null);
          }}
          onListOnMarketplace={() => {
            onListOnMarketplace(selectedProp.placeId);
            setSelectedId(null);
          }}
        />
      )}
    </div>
  );
}

interface PropertyDetailModalProps {
  prop: OwnedProperty;
  state: TycoonState;
  onlineHolders: SharedShareholder[];
  sellTaxRate: number;
  justUpgraded: boolean;
  onClose: () => void;
  onUpgradeAmenity: (amenityId: AmenityId, origin?: { x: number; y: number }) => void;
  onQuickBuy10: () => void;
  onQuickSell10: () => void;
  onPrintShareCard: () => void;
  onMakeShareOffer: (
    targetOwnerId: string,
    targetOwnerName: string,
    isOnlinePlayer: boolean,
    sharePercent: number,
    offerAmount: number
  ) => { ok: boolean; message: string };
  onToggleAutoInvest: (rule: Omit<AutoInvestRule, 'enabled'>, enabled: boolean) => void;
  onSellToBank: () => void;
  onListOnMarketplace: () => void;
}

function PropertyDetailModal({
  prop,
  state,
  onlineHolders,
  sellTaxRate,
  justUpgraded,
  onClose,
  onUpgradeAmenity,
  onQuickBuy10,
  onQuickSell10,
  onPrintShareCard,
  onMakeShareOffer,
  onToggleAutoInvest,
  onSellToBank,
  onListOnMarketplace,
}: PropertyDetailModalProps) {
  const effectiveVal = getPropertyEffectiveValuation(prop);
  const stakeVal = getPropertyStakeValue(prop);
  const netBankPayout = Math.round(stakeVal * (1 - sellTaxRate));
  const alreadyListed = state.auctions.some(
    (a) => a.placeId === prop.placeId && a.isPlayerListing
  );
  const upgradeCount = Object.values(prop.amenities).reduce((a, b) => a + b, 0);
  const propLevel = getPropertyOverallLevel(prop);
  const totalCards =
    prop.totalCards ??
    getPropertyTotalCards(
      prop.baseValuation,
      prop.isLegendary,
      prop.isRare,
      prop.territoryTier,
      prop.printedBonusPercent ?? 0
    );
  const ownedCards = getPropertyOwnedCardsCount(prop.ownedPercent, totalCards);

  const existingRule = state.autoInvestRules[prop.placeId];
  const [autoThreshold, setAutoThreshold] = useState<number>(
    existingRule?.cashThreshold || Math.max(25000, Math.round(prop.baseValuation * 0.1))
  );
  const autoInvestActive = Boolean(existingRule?.enabled);

  const externalOnlinePct = onlineHolders
    .filter((h) => h.ownerId !== state.playerId)
    .reduce((s, h) => s + h.percent, 0);
  const otherOwnersPct = Math.round(((prop.rivalPercent ?? 0) + externalOnlinePct) * 10) / 10;
  const openAvail = Math.max(
    0,
    Math.round((100 - prop.ownedPercent - otherOwnersPct) * 10) / 10
  );
  const discount = getAgentNegotiatorDiscount(state.agentSkills);
  const buyPct = Math.min(10, openAvail);
  const buy10Cost = Math.round(((prop.baseValuation * buyPct) / 100) * (1 - discount));
  const buy10ShareCards =
    prop.territoryTier && buyPct > 0
      ? getTerritoryShareCardCost(prop.territoryTier, buyPct)
      : 0;
  const sellPct = Math.min(10, prop.ownedPercent);
  const sell10Payout = Math.round(
    ((effectiveVal * sellPct) / 100) * (1 - sellTaxRate)
  );

  const shareholders = buildVenueShareholders({
    placeId: prop.placeId,
    myPlayerId: state.playerId,
    myPlayerName: state.playerName,
    myAvatarId: state.avatarId,
    myOwnedPercent: prop.ownedPercent,
    rivalOwnerName: prop.rivalOwnerName,
    rivalAvatarId: prop.rivalAvatarId,
    rivalPercent: prop.rivalPercent,
    onlineHolders,
  });

  const negotiableHolders = shareholders.filter(
    (sh) => (sh.role === 'rival' || sh.role === 'online') && sh.percent >= 1
  );
  const [offerOpen, setOfferOpen] = useState(false);
  const [selectedHolderId, setSelectedHolderId] = useState<string>(
    negotiableHolders[0]?.id ?? ''
  );
  const activeHolder =
    negotiableHolders.find((h) => h.id === selectedHolderId) ?? negotiableHolders[0] ?? null;
  const maxNegotiablePct = activeHolder ? Math.max(1, Math.floor(activeHolder.percent)) : 1;
  const [offerPct, setOfferPct] = useState<number>(Math.min(10, maxNegotiablePct));
  const clampedOfferPct = Math.max(1, Math.min(maxNegotiablePct, offerPct));
  const baseOfferShareValue = Math.round((effectiveVal * clampedOfferPct) / 100);
  const [offerAmount, setOfferAmount] = useState<number>(Math.round(baseOfferShareValue * 1.25));
  const [offerFeedback, setOfferFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [flashedAmenity, setFlashedAmenity] = useState<AmenityId | null>(null);

  useEffect(() => {
    setOfferAmount(Math.round(((effectiveVal * clampedOfferPct) / 100) * 1.25));
  }, [effectiveVal, clampedOfferPct]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#0D1E54] rounded-t-[24px] sm:rounded-[24px] border border-cyan-400/35 overflow-hidden max-h-[90vh] overflow-y-auto animate-sheet-up shadow-2xl text-white">
        <div className="relative">
          <PropertyHeroArt
            name={prop.name}
            category={prop.category}
            isRare={prop.isRare}
            isLegendary={prop.isLegendary}
            starRating={prop.starRating}
            upgradeLevel={upgradeCount}
            justUpgraded={justUpgraded}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengelola properti"
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-slate-950/65 border border-white/20 text-white hover:bg-slate-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative -mt-5 bg-[#0D1E54] rounded-t-[24px] px-4 pt-1.5 pb-5 space-y-3">
          <div className="flex flex-col items-center -mt-9">
            <HexPropertyBadge
              category={prop.category}
              isOwned
              isRare={prop.isRare}
              isLegendary={prop.isLegendary}
              starRating={prop.starRating}
              upgradeLevel={upgradeCount}
              justUpgraded={justUpgraded}
              valuation={prop.baseValuation}
              badgeText={`${propLevel}`}
              countryCode={prop.countryCode}
              territoryTier={prop.territoryTier}
              size="lg"
            />
          </div>

          <div className="text-center">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-white">
              {prop.name}
            </h3>
            <div className="font-mono text-[10px] text-cyan-300 mt-0.5 tabular-nums flex items-center justify-center gap-2 flex-wrap">
              <span>Lv.{propLevel}/5 · Nilai {formatMoney(effectiveVal)}</span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <PieShareIcon className="w-3 h-3" />
                {ownedCards.toLocaleString('id-ID')}/{totalCards.toLocaleString('id-ID')} ({prop.ownedPercent.toFixed(0)}%)
              </span>
            </div>
          </div>

          {/* Pintasan Kelola Saham */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={buyPct <= 0 || state.cash < buy10Cost || (state.shareCards ?? 0) < buy10ShareCards}
              onClick={onQuickBuy10}
              className="min-h-[36px] px-2.5 rounded-xl bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 text-[10px] font-extrabold hover:brightness-105 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 cursor-pointer"
            >
              {buyPct > 0
                ? `Beli ${buyPct.toFixed(0)}% (${formatMoney(buy10Cost)}${
                    buy10ShareCards > 0 ? `+${buy10ShareCards.toLocaleString('id-ID')} Kartu` : ''
                  })`
                : 'Saham 100% Terbeli'}
            </button>
            <button
              type="button"
              disabled={prop.ownedPercent <= 0}
              onClick={onQuickSell10}
              className="min-h-[36px] px-2.5 rounded-xl border border-rose-400/50 bg-rose-500/20 text-rose-200 text-[10px] font-bold hover:bg-rose-500/30 disabled:opacity-40 cursor-pointer"
            >
              Jual {sellPct.toFixed(0)}% (+{formatMoney(sell10Payout)})
            </button>
          </div>

          {/* Cetak Tambahan Kartu Saham hanya jika tidak ada pemain/rival lain yang memegang saham */}
          {openAvail < 1 && otherOwnersPct === 0 && (
            <SharePrinterCardVisual
              shareCardsCount={state.shareCards ?? 0}
              totalPropertyCards={totalCards}
              propertyName={prop.name}
              onPrint={onPrintShareCard}
            />
          )}

          {/* Tawar Saham ke Pemilik Lain (jika masih ada porsi saham milik rival/pemain online) */}
          {negotiableHolders.length > 0 && activeHolder && (
            <div className="rounded-xl bg-[#162C6E] border border-amber-400/35 p-2.5 space-y-2">
              <button
                type="button"
                onClick={() => setOfferOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Tawar Saham ke Pemilik ({negotiableHolders.length})</span>
                </span>
                {offerOpen ? (
                  <ChevronUp className="w-4 h-4 text-amber-300" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-amber-300" />
                )}
              </button>

              {offerOpen && (
                <div className="pt-1.5 border-t border-blue-400/20 space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {negotiableHolders.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setSelectedHolderId(h.id);
                          setOfferPct(Math.min(10, Math.max(1, Math.floor(h.percent))));
                          setOfferFeedback(null);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer border ${
                          activeHolder.id === h.id
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-[#0D1E54] text-blue-100 border-blue-400/25'
                        }`}
                      >
                        {h.name} ({h.percent.toFixed(0)}%)
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-blue-200">Porsi Ditawar</span>
                      <span className="font-mono font-bold text-white">
                        {clampedOfferPct}% / {maxNegotiablePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={maxNegotiablePct}
                      value={clampedOfferPct}
                      onChange={(e) => setOfferPct(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer h-1.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-blue-200">Harga Tawaranmu</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {formatMoney(offerAmount)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-[9px] font-mono">
                      {[1.0, 1.2, 1.35, 1.5].map((mult) => {
                        const preset = Math.round(baseOfferShareValue * mult);
                        return (
                          <button
                            key={mult}
                            type="button"
                            onClick={() => setOfferAmount(preset)}
                            className={`py-1 rounded border font-bold cursor-pointer ${
                              offerAmount === preset
                                ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                : 'bg-[#0D1E54] text-blue-100 border-blue-400/25'
                            }`}
                          >
                            {mult.toFixed(2).replace('.00', '')}x
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={offerAmount}
                      onChange={(e) => setOfferAmount(Math.max(1, Number(e.target.value)))}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#091538] border border-blue-400/30 font-mono text-xs text-white"
                    />
                  </div>

                  {offerFeedback && (
                    <div
                      className={`rounded-lg p-2 text-[10px] font-semibold leading-snug ${
                        offerFeedback.ok
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                          : 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                      }`}
                    >
                      {offerFeedback.message}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={state.cash < offerAmount || offerAmount <= 0}
                    onClick={() => {
                      const res = onMakeShareOffer(
                        activeHolder.id,
                        activeHolder.name,
                        activeHolder.role === 'online',
                        clampedOfferPct,
                        offerAmount
                      );
                      setOfferFeedback(res);
                    }}
                    className="btn-3d w-full min-h-[36px] rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 text-[11px] font-extrabold hover:brightness-105 disabled:opacity-40 cursor-pointer"
                  >
                    {state.cash < offerAmount
                      ? `Kas Kurang (${formatMoney(offerAmount)})`
                      : `Kirim Tawaran (${formatMoney(offerAmount)})`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Investasi Otomatis Toggle */}
          <div className="rounded-xl bg-[#162C6E] border border-blue-400/25 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[10px] font-bold text-cyan-200">
                <Repeat className="w-3 h-3 text-cyan-400" />
                <span>Investasi Otomatis (10%)</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleAutoInvest(
                    {
                      placeId: prop.placeId,
                      name: prop.name,
                      category: prop.category,
                      lat: prop.lat,
                      lng: prop.lng,
                      googleMapsUri: prop.googleMapsUri,
                      baseValuation: prop.baseValuation,
                      dailyCheckins: prop.dailyCheckins,
                      rivalPercent: prop.rivalPercent ?? 0,
                      rivalOwnerName: prop.rivalOwnerName,
                      rivalAvatarId: prop.rivalAvatarId,
                      isRare: prop.isRare,
                      isLegendary: prop.isLegendary,
                      starRating: prop.starRating,
                      diamondCostPer10Pct: prop.diamondCostPer10Pct,
                      shareStepPercent: 10,
                      cashThreshold: autoThreshold,
                    },
                    !autoInvestActive
                  )
                }
                className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                  autoInvestActive
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-[#0D1E54] text-blue-200 border border-blue-400/30'
                }`}
              >
                {autoInvestActive ? 'AKTIF' : 'AKTIFKAN'}
              </button>
            </div>
            <div className="flex items-center gap-1 text-[9px]">
              <span className="text-blue-200">Ambang Kas:</span>
              {[25000, 50000, 100000].map((thr) => (
                <button
                  key={thr}
                  type="button"
                  onClick={() => setAutoThreshold(thr)}
                  className={`px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer ${
                    autoThreshold === thr
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-[#0D1E54] text-blue-200'
                  }`}
                >
                  {formatMoney(thr)}
                </button>
              ))}
            </div>
          </div>

          {/* Pemilik Saham */}
          <div className="rounded-xl bg-[#162C6E] border border-blue-400/25 p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-cyan-200 inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-emerald-400" />
                <span>Pemilik Saham</span>
              </span>
              <span className="font-mono text-[10px] text-blue-200 tabular-nums">
                {shareholders.length} Pihak
              </span>
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {shareholders.map((sh) => {
                const av = sh.avatarId ? getAvatarById(sh.avatarId) : null;
                return (
                  <div key={sh.id} className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {av ? (
                        <img
                          src={av.src}
                          alt={sh.name}
                          className="w-4 h-4 rounded-full object-cover border border-cyan-300/60 shrink-0"
                        />
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-[#0D1E54] text-blue-200 flex items-center justify-center text-[9px] font-bold shrink-0">
                          B
                        </div>
                      )}
                      <span className="truncate font-medium text-blue-100">{sh.name}</span>
                    </div>
                    <span className="font-mono font-bold text-white tabular-nums shrink-0">
                      {sh.percent.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tingkatkan Fasilitas Level 1 - 5 */}
          <div>
            <h4 className="font-display text-xs font-bold text-white flex items-center gap-1 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Tingkatkan Fasilitas s/d Lv.5 (+18% Sewa)</span>
            </h4>
            <div className="space-y-1.5">
              {AMENITIES_CATALOG.map((am) => {
                const lvl = prop.amenities[am.id] ?? 0;
                const maxed = lvl >= am.maxLevel;
                const cost = getAmenityUpgradeCost(prop, am.id);
                const canBuy = !maxed && state.cash >= cost;

                const isFlashing = flashedAmenity === am.id;
                return (
                  <div
                    key={am.id}
                    className={`p-2.5 rounded-xl bg-[#162C6E] border border-blue-400/20 flex items-center justify-between gap-2.5 transition-all ${
                      isFlashing ? 'animate-amenity-flash' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[11px] text-white">{am.name}</span>
                        <span className="font-mono text-[10px] text-cyan-300 tabular-nums">
                          Lv.{lvl}/{am.maxLevel}
                        </span>
                      </div>
                      <p className="text-[10px] text-blue-200/80 truncate">{am.description}</p>
                    </div>

                    {maxed ? (
                      <span className="font-mono text-[10px] font-bold text-emerald-400 shrink-0">
                        Maks
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={(e) => {
                          setFlashedAmenity(am.id);
                          window.setTimeout(() => {
                            setFlashedAmenity((prev) => (prev === am.id ? null : prev));
                          }, 950);
                          onUpgradeAmenity(am.id, { x: e.clientX, y: e.clientY });
                        }}
                        className="btn-3d px-2.5 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-mono text-[10px] font-extrabold hover:bg-emerald-300 disabled:bg-slate-700 disabled:text-slate-400 cursor-pointer shrink-0 tabular-nums inline-flex items-center gap-1"
                      >
                        <span>{formatMoney(cost)}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Liquidation / Auction Actions */}
          <div className="pt-2 border-t border-blue-400/20 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSellToBank}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-400/45 bg-rose-500/20 text-rose-200 font-bold text-[10px] hover:bg-rose-500/30 cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>
                Jual Semua ({formatMoney(netBankPayout)} · -{Math.round(sellTaxRate * 100)}%)
              </span>
            </button>

            <button
              type="button"
              disabled={alreadyListed || state.coins < 5}
              onClick={onListOnMarketplace}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-[10px] hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>
                {alreadyListed ? 'Terdaftar di Lelang' : 'Lelang di Pasar (5 Koin)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
