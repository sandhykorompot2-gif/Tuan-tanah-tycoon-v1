import * as d3 from 'd3';
import { TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { formatMoney, getPropertyDailyRentEstimate } from '../tycoon/economy';
import { DiscoveredVenue, RentHistoryPoint, TycoonState } from '../tycoon/types';

interface PropertyTrendPanelProps {
  state: TycoonState;
  nearbyVenues: DiscoveredVenue[];
  compact?: boolean;
}

export function PropertyTrendPanel({
  state,
  nearbyVenues,
  compact = false,
}: PropertyTrendPanelProps) {
  const { avgAppreciationPct, avgNearbyValue, sessionRentRate, topCategory, pathData, areaData } =
    useMemo(() => {
      const history: RentHistoryPoint[] =
        state.rentHistory.length >= 2
          ? state.rentHistory
          : [
              { timestamp: Date.now() - 60000, totalRent: 0, avgPropertyYieldPct: 12.0 },
              {
                timestamp: Date.now(),
                totalRent: state.totalRentCollected,
                avgPropertyYieldPct: 12.0 + Math.min(8.5, state.totalRentCollected / 4500),
              },
            ];

      const nearbyCount = Math.max(1, nearbyVenues.length);
      const totalVal = nearbyVenues.reduce((s, v) => s + v.valuation, 0);
      const avgVal = nearbyVenues.length > 0 ? Math.round(totalVal / nearbyCount) : 48000;

      // Calculate session rent appreciation % from owned properties + nearby check-in velocity
      const ownedRentBoost = state.properties.reduce((sum, p) => {
        const estDaily = getPropertyDailyRentEstimate(p, state.skills, state.agentSkills);
        const ratio = estDaily > 0 ? Math.min(12, (p.totalRentEarned / estDaily) * 18) : 0;
        return sum + ratio;
      }, 0);

      const nearbyTrafficAvg =
        nearbyVenues.length > 0
          ? nearbyVenues.reduce((s, v) => s + v.dailyCheckins, 0) / nearbyCount
          : 28;
      const baseMomentum = 2.4 + Math.min(6.5, nearbyTrafficAvg / 14);
      const avgPct = Math.round((baseMomentum + ownedRentBoost) * 10) / 10;

      // Find top performing nearby category
      const catCounts: Record<string, number> = {};
      for (const v of nearbyVenues) {
        catCounts[v.category] = (catCounts[v.category] || 0) + v.dailyCheckins;
      }
      const bestCat =
        Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Properti Komersial';

      // Build D3 SVG sparkline path
      const w = 220;
      const h = 48;
      const xScale = d3
        .scaleLinear()
        .domain([0, Math.max(1, history.length - 1)])
        .range([2, w - 2]);

      const vals = history.map((pt, idx) => pt.avgPropertyYieldPct + idx * 0.25);
      const minV = (d3.min(vals) ?? 10) - 0.5;
      const maxV = (d3.max(vals) ?? 15) + 0.5;
      const yScale = d3.scaleLinear().domain([minV, maxV]).range([h - 4, 4]);

      const lineGen = d3
        .line<number>()
        .x((_, i) => xScale(i))
        .y((d) => yScale(d))
        .curve(d3.curveMonotoneX);

      const areaGen = d3
        .area<number>()
        .x((_, i) => xScale(i))
        .y0(h)
        .y1((d) => yScale(d))
        .curve(d3.curveMonotoneX);

      return {
        avgAppreciationPct: avgPct,
        avgNearbyValue: avgVal,
        sessionRentRate: state.totalRentCollected,
        topCategory: bestCat,
        pathData: lineGen(vals) || '',
        areaData: areaGen(vals) || '',
      };
    }, [state.rentHistory, state.totalRentCollected, state.properties, state.skills, state.agentSkills, nearbyVenues]);

  return (
    <div className="rounded-2xl bg-[#102566] border border-cyan-400/35 p-4 text-white shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tren Nilai Properti Terdekat</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-xl font-extrabold text-emerald-400 tabular-nums">
              +{avgAppreciationPct.toFixed(1)}%
            </span>
            <span className="text-xs text-blue-200">
              rata-rata kenaikan sesi ini
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 220 48"
          className={compact ? 'w-28 h-10 shrink-0' : 'w-36 h-12 shrink-0'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {areaData && <path d={areaData} fill="url(#trendGrad)" />}
          {pathData && (
            <path d={pathData} fill="none" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
          )}
        </svg>
      </div>

      <div className="mt-3 pt-2.5 border-t border-blue-400/20 grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
        <div>
          <div className="font-sans text-blue-300 text-[10px]">Rata-rata Area</div>
          <div className="font-bold text-white">{formatMoney(avgNearbyValue)}</div>
        </div>
        <div>
          <div className="font-sans text-blue-300 text-[10px]">Sewa Sesi</div>
          <div className="font-bold text-emerald-400">+{formatMoney(sessionRentRate)}</div>
        </div>
        <div className="text-right">
          <div className="font-sans text-blue-300 text-[10px]">Sektor Terpanas</div>
          <div className="font-sans font-bold text-cyan-200 truncate">{topCategory}</div>
        </div>
      </div>
    </div>
  );
}
