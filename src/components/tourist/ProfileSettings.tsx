import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Building2,
  ChevronRight,
  Globe,
  HelpCircle,
  Lock,
  LogOut,
  Plus,
  Shield,
  Trash2,
  User,
  Watch,
  WifiOff,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { PWAInstallButton } from '../common/PWAInstallButton';

type ProfileSection =
  | 'main'
  | 'edit_profile'
  | 'trip'
  | 'contacts'
  | 'privacy'
  | 'help';

export const ProfileSettings: React.FC = () => {
  const {
    profile,
    identity,
    trip,
    contacts,
    language,
    setLanguage,
    updateProfile,
    addContact,
    removeContact,
    setTouristView,
    enterDemoRole,
    logout,
    isDemoMode,
    firebaseUser,
    signInWithGoogle,
    showToast,
  } = useYatra();

  const [section, setSection] = useState<ProfileSection>('main');
  const [fullName, setFullName] = useState(profile.fullName);
  const [nationality, setNationality] = useState(profile.nationality);
  const [phone, setPhone] = useState(profile.phone);
  const [bloodGroup, setBloodGroup] = useState(profile.bloodGroup);
  const [medicalNotes, setMedicalNotes] = useState(profile.medicalNotes);
  const [retentionDays, setRetentionDays] = useState(profile.dataRetentionDays);

  const [newContactName, setNewContactName] = useState('');
  const [newContactRel, setNewContactRel] = useState('Family');
  const [newContactPhone, setNewContactPhone] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      fullName,
      nationality,
      phone,
      bloodGroup,
      medicalNotes,
    });
    setSection('main');
  };

  const handleSavePrivacy = async () => {
    await updateProfile({ dataRetentionDays: retentionDays });
    setSection('main');
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    await addContact({
      name: newContactName,
      relation: newContactRel,
      phone: newContactPhone,
    });
    setNewContactName('');
    setNewContactPhone('');
  };

  return (
    <div className="min-h-full bg-[#F8F5FA] pb-24 lg:pb-10">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (section === 'main' ? setTouristView('home') : setSection('main'))}
          aria-label="Back"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">
          {section === 'main'
            ? 'Profile & Settings'
            : section === 'edit_profile'
              ? 'Edit Profile'
              : section === 'trip'
                ? 'Trip Details'
                : section === 'contacts'
                  ? 'Emergency Contacts'
                  : section === 'privacy'
                    ? 'Privacy & Data Retention'
                    : 'Help & Support'}
        </h1>
        <div className="w-10" />
      </header>

      <div className="max-w-xl mx-auto px-4 pt-5 space-y-4">
        {section === 'main' && (
          <>
            {/* Profile Summary Card */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex items-center gap-4">
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-[#E5E7EB] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-[#171717] truncate">{profile.fullName}</h2>
                <div className="text-xs text-[#6B7280] font-mono">
                  {identity.touristIdCode} · {profile.nationality}
                </div>
                <div className="text-[11px] text-[#58134B] mt-1 font-medium">
                  {firebaseUser ? `Signed in (${firebaseUser.email})` : isDemoMode ? 'Demo Mode Session' : 'Active Traveller'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSection('edit_profile')}
                className="px-3 py-1.5 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#58134B] hover:bg-[#F8F5FA]"
              >
                Edit
              </button>
            </div>

            {!firebaseUser && (
              <button
                type="button"
                onClick={() => void signInWithGoogle('tourist')}
                className="w-full py-3 px-4 rounded-2xl bg-white border border-[#58134B]/30 text-xs font-semibold text-[#58134B] hover:bg-[#58134B]/5 transition-colors"
              >
                Connect Google Account for Live Cloud Firestore Sync
              </button>
            )}

            <PWAInstallButton variant="card" />

            {/* Language Switcher */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F8F5FA] text-[#58134B] flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#171717]">App Language</div>
                  <div className="text-xs text-[#6B7280]">English &amp; Hindi supported</div>
                </div>
              </div>
              <div className="inline-flex bg-[#F8F5FA] p-1 rounded-xl border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('en');
                    showToast('Language switched to English');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    language === 'en' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('hi');
                    showToast('भाषा हिन्दी में बदली गई');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    language === 'hi' ? 'bg-white text-[#58134B] shadow-xs' : 'text-[#6B7280]'
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            {/* Settings Navigation List */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]/70 overflow-hidden">
              {[
                { label: 'Trip Details', sub: `${trip.destination} (${trip.startDate})`, icon: User, action: () => setSection('trip') },
                { label: 'Emergency Contacts', sub: `${contacts.length} configured contacts`, icon: Shield, action: () => setSection('contacts') },
                { label: 'Offline Safety Mode', sub: 'Cached geo-fences & queued SOS', icon: WifiOff, action: () => setTouristView('offline_mode') },
                { label: 'IoT Smart Band (Optional)', sub: 'Simulated BLE band & wrist SOS', icon: Watch, action: () => setTouristView('iot_band') },
                { label: 'Privacy & Data Retention', sub: `Location consent · ${profile.dataRetentionDays}-day retention`, icon: Lock, action: () => setSection('privacy') },
                { label: 'Notification Preferences', sub: profile.notificationsEnabled ? 'Geo-fence & SOS alerts enabled' : 'Alerts muted', icon: Bell, action: () => void updateProfile({ notificationsEnabled: !profile.notificationsEnabled }) },
                { label: 'Help & Support', sub: 'Helplines 112 / 1363 & AI Assistant', icon: HelpCircle, action: () => setSection('help') },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.label}
                    type="button"
                    onClick={row.action}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F8F5FA]/70 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#F8F5FA] text-[#58134B] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#171717]">{row.label}</div>
                        <div className="text-xs text-[#6B7280] truncate">{row.sub}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                  </button>
                );
              })}
            </div>

            {/* Switch Role & Logout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => enterDemoRole('police')}
                className="h-11 rounded-[14px] border border-[#58134B]/30 bg-white hover:bg-[#58134B]/5 text-xs font-semibold text-[#58134B] flex items-center justify-center gap-2"
              >
                <Building2 className="w-4 h-4" />
                Switch to Authority Dashboard
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="h-11 rounded-[14px] border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-[#EF4444] flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout / Role Portal
              </button>
            </div>
          </>
        )}

        {section === 'edit_profile' && (
          <form onSubmit={(e) => void handleSaveProfile(e)} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">Nationality</label>
                <input value={nationality} onChange={(e) => setNationality(e.target.value)} className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280] mb-1">Blood Group</label>
                <input value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Mobile Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">Medical Notes (Optional)</label>
              <textarea rows={2} value={medicalNotes} onChange={(e) => setMedicalNotes(e.target.value)} className="w-full p-3 rounded-[14px] border border-[#E5E7EB] text-sm" />
            </div>
            <button type="submit" className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold">
              Save Profile Changes
            </button>
          </form>
        )}

        {section === 'trip' && (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Destination</span>
              <span className="font-semibold text-[#171717]">{trip.destination}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Region</span>
              <span className="font-semibold text-[#171717]">{trip.region}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Dates</span>
              <span className="font-semibold text-[#171717] tabular-nums">{trip.startDate} to {trip.endDate}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6B7280]">Accommodation</span>
              <span className="font-semibold text-[#171717]">{trip.accommodation}</span>
            </div>
            <button
              type="button"
              onClick={() => setTouristView('onboarding')}
              className="mt-3 w-full h-11 rounded-[14px] bg-[#58134B] text-white text-xs font-semibold"
            >
              Register a New Trip &amp; Re-Issue Tourist ID
            </button>
          </div>
        )}

        {section === 'contacts' && (
          <div className="space-y-4">
            <form onSubmit={(e) => void handleAddContact(e)} className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3">
              <div className="text-sm font-semibold text-[#171717]">Add Emergency Contact</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input value={newContactName} onChange={(e) => setNewContactName(e.target.value)} placeholder="Name" className="h-10 px-3 rounded-xl border border-[#E5E7EB] text-xs" required />
                <input value={newContactRel} onChange={(e) => setNewContactRel(e.target.value)} placeholder="Relation" className="h-10 px-3 rounded-xl border border-[#E5E7EB] text-xs" />
                <input value={newContactPhone} onChange={(e) => setNewContactPhone(e.target.value)} placeholder="Phone" className="h-10 px-3 rounded-xl border border-[#E5E7EB] text-xs" required />
              </div>
              <button type="submit" className="h-10 px-4 rounded-xl bg-[#58134B] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add Contact
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]/70">
              {contacts.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[#171717]">{c.name}</div>
                    <div className="text-xs text-[#6B7280]">{c.relation} · <span className="font-mono">{c.phone}</span></div>
                  </div>
                  {!c.isOfficial && (
                    <button
                      type="button"
                      onClick={() => void removeContact(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="w-9 h-9 rounded-xl hover:bg-red-50 text-[#EF4444] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'privacy' && (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <label className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#171717]">Location Monitoring Consent</div>
                <div className="text-xs text-[#6B7280]">Required only for geo-fencing and authorized live links.</div>
              </div>
              <input
                type="checkbox"
                checked={profile.locationConsent}
                onChange={(e) => void updateProfile({ locationConsent: e.target.checked })}
                className="accent-[#58134B] w-4 h-4 mt-1"
              />
            </label>
            <div>
              <label className="block text-sm font-semibold text-[#171717] mb-1">
                Location History Data Retention ({retentionDays} days)
              </label>
              <input
                type="range"
                min={7}
                max={90}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="w-full accent-[#58134B]"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSavePrivacy()}
              className="w-full h-11 rounded-[14px] bg-[#58134B] text-white text-sm font-semibold"
            >
              Save Privacy Controls
            </button>
          </div>
        )}

        {section === 'help' && (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3 text-sm">
            <h3 className="font-semibold text-[#171717]">Official India Tourist &amp; Emergency Helplines</h3>
            <div className="space-y-2 text-xs text-[#6B7280]">
              <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
                <span>National Emergency Response (Police / Fire / Med)</span>
                <span className="font-mono font-bold text-[#EF4444]">112</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
                <span>Ministry of Tourism 24x7 Multilingual Helpline</span>
                <span className="font-mono font-bold text-[#58134B]">1363 / 1800-11-1363</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Women Safety Helpline</span>
                <span className="font-mono font-bold text-[#58134B]">1091</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTouristView('ai_assistant')}
              className="w-full h-11 rounded-[14px] bg-[#58134B] text-white text-xs font-semibold"
            >
              Ask AI Safety Assistant
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
