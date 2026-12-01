import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  ShieldX,
  User,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { SafetyMap } from '../map/SafetyMap';
import { useYatra } from '../../context/YatraContext';
import { formatCoords } from '../../utils/geoEngine';

export const PublicVerifyIdentityPage: React.FC = () => {
  const { publicVerifyCode, identity, monitoredTourists, setSurface, setTouristView } = useYatra();

  const matchedTourist = monitoredTourists.find(
    (t) => t.touristIdCode.toUpperCase() === (publicVerifyCode || '').toUpperCase()
  );

  const isPrimary =
    identity.touristIdCode.toUpperCase() === (publicVerifyCode || '').toUpperCase();

  const found = isPrimary || Boolean(matchedTourist);
  const status = isPrimary
    ? identity.verificationStatus
    : matchedTourist?.verificationStatus || 'revoked';

  return (
    <div className="min-h-screen bg-[#F8F5FA] flex flex-col">
      <header className="bg-white border-b border-[#E5E7EB] px-4 h-16 flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={() => {
            setSurface('tourist');
            setTouristView('tourist_id');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#58134B]"
        >
          <ArrowLeft className="w-4 h-4" /> Return to App
        </button>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                found && status === 'verified'
                  ? 'bg-emerald-50 text-[#16A34A]'
                  : 'bg-red-50 text-[#EF4444]'
              }`}
            >
              {found && status === 'verified' ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <ShieldX className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="text-xs font-medium text-[#6B7280]">
                Authorized QR Verification Portal
              </div>
              <h1 className="text-lg font-bold text-[#171717]">
                {found && status === 'verified'
                  ? 'Digital Tourist ID Verified'
                  : 'Verification Not Found or Revoked'}
              </h1>
            </div>
          </div>

          {found ? (
            <>
              <div className="p-4 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6B7280] flex items-center gap-1.5">
                    <User className="w-4 h-4" /> Full Name
                  </span>
                  <span className="font-semibold text-[#171717]">
                    {isPrimary ? identity.fullName : matchedTourist?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Tourist ID</span>
                  <span className="font-mono font-bold text-[#58134B]">
                    {publicVerifyCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> Visiting Region
                  </span>
                  <span className="font-semibold text-[#171717]">
                    {isPrimary ? identity.visitingRegion : matchedTourist?.region}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" /> Valid Visit Window
                  </span>
                  <span className="font-semibold text-[#171717] tabular-nums">
                    {isPrimary
                      ? `${identity.visitStartDate} – ${identity.visitEndDate}`
                      : matchedTourist?.visitDates}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1.5">
                <div className="font-semibold text-[#15803D]">
                  Cryptographic Integrity Check (Simulated Ethereum Registry)
                </div>
                <div className="font-mono text-[11px] text-[#166534] break-all">
                  SHA-256 Commitment: {identity.commitmentHash}
                </div>
                <p className="text-[#166534]">
                  No raw Aadhaar/passport images or sensitive personal records are exposed on-chain.
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#6B7280]">
              No active tourist identity record matches ID code <strong className="font-mono">{publicVerifyCode}</strong>.
            </p>
          )}
        </div>
      </main>
    </div>
  );
};

export const PublicLiveSharePage: React.FC = () => {
  const { publicShareToken, allShareSessions, geoFences, setSurface, setTouristView } = useYatra();

  const session = allShareSessions.find((s) => s.shareToken === publicShareToken);
  const isValid =
    Boolean(session) &&
    Boolean(session?.active) &&
    new Date(session!.expiresAt).getTime() > Date.now();

  return (
    <div className="min-h-screen bg-[#F8F5FA] flex flex-col">
      <header className="bg-white border-b border-[#E5E7EB] px-4 h-16 flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={() => {
            setSurface('tourist');
            setTouristView('share_location');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#58134B]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Tourist App
        </button>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        {isValid && session ? (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-xs">
            <div className="p-5 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#16A34A]">
                  Authorized Emergency Contact Live View
                </div>
                <h1 className="text-lg font-bold text-[#171717] mt-0.5">
                  {session.touristName}&apos;s Live Location
                </h1>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {session.locationLabel} ·{' '}
                  <span className="font-mono">{formatCoords(session.lat, session.lng)}</span>
                </p>
              </div>
              <div className="text-xs text-[#6B7280] flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#58134B]" />
                Expires {new Date(session.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>

            <div className="h-[380px] w-full">
              <SafetyMap
                center={{ lat: session.lat, lng: session.lng }}
                userLocation={{ lat: session.lat, lng: session.lng }}
                zones={geoFences}
                showControls={true}
                className="w-full h-full"
              />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F8F5FA] text-[#58134B] mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-[#171717]">
              Location Sharing Link Expired or Revoked
            </h1>
            <p className="text-sm text-[#6B7280] max-w-md mx-auto">
              For traveller privacy, live location links automatically expire and can be revoked immediately by the tourist at any time.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
