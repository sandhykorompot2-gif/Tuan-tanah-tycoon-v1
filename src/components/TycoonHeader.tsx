import {
  Clock,
  Coins,
  Crown,
  Flame,
  Gem,
  Globe,
  Music,
  Plus,
  Settings,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  computeLevelProgress,
  computeNetWorth,
  computePropertyWealth,
  formatCountdown,
  isVipActive,
} from '../tycoon/economy';
import { TycoonState } from '../tycoon/types';
import { AnimatedNumber } from './AnimatedNumber';
import { FramedAvatar } from './FramedAvatar';
import { PWAInstallButton } from './PWAInstallBanner';

interface TycoonHeaderProps {
  state: TycoonState;
  wsConnected: boolean;
  isDeveloper?: boolean;
  onToggleMusic: () => void;
  onOpenSettings: () => void;
  onOpenSelfProfile: () => void;
  onQuickBuyJump: () => void;
  onQuickShopJump?: () => void;
  onQuickSkillsJump: () => void;
}

export function TycoonHeader({
  state,
  wsConnected,
  isDeveloper = false,
  onToggleMusic,
  onOpenSettings,
  onOpenSelfProfile,
  onQuickBuyJump,
  onQuickShopJump,
  onQuickSkillsJump,
}: TycoonHeaderProps) {
  const netWorth = computeNetWorth(state);
  const propertyWealth = computePropertyWealth(state);
  const { level } = computeLevelProgress(netWorth);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const worldClock = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const feverRemainingSec = Math.max(
    0,
    Math.ceil(((state.propertyFeverEndsAt ?? 0) - now.getTime()) / 1000)
  );
  const isFeverActive = feverRemainingSec > 0;
  const vipActive = isVipActive(state, now.getTime());

  return (
    <header className="sticky top-0 z-[70] bg-gradient-to-b from-[#0A1A4E]/98 to-[#07143C]/95 backdrop-blur-md border-b border-cyan-400/25 px-2 sm:px-6 py-1.5 shadow-[0_6px_22px_rgba(2,6,23,0.65)]">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-2">
        {/* Kiri: Foto Profil 3D + Bingkai + Level & VIP */}
        <button
          type="button"
          onClick={onOpenSelfProfile}
          title="Lihat Profil Lengkap Pemain"
          aria-label="Buka Profil Pemain"
          className="flex items-center gap-2 shrink-0 min-w-[36px] min-h-[36px] group cursor-pointer text-left"
        >
          <div className="relative shrink-0 group-hover:scale-105 transition-transform">
            <FramedAvatar
              avatarId={state.avatarId}
              frameId={state.frameId}
              alt={state.playerName}
              size="sm"
              isDeveloper={isDeveloper}
            />
            <span className="absolute -bottom-1 -right-1 z-[3] px-1 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-mono font-extrabold text-[8px] leading-none shadow border border-slate-950">
              {level}
            </span>
            {vipActive && (
              <span className="sm:hidden absolute -top-1 -right-1 z-[3] w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-slate-950 flex items-center justify-center shadow border border-slate-950">
                <Crown className="w-2.5 h-2.5" />
              </span>
            )}
          </div>

          <div className="min-w-0 hidden sm:block">
            <div className="flex items-center gap-1">
              <span className="font-display font-bold text-xs text-white truncate max-w-[115px]">
                {state.playerName}
              </span>
              {vipActive && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 shadow">
                  <Crown className="w-2.5 h-2.5" />
                  <span>VIP</span>
                </span>
              )}
              <span
                className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                  state.onlineMode
                    ? wsConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    : 'bg-slate-700/60 text-slate-300 border border-slate-500/30'
                }`}
              >
                {state.onlineMode ? <Globe className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
                <span>{state.onlineMode ? (wsConnected ? 'Daring' : 'Sinkron') : 'Luring'}</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[9px] font-mono text-cyan-300 bg-[#102566] border border-cyan-400/30 px-1.5 py-0.5 rounded-full tabular-nums">
                <Clock className="w-2.5 h-2.5" />
                <span>{worldClock}</span>
              </span>
              {isFeverActive && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-extrabold text-slate-950 bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 px-2 py-0.5 rounded-full shadow-[0_0_14px_rgba(251,146,60,0.8)] animate-pulse tabular-nums">
                  <Flame className="w-2.5 h-2.5" />
                  <span>FEVER 2X · {formatCountdown(feverRemainingSec)}</span>
                </span>
              )}
            </div>
            <div className="font-mono text-[9px] text-cyan-300/90 tabular-nums">
              Agen Lv.{state.agentLevel} · Aset Properti <AnimatedNumber value={propertyWealth} />
            </div>
          </div>
        </button>

        {/* Kanan: Fever Mobile + 3 Mata Uang 3D + Musik + Pengaturan */}
        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto min-w-0">
          {isFeverActive && (
            <div className="sm:hidden flex items-center gap-0.5 bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-extrabold shadow animate-pulse tabular-nums shrink-0">
              <Flame className="w-2.5 h-2.5" />
              <span>2X</span>
            </div>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1 bg-gradient-to-b from-[#152D75] to-[#0D1E54] border border-blue-400/40 rounded-full pl-1.5 pr-0.5 py-0.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_3px_8px_rgba(2,6,23,0.45)] min-w-0">
            <Wallet className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="font-mono text-[10px] sm:text-xs font-bold text-white tabular-nums truncate max-w-[66px] sm:max-w-none">
              <AnimatedNumber value={state.cash} showDelta />
            </span>
            <button
              type="button"
              onClick={onQuickBuyJump}
              aria-label="Buka Peta Properti"
              className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center hover:bg-emerald-300 cursor-pointer shrink-0 shadow"
            >
              <Plus className="w-2.5 h-2.5 stroke-[3]" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 bg-gradient-to-b from-[#152D75] to-[#0D1E54] border border-fuchsia-400/40 rounded-full pl-1.5 pr-0.5 py-0.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_3px_8px_rgba(2,6,23,0.45)] shrink-0">
            <Gem className="w-3 h-3 text-fuchsia-400 shrink-0" />
            <span className="font-mono text-[10px] sm:text-xs font-bold text-fuchsia-200 tabular-nums">
              {state.diamonds.toLocaleString('id-ID')}
            </span>
            <button
              type="button"
              onClick={onQuickShopJump ?? onQuickBuyJump}
              aria-label="Buka Toko Berlian & Kartu"
              className="w-4 h-4 rounded-full bg-fuchsia-400 text-slate-950 flex items-center justify-center hover:bg-fuchsia-300 cursor-pointer shrink-0 shadow"
            >
              <Plus className="w-2.5 h-2.5 stroke-[3]" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 bg-gradient-to-b from-[#152D75] to-[#0D1E54] border border-amber-400/40 rounded-full pl-1.5 pr-0.5 py-0.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.12),0_3px_8px_rgba(2,6,23,0.45)] shrink-0">
            <Coins className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="font-mono text-[10px] sm:text-xs font-bold text-amber-200 tabular-nums">
              {Math.round(state.coins).toLocaleString('id-ID')}
            </span>
            <button
              type="button"
              onClick={onQuickSkillsJump}
              aria-label="Gunakan Koin"
              className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center hover:bg-amber-300 cursor-pointer shrink-0 shadow"
            >
              <Plus className="w-2.5 h-2.5 stroke-[3]" />
            </button>
          </div>

          <div className="hidden md:block">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={state.musicEnabled ? 'Matikan musik latar' : 'Nyalakan musik latar'}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 shadow ${
              state.musicEnabled
                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-300'
                : 'bg-[#102566] border-blue-400/30 text-blue-300'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Buka Pengaturan"
            className="w-8 h-8 rounded-full bg-[#102566] border border-blue-400/35 text-blue-100 hover:border-cyan-400 flex items-center justify-center cursor-pointer shrink-0 shadow"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
