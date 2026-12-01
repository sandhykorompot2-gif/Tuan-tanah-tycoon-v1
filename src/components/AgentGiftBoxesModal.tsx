import { Coins, Gem, Gift, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, rollGiftBoxes } from '../tycoon/economy';
import { GiftBoxReward } from '../tycoon/types';

interface AgentGiftBoxesModalProps {
  agentLevel: number;
  treasureHunterLevel: number;
  locationLabel: string;
  onClose: () => void;
  onClaimAll: (rewards: GiftBoxReward[]) => void;
}

export function AgentGiftBoxesModal({
  agentLevel,
  treasureHunterLevel,
  locationLabel,
  onClose,
  onClaimAll,
}: AgentGiftBoxesModalProps) {
  const [rewards] = useState<GiftBoxReward[]>(() =>
    rollGiftBoxes(agentLevel, treasureHunterLevel)
  );
  const [opened, setOpened] = useState<boolean[]>([false, false, false]);

  const allOpened = opened.every(Boolean);

  const handleOpenBox = (idx: number) => {
    if (opened[idx]) return;
    setOpened((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const totalCash = rewards.reduce((s, r, i) => (opened[i] ? s + r.cash : s), 0);
  const totalCoins = rewards.reduce((s, r, i) => (opened[i] ? s + r.coins : s), 0);
  const totalDiamonds = rewards.reduce((s, r, i) => (opened[i] ? s + r.diamonds : s), 0);
  const totalShareCards = rewards.reduce((s, r, i) => (opened[i] ? s + (r.shareCards ?? 0) : s), 0);
  const totalXp = rewards.reduce((s, r, i) => (opened[i] ? s + r.agentXp : s), 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#0D1E54] text-white rounded-t-[24px] sm:rounded-[24px] border border-cyan-400/35 p-4 animate-sheet-up shadow-2xl">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 mb-0.5">
              <Sparkles className="w-3 h-3" />
              <span>Kedatangan Agen · Siklus 30 Menit</span>
            </div>
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              3 Kotak Hadiah Misteri Ditemukan!
            </h2>
            <p className="text-[10px] text-blue-200 mt-0.5">
              Agen tiba di {locationLabel}. Buka ketiga kotak untuk hadiah acak.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup sementara"
            className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3.5">
          {rewards.map((box, idx) => {
            const isOpen = opened[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleOpenBox(idx)}
                className={`rounded-xl border p-2.5 flex flex-col items-center justify-center text-center min-h-[120px] transition-all cursor-pointer ${
                  isOpen
                    ? 'border-emerald-400 bg-emerald-500/20'
                    : 'border-amber-400/60 bg-[#162C6E] hover:bg-[#1E3A8A] shadow-lg'
                }`}
              >
                {!isOpen ? (
                  <>
                    <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center mb-1.5 shadow-[0_0_12px_rgba(251,191,36,0.4)]">
                      <Gift className="w-4 h-4" />
                    </div>
                    <div className="font-display text-[11px] font-bold text-white">
                      Kotak #{idx + 1}
                    </div>
                    <div className="text-[9px] text-amber-300 mt-0.5">Ketuk Buka</div>
                  </>
                ) : (
                  <div className="space-y-0.5 animate-sheet-up">
                    <div className="text-[10px] font-bold text-emerald-300">{box.label}</div>
                    <div className="font-mono text-[10px] font-bold text-white tabular-nums">
                      +{formatMoney(box.cash)}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 font-mono text-[10px]">
                      {box.coins > 0 && (
                        <span className="text-amber-300 inline-flex items-center gap-0.5">
                          <Coins className="w-2.5 h-2.5" />+{box.coins}
                        </span>
                      )}
                      {box.diamonds > 0 && (
                        <span className="text-fuchsia-300 inline-flex items-center gap-0.5">
                          <Gem className="w-2.5 h-2.5" />+{box.diamonds}
                        </span>
                      )}
                    </div>
                    {(box.shareCards ?? 0) > 0 && (
                      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 font-mono text-[9px] font-bold text-cyan-200">
                        +{box.shareCards} Kartu Saham
                      </div>
                    )}
                    <div className="font-mono text-[9px] font-semibold text-cyan-300 tabular-nums">
                      +{box.agentXp} XP
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#162C6E] border border-blue-400/25 p-2.5 mb-3 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums flex-wrap">
          <span className="font-sans text-blue-200 font-medium">Total:</span>
          <span className="font-bold text-emerald-300">
            +{formatMoney(totalCash)} · +{totalCoins} Koin · +{totalDiamonds}💎 · +{totalShareCards} Kartu · +{totalXp}XP
          </span>
        </div>

        <button
          type="button"
          disabled={!allOpened}
          onClick={() => onClaimAll(rewards)}
          className="w-full min-h-[40px] rounded-full bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 font-display font-extrabold text-xs hover:brightness-105 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.4)]"
        >
          {allOpened ? 'Klaim Semua Hadiah' : 'Buka Semua 3 Kotak Terlebih Dahulu'}
        </button>
      </div>
    </div>
  );
}
