import * as d3 from 'd3';
import { EmergencyType, IncidentRecord, LatLngPoint } from '../types/yatra';

export type HotspotFilterMode = 'high_risk' | 'active_only' | 'all';
export type HotspotRiskTier = 'critical' | 'elevated' | 'moderate';

export interface ProjectedIncident {
  incident: IncidentRecord;
  x: number;
  y: number;
  weight: number;
}

export interface IncidentHotspotCluster {
  id: string;
  x: number;
  y: number;
  centroid: LatLngPoint;
  incidents: IncidentRecord[];
  projectedPoints: [number, number][];
  hull: [number, number][] | null;
  totalCount: number;
  activeCount: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  riskIndex: number; // 0 - 100 composite hotspot intensity
  riskTier: HotspotRiskTier;
  dominantType: EmergencyType;
  primaryLocation: string;
  latestUpdatedAt: string;
}

export function getIncidentSeverityWeight(incident: IncidentRecord): number {
  const base = incident.severity === 'critical' ? 3.2 : incident.severity === 'high' ? 2.1 : 1.0;
  const activeBoost = incident.status !== 'resolved' ? 1.35 : 0.65;
  return base * activeBoost;
}

export function filterIncidentsForHotspots(
  incidents: IncidentRecord[],
  mode: HotspotFilterMode
): IncidentRecord[] {
  if (mode === 'high_risk') {
    return incidents.filter((inc) => inc.severity === 'critical' || inc.severity === 'high');
  }
  if (mode === 'active_only') {
    return incidents.filter((inc) => inc.status !== 'resolved');
  }
  return incidents;
}

function getDominantEmergencyType(incidents: IncidentRecord[]): EmergencyType {
  const counts = new Map<EmergencyType, number>();
  for (const inc of incidents) {
    counts.set(inc.emergencyType, (counts.get(inc.emergencyType) || 0) + getIncidentSeverityWeight(inc));
  }
  let top: EmergencyType = 'other';
  let best = -1;
  for (const [type, score] of counts.entries()) {
    if (score > best) {
      best = score;
      top = type;
    }
  }
  return top;
}

/**
 * Zoom-aware screen-space spatial clustering for real-time D3 hotspot visualization.
 * Incidents within `clusterRadiusPx` of a cluster's weighted centroid merge dynamically
 * as the map pans/zooms or as new SOS alerts arrive.
 */
export function aggregateIncidentHotspots(
  incidents: IncidentRecord[],
  project: (lat: number, lng: number) => { x: number; y: number },
  clusterRadiusPx: number
): IncidentHotspotCluster[] {
  if (incidents.length === 0) return [];

  // Sort highest severity & most recent first so cluster seeds anchor on high-risk incidents
  const sorted = [...incidents].sort((a, b) => {
    const wDiff = getIncidentSeverityWeight(b) - getIncidentSeverityWeight(a);
    if (Math.abs(wDiff) > 0.01) return wDiff;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const projected: ProjectedIncident[] = sorted.map((incident) => {
    const pt = project(incident.lat, incident.lng);
    return {
      incident,
      x: pt.x,
      y: pt.y,
      weight: getIncidentSeverityWeight(incident),
    };
  });

  interface MutableBucket {
    items: ProjectedIncident[];
    sumX: number;
    sumY: number;
    sumLat: number;
    sumLng: number;
    sumWeight: number;
  }

  const buckets: MutableBucket[] = [];
  const radiusSq = clusterRadiusPx * clusterRadiusPx;

  for (const item of projected) {
    let bestBucket: MutableBucket | null = null;
    let bestDistSq = Infinity;

    for (const bucket of buckets) {
      const cx = bucket.sumX / bucket.sumWeight;
      const cy = bucket.sumY / bucket.sumWeight;
      const dx = item.x - cx;
      const dy = item.y - cy;
      const dSq = dx * dx + dy * dy;
      if (dSq <= radiusSq && dSq < bestDistSq) {
        bestDistSq = dSq;
        bestBucket = bucket;
      }
    }

    if (bestBucket) {
      bestBucket.items.push(item);
      bestBucket.sumX += item.x * item.weight;
      bestBucket.sumY += item.y * item.weight;
      bestBucket.sumLat += item.incident.lat * item.weight;
      bestBucket.sumLng += item.incident.lng * item.weight;
      bestBucket.sumWeight += item.weight;
    } else {
      buckets.push({
        items: [item],
        sumX: item.x * item.weight,
        sumY: item.y * item.weight,
        sumLat: item.incident.lat * item.weight,
        sumLng: item.incident.lng * item.weight,
        sumWeight: item.weight,
      });
    }
  }

  const clusters: IncidentHotspotCluster[] = buckets.map((bucket) => {
    const members = bucket.items.map((i) => i.incident);
    const x = bucket.sumX / bucket.sumWeight;
    const y = bucket.sumY / bucket.sumWeight;
    const centroid = {
      lat: Number((bucket.sumLat / bucket.sumWeight).toFixed(5)),
      lng: Number((bucket.sumLng / bucket.sumWeight).toFixed(5)),
    };

    const criticalCount = members.filter((m) => m.severity === 'critical').length;
    const highCount = members.filter((m) => m.severity === 'high').length;
    const mediumCount = members.filter((m) => m.severity === 'medium').length;
    const activeCount = members.filter((m) => m.status !== 'resolved').length;

    // Composite 0-100 hotspot intensity score
    const rawRisk =
      criticalCount * 30 +
      highCount * 18 +
      mediumCount * 8 +
      activeCount * 10 +
      Math.min(18, members.length * 4);
    const riskIndex = Math.min(100, Math.max(18, Math.round(rawRisk)));

    const riskTier: HotspotRiskTier =
      criticalCount > 0 || riskIndex >= 72
        ? 'critical'
        : highCount > 0 || riskIndex >= 45
          ? 'elevated'
          : 'moderate';

    const projectedPoints: [number, number][] = bucket.items.map((i) => [i.x, i.y]);
    const hull = projectedPoints.length >= 3 ? d3.polygonHull(projectedPoints) : null;

    // Stable deterministic ID based on sorted member IDs
    const id = `cluster_${members
      .map((m) => m.id)
      .sort()
      .slice(0, 3)
      .join('_')}`;

    const latestUpdatedAt = members
      .map((m) => m.updatedAt)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

    return {
      id,
      x,
      y,
      centroid,
      incidents: members,
      projectedPoints,
      hull,
      totalCount: members.length,
      activeCount,
      criticalCount,
      highCount,
      mediumCount,
      riskIndex,
      riskTier,
      dominantType: getDominantEmergencyType(members),
      primaryLocation: members[0].locationLabel,
      latestUpdatedAt,
    };
  });

  // Order highest risk first for both z-order and inspector ranking
  return clusters.sort((a, b) => b.riskIndex - a.riskIndex || b.totalCount - a.totalCount);
}

/**
 * Geographic clustering (in meters) used by the side inspector panel so ranked hotspot summaries
 * remain consistent even before the user interacts with the map zoom.
 */
export function aggregateGeographicHotspots(
  incidents: IncidentRecord[],
  radiusKm = 2.5
): IncidentHotspotCluster[] {
  // Simple equirectangular km projection around India's centroid for regional grouping
  const refLat = 25.0;
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos((refLat * Math.PI) / 180);
  return aggregateIncidentHotspots(
    incidents,
    (lat, lng) => ({
      x: lng * kmPerDegLng,
      y: lat * kmPerDegLat,
    }),
    radiusKm
  );
}

export const HOTSPOT_TIER_COLORS: Record<
  HotspotRiskTier,
  { core: string; ring: string; tint: string; label: string }
> = {
  critical: {
    core: '#DC2626',
    ring: '#EF4444',
    tint: 'rgba(239, 68, 68, 0.16)',
    label: 'Critical Hotspot',
  },
  elevated: {
    core: '#D97706',
    ring: '#F59E0B',
    tint: 'rgba(245, 158, 11, 0.16)',
    label: 'Elevated Risk',
  },
  moderate: {
    core: '#58134B',
    ring: '#8B276F',
    tint: 'rgba(88, 19, 75, 0.14)',
    label: 'Moderate Cluster',
  },
};
