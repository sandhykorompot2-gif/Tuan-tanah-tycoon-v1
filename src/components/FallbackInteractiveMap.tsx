import { Plane } from 'lucide-react';
import {
  MutableRefObject,
  PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  WheelEvent,
} from 'react';
import { formatCountdown } from '../tycoon/economy';
import {
  DiscoveredVenue,
  OnlinePlayerInfo,
  OwnedProperty,
  TycoonState,
} from '../tycoon/types';
import { FramedAvatar } from './FramedAvatar';
import { HexPropertyBadge } from './LandlordPropertyVisuals';

interface FallbackInteractiveMapProps {
  center: { lat: number; lng: number };
  zoom: number;
  state: TycoonState;
  liveAgentPos: { lat: number; lng: number };
  travelRemainingSec: number;
  otherOnlineAgents: OnlinePlayerInfo[];
  filteredVenues: DiscoveredVenue[];
  ownedById: Record<string, OwnedProperty>;
  selectedVenue: DiscoveredVenue | null;
  poppingVenues: Record<string, number>;
  nowMs: number;
  agentMarkerRef: MutableRefObject<HTMLDivElement | null>;
  onCenterChange: (coords: { lat: number; lng: number }) => void;
  onZoomChange: (zoom: number) => void;
  onMapClick: (coords: { lat: number; lng: number }) => void;
  onSelectVenue: (venue: DiscoveredVenue) => void;
  onInspectOnlinePlayer: (player: OnlinePlayerInfo) => void;
}

const TILE_SIZE = 256;

function clampLat(lat: number): number {
  return Math.max(-85, Math.min(85, lat));
}

function normalizeLng(lng: number): number {
  let x = ((lng + 180) % 360 + 360) % 360 - 180;
  if (x === -180 && lng > 0) x = 180;
  return x;
}

function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const siny = Math.sin((clampLat(lat) * Math.PI) / 180);
  const clippedSin = Math.max(-0.9999, Math.min(0.9999, siny));
  const x = ((normalizeLng(lng) + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + clippedSin) / (1 - clippedSin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPxToLatLng(x: number, y: number, zoom: number): { lat: number; lng: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = normalizeLng((x / scale) * 360 - 180);
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = clampLat((180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))));
  return { lat, lng };
}

export function FallbackInteractiveMap({
  center,
  zoom,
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
  onCenterChange,
  onZoomChange,
  onMapClick,
  onSelectVenue,
  onInspectOnlinePlayer,
}: FallbackInteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 640, height: 420 });
  const [failedTiles, setFailedTiles] = useState<Record<string, boolean>>({});
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startCenter: { lat: number; lng: number };
    movedDist: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setSize({
        width: Math.max(200, el.clientWidth),
        height: Math.max(200, el.clientHeight),
      });
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const clampedZoom = Math.max(2, Math.min(18, Math.round(zoom)));
  const centerPx = useMemo(
    () => latLngToWorldPx(center.lat, center.lng, clampedZoom),
    [center.lat, center.lng, clampedZoom]
  );

  const topLeftX = centerPx.x - size.width / 2;
  const topLeftY = centerPx.y - size.height / 2;
  const numTiles = Math.pow(2, clampedZoom);

  const tiles = useMemo(() => {
    const minTx = Math.floor(topLeftX / TILE_SIZE);
    const maxTx = Math.floor((topLeftX + size.width) / TILE_SIZE);
    const minTy = Math.max(0, Math.floor(topLeftY / TILE_SIZE));
    const maxTy = Math.min(numTiles - 1, Math.floor((topLeftY + size.height) / TILE_SIZE));

    const result: Array<{
      key: string;
      x: number;
      y: number;
      z: number;
      left: number;
      top: number;
    }> = [];
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const wrappedTx = ((tx % numTiles) + numTiles) % numTiles;
        result.push({
          key: `${clampedZoom}-${tx}-${ty}`,
          x: wrappedTx,
          y: ty,
          z: clampedZoom,
          left: tx * TILE_SIZE - topLeftX,
          top: ty * TILE_SIZE - topLeftY,
        });
      }
    }
    return result;
  }, [topLeftX, topLeftY, size.width, size.height, clampedZoom, numTiles]);

  const toScreen = (lat: number, lng: number): { left: number; top: number } | null => {
    const pt = latLngToWorldPx(lat, lng, clampedZoom);
    const worldWidth = numTiles * TILE_SIZE;
    let dx = pt.x - centerPx.x;
    if (dx > worldWidth / 2) dx -= worldWidth;
    if (dx < -worldWidth / 2) dx += worldWidth;
    const left = size.width / 2 + dx;
    const top = pt.y - topLeftY;
    if (left < -80 || left > size.width + 80 || top < -80 || top > size.height + 80) {
      return null;
    }
    return { left, top };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-map-marker="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startCenter: center,
      movedDist: 0,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    d.movedDist = Math.max(d.movedDist, Math.hypot(dx, dy));
    const startPx = latLngToWorldPx(d.startCenter.lat, d.startCenter.lng, clampedZoom);
    const nextCoords = worldPxToLatLng(startPx.x - dx, startPx.y - dy, clampedZoom);
    onCenterChange(nextCoords);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !d.active) return;
    dragRef.current = null;
    if (d.movedDist < 6) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const worldX = topLeftX + clickX;
      const worldY = topLeftY + clickY;
      const coords = worldPxToLatLng(worldX, worldY, clampedZoom);
      onMapClick(coords);
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    const nextZoom = Math.max(2, Math.min(18, clampedZoom + delta));
    if (nextZoom !== clampedZoom) {
      onZoomChange(nextZoom);
    }
  };

  const playerScreen =
    state.playerLat !== null && state.playerLng !== null
      ? toScreen(state.playerLat, state.playerLng)
      : null;
  const agentScreen = toScreen(liveAgentPos.lat, liveAgentPos.lng);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      onWheel={handleWheel}
      className="relative w-full h-full bg-[#07153F] select-none touch-none overflow-hidden cursor-grab active:cursor-grabbing"
    >
      {/* Lapisan Grid Fallback di bawah Ubin Peta */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      {/* Ubin Peta Gelap Interaktif (CartoDB Dark Matter -> OpenStreetMap Fallback) */}
      {tiles.map((tile) => {
        const useOsm = Boolean(failedTiles[tile.key]);
        const src = useOsm
          ? `https://tile.openstreetmap.org/${tile.z}/${tile.x}/${tile.y}.png`
          : `https://basemaps.cartocdn.com/dark_all/${tile.z}/${tile.x}/${tile.y}.png`;
        return (
          <img
            key={tile.key}
            src={src}
            alt=""
            draggable={false}
            onError={() => {
              if (!useOsm) {
                setFailedTiles((prev) => ({ ...prev, [tile.key]: true }));
              }
            }}
            style={{
              position: 'absolute',
              left: tile.left,
              top: tile.top,
              width: TILE_SIZE,
              height: TILE_SIZE,
              filter: useOsm
                ? 'invert(0.92) hue-rotate(190deg) saturate(1.1) brightness(0.82)'
                : 'saturate(1.25) brightness(1.06)',
            }}
            className="pointer-events-none max-w-none"
          />
        );
      })}

      {/* Marker Properti saat Agen sudah tiba */}
      {!state.agentTravel &&
        filteredVenues.map((v, idx) => {
          const pos = toScreen(v.lat, v.lng);
          if (!pos) return null;
          const owned = ownedById[v.placeId];
          const isSelected = selectedVenue?.placeId === v.placeId;
          const upgradeCount = owned
            ? Object.values(owned.amenities).reduce((a, b) => a + b, 0)
            : 0;
          const upgradedAt = state.recentUpgrades[v.placeId] || owned?.lastUpgradedAt || 0;
          const justUpgraded = upgradedAt > 0 && nowMs - upgradedAt < 25000;
          const shouldPop = poppingVenues[v.placeId] !== undefined;

          return (
            <button
              key={v.placeId}
              type="button"
              data-map-marker="true"
              title={v.name}
              onClick={(e) => {
                e.stopPropagation();
                onSelectVenue(v);
              }}
              style={{
                left: pos.left,
                top: pos.top,
                transform: 'translate(-50%, -50%)',
                ...(shouldPop ? { animationDelay: `${(idx % 8) * 45}ms` } : {}),
              }}
              className={`prop-3d-stage absolute z-[5] cursor-pointer ${
                shouldPop ? 'animate-marker-pop' : ''
              } ${isSelected ? 'z-[8]' : ''}`}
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
                  countryCode={v.countryCode}
                  territoryTier={v.territoryTier}
                  size="sm"
                />
              </div>
            </button>
          );
        })}

      {/* Agen Pemain Online Asli Lainnya */}
      {otherOnlineAgents.map((op) => {
        const pos = toScreen(op.lat, op.lng);
        if (!pos) return null;
        return (
          <button
            key={`fb-agent-${op.id}`}
            type="button"
            data-map-marker="true"
            title={`${op.name} (Lv.${op.level})`}
            onClick={(e) => {
              e.stopPropagation();
              onInspectOnlinePlayer(op);
            }}
            style={{ left: pos.left, top: pos.top, transform: 'translate(-50%, -50%)' }}
            className="absolute z-[9] flex flex-col items-center cursor-pointer"
          >
            <FramedAvatar
              avatarId={op.avatarId}
              frameId={op.frameId}
              alt={op.name}
              size="xs"
            />
            <span className="mt-0.5 px-1 rounded bg-sky-500 text-slate-950 font-mono text-[8px] font-bold shadow">
              {op.name.slice(0, 8)}
            </span>
          </button>
        );
      })}

      {/* Lokasi GPS Nyata Pemain */}
      {playerScreen && (
        <div
          style={{ left: playerScreen.left, top: playerScreen.top, transform: 'translate(-50%, -50%)' }}
          className="absolute z-[10] flex flex-col items-center pointer-events-none"
        >
          <div className="w-8 h-8 rounded-full bg-cyan-400/30 border-2 border-cyan-300 flex items-center justify-center shadow-[0_0_16px_rgba(34,211,238,0.85)]">
            <div className="w-3 h-3 rounded-full bg-white animate-pulse" />
          </div>
          <span className="mt-0.5 px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 font-mono text-[8px] font-extrabold shadow">
            Anda (GPS)
          </span>
        </div>
      )}

      {/* Marker Agen Suruhan Anda */}
      {agentScreen && (
        <div
          ref={agentMarkerRef}
          style={{ left: agentScreen.left, top: agentScreen.top, transform: 'translate(-50%, -50%)' }}
          className="absolute z-[11] flex flex-col items-center pointer-events-none"
        >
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
      )}

      {/* Atribusi Ringan Ubin Peta */}
      <div className="absolute bottom-1 right-2 z-[6] pointer-events-none text-[8px] font-mono text-blue-200/55">
        © OpenStreetMap · CARTO
      </div>
    </div>
  );
}
