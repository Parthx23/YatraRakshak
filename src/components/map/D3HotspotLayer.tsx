import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import * as d3 from 'd3';
import { IncidentRecord } from '../../types/yatra';
import {
  aggregateIncidentHotspots,
  filterIncidentsForHotspots,
  getIncidentSeverityWeight,
  HOTSPOT_TIER_COLORS,
  HotspotFilterMode,
  IncidentHotspotCluster,
} from '../../utils/hotspotClustering';

export interface D3HotspotLayerProps {
  map: L.Map | null;
  incidents: IncidentRecord[];
  enabled: boolean;
  showDensityContours: boolean;
  filterMode: HotspotFilterMode;
  clusterRadiusPx: number;
  selectedClusterId: string | null;
  onSelectCluster: (cluster: IncidentHotspotCluster | null) => void;
  onClustersComputed?: (clusters: IncidentHotspotCluster[]) => void;
}

interface HoverTooltipState {
  cluster: IncidentHotspotCluster;
  clientX: number;
  clientY: number;
}

export const D3HotspotLayer: React.FC<D3HotspotLayerProps> = ({
  map,
  incidents,
  enabled,
  showDensityContours,
  filterMode,
  clusterRadiusPx,
  selectedClusterId,
  onSelectCluster,
  onClustersComputed,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltipState | null>(null);

  const onSelectClusterRef = useRef(onSelectCluster);
  onSelectClusterRef.current = onSelectCluster;
  const onClustersComputedRef = useRef(onClustersComputed);
  onClustersComputedRef.current = onClustersComputed;

  // Create and attach a dedicated D3 SVG element inside Leaflet's overlayPane
  useEffect(() => {
    if (!map) return;

    const overlayPane = map.getPanes().overlayPane;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'leaflet-zoom-hide yr-d3-hotspot-svg');
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.overflow = 'visible';
    svg.style.pointerEvents = 'none';
    svg.style.zIndex = '450';

    const rootG = d3.select(svg).append('g').attr('class', 'yr-d3-hotspot-root');
    rootG.append('g').attr('class', 'yr-d3-contours-layer');
    rootG.append('g').attr('class', 'yr-d3-hulls-layer');
    rootG.append('g').attr('class', 'yr-d3-links-layer');
    rootG.append('g').attr('class', 'yr-d3-clusters-layer');

    overlayPane.appendChild(svg);
    svgRef.current = svg;

    return () => {
      if (svg.parentNode) {
        svg.parentNode.removeChild(svg);
      }
      svgRef.current = null;
    };
  }, [map]);

  // Project, cluster, and render D3 contours + proportional severity-arc nodes on map events & data updates
  useEffect(() => {
    if (!map || !svgRef.current) return;

    const svgEl = svgRef.current;
    const svg = d3.select(svgEl);
    const rootG = svg.select<SVGGElement>('g.yr-d3-hotspot-root');
    const contoursLayer = rootG.select<SVGGElement>('g.yr-d3-contours-layer');
    const hullsLayer = rootG.select<SVGGElement>('g.yr-d3-hulls-layer');
    const linksLayer = rootG.select<SVGGElement>('g.yr-d3-links-layer');
    const clustersLayer = rootG.select<SVGGElement>('g.yr-d3-clusters-layer');

    const filtered = filterIncidentsForHotspots(incidents, filterMode);

    const renderLayer = () => {
      if (!enabled) {
        contoursLayer.selectAll('*').remove();
        hullsLayer.selectAll('*').remove();
        linksLayer.selectAll('*').remove();
        clustersLayer.selectAll('*').remove();
        setHoverTooltip(null);
        onClustersComputedRef.current?.([]);
        return;
      }

      const size = map.getSize();
      const pad = 120;
      const topLeftLayer = map.containerPointToLayerPoint([-pad, -pad]);
      const width = size.x + pad * 2;
      const height = size.y + pad * 2;

      svgEl.setAttribute('width', String(width));
      svgEl.setAttribute('height', String(height));
      L.DomUtil.setPosition(svgEl as unknown as HTMLElement, topLeftLayer);

      // Helper to convert lat/lng -> coordinates inside the padded SVG viewport
      const projectToSvg = (lat: number, lng: number) => {
        const pt = map.latLngToLayerPoint([lat, lng]);
        return {
          x: pt.x - topLeftLayer.x,
          y: pt.y - topLeftLayer.y,
        };
      };

      const clusters = aggregateIncidentHotspots(filtered, projectToSvg, clusterRadiusPx);
      onClustersComputedRef.current?.(clusters);

      // 1. D3 Kernel Density Contours (Heatmap Isolines)
      if (showDensityContours && filtered.length > 0) {
        const visibleWeightedPoints: Array<{ x: number; y: number; weight: number }> = [];
        for (const inc of filtered) {
          const pt = projectToSvg(inc.lat, inc.lng);
          if (pt.x >= -80 && pt.x <= width + 80 && pt.y >= -80 && pt.y <= height + 80) {
            visibleWeightedPoints.push({
              x: pt.x,
              y: pt.y,
              weight: getIncidentSeverityWeight(inc),
            });
          }
        }

        if (visibleWeightedPoints.length > 0) {
          const bandwidth = Math.max(24, Math.min(68, clusterRadiusPx * 0.72));
          const contourGenerator = d3
            .contourDensity<{ x: number; y: number; weight: number }>()
            .x((d) => d.x)
            .y((d) => d.y)
            .weight((d) => d.weight)
            .size([width, height])
            .bandwidth(bandwidth)
            .thresholds(6);

          const contours = contourGenerator(visibleWeightedPoints);
          const maxContourVal = d3.max(contours, (c) => c.value) || 0.001;
          const colorInterpolator = d3.interpolateRgbBasis([
            'rgba(245, 158, 11, 0.14)',
            'rgba(239, 68, 68, 0.24)',
            'rgba(88, 19, 75, 0.34)',
          ]);

          const geoPath = d3.geoPath();
          contoursLayer
            .selectAll<SVGPathElement, d3.ContourMultiPolygon>('path.yr-contour')
            .data(contours)
            .join(
              (enter) =>
                enter
                  .append('path')
                  .attr('class', 'yr-contour')
                  .attr('pointer-events', 'none')
                  .attr('d', geoPath)
                  .attr('fill', (d) => colorInterpolator(d.value / maxContourVal))
                  .attr('stroke', (d) =>
                    d.value / maxContourVal > 0.55 ? 'rgba(220, 38, 38, 0.38)' : 'rgba(217, 119, 6, 0.24)'
                  )
                  .attr('stroke-width', 1)
                  .attr('opacity', 0)
                  .call((sel) => sel.transition().duration(260).attr('opacity', 1)),
              (update) =>
                update
                  .attr('d', geoPath)
                  .attr('fill', (d) => colorInterpolator(d.value / maxContourVal))
                  .attr('stroke', (d) =>
                    d.value / maxContourVal > 0.55 ? 'rgba(220, 38, 38, 0.38)' : 'rgba(217, 119, 6, 0.24)'
                  )
                  .attr('opacity', 1),
              (exit) => exit.remove()
            );
        } else {
          contoursLayer.selectAll('*').remove();
        }
      } else {
        contoursLayer.selectAll('*').remove();
      }

      // 2. Convex Hull Perimeters for Multi-Point Clusters (3+ incidents)
      const hullClusters = clusters.filter((c) => c.hull && c.hull.length >= 3);
      const hullPath = (pts: [number, number][]) => `M${pts.map((p) => `${p[0]},${p[1]}`).join('L')}Z`;

      hullsLayer
        .selectAll<SVGPathElement, IncidentHotspotCluster>('path.yr-cluster-hull')
        .data(hullClusters, (d) => d.id)
        .join(
          (enter) =>
            enter
              .append('path')
              .attr('class', 'yr-cluster-hull')
              .attr('pointer-events', 'none')
              .attr('d', (d) => hullPath(d.hull!))
              .attr('fill', (d) => HOTSPOT_TIER_COLORS[d.riskTier].tint)
              .attr('stroke', (d) => HOTSPOT_TIER_COLORS[d.riskTier].ring)
              .attr('stroke-width', (d) => (d.id === selectedClusterId ? 2 : 1.25))
              .attr('stroke-dasharray', '5 4')
              .attr('opacity', (d) => (d.id === selectedClusterId ? 0.95 : 0.6)),
          (update) =>
            update
              .attr('d', (d) => hullPath(d.hull!))
              .attr('fill', (d) => HOTSPOT_TIER_COLORS[d.riskTier].tint)
              .attr('stroke', (d) => HOTSPOT_TIER_COLORS[d.riskTier].ring)
              .attr('stroke-width', (d) => (d.id === selectedClusterId ? 2 : 1.25))
              .attr('opacity', (d) => (d.id === selectedClusterId ? 0.95 : 0.6)),
          (exit) => exit.remove()
        );

      // 3. Spider Lines from Selected Cluster Centroid to Member Incidents
      const selectedCluster = clusters.find((c) => c.id === selectedClusterId);
      const linkPoints = selectedCluster && selectedCluster.totalCount > 1 ? selectedCluster.projectedPoints : [];

      linksLayer
        .selectAll<SVGLineElement, [number, number]>('line.yr-cluster-link')
        .data(linkPoints)
        .join('line')
        .attr('class', 'yr-cluster-link')
        .attr('pointer-events', 'none')
        .attr('x1', selectedCluster ? selectedCluster.x : 0)
        .attr('y1', selectedCluster ? selectedCluster.y : 0)
        .attr('x2', (d) => d[0])
        .attr('y2', (d) => d[1])
        .attr('stroke', '#58134B')
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '3 3')
        .attr('opacity', 0.7);

      linksLayer
        .selectAll<SVGCircleElement, [number, number]>('circle.yr-cluster-member-dot')
        .data(linkPoints)
        .join('circle')
        .attr('class', 'yr-cluster-member-dot')
        .attr('pointer-events', 'none')
        .attr('cx', (d) => d[0])
        .attr('cy', (d) => d[1])
        .attr('r', 4)
        .attr('fill', '#FFFFFF')
        .attr('stroke', '#58134B')
        .attr('stroke-width', 2);

      // 4. Interactive Proportional D3 Cluster Nodes with Severity Donut Arcs
      const radiusScale = d3.scaleSqrt().domain([1, 10]).range([17, 34]).clamp(true);
      const pie = d3
        .pie<{ key: string; value: number; color: string }>()
        .sort(null)
        .value((d) => d.value);

      const nodeGroups = clustersLayer
        .selectAll<SVGGElement, IncidentHotspotCluster>('g.yr-hotspot-node')
        .data(clusters, (d) => d.id)
        .join(
          (enter) => {
            const g = enter
              .append('g')
              .attr('class', 'yr-hotspot-node')
              .style('cursor', 'pointer')
              .style('pointer-events', 'auto')
              .attr('transform', (d) => `translate(${d.x},${d.y}) scale(0.7)`)
              .attr('opacity', 0);

            // Outer translucent risk halo
            g.append('circle').attr('class', 'yr-halo-ring');
            // Active pulsing radar ring (for active critical hotspots)
            g.append('circle').attr('class', 'yr-radar-ring');
            // White backing plate
            g.append('circle').attr('class', 'yr-core-bg');
            // Severity breakdown donut arc group
            g.append('g').attr('class', 'yr-severity-arcs');
            // Inner colored badge disc
            g.append('circle').attr('class', 'yr-core-fill');
            // Count text
            g.append('text').attr('class', 'yr-core-count');
            // Risk index micro-caption beneath larger clusters
            g.append('text').attr('class', 'yr-core-risk');

            g.transition()
              .duration(260)
              .ease(d3.easeCubicOut)
              .attr('transform', (d) => `translate(${d.x},${d.y}) scale(1)`)
              .attr('opacity', 1);

            return g;
          },
          (update) =>
            update
              .attr('transform', (d) => `translate(${d.x},${d.y}) scale(1)`)
              .attr('opacity', 1),
          (exit) =>
            exit
              .transition()
              .duration(180)
              .attr('opacity', 0)
              .remove()
        );

      nodeGroups.each(function (d) {
        const g = d3.select(this);
        const r = radiusScale(d.totalCount);
        const palette = HOTSPOT_TIER_COLORS[d.riskTier];
        const isSelected = d.id === selectedClusterId;

        g.select('circle.yr-halo-ring')
          .attr('r', r + (isSelected ? 13 : 9))
          .attr('fill', palette.tint)
          .attr('stroke', isSelected ? '#58134B' : palette.ring)
          .attr('stroke-width', isSelected ? 2 : 1)
          .attr('stroke-opacity', isSelected ? 0.95 : 0.45);

        const radar = g.select('circle.yr-radar-ring');
        if (d.activeCount > 0 && d.riskTier === 'critical') {
          radar
            .attr('r', r + 8)
            .attr('fill', 'none')
            .attr('stroke', '#EF4444')
            .attr('stroke-width', 2)
            .attr('class', 'yr-radar-ring yr-hotspot-pulse');
        } else {
          radar.attr('r', 0).attr('stroke', 'none').attr('class', 'yr-radar-ring');
        }

        g.select('circle.yr-core-bg')
          .attr('r', r + 2)
          .attr('fill', '#FFFFFF')
          .attr('filter', 'drop-shadow(0 3px 6px rgba(23,23,23,0.22))');

        // Draw D3 donut severity breakdown ring
        const slices = [
          { key: 'critical', value: d.criticalCount, color: '#DC2626' },
          { key: 'high', value: d.highCount, color: '#F59E0B' },
          { key: 'medium', value: d.mediumCount, color: '#58134B' },
        ].filter((s) => s.value > 0);

        const arcGen = d3
          .arc<d3.PieArcDatum<{ key: string; value: number; color: string }>>()
          .innerRadius(r - 4.5)
          .outerRadius(r + 1.5)
          .padAngle(slices.length > 1 ? 0.06 : 0);

        g.select('g.yr-severity-arcs')
          .selectAll<SVGPathElement, d3.PieArcDatum<{ key: string; value: number; color: string }>>('path')
          .data(pie(slices), (s) => s.data.key)
          .join('path')
          .attr('d', arcGen)
          .attr('fill', (s) => s.data.color);

        g.select('circle.yr-core-fill')
          .attr('r', r - 5.5)
          .attr('fill', isSelected ? '#58134B' : palette.core);

        g.select('text.yr-core-count')
          .attr('text-anchor', 'middle')
          .attr('dy', '0.35em')
          .attr('fill', '#FFFFFF')
          .attr('font-family', 'JetBrains Mono, monospace')
          .attr('font-size', r >= 24 ? '13px' : '11px')
          .attr('font-weight', '700')
          .text(String(d.totalCount));

        g.select('text.yr-core-risk')
          .attr('text-anchor', 'middle')
          .attr('y', r + 15)
          .attr('fill', '#171717')
          .attr('font-family', 'Inter, sans-serif')
          .attr('font-size', '10px')
          .attr('font-weight', '700')
          .attr('paint-order', 'stroke')
          .attr('stroke', 'rgba(255,255,255,0.92)')
          .attr('stroke-width', 3)
          .text(`Risk ${d.riskIndex}`);
      });

      nodeGroups
        .on('mouseenter', function (event: MouseEvent, d) {
          d3.select(this)
            .raise()
            .transition()
            .duration(140)
            .attr('transform', `translate(${d.x},${d.y}) scale(1.09)`);
          setHoverTooltip({
            cluster: d,
            clientX: event.clientX,
            clientY: event.clientY,
          });
        })
        .on('mousemove', function (event: MouseEvent, d) {
          setHoverTooltip({
            cluster: d,
            clientX: event.clientX,
            clientY: event.clientY,
          });
        })
        .on('mouseleave', function (_event: MouseEvent, d) {
          d3.select(this)
            .transition()
            .duration(140)
            .attr('transform', `translate(${d.x},${d.y}) scale(1)`);
          setHoverTooltip(null);
        })
        .on('mousedown', function (event: MouseEvent) {
          event.stopPropagation();
        })
        .on('click', function (event: MouseEvent, d) {
          event.stopPropagation();
          onSelectClusterRef.current(d);
        })
        .on('dblclick', function (event: MouseEvent, d) {
          event.stopPropagation();
          event.preventDefault();
          onSelectClusterRef.current(d);
          if (d.incidents.length > 1) {
            const bounds = L.latLngBounds(d.incidents.map((inc) => [inc.lat, inc.lng] as [number, number]));
            map.flyToBounds(bounds.pad(0.45), { maxZoom: 16, duration: 0.55 });
          } else {
            map.flyTo([d.centroid.lat, d.centroid.lng], Math.max(map.getZoom(), 15), { duration: 0.5 });
          }
        });
    };

    renderLayer();

    map.on('zoomend moveend viewreset resize', renderLayer);
    return () => {
      map.off('zoomend moveend viewreset resize', renderLayer);
    };
  }, [map, incidents, enabled, showDensityContours, filterMode, clusterRadiusPx, selectedClusterId]);

  if (!enabled || !hoverTooltip) return null;

  const { cluster, clientX, clientY } = hoverTooltip;
  const tierMeta = HOTSPOT_TIER_COLORS[cluster.riskTier];

  return (
    <div
      className="fixed z-[1200] pointer-events-none bg-white border border-[#E5E7EB] rounded-2xl shadow-lg px-3.5 py-2.5 w-64"
      style={{
        left: Math.min(window.innerWidth - 272, clientX + 14),
        top: Math.max(12, clientY - 12),
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#171717] truncate">{cluster.primaryLocation}</span>
        <span
          className="text-xs font-mono font-bold tabular-nums shrink-0"
          style={{ color: tierMeta.core }}
        >
          {cluster.riskIndex}/100
        </span>
      </div>
      <div className="mt-1 text-[11px] text-[#6B7280] flex items-center gap-1.5 flex-wrap">
        <span className="font-semibold" style={{ color: tierMeta.core }}>
          {tierMeta.label}
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{cluster.totalCount} incidents</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{cluster.activeCount} active</span>
      </div>
      <div className="mt-2 pt-2 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6B7280]">
        <span className="tabular-nums">
          {cluster.criticalCount} critical · {cluster.highCount} high
        </span>
        <span className="capitalize font-medium text-[#58134B]">{cluster.dominantType}</span>
      </div>
      <div className="mt-1 text-[10px] text-[#6B7280]">
        Click to inspect · Double-click to zoom in
      </div>
    </div>
  );
};
