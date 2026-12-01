import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  KeyRound,
  MapPin,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useYatra } from '../../context/YatraContext';
import { INDIAN_DESTINATIONS } from '../../data/demoSeed';

type Step = 'splash' | 'slides' | 'register' | 'otp' | 'identity' | 'trip' | 'permissions';

export const OnboardingFlow: React.FC = () => {
  const { registerTripAndIdentity, setTouristView, signInWithGoogle, requestRealGps } = useYatra();

  const [step, setStep] = useState<Step>('splash');
  const [slideIdx, setSlideIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Registration form fields
  const [fullName, setFullName] = useState('Parth Jakar');
  const [email, setEmail] = useState('parth.traveller@yatra-demo.in');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [nationality, setNationality] = useState('Indian');
  const [otpInput, setOtpInput] = useState('123456');
  const [docType, setDocType] = useState<'passport' | 'aadhaar'>('aadhaar');
  const [docLastFour, setDocLastFour] = useState('8426');
  const [destination, setDestination] = useState('Indore — Rajwada Palace');
  const [region, setRegion] = useState('Madhya Pradesh');
  const [startDate, setStartDate] = useState('20 Nov 2026');
  const [endDate, setEndDate] = useState('27 Nov 2026');
  const [accommodation, setAccommodation] = useState('Sayaji Heritage Residency, Indore');
  const [emergencyName, setEmergencyName] = useState('Rajesh Jakar');
  const [emergencyPhone, setEmergencyPhone] = useState('+91 98765 43210');
  const [locationConsent, setLocationConsent] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const slides = [
    {
      title: 'Live Safety Map & Geo-Fencing',
      desc: 'Monitor safe heritage corridors, caution advisories, and restricted zones across Indian destinations in real time.',
      icon: MapPin,
    },
    {
      title: 'Verified Digital Tourist ID',
      desc: 'Generate a scannable QR tourist identity backed by non-PII SHA-256 verification hashes — raw documents stay private.',
      icon: ShieldCheck,
    },
    {
      title: 'Instant Hold-to-Send SOS',
      desc: 'Alert your emergency contacts and local tourism safety command with live GPS coordinates and status tracking.',
      icon: Bell,
    },
  ];

  const handleRegisterNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (phone.trim().length < 8) return setError('Please enter a valid mobile number.');
    setStep('otp');
  };

  const handleOtpVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otpInput.trim() !== '123456') {
      return setError('For this demo verification step, enter the simulated OTP 123456.');
    }
    setStep('identity');
  };

  const handleIdentityNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{4}$/.test(docLastFour.trim())) {
      return setError('Enter only the last 4 digits for privacy-preserving hash verification.');
    }
    setStep('trip');
  };

  const handleTripNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!destination.trim() || !region.trim()) {
      return setError('Please specify your visiting destination and region.');
    }
    setStep('permissions');
  };

  const handleComplete = async () => {
    setSubmitting(true);
    try {
      if (locationConsent) {
        requestRealGps();
      }
      await registerTripAndIdentity({
        fullName,
        email,
        phone,
        nationality,
        destination,
        region,
        startDate,
        endDate,
        accommodation,
        emergencyName,
        emergencyPhone,
        locationConsent,
        notificationsEnabled,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5FA] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
        {/* Top utility header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={() => setTouristView('home')}
            className="text-xs font-medium text-[#58134B] hover:underline"
          >
            Skip to Safety Map
          </button>
        </div>

        <div className="p-6">
          {/* 1. Splash Screen */}
          {step === 'splash' && (
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-3xl bg-[#58134B] mx-auto flex items-center justify-center shadow-md">
                <BrandLogo inverted size="lg" showWordmark={false} />
              </div>
              <h1 className="mt-6 text-2xl font-bold text-[#171717]">YatraRakshak</h1>
              <p className="mt-2 text-sm text-[#6B7280] max-w-xs mx-auto">
                Stay safe. Travel with confidence across India&apos;s destinations.
              </p>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={() => setStep('slides')}
                  className="w-full h-12 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold transition-colors"
                >
                  Get Started
                </button>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle('tourist')}
                  className="w-full h-11 rounded-[14px] border border-[#E5E7EB] bg-white hover:bg-[#F8F5FA] text-sm font-medium text-[#171717] transition-colors"
                >
                  Sign in with Google Account
                </button>
              </div>
            </div>
          )}

          {/* 2. Onboarding Slides */}
          {step === 'slides' && (
            <div className="py-4">
              {(() => {
                const Icon = slides[slideIdx].icon;
                return (
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-2xl bg-[#58134B]/10 text-[#58134B] mx-auto flex items-center justify-center">
                      <Icon className="w-8 h-8" />
                    </div>
                    <h2 className="mt-5 text-xl font-semibold text-[#171717]">
                      {slides[slideIdx].title}
                    </h2>
                    <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">
                      {slides[slideIdx].desc}
                    </p>
                  </div>
                );
              })()}

              <div className="mt-6 flex items-center justify-center gap-2">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setSlideIdx(i)}
                    className={`h-2 rounded-full transition-all ${
                      slideIdx === i ? 'w-7 bg-[#58134B]' : 'w-2 bg-[#E5E7EB]'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-8 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => (slideIdx > 0 ? setSlideIdx(slideIdx - 1) : setStep('splash'))}
                  className="h-11 px-4 rounded-[14px] border border-[#E5E7EB] text-sm font-medium text-[#6B7280] hover:bg-[#F8F5FA]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => (slideIdx < slides.length - 1 ? setSlideIdx(slideIdx + 1) : setStep('register'))}
                  className="flex-1 h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  {slideIdx < slides.length - 1 ? 'Next' : 'Create Traveller Profile'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 3. Registration */}
          {step === 'register' && (
            <form onSubmit={handleRegisterNext} className="space-y-4">
              <div>
                <p className="text-xs font-medium text-[#58134B]">Step 1 of 5 · Registration</p>
                <h2 className="text-lg font-semibold text-[#171717] mt-0.5">Traveller Details</h2>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-xs text-[#EF4444] border border-red-100">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Mobile Number</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">Nationality</label>
                <input
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold"
              >
                Continue to OTP Verification
              </button>
            </form>
          )}

          {/* 4. OTP Verification */}
          {step === 'otp' && (
            <form onSubmit={handleOtpVerify} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('register')}
                className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#171717]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <div>
                <p className="text-xs font-medium text-[#58134B]">Step 2 of 5 · Simulated Demo OTP</p>
                <h2 className="text-lg font-semibold text-[#171717] mt-0.5">Verify Mobile Number</h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Enter simulated demo OTP <span className="font-mono font-semibold text-[#171717]">123456</span> sent for {phone}.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-xs text-[#EF4444] border border-red-100">
                  {error}
                </div>
              )}

              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-3.5" />
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  maxLength={6}
                  className="w-full h-11 pl-10 pr-4 rounded-[14px] border border-[#E5E7EB] font-mono tracking-[0.3em] text-base text-center focus:outline-none focus:border-[#58134B]"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold"
              >
                Verify OTP
              </button>
            </form>
          )}

          {/* 5. Identity Verification */}
          {step === 'identity' && (
            <form onSubmit={handleIdentityNext} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('otp')}
                className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#171717]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <div>
                <p className="text-xs font-medium text-[#58134B]">Step 3 of 5 · Identity Hash</p>
                <h2 className="text-lg font-semibold text-[#171717] mt-0.5">
                  Privacy-Preserving ID Verification
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Raw documents are never uploaded to a public blockchain. Only a cryptographic SHA-256 verification hash is generated.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-xs text-[#EF4444] border border-red-100">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDocType('aadhaar')}
                  className={`p-3 rounded-[14px] border text-left text-xs font-medium transition-colors ${
                    docType === 'aadhaar'
                      ? 'border-[#58134B] bg-[#58134B]/5 text-[#58134B]'
                      : 'border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  Aadhaar (Last 4 digits)
                </button>
                <button
                  type="button"
                  onClick={() => setDocType('passport')}
                  className={`p-3 rounded-[14px] border text-left text-xs font-medium transition-colors ${
                    docType === 'passport'
                      ? 'border-[#58134B] bg-[#58134B]/5 text-[#58134B]'
                      : 'border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  Passport (Last 4 digits)
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">
                  Last 4 Digits of {docType === 'aadhaar' ? 'Aadhaar' : 'Passport'}
                </label>
                <input
                  value={docLastFour}
                  onChange={(e) => setDocLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] font-mono text-sm focus:outline-none focus:border-[#58134B]"
                  placeholder="8426"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold"
              >
                Confirm Identity &amp; Register Trip
              </button>
            </form>
          )}

          {/* 6. Trip Registration & Emergency Contact */}
          {step === 'trip' && (
            <form onSubmit={handleTripNext} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('identity')}
                className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#171717]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <div>
                <p className="text-xs font-medium text-[#58134B]">Step 4 of 5 · Trip Registration</p>
                <h2 className="text-lg font-semibold text-[#171717] mt-0.5">Destination &amp; Emergency Contact</h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {INDIAN_DESTINATIONS.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      setDestination(`${city.name} — ${city.landmark}`);
                      setRegion(city.region);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      destination.includes(city.name)
                        ? 'bg-[#58134B] text-white border-[#58134B]'
                        : 'bg-[#F8F5FA] text-[#171717] border-[#E5E7EB]'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Destination</label>
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Visiting Region</label>
                  <input
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Arrival Date</label>
                  <input
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Departure Date</label>
                  <input
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">Accommodation</label>
                <input
                  value={accommodation}
                  onChange={(e) => setAccommodation(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                />
              </div>

              <div className="pt-2 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Emergency Contact Name</label>
                  <input
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Emergency Phone</label>
                  <input
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-[12px] border border-[#E5E7EB] text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold"
              >
                Review Permissions
              </button>
            </form>
          )}

          {/* 7. Permissions */}
          {step === 'permissions' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('trip')}
                className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#171717]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <div>
                <p className="text-xs font-medium text-[#58134B]">Step 5 of 5 · Consent &amp; Permissions</p>
                <h2 className="text-lg font-semibold text-[#171717] mt-0.5">Safety Permissions</h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  YatraRakshak only requests GPS access for geo-fence safety checks and authorized sharing links.
                </p>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={locationConsent}
                  onChange={(e) => setLocationConsent(e.target.checked)}
                  className="mt-0.5 accent-[#58134B] w-4 h-4"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#171717]">Location Access for Geo-Fencing &amp; SOS</div>
                  <div className="text-[#6B7280] mt-0.5">
                    Monitors safe/caution/restricted boundaries and attaches coordinates during emergencies.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                  className="mt-0.5 accent-[#58134B] w-4 h-4"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#171717]">Safety Alerts &amp; Authority Response Updates</div>
                  <div className="text-[#6B7280] mt-0.5">
                    Receive zone-entry warnings, anomaly check-ins, and live SOS dispatch updates.
                  </div>
                </div>
              </label>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleComplete()}
                className="w-full h-12 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <UserCheck className="w-4 h-4" />
                {submitting ? 'Generating Digital Tourist ID...' : 'Issue Digital Tourist ID & Open Map'}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#16A34A]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Zero raw documents stored on public blockchain</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
