/// <reference types="google.maps" />
import { useApiIsLoaded, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  ArrowUpDown,
  Clock,
  ExternalLink,
  Filter,
  Gavel,
  History,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildVenueFromPlace,
  formatCountdown,
  formatMoney,
  generateSyntheticParcels,
  getMarketplaceFeeRate,
  getPropertyTotalCards,
  WORLD_CITY_HUBS,
} from '../tycoon/economy';
import { AuctionListing, DiscoveredVenue, TycoonState } from '../tycoon/types';
import { HexPropertyBadge, PieShareIcon, PropertyHeroArt } from './LandlordPropertyVisuals';

interface MarketplaceViewProps {
  state: TycoonState;
  discoveredVenues: DiscoveredVenue[];
  onSeedAuctions: (venues: DiscoveredVenue[]) => void;
  onPlaceBid: (auctionId: string, bidAmount: number) => void;
  onInspectBidderName: (bidderName: string, bidderId?: string) => void;
}

type AuctionSort = 'ending' | 'bid' | 'value' | 'bids';
type AuctionFilter = 'all' | 'rare_5star' | 'mine_leading' | 'player_listings';

const SORT_LABELS: Record<AuctionSort, string> = {
  ending: 'Segera Berakhir',
  bid: 'Tawaran Tertinggi',
  value: 'Valuasi Tertinggi',
  bids: 'Paling Ramai',
};

const FILTER_LABELS: Record<AuctionFilter, string> = {
  all: 'Semua Lelang',
  rare_5star: 'Langka & 5★',
  mine_leading: 'Saya Memimpin',
  player_listings: 'Lelang Saya',
};

export function MarketplaceView({
  state,
  discoveredVenues,
  onSeedAuctions,
  onPlaceBid,
  onInspectBidderName,
}: MarketplaceViewProps) {
  const apiLoaded = useApiIsLoaded();
  const placesLib = useMapsLibrary('places');
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetchedGlobal, setHasFetchedGlobal] = useState(false);
  const [customBids, setCustomBids] = useState<Record<string, number>>({});
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<AuctionSort>('ending');
  const [filterBy, setFilterBy] = useState<AuctionFilter>('all');

  const feeRate = getMarketplaceFeeRate(state.skills);

  const fetchGlobalAuctionLots = useCallback(async () => {
    if (!state.onlineMode || !placesLib) {
      if (discoveredVenues.length > 0) {
        onSeedAuctions(discoveredVenues);
      } else {
        const hub = WORLD_CITY_HUBS[Math.floor(Math.random() * WORLD_CITY_HUBS.length)];
        onSeedAuctions(generateSyntheticParcels(hub.center.lat, hub.center.lng, 'all'));
      }
      return;
    }

    setIsLoading(true);
    try {
      const queries = [
        'international landmark tower',
        'central station plaza',
        'luxury resort hotel marina',
        'grand shopping mall financial center',
      ];
      const q = queries[Math.floor(Math.random() * queries.length)];
      const searchReq: google.maps.places.SearchByTextRequest & {
        internalUsageAttributionIds?: string[];
      } = {
        textQuery: q,
        fields: [
          'id',
          'displayName',
          'location',
          'formattedAddress',
          'primaryType',
          'googleMapsURI',
        ],
        maxResultCount: 10,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      };
      const { places } = await placesLib.Place.searchByText(searchReq);

      const mapped = (places || [])
        .map((p: google.maps.places.Place) => buildVenueFromPlace(p))
        .filter((v: DiscoveredVenue | null): v is DiscoveredVenue => v !== null);

      if (mapped.length > 0) {
        onSeedAuctions(mapped);
      } else if (discoveredVenues.length > 0) {
        onSeedAuctions(discoveredVenues);
      } else {
        const hub = WORLD_CITY_HUBS[Math.floor(Math.random() * WORLD_CITY_HUBS.length)];
        onSeedAuctions(generateSyntheticParcels(hub.center.lat, hub.center.lng, 'all'));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('OVER_QUERY_LIMIT') ||
        msg.includes('429') ||
        msg.includes('Quota')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (discoveredVenues.length > 0) {
        onSeedAuctions(discoveredVenues);
      } else {
        const hub = WORLD_CITY_HUBS[0];
        onSeedAuctions(generateSyntheticParcels(hub.center.lat, hub.center.lng, 'all'));
      }
    } finally {
      setIsLoading(false);
    }
  }, [placesLib, state.onlineMode, discoveredVenues, onSeedAuctions]);

  useEffect(() => {
    if (!hasFetchedGlobal && state.auctions.length === 0) {
      if (!state.onlineMode || (apiLoaded && placesLib) || discoveredVenues.length > 0) {
        setHasFetchedGlobal(true);
        void fetchGlobalAuctionLots();
      }
    }
  }, [
    apiLoaded,
    placesLib,
    state.onlineMode,
    hasFetchedGlobal,
    state.auctions.length,
    discoveredVenues.length,
    fetchGlobalAuctionLots,
  ]);

  const sortedAuctions: AuctionListing[] = useMemo(() => {
    const filtered = state.auctions.filter((lot) => {
      if (filterBy === 'rare_5star') {
        return Boolean(lot.isRare || lot.isLegendary || (lot.starRating ?? 1) >= 4);
      }
      if (filterBy === 'mine_leading') {
        return lot.highestBidder === state.playerName || lot.highestBidderId === state.playerId;
      }
      if (filterBy === 'player_listings') {
        return Boolean(lot.isPlayerListing);
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'bid') return b.currentBid - a.currentBid;
      if (sortBy === 'value') return b.valuation - a.valuation;
      if (sortBy === 'bids') return b.bidCount - a.bidCount;
      return a.secondsRemaining - b.secondsRemaining;
    });
  }, [state.auctions, filterBy, sortBy, state.playerName, state.playerId]);

  const cycleSort = () => {
    const order: AuctionSort[] = ['ending', 'bid', 'value', 'bids'];
    setSortBy(order[(order.indexOf(sortBy) + 1) % order.length]);
  };

  const cycleFilter = () => {
    const order: AuctionFilter[] = ['all', 'rare_5star', 'mine_leading', 'player_listings'];
    setFilterBy(order[(order.indexOf(filterBy) + 1) % order.length]);
  };

  const selectedLot = state.auctions.find((a) => a.id === selectedLotId) ?? null;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3.5 pb-28 space-y-3 relative">
      {/* Header Bursa Lelang */}
      <div className="card-3d rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-amber-300" />
            <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
              Bursa Lelang Properti Global
            </h2>
          </div>
          <p className="text-[11px] text-blue-200 mt-0.5">
            Ketuk tombol <span className="text-emerald-300 font-bold">CEK</span> untuk meninjau saham properti, riwayat tawar-menawar, dan pasang tawaranmu. Biaya pasar:{' '}
            <span className="font-mono font-semibold text-cyan-300">
              {Math.round(feeRate * 100)}%
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void fetchGlobalAuctionLots()}
            className="btn-3d inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-[11px] font-extrabold hover:bg-cyan-300 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Memuat...' : 'Cari Lelang Baru'}</span>
          </button>
        </div>
      </div>

      {/* Indikator Filter & Urutan Aktif */}
      <div className="flex items-center justify-between px-1 text-[10px] font-bold text-blue-200">
        <span>
          Menampilkan <span className="text-white font-mono">{sortedAuctions.length}</span> lelang ·{' '}
          <span className="text-emerald-300">{FILTER_LABELS[filterBy]}</span>
        </span>
        <span className="font-mono text-cyan-300">Urutan: {SORT_LABELS[sortBy]}</span>
      </div>

      {/* Daftar Lelang Stacked ala Landlord Go */}
      {sortedAuctions.length === 0 && !isLoading ? (
        <div className="card-3d rounded-2xl p-7 text-center">
          <Gavel className="w-8 h-8 text-cyan-400/60 mx-auto mb-2.5" />
          <h3 className="font-display text-sm font-bold text-white">
            Belum Ada Lelang Sesuai Filter
          </h3>
          <p className="text-xs text-blue-200 mt-1 mb-4">
            Muat daftar lelang baru atau reset filter untuk melihat semua penawaran aktif.
          </p>
          <div className="flex items-center justify-center gap-2">
            {filterBy !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterBy('all')}
                className="px-3.5 py-2 rounded-full border border-blue-400/35 text-xs font-bold text-cyan-200 hover:bg-white/5 cursor-pointer"
              >
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={() => void fetchGlobalAuctionLots()}
              className="btn-3d px-4 py-2 rounded-full bg-gradient-to-r from-emerald-300 to-teal-400 text-slate-950 text-xs font-extrabold hover:brightness-105 cursor-pointer"
            >
              Muat Lelang Global
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden border border-blue-400/35 shadow-[0_14px_34px_rgba(3,12,42,0.7)] divide-y-2 divide-[#071845]">
          {sortedAuctions.map((lot) => {
            const isLeading =
              lot.highestBidder === state.playerName ||
              lot.highestBidderId === state.playerId;
            const totalCards =
              lot.totalCards ??
              getPropertyTotalCards(lot.valuation, Boolean(lot.isLegendary), Boolean(lot.isRare));
            const urgent = lot.secondsRemaining <= 15;

            return (
              <div
                key={lot.id}
                onClick={() => setSelectedLotId(lot.id)}
                className="bg-gradient-to-b from-[#17419C] to-[#0E2B74] hover:from-[#1B4BB4] hover:to-[#113387] px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
              >
                {/* Kiri: Hex Badge + Total Kartu Saham */}
                <div className="flex flex-col items-center shrink-0 w-[64px]">
                  <HexPropertyBadge
                    category={lot.category}
                    isRare={lot.isRare}
                    isLegendary={lot.isLegendary}
                    starRating={lot.starRating}
                    valuation={lot.valuation}
                    size="sm"
                  />
                  <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono font-extrabold text-white tabular-nums">
                    <PieShareIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{totalCards.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Tengah: Nama Properti, Wilayah & Valuasi Dasar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-display text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
                      {lot.name}
                    </h3>
                    {lot.isPlayerListing && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-[9px] font-extrabold text-amber-200">
                        Milikmu
                      </span>
                    )}
                    {isLeading && !lot.isPlayerListing && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-400/20 border border-emerald-300/40 text-[9px] font-extrabold text-emerald-300">
                        Memimpin
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-sky-300 truncate mt-0.5">
                    {lot.regionLabel || lot.category} · {lot.sharePercent.toFixed(0)}% Saham
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-300 tabular-nums">
                    <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{formatMoney(lot.valuation)}</span>
                  </div>
                </div>

                {/* Kanan: Tawaran Saat Ini, Countdown + Gavel, Tombol CEK */}
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <div className="inline-flex items-center gap-1 bg-[#0B2363] border border-cyan-300/35 rounded-full px-2.5 py-0.5 font-mono text-[11px] sm:text-xs font-extrabold text-white tabular-nums shadow-inner">
                    <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{formatMoney(lot.currentBid)}</span>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
                    <span className={urgent ? 'text-rose-300 animate-pulse' : 'text-amber-200'}>
                      {formatCountdown(lot.secondsRemaining)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-blue-100">
                      <Gavel className="w-3 h-3 text-slate-200" />
                      <span>{lot.bidCount}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedLotId(lot.id);
                    }}
                    className="mt-0.5 px-4 py-1 rounded-full bg-gradient-to-b from-[#44EE66] to-[#139E35] border-b-2 border-[#0D6E23] text-white font-display text-[11px] font-extrabold tracking-wide shadow-[0_2px_10px_rgba(34,197,94,0.45)] hover:brightness-110 active:translate-y-px cursor-pointer"
                  >
                    CEK
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tombol Mengambang Sort & Filter Hijau ala Landlord Go */}
      <div className="fixed bottom-20 right-4 z-30 flex flex-col gap-2">
        <button
          type="button"
          onClick={cycleSort}
          title={`Urutkan: ${SORT_LABELS[sortBy]}`}
          className="w-11 h-11 rounded-xl bg-gradient-to-b from-[#44EE66] to-[#139E35] border-2 border-emerald-200/80 text-white shadow-[0_6px_18px_rgba(16,185,129,0.5)] flex items-center justify-center hover:brightness-110 cursor-pointer"
        >
          <ArrowUpDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={cycleFilter}
          title={`Filter: ${FILTER_LABELS[filterBy]}`}
          className="w-11 h-11 rounded-xl bg-gradient-to-b from-[#44EE66] to-[#139E35] border-2 border-emerald-200/80 text-white shadow-[0_6px_18px_rgba(16,185,129,0.5)] flex items-center justify-center hover:brightness-110 cursor-pointer"
        >
          <Filter className="w-5 h-5" />
        </button>
      </div>

      {/* Modal Inspeksi & Tawar-Menawar Lelang ("CEK") */}
      {selectedLot && (
        <AuctionInspectModal
          lot={selectedLot}
          state={state}
          feeRate={feeRate}
          chosenBid={Math.max(
            selectedLot.currentBid + selectedLot.minIncrement,
            customBids[selectedLot.id] ?? selectedLot.currentBid + selectedLot.minIncrement
          )}
          onSelectCustomBid={(amt) =>
            setCustomBids((prev) => ({ ...prev, [selectedLot.id]: amt }))
          }
          onPlaceBid={onPlaceBid}
          onInspectBidderName={onInspectBidderName}
          onClose={() => setSelectedLotId(null)}
        />
      )}
    </div>
  );
}

interface AuctionInspectModalProps {
  lot: AuctionListing;
  state: TycoonState;
  feeRate: number;
  chosenBid: number;
  onSelectCustomBid: (amt: number) => void;
  onPlaceBid: (auctionId: string, bidAmount: number) => void;
  onInspectBidderName: (bidderName: string, bidderId?: string) => void;
  onClose: () => void;
}

function AuctionInspectModal({
  lot,
  state,
  feeRate,
  chosenBid,
  onSelectCustomBid,
  onPlaceBid,
  onInspectBidderName,
  onClose,
}: AuctionInspectModalProps) {
  const isLeading =
    lot.highestBidder === state.playerName || lot.highestBidderId === state.playerId;
  const totalWithFee = Math.round(chosenBid * (1 + feeRate));
  const canBid = !isLeading && !lot.isPlayerListing && state.cash >= totalWithFee;
  const totalCards =
    lot.totalCards ??
    getPropertyTotalCards(lot.valuation, Boolean(lot.isLegendary), Boolean(lot.isRare));
  const lotCards = Math.max(1, Math.round((totalCards * lot.sharePercent) / 100));
  const urgent = lot.secondsRemaining <= 15;
  const history = lot.bidHistory || [];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#0D1E54] text-white rounded-t-3xl sm:rounded-3xl border border-cyan-400/35 overflow-hidden shadow-2xl animate-sheet-up max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Hero */}
        <div className="relative overflow-hidden bg-[#091538]">
          <PropertyHeroArt
            name={lot.name}
            category={lot.category}
            isRare={lot.isRare}
            isLegendary={lot.isLegendary}
            starRating={lot.starRating}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E54] via-[#0D1E54]/35 to-transparent pointer-events-none" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail lelang"
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-slate-950/70 border border-white/20 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 -mt-12 px-4 pb-3 flex items-end justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <HexPropertyBadge
                category={lot.category}
                isRare={lot.isRare}
                isLegendary={lot.isLegendary}
                starRating={lot.starRating}
                valuation={lot.valuation}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-cyan-300 truncate">
                  {lot.regionLabel || lot.category} · {lot.sharePercent.toFixed(1)}% ({lotCards.toLocaleString('id-ID')} Kartu)
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                  {lot.name}
                </h3>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[11px] font-extrabold tabular-nums shrink-0 ${
                urgent
                  ? 'bg-rose-500/25 border border-rose-400/50 text-rose-200 animate-pulse'
                  : 'bg-amber-400/20 border border-amber-300/40 text-amber-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatCountdown(lot.secondsRemaining)}</span>
            </span>
          </div>
        </div>

        {/* Konten Penawaran */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="card-3d-sub rounded-xl p-2.5">
              <div className="text-[10px] text-blue-200">Tawaran Tertinggi Saat Ini</div>
              <div className="font-mono text-base font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {formatMoney(lot.currentBid)}
              </div>
              <div className="text-[10px] text-cyan-200 mt-0.5 font-mono">
                Valuasi: {formatMoney(lot.valuation)}
              </div>
            </div>

            <div className="card-3d-sub rounded-xl p-2.5 text-right">
              <div className="text-[10px] text-blue-200">Pemimpin Lelang ({lot.bidCount}x)</div>
              <button
                type="button"
                onClick={() => onInspectBidderName(lot.highestBidder, lot.highestBidderId)}
                className={`font-display text-xs sm:text-sm font-extrabold truncate max-w-full hover:underline cursor-pointer mt-0.5 ${
                  isLeading ? 'text-emerald-300' : 'text-cyan-200'
                }`}
              >
                {lot.highestBidder}
              </button>
              <div className="text-[10px] text-blue-200/80 mt-0.5 inline-flex items-center justify-end gap-1">
                <PieShareIcon className="w-3 h-3" />
                <span>Total {totalCards.toLocaleString('id-ID')} Kartu</span>
              </div>
            </div>
          </div>

          {/* Preset Kenaikan Penawaran */}
          {!lot.isPlayerListing && !isLeading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-cyan-200">Pilih Kenaikan Penawaran</span>
                <span className="font-mono text-blue-200">
                  Total + Biaya ({Math.round(feeRate * 100)}%):{' '}
                  <strong className="text-white">{formatMoney(totalWithFee)}</strong>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                {[1, 2, 4].map((mult) => {
                  const amt = lot.currentBid + lot.minIncrement * mult;
                  const active = chosenBid === amt;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => onSelectCustomBid(amt)}
                      className={`py-2 rounded-xl border font-extrabold cursor-pointer transition-all ${
                        active
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                          : 'bg-[#162C6E] text-blue-100 border-blue-400/30 hover:border-cyan-300/50'
                      }`}
                    >
                      +{formatMoney(lot.minIncrement * mult)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tombol Aksi Tawar */}
          <div className="flex items-center gap-2">
            {lot.isPlayerListing ? (
              <div className="flex-1 min-h-[42px] rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Ini Lelang Properti Milikmu</span>
              </div>
            ) : isLeading ? (
              <div className="flex-1 min-h-[42px] rounded-xl bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Kamu Sedang Memimpin Lelang Ini</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canBid}
                onClick={() => onPlaceBid(lot.id, chosenBid)}
                className="btn-3d flex-1 min-h-[42px] px-3 rounded-xl bg-gradient-to-b from-[#44EE66] to-[#139E35] border-b-2 border-[#0D6E23] text-white font-mono text-xs font-extrabold hover:brightness-110 disabled:from-slate-700 disabled:to-slate-700 disabled:border-slate-800 disabled:text-slate-400 cursor-pointer tabular-nums"
              >
                {state.cash >= totalWithFee
                  ? `Tawar ${formatMoney(chosenBid)} (Total ${formatMoney(totalWithFee)})`
                  : `Kas Tidak Cukup (Butuh ${formatMoney(totalWithFee)})`}
              </button>
            )}

            {lot.googleMapsUri && (
              <a
                href={lot.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Lihat ${lot.name} di Google Maps`}
                className="w-11 h-11 inline-flex items-center justify-center rounded-xl border border-blue-400/35 text-cyan-300 hover:bg-white/5 shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

          {/* Riwayat Penawaran Langsung */}
          <div className="rounded-xl bg-[#091538] border border-blue-400/25 p-3 space-y-1.5 max-h-40 overflow-y-auto">
            <div className="flex items-center justify-between text-[10px] font-bold text-cyan-200">
              <span className="inline-flex items-center gap-1">
                <History className="w-3.5 h-3.5" />
                <span>Riwayat Penawaran Langsung</span>
              </span>
              <span className="font-mono text-blue-300">{history.length} Entri</span>
            </div>
            {history.length === 0 ? (
              <div className="text-[11px] text-blue-200/75">
                {lot.highestBidder} membuka penawaran pada {formatMoney(lot.currentBid)}.
              </div>
            ) : (
              history.map((h, idx) => (
                <div
                  key={`${h.timestamp}-${idx}`}
                  className="flex items-center justify-between text-[11px] font-mono py-1 border-b border-blue-400/10 last:border-0"
                >
                  <button
                    type="button"
                    onClick={() => onInspectBidderName(h.bidderName, h.bidderId)}
                    className="font-sans font-semibold text-white hover:text-cyan-300 truncate cursor-pointer text-left"
                  >
                    {h.bidderName}
                  </button>
                  <span className="text-emerald-400 font-bold shrink-0">
                    {formatMoney(h.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
