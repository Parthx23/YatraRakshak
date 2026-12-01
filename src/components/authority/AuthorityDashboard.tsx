import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  Flame,
  Layers,
  LayoutDashboard,
  MapPin,
  Menu,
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
import { AuthorityView, IncidentRecord } from '../../types/yatra';
import {
  aggregateGeographicHotspots,
  filterIncidentsForHotspots,
  HOTSPOT_TIER_COLORS,
  HotspotFilterMode,
  IncidentHotspotCluster,
} from '../../utils/hotspotClustering';
import { AuthorityGeoFencesPanel, AuthorityIncidentsPanel } from './AuthorityIncidentsAndZones';
import { AuthorityAnalytics } from './AuthorityAnalytics';
import { AuthorityHotspotInspector } from './AuthorityHotspotInspector';

export const AuthorityDashboard: React.FC = () => {
  const {
    role,
    authorityView,
    setAuthorityView,
    setSurface,
    activeAuthorityOperator,
    enterDemoRole,
    monitoredTourists,
    incidents,
    alerts,
    geoFences,
    auditLogs,
    verifyTouristIdentityByAuthority,
    updateIncidentByAuthority,
    simulateLiveIncident,
    openPublicVerify,
  } = useYatra();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [touristSearch, setTouristSearch] = useState('');
  const [activeRegionKey, setActiveRegionKey] = useState<'all_india' | 'indore' | 'manali' | 'jaipur' | 'gangtok'>('indore');
  const [mapCenter, setMapCenter] = useState({ lat: 22.7212, lng: 75.8588 });
  const [mapZoom, setMapZoom] = useState(14);
  const [recenterTrigger, setRecenterTrigger] = useState(0);

  // D3 Real-Time Hotspot Layer State
  const [hotspotLayerEnabled, setHotspotLayerEnabled] = useState(true);
  const [showDensityContours, setShowDensityContours] = useState(true);
  const [hotspotFilter, setHotspotFilter] = useState<HotspotFilterMode>('high_risk');
  const [clusterRadiusPx, setClusterRadiusPx] = useState(68);
  const [liveMapClusters, setLiveMapClusters] = useState<IncidentHotspotCluster[]>([]);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);

  const regionPresets = useMemo(
    () => [
      { key: 'all_india' as const, label: 'All India', lat: 26.85, lng: 79.85, zoom: 5 },
      { key: 'indore' as const, label: 'Indore', lat: 22.7212, lng: 75.8588, zoom: 14 },
      { key: 'manali' as const, label: 'Manali', lat: 32.2468, lng: 77.1945, zoom: 14 },
      { key: 'jaipur' as const, label: 'Jaipur', lat: 26.9332, lng: 75.8205, zoom: 14 },
      { key: 'gangtok' as const, label: 'Gangtok', lat: 27.3365, lng: 88.6185, zoom: 14 },
    ],
    []
  );

  // Fallback regional summary clusters so the inspector stays populated even before initial map move
  const fallbackGeoClusters = useMemo(
    () => aggregateGeographicHotspots(filterIncidentsForHotspots(incidents, hotspotFilter), 2.5),
    [incidents, hotspotFilter]
  );

  const displayClusters = liveMapClusters.length > 0 ? liveMapClusters : fallbackGeoClusters;
  const selectedCluster = useMemo(
    () => displayClusters.find((c) => c.id === selectedClusterId) ?? null,
    [displayClusters, selectedClusterId]
  );

  const handleSelectRegion = useCallback(
    (preset: { key: 'all_india' | 'indore' | 'manali' | 'jaipur' | 'gangtok'; lat: number; lng: number; zoom: number }) => {
      setActiveRegionKey(preset.key);
      setMapCenter({ lat: preset.lat, lng: preset.lng });
      setMapZoom(preset.zoom);
      setRecenterTrigger((n) => n + 1);
      setSelectedClusterId(null);
    },
    []
  );

  const handleFocusCluster = useCallback((cluster: IncidentHotspotCluster) => {
    setMapCenter({ lat: cluster.centroid.lat, lng: cluster.centroid.lng });
    setMapZoom(cluster.totalCount > 1 ? 15 : 16);
    setRecenterTrigger((n) => n + 1);
  }, []);

  const handleSimulateIncidentInView = useCallback(() => {
    const activePreset = regionPresets.find((p) => p.key === activeRegionKey);
    const target =
      activeRegionKey === 'all_india'
        ? { lat: 22.7242, lng: 75.8648, label: 'Indore Old Mill' }
        : {
            lat: activePreset?.lat ?? 22.7242,
            lng: activePreset?.lng ?? 75.8648,
            label: activePreset?.label ?? 'Indore',
          };
    simulateLiveIncident({ lat: target.lat, lng: target.lng }, target.label);
  }, [activeRegionKey, regionPresets, simulateLiveIncident]);

  const handleQuickUpdateIncident = useCallback(
    (incident: IncidentRecord, nextStatus: 'acknowledged' | 'assistance_dispatched' | 'resolved') => {
      const noteMap = {
        acknowledged: 'Acknowledged directly from D3 Hotspot Cluster Inspector.',
        assistance_dispatched: 'Rapid patrol unit dispatched to hotspot centroid coordinates.',
        resolved: 'Incident resolved and hotspot cleared by responding patrol unit.',
      };
      void updateIncidentByAuthority(
        incident.id,
        nextStatus,
        noteMap[nextStatus],
        incident.assignedResponder || `${activeAuthorityOperator.department} Unit`
      );
    },
    [activeAuthorityOperator.department, updateIncidentByAuthority]
  );

  const activeSosCount = incidents.filter((i) => i.status !== 'resolved').length;
  const highRiskCount = incidents.filter((i) => i.severity === 'critical' || i.severity === 'high').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;
  const detectedAnomalies = alerts.filter((a) => a.category === 'anomaly' || a.category === 'geofence').length;

  const filteredTourists = useMemo(() => {
    const q = touristSearch.trim().toLowerCase();
    if (!q) return monitoredTourists;
    return monitoredTourists.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.touristIdCode.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q)
    );
  }, [monitoredTourists, touristSearch]);

  const navLinks: Array<{
    id: AuthorityView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'tourists', label: 'Tourist Monitoring', icon: Users },
    { id: 'incidents', label: 'Incident Management', icon: Siren, badge: activeSosCount },
    { id: 'geofences', label: 'Geo-Fencing Zones', icon: MapPin },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'audit', label: 'Security Audit Logs', icon: ClipboardList },
  ];

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 border-b border-[#E5E7EB] flex items-center justify-between">
        <BrandLogo size="sm" showWordmark={!compact} />
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          aria-label="Toggle sidebar width"
          className="hidden lg:flex w-8 h-8 rounded-lg hover:bg-[#F8F5FA] items-center justify-center text-[#6B7280]"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      <nav className="p-3 flex-1 space-y-1">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = authorityView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setAuthorityView(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full h-11 px-3 rounded-[12px] flex items-center justify-between gap-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#58134B] text-white'
                  : 'text-[#6B7280] hover:bg-[#F8F5FA] hover:text-[#171717]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                {!compact && <span className="truncate">{item.label}</span>}
              </span>
              {!compact && item.badge && item.badge > 0 ? (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    active ? 'bg-white text-[#58134B]' : 'bg-red-50 text-[#EF4444]'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Operator & Role Switch Footer */}
      <div className="p-3 border-t border-[#E5E7EB] space-y-2.5">
        {!compact && (
          <div className="p-2.5 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] flex items-center gap-2.5">
            <img
              src={activeAuthorityOperator.avatarUrl}
              alt={activeAuthorityOperator.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#171717] truncate">
                {activeAuthorityOperator.name}
              </div>
              <div className="text-[11px] text-[#58134B] truncate">
                {activeAuthorityOperator.department}
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => enterDemoRole('tourist', false)}
          className="w-full h-10 px-3 rounded-[12px] border border-[#58134B]/30 bg-white hover:bg-[#58134B]/5 text-xs font-semibold text-[#58134B] flex items-center justify-center gap-2"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          {!compact && <span className="whitespace-nowrap">Switch to Tourist App</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F5FA] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block bg-white border-r border-[#E5E7EB] shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(sidebarCollapsed)}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/45">
          <div className="w-[272px] bg-white h-full shadow-2xl">
            {renderSidebarContent(false)}
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open dashboard menu"
              className="lg:hidden w-10 h-10 rounded-xl hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-[#171717] truncate">
              Authority Command /{' '}
              <span className="text-[#58134B] capitalize">
                {authorityView.replace('_', ' ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSurface('authority_mobile')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#58134B]/25 bg-[#58134B]/5 hover:bg-[#58134B]/10 text-xs font-semibold text-[#58134B] transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Field Mobile App
            </button>

            <div className="hidden md:block">
              <PWAInstallButton variant="compact" defaultTarget="field_mobile" />
            </div>

            {/* Role Switcher Pills */}
            <div className="hidden sm:inline-flex items-center bg-[#F8F5FA] p-1 rounded-xl border border-[#E5E7EB]">
              {(['police', 'tourism', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => enterDemoRole(r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    role === r ? 'bg-white text-[#58134B] shadow-xs font-semibold' : 'text-[#6B7280]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Open incident alerts"
              className="relative w-10 h-10 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
            >
              <Bell className="w-4 h-4" />
              {activeSosCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {activeSosCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {authorityView === 'overview' && (
            <>
              {/* 6 Operational KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Total Tourists', value: monitoredTourists.length + 118, tone: 'text-[#171717]' },
                  { label: 'Active Monitored', value: monitoredTourists.length, tone: 'text-[#16A34A]' },
                  { label: 'Active SOS', value: activeSosCount, tone: activeSosCount > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]' },
                  { label: 'High-Risk Incidents', value: highRiskCount, tone: 'text-[#D97706]' },
                  { label: 'Detected Anomalies', value: detectedAnomalies + 2, tone: 'text-[#58134B]' },
                  { label: 'Resolved Incidents', value: resolvedCount + 14, tone: 'text-[#16A34A]' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-4"
                  >
                    <div className="text-xs text-[#6B7280]">{stat.label}</div>
                    <div className={`text-2xl font-bold mt-1.5 tabular-nums ${stat.tone}`}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Operations Map with D3 Hotspot Layer + Real-Time Hotspot Inspector */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden flex flex-col">
                  {/* Map Header & Region Focus */}
                  <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#171717]">
                        Live Incident Hotspot &amp; Safety Operations Map
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        D3.js real-time spatial clustering, kernel density contours, authorized tourists, and geo-fences
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                      {regionPresets.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => handleSelectRegion(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            activeRegionKey === preset.key
                              ? 'bg-[#58134B] text-white font-semibold'
                              : 'text-[#6B7280] hover:text-[#171717]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Interactive D3 Hotspot Layer Controls Toolbar */}
                  <div className="px-5 py-2.5 border-b border-[#E5E7EB] bg-[#F8F5FA]/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHotspotLayerEnabled((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                          hotspotLayerEnabled
                            ? 'bg-[#58134B] text-white border-[#58134B]'
                            : 'bg-white text-[#6B7280] border-[#E5E7EB] hover:text-[#171717]'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        D3 Hotspots
                      </button>

                      <button
                        type="button"
                        disabled={!hotspotLayerEnabled}
                        onClick={() => setShowDensityContours((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 border disabled:opacity-45 ${
                          showDensityContours && hotspotLayerEnabled
                            ? 'bg-white text-[#58134B] border-[#58134B]/40 font-semibold'
                            : 'bg-white text-[#6B7280] border-[#E5E7EB] hover:text-[#171717]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        Heat Contours
                      </button>

                      <div className="inline-flex items-center p-0.5 rounded-xl bg-white border border-[#E5E7EB]">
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
                            className={`px-2.5 py-1 rounded-[10px] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                              hotspotFilter === opt.id
                                ? 'bg-[#58134B]/10 text-[#58134B] font-semibold'
                                : 'text-[#6B7280] hover:text-[#171717]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-[11px] text-[#6B7280] whitespace-nowrap">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#58134B]" />
                        <span>Cluster Radius</span>
                        <input
                          type="range"
                          min={36}
                          max={120}
                          step={4}
                          value={clusterRadiusPx}
                          disabled={!hotspotLayerEnabled}
                          onChange={(e) => setClusterRadiusPx(Number(e.target.value))}
                          className="w-20 accent-[#58134B] cursor-pointer disabled:opacity-40"
                        />
                        <span className="font-mono font-semibold text-[#171717] tabular-nums w-8">
                          {clusterRadiusPx}px
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={handleSimulateIncidentInView}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-[#EF4444]/35 text-[#DC2626] hover:bg-red-50 font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Simulate Alert
                      </button>
                    </div>
                  </div>

                  {/* Leaflet Canvas + D3.js Interactive Hotspot Layer + Floating Risk Legend */}
                  <div className="relative h-[470px] w-full">
                    <SafetyMap
                      center={mapCenter}
                      zoom={mapZoom}
                      recenterTrigger={recenterTrigger}
                      zones={geoFences}
                      tourists={monitoredTourists.filter((t) => t.sharingAuthorized)}
                      incidents={incidents}
                      hideIndividualIncidents={hotspotLayerEnabled}
                      showControls={true}
                      className="w-full h-full"
                      renderMapOverlay={(map) => (
                        <D3HotspotLayer
                          map={map}
                          incidents={incidents}
                          enabled={hotspotLayerEnabled}
                          showDensityContours={showDensityContours}
                          filterMode={hotspotFilter}
                          clusterRadiusPx={clusterRadiusPx}
                          selectedClusterId={selectedClusterId}
                          onSelectCluster={(cluster) => setSelectedClusterId(cluster?.id ?? null)}
                          onClustersComputed={setLiveMapClusters}
                        />
                      )}
                    />

                    {/* Crisp Non-Obstructive Hotspot Risk Legend */}
                    {hotspotLayerEnabled && (
                      <div className="absolute left-3 bottom-3 z-[410] bg-white/95 backdrop-blur-xs border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 shadow-sm pointer-events-auto">
                        <div className="text-[11px] font-semibold text-[#171717] mb-1.5 flex items-center justify-between gap-4">
                          <span>D3 Hotspot Intensity</span>
                          <span className="font-mono text-[10px] text-[#6B7280] tabular-nums">
                            {displayClusters.length} clusters
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#6B7280]">
                          {(['critical', 'elevated', 'moderate'] as const).map((tier) => (
                            <span key={tier} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: HOTSPOT_TIER_COLORS[tier].core }}
                              />
                              <span className="capitalize">{tier}</span>
                            </span>
                          ))}
                        </div>
                        <div className="mt-1 text-[10px] text-[#6B7280]">
                          Node size = volume · Outer arc = severity split
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Real-Time D3 Hotspot Cluster Inspector + Recent Alerts */}
                <div className="xl:col-span-4 space-y-5">
                  <AuthorityHotspotInspector
                    clusters={displayClusters}
                    selectedCluster={selectedCluster}
                    hotspotLayerEnabled={hotspotLayerEnabled}
                    onSelectCluster={(cluster) => setSelectedClusterId(cluster?.id ?? null)}
                    onFocusCluster={handleFocusCluster}
                    onQuickUpdateIncident={handleQuickUpdateIncident}
                    onManageAllIncidents={() => setAuthorityView('incidents')}
                  />

                  <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
                    <h3 className="text-sm font-bold text-[#171717] flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#58134B]" />
                      Recent Geo-Fence &amp; Anomaly Alerts
                    </h3>
                    <div className="space-y-2.5 max-h-52 overflow-y-auto">
                      {alerts.slice(0, 5).map((a) => (
                        <div key={a.id} className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] text-xs">
                          <div className="font-semibold text-[#171717]">{a.title}</div>
                          <div className="text-[#6B7280] mt-0.5 line-clamp-2">{a.message}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. TOURIST MONITORING */}
          {authorityView === 'tourists' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#171717]">Tourist Monitoring &amp; ID Verification</h2>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Live GPS coordinates are only visible when the tourist has explicitly authorized location consent.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={touristSearch}
                    onChange={(e) => setTouristSearch(e.target.value)}
                    placeholder="Search name, ID (TYR...), or city..."
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-white border border-[#E5E7EB] text-xs"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F5FA] text-[#6B7280] border-b border-[#E5E7EB]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Tourist</th>
                        <th className="py-3 px-3 font-semibold">Tourist ID</th>
                        <th className="py-3 px-3 font-semibold">Trip &amp; Dates</th>
                        <th className="py-3 px-3 font-semibold">Authorized Location</th>
                        <th className="py-3 px-3 font-semibold text-right">Safety Score</th>
                        <th className="py-3 px-3 font-semibold">ID Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]/70">
                      {filteredTourists.map((tourist) => (
                        <tr key={tourist.touristIdCode} className="hover:bg-[#F8F5FA]/60">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={tourist.photoUrl}
                                alt={tourist.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-xl object-cover border border-[#E5E7EB] shrink-0"
                              />
                              <div>
                                <div className="font-semibold text-[#171717]">{tourist.name}</div>
                                <div className="text-[11px] text-[#6B7280]">{tourist.nationality}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-[#58134B]">
                            {tourist.touristIdCode}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-[#171717]">{tourist.city}, {tourist.region}</div>
                            <div className="text-[11px] text-[#6B7280] tabular-nums">{tourist.visitDates}</div>
                          </td>
                          <td className="py-3 px-3">
                            {tourist.sharingAuthorized ? (
                              <div>
                                <div className="text-[#171717]">{tourist.locationLabel}</div>
                                <div className="text-[11px] text-[#6B7280]">{tourist.lastUpdated}</div>
                              </div>
                            ) : (
                              <span className="text-[#6B7280] italic">Consent not granted</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                            <span
                              className={
                                tourist.safetyScore < 55
                                  ? 'text-[#EF4444]'
                                  : tourist.safetyScore < 75
                                    ? 'text-[#D97706]'
                                    : 'text-[#16A34A]'
                              }
                            >
                              {tourist.safetyScore}/100
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold capitalize ${
                                tourist.verificationStatus === 'verified'
                                  ? 'text-[#16A34A]'
                                  : 'text-[#EF4444]'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {tourist.verificationStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openPublicVerify(tourist.touristIdCode)}
                              className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-[#58134B] font-semibold hover:bg-[#F8F5FA]"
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
                              className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#171717]"
                            >
                              {tourist.verificationStatus === 'verified' ? 'Revoke' : 'Approve'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. INCIDENTS */}
          {authorityView === 'incidents' && <AuthorityIncidentsPanel />}

          {/* 4. GEO-FENCES */}
          {authorityView === 'geofences' && <AuthorityGeoFencesPanel />}

          {/* 5. ANALYTICS */}
          {authorityView === 'analytics' && <AuthorityAnalytics />}

          {/* 6. AUDIT LOGS */}
          {authorityView === 'audit' && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-bold text-[#171717]">Security &amp; Operational Audit Trail</h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Append-only record of SOS dispatch actions, geo-fence changes, and identity verifications.
                </p>
              </div>
              <div className="divide-y divide-[#E5E7EB]/70">
                {auditLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#58134B]">{log.action}</span>
                        <span className="text-[#6B7280]">· {log.targetCollection}/{log.targetId}</span>
                      </div>
                      <div className="text-[#171717] mt-0.5">{log.details}</div>
                    </div>
                    <div className="text-[11px] text-[#6B7280] tabular-nums whitespace-nowrap">
                      {log.actorRole.toUpperCase()} · {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Top Notification Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="flex-1" onClick={() => setNotifOpen(false)} />
          <div className="w-80 bg-white h-full border-l border-[#E5E7EB] shadow-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h3 className="text-sm font-bold text-[#171717]">Live Command Alerts</h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 flex-1 overflow-y-auto">
              {incidents.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setAuthorityView('incidents');
                    setNotifOpen(false);
                  }}
                  className="w-full p-3 rounded-xl bg-[#F8F5FA] hover:bg-[#58134B]/8 text-left text-xs border border-[#E5E7EB]"
                >
                  <div className="font-mono font-bold text-[#EF4444]">
                    {inc.referenceId} · {inc.status.replace(/_/g, ' ')}
                  </div>
                  <div className="font-semibold text-[#171717] mt-0.5">{inc.touristName}</div>
                  <div className="text-[#6B7280] truncate">{inc.locationLabel}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
