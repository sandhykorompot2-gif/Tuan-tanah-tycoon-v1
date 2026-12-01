/// <reference types="google.maps" />
import { useMap } from '@vis.gl/react-google-maps';
import * as d3 from 'd3';
import { useCallback, useEffect, useRef } from 'react';
import { DiscoveredVenue, OwnedProperty, SharedShareholder } from '../tycoon/types';

interface PropertyHotspotHeatmapProps {
  visible: boolean;
  venues: DiscoveredVenue[];
  ownedProperties: OwnedProperty[];
  propertyHolders: Record<string, SharedShareholder[]>;
}

function mercatorY(lat: number): number {
  const clamped = Math.max(-85, Math.min(85, lat));
  const rad = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

export function PropertyHotspotHeatmap({
  visible,
  venues,
  ownedProperties,
  propertyHolders,
}: PropertyHotspotHeatmapProps) {
  const map = useMap();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const renderHeatmap = useCallback(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    if (!visible || !map || venues.length === 0) return;

    const bounds = map.getBounds();
    const parent = svgEl.parentElement;
    if (!bounds || !parent) return;

    const width = parent.clientWidth;
    const height = parent.clientHeight;
    if (width <= 0 || height <= 0) return;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const minLng = sw.lng();
    const maxLng = ne.lng();
    const minY = mercatorY(sw.lat());
    const maxY = mercatorY(ne.lat());
    const lngSpan = maxLng - minLng || 0.0001;
    const ySpan = maxY - minY || 0.0001;

    const ownedMap: Record<string, OwnedProperty> = {};
    for (const p of ownedProperties) {
      ownedMap[p.placeId] = p;
    }

    type HeatPoint = { x: number; y: number; weight: number };
    const points: HeatPoint[] = [];

    for (const v of venues) {
      const px = ((v.lng - minLng) / lngSpan) * width;
      const py = (1 - (mercatorY(v.lat) - minY) / ySpan) * height;
      if (px < -80 || px > width + 80 || py < -80 || py > height + 80) continue;

      const owned = ownedMap[v.placeId];
      const holders = propertyHolders[v.placeId]?.length ?? 0;
      const turnoverScore =
        1 +
        Math.min(3, v.dailyCheckins / 25) +
        (v.rivalPercent > 0 ? 0.9 : 0) +
        holders * 0.8 +
        (owned ? 1.4 + Math.min(2, owned.totalRentEarned / 500) : 0);

      // Repeat points slightly proportional to turnover density for D3 contourDensity
      const repeats = Math.max(1, Math.min(6, Math.round(turnoverScore)));
      for (let i = 0; i < repeats; i++) {
        points.push({
          x: px + (i === 0 ? 0 : Math.sin(i * 1.9) * 8),
          y: py + (i === 0 ? 0 : Math.cos(i * 1.9) * 8),
          weight: turnoverScore,
        });
      }
    }

    if (points.length === 0) return;

    const density = d3
      .contourDensity<HeatPoint>()
      .x((d) => d.x)
      .y((d) => d.y)
      .size([width, height])
      .bandwidth(34)
      .thresholds(10)(points);

    if (density.length === 0) return;

    const maxVal = d3.max(density, (d) => d.value) || 1;
    const colorScale = d3
      .scaleSequential((t) => {
        if (t < 0.35) return d3.interpolateRgb('#06b6d4', '#10b981')(t / 0.35);
        if (t < 0.7) return d3.interpolateRgb('#10b981', '#f59e0b')((t - 0.35) / 0.35);
        return d3.interpolateRgb('#f59e0b', '#f43f5e')((t - 0.7) / 0.3);
      })
      .domain([0, maxVal]);

    const defs = svg.append('defs');
    const filter = defs.append('filter').attr('id', 'hotspot-blur');
    filter.append('feGaussianBlur').attr('stdDeviation', '8');

    const group = svg.append('g').attr('filter', 'url(#hotspot-blur)');

    group
      .selectAll('path')
      .data(density)
      .enter()
      .append('path')
      .attr('d', d3.geoPath())
      .attr('fill', (d) => colorScale(d.value))
      .attr('fill-opacity', (d) => 0.08 + (d.value / maxVal) * 0.28)
      .attr('stroke', 'none');
  }, [visible, map, venues, ownedProperties, propertyHolders]);

  useEffect(() => {
    renderHeatmap();
    if (!map) return;

    const listeners = [
      map.addListener('bounds_changed', renderHeatmap),
      map.addListener('zoom_changed', renderHeatmap),
      map.addListener('idle', renderHeatmap),
    ];

    window.addEventListener('resize', renderHeatmap);
    return () => {
      listeners.forEach((l) => l.remove());
      window.removeEventListener('resize', renderHeatmap);
    };
  }, [map, renderHeatmap]);

  if (!visible) return null;

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="absolute inset-0 z-[5] w-full h-full pointer-events-none"
    />
  );
}
