import { ArrowUpRight, BarChart3, CheckCircle2, Sparkles, TrendingUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatMoney,
  getPropertyAnnualRoiPct,
  getPropertyDailyRentEstimate,
  getPropertyDailyUpkeep,
  getPropertyEffectiveValuation,
  getPropertyOverallLevel,
  getPropertyStakeValue,
} from '../tycoon/economy';
import { OwnedProperty, TycoonState } from '../tycoon/types';
import { HexPropertyBadge } from './LandlordPropertyVisuals';

interface PropertyComparisonModalProps {
  state: TycoonState;
  weatherRentMultiplier: number;
  initialLeftId?: string;
  onClose: () => void;
  onSelectManage: (placeId: string) => void;
}

export function PropertyComparisonModal({
  state,
  weatherRentMultiplier,
  initialLeftId,
  onClose,
  onSelectManage,
}: PropertyComparisonModalProps) {
  const props = state.properties;
  const defaultA =
    (initialLeftId && props.some((p) => p.placeId === initialLeftId)
      ? initialLeftId
      : props[0]?.placeId) || '';
  const defaultB =
    props.find((p) => p.placeId !== defaultA)?.placeId || props[0]?.placeId || '';

  const [leftId, setLeftId] = useState<string>(defaultA);
  const [rightId, setRightId] = useState<string>(defaultB);

  const propA = props.find((p) => p.placeId === leftId) ?? props[0] ?? null;
  const propB = props.find((p) => p.placeId === rightId) ?? props[1] ?? props[0] ?? null;

  const metrics = useMemo(() => {
    const calc = (p: OwnedProperty | null) => {
      if (!p) {
        return {
          rent: 0,
          upkeep: 0,
          net: 0,
          roi: 0,
          stake: 0,
          effVal: 0,
          lvl: 1,
          upCount: 0,
        };
      }
      const rent = getPropertyDailyRentEstimate(
        p,
        state.skills,
        state.agentSkills,
        weatherRentMultiplier
      );
      const upkeep = getPropertyDailyUpkeep(p);
      const net = rent - upkeep;
      const roi = getPropertyAnnualRoiPct(
        p,
        state.skills,
        state.agentSkills,
        weatherRentMultiplier
      );
      const stake = getPropertyStakeValue(p);
      const effVal = getPropertyEffectiveValuation(p);
      const lvl = getPropertyOverallLevel(p);
      const upCount = Object.values(p.amenities).reduce((a, b) => a + b, 0);
      return { rent, upkeep, net, roi, stake, effVal, lvl, upCount };
    };
    return { a: calc(propA), b: calc(propB) };
  }, [propA, propB, state.skills, state.agentSkills, weatherRentMultiplier]);

  const maxMoneyMetric = Math.max(
    1,
    metrics.a.rent,
    metrics.b.rent,
    metrics.a.upkeep,
    metrics.b.upkeep,
    Math.abs(metrics.a.net),
    Math.abs(metrics.b.net)
  );
  const maxRoi = Math.max(1, metrics.a.roi, metrics.b.roi);

  const recommendedSide: 'a' | 'b' | 'tie' =
    !propA || !propB || propA.placeId === propB.placeId
      ? 'tie'
      : metrics.a.roi > metrics.b.roi + 0.5
        ? 'a'
        : metrics.b.roi > metrics.a.roi + 0.5
          ? 'b'
          : metrics.a.net >= metrics.b.net
            ? 'a'
            : 'b';

  const chartRows = [
    {
      label: 'Hasil Sewa / Hari',
      aVal: metrics.a.rent,
      bVal: metrics.b.rent,
      aText: `+${formatMoney(metrics.a.rent)}`,
      bText: `+${formatMoney(metrics.b.rent)}`,
      max: maxMoneyMetric,
      colorA: 'from-emerald-400 to-teal-400',
      colorB: 'from-cyan-400 to-sky-500',
    },
    {
      label: 'Biaya Perawatan / Hari',
      aVal: metrics.a.upkeep,
      bVal: metrics.b.upkeep,
      aText: `-${formatMoney(metrics.a.upkeep)}`,
      bText: `-${formatMoney(metrics.b.upkeep)}`,
      max: maxMoneyMetric,
      colorA: 'from-rose-400 to-red-500',
      colorB: 'from-amber-400 to-orange-500',
    },
    {
      label: 'Laba Bersih / Hari',
      aVal: Math.max(0, metrics.a.net),
      bVal: Math.max(0, metrics.b.net),
      aText: `${metrics.a.net >= 0 ? '+' : ''}${formatMoney(metrics.a.net)}`,
      bText: `${metrics.b.net >= 0 ? '+' : ''}${formatMoney(metrics.b.net)}`,
      max: maxMoneyMetric,
      colorA: 'from-emerald-300 to-emerald-500',
      colorB: 'from-cyan-300 to-blue-500',
    },
    {
      label: 'Imbal Hasil Tahunan (ROI%)',
      aVal: Math.max(0, metrics.a.roi),
      bVal: Math.max(0, metrics.b.roi),
      aText: `${metrics.a.roi.toFixed(1)}%`,
      bText: `${metrics.b.roi.toFixed(1)}%`,
      max: maxRoi,
      colorA: 'from-amber-300 to-yellow-500',
      colorB: 'from-fuchsia-400 to-violet-500',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bg-[#0D1E54] text-white rounded-t-[24px] sm:rounded-[24px] border border-cyan-400/35 p-4 max-h-[92vh] overflow-y-auto animate-sheet-up shadow-2xl space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-cyan-300 uppercase tracking-wider">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Analisis Perbandingan Portofolio</span>
            </div>
            <h2 className="font-display text-sm sm:text-base font-extrabold text-white mt-0.5">
              Bandingkan Dua Properti Bersebelahan
            </h2>
            <p className="text-[10px] text-blue-200">
              Bandingkan hasil sewa, biaya perawatan, laba bersih, dan ROI% untuk menentukan properti prioritas peningkatan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup perbandingan properti"
            className="w-8 h-8 rounded-full bg-slate-950/60 border border-white/15 text-blue-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {props.length < 2 ? (
          <div className="rounded-2xl bg-[#162C6E] border border-blue-400/25 p-6 text-center space-y-1.5">
            <TrendingUp className="w-7 h-7 text-cyan-300 mx-auto" />
            <div className="text-xs font-bold text-white">
              Butuh Minimal 2 Properti di Portofolio
            </div>
            <p className="text-[11px] text-blue-200">
              Miliki minimal dua properti berbeda agar dapat membandingkan imbal hasil dan biaya perawatannya.
            </p>
          </div>
        ) : (
          <>
            {/* Property Pickers Side-by-Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  label: 'Properti A (Hijau/Emas)',
                  value: propA?.placeId || '',
                  onChange: setLeftId,
                  prop: propA,
                  m: metrics.a,
                  rec: recommendedSide === 'a',
                },
                {
                  label: 'Properti B (Biru/Ungu)',
                  value: propB?.placeId || '',
                  onChange: setRightId,
                  prop: propB,
                  m: metrics.b,
                  rec: recommendedSide === 'b',
                },
              ].map((col, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3 border space-y-2 ${
                    col.rec
                      ? 'bg-gradient-to-b from-[#1A3B6E] to-[#162C6E] border-emerald-400/60 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                      : 'bg-[#162C6E] border-blue-400/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-cyan-200">{col.label}</span>
                    {col.rec && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[8px] font-extrabold">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        ROI TERTINGGI
                      </span>
                    )}
                  </div>

                  <select
                    value={col.value}
                    onChange={(e) => col.onChange(e.target.value)}
                    aria-label={col.label}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#0D1E54] border border-blue-400/35 text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
                  >
                    {props.map((p) => (
                      <option key={p.placeId} value={p.placeId}>
                        {p.name} ({p.ownedPercent.toFixed(0)}%)
                      </option>
                    ))}
                  </select>

                  {col.prop && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <HexPropertyBadge
                          category={col.prop.category}
                          isOwned
                          isRare={col.prop.isRare}
                          isLegendary={col.prop.isLegendary}
                          starRating={col.prop.starRating}
                          upgradeLevel={col.m.upCount}
                          valuation={col.prop.baseValuation}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] text-cyan-300 font-semibold truncate">
                            Lv.{col.m.lvl}/5 · {col.prop.ownedPercent.toFixed(0)}% Saham
                          </div>
                          <div className="font-mono text-xs font-extrabold text-white tabular-nums">
                            {formatMoney(col.m.stake)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (col.prop) {
                            onSelectManage(col.prop.placeId);
                            onClose();
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-400 text-slate-950 text-[10px] font-extrabold hover:bg-cyan-300 cursor-pointer inline-flex items-center gap-0.5 shrink-0"
                      >
                        <span>Kelola</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Comparative Horizontal Bar Chart */}
            <div className="rounded-2xl bg-[#162C6E] border border-blue-400/25 p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-cyan-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Grafik Perbandingan Kinerja Aset</span>
                </span>
                <div className="flex items-center gap-3 text-[9px]">
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    {propA?.name.slice(0, 14)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    {propB?.name.slice(0, 14)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {chartRows.map((row) => {
                  const pctA = Math.max(4, Math.min(100, Math.round((row.aVal / row.max) * 100)));
                  const pctB = Math.max(4, Math.min(100, Math.round((row.bVal / row.max) * 100)));
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-blue-100">{row.label}</span>
                        <span className="font-mono text-[9px] text-blue-200 tabular-nums">
                          {row.aText} vs {row.bText}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-4 text-[9px] font-mono font-bold text-emerald-300">A</span>
                          <div className="flex-1 h-2.5 bg-[#0D1E54] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${row.colorA} transition-[width] duration-500`}
                              style={{ width: `${pctA}%` }}
                            />
                          </div>
                          <span className="w-20 text-right font-mono text-[10px] font-bold text-white tabular-nums">
                            {row.aText}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="w-4 text-[9px] font-mono font-bold text-cyan-300">B</span>
                          <div className="flex-1 h-2.5 bg-[#0D1E54] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${row.colorB} transition-[width] duration-500`}
                              style={{ width: `${pctB}%` }}
                            />
                          </div>
                          <span className="w-20 text-right font-mono text-[10px] font-bold text-white tabular-nums">
                            {row.bText}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommendation Verdict Box */}
            {propA && propB && propA.placeId !== propB.placeId && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2.5 text-[11px] text-emerald-100 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">Rekomendasi Peningkatan: </span>
                  {recommendedSide === 'a' ? (
                    <>
                      <span className="font-bold text-emerald-300">{propA.name}</span> lebih unggul dengan ROI{' '}
                      <span className="font-mono font-bold">{metrics.a.roi.toFixed(1)}%</span> per tahun dan laba bersih{' '}
                      <span className="font-mono font-bold">{formatMoney(metrics.a.net)}/hari</span>.
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-cyan-300">{propB.name}</span> lebih unggul dengan ROI{' '}
                      <span className="font-mono font-bold">{metrics.b.roi.toFixed(1)}%</span> per tahun dan laba bersih{' '}
                      <span className="font-mono font-bold">{formatMoney(metrics.b.net)}/hari</span>.
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
