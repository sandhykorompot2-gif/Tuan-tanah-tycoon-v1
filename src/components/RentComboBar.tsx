import { Flame, Sparkles, Timer, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMoney, getRentComboMultiplier, RENT_COMBO_WINDOW_MS } from '../tycoon/economy';
import { PendingRentDrop } from '../tycoon/types';

interface RentComboBarProps {
  drops: PendingRentDrop[];
  comboCount: number;
  comboExpiresAt: number;
  bestCombo: number;
  onCollectDrop: (dropId: string, origin?: { x: number; y: number }) => void;
}

export function RentComboBar({
  drops,
  comboCount,
  comboExpiresAt,
  bestCombo,
  onCollectDrop,
}: RentComboBarProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (drops.length === 0 && comboExpiresAt <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(t);
  }, [drops.length, comboExpiresAt]);

  const activeDrops = drops.filter((d) => d.expiresAt > now);
  const comboRemainingMs = Math.max(0, comboExpiresAt - now);
  const activeCombo = comboRemainingMs > 0 ? comboCount : 0;
  const nextCombo = activeCombo + 1;
  const currentMult = getRentComboMultiplier(activeCombo);
  const nextMult = getRentComboMultiplier(nextCombo);

  if (activeDrops.length === 0 && activeCombo === 0) return null;

  const comboPct = Math.max(0, Math.min(100, (comboRemainingMs / RENT_COMBO_WINDOW_MS) * 100));
  const isMega = nextMult >= 2.0;

  return (
    <div className="bg-gradient-to-r from-[#0B1D55]/95 via-[#13296B]/95 to-[#0B1D55]/95 border-b border-cyan-400/35 px-2.5 sm:px-6 py-2 shadow-[0_6px_22px_rgba(34,211,238,0.16)] animate-arcade-slide-in">
      <div className="max-w-7xl mx-auto flex flex-col gap-1.5">
        {/* Baris atas: Status Combo + Countdown Mendesak */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase shadow ${
                isMega
                  ? 'bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-slate-950 animate-pulse'
                  : activeCombo >= 1
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950'
                    : 'bg-cyan-400/20 border border-cyan-400/45 text-cyan-200'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>
                {activeCombo >= 1
                  ? `RENT COMBO x${currentMult.toFixed(2)} (${activeCombo}x)`
                  : 'SIAP COMBO SEWA'}
              </span>
            </span>

            <span className="text-[10px] text-blue-100 font-semibold">
              {activeDrops.length > 0
                ? `Klaim beruntun → berikutnya x${nextMult.toFixed(2)}!`
                : `Jaga rantai combo sebelum waktu habis!`}
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
            {bestCombo >= 2 && (
              <span className="hidden sm:inline-flex items-center gap-1 text-amber-300">
                <Sparkles className="w-3 h-3" />
                Rekor: {bestCombo}x
              </span>
            )}
            {comboRemainingMs > 0 && (
              <div className="flex items-center gap-1.5">
                <Timer className="w-3 h-3 text-amber-300 animate-pulse" />
                <div className="w-20 h-1.5 rounded-full bg-slate-950/80 border border-cyan-400/30 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-100 ${
                      comboPct < 35
                        ? 'bg-rose-400'
                        : 'bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300'
                    }`}
                    style={{ width: `${comboPct}%` }}
                  />
                </div>
                <span className="text-amber-300 font-bold">
                  {(comboRemainingMs / 1000).toFixed(1)}d
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Baris tombol tiket sewa cepat */}
        {activeDrops.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {activeDrops.map((drop) => {
              const secLeft = Math.max(1, Math.ceil((drop.expiresAt - now) / 1000));
              const boosted = Math.round(drop.baseAmount * nextMult);
              return (
                <button
                  key={drop.id}
                  type="button"
                  onClick={(e) =>
                    onCollectDrop(drop.id, { x: e.clientX, y: e.clientY })
                  }
                  className="btn-3d shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 text-slate-950 text-[10px] font-extrabold cursor-pointer hover:brightness-110"
                >
                  <Zap className="w-3 h-3 fill-slate-950" />
                  <span className="truncate max-w-[110px]">{drop.propertyName}</span>
                  <span className="font-mono bg-slate-950/20 px-1.5 py-0.2 rounded-md">
                    +{formatMoney(boosted)}
                  </span>
                  <span className="font-mono text-[9px] opacity-80">{secLeft}d</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
