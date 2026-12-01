import React from 'react';
import {
  ArrowRight,
  Building2,
  MapPin,
  Shield,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { useYatra } from '../../context/YatraContext';

export const RolePortal: React.FC = () => {
  const { signInWithGoogle, enterDemoRole, setSurface, firebaseUser, language, setLanguage } = useYatra();

  return (
    <div className="min-h-screen bg-[#F8F5FA] flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="w-full bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <BrandLogo size="md" />

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center bg-[#F8F5FA] rounded-[12px] p-1 border border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[9px] transition-colors whitespace-nowrap ${
                  language === 'en' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[9px] transition-colors whitespace-nowrap ${
                  language === 'hi' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                हिन्दी
              </button>
            </div>
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#58134B] tracking-wide">
            Smart Tourist Safety &amp; Incident Response Network · India Demo Circuit
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#171717]">
            Choose your YatraRakshak workspace
          </h1>
          <p className="mt-3 text-[15px] text-[#6B7280] leading-relaxed">
            Launch the mobile-first Tourist Safety App with live GPS geo-fencing, Digital Tourist ID, and SOS dispatch, or open the Police &amp; Tourism Authority Command Dashboard to monitor and respond in real time.
          </p>
        </div>

        {/* Two Primary Role Entry Surfaces */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Card 1: Tourist Mobile App */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-7 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#58134B]/10 text-[#58134B] flex items-center justify-center">
                  <Smartphone className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-[#6B7280]">
                  Mobile-First PWA · Offline Ready
                </span>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-[#171717]">
                Tourist Safety Application
              </h2>
              <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">
                Real-time safety map for Indore, Manali, Jaipur &amp; Gangtok, 0–100 safety score, QR Digital Tourist ID, expiring live location sharing, hold-to-send SOS, and Gemini multilingual safety guidance.
              </p>

              <div className="mt-5 pt-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-3 text-xs text-[#6B7280]">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#58134B] shrink-0" />
                  <span>Live Geo-Fence Alerts</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  <span>QR Digital Tourist ID</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                  <span>Hold-to-Send SOS</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <span>Consent Live Sharing</span>
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => enterDemoRole('tourist', false)}
                className="w-full h-12 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                Open Tourist Safety Map (Demo Mode)
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => enterDemoRole('tourist', true)}
                  className="h-11 rounded-[14px] border border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] text-[#171717] text-xs font-medium px-3 transition-colors"
                >
                  Start Full Onboarding Flow
                </button>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle('tourist')}
                  className="h-11 rounded-[14px] border border-[#58134B]/25 bg-[#F8F5FA] hover:bg-[#58134B]/10 text-[#58134B] text-xs font-semibold px-3 transition-colors"
                >
                  {firebaseUser ? 'Continue with Google' : 'Sign in with Google'}
                </button>
              </div>
            </div>
          </section>

          {/* Card 2: Police & Tourism Authority Web Dashboard */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-7 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#58134B] text-white flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-[#6B7280]">
                  Desktop Operations Console
                </span>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-[#171717]">
                Police &amp; Tourism Authority Dashboard
              </h2>
              <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">
                Synchronized incident dispatch queue, authorized tourist monitoring map, QR identity verification, interactive circular &amp; polygon geo-fence drawing, analytics, and audit logs.
              </p>

              <div className="mt-5 pt-4 border-t border-[#E5E7EB] space-y-2.5">
                <div className="text-xs font-medium text-[#171717]">
                  Quick Demo Role Switcher
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => enterDemoRole('police')}
                    className="p-3 rounded-[14px] border border-[#E5E7EB] hover:border-[#58134B] hover:bg-[#F8F5FA] text-left transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#171717]">Police</div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">SOS Dispatch</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterDemoRole('tourism')}
                    className="p-3 rounded-[14px] border border-[#E5E7EB] hover:border-[#58134B] hover:bg-[#F8F5FA] text-left transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#171717]">Tourism Dept</div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">ID &amp; Advisory</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterDemoRole('admin')}
                    className="p-3 rounded-[14px] border border-[#E5E7EB] hover:border-[#58134B] hover:bg-[#F8F5FA] text-left transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#171717]">Admin</div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">Geo-Fences</div>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => enterDemoRole('police')}
                className="w-full h-12 rounded-[14px] bg-[#171717] hover:bg-[#58134B] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                Open Authority Command Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    enterDemoRole('police');
                    setSurface('authority_mobile');
                  }}
                  className="h-11 rounded-[14px] border border-[#58134B]/30 bg-[#58134B]/5 hover:bg-[#58134B]/10 text-[#58134B] text-xs font-semibold flex items-center justify-center gap-1.5 px-3 transition-colors"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  Field Officer Mobile App
                </button>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle('admin')}
                  className="h-11 rounded-[14px] border border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] text-[#58134B] text-xs font-semibold flex items-center justify-center gap-1.5 px-3 transition-colors"
                >
                  <UserCheck className="w-4 h-4 shrink-0" />
                  Sign in with Google
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Transparent Demonstration & Privacy Note */}
        <div className="mt-8 rounded-2xl bg-white border border-[#E5E7EB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6B7280]">
          <div>
            <span className="font-semibold text-[#171717]">Live Two-Way Sync &amp; Demo Notice:</span>{' '}
            SOS alerts sent from the Tourist App appear immediately in the Authority Dashboard. Demo Mode simulates emergency dispatch and does not contact real 112/police services.
          </div>
          <span className="font-mono text-[11px] text-[#58134B] whitespace-nowrap shrink-0">
            Indore · Manali · Jaipur · Gangtok
          </span>
        </div>
      </main>
    </div>
  );
};
