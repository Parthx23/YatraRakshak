import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  Compass,
  Crosshair,
  Menu,
  MessageSquare,
  Navigation,
  Search,
  Send,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { SafetyMap } from '../map/SafetyMap';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';
import { INDIAN_DESTINATIONS } from '../../data/demoSeed';

interface TouristHomeMapProps {
  onOpenMenu: () => void;
}

export const TouristHomeMap: React.FC<TouristHomeMapProps> = ({ onOpenMenu }) => {
  const {
    language,
    currentLocation,
    currentCity,
    geoFences,
    monitoredTourists,
    incidents,
    safetyScore,
    unreadCount,
    setTouristView,
    moveTouristLocation,
    requestRealGps,
    triggerSimulatedAnomaly,
    activeShareSession,
    activeTouristIncident,
    isEffectivelyOffline,
  } = useYatra();

  const [searchText, setSearchText] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recenterTick, setRecenterTick] = useState(0);
  const [showSimDrawer, setShowSimDrawer] = useState(false);

  const cityPreset = useMemo(
    () => INDIAN_DESTINATIONS.find((c) => c.name.toLowerCase() === currentCity.toLowerCase()) || INDIAN_DESTINATIONS[0],
    [currentCity]
  );

  const filteredDestinations = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return INDIAN_DESTINATIONS;
    return INDIAN_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.landmark.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q)
    );
  }, [searchText]);

  const scoreRingColor =
    safetyScore.riskLevel === 'danger'
      ? '#EF4444'
      : safetyScore.riskLevel === 'warning'
        ? '#F59E0B'
        : '#16A34A';

  const zoneBadgeStyle =
    safetyScore.zoneStatus === 'danger'
      ? 'bg-red-50 text-[#EF4444]'
      : safetyScore.zoneStatus === 'warning'
        ? 'bg-amber-50 text-[#D97706]'
        : 'bg-emerald-50 text-[#16A34A]';

  const zoneLabel =
    safetyScore.zoneStatus === 'danger'
      ? t(language, 'dangerZone')
      : safetyScore.zoneStatus === 'warning'
        ? t(language, 'warningZone')
        : t(language, 'safeZone');

  // SVG circular score ring geometry
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safetyScore.score / 100) * circumference;

  const nearbyTourists = useMemo(
    () =>
      monitoredTourists.filter(
        (mt) => mt.city.toLowerCase() === currentCity.toLowerCase() && mt.userId !== 'demo_tourist_parth'
      ),
    [monitoredTourists, currentCity]
  );

  return (
    <div className="flex flex-col lg:flex-row h-full w-full bg-[#F8F5FA]">
      {/* Left / Top Column (Header + Greeting + Score Card on mobile; Left side rail on desktop) */}
      <div className="bg-white lg:w-[370px] lg:border-r lg:border-[#E5E7EB] lg:flex lg:flex-col shrink-0 z-20">
        {/* Top App Bar */}
        <header className="px-4 pt-3 pb-2 flex items-center justify-between">
          <BrandLogo size="md" />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTouristView('alerts')}
              aria-label="Open notifications"
              className="relative w-10 h-10 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-white" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              className="w-10 h-10 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Greeting & Safety Score Card */}
        <div className="px-4 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-[#171717] leading-snug">
                {t(language, 'helloTraveller')}
              </h1>
              <p className="text-[13px] text-[#6B7280]">{t(language, 'tagline')}</p>
            </div>
            {isEffectivelyOffline && (
              <button
                type="button"
                onClick={() => setTouristView('offline_mode')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97706] bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200"
              >
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </button>
            )}
          </div>

          {/* Safety Score Card matching UI showcase */}
          <button
            type="button"
            onClick={() => setTouristView('safety_score')}
            className="mt-3 w-full bg-white rounded-2xl border border-[#E5E7EB] shadow-xs hover:border-[#58134B]/40 p-3.5 flex items-center justify-between gap-3 text-left transition-all"
          >
            <div className="flex items-center gap-3.5">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="6"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke={scoreRingColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[18px] font-bold text-[#171717] leading-none tabular-nums">
                    {safetyScore.score}
                  </span>
                  <span className="text-[10px] font-medium text-[#6B7280] tabular-nums">/100</span>
                </div>
              </div>

              <div>
                <div className="text-[15px] font-semibold text-[#171717]">
                  {t(language, 'safetyScore')}
                </div>
                <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold whitespace-nowrap">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ${zoneBadgeStyle}`}>
                    {safetyScore.zoneStatus === 'danger' ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    {zoneLabel}
                  </span>
                </div>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-[#6B7280] shrink-0" />
          </button>

          {/* Active SOS or Active Live Sharing Status Strip */}
          {activeTouristIncident && (
            <button
              type="button"
              onClick={() => setTouristView('incidents')}
              className="mt-2.5 w-full rounded-xl bg-red-50 border border-red-200 px-3 py-2 flex items-center justify-between text-xs text-[#EF4444] font-medium"
            >
              <span className="truncate">
                Active SOS {activeTouristIncident.referenceId} · {activeTouristIncident.status.replace(/_/g, ' ')}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          {activeShareSession && !activeTouristIncident && (
            <button
              type="button"
              onClick={() => setTouristView('share_location')}
              className="mt-2.5 w-full rounded-xl bg-[#58134B]/8 border border-[#58134B]/20 px-3 py-2 flex items-center justify-between text-xs text-[#58134B] font-medium"
            >
              <span className="truncate">
                Sharing live GPS with {activeShareSession.contactNames.length} contact(s)
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>

        {/* Desktop-only Quick Tools inside side rail */}
        <div className="hidden lg:flex flex-col gap-3 px-4 pt-2 pb-4 border-t border-[#E5E7EB] flex-1 overflow-y-auto">
          <div className="text-xs font-semibold text-[#6B7280] pt-2">
            Indian Tourist Circuits
          </div>
          <div className="grid grid-cols-2 gap-2">
            {INDIAN_DESTINATIONS.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => {
                  moveTouristLocation({ lat: dest.lat, lng: dest.lng }, `${dest.landmark}, ${dest.name}`, dest.name);
                  setRecenterTick((n) => n + 1);
                }}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  currentCity === dest.name
                    ? 'border-[#58134B] bg-[#58134B]/5 text-[#58134B]'
                    : 'border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] text-[#171717]'
                }`}
              >
                <div className="text-xs font-semibold">{dest.name}</div>
                <div className="text-[11px] text-[#6B7280] truncate">{dest.landmark}</div>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5E7EB]">
            <div className="text-xs font-semibold text-[#6B7280] mb-2">
              Geo-Fence &amp; Anomaly Test Controls
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('restricted_zone')}
                className="w-full text-left text-xs px-3 py-2 rounded-xl border border-red-200 bg-red-50/70 text-[#EF4444] font-medium hover:bg-red-50 transition-colors"
              >
                Simulate Restricted Zone Entry (Indore Demo)
              </button>
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('unusual_speed')}
                className="w-full text-left text-xs px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 text-[#B45309] font-medium hover:bg-amber-50 transition-colors"
              >
                Simulate Speed / Route Anomaly Check-In
              </button>
              <button
                type="button"
                onClick={() =>
                  moveTouristLocation(
                    { lat: cityPreset.lat, lng: cityPreset.lng },
                    `${cityPreset.landmark}, ${cityPreset.name}`,
                    cityPreset.name,
                    { speedKmh: 4, inactiveMinutes: 1 }
                  )
                }
                className="w-full text-left text-xs px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-[#171717] font-medium hover:bg-[#F8F5FA] transition-colors"
              >
                Reset to {cityPreset.landmark} Safe Zone
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTouristView('ai_assistant')}
            className="mt-auto w-full flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] hover:border-[#58134B]/40 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#58134B] text-white flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-[#171717]">
                  {t(language, 'aiSafetyAssistant')}
                </div>
                <div className="text-[11px] text-[#6B7280]">Multilingual travel safety Q&amp;A</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7280]" />
          </button>
        </div>
      </div>

      {/* Main Interactive Map Area (occupies majority of viewport) */}
      <div className="relative flex-1 min-h-[380px] w-full overflow-hidden">
        {/* Floating Search Bar & Recenter Button over Map (matches UI mockup) */}
        <div className="absolute top-3 left-3 right-3 z-[450] flex items-center gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              className="w-full h-11 pl-10 pr-4 rounded-full bg-white/95 backdrop-blur-xs border border-[#E5E7EB] shadow-md text-sm text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#58134B]"
            />

            {searchFocused && (
              <div className="absolute top-12 left-0 right-0 bg-white rounded-2xl border border-[#E5E7EB] shadow-lg overflow-hidden z-50">
                <div className="px-3.5 py-2 text-[11px] font-medium text-[#6B7280] border-b border-[#E5E7EB]">
                  Sample Indian Tourist Destinations
                </div>
                {filteredDestinations.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onMouseDown={() => {
                      moveTouristLocation(
                        { lat: dest.lat, lng: dest.lng },
                        `${dest.landmark}, ${dest.name}`,
                        dest.name
                      );
                      setSearchText(`${dest.name} — ${dest.landmark}`);
                      setRecenterTick((n) => n + 1);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#F8F5FA] flex items-center justify-between text-xs border-b border-[#E5E7EB]/60 last:border-b-0"
                  >
                    <div>
                      <div className="font-semibold text-[#171717]">{dest.name}</div>
                      <div className="text-[#6B7280]">{dest.landmark} · {dest.region}</div>
                    </div>
                    <Navigation className="w-3.5 h-3.5 text-[#58134B]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              requestRealGps();
              setRecenterTick((n) => n + 1);
            }}
            aria-label="Recenter on live GPS"
            className="w-11 h-11 rounded-full bg-white/95 shadow-md border border-[#E5E7EB] flex items-center justify-center text-[#171717] hover:text-[#58134B] active:scale-95 transition shrink-0"
          >
            <Crosshair className="w-5 h-5" />
          </button>

          {/* Mobile quick simulator trigger */}
          <button
            type="button"
            onClick={() => setShowSimDrawer((v) => !v)}
            aria-label="Test geo-fences and anomalies"
            className="lg:hidden w-11 h-11 rounded-full bg-white/95 shadow-md border border-[#E5E7EB] flex items-center justify-center text-[#58134B] active:scale-95 transition shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Floating Geo-Fence Test Bar */}
        {showSimDrawer && (
          <div className="lg:hidden absolute top-16 left-3 right-3 z-[440] bg-white/95 backdrop-blur-sm rounded-2xl border border-[#E5E7EB] shadow-lg p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#171717] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#58134B]" />
                Test Geo-Fence &amp; Anomaly Alerts
              </span>
              <button
                type="button"
                onClick={() => setShowSimDrawer(false)}
                className="text-[#6B7280] font-medium"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerSimulatedAnomaly('restricted_zone');
                  setShowSimDrawer(false);
                }}
                className="px-2.5 py-2 rounded-xl bg-red-50 text-[#EF4444] text-[11px] font-semibold border border-red-200"
              >
                Enter Danger Zone
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerSimulatedAnomaly('prolonged_inactivity');
                  setShowSimDrawer(false);
                }}
                className="px-2.5 py-2 rounded-xl bg-amber-50 text-[#B45309] text-[11px] font-semibold border border-amber-200"
              >
                Trigger Anomaly
              </button>
            </div>
          </div>
        )}

        {/* Full-bleed Leaflet Safety Map */}
        <SafetyMap
          center={currentLocation}
          userLocation={currentLocation}
          zones={geoFences}
          tourists={nearbyTourists}
          incidents={incidents}
          landmarkLabel={cityPreset.landmark}
          recenterTrigger={recenterTick}
          showControls={true}
          className="w-full h-full"
        />

        {/* Floating Bottom Thumb-Zone Action Buttons (Share Live Location + SOS) */}
        <div className="absolute bottom-4 left-3 right-3 z-[450] max-w-lg mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTouristView('share_location')}
            className="flex-1 h-[52px] rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white font-semibold text-sm shadow-lg shadow-[#58134B]/25 flex items-center justify-center gap-2.5 px-4 active:scale-[0.98] transition-all"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span className="truncate">{t(language, 'shareLiveLocation')}</span>
          </button>

          <button
            type="button"
            onClick={() => setTouristView('sos')}
            className="w-[136px] sm:w-[156px] h-[52px] rounded-[14px] bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold text-base shadow-lg shadow-red-500/30 flex items-center justify-center gap-2 px-4 active:scale-[0.98] transition-all shrink-0"
          >
            <Siren className="w-5 h-5 shrink-0" />
            <span>{t(language, 'sos')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
