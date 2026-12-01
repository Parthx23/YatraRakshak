import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Plus,
  Radio,
  Shield,
  Square,
  Users,
  X,
} from 'lucide-react';
import { SafetyMap } from '../map/SafetyMap';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';
import { INDIAN_DESTINATIONS } from '../../data/demoSeed';

const DURATION_OPTIONS = [
  { label: '15 minutes', value: 15 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
  { label: 'Until manually stopped', value: 0 },
];

export const ShareLiveLocation: React.FC = () => {
  const {
    language,
    currentLocation,
    currentCity,
    geoFences,
    contacts,
    addContact,
    activeShareSession,
    startLocationSharing,
    stopLocationSharing,
    openPublicShare,
    setTouristView,
    showToast,
  } = useYatra();

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    contacts.slice(0, 3).map((c) => c.id)
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [consentChecked, setConsentChecked] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('Family');
  const [newPhone, setNewPhone] = useState('');
  const [remainingText, setRemainingText] = useState('');

  const cityPreset =
    INDIAN_DESTINATIONS.find((c) => c.name.toLowerCase() === currentCity.toLowerCase()) ||
    INDIAN_DESTINATIONS[0];

  useEffect(() => {
    if (!activeShareSession) {
      setRemainingText('');
      return;
    }
    const updateTimer = () => {
      const diffMs = new Date(activeShareSession.expiresAt).getTime() - Date.now();
      if (diffMs <= 0) {
        setRemainingText('Expired');
        return;
      }
      const mins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      setRemainingText(`${mins}m ${String(secs).padStart(2, '0')}s remaining`);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [activeShareSession]);

  const toggleContact = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartOrStop = async () => {
    if (activeShareSession) {
      await stopLocationSharing();
      return;
    }
    if (!consentChecked) {
      showToast('Please confirm consent to share your live GPS location.');
      return;
    }
    if (selectedIds.length === 0) {
      showToast('Select at least one emergency contact or helpline.');
      return;
    }
    await startLocationSharing(selectedIds, durationMinutes);
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    await addContact({ name: newName, relation: newRelation, phone: newPhone });
    setNewName('');
    setNewPhone('');
    setShowAddModal(false);
  };

  const shareUrl = activeShareSession
    ? `${window.location.origin}/share/${activeShareSession.shareToken}`
    : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Secure expiring share link copied.');
    } catch {
      showToast(shareUrl);
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-[#F8F5FA] pb-20 lg:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">
          {t(language, 'shareLiveLocation')}
        </h1>
        <div className="w-10" />
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Top / Left Interactive Map */}
        <div className="h-[240px] sm:h-[290px] lg:h-auto lg:flex-1 relative">
          <SafetyMap
            center={currentLocation}
            userLocation={currentLocation}
            zones={geoFences}
            landmarkLabel={cityPreset.landmark}
            showControls={true}
            className="w-full h-full"
          />
          {activeShareSession && (
            <div className="absolute top-3 left-3 z-[400] bg-[#58134B] text-white px-3 py-1.5 rounded-xl shadow-md flex items-center gap-2 text-xs font-medium">
              <Radio className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Live · {activeShareSession.durationMinutes === 0 ? 'Manual stop' : remainingText}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Sheet / Right Panel */}
        <div className="bg-white rounded-t-3xl lg:rounded-none -mt-4 lg:mt-0 relative z-20 lg:w-[440px] lg:border-l lg:border-[#E5E7EB] p-5 shadow-lg lg:shadow-none flex flex-col justify-between">
          <div className="space-y-5">
            {/* Share With Header */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-semibold text-[#171717]">
                  {t(language, 'shareWith')}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#58134B] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              <div className="divide-y divide-[#E5E7EB]/70">
                {contacts.map((contact) => {
                  const checked = selectedIds.includes(contact.id);
                  return (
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
                          <div className="text-xs text-[#6B7280] truncate">
                            {contact.relation} · {contact.phone}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleContact(contact.id)}
                        className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                          checked
                            ? 'bg-[#58134B] border-[#58134B] text-white'
                            : 'bg-white border-[#D1D5DB]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </button>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Sharing Duration Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-[#171717] mb-2">
                {t(language, 'sharingDuration')}
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={durationMinutes}
                  disabled={Boolean(activeShareSession)}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full h-12 pl-10 pr-4 rounded-[14px] border border-[#E5E7EB] bg-white text-sm font-medium text-[#171717] focus:outline-none focus:border-[#58134B] disabled:opacity-60"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Explicit Consent Checkbox */}
            {!activeShareSession && (
              <label className="flex items-start gap-2.5 text-xs text-[#6B7280] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 accent-[#58134B] w-4 h-4"
                />
                <span>
                  I authorize selected contacts to view my live GPS link until expiration or manual revocation.
                </span>
              </label>
            )}

            {/* Active Secure Expiring Share Link Card */}
            {activeShareSession && (
              <div className="p-3.5 rounded-2xl bg-[#F8F5FA] border border-[#58134B]/20 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#58134B]">Expiring Share Link Active</span>
                  <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                    {remainingText}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#171717] truncate bg-white px-3 py-2 rounded-xl border border-[#E5E7EB]">
                  {shareUrl}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="flex-1 h-9 rounded-xl border border-[#E5E7EB] bg-white text-xs font-medium text-[#171717] hover:bg-[#F8F5FA] flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicShare(activeShareSession.shareToken)}
                    className="flex-1 h-9 rounded-xl bg-[#58134B]/10 text-xs font-semibold text-[#58134B] hover:bg-[#58134B]/15 flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Preview Contact View
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Start / Stop CTA */}
          <button
            type="button"
            onClick={() => void handleStartOrStop()}
            className={`mt-6 w-full h-[52px] rounded-[14px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
              activeShareSession
                ? 'bg-[#58134B] hover:bg-[#8B276F] text-white'
                : 'bg-[#58134B] hover:bg-[#8B276F] text-white'
            }`}
          >
            {activeShareSession ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                {t(language, 'stopSharing')}
              </>
            ) : (
              <>
                <Radio className="w-4 h-4" />
                {t(language, 'startSharing')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Add Contact Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleAddContact(e)}
            className="w-full max-w-sm bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#171717]">Add Emergency Contact</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Contact Name</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Relation</label>
              <input
                value={newRelation}
                onChange={(e) => setNewRelation(e.target.value)}
                placeholder="Family / Companion"
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Phone Number</label>
              <input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold"
            >
              Save Contact
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
