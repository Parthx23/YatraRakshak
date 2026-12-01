import React, { useState } from 'react';
import {
  Bell,
  Building2,
  ClipboardList,
  CreditCard,
  Home,
  MessageSquare,
  ShieldAlert,
  User,
  Watch,
  WifiOff,
  X,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { TouristHomeMap } from './TouristHomeMap';
import { DigitalTouristId } from './DigitalTouristId';
import { AlertsCenter } from './AlertsCenter';
import { ProfileSettings } from './ProfileSettings';
import { ShareLiveLocation } from './ShareLiveLocation';
import { EmergencySosScreen } from './EmergencySosScreen';
import { SafetyScoreDashboard } from './SafetyScoreDashboard';
import { IncidentTracker } from './IncidentTracker';
import { AiSafetyAssistant } from './AiSafetyAssistant';
import { IoTSmartBandScreen, OfflineSafetyModeScreen } from './OfflineAndIotViews';
import { OnboardingFlow } from './OnboardingFlow';
import { AnomalyModal } from './AnomalyModal';
import { TouristView } from '../../types/yatra';

export const TouristShell: React.FC = () => {
  const {
    touristView,
    setTouristView,
    language,
    unreadCount,
    enterDemoRole,
    setSurface,
    activeTouristIncident,
  } = useYatra();

  const [menuOpen, setMenuOpen] = useState(false);

  if (touristView === 'onboarding') {
    return <OnboardingFlow />;
  }

  const navItems: Array<{ id: TouristView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t(language, 'navHome'), icon: Home },
    { id: 'tourist_id', label: t(language, 'navTouristId'), icon: CreditCard },
    { id: 'alerts', label: t(language, 'navAlerts'), icon: Bell },
    { id: 'profile', label: t(language, 'navProfile'), icon: User },
  ];

  const activeNavTab: TouristView =
    touristView === 'tourist_id' || touristView === 'alerts' || touristView === 'profile'
      ? touristView
      : 'home';

  const renderScreen = () => {
    switch (touristView) {
      case 'home':
        return <TouristHomeMap onOpenMenu={() => setMenuOpen(true)} />;
      case 'tourist_id':
        return <DigitalTouristId />;
      case 'alerts':
        return <AlertsCenter />;
      case 'profile':
        return <ProfileSettings />;
      case 'share_location':
        return <ShareLiveLocation />;
      case 'sos':
        return <EmergencySosScreen />;
      case 'safety_score':
        return <SafetyScoreDashboard />;
      case 'incidents':
        return <IncidentTracker />;
      case 'ai_assistant':
        return <AiSafetyAssistant />;
      case 'offline_mode':
        return <OfflineSafetyModeScreen />;
      case 'iot_band':
        return <IoTSmartBandScreen />;
      default:
        return <TouristHomeMap onOpenMenu={() => setMenuOpen(true)} />;
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F8F5FA] overflow-hidden">
      {/* Main Viewport */}
      <main className="flex-1 overflow-y-auto relative">{renderScreen()}</main>

      {/* Persistent 4-Tab Bottom Navigation Bar (matches mockup Screen 1) */}
      <nav
        aria-label="Primary tourist navigation"
        className="shrink-0 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] z-40 pb-safe"
      >
        <div className="max-w-xl mx-auto grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTouristView(item.id)}
                className={`relative h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#58134B]' : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.id === 'alerts' && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-out Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[90] flex justify-end bg-black/45 backdrop-blur-[1px]">
          <div
            className="flex-1"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="w-[300px] max-w-[85vw] bg-white h-full shadow-2xl border-l border-[#E5E7EB] flex flex-col">
            <div className="px-5 h-16 border-b border-[#E5E7EB] flex items-center justify-between">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 flex-1 overflow-y-auto space-y-1">
              {[
                {
                  label: t(language, 'aiSafetyAssistant'),
                  sub: 'Multilingual Q&A & translation',
                  icon: MessageSquare,
                  onClick: () => setTouristView('ai_assistant'),
                },
                {
                  label: t(language, 'incidentTracking'),
                  sub: activeTouristIncident
                    ? `Active: ${activeTouristIncident.referenceId}`
                    : 'Status timeline & history',
                  icon: ShieldAlert,
                  onClick: () => setTouristView('incidents'),
                },
                {
                  label: t(language, 'offlineSafetyMode'),
                  sub: 'Cached geo-fences & SOS queue',
                  icon: WifiOff,
                  onClick: () => setTouristView('offline_mode'),
                },
                {
                  label: t(language, 'smartBand'),
                  sub: 'Optional simulated BLE band',
                  icon: Watch,
                  onClick: () => setTouristView('iot_band'),
                },
                {
                  label: 'Tourist Onboarding & Trip Setup',
                  sub: 'Register new trip & ID',
                  icon: ClipboardList,
                  onClick: () => setTouristView('onboarding'),
                },
              ].map((entry) => {
                const Icon = entry.icon;
                return (
                  <button
                    key={entry.label}
                    type="button"
                    onClick={() => {
                      entry.onClick();
                      setMenuOpen(false);
                    }}
                    className="w-full p-3 rounded-2xl hover:bg-[#F8F5FA] flex items-center gap-3 text-left transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#58134B]/10 text-[#58134B] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#171717] truncate">
                        {entry.label}
                      </div>
                      <div className="text-xs text-[#6B7280] truncate">{entry.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-[#E5E7EB] space-y-2 pb-safe">
              <PWAInstallButton variant="card" defaultTarget="tourist" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  enterDemoRole('police');
                  setSurface('authority_mobile');
                }}
                className="w-full h-11 rounded-[14px] bg-[#171717] hover:bg-[#58134B] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Building2 className="w-4 h-4" />
                Open Field Officer Mobile App
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSurface('portal');
                }}
                className="w-full h-10 rounded-[14px] border border-[#E5E7EB] text-xs font-medium text-[#6B7280] hover:bg-[#F8F5FA]"
              >
                Return to Role Portal
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Global Anomaly Check-In Modal */}
      <AnomalyModal />
    </div>
  );
};
