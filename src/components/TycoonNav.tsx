import { Activity, Award, Building2, Gavel, Home, MapPin, ShoppingBag, Trophy } from 'lucide-react';
import { TycoonTab } from '../tycoon/types';

interface TycoonNavProps {
  activeTab: TycoonTab;
  onSelectTab: (tab: TycoonTab) => void;
  portfolioCount: number;
  offersCount: number;
  auctionsCount: number;
  feedCount: number;
}

export function TycoonNav({
  activeTab,
  onSelectTab,
  portfolioCount,
  offersCount,
  auctionsCount,
  feedCount,
}: TycoonNavProps) {
  const items: {
    id: TycoonTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: 'buy', label: 'Peta', icon: MapPin },
    {
      id: 'portfolio',
      label: 'Properti',
      icon: Building2,
      badge: portfolioCount > 0 ? portfolioCount : undefined,
    },
    {
      id: 'dashboard',
      label: 'Beranda',
      icon: Home,
      badge: offersCount > 0 ? offersCount : undefined,
    },
    {
      id: 'feed',
      label: 'Global',
      icon: Activity,
      badge: feedCount > 0 ? Math.min(99, feedCount) : undefined,
    },
    {
      id: 'marketplace',
      label: 'Lelang',
      icon: Gavel,
      badge: auctionsCount > 0 ? auctionsCount : undefined,
    },
    { id: 'shop', label: 'Toko', icon: ShoppingBag },
    { id: 'skills', label: 'Skill', icon: Award },
    { id: 'rank', label: 'Rank', icon: Trophy },
  ];

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-2 left-1.5 right-1.5 z-40 pointer-events-none flex justify-center"
    >
      <div className="pointer-events-auto w-full max-w-2xl bg-[#0F2466]/94 backdrop-blur-lg border border-blue-400/35 rounded-2xl px-1 py-1 shadow-[0_10px_28px_rgba(2,6,23,0.65)] grid grid-cols-8 gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[42px] px-0.5 flex flex-col items-center justify-center rounded-xl transition-all cursor-pointer ${
                active
                  ? 'bg-cyan-400/18 text-cyan-300 border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                  : 'text-blue-200/80 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <div className="relative">
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 min-w-[13px] h-3.5 px-1 rounded-full bg-emerald-400 text-slate-950 font-mono text-[8px] font-extrabold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[8.5px] sm:text-[9.5px] font-bold mt-0.5 whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
