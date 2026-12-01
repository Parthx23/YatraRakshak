import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandLogo } from '../common/BrandLogo';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';

export const DigitalTouristId: React.FC = () => {
  const { identity, profile, language, setTouristView, openPublicVerify, showToast } = useYatra();
  const [copied, setCopied] = useState(false);
  const [showHashModal, setShowHashModal] = useState(false);

  const verifyUrl = `${window.location.origin}/verify/${identity.touristIdCode}`;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(identity.touristIdCode);
      setCopied(true);
      showToast(`Copied Tourist ID ${identity.touristIdCode}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(`Tourist ID: ${identity.touristIdCode}`);
    }
  };

  return (
    <div className="min-h-full bg-[#F8F5FA] pb-24 lg:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home Map"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">
          {t(language, 'digitalTouristId')}
        </h1>
        <div className="w-10" />
      </header>

      <div className="max-w-xl mx-auto px-4 pt-5 space-y-4">
        {/* Main Digital Tourist ID Card — faithfully matching mockup Screen 2 */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
          {/* Deep Plum Header Banner with Heritage Skyline Silhouette */}
          <div className="relative bg-[#58134B] px-5 pt-5 pb-6 text-white overflow-hidden">
            {/* Subtle Monument Skyline SVG */}
            <svg
              viewBox="0 0 220 80"
              className="absolute right-0 bottom-0 h-20 w-44 text-white/15 pointer-events-none"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M10 80V52h18V38l10-12 10 12v14h16V44l8-10 8 10v36H10zm82 0V36l14-18 14 18v12h14V24l16-18 16 18v24h12V42l10-12 10 12v38H92z" />
            </svg>

            <div className="relative z-10 flex items-center gap-3">
              <BrandLogo inverted size="md" showWordmark={false} />
              <div>
                <div className="text-[17px] font-bold tracking-tight leading-tight">
                  YatraRakshak
                </div>
                <div className="text-xs text-white/80">Digital Tourist ID</div>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-5">
            {/* Photo + Name + Tourist ID + Verified Badge */}
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#F8F5FA] border border-[#E5E7EB] shrink-0">
                <img
                  src={identity.photoUrl || profile.photoUrl}
                  alt={identity.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-bold text-[#171717] truncate">
                  {identity.fullName}
                </h2>
                <div className="text-xs text-[#6B7280] mt-0.5">Tourist ID</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-[15px] font-bold text-[#171717] tracking-wide tabular-nums">
                    {identity.touristIdCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyId()}
                    aria-label="Copy Tourist ID"
                    className="w-7 h-7 rounded-lg hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280] hover:text-[#58134B]"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-[#16A34A] text-xs font-semibold">
                  <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center text-[10px]">
                    ✓
                  </span>
                  {identity.verificationStatus === 'verified'
                    ? t(language, 'verifiedTourist')
                    : identity.verificationStatus}
                </div>
              </div>
            </div>

            <hr className="my-5 border-[#E5E7EB]" />

            {/* Details + Real Scannable QR Code */}
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-3.5 text-sm min-w-0">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-[#6B7280] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-[#6B7280]">{t(language, 'nationality')}</div>
                    <div className="font-semibold text-[#171717]">{identity.nationality}</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#6B7280] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-[#6B7280]">{t(language, 'dateOfVisit')}</div>
                    <div className="font-semibold text-[#171717] tabular-nums">
                      {identity.visitStartDate} – {identity.visitEndDate}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#6B7280] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-[#6B7280]">{t(language, 'visitingRegion')}</div>
                    <div className="font-semibold text-[#171717]">{identity.visitingRegion}</div>
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-2xl border border-[#E5E7EB] bg-white shrink-0">
                <QRCodeSVG
                  value={verifyUrl}
                  size={108}
                  level="M"
                  fgColor="#171717"
                  bgColor="#FFFFFF"
                />
              </div>
            </div>

            {/* Digitally Verified Footer Strip */}
            <button
              type="button"
              onClick={() => setShowHashModal((v) => !v)}
              className="mt-5 w-full rounded-2xl bg-[#ECFDF5] hover:bg-[#DCFCE7] border border-[#16A34A]/20 px-4 py-3.5 flex items-center justify-between text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-[#16A34A] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#15803D]">
                    {t(language, 'digitallyVerified')}
                  </div>
                  <div className="text-xs text-[#166534]">
                    {t(language, 'issuedByTourism')} ·{' '}
                    {identity.blockchainSimulated ? 'Simulated Blockchain Hash' : 'On-Chain Verified'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#15803D] shrink-0" />
            </button>
          </div>
        </div>

        {/* Cryptographic Hash & Simulated Blockchain Verification Details */}
        {showHashModal && (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#171717]">
                Blockchain Identity Verification (Simulated)
              </h3>
              <span className="text-[11px] font-medium text-[#D97706]">Simulated Testnet</span>
            </div>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              No passport, Aadhaar, or raw personal documents are stored on-chain. Only this SHA-256 commitment hash is anchored for tamper-evident QR verification.
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                <div className="text-[11px] text-[#6B7280]">SHA-256 Identity Commitment Hash</div>
                <div className="font-mono text-[11px] text-[#171717] break-all mt-0.5">
                  {identity.commitmentHash}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                <div className="text-[11px] text-[#6B7280]">Simulated Ethereum Registry Tx</div>
                <div className="font-mono text-[11px] text-[#58134B] break-all mt-0.5">
                  {identity.blockchainTxHash}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Open Authorized QR Verification Page */}
        <button
          type="button"
          onClick={() => openPublicVerify(identity.touristIdCode)}
          className="w-full h-12 rounded-[14px] bg-white border border-[#E5E7EB] hover:border-[#58134B] text-[#58134B] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          Open Authorized QR Verification Page
        </button>
      </div>
    </div>
  );
};
