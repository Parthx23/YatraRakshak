import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { IncidentStatus } from '../../types/yatra';
import { formatCoords } from '../../utils/geoEngine';

const TIMELINE_STEPS: Array<{ key: IncidentStatus; label: string }> = [
  { key: 'pending_delivery', label: 'Pending delivery' },
  { key: 'alert_sent', label: 'Alert sent' },
  { key: 'acknowledged', label: 'Acknowledged' },
  { key: 'assistance_dispatched', label: 'Assistance dispatched' },
  { key: 'resolved', label: 'Resolved' },
];

export const IncidentTracker: React.FC = () => {
  const {
    incidents,
    incidentUpdates,
    profile,
    firebaseUser,
    setTouristView,
    enterDemoRole,
  } = useYatra();

  const [tab, setTab] = useState<'active' | 'history'>('active');

  const uid = firebaseUser?.uid || profile.userId;
  const userIncidents = useMemo(
    () => incidents.filter((i) => i.userId === uid),
    [incidents, uid]
  );

  const activeList = userIncidents.filter((i) => i.status !== 'resolved');
  const historyList = userIncidents.filter((i) => i.status === 'resolved');
  const displayed = tab === 'active' ? activeList : historyList;

  const statusOrder = (st: IncidentStatus) =>
    TIMELINE_STEPS.findIndex((s) => s.key === st);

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
        <h1 className="text-[16px] font-semibold text-[#171717]">Incident Tracking</h1>
        <div className="w-10" />
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Active vs History Segmented Tabs */}
        <div className="grid grid-cols-2 p-1 bg-white rounded-2xl border border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`py-2.5 text-xs font-semibold rounded-xl transition-colors ${
              tab === 'active' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
            }`}
          >
            Active Incidents ({activeList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`py-2.5 text-xs font-semibold rounded-xl transition-colors ${
              tab === 'history' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
            }`}
          >
            Incident History ({historyList.length})
          </button>
        </div>

        {/* Helpful Authority Sync Testing Tip */}
        {activeList.length > 0 && (
          <div className="rounded-2xl bg-[#58134B]/8 border border-[#58134B]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#58134B] font-medium">
              Test live response sync: switch to the Police Dashboard to acknowledge &amp; dispatch this SOS.
            </span>
            <button
              type="button"
              onClick={() => enterDemoRole('police')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#58134B] text-white font-semibold whitespace-nowrap shrink-0"
            >
              <Building2 className="w-3.5 h-3.5" />
              Open Police Dispatch
            </button>
          </div>
        )}

        {displayed.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center">
            <ShieldAlert className="w-9 h-9 text-[#6B7280]/50 mx-auto" />
            <div className="mt-3 text-sm font-semibold text-[#171717]">
              {tab === 'active' ? 'No active SOS incidents' : 'No resolved incident history yet'}
            </div>
            <p className="text-xs text-[#6B7280] mt-1 max-w-xs mx-auto">
              {tab === 'active'
                ? 'Your travel session is currently clear. If you trigger Emergency SOS, live authority response progress will appear here.'
                : 'Completed incidents and official resolution summaries are archived here.'}
            </p>
            {tab === 'active' && (
              <button
                type="button"
                onClick={() => setTouristView('sos')}
                className="mt-4 px-4 py-2.5 rounded-[14px] bg-[#EF4444] text-white text-xs font-semibold"
              >
                Open Emergency SOS Screen
              </button>
            )}
          </div>
        ) : (
          displayed.map((inc) => {
            const currentIdx = statusOrder(inc.status);
            const updates = incidentUpdates.filter((u) => u.incidentId === inc.id);

            return (
              <div
                key={inc.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                      <span className="font-mono font-bold text-[#58134B]">{inc.referenceId}</span>
                      <span>·</span>
                      <span className="capitalize">{inc.emergencyType} emergency</span>
                      {inc.isDemoMode && (
                        <>
                          <span>·</span>
                          <span>Demo Mode</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-[#171717] mt-1 capitalize">
                      Status: {inc.status.replace(/_/g, ' ')}
                    </h2>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg capitalize ${
                      inc.status === 'resolved'
                        ? 'bg-emerald-50 text-[#16A34A]'
                        : inc.status === 'pending_delivery'
                          ? 'bg-amber-50 text-[#D97706]'
                          : 'bg-red-50 text-[#EF4444]'
                    }`}
                  >
                    {inc.severity}
                  </span>
                </div>

                {/* Location & Responder */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                    <div className="text-[#6B7280] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#58134B]" /> Incident Location
                    </div>
                    <div className="font-semibold text-[#171717] mt-1">{inc.locationLabel}</div>
                    <div className="font-mono text-[11px] text-[#6B7280] tabular-nums mt-0.5">
                      {formatCoords(inc.lat, inc.lng)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB]">
                    <div className="text-[#6B7280] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#58134B]" /> Authority Responder
                    </div>
                    <div className="font-semibold text-[#171717] mt-1">
                      {inc.assignedResponder || 'Awaiting dispatch assignment'}
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                      Updated {new Date(inc.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                {/* 5-Stage Lifecycle Stepper */}
                <div className="pt-2">
                  <div className="text-xs font-semibold text-[#171717] mb-3">Response Progress</div>
                  <div className="space-y-2.5">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step.key} className="flex items-center gap-3 text-xs">
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              reached
                                ? 'bg-[#58134B] text-white'
                                : 'bg-[#F8F5FA] border border-[#E5E7EB] text-[#6B7280]'
                            }`}
                          >
                            {reached ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3 h-3" />}
                          </div>
                          <span className={reached ? 'font-semibold text-[#171717]' : 'text-[#6B7280]'}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Event Log */}
                {updates.length > 0 && (
                  <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                    <div className="text-xs font-semibold text-[#171717]">Status Timeline Log</div>
                    {updates.map((upd) => (
                      <div key={upd.id} className="text-xs bg-[#F8F5FA] rounded-xl p-3">
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                          <span className="font-semibold text-[#58134B]">
                            {upd.updatedByName} ({upd.updatedByRole})
                          </span>
                          <span className="tabular-nums">
                            {new Date(upd.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-[#171717] mt-1">{upd.note}</p>
                      </div>
                    ))}
                  </div>
                )}

                {inc.resolutionNotes && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#15803D]">
                    <strong>Resolution Summary:</strong> {inc.resolutionNotes}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
