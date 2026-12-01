import {
  ArrowLeftRight,
  Briefcase,
  Coins,
  Gem,
  Printer,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatMoney,
  getDynamicDiamondCashRate,
  getLawyerHireCost,
  SHARE_CARD_PACKS,
} from '../tycoon/economy';
import { TycoonState } from '../tycoon/types';

interface ShopViewProps {
  state: TycoonState;
  onBuyShareCardPack: (packId: string) => void;
  onExchangeDiamondDynamic: (diamondsToSpend: number) => void;
  onExchangeDiamondsForCoins: (diamondsToSpend: number, coinsGain: number) => void;
  onHireLawyer: (paymentType: 'cash' | 'diamonds') => void;
}

export function ShopView({
  state,
  onBuyShareCardPack,
  onExchangeDiamondDynamic,
  onExchangeDiamondsForCoins,
  onHireLawyer,
}: ShopViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 2000);
    return () => clearInterval(t);
  }, []);

  const rateInfo = getDynamicDiamondCashRate(nowMs);
  const busyLawyers = state.properties.filter((p) => p.paperworkRemainingSec > 0).length;
  const hireCost = getLawyerHireCost(state.lawyersCount);

  const minSample = Math.min(...rateInfo.cycleSamples);
  const maxSample = Math.max(...rateInfo.cycleSamples);
  const span = Math.max(1, maxSample - minSample);
  const sparkPoints = rateInfo.cycleSamples
    .map((val, idx) => {
      const x = (idx / Math.max(1, rateInfo.cycleSamples.length - 1)) * 180;
      const y = 34 - ((val - minSample) / span) * 26;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const exchangeBundles = [1, 5, 15, 50];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 pb-24 space-y-4">
      <div className="card-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border-cyan-400/35">
        <div>
          <h1 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-cyan-400" />
            <span>Toko & Bursa Finansial Tuan Tanah</span>
          </h1>
          <p className="text-[11px] text-blue-200 mt-0.5">
            Pilih 3 paket Kartu Saham (100, 500, & 1.000 kartu — kapasitas tanpa batas), tukar Berlian dengan kurs Kas dinamis, dan rekrut Pengacara.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums flex-wrap">
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-fuchsia-400/40 text-fuchsia-200 font-bold inline-flex items-center gap-1.5">
            <Gem className="w-3.5 h-3.5 text-fuchsia-400" />
            <span>{state.diamonds.toLocaleString('id-ID')} 💎</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-cyan-400/40 text-cyan-200 font-bold inline-flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {(state.shareCards ?? 0).toLocaleString('id-ID')} / ∞ Kartu
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0D1E54] border border-emerald-400/40 text-emerald-200 font-bold inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Pengacara {busyLawyers}/{state.lawyersCount} Sibuk
            </span>
          </div>
        </div>
      </div>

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
                Dipakai untuk akuisisi Kota, Kabupaten, & Negara serta mencetak +10% saham ekstra. Kapasitas penyimpanan tak terbatas.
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
                    className={`px-3 min-h-[36px] rounded-xl font-display font-extrabold text-[11px] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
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
              className={`px-3 min-h-[34px] rounded-xl font-mono text-[11px] font-extrabold shrink-0 cursor-pointer ${
                state.diamonds >= 4
                  ? 'btn-3d bg-amber-400 text-slate-950'
                  : 'bg-[#0D1E54] text-blue-300/45 cursor-not-allowed'
              }`}
            >
              4 💎 → +35 Koin
            </button>
          </div>
        </section>

        {/* 2. Kurs Tukar Berlian -> Kas Siklus Dinamis */}
        <section className="lg:col-span-7 card-3d rounded-2xl p-4 space-y-3 border-fuchsia-400/35">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-fuchsia-300 mb-0.5">
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Bursa Kurs Berlian Siklus Naik-Turun</span>
              </div>
              <h2 className="font-display text-sm sm:text-base font-bold text-white">
                Tukar Berlian (💎) Menjadi Kas Tunai ($)
              </h2>
              <p className="text-[10px] text-blue-200 mt-0.5">
                Nilai tukar berfluktuasi secara real-time mengikuti gelombang pasar. Tukar saat kurs sedang naik!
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

          <div className="card-3d-sub rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[10px] text-blue-200 font-semibold">Kurs Berlaku Saat Ini</div>
              <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums">
                1 💎 = {formatMoney(rateInfo.ratePerDiamond)}
              </div>
              <div className="text-[9.5px] text-cyan-200">
                Rentang siklus pasar: $3.600 – $9.400 per 1 Berlian
              </div>
            </div>

            <div className="bg-[#08153B] border border-blue-400/25 rounded-xl px-3 py-2">
              <svg width="180" height="40" viewBox="0 0 180 40" className="overflow-visible">
                <polyline
                  fill="none"
                  stroke={rateInfo.trend === 'up' ? '#34D399' : '#FB7185'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparkPoints}
                />
              </svg>
              <div className="text-[8.5px] font-mono text-blue-200/80 text-right mt-0.5">
                Grafik Gelombang Kurs (Live)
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
                  className={`rounded-xl p-2.5 text-left border transition-all cursor-pointer ${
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

      {/* 3. Biro Pengacara (1 Pengacara = 1 Berkas Aktif) */}
      <section className="card-3d rounded-2xl p-4 border-emerald-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Biro Pengacara Resmi (1 Pengacara = 1 Berkas Aktif)</span>
          </div>
          <h2 className="font-display text-sm sm:text-base font-bold text-white">
            Kapasitas Pengurusan Dokumen Properti: {state.lawyersCount} Pengacara
          </h2>
          <p className="text-[11px] text-blue-200 max-w-2xl">
            Setiap properti yang baru dibeli memerlukan 1 Pengacara untuk mengurus berkas kepemilikan hingga selesai.
            Saat ini <strong className="text-white">{busyLawyers} dari {state.lawyersCount}</strong> Pengacara sedang menangani berkas.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={state.cash < hireCost.cash}
            onClick={() => onHireLawyer('cash')}
            className={`px-3.5 min-h-[38px] rounded-xl font-mono text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              state.cash >= hireCost.cash
                ? 'btn-3d bg-emerald-400 text-slate-950'
                : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>+1 Pengacara ({formatMoney(hireCost.cash)})</span>
          </button>

          <button
            type="button"
            disabled={state.diamonds < hireCost.diamonds}
            onClick={() => onHireLawyer('diamonds')}
            className={`px-3.5 min-h-[38px] rounded-xl font-mono text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              state.diamonds >= hireCost.diamonds
                ? 'btn-3d bg-fuchsia-400 text-slate-950'
                : 'bg-[#0D1E54] text-blue-300/45 border border-blue-400/20 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+1 Pengacara ({hireCost.diamonds} 💎)</span>
          </button>
        </div>
      </section>
    </div>
  );
}
