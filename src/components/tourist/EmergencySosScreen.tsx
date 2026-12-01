import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  MapPin,
  Navigation,
  Shield,
  Siren,
  Users,
  WifiOff,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { EmergencyType } from '../../types/yatra';
import { t } from '../../i18n/translations';
import { formatCoords } from '../../utils/geoEngine';

const HOLD_DURATION_MS = 1500;

const EMERGENCY_TYPES: Array<{ id: EmergencyType; label: string }> = [
  { id: 'threat', label: 'Safety Threat' },
  { id: 'medical', label: 'Medical Aid' },
  { id: 'accident', label: 'Accident' },
  { id: 'lost', label: 'Lost / Stranded' },
];

export const EmergencySosScreen: React.FC = () => {
  const {
    language,
    currentLocation,
    currentLocationLabel,
    contacts,
    toggleContactSos,
    activeTouristIncident,
    triggerEmergencySos,
    requestRealGps,
    isEffectivelyOffline,
    setTouristView,
  } = useYatra();

  const [emergencyType, setEmergencyType] = useState<EmergencyType>('threat');
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [sending, setSending] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const selectedContactNames = contacts.filter((c) => c.notifyOnSos).map((c) => c.name);

  const stopHold = () => {
    setIsHolding(false);
    startTimeRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!triggeredRef.current) {
      setHoldProgress(0);
    }
  };

  const fireSos = async () => {
    triggeredRef.current = true;
    setSending(true);
    try {
      await triggerEmergencySos(
        emergencyType,
        selectedContactNames.length ? selectedContactNames : ['Tourism Helpline (1363)']
      );
    } finally {
      setSending(false);
      setIsHolding(false);
      setHoldProgress(0);
      window.setTimeout(() => {
        triggeredRef.current = false;
      }, 600);
    }
  };

  const startHold = () => {
    if (sending) return;
    triggeredRef.current = false;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (!startTimeRef.current) return;
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setHoldProgress(pct);

      if (pct >= 100 && !triggeredRef.current) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        void fireSos();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference - (holdProgress / 100) * ringCircumference;

  const statusMeta = (() => {
    if (!activeTouristIncident) {
      return {
        bg: 'bg-[#F3EDF5] border-[#E5E7EB]',
        dot: 'bg-[#6B7280]',
        title: t(language, 'sosNotSent'),
        subtitle: t(language, 'pressAndHold'),
      };
    }
    switch (activeTouristIncident.status) {
      case 'pending_delivery':
        return {
          bg: 'bg-amber-50 border-amber-200',
          dot: 'bg-[#F59E0B]',
          title: `Pending Delivery (${activeTouristIncident.referenceId})`,
          subtitle: 'Device offline — SOS queued locally and NOT yet delivered to authorities.',
        };
      case 'alert_sent':
        return {
          bg: 'bg-red-50 border-red-200',
          dot: 'bg-[#EF4444]',
          title: `Alert Sent (${activeTouristIncident.referenceId})`,
          subtitle: 'Backend confirmed receipt. Awaiting authority acknowledgment (Demo Mode).',
        };
      case 'acknowledged':
        return {
          bg: 'bg-[#58134B]/10 border-[#58134B]/25',
          dot: 'bg-[#58134B]',
          title: `Acknowledged (${activeTouristIncident.referenceId})`,
          subtitle: `${activeTouristIncident.assignedResponder || 'Authority Dispatch'} has acknowledged your SOS.`,
        };
      case 'assistance_dispatched':
        return {
          bg: 'bg-blue-50 border-blue-200',
          dot: 'bg-[#2563EB]',
          title: `Assistance Dispatched (${activeTouristIncident.referenceId})`,
          subtitle: `${activeTouristIncident.assignedResponder || 'Patrol unit'} is en route to your coordinates.`,
        };
      default:
        return {
          bg: 'bg-emerald-50 border-emerald-200',
          dot: 'bg-[#16A34A]',
          title: `Resolved (${activeTouristIncident.referenceId})`,
          subtitle: 'Incident has been resolved by authorities.',
        };
    }
  })();

  return (
    <div className="min-h-full bg-white pb-24 lg:pb-10">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">
          {t(language, 'emergencySos')}
        </h1>
        <div className="w-10" />
      </header>

      <div className="max-w-lg mx-auto px-4 pt-4 space-y-5">
        {/* Status Banner matching mockup Screen 4 */}
        <div className={`rounded-2xl border p-3.5 text-center ${statusMeta.bg}`}>
          <div className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#171717]">
            <span className={`w-2.5 h-2.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.title}
          </div>
          <p className="text-xs text-[#6B7280] mt-1">{statusMeta.subtitle}</p>
          {activeTouristIncident && (
            <button
              type="button"
              onClick={() => setTouristView('incidents')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#58134B] hover:underline"
            >
              Track Incident Timeline <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Demo Mode & Offline Transparency Strip */}
        <div className="rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-[#6B7280]">
          {isEffectivelyOffline ? (
            <WifiOff className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#58134B] shrink-0 mt-0.5" />
          )}
          <span>
            {isEffectivelyOffline
              ? 'Offline Mode: Holding SOS will securely queue your request on-device until connectivity returns. Real 112/police calls require cellular voice service.'
              : t(language, 'demoDisclaimer')}
          </span>
        </div>

        {/* Centerpiece Large Red Hold-to-Send SOS Button */}
        <div className="py-3 flex flex-col items-center justify-center">
          <div className="relative w-52 h-52 flex items-center justify-center select-none">
            {/* Soft concentric ripple halo */}
            <div className="absolute inset-0 rounded-full bg-[#EF4444]/8" />
            <div className="absolute inset-4 rounded-full bg-[#EF4444]/14" />

            {/* Hold Progress Ring */}
            <svg className="absolute inset-2 w-48 h-48 -rotate-90 pointer-events-none" viewBox="0 0 192 192">
              <circle
                cx="96"
                cy="96"
                r={ringRadius}
                fill="none"
                stroke="rgba(239,68,68,0.16)"
                strokeWidth="6"
              />
              <circle
                cx="96"
                cy="96"
                r={ringRadius}
                fill="none"
                stroke="#EF4444"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
              />
            </svg>

            <button
              type="button"
              onMouseDown={startHold}
              onMouseUp={stopHold}
              onMouseLeave={stopHold}
              onTouchStart={(e) => {
                e.preventDefault();
                startHold();
              }}
              onTouchEnd={stopHold}
              onTouchCancel={stopHold}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isHolding) {
                  e.preventDefault();
                  startHold();
                }
              }}
              onKeyUp={stopHold}
              disabled={sending}
              aria-label="Hold for 1.5 seconds to send Emergency SOS"
              className={`relative z-10 w-40 h-40 rounded-full bg-[#E12D2D] hover:bg-[#DC2626] text-white shadow-xl shadow-red-500/30 flex flex-col items-center justify-center transition-transform ${
                isHolding ? 'scale-95' : 'scale-100'
              }`}
            >
              <Siren className="w-9 h-9 mb-1.5" />
              <span className="text-sm font-medium leading-tight">
                {sending
                  ? 'Sending...'
                  : isHolding
                    ? `Holding ${Math.round(holdProgress)}%`
                    : t(language, 'holdToSendSos')}
              </span>
              <span className="text-2xl font-bold tracking-wider mt-0.5">SOS</span>
            </button>
          </div>

          {/* Emergency Type Selector */}
          <div className="mt-4 w-full">
            <div className="text-xs font-medium text-[#6B7280] text-center mb-2">
              Emergency Category
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {EMERGENCY_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEmergencyType(item.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                    emergencyType === item.id
                      ? 'bg-[#58134B] text-white border-[#58134B]'
                      : 'bg-white text-[#171717] border-[#E5E7EB] hover:bg-[#F8F5FA]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Current Location Card matching mockup Screen 4 */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#58134B]/10 text-[#58134B] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#171717]">
                {t(language, 'currentLocation')}
              </div>
              <div className="text-xs text-[#6B7280] truncate">{currentLocationLabel}</div>
              <div className="text-[11px] font-mono text-[#6B7280] tabular-nums mt-0.5">
                {formatCoords(currentLocation.lat, currentLocation.lng)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={requestRealGps}
            aria-label="Refresh GPS location"
            className="w-10 h-10 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#58134B] shrink-0"
          >
            <Navigation className="w-4 h-4" />
          </button>
        </div>

        {/* Notify Emergency Contacts Checklist */}
        <div>
          <h2 className="text-[15px] font-semibold text-[#171717] mb-2">
            {t(language, 'notifyEmergencyContacts')}
          </h2>
          <div className="divide-y divide-[#E5E7EB]/70 border-t border-[#E5E7EB]/70">
            {contacts.map((contact) => (
              <label
                key={contact.id}
                className="flex items-center justify-between py-3 cursor-pointer gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#58134B]/10 text-[#58134B] flex items-center justify-center shrink-0">
                    {contact.isOfficial ? (
                      <Shield className="w-4 h-4" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#171717] truncate">
                      {contact.name}
                    </div>
                    <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                      {contact.phone}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={contact.notifyOnSos}
                  onClick={() => void toggleContactSos(contact.id)}
                  className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                    contact.notifyOnSos
                      ? 'bg-[#58134B] border-[#58134B] text-white'
                      : 'bg-white border-[#D1D5DB]'
                  }`}
                >
                  {contact.notifyOnSos && <Check className="w-3.5 h-3.5" />}
                </button>
              </label>
            ))}
          </div>
        </div>

        {/* National Emergency Helpline Reference */}
        <div className="rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] p-4 text-xs text-[#6B7280] flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#171717]">Official India Emergency Numbers</span>
          <span className="font-mono text-[#58134B]">112 Emergency · 1363 Tourism · 1091 Women</span>
        </div>
      </div>
    </div>
  );
};
