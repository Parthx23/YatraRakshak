import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Minus, Plus, Crosshair } from 'lucide-react';
import { GeoFenceZone, IncidentRecord, LatLngPoint, MonitoredTouristSummary, RiskLevel } from '../../types/yatra';

interface SafetyMapProps {
  center: LatLngPoint;
  zoom?: number;
  userLocation?: LatLngPoint;
  zones: GeoFenceZone[];
  tourists?: MonitoredTouristSummary[];
  incidents?: IncidentRecord[];
  hideIndividualIncidents?: boolean;
  landmarkLabel?: string;
  draftPolygonPoints?: LatLngPoint[];
  draftCircleCenter?: LatLngPoint | null;
  draftCircleRadius?: number;
  draftRiskCategory?: RiskLevel;
  interactiveDrawMode?: 'none' | 'circle' | 'polygon';
  onMapClick?: (point: LatLngPoint) => void;
  onSelectZone?: (zone: GeoFenceZone) => void;
  showControls?: boolean;
  recenterTrigger?: number;
  className?: string;
  renderMapOverlay?: (map: L.Map | null) => React.ReactNode;
}

const ZONE_COLORS: Record<RiskLevel, { stroke: string; fill: string }> = {
  safe: { stroke: '#16A34A', fill: '#16A34A' },
  warning: { stroke: '#F59E0B', fill: '#F59E0B' },
  danger: { stroke: '#EF4444', fill: '#EF4444' },
};

function createUserGpsIcon() {
  return L.divIcon({
    className: '',
    html: `<div class="yr-gps-pulse"><div class="yr-gps-dot"></div></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createTouristPinIcon(status: RiskLevel, isEmergency?: boolean) {
  const badgeColor = isEmergency || status === 'danger' ? '#EF4444' : status === 'warning' ? '#F59E0B' : '#16A34A';
  const badgeSymbol = isEmergency || status === 'danger' ? '!' : status === 'warning' ? '•' : '✓';
  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <div style="width:32px;height:32px;border-radius:9999px;background:#FFFFFF;border:2px solid #58134B;box-shadow:0 4px 10px rgba(88,19,75,0.2);display:flex;align-items:center;justify-content:center;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#58134B"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
        </div>
        <span style="position:absolute;top:-2px;right:-2px;width:15px;height:15px;border-radius:9999px;background:${badgeColor};color:#fff;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;">${badgeSymbol}</span>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function createDangerWarningIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div style="width:30px;height:30px;border-radius:9999px;background:#EF4444;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(239,68,68,0.45);border:2px solid #fff;font-weight:700;font-size:14px;">
        ▲
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createLandmarkIcon(label: string) {
  const safeText = label.replace(/[<>&"']/g, '');
  return L.divIcon({
    className: '',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:none;">
        <div style="width:30px;height:30px;border-radius:9999px;background:#FFFFFF;border:1.5px solid #E5E7EB;box-shadow:0 3px 10px rgba(0,0,0,0.12);display:flex;align-items:center;justify-content:center;color:#58134B;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/></svg>
        </div>
        <span style="margin-top:3px;background:rgba(255,255,255,0.92);padding:2px 7px;border-radius:8px;font-size:11px;font-weight:600;color:#171717;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.1);">${safeText}</span>
      </div>
    `,
    iconSize: [120, 48],
    iconAnchor: [60, 24],
  });
}

export const SafetyMap: React.FC<SafetyMapProps> = ({
  center,
  zoom = 15,
  userLocation,
  zones,
  tourists = [],
  incidents = [],
  hideIndividualIncidents = false,
  landmarkLabel,
  draftPolygonPoints = [],
  draftCircleCenter = null,
  draftCircleRadius = 350,
  draftRiskCategory = 'warning',
  interactiveDrawMode = 'none',
  onMapClick,
  onSelectZone,
  showControls = true,
  recenterTrigger = 0,
  className = 'w-full h-full',
  renderMapOverlay,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = group;
    setMapInstance(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onMapClickRef.current) {
        onMapClickRef.current({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      setMapInstance(null);
    };
  }, []);

  // Re-center and adjust zoom when center, zoom, or recenterTrigger explicitly changes
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.flyTo([center.lat, center.lng], zoom, {
      duration: 0.55,
    });
  }, [center.lat, center.lng, zoom, recenterTrigger]);

  // Update map cursor for draw modes
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = interactiveDrawMode !== 'none' ? 'crosshair' : '';
  }, [interactiveDrawMode]);

  // Render overlays: zones, landmarks, tourists, incidents, user GPS, drafts
  useEffect(() => {
    const group = layersRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Geo-fence zones
    zones.forEach((zone) => {
      if (!zone.active) return;
      const palette = ZONE_COLORS[zone.riskCategory];
      const badgeLabel = zone.isOfficial ? 'Official Zone' : 'Demo Sample Zone';
      const popupHtml = `
        <div style="min-width:190px;">
          <div style="font-weight:600;color:#171717;margin-bottom:2px;">${zone.name.replace(/[<>&"']/g, '')}</div>
          <div style="font-size:11px;color:${palette.stroke};font-weight:600;margin-bottom:4px;">
            ${zone.riskCategory.toUpperCase()} · ${badgeLabel}
          </div>
          <div style="font-size:12px;color:#6B7280;">${zone.safetyInstructions.replace(/[<>&"']/g, '')}</div>
        </div>
      `;

      if (zone.geometryType === 'polygon' && zone.polygonPoints && zone.polygonPoints.length >= 3) {
        const poly = L.polygon(
          zone.polygonPoints.map((p) => [p.lat, p.lng] as [number, number]),
          {
            color: palette.stroke,
            weight: 2,
            dashArray: zone.riskCategory === 'safe' ? '6 4' : undefined,
            fillColor: palette.fill,
            fillOpacity: 0.16,
          }
        ).bindPopup(popupHtml);
        if (onSelectZone) poly.on('click', () => onSelectZone(zone));
        poly.addTo(group);
      } else {
        const radius = zone.radiusMeters ?? 350;
        // Outer translucent ring
        const outer = L.circle([zone.centerLat, zone.centerLng], {
          radius,
          color: palette.stroke,
          weight: 1.5,
          dashArray: zone.riskCategory === 'safe' ? '5 5' : undefined,
          fillColor: palette.fill,
          fillOpacity: zone.riskCategory === 'danger' ? 0.18 : 0.14,
        }).bindPopup(popupHtml);
        if (onSelectZone) outer.on('click', () => onSelectZone(zone));
        outer.addTo(group);

        // Inner subtle concentric ring matching mockup aesthetic
        L.circle([zone.centerLat, zone.centerLng], {
          radius: Math.round(radius * 0.52),
          color: palette.stroke,
          weight: 0,
          fillColor: palette.fill,
          fillOpacity: zone.riskCategory === 'danger' ? 0.14 : 0.1,
          interactive: false,
        }).addTo(group);

        if (zone.riskCategory === 'danger') {
          L.marker([zone.centerLat, zone.centerLng], {
            icon: createDangerWarningIcon(),
          })
            .bindPopup(popupHtml)
            .addTo(group);
        }
      }
    });

    // 2. Landmark label near center (e.g. Rajwada Palace)
    if (landmarkLabel) {
      L.marker([center.lat - 0.0012, center.lng - 0.0032], {
        icon: createLandmarkIcon(landmarkLabel),
        interactive: false,
      }).addTo(group);
    }

    // 3. Monitored nearby tourists (authorized pins)
    tourists.forEach((tourist) => {
      const marker = L.marker([tourist.lat, tourist.lng], {
        icon: createTouristPinIcon(tourist.zoneStatus, Boolean(tourist.activeIncidentId)),
      });
      marker.bindPopup(`
        <div style="min-width:170px;">
          <div style="font-weight:600;color:#171717;">${tourist.name.replace(/[<>&"']/g, '')}</div>
          <div style="font-size:11px;color:#58134B;font-family:monospace;">${tourist.touristIdCode}</div>
          <div style="font-size:12px;color:#6B7280;margin-top:3px;">${tourist.locationLabel.replace(/[<>&"']/g, '')}</div>
          <div style="font-size:11px;margin-top:4px;font-weight:600;color:#171717;">Safety Score: ${tourist.safetyScore}/100</div>
        </div>
      `);
      marker.addTo(group);
    });

    // 4. Active SOS Incidents (suppressed when D3 hotspot cluster layer is active to prevent clutter)
    if (!hideIndividualIncidents) {
      incidents
        .filter((inc) => inc.status !== 'resolved')
        .forEach((inc) => {
          L.circle([inc.lat, inc.lng], {
            radius: 160,
            color: '#EF4444',
            weight: 2,
            fillColor: '#EF4444',
            fillOpacity: 0.25,
          }).addTo(group);
          L.marker([inc.lat, inc.lng], { icon: createDangerWarningIcon() })
            .bindPopup(`
              <div style="min-width:190px;">
                <div style="font-weight:700;color:#EF4444;">SOS · ${inc.referenceId}</div>
                <div style="font-weight:600;color:#171717;">${inc.touristName.replace(/[<>&"']/g, '')}</div>
                <div style="font-size:12px;color:#6B7280;">${inc.locationLabel.replace(/[<>&"']/g, '')}</div>
                <div style="font-size:11px;margin-top:4px;color:#58134B;font-weight:600;">Status: ${inc.status.replace(/_/g, ' ')}</div>
              </div>
            `)
            .addTo(group);
        });
    }

    // 5. Draft geo-fence geometry for Authority Editor
    const draftPalette = ZONE_COLORS[draftRiskCategory];
    if (draftCircleCenter) {
      L.circle([draftCircleCenter.lat, draftCircleCenter.lng], {
        radius: draftCircleRadius,
        color: draftPalette.stroke,
        weight: 2,
        dashArray: '6 4',
        fillColor: draftPalette.fill,
        fillOpacity: 0.22,
      }).addTo(group);
    }
    if (draftPolygonPoints.length > 0) {
      draftPolygonPoints.forEach((pt) => {
        L.circleMarker([pt.lat, pt.lng], {
          radius: 6,
          color: '#58134B',
          fillColor: '#FFFFFF',
          fillOpacity: 1,
          weight: 2,
        }).addTo(group);
      });
      if (draftPolygonPoints.length >= 2) {
        L.polygon(
          draftPolygonPoints.map((p) => [p.lat, p.lng] as [number, number]),
          {
            color: draftPalette.stroke,
            weight: 2,
            dashArray: '6 4',
            fillColor: draftPalette.fill,
            fillOpacity: 0.2,
          }
        ).addTo(group);
      }
    }

    // 6. User Live GPS Marker (always on top)
    if (userLocation) {
      L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserGpsIcon(),
        zIndexOffset: 1000,
      })
        .bindPopup(`
          <div>
            <div style="font-weight:600;color:#171717;">Your Live GPS Location</div>
            <div style="font-size:11px;font-family:monospace;color:#6B7280;">
              ${userLocation.lat.toFixed(4)}° N, ${userLocation.lng.toFixed(4)}° E
            </div>
          </div>
        `)
        .addTo(group);
    }
  }, [
    zones,
    tourists,
    incidents,
    hideIndividualIncidents,
    userLocation?.lat,
    userLocation?.lng,
    landmarkLabel,
    draftCircleCenter?.lat,
    draftCircleCenter?.lng,
    draftCircleRadius,
    draftPolygonPoints,
    draftRiskCategory,
  ]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleRecenter = () => {
    const target = userLocation || center;
    mapRef.current?.flyTo([target.lat, target.lng], 15, { duration: 0.5 });
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
      {renderMapOverlay ? renderMapOverlay(mapInstance) : null}

      {showControls && (
        <div className="absolute right-3 bottom-24 z-[400] flex flex-col gap-2">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="w-10 h-10 rounded-full bg-white text-[#171717] shadow-md border border-[#E5E7EB] flex items-center justify-center hover:bg-[#F8F5FA] active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="w-10 h-10 rounded-full bg-white text-[#171717] shadow-md border border-[#E5E7EB] flex items-center justify-center hover:bg-[#F8F5FA] active:scale-95 transition"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter on GPS location"
            className="w-10 h-10 rounded-full bg-white text-[#58134B] shadow-md border border-[#E5E7EB] flex items-center justify-center hover:bg-[#F8F5FA] active:scale-95 transition"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
