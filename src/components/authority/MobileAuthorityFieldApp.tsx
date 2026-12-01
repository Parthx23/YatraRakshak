import React, { useCallback, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Flame,
  Layers,
  MapPin,
  Monitor,
  Plus,
  Search,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { SafetyMap } from '../map/SafetyMap';
import { D3HotspotLayer } from '../map/D3HotspotLayer';
import { useYatra } from '../../context/YatraContext';
import { IncidentRecord } from '../../types/yatra';
import {
  aggregateGeographicHotspots,
  filterIncidentsForHotspots,
  HOTSPOT_TIER_COLORS,
  HotspotFilterMode,
  IncidentHotspotCluster,
} from '../../utils/hotspotClustering';

type MobileFieldTab = 'hotspots' | 'sos' | 'tourists' | 'zones';

const REGION_PRESETS = [
  { key: 'all_india' as const, label: 'All India', lat: 26.85, lng: 79.85, zoom: 5 },
  { key: 'indore' as const, label: 'Indore', lat: 22.7212, lng: 75.8588, zoom: 14 },
  { key: 'manali' as const, label: 'Manali', lat: 32.2468, lng: 77.1945, zoom: 14 },
  { key: 'jaipur' as const, label: 'Jaipur', lat: 26.9332, lng: 75.8205, zoom: 14 },
  { key: 'gangtok' as const, label: 'Gangtok', lat: 27.3365, lng: 88.6185, zoom: 14 },
];

function triggerHaptic(ms = 16) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      // Haptics unsupported
    }
  }
}

export const MobileAuthorityFieldApp: React.FC = () => {
  const {
    role,
    activeAuthorityOperator,
    setSurface,
    enterDemoRole,
    incidents,
    monitoredTourists,
    geoFences,
    updateIncidentByAuthority,
    simulateLiveIncident,
    verifyTouristIdentityByAuthority,
    toggleGeoFenceActive,
    openPublicVerify,
  } = useYatra();

  const [activeTab, setActiveTab] = useState<MobileFieldTab>('hotspots');
  const [activeRegionKey, setActiveRegionKey] = useState<'all_india' | 'indore' | 'manali' | 'jaipur' | 'gangtok'>('indore');
  const [mapCenter, setMapCenter] = useState({ lat: 22.7212, lng: 75.8588 });
  const [mapZoom, setMapZoom] = useState(14);
  const [recenterTrigger, setRecenterTrigger] = useState(0);

  // D3 Hotspot Layer Controls
  const [showDensityContours, setShowDensityContours] = useState(true);
  const [hotspotFilter, setHotspotFilter] = useState<HotspotFilterMode>('high_risk');
  const [clusterRadiusPx, setClusterRadiusPx] = useState(64);
  const [liveMapClusters, setLiveMapClusters] = useState<IncidentHotspotCluster[]>([]);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [controlsSheetOpen, setControlsSheetOpen] = useState(false);

  // Search for Tourists tab
  const [touristQuery, setTouristQuery] = useState('');

  const fallbackGeoClusters = useMemo(
    () => aggregateGeographicHotspots(filterIncidentsForHotspots(incidents, hotspotFilter), 2.5),
    [incidents, hotspotFilter]
  );

  const displayClusters = liveMapClusters.length > 0 ? liveMapClusters : fallbackGeoClusters;
  const selectedCluster = useMemo(
    () => displayClusters.find((c) => c.id === selectedClusterId) ?? null,
    [displayClusters, selectedClusterId]
  );

  const activeIncidents = useMemo(
    () => incidents.filter((i) => i.status !== 'resolved'),
    [incidents]
  );

  const filteredTourists = useMemo(() => {
    const q = touristQuery.trim().toLowerCase();
    if (!q) return monitoredTourists;
    return monitoredTourists.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.touristIdCode.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q)
    );
  }, [monitoredTourists, touristQuery]);

  const handleSelectRegion = useCallback((preset: (typeof REGION_PRESETS)[number]) => {
    triggerHaptic(10);
    setActiveRegionKey(preset.key);
    setMapCenter({ lat: preset.lat, lng: preset.lng });
    setMapZoom(preset.zoom);
    setRecenterTrigger((n) => n + 1);
    setSelectedClusterId(null);
  }, []);

  const handleFocusCoords = useCallback((lat: number, lng: number, zoom = 15) => {
    triggerHaptic(12);
    setActiveTab('hotspots');
    setMapCenter({ lat, lng });
    setMapZoom(zoom);
    setRecenterTrigger((n) => n + 1);
  }, []);

  const handleSimulateInView = useCallback(() => {
    triggerHaptic(22);
    const preset = REGION_PRESETS.find((p) => p.key === activeRegionKey);
    const target =
      activeRegionKey === 'all_india'
        ? { lat: 22.7242, lng: 75.8648, label: 'Indore Old Mill' }
        : { lat: preset?.lat ?? 22.7242, lng: preset?.lng ?? 75.8648, label: preset?.label ?? 'Indore' };
    simulateLiveIncident({ lat: target.lat, lng: target.lng }, target.label);
  }, [activeRegionKey, simulateLiveIncident]);

  const handleQuickUpdate = useCallback(
    (incident: IncidentRecord, nextStatus: 'acknowledged' | 'assistance_dispatched' | 'resolved') => {
      triggerHaptic(18);
      const noteMap = {
        acknowledged: 'Acknowledged via YatraRakshak Field Responder Mobile App.',
        assistance_dispatched: 'Field patrol unit dispatched from mobile hotspot console.',
        resolved: 'Incident verified and resolved by on-ground responder.',
      };
      void updateIncidentByAuthority(
        incident.id,
        nextStatus,
        noteMap[nextStatus],
        incident.assignedResponder || `${activeAuthorityOperator.department} Mobile Unit`
      );
    },
    [activeAuthorityOperator.department, updateIncidentByAuthority]
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F8F5FA] overflow-hidden">
      {/* Compact 56px Mobile Field Top App Bar */}
      <header className="shrink-0 h-14 bg-white border-b border-[#E5E7EB] px-3.5 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <BrandLogo size="sm" showWordmark={false} />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#171717] leading-tight truncate">
              Field Command
            </div>
            <div className="text-[11px] text-[#6B7280] leading-tight truncate">
              {role.toUpperCase()} · {activeIncidents.length} active SOS
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setSurface('authority')}
            aria-label="Switch to desktop authority dashboard"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] text-xs font-medium text-[#171717] whitespace-nowrap"
          >
            <Monitor className="w-3.5 h-3.5 text-[#58134B]" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => enterDemoRole('tourist', false)}
            aria-label="Switch to Tourist App"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#58134B]/25 bg-[#58134B]/5 text-[#58134B] hover:bg-[#58134B]/10"
            title="Switch to Tourist App"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {/* TAB 1: FULL-BLEED D3 HOTSPOTS MAP */}
        {activeTab === 'hotspots' && (
          <div className="relative w-full h-full">
            {/* Floating Region & Filter Strip (Top) */}
            <div className="absolute top-3 left-3 right-3 z-[450] flex flex-col gap-2 pointer-events-none">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto no-scrollbar">
                {REGION_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handleSelectRegion(preset)}
                    className={`h-9 px-3 rounded-xl text-xs font-semibold shadow-sm border transition-colors whitespace-nowrap shrink-0 ${
                      activeRegionKey === preset.key
                        ? 'bg-[#58134B] text-white border-[#58134B]'
                        : 'bg-white/95 text-[#171717] border-[#E5E7EB]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Map + D3 Hotspot Cluster Overlay */}
            <SafetyMap
              center={mapCenter}
              zoom={mapZoom}
              recenterTrigger={recenterTrigger}
              zones={geoFences}
              tourists={monitoredTourists.filter((t) => t.sharingAuthorized)}
              incidents={incidents}
              hideIndividualIncidents={true}
              showControls={true}
              className="w-full h-full"
              renderMapOverlay={(map) => (
                <D3HotspotLayer
                  map={map}
                  incidents={incidents}
                  enabled={true}
                  showDensityContours={showDensityContours}
                  filterMode={hotspotFilter}
                  clusterRadiusPx={clusterRadiusPx}
                  selectedClusterId={selectedClusterId}
                  onSelectCluster={(cluster) => {
                    triggerHaptic(14);
                    setSelectedClusterId(cluster?.id ?? null);
                    if (cluster) setSheetOpen(true);
                  }}
                  onClustersComputed={setLiveMapClusters}
                />
              )}
            />

            {/* Thumb-Zone Floating Action Bar */}
            <div className="absolute bottom-3 left-3 right-3 z-[450] max-w-lg mx-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setSheetOpen(true);
                }}
                className="flex-1 h-12 px-4 rounded-[14px] bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-lg flex items-center justify-between text-xs font-semibold text-[#171717]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Flame className="w-4 h-4 text-[#EF4444] shrink-0" />
                  <span className="truncate tabular-nums">
                    {displayClusters.length} Hotspots · {activeIncidents.length} Active
                  </span>
                </span>
                <span className="text-[#58134B] font-semibold whitespace-nowrap ml-2">Inspect</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setControlsSheetOpen(true);
                }}
                aria-label="Open D3 hotspot controls"
                className="w-12 h-12 rounded-[14px] bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-lg flex items-center justify-center text-[#58134B] shrink-0"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleSimulateInView}
                aria-label="Simulate incoming high-risk incident"
                className="h-12 px-3.5 rounded-[14px] bg-[#EF4444] hover:bg-[#DC2626] text-white shadow-lg flex items-center justify-center gap-1.5 text-xs font-bold shrink-0 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Alert
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: MOBILE SOS DISPATCH QUEUE */}
        {activeTab === 'sos' && (
          <div className="h-full overflow-y-auto p-4 max-w-2xl mx-auto space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-bold text-[#171717]">SOS Incident Dispatch</h1>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {activeIncidents.length} active · {incidents.length} total recorded
                </p>
              </div>
              <button
                type="button"
                onClick={handleSimulateInView}
                className="h-10 px-3 rounded-xl border border-red-200 bg-red-50 text-[#DC2626] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Simulate SOS
              </button>
            </div>

            {incidents.length === 0 ? (
              <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] text-xs text-[#15803D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                All incidents resolved. No open emergencies.
              </div>
            ) : (
              incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-[#58134B]">{inc.referenceId}</span>
                      <span className="text-[#6B7280]" aria-hidden="true">·</span>
                      <span
                        className={`font-semibold uppercase text-[11px] ${
                          inc.severity === 'critical'
                            ? 'text-[#DC2626]'
                            : inc.severity === 'high'
                              ? 'text-[#D97706]'
                              : 'text-[#58134B]'
                        }`}
                      >
                        {inc.severity}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#6B7280] capitalize">
                      {inc.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-[#171717]">{inc.touristName}</div>
                    <div className="text-xs text-[#6B7280] mt-0.5">{inc.locationLabel}</div>
                  </div>

                  <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleFocusCoords(inc.lat, inc.lng, 16)}
                      className="h-10 px-3 rounded-xl border border-[#E5E7EB] bg-[#F8F5FA] text-xs font-semibold text-[#58134B] inline-flex items-center gap-1.5"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      Locate
                    </button>

                    <div className="flex items-center gap-2">
                      {inc.status === 'alert_sent' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'acknowledged')}
                          className="h-10 px-3.5 rounded-xl bg-[#58134B] text-white text-xs font-semibold"
                        >
                          Acknowledge
                        </button>
                      )}
                      {inc.status === 'acknowledged' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'assistance_dispatched')}
                          className="h-10 px-3.5 rounded-xl bg-[#58134B] text-white text-xs font-semibold"
                        >
                          Dispatch Unit
                        </button>
                      )}
                      {inc.status === 'assistance_dispatched' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'resolved')}
                          className="h-10 px-3.5 rounded-xl bg-[#16A34A] text-white text-xs font-semibold"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: MONITORED TOURISTS */}
        {activeTab === 'tourists' && (
          <div className="h-full overflow-y-auto p-4 max-w-2xl mx-auto space-y-3 pb-8">
            <div>
              <h1 className="text-base font-bold text-[#171717]">Tourist ID &amp; Safety Check</h1>
              <p className="text-xs text-[#6B7280]">
                Verify digital IDs and inspect consented GPS safety scores.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={touristQuery}
                onChange={(e) => setTouristQuery(e.target.value)}
                placeholder="Search tourist name, TYR ID, or city..."
                className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-[#E5E7EB] text-xs"
              />
            </div>

            <div className="space-y-2.5">
              {filteredTourists.map((tourist) => (
                <div
                  key={tourist.touristIdCode}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={tourist.photoUrl}
                        alt={tourist.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover border border-[#E5E7EB] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#171717] truncate">{tourist.name}</div>
                        <div className="text-xs font-mono text-[#58134B]">{tourist.touristIdCode}</div>
                        <div className="text-[11px] text-[#6B7280] truncate">
                          {tourist.city} · {tourist.sharingAuthorized ? tourist.locationLabel : 'GPS not shared'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-base font-mono font-bold tabular-nums ${
                          tourist.safetyScore < 55
                            ? 'text-[#EF4444]'
                            : tourist.safetyScore < 75
                              ? 'text-[#D97706]'
                              : 'text-[#16A34A]'
                        }`}
                      >
                        {tourist.safetyScore}
                      </div>
                      <div className="text-[10px] text-[#6B7280]">Score</div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold inline-flex items-center gap-1 capitalize ${
                        tourist.verificationStatus === 'verified' ? 'text-[#16A34A]' : 'text-[#EF4444]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {tourist.verificationStatus}
                    </span>
                    <div className="flex items-center gap-2">
                      {tourist.sharingAuthorized && (
                        <button
                          type="button"
                          onClick={() => handleFocusCoords(tourist.lat, tourist.lng, 15)}
                          className="h-9 px-3 rounded-xl border border-[#E5E7EB] text-xs font-medium text-[#171717]"
                        >
                          Map
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openPublicVerify(tourist.touristIdCode)}
                        className="h-9 px-3 rounded-xl border border-[#58134B]/30 bg-[#58134B]/5 text-xs font-semibold text-[#58134B]"
                      >
                        Verify QR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void verifyTouristIdentityByAuthority(
                            tourist.touristIdCode,
                            tourist.verificationStatus === 'verified' ? 'revoked' : 'verified'
                          )
                        }
                        className="h-9 px-3 rounded-xl border border-[#E5E7EB] text-xs font-medium text-[#6B7280]"
                      >
                        {tourist.verificationStatus === 'verified' ? 'Revoke' : 'Approve'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: GEO-FENCE ZONES */}
        {activeTab === 'zones' && (
          <div className="h-full overflow-y-auto p-4 max-w-2xl mx-auto space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-bold text-[#171717]">Active Geo-Fence Zones</h1>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {geoFences.filter((z) => z.active).length} active · {geoFences.length} configured
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSurface('authority')}
                className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#58134B]"
              >
                Draw in Desktop
              </button>
            </div>

            {geoFences.map((zone) => (
              <div
                key={zone.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#171717]">{zone.name}</div>
                    <div className="text-xs text-[#6B7280] mt-0.5">
                      <span
                        className={`font-semibold uppercase ${
                          zone.riskCategory === 'danger'
                            ? 'text-[#EF4444]'
                            : zone.riskCategory === 'warning'
                              ? 'text-[#D97706]'
                              : 'text-[#16A34A]'
                        }`}
                      >
                        {zone.riskCategory}
                      </span>
                      {' · '}
                      {zone.city}
                      {' · '}
                      {zone.geometryType === 'circle' ? `${zone.radiusMeters}m radius` : 'Polygon'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(10);
                      void toggleGeoFenceActive(zone.id);
                    }}
                    className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors shrink-0 ${
                      zone.active
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : 'bg-[#F8F5FA] text-[#6B7280] border-[#E5E7EB]'
                    }`}
                  >
                    {zone.active ? 'Active' : 'Paused'}
                  </button>
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">{zone.safetyInstructions}</p>
                <button
                  type="button"
                  onClick={() => handleFocusCoords(zone.centerLat, zone.centerLng, 15)}
                  className="text-xs font-semibold text-[#58134B] inline-flex items-center gap-1 pt-1"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Inspect on Hotspot Map
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Persistent 4-Tab Mobile Field Bottom Navigation */}
      <nav
        aria-label="Field Responder navigation"
        className="shrink-0 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] z-40 pb-safe"
      >
        <div className="max-w-xl mx-auto grid grid-cols-4 h-16 items-center">
          {(
            [
              { id: 'hotspots', label: 'Hotspots', icon: Flame },
              { id: 'sos', label: 'SOS Queue', icon: Siren, badge: activeIncidents.length },
              { id: 'tourists', label: 'Tourists', icon: Users },
              { id: 'zones', label: 'Zones', icon: MapPin },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setActiveTab(item.id);
                }}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#58134B]' : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {'badge' in item && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-Up Bottom Sheet: D3 Hotspot Cluster Inspector */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end bg-black/45 backdrop-blur-[1px]">
          <div className="flex-1" onClick={() => setSheetOpen(false)} aria-hidden="true" />
          <div className="bg-white rounded-t-3xl border-t border-[#E5E7EB] shadow-2xl max-h-[78dvh] flex flex-col max-w-xl w-full mx-auto">
            <div className="pt-3 pb-2 px-5 flex flex-col items-center border-b border-[#E5E7EB]">
              <div className="w-10 h-1.5 rounded-full bg-[#E5E7EB] mb-2.5" />
              <div className="w-full flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#171717] truncate">
                    {selectedCluster ? selectedCluster.primaryLocation : 'Aggregated Hotspot Clusters'}
                  </h2>
                  <p className="text-[11px] text-[#6B7280] tabular-nums">
                    {selectedCluster
                      ? `Risk ${selectedCluster.riskIndex}/100 · ${selectedCluster.totalCount} incidents · ${selectedCluster.activeCount} active`
                      : `${displayClusters.length} clusters ranked by real-time risk`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedCluster && (
                    <button
                      type="button"
                      onClick={() => setSelectedClusterId(null)}
                      className="h-8 px-2.5 rounded-lg bg-[#F8F5FA] text-xs font-semibold text-[#58134B]"
                    >
                      All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="Close hotspot sheet"
                    className="w-9 h-9 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 pb-safe">
              {selectedCluster ? (
                selectedCluster.incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#58134B]">
                        {inc.referenceId} · <span className="uppercase text-[#DC2626]">{inc.severity}</span>
                      </span>
                      <span className="capitalize text-[#6B7280]">{inc.status.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#171717]">{inc.touristName}</div>
                    <div className="text-[#6B7280]">{inc.locationLabel}</div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      {inc.status === 'alert_sent' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'acknowledged')}
                          className="h-9 px-3.5 rounded-xl bg-[#58134B] text-white font-semibold"
                        >
                          Acknowledge
                        </button>
                      )}
                      {inc.status === 'acknowledged' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'assistance_dispatched')}
                          className="h-9 px-3.5 rounded-xl bg-[#58134B] text-white font-semibold"
                        >
                          Dispatch Unit
                        </button>
                      )}
                      {inc.status === 'assistance_dispatched' && (
                        <button
                          type="button"
                          onClick={() => handleQuickUpdate(inc, 'resolved')}
                          className="h-9 px-3.5 rounded-xl bg-[#16A34A] text-white font-semibold"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                displayClusters.map((cluster) => {
                  const tier = HOTSPOT_TIER_COLORS[cluster.riskTier];
                  return (
                    <button
                      key={cluster.id}
                      type="button"
                      onClick={() => {
                        setSelectedClusterId(cluster.id);
                        handleFocusCoords(cluster.centroid.lat, cluster.centroid.lng, 15);
                      }}
                      className="w-full p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] text-left flex items-center justify-between gap-3 active:scale-[0.99] transition"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#171717] truncate">
                          {cluster.primaryLocation}
                        </div>
                        <div className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                          <span className="font-semibold" style={{ color: tier.core }}>
                            {tier.label}
                          </span>
                          {' · '}
                          {cluster.totalCount} incidents · {cluster.activeCount} active
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-mono font-bold tabular-nums" style={{ color: tier.core }}>
                          {cluster.riskIndex}
                        </div>
                        <div className="text-[10px] text-[#6B7280]">Risk</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Up Bottom Sheet: D3 Hotspot Tuning Controls */}
      {controlsSheetOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end bg-black/45 backdrop-blur-[1px]">
          <div className="flex-1" onClick={() => setControlsSheetOpen(false)} aria-hidden="true" />
          <div className="bg-white rounded-t-3xl border-t border-[#E5E7EB] shadow-2xl p-5 max-w-xl w-full mx-auto space-y-4 pb-safe">
            <div className="flex flex-col items-center">
              <div className="w-10 h-1.5 rounded-full bg-[#E5E7EB] mb-3" />
              <div className="w-full flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#171717]">D3 Hotspot Layer Settings</h2>
                <button
                  type="button"
                  onClick={() => setControlsSheetOpen(false)}
                  aria-label="Close settings"
                  className="w-9 h-9 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-xs font-semibold text-[#171717] mb-1.5">Incident Filter</div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8F5FA] rounded-xl border border-[#E5E7EB]">
                  {(
                    [
                      { id: 'high_risk', label: 'High & Critical' },
                      { id: 'active_only', label: 'Active Only' },
                      { id: 'all', label: 'All' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setHotspotFilter(opt.id);
                        setSelectedClusterId(null);
                      }}
                      className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
                        hotspotFilter === opt.id
                          ? 'bg-[#58134B] text-white'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB]">
                <div className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-[#58134B]" />
                  <div>
                    <div className="text-xs font-semibold text-[#171717]">Kernel Density Contours</div>
                    <div className="text-[11px] text-[#6B7280]">Heat isolines around dense incident zones</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDensityContours((v) => !v)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold ${
                    showDensityContours ? 'bg-[#58134B] text-white' : 'bg-white border border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  {showDensityContours ? 'On' : 'Off'}
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171717]">Spatial Cluster Radius</span>
                  <span className="font-mono font-bold text-[#58134B] tabular-nums">{clusterRadiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={36}
                  max={120}
                  step={4}
                  value={clusterRadiusPx}
                  onChange={(e) => setClusterRadiusPx(Number(e.target.value))}
                  className="w-full accent-[#58134B]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setControlsSheetOpen(false)}
              className="w-full h-12 rounded-[14px] bg-[#58134B] text-white text-sm font-semibold"
            >
              Apply to Map
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
