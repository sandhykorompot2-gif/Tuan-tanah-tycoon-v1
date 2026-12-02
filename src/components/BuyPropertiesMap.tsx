/// <reference types="google.maps" />
import {
  AdvancedMarker,
  Map as GoogleMap,
  MapMouseEvent,
  useApiIsLoaded,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudLightning,
  CloudRain,
  Compass,
  ExternalLink,
  Gem,
  Gift,
  Globe,
  Handshake,
  LocateFixed,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plane,
  Plus,
  Printer,
  Radar,
  RefreshCw,
  Repeat,
  Sun,
  Timer,
  Users,
  Wallet,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAvatarById } from '../tycoon/avatars';
import {
  buildVenueFromPlace,
  buildVenueShareholders,
  calculateTerritorySharePurchase,
  computeSkipDiamondCost,
  deriveVenueEconomics,
  distanceMeters,
  doesVenueMatchTimedEvent,
  formatCategory,
  formatCountdown,
  formatDistance,
  formatMoney,
  generateSyntheticParcels,
  getAgentLocalTerritories,
  getAgentNegotiatorDiscount,
  getAgentTravelModeLabel,
  getMaxPropertySlots,
  getNearbyLegendaryLandmarks,
  getPaperworkSeconds,
  getPropertyTotalCards,
  getScanRadiusMeters,
  getTerritoryShareCardCost,
  getTerritoryShareCardRatePerPct,
  getWeatherModifiers,
  isAgentInCountryCapital,
  isLikelyOcean,
  isVipActive,
  WORLD_CITY_HUBS,
  WORLD_TERRITORIES,
} from '../tycoon/economy';
import {
  AgentTravelState,
  AutoInvestRule,
  DiscoveredVenue,
  OnlinePlayerInfo,
  OwnedProperty,
  SharedShareholder,
  TerritoryTier,
  TycoonState,
  WeatherInfo,
} from '../tycoon/types';
import { FallbackInteractiveMap } from './FallbackInteractiveMap';
import { FramedAvatar } from './FramedAvatar';
import {
  HexPropertyBadge,
  PieShareIcon,
  PropertyHeroArt,
  SharePrinterCardVisual,
} from './LandlordPropertyVisuals';
import { PropertyTrendPanel } from './PropertyTrendPanel';
import { WeatherParticleOverlay } from './WeatherParticleOverlay';

interface BuyPropertiesMapProps {
  state: TycoonState;
  venues: DiscoveredVenue[];
  onlinePlayers: OnlinePlayerInfo[];
  propertyHolders: Record<string, SharedShareholder[]>;
  weatherInfo: WeatherInfo;
  useFallbackMap?: boolean;
  onVenuesDiscovered: (venues: DiscoveredVenue[]) => void;
  onPlayerLocationUpdate: (lat: number, lng: number, label?: string) => void;
  onDispatchAgent: (lat: number, lng: number, label: string) => void;
  onSkipAgentTravel: () => void;
  onSkipAgentCooldown: () => void;
  onOpenGiftBoxes: () => void;
  onBuyShares: (venue: DiscoveredVenue, sharePercent: number, isBuyout: boolean) => void;
  onPrintShareCard: (venue: DiscoveredVenue) => void;
  onMakeShareOffer: (
    venue: DiscoveredVenue,
    targetOwnerId: string,
    targetOwnerName: string,
    isOnlinePlayer: boolean,
    sharePercent: number,
    offerAmount: number
  ) => { ok: boolean; message: string };
  onQuickSellShares: (placeId: string, sharePercent: number) => void;
  onToggleAutoInvest: (rule: Omit<AutoInvestRule, 'enabled'>, enabled: boolean) => void;
  onInspectOnlinePlayer: (player: OnlinePlayerInfo) => void;
}

type CategoryFilter =
  | 'all'
  | 'rare'
  | 'available'
  | 'food'
  | 'stay_retail'
  | 'transit_landmark';

type SidebarMode = 'nearby' | 'territories';
type TerritoryFilter = 'all' | TerritoryTier;

interface GoogleMapsEngineProps {
  initialCenter: { lat: number; lng: number };
  state: TycoonState;
  liveAgentPos: { lat: number; lng: number };
  travelRemainingSec: number;
  otherOnlineAgents: OnlinePlayerInfo[];
  filteredVenues: DiscoveredVenue[];
  ownedById: Record<string, OwnedProperty>;
  selectedVenue: DiscoveredVenue | null;
  poppingVenues: Record<string, number>;
  nowMs: number;
  agentMarkerRef: React.MutableRefObject<HTMLDivElement | null>;
  onApiLoadedChange: (loaded: boolean) => void;
  onPlacesLibChange: (lib: google.maps.PlacesLibrary | null) => void;
  onMapChange: (map: google.maps.Map | null) => void;
  onIdle: () => void;
  onMapClick: (e: MapMouseEvent) => void;
  onSelectVenue: (venue: DiscoveredVenue) => void;
  onInspectOnlinePlayer: (player: OnlinePlayerInfo) => void;
}

function GoogleMapsEngine({
  initialCenter,
  state,
  liveAgentPos,
  travelRemainingSec,
  otherOnlineAgents,
  filteredVenues,
  ownedById,
  selectedVenue,
  poppingVenues,
  nowMs,
  agentMarkerRef,
  onApiLoadedChange,
  onPlacesLibChange,
  onMapChange,
  onIdle,
  onMapClick,
  onSelectVenue,
  onInspectOnlinePlayer,
}: GoogleMapsEngineProps) {
  const apiLoaded = useApiIsLoaded();
  const placesLib = useMapsLibrary('places');
  const map = useMap();

  useEffect(() => {
    onApiLoadedChange(apiLoaded);
  }, [apiLoaded, onApiLoadedChange]);

  useEffect(() => {
    onPlacesLibChange(placesLib ?? null);
  }, [placesLib, onPlacesLibChange]);

  useEffect(() => {
    onMapChange(map ?? null);
    return () => onMapChange(null);
  }, [map, onMapChange]);

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      colorScheme="DARK"
      defaultCenter={initialCenter}
      defaultZoom={15}
      minZoom={2}
      maxZoom={21}
      gestureHandling="greedy"
      disableDefaultUI={true}
      zoomControl={false}
      streetViewControl={false}
      mapTypeControl={false}
      onIdle={onIdle}
      onClick={onMapClick}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      {state.playerLat !== null && state.playerLng !== null && (
        <AdvancedMarker
          position={{ lat: state.playerLat, lng: state.playerLng }}
          title={`Anda - Lokasi GPS Nyata (${state.playerName})`}
        >
          <div className="relative flex flex-col items-center pointer-events-none">
            <div className="w-8 h-8 rounded-full bg-cyan-400/30 border-2 border-cyan-300 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.85)]">
              <div className="w-3 h-3 rounded-full bg-white animate-pulse" />
            </div>
            <span className="mt-0.5 px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 font-mono text-[8px] font-extrabold shadow">
              Anda (GPS)
            </span>
          </div>
        </AdvancedMarker>
      )}

      <AdvancedMarker
        position={liveAgentPos}
        title={`Agen ${state.playerName} (Lv.${state.agentLevel})`}
      >
        <div ref={agentMarkerRef} className="relative flex flex-col items-center">
          <div>
            <FramedAvatar
              avatarId={state.avatarId}
              frameId={state.frameId}
              alt={state.playerName}
              size="sm"
            />
          </div>
          <span className="mt-0.5 px-1.5 py-0.2 rounded-full bg-emerald-400 text-slate-950 font-mono text-[8px] font-extrabold shadow inline-flex items-center gap-0.5">
            {state.agentTravel ? (
              <>
                <Plane className="w-2.5 h-2.5" />
                <span>{formatCountdown(travelRemainingSec)}</span>
              </>
            ) : (
              <span>Agen Lv.{state.agentLevel}</span>
            )}
          </span>
        </div>
      </AdvancedMarker>

      {otherOnlineAgents.map((op) => (
        <AdvancedMarker
          key={`agent-${op.id}`}
          position={{ lat: op.lat, lng: op.lng }}
          title={`${op.name} (Lv.${op.level})`}
          onClick={() => onInspectOnlinePlayer(op)}
        >
          <div className="relative flex flex-col items-center cursor-pointer">
            <FramedAvatar
              avatarId={op.avatarId}
              frameId={op.frameId}
              alt={op.name}
              size="xs"
            />
            <span className="mt-0.5 px-1 rounded bg-sky-500 text-slate-950 font-mono text-[8px] font-bold">
              {op.name.slice(0, 8)}
            </span>
          </div>
        </AdvancedMarker>
      ))}

      {!state.agentTravel &&
        filteredVenues.map((v, idx) => {
          const owned = ownedById[v.placeId];
          const isSelected = selectedVenue?.placeId === v.placeId;
          const upgradeCount = owned
            ? Object.values(owned.amenities).reduce((a, b) => a + b, 0)
            : 0;
          const upgradedAt = state.recentUpgrades[v.placeId] || owned?.lastUpgradedAt || 0;
          const justUpgraded = upgradedAt > 0 && nowMs - upgradedAt < 25000;
          const popAt = poppingVenues[v.placeId];
          const shouldPop = popAt !== undefined;

          return (
            <AdvancedMarker
              key={v.placeId}
              position={{ lat: v.lat, lng: v.lng }}
              title={v.name}
              onClick={() => onSelectVenue(v)}
            >
              <div
                style={shouldPop ? { animationDelay: `${(idx % 8) * 45}ms` } : undefined}
                className={`prop-3d-stage cursor-pointer ${
                  shouldPop ? 'animate-marker-pop' : ''
                }`}
              >
                <div
                  className={`prop-3d-marker ${
                    isSelected ? 'prop-3d-marker-selected scale-115' : ''
                  }`}
                >
                <HexPropertyBadge
                  category={v.category}
                  isOwned={Boolean(owned)}
                  isFullRival={v.rivalPercent >= 100}
                  isRare={v.isRare}
                  isLegendary={v.isLegendary}
                  starRating={v.starRating}
                  upgradeLevel={upgradeCount}
                  justUpgraded={justUpgraded}
                  valuation={v.valuation}
                  badgeText={owned ? `${owned.ownedPercent.toFixed(0)}%` : undefined}
                  size="sm"
                />
                </div>
              </div>
            </AdvancedMarker>
          );
        })}
    </GoogleMap>
  );
}

export function BuyPropertiesMap({
  state,
  venues,
  onlinePlayers,
  propertyHolders,
  weatherInfo,
  useFallbackMap = false,
  onVenuesDiscovered,
  onPlayerLocationUpdate,
  onDispatchAgent,
  onSkipAgentTravel,
  onSkipAgentCooldown,
  onOpenGiftBoxes,
  onBuyShares,
  onPrintShareCard,
  onMakeShareOffer,
  onQuickSellShares,
  onToggleAutoInvest,
  onInspectOnlinePlayer,
}: BuyPropertiesMapProps) {
  const [mapsErrorFallback, setMapsErrorFallback] = useState(false);
  const [apiLoaded, setApiLoaded] = useState(false);
  const [placesLib, setPlacesLib] = useState<google.maps.PlacesLibrary | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [fallbackZoom, setFallbackZoom] = useState<number>(15);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const effectiveFallbackMap = Boolean(useFallbackMap || mapsErrorFallback);

  const initialCoords = {
    lat: state.playerLat ?? state.agentLat ?? WORLD_CITY_HUBS[0].center.lat,
    lng: state.playerLng ?? state.agentLng ?? WORLD_CITY_HUBS[0].center.lng,
  };

  const [viewportCenter, setViewportCenter] = useState<{ lat: number; lng: number }>(initialCoords);
  const [activeCityId, setActiveCityId] = useState<string>('gps');
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('nearby');
  const [territoryFilter, setTerritoryFilter] = useState<TerritoryFilter>('all');
  const [isFullMapView, setIsFullMapView] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [selectedVenue, setSelectedVenue] = useState<DiscoveredVenue | null>(null);
  const [shareToBuy, setShareToBuy] = useState<number>(10);
  const [hasAutoScanned, setHasAutoScanned] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const gpsCenteredOnceRef = useRef(false);
  const prevTravelRef = useRef<AgentTravelState | null>(state.agentTravel);
  const agentMarkerRef = useRef<HTMLDivElement | null>(null);
  const seenVenueIdsRef = useRef<Set<string>>(new Set());
  const [poppingVenues, setPoppingVenues] = useState<Record<string, number>>({});

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onQuota = () => setMapsErrorFallback(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Deteksi dialog error Google Maps JS ("Halaman ini tidak dapat memuat Google Maps" / "For development purposes only") lalu ganti otomatis ke Peta Interaktif
  useEffect(() => {
    if (effectiveFallbackMap) return;
    const checkDomForMapsError = () => {
      const container = mapContainerRef.current;
      const targets: Element[] = [];
      if (container) targets.push(container);
      const gmDialogs = document.querySelectorAll('.gm-err-container, .dismissButton');
      gmDialogs.forEach((d) => targets.push(d));
      for (const el of targets) {
        if (el.classList.contains('gm-err-container') || el.querySelector('.gm-err-container')) {
          setMapsErrorFallback(true);
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
        const txt = (el.textContent || '').toLowerCase();
        if (
          txt.includes('for development purposes only') ||
          txt.includes('tidak dapat memuat google maps') ||
          txt.includes("can't load google maps")
        ) {
          setMapsErrorFallback(true);
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }
      }
    };
    const observer = new MutationObserver(checkDomForMapsError);
    if (mapContainerRef.current) {
      observer.observe(mapContainerRef.current, { childList: true, subtree: true });
    }
    const pollId = window.setInterval(checkDomForMapsError, 1200);
    return () => {
      observer.disconnect();
      window.clearInterval(pollId);
    };
  }, [effectiveFallbackMap]);

  // Batas waktu 7.5 detik jika Google Maps tidak kunjung siap
  useEffect(() => {
    if (effectiveFallbackMap || apiLoaded) return;
    const timeoutId = window.setTimeout(() => {
      setMapsErrorFallback(true);
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }, 7500);
    return () => window.clearTimeout(timeoutId);
  }, [effectiveFallbackMap, apiLoaded]);

  const panToCoords = useCallback(
    (coords: { lat: number; lng: number }, zoomLevel?: number) => {
      setViewportCenter(coords);
      if (typeof zoomLevel === 'number') {
        setFallbackZoom(Math.max(2, Math.min(18, zoomLevel)));
      }
      if (map && !effectiveFallbackMap) {
        map.panTo(coords);
        if (typeof zoomLevel === 'number') {
          map.setZoom(zoomLevel);
        }
      }
    },
    [map, effectiveFallbackMap]
  );

  // Lacak properti yang baru muncul di peta agar memicu animasi pop-in halus
  useEffect(() => {
    if (venues.length === 0) return;
    const newlyFound: string[] = [];
    venues.forEach((v) => {
      if (!seenVenueIdsRef.current.has(v.placeId)) {
        seenVenueIdsRef.current.add(v.placeId);
        newlyFound.push(v.placeId);
      }
    });
    if (newlyFound.length > 0) {
      const now = Date.now();
      setPoppingVenues((prev) => {
        const next = { ...prev };
        newlyFound.forEach((id, idx) => {
          next[id] = now + idx * 45;
        });
        return next;
      });
    }
  }, [venues]);

  // Pelacakan GPS Pemain Real-Time (berjalan di dunia nyata menggerakkan ikon Pemain secara langsung)
  useEffect(() => {
    if (!state.gpsEnabled || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        onPlayerLocationUpdate(latitude, longitude, 'Lokasi GPS Nyata');
        if (!gpsCenteredOnceRef.current) {
          gpsCenteredOnceRef.current = true;
          panToCoords({ lat: latitude, lng: longitude });
        }
      },
      () => {
        // Diam-diam lanjutkan jika izin GPS belum diberikan
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [state.gpsEnabled, panToCoords, onPlayerLocationUpdate]);

  // Posisi Agen real-time saat penerbangan pesawat berlangsung
  const liveAgentPos = useMemo(() => {
    const tr = state.agentTravel;
    if (!tr) {
      return { lat: state.agentLat, lng: state.agentLng };
    }
    const total = Math.max(1, tr.arrivesAt - tr.startedAt);
    const progress = Math.max(0, Math.min(1, (nowMs - tr.startedAt) / total));
    return {
      lat: tr.fromLat + (tr.targetLat - tr.fromLat) * progress,
      lng: tr.fromLng + (tr.targetLng - tr.fromLng) * progress,
    };
  }, [state.agentTravel, state.agentLat, state.agentLng, nowMs]);

  const travelRemainingSec = state.agentTravel
    ? Math.max(0, Math.ceil((state.agentTravel.arrivesAt - nowMs) / 1000))
    : 0;
  const skipDiamondCost = computeSkipDiamondCost(travelRemainingSec);

  const cooldownRemainingSec = Math.max(
    0,
    Math.ceil((state.agentCooldownUntil - nowMs) / 1000)
  );
  const skipCooldownCost = Math.max(1, Math.ceil(cooldownRemainingSec / 10));

  const scanRadius = getScanRadiusMeters(state.skills, state.agentSkills);
  const maxSlots = getMaxPropertySlots(state.skills);
  const giftReady = nowMs >= state.nextGiftBoxAt;
  const giftCooldownSec = Math.max(0, Math.ceil((state.nextGiftBoxAt - nowMs) / 1000));
  const giftMin = Math.floor(giftCooldownSec / 60);
  const giftSec = giftCooldownSec % 60;

  const ownedById = useMemo(() => {
    const record: Record<string, OwnedProperty> = {};
    for (const p of state.properties) {
      record[p.placeId] = p;
    }
    return record;
  }, [state.properties]);

  const weatherMods = getWeatherModifiers(weatherInfo.condition);

  const agentDistanceToGps =
    state.playerLat !== null && state.playerLng !== null
      ? distanceMeters(liveAgentPos.lat, liveAgentPos.lng, state.playerLat, state.playerLng)
      : 0;

  // Filter daftar properti di sekitar Agen
  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      if (filter === 'rare') return Boolean(v.isRare || v.isLegendary);
      if (filter === 'available') {
        const owned = ownedById[v.placeId];
        const myPct = owned ? owned.ownedPercent : 0;
        const onlinePct = (propertyHolders[v.placeId] || [])
          .filter((h) => h.ownerId !== state.playerId)
          .reduce((s, h) => s + h.percent, 0);
        return 100 - myPct - v.rivalPercent - onlinePct >= 1;
      }
      if (filter === 'food') {
        const c = v.category.toLowerCase();
        return (
          c.includes('kafe') ||
          c.includes('kopi') ||
          c.includes('restoran') ||
          c.includes('roti') ||
          c.includes('cafe') ||
          c.includes('restaurant')
        );
      }
      if (filter === 'stay_retail') {
        const c = v.category.toLowerCase();
        return (
          c.includes('hotel') ||
          c.includes('belanja') ||
          c.includes('toserba') ||
          c.includes('supermarket') ||
          c.includes('toko') ||
          c.includes('mall')
        );
      }
      if (filter === 'transit_landmark') {
        const c = v.category.toLowerCase();
        return (
          c.includes('stasiun') ||
          c.includes('transit') ||
          c.includes('bandara') ||
          c.includes('ikon') ||
          c.includes('bintang 5') ||
          c.includes('museum') ||
          c.includes('taman') ||
          c.includes('wisata') ||
          c.includes('stadion')
        );
      }
      return true;
    });
  }, [venues, filter, ownedById, propertyHolders, state.playerId]);

  const runNearbyScan = useCallback(
    async (
      targetCenter: { lat: number; lng: number },
      catFilter: CategoryFilter,
      mergeWithExisting = false
    ) => {
      setIsScanning(true);
      setScanNotice(null);

      const finishWithVenues = (incoming: DiscoveredVenue[]) => {
        if (mergeWithExisting && venues.length > 0) {
          const seen = new Set(incoming.map((v) => v.placeId));
          const merged = [...incoming, ...venues.filter((v) => !seen.has(v.placeId))].slice(0, 54);
          onVenuesDiscovered(merged);
        } else {
          onVenuesDiscovered(incoming);
        }
      };

      // Pastikan TIDAK ADA properti muncul di lautan terbuka
      if (isLikelyOcean(targetCenter.lat, targetCenter.lng)) {
        finishWithVenues([]);
        setScanNotice(
          'Area perairan / laut terbuka terdeteksi. Tidak ada properti nyata di laut — kirim Agen ke wilayah daratan.'
        );
        setIsScanning(false);
        return;
      }

      const legendaryNearby = getNearbyLegendaryLandmarks(
        targetCenter.lat,
        targetCenter.lng,
        Math.max(scanRadius * 2, 12000)
      );

      if (!state.onlineMode || effectiveFallbackMap || !placesLib) {
        if (state.onlineMode) {
          try {
            const radiusOsm = Math.min(3200, Math.max(1200, scanRadius));
            const osmQuery = `[out:json][timeout:5];(node["name"]["amenity"~"cafe|restaurant|bakery|bank|hospital|university|cinema|hotel"](around:${radiusOsm},${targetCenter.lat},${targetCenter.lng});node["name"]["tourism"~"hotel|museum|attraction|viewpoint|theme_park"](around:${radiusOsm},${targetCenter.lat},${targetCenter.lng});node["name"]["shop"~"mall|supermarket|department_store"](around:${radiusOsm},${targetCenter.lat},${targetCenter.lng});node["name"]["leisure"~"park|stadium|fitness_centre"](around:${radiusOsm},${targetCenter.lat},${targetCenter.lng});node["name"]["railway"~"station|subway_entrance"](around:${radiusOsm},${targetCenter.lat},${targetCenter.lng}););out body 22;`;
            const ac = new AbortController();
            const timer = window.setTimeout(() => ac.abort(), 5000);
            const res = await fetch('https://overpass-api.de/api/interpreter', {
              method: 'POST',
              body: `data=${encodeURIComponent(osmQuery)}`,
              headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
              signal: ac.signal,
            });
            window.clearTimeout(timer);
            if (res.ok) {
              const json = (await res.json()) as {
                elements?: Array<{
                  id: number;
                  lat: number;
                  lon: number;
                  tags?: Record<string, string>;
                }>;
              };
              const osmVenues: DiscoveredVenue[] = [];
              for (const el of json.elements || []) {
                if (!el.lat || !el.lon || !el.tags?.name) continue;
                if (isLikelyOcean(el.lat, el.lon)) continue;
                const t = el.tags;
                const rawType =
                  t.tourism === 'attraction' || t.tourism === 'viewpoint' || t.tourism === 'theme_park'
                    ? 'tourist_attraction'
                    : t.tourism === 'museum'
                      ? 'museum'
                      : t.tourism === 'hotel' || t.amenity === 'hotel'
                        ? 'hotel'
                        : t.amenity === 'cinema'
                          ? 'movie_theater'
                          : t.amenity === 'cafe'
                            ? 'cafe'
                            : t.amenity === 'restaurant'
                              ? 'restaurant'
                              : t.amenity === 'bakery'
                                ? 'bakery'
                                : t.shop === 'mall'
                                  ? 'shopping_mall'
                                  : t.shop === 'supermarket'
                                    ? 'supermarket'
                                    : t.shop === 'department_store'
                                      ? 'department_store'
                                      : t.railway
                                        ? 'train_station'
                                        : t.leisure === 'stadium'
                                          ? 'stadium'
                                          : t.leisure === 'park'
                                            ? 'park'
                                            : t.amenity || 'store';
                const pid = `osm-${el.id}`;
                const econ = deriveVenueEconomics(pid, rawType, t.name);
                const category = formatCategory(rawType);
                const addrParts = [t['addr:street'], t['addr:city'] || t['addr:suburb']].filter(Boolean);
                osmVenues.push({
                  placeId: pid,
                  name: t.name,
                  address: addrParts.length > 0 ? addrParts.join(', ') : `${el.lat.toFixed(4)}, ${el.lon.toFixed(4)}`,
                  category,
                  lat: el.lat,
                  lng: el.lon,
                  valuation: econ.valuation,
                  dailyCheckins: econ.dailyCheckins,
                  rivalPercent: econ.rivalPercent,
                  rivalOwnerName: econ.rivalOwnerName,
                  rivalAvatarId: econ.rivalAvatarId,
                  isRare: econ.isRare,
                  isLegendary: econ.isLegendary,
                  starRating: econ.starRating,
                  diamondCostPer10Pct: 0,
                  totalCards: getPropertyTotalCards(econ.valuation, econ.isLegendary, econ.isRare),
                });
              }

              const combinedOsm = [...legendaryNearby, ...osmVenues];
              const seenOsm = new Set<string>();
              const uniqueOsm = combinedOsm.filter((v) => {
                if (seenOsm.has(v.placeId)) return false;
                seenOsm.add(v.placeId);
                return true;
              });
              if (uniqueOsm.length > 0) {
                finishWithVenues(uniqueOsm.slice(0, 26));
                setScanNotice(`Agen memindai ${Math.min(26, uniqueOsm.length)} properti nyata (OpenStreetMap) di sekitar lokasi.`);
                setIsScanning(false);
                return;
              }
            }
          } catch {
            // Lanjut ke generator properti daratan lokal
          }
        }

        const synthetic = generateSyntheticParcels(
          targetCenter.lat,
          targetCenter.lng,
          catFilter
        );
        const combinedSynth = [...legendaryNearby, ...synthetic];
        const seenSynth = new Set<string>();
        const uniqueSynth = combinedSynth.filter((v) => {
          if (seenSynth.has(v.placeId)) return false;
          seenSynth.add(v.placeId);
          return true;
        });
        finishWithVenues(uniqueSynth);
        setScanNotice(
          uniqueSynth.length === 0
            ? 'Tidak ada properti daratan di koordinat ini.'
            : !state.onlineMode
              ? 'Mode Luring · Properti nyata lokal ditemukan di sekitar Agen.'
              : `Menampilkan ${uniqueSynth.length} properti daratan di sekitar Agen.`
        );
        setIsScanning(false);
        return;
      }

      const typeMap: Record<CategoryFilter, string[] | undefined> = {
        all: undefined,
        rare: ['tourist_attraction', 'airport', 'shopping_mall', 'hotel'],
        available: undefined,
        food: ['cafe', 'coffee_shop', 'restaurant', 'bakery'],
        stay_retail: ['hotel', 'shopping_mall', 'supermarket', 'department_store'],
        transit_landmark: [
          'tourist_attraction',
          'museum',
          'transit_station',
          'train_station',
          'park',
        ],
      };

      const buildRequest = (
        radiusMeters: number,
        types?: string[]
      ): google.maps.places.SearchNearbyRequest & {
        internalUsageAttributionIds?: string[];
      } => {
        const req: google.maps.places.SearchNearbyRequest & {
          internalUsageAttributionIds?: string[];
        } = {
          fields: [
            'id',
            'displayName',
            'location',
            'formattedAddress',
            'primaryType',
            'businessStatus',
            'googleMapsURI',
          ],
          locationRestriction: {
            center: targetCenter,
            radius: Math.min(50000, radiusMeters),
          },
          maxResultCount: 18,
          rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        };
        if (types) req.includedPrimaryTypes = types;
        return req;
      };

      try {
        const { places } = await placesLib.Place.searchNearby(
          buildRequest(scanRadius, typeMap[catFilter])
        );
        let mapped = (places || [])
          .map((p: google.maps.places.Place) => buildVenueFromPlace(p))
          .filter((v: DiscoveredVenue | null): v is DiscoveredVenue => v !== null);

        if (mapped.length === 0) {
          const wider = await placesLib.Place.searchNearby(
            buildRequest(Math.max(scanRadius * 2.5, 4500), undefined)
          );
          mapped = (wider.places || [])
            .map((p: google.maps.places.Place) => buildVenueFromPlace(p))
            .filter((v: DiscoveredVenue | null): v is DiscoveredVenue => v !== null);
        }

        const combined = [...legendaryNearby, ...mapped];
        const seen = new Set<string>();
        const unique = combined.filter((v) => {
          if (seen.has(v.placeId)) return false;
          seen.add(v.placeId);
          return true;
        });

        if (unique.length === 0) {
          finishWithVenues([]);
          setScanNotice(
            'Tidak ada properti nyata ditemukan di titik ini (perairan atau area kosong).'
          );
        } else {
          if (!unique.some((m) => m.isRare)) {
            unique[0] = {
              ...unique[0],
              isRare: true,
              starRating: Math.max(4, unique[0].starRating ?? 4),
              diamondCostPer10Pct: 0,
              valuation: Math.round(unique[0].valuation * 1.25),
            };
          }
          finishWithVenues(unique);
          setScanNotice(`Agen memindai ${unique.length} properti nyata di sekitar lokasi.`);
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
        const synthetic = generateSyntheticParcels(
          targetCenter.lat,
          targetCenter.lng,
          catFilter
        );
        finishWithVenues([...legendaryNearby, ...synthetic]);
      } finally {
        setIsScanning(false);
      }
    },
    [placesLib, effectiveFallbackMap, scanRadius, state.onlineMode, venues, onVenuesDiscovered]
  );

  // Pemindaian awal hanya di sekitar posisi Agen awal (yang berada di GPS pemain saat mulai)
  useEffect(() => {
    if (
      !hasAutoScanned &&
      !state.agentTravel &&
      venues.length === 0 &&
      (!state.onlineMode || effectiveFallbackMap || (apiLoaded && placesLib))
    ) {
      setHasAutoScanned(true);
      void runNearbyScan({ lat: state.agentLat, lng: state.agentLng }, filter, false);
    }
  }, [
    apiLoaded,
    placesLib,
    effectiveFallbackMap,
    hasAutoScanned,
    state.agentTravel,
    venues.length,
    state.agentLat,
    state.agentLng,
    filter,
    state.onlineMode,
    runNearbyScan,
  ]);

  // KUNCI PERBAIKAN: Properti di tujuan HANYA dipindai & muncul SETELAH Agen tiba; properti lama tidak menumpuk
  useEffect(() => {
    if (prevTravelRef.current && !state.agentTravel) {
      panToCoords({ lat: state.agentLat, lng: state.agentLng });
      void runNearbyScan({ lat: state.agentLat, lng: state.agentLng }, filter, false);
    }
    prevTravelRef.current = state.agentTravel;
  }, [state.agentTravel, state.agentLat, state.agentLng, filter, panToCoords, runNearbyScan]);

  const handleMapIdle = useCallback(() => {
    if (!map) return;
    const c = map.getCenter();
    if (!c) return;
    setViewportCenter({ lat: c.lat(), lng: c.lng() });
  }, [map]);

  // Mengirim Agen: bersihkan properti lokasi lama segera saat Agen berangkat, properti baru muncul hanya saat Agen tiba
  const handleDispatchAgentTo = (coords: { lat: number; lng: number }, label: string) => {
    setSelectedVenue(null);
    if (isLikelyOcean(coords.lat, coords.lng)) {
      setScanNotice('Titik berada di lautan terbuka. Pilih wilayah daratan untuk mengirim Agen.');
      return;
    }
    if (state.agentTravel) {
      setScanNotice(
        'Agen sedang dalam penerbangan! Gunakan Berlian untuk mempercepat kedatangan.'
      );
      return;
    }
    if (state.agentCooldownUntil > Date.now()) {
      setScanNotice(
        `Agen masih masa jeda (${cooldownRemainingSec}d). Tunggu atau lewati dengan Berlian.`
      );
      return;
    }
    onVenuesDiscovered([]);
    onDispatchAgent(coords.lat, coords.lng, label);
    setScanNotice(
      `Agen diterbangkan ke ${label}. Properti sekitar akan muncul saat Agen tiba!`
    );
  };

  const handleCitySelect = (cityId: string) => {
    const city = WORLD_CITY_HUBS.find((c) => c.id === cityId);
    if (!city) return;
    setActiveCityId(cityId);
    panToCoords(city.center, 14);
    handleDispatchAgentTo(city.center, city.label);
  };

  const handleMapClick = (e: MapMouseEvent) => {
    const latLng = e.detail.latLng;
    if (!latLng) return;
    setActiveCityId('custom');
    const coords = { lat: latLng.lat, lng: latLng.lng };
    handleDispatchAgentTo(
      coords,
      `Titik (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`
    );
  };

  const handleFallbackMapClick = (coords: { lat: number; lng: number }) => {
    setActiveCityId('custom');
    handleDispatchAgentTo(
      coords,
      `Titik (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`
    );
  };

  // Tombol GPS Saya: LANGSUNG memusatkan kamera ke posisi GPS Pemain nyata tanpa menggerakkan Agen atau memicu scan properti jauh
  const handleCenterOnMyGps = () => {
    setActiveCityId('gps');
    if (state.playerLat !== null && state.playerLng !== null) {
      const currentGps = { lat: state.playerLat, lng: state.playerLng };
      panToCoords(currentGps, 16);
      const dist = distanceMeters(liveAgentPos.lat, liveAgentPos.lng, currentGps.lat, currentGps.lng);
      setScanNotice(
        dist <= 300
          ? 'Kamera terpusat di lokasi GPS nyata Anda (Agen berada di sekitar Anda).'
          : `Kamera terpusat di lokasi GPS Anda. Agen berada ${formatDistance(dist)} dari Anda.`
      );
    }

    if (!navigator.geolocation) {
      if (state.playerLat === null) {
        setScanNotice('Peramban tidak mendukung layanan GPS.');
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setActiveCityId('gps');
        onPlayerLocationUpdate(coords.lat, coords.lng, 'Lokasi GPS Nyata');
        panToCoords(coords, 16);
        const dist = distanceMeters(liveAgentPos.lat, liveAgentPos.lng, coords.lat, coords.lng);
        setScanNotice(
          dist <= 300
            ? 'Kamera terpusat di lokasi GPS nyata Anda.'
            : `Kamera terpusat di lokasi GPS Anda. Agen berjarak ${formatDistance(dist)} — ketuk "Kirim Agen ke GPS" bila ingin memanggil Agen.`
        );
      },
      () => {
        if (state.playerLat === null) {
          setScanNotice('Izin GPS belum aktif. Nyalakan GPS perangkat atau geser peta secara bebas.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleFilterChange = (nextFilter: CategoryFilter) => {
    setFilter(nextFilter);
  };

  const openVenueSheet = (venue: DiscoveredVenue) => {
    const owned = ownedById[venue.placeId];
    const myPct = owned ? owned.ownedPercent : 0;
    const onlineUsed = (propertyHolders[venue.placeId] || [])
      .filter((h) => h.ownerId !== state.playerId)
      .reduce((s, h) => s + h.percent, 0);
    const availPct = Math.max(0, 100 - myPct - venue.rivalPercent - onlineUsed);
    setSelectedVenue(venue);
    setShareToBuy(availPct > 0 ? Math.min(10, Math.max(1, Math.floor(availPct))) : 10);
  };

  const otherOnlineAgents = state.onlineMode
    ? onlinePlayers.filter((p) => p.id !== state.playerId && !p.isBot)
    : [];

  const WeatherIcon =
    weatherInfo.condition === 'storm'
      ? CloudLightning
      : weatherInfo.condition === 'rain'
        ? CloudRain
        : weatherInfo.condition === 'wind'
          ? Wind
          : Sun;

  const filterChips: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: 'Semua' },
    { id: 'rare', label: 'Langka & 5★' },
    { id: 'available', label: 'Tersedia' },
    { id: 'food', label: 'Kafe & Resto' },
    { id: 'stay_retail', label: 'Hotel & Mall' },
    { id: 'transit_landmark', label: 'Ikon & Wisata' },
  ];

  const mapSurface = (
    <div
      ref={mapContainerRef}
      className={
        isFullMapView
          ? 'fixed inset-0 top-[54px] sm:top-[58px] z-20 bg-[#081748]'
          : 'rounded-2xl overflow-hidden border border-cyan-400/40 bg-[#081748] h-[390px] sm:h-[460px] lg:h-[600px] relative shadow-[0_0_24px_rgba(6,182,212,0.16)]'
      }
    >
      {effectiveFallbackMap ? (
        <FallbackInteractiveMap
          center={viewportCenter}
          zoom={fallbackZoom}
          state={state}
          liveAgentPos={liveAgentPos}
          travelRemainingSec={travelRemainingSec}
          otherOnlineAgents={otherOnlineAgents}
          filteredVenues={filteredVenues}
          ownedById={ownedById}
          selectedVenue={selectedVenue}
          poppingVenues={poppingVenues}
          nowMs={nowMs}
          agentMarkerRef={agentMarkerRef}
          onCenterChange={setViewportCenter}
          onZoomChange={setFallbackZoom}
          onMapClick={handleFallbackMapClick}
          onSelectVenue={openVenueSheet}
          onInspectOnlinePlayer={onInspectOnlinePlayer}
        />
      ) : (
        <GoogleMapsEngine
          initialCenter={viewportCenter}
          state={state}
          liveAgentPos={liveAgentPos}
          travelRemainingSec={travelRemainingSec}
          otherOnlineAgents={otherOnlineAgents}
          filteredVenues={filteredVenues}
          ownedById={ownedById}
          selectedVenue={selectedVenue}
          poppingVenues={poppingVenues}
          nowMs={nowMs}
          agentMarkerRef={agentMarkerRef}
          onApiLoadedChange={setApiLoaded}
          onPlacesLibChange={setPlacesLib}
          onMapChange={setMap}
          onIdle={handleMapIdle}
          onMapClick={handleMapClick}
          onSelectVenue={openVenueSheet}
          onInspectOnlinePlayer={onInspectOnlinePlayer}
        />
      )}

      {/* Deep Cobalt Map Tint */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[2] bg-[#1D4ED8]/25 mix-blend-color pointer-events-none"
      />

      {/* Efek Partikel Cuaca Lokasi Real-Time */}
      {!state.batterySaverEnabled && <WeatherParticleOverlay condition={weatherInfo.condition} />}

      {/* Kontrol Zoom Ringkas (+/-) agar tidak menutupi peta maupun tombol bawah */}
      <div
        className={`absolute ${
          isFullMapView ? 'bottom-20' : 'bottom-16'
        } right-2.5 z-20 flex flex-col gap-1 pointer-events-auto`}
      >
        <button
          type="button"
          onClick={() => {
            if (map && !effectiveFallbackMap) {
              const nextZ = Math.min(21, (map.getZoom() ?? fallbackZoom) + 1);
              map.setZoom(nextZ);
              setFallbackZoom(nextZ);
            } else {
              setFallbackZoom((z) => Math.min(18, z + 1));
            }
          }}
          aria-label="Perbesar peta"
          className="w-7 h-7 rounded-lg bg-[#0A1944]/90 backdrop-blur-md border border-cyan-400/45 text-cyan-200 hover:bg-[#13296B] hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (map && !effectiveFallbackMap) {
              const nextZ = Math.max(2, (map.getZoom() ?? fallbackZoom) - 1);
              map.setZoom(nextZ);
              setFallbackZoom(nextZ);
            } else {
              setFallbackZoom((z) => Math.max(2, z - 1));
            }
          }}
          aria-label="Perkecil peta"
          className="w-7 h-7 rounded-lg bg-[#0A1944]/90 backdrop-blur-md border border-cyan-400/45 text-cyan-200 hover:bg-[#13296B] hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5 stroke-[2.6]" />
        </button>
      </div>

      {/* Top Map Overlay HUD */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto rounded-xl bg-[#0A1944]/90 backdrop-blur-md border border-cyan-400/35 px-2.5 py-1.5 text-white shadow-lg flex items-center gap-2">
          <WeatherIcon
            className={`w-4 h-4 shrink-0 ${
              weatherInfo.condition === 'storm'
                ? 'text-violet-300'
                : weatherInfo.condition === 'rain'
                  ? 'text-sky-300'
                  : 'text-amber-300'
            }`}
          />
          <div className="leading-tight">
            <div className="text-[10px] font-extrabold flex items-center gap-1">
              <span>{weatherMods.label}</span>
              <span className="font-mono text-cyan-300">{weatherInfo.tempC}°C</span>
            </div>
            <div className="text-[9px] text-blue-200">{weatherMods.effectText}</div>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsFullMapView((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0A1944]/90 backdrop-blur-md border border-cyan-400/50 text-cyan-200 text-[10px] font-extrabold hover:bg-[#102566] cursor-pointer shadow-lg"
          >
            {isFullMapView ? (
              <>
                <Minimize2 className="w-3 h-3" />
                <span>Tutup Peta Penuh</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3" />
                <span>Peta Penuh</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Floating Full-Map Filter Bar */}
      {isFullMapView && (
        <div className="absolute top-14 left-2.5 right-2.5 z-20 flex flex-col gap-1.5 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto pb-1">
            {filterChips.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 backdrop-blur-md cursor-pointer border ${
                  filter === tab.id
                    ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                    : 'bg-[#0A1944]/85 text-blue-100 border-blue-400/30'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unified Stacked Bottom Dock (Anti-tabrakan dengan Watermark Google & Tombol Zoom) */}
      <div
        className={`absolute ${
          isFullMapView ? 'bottom-16' : 'bottom-6'
        } left-2.5 right-12 z-20 flex flex-col gap-1.5 pointer-events-none`}
      >
        {(state.agentTravel || cooldownRemainingSec > 0) && (
          <div className="w-full max-w-md pointer-events-auto">
            {state.agentTravel ? (
              <div className="rounded-2xl bg-[#0D1E54]/95 backdrop-blur-md border border-amber-400/60 px-3 py-2 shadow-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Plane className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold text-white truncate">
                      {getAgentTravelModeLabel(state.agentTravel.distanceMeters)} ({state.agentTravel.speedKmh} km/j) → {state.agentTravel.targetLabel}
                    </div>
                    <div className="font-mono text-[9px] text-amber-300 tabular-nums">
                      {formatDistance(state.agentTravel.distanceMeters)} · Tiba dalam{' '}
                      {formatCountdown(travelRemainingSec)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={state.diamonds < skipDiamondCost}
                  onClick={onSkipAgentTravel}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-400 to-violet-500 text-white text-[10px] font-extrabold hover:brightness-110 disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1 shadow"
                >
                  <Zap className="w-3 h-3" />
                  <span>Lewati {skipDiamondCost}</span>
                  <Gem className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#0D1E54]/95 backdrop-blur-md border border-cyan-400/50 px-3 py-2 shadow-xl flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-cyan-200">
                    Waktu Jeda Tugas Agen
                  </div>
                  <div className="font-mono text-[9px] text-white tabular-nums">
                    Siap diberangkatkan lagi dalam {cooldownRemainingSec} detik
                  </div>
                </div>
                <button
                  type="button"
                  disabled={state.diamonds < skipCooldownCost}
                  onClick={onSkipAgentCooldown}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-400 to-violet-500 text-white text-[10px] font-extrabold hover:brightness-110 disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1 shadow"
                >
                  <Zap className="w-3 h-3" />
                  <span>Lewati {skipCooldownCost}</span>
                  <Gem className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCenterOnMyGps}
            className="btn-3d px-2.5 py-1.5 rounded-xl bg-[#0A1944]/95 backdrop-blur-md border border-emerald-400/55 text-emerald-300 text-[10px] font-bold hover:bg-[#102566] cursor-pointer inline-flex items-center gap-1"
          >
            <LocateFixed className="w-3 h-3" />
            <span>GPS Saya</span>
          </button>

          {state.playerLat !== null &&
            state.playerLng !== null &&
            agentDistanceToGps > 300 && (
              <button
                type="button"
                onClick={() =>
                  handleDispatchAgentTo(
                    { lat: state.playerLat!, lng: state.playerLng! },
                    'Lokasi GPS Anda'
                  )
                }
                className="btn-3d px-2.5 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:bg-emerald-300 cursor-pointer inline-flex items-center gap-1"
              >
                <Navigation className="w-3 h-3" />
                <span>Kirim Agen ke GPS</span>
              </button>
            )}

          <button
            type="button"
            disabled={isScanning || Boolean(state.agentTravel)}
            onClick={() => void runNearbyScan(liveAgentPos, filter, false)}
            className="btn-3d px-2.5 py-1.5 rounded-xl bg-cyan-400 text-slate-950 text-[10px] font-extrabold hover:bg-cyan-300 disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
          >
            <Compass className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{isScanning ? 'Memindai...' : 'Pindai Sekitar Agen'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(state.agentTravel) || cooldownRemainingSec > 0}
            onClick={() =>
              handleDispatchAgentTo(
                viewportCenter,
                `Area (${viewportCenter.lat.toFixed(2)}, ${viewportCenter.lng.toFixed(2)})`
              )
            }
            className="btn-3d px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[10px] font-extrabold hover:bg-amber-300 disabled:opacity-45 cursor-pointer inline-flex items-center gap-1"
          >
            <Plane className="w-3 h-3" />
            <span>Kirim Agen ke Layar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-2.5 pb-24 space-y-3">
      {/* Compact Top Control Bar */}
      <div className="bg-[#0D1E54] rounded-2xl border border-blue-400/25 p-2.5 space-y-2 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            <button
              type="button"
              onClick={handleCenterOnMyGps}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeCityId === 'gps'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
              }`}
            >
              <LocateFixed className="w-3 h-3" />
              <span>GPS Saya</span>
            </button>
            {WORLD_CITY_HUBS.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => handleCitySelect(city.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeCityId === city.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-[#162C6E] text-blue-100 hover:bg-[#1D398A]'
                }`}
              >
                {city.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => {
                if (giftReady) onOpenGiftBoxes();
              }}
              disabled={!giftReady}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                giftReady
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer animate-pulse'
                  : 'bg-[#162C6E] text-blue-200 font-mono tabular-nums border border-blue-400/20'
              }`}
            >
              <Gift className="w-3 h-3" />
              <span>
                {giftReady
                  ? '3 Kotak Hadiah!'
                  : `${String(giftMin).padStart(2, '0')}:${String(giftSec).padStart(2, '0')}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void runNearbyScan(liveAgentPos, filter, false)}
              disabled={isScanning || Boolean(state.agentTravel)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 text-[10px] font-extrabold hover:brightness-105 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Pindai {(scanRadius / 1000).toFixed(1)}km</span>
            </button>
          </div>
        </div>

        {/* Property Category Filters */}
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-blue-400/20">
          <div className="flex items-center gap-1 overflow-x-auto">
            {filterChips.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-400/60'
                    : 'text-blue-200 hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] text-cyan-300 tabular-nums shrink-0">
            Slot {state.properties.length}/{maxSlots}
          </span>
        </div>
      </div>

      {scanNotice && !isFullMapView && (
        <div className="rounded-xl bg-[#102566] border border-cyan-400/35 px-3 py-1.5 text-[10px] text-cyan-100 flex flex-wrap items-center justify-between gap-2">
          <span>{scanNotice}</span>
          <span className="text-emerald-300 font-semibold shrink-0">
            Ketuk ikon di peta untuk detail & beli
          </span>
        </div>
      )}

      {/* Map + Sidebar Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div className={isFullMapView ? '' : 'lg:col-span-7'}>{mapSurface}</div>

        {!isFullMapView && (
          <div className="lg:col-span-5 flex flex-col gap-3 max-h-[600px]">
            <PropertyTrendPanel state={state} nearbyVenues={filteredVenues} compact />

            <div className="bg-[#0D1E54] rounded-2xl border border-blue-400/25 flex flex-col flex-1 min-h-0 overflow-hidden shadow-lg">
              {/* Switcher Sekitar Agen vs Wilayah Kota / Kab / Negara */}
              <div className="px-2.5 pt-2.5 pb-2 border-b border-blue-400/20 space-y-2">
                <div className="grid grid-cols-2 gap-1.5 bg-[#091538] p-1 rounded-xl border border-blue-400/20">
                  <button
                    type="button"
                    onClick={() => setSidebarMode('nearby')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      sidebarMode === 'nearby'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-blue-200 hover:text-white'
                    }`}
                  >
                    <Radar className="w-3 h-3" />
                    <span>Sekitar Agen ({filteredVenues.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarMode('territories')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      sidebarMode === 'territories'
                        ? 'bg-gradient-to-r from-amber-300 to-fuchsia-400 text-slate-950'
                        : 'text-blue-200 hover:text-white'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    <span>Kota · Kab · Negara</span>
                  </button>
                </div>

                {/* Banner Mini Misi Kilat Acak Berwaktu */}
                {state.timedRandomEvent && !state.timedRandomEvent.claimed && (
                  <div className="rounded-xl bg-gradient-to-r from-amber-500/20 via-fuchsia-500/15 to-cyan-500/20 border border-amber-400/45 px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold text-amber-200 truncate flex items-center gap-1">
                        <Timer className="w-3 h-3 text-amber-300 shrink-0" />
                        <span>{state.timedRandomEvent.title}</span>
                      </div>
                      <div className="text-[9px] text-blue-100 truncate">
                        Target: <strong className="text-cyan-200">{state.timedRandomEvent.targetCategoryLabel}</strong>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-950/70 text-amber-300 tabular-nums shrink-0">
                      {state.timedRandomEvent.completed
                        ? 'SELESAI!'
                        : formatCountdown(Math.max(0, Math.ceil((state.timedRandomEvent.expiresAt - nowMs) / 1000)))}
                    </span>
                  </div>
                )}

                {sidebarMode === 'territories' && (
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {[
                      { id: 'all' as TerritoryFilter, label: 'Semua' },
                      { id: 'city' as TerritoryFilter, label: 'Kota' },
                      { id: 'regency' as TerritoryFilter, label: 'Kabupaten' },
                      { id: 'country' as TerritoryFilter, label: 'Negara' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTerritoryFilter(t.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                          territoryFilter === t.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#162C6E] text-blue-200 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {sidebarMode === 'territories' ? (
                <div className="overflow-y-auto divide-y divide-blue-400/15 flex-1">
                  {[...getAgentLocalTerritories(liveAgentPos.lat, liveAgentPos.lng), ...WORLD_TERRITORIES]
                    .filter((terr, index, arr) => arr.findIndex((x) => x.placeId === terr.placeId) === index)
                    .filter((t) => territoryFilter === 'all' || t.territoryTier === territoryFilter)
                    .map((terr) => {
                    const owned = ownedById[terr.placeId];
                    const myPct = owned ? owned.ownedPercent : 0;
                    const onlinePct = (propertyHolders[terr.placeId] || [])
                      .filter((h) => h.ownerId !== state.playerId)
                      .reduce((s, h) => s + h.percent, 0);
                    const availPct = Math.max(0, 100 - myPct - terr.rivalPercent - onlinePct);
                    const totalCards =
                      terr.totalCards ??
                      getPropertyTotalCards(
                        terr.valuation,
                        terr.isLegendary,
                        terr.isRare,
                        terr.territoryTier
                      );
                    const capCheck = isAgentInCountryCapital(liveAgentPos.lat, liveAgentPos.lng, terr);
                    return (
                      <button
                        key={terr.placeId}
                        type="button"
                        onClick={() => openVenueSheet(terr)}
                        className="neon-card prop-3d-list-card w-full text-left px-3 py-2.5 bg-[#0D1E54]/85 hover:bg-[#162C6E]/90 transition-colors cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <HexPropertyBadge
                            category={terr.category}
                            isOwned={Boolean(owned)}
                            isFullRival={availPct <= 0 && myPct <= 0}
                            isRare={terr.isRare}
                            isLegendary={terr.isLegendary}
                            starRating={terr.starRating}
                            valuation={terr.valuation}
                            countryCode={terr.countryCode}
                            territoryTier={terr.territoryTier}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-white truncate flex items-center gap-1">
                              <span className="truncate">{terr.name}</span>
                              <span className="px-1 py-0.2 rounded bg-amber-400/25 text-amber-200 text-[8px] font-extrabold shrink-0">
                                {terr.category.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-[10px] text-blue-200/80 flex items-center gap-1.5 flex-wrap">
                              <span>
                                {terr.regionLabel || terr.address}
                                {terr.areaKm2 ? ` · ${terr.areaKm2.toLocaleString('id-ID')} km²` : ''}
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-mono text-cyan-200">
                                <PieShareIcon className="w-2.5 h-2.5" />
                                {totalCards.toLocaleString('id-ID')}
                              </span>
                            </div>
                            <div className="font-mono text-[10px] tabular-nums">
                              {terr.territoryTier === 'country' && !capCheck.ok ? (
                                <span className="text-amber-300 font-semibold">
                                  Wajib ke Ibu Kota {capCheck.capitalName} ({capCheck.distanceKm} km)
                                </span>
                              ) : availPct <= 0 ? (
                                <span className="text-rose-300 font-semibold">
                                  100% Dimiliki · Tawar Pemilik
                                </span>
                              ) : (
                                <span className="text-emerald-400 font-semibold">
                                  {availPct.toFixed(0)}% Tersedia
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                            {formatMoney(terr.valuation)}
                          </div>
                          <div className="font-mono text-[9px] text-cyan-300 flex items-center justify-end gap-0.5">
                            <span>Kas + {getTerritoryShareCardCost(terr.territoryTier, 1).toLocaleString('id-ID')}</span>
                            <Printer className="w-2.5 h-2.5" />
                            <span>/1%</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : filteredVenues.length === 0 ? (
                <div className="p-6 text-center text-xs text-blue-200 space-y-1">
                  <div className="font-bold text-white">Belum ada properti di titik ini</div>
                  <p className="text-[11px] text-blue-200/80">
                    Kirim Agen ke kota atau wilayah daratan, lalu tunggu Agen mendarat untuk memindai properti nyata di sekitarnya.
                  </p>
                </div>
              ) : (
                <div className="overflow-y-auto divide-y divide-blue-400/15 flex-1">
                  {filteredVenues.map((v) => {
                    const owned = ownedById[v.placeId];
                    const myPct = owned ? owned.ownedPercent : 0;
                    const onlinePct = (propertyHolders[v.placeId] || [])
                      .filter((h) => h.ownerId !== state.playerId)
                      .reduce((s, h) => s + h.percent, 0);
                    const availPct = Math.max(0, 100 - myPct - v.rivalPercent - onlinePct);
                    const autoRule = state.autoInvestRules[v.placeId];
                    const dist = distanceMeters(liveAgentPos.lat, liveAgentPos.lng, v.lat, v.lng);
                    const upgradeCount = owned
                      ? Object.values(owned.amenities).reduce((a, b) => a + b, 0)
                      : 0;
                    const upgradedAt =
                      state.recentUpgrades[v.placeId] || owned?.lastUpgradedAt || 0;
                    const justUpgraded = upgradedAt > 0 && nowMs - upgradedAt < 25000;
                    const matchesTimedEvent = doesVenueMatchTimedEvent(
                      v.category,
                      state.timedRandomEvent
                    );

                    return (
                      <button
                        key={v.placeId}
                        type="button"
                        onClick={() => openVenueSheet(v)}
                        className="neon-card prop-3d-list-card w-full text-left px-3 py-2 bg-[#0D1E54]/85 hover:bg-[#162C6E]/90 transition-colors cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <HexPropertyBadge
                            category={v.category}
                            isOwned={Boolean(owned)}
                            isFullRival={availPct <= 0 && myPct <= 0}
                            isRare={v.isRare}
                            isLegendary={v.isLegendary}
                            starRating={v.starRating}
                            upgradeLevel={upgradeCount}
                            justUpgraded={justUpgraded}
                            valuation={v.valuation}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-white truncate flex items-center gap-1">
                              <span className="truncate">{v.name}</span>
                              {matchesTimedEvent && (
                                <span className="px-1 py-0.2 rounded bg-amber-400 text-slate-950 text-[8px] font-extrabold shrink-0">
                                  MISI
                                </span>
                              )}
                              {v.isLegendary ? (
                                <span className="px-1 py-0.2 rounded bg-amber-400/25 text-amber-200 text-[8px] font-extrabold shrink-0">
                                  5★ IKON
                                </span>
                              ) : (
                                v.isRare && (
                                  <span className="px-1 py-0.2 rounded bg-fuchsia-500/30 text-fuchsia-200 text-[8px] font-extrabold shrink-0">
                                    LANGKA
                                  </span>
                                )
                              )}
                              {autoRule?.enabled && (
                                <span className="px-1 py-0.2 rounded bg-cyan-400/20 text-cyan-300 text-[8px] font-bold shrink-0">
                                  OTOMATIS
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-blue-200/80 truncate">
                              {v.category} · {formatDistance(dist)} ·{' '}
                              {Math.round(v.dailyCheckins * weatherMods.checkinMultiplier)} kunjung/h
                            </div>
                            <div className="font-mono text-[10px] tabular-nums">
                              {owned ? (
                                <span className="text-emerald-400 font-semibold">
                                  Milikmu {myPct.toFixed(0)}% · Sisa {availPct.toFixed(0)}%
                                </span>
                              ) : availPct <= 0 ? (
                                <span className="text-rose-400 font-semibold">
                                  100% {v.rivalOwnerName || 'Pemain Lain'} · Tawar Saham
                                </span>
                              ) : (
                                <span className="text-emerald-400 font-semibold">
                                  {availPct.toFixed(0)}% Tersedia
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                            {formatMoney(v.valuation)}
                          </div>
                          {v.territoryTier && (
                            <div className="font-mono text-[9px] text-cyan-300 flex items-center justify-end gap-0.5">
                              <span>+{getTerritoryShareCardCost(v.territoryTier, 1).toLocaleString('id-ID')}</span>
                              <Printer className="w-2.5 h-2.5" />
                              <span>/1%</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Drawer Beli / Tawar Saham Properti */}
      {selectedVenue && (
        <VenuePurchaseModal
          venue={selectedVenue}
          owned={ownedById[selectedVenue.placeId]}
          onlineHolders={propertyHolders[selectedVenue.placeId] || []}
          state={state}
          liveAgentPos={liveAgentPos}
          weatherInfo={weatherInfo}
          justUpgraded={
            (state.recentUpgrades[selectedVenue.placeId] || 0) > 0 &&
            nowMs - (state.recentUpgrades[selectedVenue.placeId] || 0) < 25000
          }
          shareToBuy={shareToBuy}
          onChangeShare={setShareToBuy}
          onClose={() => setSelectedVenue(null)}
          onFlyToCapital={(v) => {
            const lat = v.capitalLat ?? v.lat;
            const lng = v.capitalLng ?? v.lng;
            handleDispatchAgentTo({ lat, lng }, `Ibu Kota ${v.capitalName || v.name}`);
            panToCoords({ lat, lng }, 13);
            setSelectedVenue(null);
          }}
          onConfirmBuy={(pct) => {
            onBuyShares(selectedVenue, pct, false);
            setSelectedVenue(null);
          }}
          onPrintShareCard={() => {
            onPrintShareCard(selectedVenue);
            setSelectedVenue(null);
          }}
          onMakeShareOffer={(targetOwnerId, targetOwnerName, isOnlinePlayer, sharePercent, offerAmount) =>
            onMakeShareOffer(
              selectedVenue,
              targetOwnerId,
              targetOwnerName,
              isOnlinePlayer,
              sharePercent,
              offerAmount
            )
          }
          onQuickSell10={() => onQuickSellShares(selectedVenue.placeId, 10)}
          onToggleAutoInvest={(rule, enabled) => onToggleAutoInvest(rule, enabled)}
        />
      )}
    </div>
  );
}

interface VenuePurchaseModalProps {
  venue: DiscoveredVenue;
  owned?: OwnedProperty;
  onlineHolders: SharedShareholder[];
  state: TycoonState;
  liveAgentPos: { lat: number; lng: number };
  weatherInfo: WeatherInfo;
  justUpgraded: boolean;
  shareToBuy: number;
  onChangeShare: (pct: number) => void;
  onClose: () => void;
  onFlyToCapital: (venue: DiscoveredVenue) => void;
  onConfirmBuy: (pct: number) => void;
  onPrintShareCard: () => void;
  onMakeShareOffer: (
    targetOwnerId: string,
    targetOwnerName: string,
    isOnlinePlayer: boolean,
    sharePercent: number,
    offerAmount: number
  ) => { ok: boolean; message: string };
  onQuickSell10: () => void;
  onToggleAutoInvest: (rule: Omit<AutoInvestRule, 'enabled'>, enabled: boolean) => void;
}

function VenuePurchaseModal({
  venue,
  owned,
  onlineHolders,
  state,
  liveAgentPos,
  weatherInfo,
  justUpgraded,
  shareToBuy,
  onChangeShare,
  onClose,
  onFlyToCapital,
  onConfirmBuy,
  onPrintShareCard,
  onMakeShareOffer,
  onQuickSell10,
  onToggleAutoInvest,
}: VenuePurchaseModalProps) {
  const [holdersOpen, setHoldersOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const existingRule = state.autoInvestRules[venue.placeId];
  const [autoThreshold, setAutoThreshold] = useState<number>(
    existingRule?.cashThreshold || Math.max(25000, Math.round(venue.valuation * 0.1))
  );

  const myPct = owned ? owned.ownedPercent : 0;
  const externalOnlinePct = onlineHolders
    .filter((h) => h.ownerId !== state.playerId)
    .reduce((s, h) => s + h.percent, 0);
  const otherOwnersPct = Math.round((venue.rivalPercent + externalOnlinePct) * 10) / 10;
  const availPct = Math.max(
    0,
    Math.round((100 - myPct - otherOwnersPct) * 10) / 10
  );
  const isFullyOwnedNoOpen = availPct < 1;
  const maxSelectable = availPct >= 1 ? availPct : 0;
  const effectiveShare = maxSelectable >= 1 ? Math.max(1, Math.min(maxSelectable, shareToBuy)) : 0;

  const discount = getAgentNegotiatorDiscount(state.agentSkills);
  const shareCalc = calculateTerritorySharePurchase({
    valuation: venue.valuation,
    territoryTier: venue.territoryTier,
    sharePercent: effectiveShare,
    availableSharePercent: maxSelectable,
    negotiatorDiscountRate: discount,
    playerCash: state.cash,
    playerShareCards: state.shareCards ?? 0,
  });
  const cost = shareCalc.cashCost;
  const share10 = maxSelectable >= 1 ? Math.min(10, maxSelectable) : 0;
  const share10Calc = calculateTerritorySharePurchase({
    valuation: venue.valuation,
    territoryTier: venue.territoryTier,
    sharePercent: share10,
    availableSharePercent: maxSelectable,
    negotiatorDiscountRate: discount,
    playerCash: state.cash,
    playerShareCards: state.shareCards ?? 0,
  });
  const cost10 = share10Calc.cashCost;

  const isRare = Boolean(venue.isRare || venue.isLegendary || venue.territoryTier);
  const requiresShareCards = Boolean(venue.territoryTier);
  const shareCardCost = shareCalc.shareCardCost;
  const shareCardCost10 = share10Calc.shareCardCost;
  const territoryRatePerPct = getTerritoryShareCardRatePerPct(venue.territoryTier);

  const paperworkSec = getPaperworkSeconds(
    state.skills,
    venue.valuation,
    venue.territoryTier,
    isVipActive(state)
  );
  const busyLawyers = state.properties.filter((p) => p.paperworkRemainingSec > 0).length;
  const lawyersFull = !owned && busyLawyers >= state.lawyersCount;
  const capitalCheck = isAgentInCountryCapital(liveAgentPos.lat, liveAgentPos.lng, venue);
  const needsCapitalTravel = venue.territoryTier === 'country' && !capitalCheck.ok;
  const slotsFull = !owned && state.properties.length >= getMaxPropertySlots(state.skills);
  const canAfford =
    !isFullyOwnedNoOpen &&
    !needsCapitalTravel &&
    !lawyersFull &&
    shareCalc.canAfford &&
    !slotsFull &&
    maxSelectable >= 1;
  const canBuy10 =
    !isFullyOwnedNoOpen &&
    !needsCapitalTravel &&
    !lawyersFull &&
    maxSelectable >= 1 &&
    share10Calc.canAfford &&
    !slotsFull;

  const upgradeCount = owned
    ? Object.values(owned.amenities).reduce((a, b) => a + b, 0)
    : 0;

  const dynamicCheckins = Math.max(
    1,
    Math.round(venue.dailyCheckins * weatherInfo.checkinMultiplier)
  );

  const totalCards =
    venue.totalCards ??
    getPropertyTotalCards(
      venue.valuation,
      venue.isLegendary,
      venue.isRare,
      venue.territoryTier,
      owned?.printedBonusPercent ?? 0
    );

  const shareholders = buildVenueShareholders({
    placeId: venue.placeId,
    myPlayerId: state.playerId,
    myPlayerName: state.playerName,
    myAvatarId: state.avatarId,
    myOwnedPercent: myPct,
    rivalOwnerName: venue.rivalOwnerName,
    rivalAvatarId: venue.rivalAvatarId,
    rivalPercent: venue.rivalPercent,
    onlineHolders,
  });

  const negotiableHolders = shareholders.filter(
    (sh) => (sh.role === 'rival' || sh.role === 'online') && sh.percent >= 1
  );

  const [selectedHolderId, setSelectedHolderId] = useState<string>(
    negotiableHolders[0]?.id ?? ''
  );
  const activeHolder =
    negotiableHolders.find((h) => h.id === selectedHolderId) ?? negotiableHolders[0] ?? null;
  const maxNegotiablePct = activeHolder ? Math.max(1, Math.floor(activeHolder.percent)) : 1;
  const [offerPct, setOfferPct] = useState<number>(Math.min(10, maxNegotiablePct));
  const clampedOfferPct = Math.max(1, Math.min(maxNegotiablePct, offerPct));
  const baseOfferShareValue = Math.round((venue.valuation * clampedOfferPct) / 100);
  const [offerAmount, setOfferAmount] = useState<number>(Math.round(baseOfferShareValue * 1.25));
  const [offerFeedback, setOfferFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setOfferAmount(Math.round(((venue.valuation * clampedOfferPct) / 100) * 1.25));
  }, [venue.valuation, clampedOfferPct]);

  const autoInvestActive = Boolean(existingRule?.enabled);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-sm bg-[#0D1E54] neon-card rounded-t-[24px] sm:rounded-[24px] border border-cyan-400/45 overflow-hidden max-h-[90vh] overflow-y-auto animate-sheet-up shadow-[0_20px_50px_rgba(2,6,23,0.85)]">
        <div className="relative">
          <PropertyHeroArt
            name={venue.name}
            category={venue.category}
            isRare={isRare}
            isLegendary={venue.isLegendary}
            starRating={venue.starRating}
            upgradeLevel={upgradeCount}
            justUpgraded={justUpgraded}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail properti"
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-slate-950/65 border border-white/20 text-white hover:bg-slate-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative -mt-5 bg-[#0D1E54] rounded-t-[24px] px-4 pt-1.5 pb-4 space-y-2.5 text-white">
          <div className="flex flex-col items-center -mt-9">
            <HexPropertyBadge
              category={venue.category}
              isOwned={Boolean(owned)}
              isFullRival={isFullyOwnedNoOpen && myPct <= 0}
              isRare={isRare}
              isLegendary={venue.isLegendary}
              starRating={venue.starRating}
              upgradeLevel={upgradeCount}
              justUpgraded={justUpgraded}
              valuation={venue.valuation}
              countryCode={venue.countryCode}
              territoryTier={venue.territoryTier}
              size="lg"
            />
            <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#162C6E] border border-blue-400/30 font-mono text-[10px] font-bold text-amber-300 flex-wrap justify-center">
              <span>{dynamicCheckins} Kunjungan/h</span>
              <span className="inline-flex items-center gap-0.5 text-cyan-200">
                <PieShareIcon className="w-3 h-3" />
                {totalCards.toLocaleString('id-ID')}
              </span>
              {venue.areaKm2 && (
                <span className="text-emerald-300 font-sans font-bold">
                  · {venue.areaKm2.toLocaleString('id-ID')} km²
                </span>
              )}
              {requiresShareCards && (
                <span className="text-cyan-300 font-sans font-extrabold">· Kas + Kartu Saham</span>
              )}
            </div>
          </div>

          <div className="text-center">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-white truncate">
              {venue.name}
            </h3>
            <p className="text-[10px] text-blue-200/80 truncate">
              {venue.regionLabel ? `${venue.regionLabel} · ` : ''}
              {venue.address}
            </p>
            {venue.googleMapsUri && (
              <a
                href={venue.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-300 hover:underline mt-0.5"
              >
                <span>Buka Google Maps</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>

          {/* Kartu Nilai Properti & Pemilik Saham */}
          <div className="rounded-xl bg-[#162C6E] border border-blue-400/25 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-center flex-1">
                <div className="text-[10px] text-blue-200">Nilai Properti</div>
                <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-base font-extrabold text-white tabular-nums">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{formatMoney(venue.valuation)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHoldersOpen((v) => !v)}
                aria-label="Lihat pemilik saham"
                className="w-7 h-7 rounded-lg bg-emerald-400 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
              >
                {holdersOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {holdersOpen && (
              <div className="mt-2 pt-2 border-t border-blue-400/20 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-cyan-200">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    Pemilik Saham
                  </span>
                  <span className="font-mono">{shareholders.length} Pihak</span>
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
            )}
          </div>

          {/* SYARAT IBU KOTA NEGARA */}
          {needsCapitalTravel && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 p-3 space-y-2 text-center">
              <div className="text-[11px] font-extrabold text-amber-300">
                Agen Wajib Berada di Ibu Kota {capitalCheck.capitalName}
              </div>
              <p className="text-[10px] text-amber-100/90 leading-snug">
                Untuk membeli wilayah Negara <strong>{venue.name}</strong>, Agen harus terbang ke Ibu Kota {capitalCheck.capitalName} (jarak saat ini {capitalCheck.distanceKm} km).
              </p>
              <button
                type="button"
                disabled={Boolean(state.agentTravel)}
                onClick={() => onFlyToCapital(venue)}
                className="btn-3d w-full min-h-[36px] rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-extrabold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Plane className="w-3.5 h-3.5" />
                <span>
                  {state.agentTravel
                    ? 'Agen Sedang Dalam Perjalanan'
                    : `Terbangkan Agen ke Ibu Kota ${capitalCheck.capitalName}`}
                </span>
              </button>
            </div>
          )}

          {/* JIKA SAHAM TERBUKA SUDAH HABIS (100% DIMILIKI): Kunci Beli Biasa */}
          {!needsCapitalTravel && isFullyOwnedNoOpen ? (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/45 p-2.5 text-center space-y-1">
                <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-200">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Saham 100% Sudah Dimiliki</span>
                </div>
                <p className="text-[10px] text-rose-100/90 leading-snug">
                  {otherOwnersPct > 0
                    ? 'Properti ini sudah 100% dikuasai pemain lain. Gunakan Tawar Saham di bawah untuk menegosiasikan pembelian saham dari pemiliknya.'
                    : 'Semua saham terbuka milikmu sudah penuh. Gunakan Kartu Saham untuk mencetak +10% saham ekstra.'}
                </p>
              </div>

              {otherOwnersPct === 0 && (
                <SharePrinterCardVisual
                  shareCardsCount={state.shareCards ?? 0}
                  totalPropertyCards={totalCards}
                  propertyName={venue.name}
                  disabled={slotsFull}
                  onPrint={onPrintShareCard}
                />
              )}

              {slotsFull && (
                <div className="text-[10px] text-rose-300 font-semibold text-center">
                  Slot properti penuh. Tingkatkan Skill Tuan Tanah untuk menambah slot.
                </div>
              )}
            </div>
          ) : !needsCapitalTravel ? (
            /* KARTU BELI SAHAM NORMAL (Hanya untuk sisa saham terbuka) */
            <div className="rounded-xl bg-[#162C6E] border border-blue-400/25 p-3 space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[9.5px] text-blue-200">Waktu Berkas</div>
                  <div className="font-mono text-[11px] font-bold text-white tabular-nums">
                    {formatCountdown(paperworkSec)}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-blue-200">Pengacara</div>
                  <div
                    className={`font-mono text-[11px] font-bold tabular-nums inline-flex items-center gap-0.5 ${
                      lawyersFull ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    <Briefcase className="w-3 h-3" />
                    <span>
                      {busyLawyers}/{state.lawyersCount}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-blue-200">Diskon / Pajak</div>
                  <div className="font-mono text-[11px] font-bold text-cyan-300 tabular-nums">
                    {discount > 0 ? `-${Math.round(discount * 100)}% AGEN` : '0% PAJAK'}
                  </div>
                </div>
              </div>

              {lawyersFull && (
                <div className="rounded-lg bg-rose-500/20 border border-rose-400/45 p-2 text-[10px] text-rose-100 text-center">
                  Semua Pengacara ({busyLawyers}/{state.lawyersCount}) sedang mengurus berkas. Percepat berkas di Properti atau sewa Pengacara baru di <strong>Toko</strong>.
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onChangeShare(Math.max(1, effectiveShare - 1))}
                  aria-label="Kurangi saham"
                  className="w-8 h-8 rounded-lg bg-[#0D1E54] border border-blue-400/30 text-white hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex-1 text-center border-b border-blue-400/30 pb-1">
                  <div className="text-[9px] text-blue-200">
                    Harga ({effectiveShare}% Saham · Sisa {availPct.toFixed(0)}%)
                  </div>
                  <div className="inline-flex items-center justify-center gap-1.5 font-mono text-sm font-extrabold text-white tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                      {formatMoney(cost)}
                    </span>
                    {requiresShareCards && shareCardCost > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-cyan-300">
                        <span>+ {shareCardCost.toLocaleString('id-ID')}</span>
                        <Printer className="w-3.5 h-3.5 text-cyan-400" />
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeShare(
                      Math.min(Math.max(1, Math.floor(maxSelectable)), effectiveShare + 1)
                    )
                  }
                  aria-label="Tambah saham"
                  className="w-8 h-8 rounded-lg bg-[#0D1E54] border border-blue-400/30 text-white hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <input
                id="share-range"
                type="range"
                min={1}
                max={Math.max(1, Math.floor(maxSelectable))}
                value={effectiveShare}
                onChange={(e) => onChangeShare(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-1.5"
              />

              {requiresShareCards && (
                <div className="rounded-lg bg-[#0D1E54]/90 border border-cyan-400/25 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[9.5px]">
                  <div className="text-blue-200">
                    Tarif Wilayah: <strong className="text-cyan-300 font-mono">{territoryRatePerPct.toLocaleString('id-ID')} Kartu / 1%</strong>
                    <div className="text-[9px] text-blue-200/75">
                      Maks bisa dibeli: <strong className="text-emerald-300 font-mono">{shareCalc.maxPurchasablePct}%</strong> (Kas &amp; Kartu Anda)
                    </div>
                  </div>
                  {shareCalc.maxPurchasablePct >= 1 && (
                    <button
                      type="button"
                      onClick={() => onChangeShare(shareCalc.maxPurchasablePct)}
                      className="px-2 py-1 rounded bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 font-mono font-bold hover:bg-cyan-400/30 cursor-pointer shrink-0"
                    >
                      Maks {shareCalc.maxPurchasablePct}%
                    </button>
                  )}
                </div>
              )}

              {/* Pintasan Beli / Jual 10% */}
              <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canBuy10}
                    onClick={() => onConfirmBuy(share10)}
                    className="min-h-[34px] px-2 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[10px] font-bold hover:bg-emerald-500/30 disabled:opacity-35 cursor-pointer"
                  >
                    Beli {share10.toFixed(0)}% ({formatMoney(cost10)}
                    {requiresShareCards && shareCardCost10 > 0 ? ` + ${shareCardCost10.toLocaleString('id-ID')} Kartu` : ''})
                  </button>
                  <button
                    type="button"
                    disabled={myPct <= 0}
                    onClick={onQuickSell10}
                    className="min-h-[34px] px-2 rounded-lg bg-rose-500/20 border border-rose-400/45 text-rose-300 text-[10px] font-bold hover:bg-rose-500/30 disabled:opacity-35 cursor-pointer"
                  >
                    Jual {myPct > 0 && myPct < 10 ? `${myPct.toFixed(0)}%` : '10%'}
                  </button>
                </div>

                {slotsFull && (
                  <div className="text-[10px] text-rose-300 font-semibold text-center">
                    Slot properti penuh. Tingkatkan Skill Tuan Tanah.
                  </div>
                )}

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onConfirmBuy(effectiveShare)}
                  className="w-full min-h-[42px] rounded-full bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-400 text-slate-950 font-display font-extrabold text-xs tracking-wide uppercase hover:brightness-105 disabled:from-slate-600 disabled:to-slate-700 disabled:text-slate-300 disabled:shadow-none transition-all cursor-pointer shadow-[0_0_18px_rgba(16,185,129,0.5)]"
                >
                  {lawyersFull
                    ? 'PENGACARA PENUH (SEWA DI TOKO)'
                    : state.cash < cost
                      ? `KAS KURANG (${formatMoney(cost)})`
                      : (state.shareCards ?? 0) < shareCardCost
                        ? `KARTU SAHAM KURANG (${shareCardCost.toLocaleString('id-ID')} Kartu)`
                      : requiresShareCards && shareCardCost > 0
                        ? `BELI (${formatMoney(cost)} + ${shareCardCost} Kartu)`
                        : `BELI ${effectiveShare}% SAHAM`}
              </button>
            </div>
          ) : null}

          {/* TAWAR SAHAM KE PEMILIK (Jika ada pemain lain / rival memiliki saham di sini) */}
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
                    disabled={state.cash < offerAmount || offerAmount <= 0 || slotsFull}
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

          {/* Investasi Otomatis (Hanya jika bukan 100% terkunci) */}
          {!isFullyOwnedNoOpen && (
            <div className="rounded-lg bg-[#0D1E54] border border-blue-400/25 p-2 space-y-1.5">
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
                        placeId: venue.placeId,
                        name: venue.name,
                        category: venue.category,
                        lat: venue.lat,
                        lng: venue.lng,
                        googleMapsUri: venue.googleMapsUri,
                        baseValuation: venue.valuation,
                        dailyCheckins: venue.dailyCheckins,
                        rivalPercent: venue.rivalPercent,
                        rivalOwnerName: venue.rivalOwnerName,
                        rivalAvatarId: venue.rivalAvatarId,
                        isRare: venue.isRare,
                        isLegendary: venue.isLegendary,
                        starRating: venue.starRating,
                        diamondCostPer10Pct: venue.diamondCostPer10Pct,
                        shareStepPercent: 10,
                        cashThreshold: autoThreshold,
                      },
                      !autoInvestActive
                    )
                  }
                  className={`px-2 py-0.5 rounded text-[9px] font-extrabold cursor-pointer ${
                    autoInvestActive
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-[#162C6E] text-blue-200 border border-blue-400/30'
                  }`}
                >
                  {autoInvestActive ? 'AKTIF' : 'AKTIFKAN'}
                </button>
              </div>
              <div className="flex items-center gap-1 text-[9px]">
                <span className="text-blue-200">Kas ≥</span>
                {[25000, 50000, 100000].map((thr) => (
                  <button
                    key={thr}
                    type="button"
                    onClick={() => setAutoThreshold(thr)}
                    className={`px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer ${
                      autoThreshold === thr
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#162C6E] text-blue-200'
                    }`}
                  >
                    {formatMoney(thr)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
