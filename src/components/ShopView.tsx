import {
  ArrowLeftRight,
  Briefcase,
  Check,
  Coins,
  Crown,
  Gem,
  Lock,
  Printer,
  Shield,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AVATAR_CATALOG,
  AvatarGender,
  FRAME_CATALOG,
  isAvatarUnlocked,
  isFrameUnlocked,
} from '../tycoon/avatars';
import {
  computeLevelProgress,
  computeNetWorth,
  formatMoney,
  getDynamicDiamondCashRate,
  getLawyerHireCost,
  getVipRemainingLabel,
  isVipActive,
  SHARE_CARD_PACKS,
  VIP_PACKS,
} from '../tycoon/economy';
import { FrameId, TycoonState } from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';

interface ShopViewProps {
  state: TycoonState;
  currentRank: number;
  onBuyShareCardPack: (packId: string) => void;
  onExchangeDiamondDynamic: (diamondsToSpend: number) => void;
  onExchangeDiamondsForCoins: (diamondsToSpend: number, coinsGain: number) => void;
  onHireLawyer: (paymentType: 'cash' | 'diamonds') => void;
  onBuyVipPack: (packId: string) => void;
  onSelectOrBuyFrame: (frameId: FrameId) => void;
  onSelectOrBuyAvatar: (avatarId: string) => void;
}

export function ShopView({
  state,
  currentRank,
  onBuyShareCardPack,
  onExchangeDiamondDynamic,
  onExchangeDiamondsForCoins,
  onHireLawyer,
  onBuyVipPack,
  onSelectOrBuyFrame,
  onSelectOrBuyAvatar,
}: ShopViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [shopTab, setShopTab] = useState<'bursa' | 'frames' | 'avatars'>('bursa');
  const [frameCategory, setFrameCategory] = useState<'all' | 'level' | 'rank' | 'rarity'>('all');
  const [avatarGender, setAvatarGender] = useState<'all' | AvatarGender>('all');

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 2000);
    return () => clearInterval(t);
  }, []);

  const rateInfo = getDynamicDiamondCashRate(nowMs);
  const busyLawyers = state.properties.filter((p) => p.paperworkRemainingSec > 0).length;
  const hireCost = getLawyerHireCost(state.lawyersCount);
  const { level: currentLevel } = computeLevelProgress(computeNetWorth(state));
  const vipActive = isVipActive(state, nowMs);
  const vipRemaining = getVipRemainingLabel(state.vipExpiresAt, nowMs);

  const minSample = Math.min(...rateInfo.cycleSamples);
  const maxSample = Math.max(...rateInfo.cycleSamples);
  const span = Math.max(1, maxSample - minSample);

  const exchangeBundles = [1, 5, 15, 50];

  const filteredFrames =
    frameCategory === 'all'
      ? FRAME_CATALOG
      : FRAME_CATALOG.filter((f) => f.category === frameCategory);

  const filteredAvatars =
    avatarGender === 'all'
      ? AVATAR_CATALOG
      : AVATAR_CATALOG.filter((a) => a.gender === avatarGender);

  // 3D Isometric Bars geometry for Exchange Rate Chart
  const samples = rateInfo.cycleSamples.slice(0, 12);
  const chartW = 280;
  const chartH = 112;
  const baseY = 96;
  const barWidth = 13;
  const dx = 6;
  const dy = -4;
  const stepX = (chartW - 44) / Math.max(1, samples.length - 1);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-4">
      {/* Header Toko + Saldo */}
      <div className="card-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border-cyan-400/35">
        <div>
          <h1 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-cyan-400" />
            <span>Toko, VIP, Bingkai & Wajah 3D</span>
          </h1>
          <p className="text-[11px] text-blue-200 mt-0.5">
            Beli Kartu Saham, tukar Berlian dengan grafik 3D, aktifkan VIP, serta koleksi 32 Bingkai & Wajah 3D.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums flex-wrap">
          {vipActive && (
            <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400/25 to-yellow-500/20 border border-amber-300/60 text-amber-200 font-extrabold inline-flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>VIP · {vipRemaining}</span>
            </div>
          )}
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-fuchsia-400/40 text-fuchsia-200 font-bold inline-flex items-center gap-1.5">
            <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
            <span>{state.diamonds.toLocaleString('id-ID')} 💎</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-cyan-400/40 text-cyan-200 font-bold inline-flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5 text-cyan-400" />
            <span>{(state.shareCards ?? 0).toLocaleString('id-ID')} / ∞ Kartu</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-emerald-400/40 text-emerald-200 font-bold inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Pengacara {busyLawyers}/{state.lawyersCount}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tab Navigasi Toko */}
      <div className="grid grid-cols-3 gap-1.5 bg-[#0A1845] p-1.5 rounded-2xl border border-blue-400/30">
        <button
          type="button"
          onClick={() => setShopTab('bursa')}
          className={`min-h-[44px] px-2 rounded-xl font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            shopTab === 'bursa'
              ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
              : 'text-blue-200 hover:text-white'
          }`}
        >
          <Crown className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Bursa & VIP</span>
        </button>
        <button
          type="button"
          onClick={() => setShopTab('frames')}
          className={`min-h-[44px] px-2 rounded-xl font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            shopTab === 'frames'
              ? 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow'
              : 'text-blue-200 hover:text-white'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Bingkai ({FRAME_CATALOG.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setShopTab('avatars')}
          className={`min-h-[44px] px-2 rounded-xl font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            shopTab === 'avatars'
              ? 'bg-gradient-to-r from-fuchsia-400 to-cyan-300 text-slate-950 shadow'
              : 'text-blue-200 hover:text-white'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Wajah 3D ({AVATAR_CATALOG.length})</span>
        </button>
      </div>

      {shopTab === 'bursa' && (
        <>
          {/* VIP Membership (7 Hari & 30 Hari pakai Berlian) */}
          <section className="card-3d rounded-2xl p-4 border-amber-400/50 bg-gradient-to-br from-[#13296B] via-[#0F215A] to-[#281548] space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 mb-0.5">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Keanggotaan Sultan VIP</span>
                </div>
                <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                  Paket VIP Eksklusif (7 Hari & 30 Hari)
                </h2>
                <p className="text-[11px] text-blue-200 mt-0.5">
                  Keuntungan: <strong className="text-emerald-300">+25% Sewa Properti</strong>,{' '}
                  <strong className="text-cyan-300">-20% Waktu Berkas Pengacara</strong>, &{' '}
                  <strong className="text-amber-300">Lencana Mahkota VIP</strong> di Header & Chat Global.
                </p>
              </div>
              {vipActive ? (
                <span className="px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/60 font-mono text-xs font-extrabold text-amber-200">
                  VIP Aktif · {vipRemaining}
                </span>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-blue-400/30 font-mono text-[11px] text-blue-200">
                  Belum Aktif
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VIP_PACKS.map((pack) => {
                const canAfford = state.diamonds >= pack.diamondCost;
                const isMonthly = pack.days >= 30;
                return (
                  <div
                    key={pack.id}
                    className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                      isMonthly
                        ? 'bg-gradient-to-r from-amber-500/20 via-[#182E74] to-fuchsia-500/20 border-amber-300/60'
                        : 'bg-[#0E2058] border-amber-400/40'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="font-display text-sm font-extrabold text-white">
                          {pack.label}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/45 text-[9px] font-bold text-amber-200">
                          {pack.tag}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-blue-200">{pack.perks.join(' · ')}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyVipPack(pack.id)}
                      className={`min-h-[44px] px-3.5 rounded-xl font-display font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                        canAfford
                          ? 'btn-3d bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950'
                          : 'bg-[#0A1742] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
                      }`}
                    >
                      <Gem className="w-3.5 h-3.5" />
                      <span>{pack.diamondCost} 💎</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 1. 3 Pilihan Paket Kartu Saham (Kapasitas Tanpa Batas) */}
            <section className="lg:col-span-5 card-3d rounded-2xl p-4 space-y-3 border-cyan-400/40">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 mb-0.5">
                    <Printer className="w-3.5 h-3.5" />
                    <span>Gudang Kartu Saham</span>
                  </div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-white">
                    3 Pilihan Paket Kartu Saham
                  </h2>
                  <p className="text-[10px] text-blue-200 mt-0.5">
                    Dipakai untuk akuisisi Kota (1.000/1%), Kabupaten (2.500/1%), & Negara (5.000/1%) atau cetak +10% saham ekstra.
                  </p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 font-mono text-[10px] font-extrabold text-emerald-200 shrink-0">
                  ∞ Tak Terbatas
                </span>
              </div>

              <div className="card-3d-sub rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-blue-200 font-semibold">Stok Kartu Saham Anda</div>
                  <div className="font-mono text-base font-extrabold text-white tabular-nums">
                    {(state.shareCards ?? 0).toLocaleString('id-ID')} Kartu
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-[10px] font-bold text-cyan-200">
                  Tanpa Batas Simpan
                </span>
              </div>

              <div className="space-y-2">
                {SHARE_CARD_PACKS.map((pack, idx) => {
                  const canAfford = state.diamonds >= pack.diamondCost;
                  const accentClass =
                    idx === 2
                      ? 'from-amber-400 via-yellow-300 to-emerald-300 text-slate-950'
                      : idx === 1
                        ? 'from-fuchsia-400 via-cyan-300 to-sky-400 text-slate-950'
                        : 'from-cyan-300 via-sky-400 to-emerald-300 text-slate-950';
                  return (
                    <div
                      key={pack.id}
                      className="rounded-xl bg-gradient-to-br from-cyan-500/12 via-[#13296B] to-indigo-600/20 border border-cyan-400/35 p-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-white">{pack.label}</span>
                          <span className="px-1.5 py-0.5 rounded bg-cyan-400/20 border border-cyan-400/40 text-[9px] font-bold text-cyan-200">
                            {pack.tag}
                          </span>
                        </div>
                        <div className="text-[10px] text-blue-200 mt-0.5">
                          +{pack.cards.toLocaleString('id-ID')} Kartu Saham ke gudangmu
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyShareCardPack(pack.id)}
                        className={`px-3 min-h-[44px] rounded-xl font-display font-extrabold text-[11px] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                          canAfford
                            ? `btn-3d bg-gradient-to-r ${accentClass}`
                            : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
                        }`}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{pack.diamondCost} 💎</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Paket Koin Emas */}
              <div className="card-3d-sub rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-amber-200 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span>Kantong Koin Emas</span>
                  </div>
                  <div className="text-[10px] text-blue-200">
                    +35 Koin Emas untuk percepat dokumen & tingkatkan Skill.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={state.diamonds < 4}
                  onClick={() => onExchangeDiamondsForCoins(4, 35)}
                  className={`px-3 min-h-[44px] rounded-xl font-mono text-[11px] font-extrabold shrink-0 cursor-pointer ${
                    state.diamonds >= 4
                      ? 'btn-3d bg-amber-400 text-slate-950'
                      : 'bg-[#0D1E54] text-blue-300/45 cursor-not-allowed'
                  }`}
                >
                  4 💎 → +35 Koin
                </button>
              </div>
            </section>

            {/* 2. Kurs Tukar Berlian -> Kas Siklus Dinamis dengan Grafik 3D */}
            <section className="lg:col-span-7 card-3d rounded-2xl p-4 space-y-3 border-fuchsia-400/35">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-fuchsia-300 mb-0.5">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Bursa Kurs Berlian · Grafik Penukaran 3D</span>
                  </div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-white">
                    Tukar Berlian (💎) Menjadi Kas Tunai ($)
                  </h2>
                  <p className="text-[10px] text-blue-200 mt-0.5">
                    Grafik balok 3D menampilkan gelombang nilai tukar live. Tukar saat puncak hijau menyala!
                  </p>
                </div>

                <div
                  className={`px-2.5 py-1.5 rounded-xl border font-mono text-[11px] font-extrabold inline-flex items-center gap-1.5 tabular-nums ${
                    rateInfo.trend === 'up'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                  }`}
                >
                  {rateInfo.trend === 'up' ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {formatMoney(rateInfo.ratePerDiamond)} / 1💎 (
                    {rateInfo.deltaPct >= 0 ? `+${rateInfo.deltaPct}%` : `${rateInfo.deltaPct}%`})
                  </span>
                </div>
              </div>

              <div className="card-3d-sub rounded-2xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] text-blue-200 font-semibold">Kurs Berlaku Saat Ini</div>
                    <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums">
                      1 💎 = {formatMoney(rateInfo.ratePerDiamond)}
                    </div>
                  </div>
                  <div className="text-[9.5px] text-cyan-200 font-mono">
                    Rentang: $3.600 – $9.400 / 1💎
                  </div>
                </div>

                {/* Grafik 3D Isometrik Balok Kurs Berlian -> Kas */}
                <div className="bg-gradient-to-b from-[#071234] to-[#0B1B4E] border border-cyan-400/30 rounded-xl p-2.5 overflow-hidden">
                  <svg
                    viewBox={`0 0 ${chartW} ${chartH}`}
                    className="w-full h-32 sm:h-36 overflow-visible"
                    role="img"
                    aria-label="Grafik 3D Kurs Penukaran Berlian ke Kas"
                  >
                    <defs>
                      <linearGradient id="bar3dUpFront" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34D399" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                      <linearGradient id="bar3dDownFront" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FB7185" />
                        <stop offset="100%" stopColor="#BE123C" />
                      </linearGradient>
                      <linearGradient id="bar3dActiveFront" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#67E8F9" />
                        <stop offset="100%" stopColor="#0284C7" />
                      </linearGradient>
                    </defs>

                    {/* Lantai Grid 3D Perspektif */}
                    <polygon
                      points={`8,${baseY + 8} ${chartW - 14},${baseY + 8} ${chartW - 2},${baseY - 4} 20,${baseY - 4}`}
                      fill="rgba(34, 211, 238, 0.08)"
                      stroke="rgba(56, 189, 248, 0.25)"
                      strokeWidth="0.8"
                    />
                    {[0.25, 0.5, 0.75].map((ratio) => {
                      const gy = baseY - ratio * 66;
                      return (
                        <line
                          key={ratio}
                          x1="14"
                          y1={gy}
                          x2={chartW - 10}
                          y2={gy}
                          stroke="rgba(148, 163, 184, 0.14)"
                          strokeDasharray="3 3"
                          strokeWidth="0.7"
                        />
                      );
                    })}

                    {/* Balok 3D Diekstrusi */}
                    {samples.map((val, idx) => {
                      const norm = (val - minSample) / span;
                      const h = 14 + norm * 62;
                      const x = 16 + idx * stepX;
                      const yTop = baseY - h;
                      const isCurrent = idx === samples.length - 1;
                      const isRising = idx === 0 || val >= samples[idx - 1];

                      const frontFill = isCurrent
                        ? 'url(#bar3dActiveFront)'
                        : isRising
                          ? 'url(#bar3dUpFront)'
                          : 'url(#bar3dDownFront)';
                      const topColor = isCurrent
                        ? '#A5F3FC'
                        : isRising
                          ? '#6EE7B7'
                          : '#FDA4AF';
                      const sideColor = isCurrent
                        ? '#0369A1'
                        : isRising
                          ? '#047857'
                          : '#9F1239';

                      return (
                        <g key={idx}>
                          {/* Sisi Depan */}
                          <rect
                            x={x}
                            y={yTop}
                            width={barWidth}
                            height={h}
                            rx={1.2}
                            fill={frontFill}
                          />
                          {/* Sisi Atas 3D */}
                          <polygon
                            points={`${x},${yTop} ${x + dx},${yTop + dy} ${x + barWidth + dx},${yTop + dy} ${x + barWidth},${yTop}`}
                            fill={topColor}
                          />
                          {/* Sisi Samping Kanan 3D */}
                          <polygon
                            points={`${x + barWidth},${yTop} ${x + barWidth + dx},${yTop + dy} ${x + barWidth + dx},${baseY + dy} ${x + barWidth},${baseY}`}
                            fill={sideColor}
                          />
                          {/* Sorotan Puncak Kurs Terkini */}
                          {isCurrent && (
                            <g>
                              <circle
                                cx={x + barWidth / 2 + dx / 2}
                                cy={yTop + dy - 6}
                                r="3.2"
                                fill="#22D3EE"
                              />
                              <text
                                x={x + barWidth / 2}
                                y={yTop - 12}
                                textAnchor="middle"
                                fill="#E0F2FE"
                                fontSize="7.5"
                                fontWeight="700"
                              >
                                LIVE
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                  <div className="flex items-center justify-between text-[9px] font-mono text-blue-200/80 px-1 pt-0.5">
                    <span>Riwayat Siklus Pasar</span>
                    <span className="text-cyan-300 font-bold">Grafik Penukaran 3D Live</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {exchangeBundles.map((dAmt) => {
                  const cashOut = Math.round(rateInfo.ratePerDiamond * dAmt);
                  const canAfford = state.diamonds >= dAmt;
                  return (
                    <button
                      key={dAmt}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onExchangeDiamondDynamic(dAmt)}
                      className={`min-h-[68px] rounded-xl p-2.5 text-left border transition-all cursor-pointer ${
                        canAfford
                          ? 'bg-[#13296B] border-fuchsia-400/45 hover:border-emerald-300 hover:bg-[#193587] shadow'
                          : 'bg-[#0B1947] border-blue-400/15 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="font-mono text-xs font-extrabold text-fuchsia-300">
                        {dAmt} 💎
                      </div>
                      <div className="font-mono text-[11px] font-extrabold text-emerald-300 mt-1 tabular-nums">
                        +{formatMoney(cashOut)}
                      </div>
                      <div className="text-[9px] text-blue-200 mt-0.5">Tukar Instan</div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 3. Biro Pengacara */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-12 card-3d rounded-2xl p-4 border-emerald-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Biro Pengacara Resmi (1 Pengacara = 1 Berkas Aktif)</span>
                </div>
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  Kapasitas Pengurusan Dokumen Properti: {state.lawyersCount} Pengacara
                </h2>
                <p className="text-[11px] text-blue-200 max-w-2xl">
                  Saat ini <strong className="text-white">{busyLawyers} dari {state.lawyersCount}</strong> Pengacara sedang menangani berkas.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={state.cash < hireCost.cash}
                  onClick={() => onHireLawyer('cash')}
                  className={`px-3.5 min-h-[44px] rounded-xl font-mono text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    state.cash >= hireCost.cash
                      ? 'btn-3d bg-emerald-400 text-slate-950'
                      : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>+1 ({formatMoney(hireCost.cash)})</span>
                </button>

                <button
                  type="button"
                  disabled={state.diamonds < hireCost.diamonds}
                  onClick={() => onHireLawyer('diamonds')}
                  className={`px-3.5 min-h-[44px] rounded-xl font-mono text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    state.diamonds >= hireCost.diamonds
                      ? 'btn-3d bg-fuchsia-400 text-slate-950'
                      : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+1 ({hireCost.diamonds} 💎)</span>
                </button>
              </div>
            </section>
          </div>
        </>
      )}

      {/* TAB 2: KOLEKSI 32 BINGKAI PROFIL BERURUTAN & EFEK KHUSUS */}
      {shopTab === 'frames' && (
        <section className="card-3d rounded-2xl p-4 space-y-3.5 border-amber-400/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-amber-300" />
                <span>Toko & Koleksi {FRAME_CATALOG.length} Bingkai Peringkat</span>
              </h2>
              <p className="text-[10.5px] text-blue-200 mt-0.5">
                Bingkai rendah polos tanpa efek. Bingkai Level tinggi, Rank & Rarity memiliki aura, sayap, api, atau efek prismatik tersendiri. Rank kamu: #{currentRank || 100} · Lv.{currentLevel}.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#0A1845] p-1 rounded-xl border border-blue-400/25 flex-wrap">
              {(
                [
                  { id: 'all', label: `Semua (${FRAME_CATALOG.length})` },
                  { id: 'level', label: 'Level' },
                  { id: 'rank', label: 'Rank' },
                  { id: 'rarity', label: 'Rarity' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFrameCategory(cat.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                    frameCategory === cat.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-blue-200 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {filteredFrames.map((frame) => {
              const unlocked = isFrameUnlocked(frame, state, currentLevel, currentRank);
              const active = state.frameId === frame.id;
              const price = frame.diamondPrice ?? 0;
              const canBuy = !unlocked && price > 0 && state.diamonds >= price;

              return (
                <div
                  key={frame.id}
                  className={`rounded-2xl p-3 border flex flex-col justify-between gap-2 transition-all ${
                    active
                      ? 'bg-cyan-400/15 border-cyan-300 ring-1 ring-cyan-400/60'
                      : unlocked
                        ? 'bg-[#0D1E54] border-blue-400/30'
                        : 'bg-[#09153D] border-slate-700/70'
                  }`}
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="my-1.5 relative">
                      <FramedAvatar
                        avatarId={state.avatarId}
                        frameId={frame.id}
                        alt={frame.name}
                        size="lg"
                      />
                      {!unlocked && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-950/90 border border-amber-300/60 flex items-center justify-center z-10">
                          <Lock className="w-2.5 h-2.5 text-amber-300" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-white mt-1 leading-tight">
                      {frame.name}
                    </div>
                    <div className="text-[10px] text-cyan-200 font-semibold">{frame.subtitle}</div>
                    <div
                      className={`text-[9px] mt-1 px-1.5 py-0.5 rounded-md font-semibold ${
                        frame.hasEffect
                          ? 'bg-fuchsia-500/15 text-fuchsia-200 border border-fuchsia-400/30'
                          : 'bg-slate-800/80 text-slate-300'
                      }`}
                    >
                      {frame.effectLabel}
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectOrBuyFrame(frame.id)}
                      className={`min-h-[38px] w-full rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : 'btn-3d bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Dipakai</span>
                        </>
                      ) : (
                        <span>Pakai Bingkai</span>
                      )}
                    </button>
                  ) : price > 0 ? (
                    <div className="space-y-1">
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onSelectOrBuyFrame(frame.id)}
                        className={`min-h-[38px] w-full rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                          canBuy
                            ? 'btn-3d bg-gradient-to-r from-fuchsia-400 to-amber-300 text-slate-950'
                            : 'bg-[#0D1E54] text-blue-300/50 border border-blue-400/20 cursor-not-allowed'
                        }`}
                      >
                        <Gem className="w-3 h-3" />
                        <span>Buka {price} 💎</span>
                      </button>
                      <div className="text-[8.5px] text-amber-200/85 text-center leading-tight px-1">
                        {frame.unlockLabel}
                      </div>
                    </div>
                  ) : (
                    <div className="min-h-[38px] w-full rounded-xl bg-slate-900/70 border border-slate-700 text-[9.5px] text-amber-200 flex items-center justify-center text-center px-1.5 font-semibold">
                      {frame.unlockLabel}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: KOLEKSI WAJAH 3D (CYAHH DI PALING BAWAH) */}
      {shopTab === 'avatars' && (
        <section className="card-3d rounded-2xl p-4 space-y-3.5 border-fuchsia-400/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-fuchsia-300" />
                <span>Toko & Galeri Wajah Manusia 3D ({AVATAR_CATALOG.length})</span>
              </h2>
              <p className="text-[10.5px] text-blue-200 mt-0.5">
                Pilih wajah 3D favoritmu atau buka karakter eksklusif Rank/Event memakai Berlian.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#0A1845] p-1 rounded-xl border border-blue-400/25">
              {(
                [
                  { id: 'all', label: `Semua (${AVATAR_CATALOG.length})` },
                  { id: 'male', label: 'Pria' },
                  { id: 'female', label: 'Wanita' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAvatarGender(tab.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                    avatarGender === tab.id
                      ? 'bg-fuchsia-400 text-slate-950'
                      : 'text-blue-200 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {filteredAvatars.map((av) => {
              const unlocked = isAvatarUnlocked(av, state, currentRank);
              const active = state.avatarId === av.id;
              const price = av.diamondPrice ?? 0;
              const canBuy = !unlocked && price > 0 && state.diamonds >= price;

              return (
                <div
                  key={av.id}
                  className={`rounded-2xl p-2.5 border flex flex-col justify-between gap-2 transition-all ${
                    active
                      ? 'bg-cyan-400/15 border-cyan-300 ring-1 ring-cyan-400/60'
                      : unlocked
                        ? 'bg-[#0D1E54] border-blue-400/30'
                        : 'bg-[#09153D] border-slate-700/70'
                  }`}
                >
                  <div>
                    <div className="relative mb-2">
                      <img
                        src={av.src}
                        alt={av.label}
                        className={`w-full aspect-square rounded-xl object-cover ${
                          unlocked ? '' : 'grayscale brightness-55'
                        }`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 rounded-xl p-1.5 text-center">
                          <Lock className="w-4 h-4 text-amber-300 mb-0.5" />
                          <span className="text-[9px] font-bold text-amber-200 leading-tight">
                            {av.unlockLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-white truncate">{av.label}</div>
                    <div className="text-[9.5px] text-blue-200 truncate">
                      {av.gender === 'male' ? 'Karakter Pria 3D' : 'Karakter Wanita 3D'}
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectOrBuyAvatar(av.id)}
                      className={`min-h-[38px] w-full rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : 'btn-3d bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Dipakai</span>
                        </>
                      ) : (
                        <span>Pakai Wajah</span>
                      )}
                    </button>
                  ) : price > 0 ? (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onSelectOrBuyAvatar(av.id)}
                      className={`min-h-[38px] w-full rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        canBuy
                          ? 'btn-3d bg-gradient-to-r from-fuchsia-400 to-cyan-300 text-slate-950'
                          : 'bg-[#0D1E54] text-blue-300/50 border border-blue-400/20 cursor-not-allowed'
                      }`}
                    >
                      <Gem className="w-3 h-3" />
                      <span>Buka {price} 💎</span>
                    </button>
                  ) : (
                    <div className="min-h-[38px] w-full rounded-xl bg-slate-900/70 border border-slate-700 text-[9.5px] text-amber-200 flex items-center justify-center text-center px-1.5 font-semibold">
                      {av.unlockLabel}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
