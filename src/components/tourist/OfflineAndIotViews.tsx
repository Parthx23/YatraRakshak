import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Bluetooth,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Siren,
  Watch,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';

export const OfflineSafetyModeScreen: React.FC = () => {
  const {
    browserOnline,
    simulatedOffline,
    isEffectivelyOffline,
    setSimulatedOffline,
    geoFences,
    offlineQueuedIncidents,
    lastOfflineCacheSync,
    syncOfflineQueueNow,
    safetyScore,
    setTouristView,
  } = useYatra();

  return (
    <div className="min-h-full bg-[#F8F5FA] pb-24 lg:pb-10">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">Offline Safety Mode</h1>
        <div className="w-10" />
      </header>

      <div className="max-w-xl mx-auto px-4 pt-5 space-y-4">
        {/* Connectivity Status Card */}
        <div
          className={`rounded-2xl border p-5 ${
            isEffectivelyOffline
              ? 'bg-amber-50 border-amber-200'
              : 'bg-white border-[#E5E7EB]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                  isEffectivelyOffline
                    ? 'bg-amber-100 text-[#D97706]'
                    : 'bg-emerald-50 text-[#16A34A]'
                }`}
              >
                {isEffectivelyOffline ? <WifiOff className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#171717]">
                  {isEffectivelyOffline ? 'Offline Safety Mode Active' : 'Online · Cloud Sync Active'}
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                  Browser: {browserOnline ? 'Connected' : 'Disconnected'} · Last sync:{' '}
                  {new Date(lastOfflineCacheSync).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between gap-3">
            <div className="text-xs text-[#6B7280]">
              Test Offline Behavior (simulates zero cellular data)
            </div>
            <button
              type="button"
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                simulatedOffline
                  ? 'bg-[#D97706] text-white'
                  : 'bg-[#F8F5FA] border border-[#E5E7EB] text-[#171717]'
              }`}
            >
              {simulatedOffline ? 'Reconnect Now' : 'Simulate Offline'}
            </button>
          </div>
        </div>

        {/* Queued Emergency SOS Requests */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#171717]">
              Queued Offline Emergency Requests ({offlineQueuedIncidents.length})
            </h3>
            {offlineQueuedIncidents.length > 0 && !isEffectivelyOffline && (
              <button
                type="button"
                onClick={() => void syncOfflineQueueNow()}
                className="text-xs font-semibold text-[#58134B] inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync Now
              </button>
            )}
          </div>

          {offlineQueuedIncidents.length === 0 ? (
            <p className="text-xs text-[#6B7280]">
              No pending emergency requests queued. If SOS is triggered while offline, it is securely stored here and marked clearly as NOT yet delivered until connectivity returns.
            </p>
          ) : (
            <div className="space-y-2">
              {offlineQueuedIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-[#B45309]">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {inc.referenceId} · NOT YET DELIVERED
                    </span>
                    <span className="capitalize">{inc.emergencyType}</span>
                  </div>
                  <div className="text-[#6B7280]">{inc.locationLabel}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cached Geo-Fences Available Offline */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#171717] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#58134B]" />
              Locally Cached Geo-Fences ({geoFences.length})
            </h3>
            <span className="text-xs font-medium text-[#16A34A] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready offline
            </span>
          </div>
          <p className="text-xs text-[#6B7280]">
            Local point-in-polygon and circular boundary checks continue running using device GPS even without internet access. Current local status:{' '}
            <strong className="text-[#171717]">{safetyScore.zoneName}</strong>.
          </p>
          <div className="divide-y divide-[#E5E7EB]/60 max-h-56 overflow-y-auto">
            {geoFences.slice(0, 6).map((z) => (
              <div key={z.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-[#171717]">{z.name}</div>
                  <div className="text-[#6B7280]">{z.city} · {z.geometryType}</div>
                </div>
                <span
                  className={`font-semibold capitalize ${
                    z.riskCategory === 'danger'
                      ? 'text-[#EF4444]'
                      : z.riskCategory === 'warning'
                        ? 'text-[#D97706]'
                        : 'text-[#16A34A]'
                  }`}
                >
                  {z.riskCategory}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const IoTSmartBandScreen: React.FC = () => {
  const { iotBand, toggleIotPairing, simulateIotSosButton, setTouristView } = useYatra();

  return (
    <div className="min-h-full bg-[#F8F5FA] pb-24 lg:pb-10">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">IoT Smart Band</h1>
        <div className="w-10" />
      </header>

      <div className="max-w-xl mx-auto px-4 pt-5 space-y-4">
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-[#92400E]">
          Simulated IoT Hardware Interface — uses simulated BLE device telemetry until physical smart band hardware is paired.
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#58134B]/10 text-[#58134B] flex items-center justify-center">
                <Watch className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#171717]">{iotBand.deviceName}</h2>
                <div className="text-xs font-mono text-[#6B7280]">{iotBand.deviceId}</div>
              </div>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                iotBand.connected ? 'bg-emerald-50 text-[#16A34A]' : 'bg-gray-100 text-[#6B7280]'
              }`}
            >
              {iotBand.connected ? 'Connected' : 'Unpaired'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
              <BatteryCharging className="w-4 h-4 text-[#16A34A] mx-auto" />
              <div className="text-base font-bold text-[#171717] mt-1 tabular-nums">
                {iotBand.batteryPercent}%
              </div>
              <div className="text-[11px] text-[#6B7280]">Battery</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
              <Activity className="w-4 h-4 text-[#58134B] mx-auto" />
              <div className="text-base font-bold text-[#171717] mt-1 tabular-nums">
                {iotBand.paired ? `${iotBand.heartRateBpm} bpm` : '--'}
              </div>
              <div className="text-[11px] text-[#6B7280]">Activity</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
              <Siren className="w-4 h-4 text-[#EF4444] mx-auto" />
              <div className="text-sm font-bold text-[#171717] mt-1 capitalize">
                {iotBand.emergencyButtonStatus}
              </div>
              <div className="text-[11px] text-[#6B7280]">SOS Button</div>
            </div>
          </div>

          <div className="text-xs text-[#6B7280] tabular-nums">
            Last synchronized activity:{' '}
            {new Date(iotBand.lastSyncedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleIotPairing}
              className="h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Bluetooth className="w-4 h-4" />
              {iotBand.paired ? 'Disconnect Band' : 'Pair Smart Band'}
            </button>
            <button
              type="button"
              disabled={!iotBand.paired}
              onClick={() => void simulateIotSosButton()}
              className="h-11 rounded-[14px] bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Siren className="w-4 h-4" />
              Test Hardware SOS Press
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
