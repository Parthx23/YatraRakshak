import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, QrCode, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
  defaultTarget?: 'tourist' | 'field_mobile';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  defaultTarget = 'tourist',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [appTarget, setAppTarget] = useState<'tourist' | 'field_mobile'>(defaultTarget);
  const [copied, setCopied] = useState(false);

  const mobileLaunchUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/?app=${appTarget}`;
  }, [appTarget]);

  if (isInstalled) {
    return null;
  }

  const handleOpen = () => {
    setPlatformTab(isIOS ? 'ios' : 'android');
    setShowModal(true);
  };

  const handleNativeInstall = async () => {
    const accepted = await install();
    if (accepted) {
      setShowModal(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(mobileLaunchUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#58134B]/25 bg-white px-3 py-2 text-xs font-semibold text-[#58134B] hover:bg-[#F8F5FA] transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Get Mobile App
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#58134B] text-white hover:bg-[#8B276F] transition-colors"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold">Install YatraRakshak Mobile App</div>
              <div className="text-xs text-white/80">
                Scan QR on your phone or add to Home Screen for offline GPS &amp; SOS
              </div>
            </div>
          </div>
          <Download className="w-5 h-5 shrink-0" />
        </button>
      )}

      {showModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 backdrop-blur-[1px] p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#E5E7EB] space-y-4 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#171717]">
                  Install YatraRakshak Mobile App
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Standalone installable PWA for Android &amp; iOS with offline map cache and home-screen SOS shortcuts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-9 h-9 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280] shrink-0"
                aria-label="Close mobile install modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct One-Click Native Install if browser supports beforeinstallprompt */}
            {isInstallable && (
              <button
                type="button"
                onClick={() => void handleNativeInstall()}
                className="w-full h-12 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                Install Directly on This Device
              </button>
            )}

            {/* Scan QR Code to Open Mobile App on Smartphone */}
            <div className="rounded-2xl bg-[#F8F5FA] border border-[#E5E7EB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-[#58134B]" />
                  Scan with Phone Camera
                </span>
                <div className="inline-flex p-0.5 rounded-lg bg-white border border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() => setAppTarget('tourist')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      appTarget === 'tourist' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
                    }`}
                  >
                    Tourist App
                  </button>
                  <button
                    type="button"
                    onClick={() => setAppTarget('field_mobile')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      appTarget === 'field_mobile' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
                    }`}
                  >
                    Field Officer
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-white rounded-2xl border border-[#E5E7EB] shrink-0">
                  <QRCodeSVG
                    value={mobileLaunchUrl || 'https://yatrarakshak.app'}
                    size={104}
                    level="M"
                    fgColor="#171717"
                  />
                </div>
                <div className="space-y-2 min-w-0 flex-1">
                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    Opens the{' '}
                    <strong className="text-[#171717]">
                      {appTarget === 'tourist' ? 'Tourist Safety Mobile App' : 'Authority Field Hotspot App'}
                    </strong>{' '}
                    directly on your smartphone.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#58134B] hover:bg-[#58134B]/5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Link Copied' : 'Copy Mobile Link'}
                  </button>
                </div>
              </div>
            </div>

            {/* Android vs iOS Home Screen Steps */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setPlatformTab('android')}
                  className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                    platformTab === 'android' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                  }`}
                >
                  Android (Chrome)
                </button>
                <button
                  type="button"
                  onClick={() => setPlatformTab('ios')}
                  className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                    platformTab === 'ios' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                  }`}
                >
                  iPhone / iPad (Safari)
                </button>
              </div>

              {platformTab === 'android' ? (
                <ol className="text-xs text-[#6B7280] space-y-1.5 list-decimal list-inside leading-relaxed px-1">
                  <li>Open the link in <strong className="text-[#171717]">Google Chrome</strong> on Android.</li>
                  <li>Tap the top-right <strong className="text-[#171717]">⋮ Menu</strong> and select <strong className="text-[#171717]">Add to Home screen</strong> or <strong className="text-[#171717]">Install app</strong>.</li>
                  <li>Launch YatraRakshak from your home screen in full-screen standalone mode with offline SOS support.</li>
                </ol>
              ) : (
                <ol className="text-xs text-[#6B7280] space-y-1.5 list-decimal list-inside leading-relaxed px-1">
                  <li>Open the link in <strong className="text-[#171717]">Safari</strong> on iPhone or iPad.</li>
                  <li>Tap the <strong className="text-[#171717]">Share</strong> icon in Safari&apos;s bottom toolbar.</li>
                  <li>Scroll down and tap <strong className="text-[#171717]">Add to Home Screen</strong>, then tap <strong className="text-[#171717]">Add</strong>.</li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="w-full h-11 rounded-[14px] border border-[#E5E7EB] text-[#171717] text-xs font-semibold hover:bg-[#F8F5FA] transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
