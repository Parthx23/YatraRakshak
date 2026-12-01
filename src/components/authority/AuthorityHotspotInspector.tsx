import React from 'react';
import { ArrowUpRight, Crosshair, Flame, ShieldCheck, X } from 'lucide-react';
import { IncidentRecord } from '../../types/yatra';
import { HOTSPOT_TIER_COLORS, IncidentHotspotCluster } from '../../utils/hotspotClustering';

interface AuthorityHotspotInspectorProps {
  clusters: IncidentHotspotCluster[];
  selectedCluster: IncidentHotspotCluster | null;
  hotspotLayerEnabled: boolean;
  onSelectCluster: (cluster: IncidentHotspotCluster | null) => void;
  onFocusCluster: (cluster: IncidentHotspotCluster) => void;
  onQuickUpdateIncident: (
    incident: IncidentRecord,
    nextStatus: 'acknowledged' | 'assistance_dispatched' | 'resolved'
  ) => void;
  onManageAllIncidents: () => void;
}

export const AuthorityHotspotInspector: React.FC<AuthorityHotspotInspectorProps> = ({
  clusters,
  selectedCluster,
  hotspotLayerEnabled,
  onSelectCluster,
  onFocusCluster,
  onQuickUpdateIncident,
  onManageAllIncidents,
}) => {
  if (!hotspotLayerEnabled) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#171717] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#58134B]" />
            D3 Hotspot Clusters
          </h3>
        </div>
        <p className="text-xs text-[#6B7280] leading-relaxed">
          The D3 incident clustering overlay is currently paused. Re-enable <span className="font-semibold text-[#171717]">D3 Hotspots</span> in the map toolbar to aggregate high-risk incident clusters in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden flex flex-col">
      <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#171717] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#EF4444] shrink-0" />
            <span className="truncate">
              {selectedCluster ? 'Hotspot Cluster Drill-Down' : 'Real-Time Hotspot Clusters'}
            </span>
          </h3>
          <p className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
            {selectedCluster
              ? `${selectedCluster.totalCount} aggregated incidents · Risk Index ${selectedCluster.riskIndex}/100`
              : `${clusters.length} active spatial cluster${clusters.length === 1 ? '' : 's'} ranked by severity`}
          </p>
        </div>

        {selectedCluster ? (
          <button
            type="button"
            onClick={() => onSelectCluster(null)}
            aria-label="Close cluster drill-down"
            className="w-8 h-8 rounded-lg hover:bg-[#F8F5FA] flex items-center justify-center text-[#6B7280] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onManageAllIncidents}
            className="text-xs font-semibold text-[#58134B] hover:underline whitespace-nowrap shrink-0"
          >
            Incident Queue
          </button>
        )}
      </div>

      {selectedCluster ? (
        <div className="p-4 space-y-3.5">
          {/* Cluster Summary Header */}
          <div className="space-y-1.5 pb-3 border-b border-[#E5E7EB]">
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-semibold text-[#171717] leading-snug">
                {selectedCluster.primaryLocation}
              </div>
              <span
                className="text-sm font-mono font-bold tabular-nums shrink-0"
                style={{ color: HOTSPOT_TIER_COLORS[selectedCluster.riskTier].core }}
              >
                {selectedCluster.riskIndex}/100
              </span>
            </div>

            <div className="text-xs text-[#6B7280] flex items-center gap-1.5 flex-wrap">
              <span
                className="font-semibold"
                style={{ color: HOTSPOT_TIER_COLORS[selectedCluster.riskTier].core }}
              >
                {HOTSPOT_TIER_COLORS[selectedCluster.riskTier].label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedCluster.criticalCount} critical</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedCluster.highCount} high</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{selectedCluster.dominantType}</span>
            </div>

            <div className="flex items-center justify-between pt-1.5 gap-2">
              <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                {selectedCluster.centroid.lat.toFixed(4)}° N, {selectedCluster.centroid.lng.toFixed(4)}° E
              </span>
              <button
                type="button"
                onClick={() => onFocusCluster(selectedCluster)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#58134B] hover:underline whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" />
                Zoom to Cluster
              </button>
            </div>
          </div>

          {/* Constituent Incidents */}
          <div className="space-y-2.5 max-h-[268px] overflow-y-auto pr-0.5">
            {selectedCluster.incidents.map((inc) => (
              <div
                key={inc.id}
                className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-[#58134B] shrink-0">
                      {inc.referenceId}
                    </span>
                    <span className="text-[#6B7280]" aria-hidden="true">·</span>
                    <span
                      className={`font-semibold uppercase text-[10px] shrink-0 ${
                        inc.severity === 'critical'
                          ? 'text-[#DC2626]'
                          : inc.severity === 'high'
                            ? 'text-[#D97706]'
                            : 'text-[#58134B]'
                      }`}
                    >
                      {inc.severity}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] capitalize truncate">
                    {inc.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div>
                  <div className="font-semibold text-[#171717]">{inc.touristName}</div>
                  <div className="text-[11px] text-[#6B7280] truncate">{inc.locationLabel}</div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#6B7280] capitalize">
                    Type: {inc.emergencyType}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {inc.status === 'alert_sent' && (
                      <button
                        type="button"
                        onClick={() => onQuickUpdateIncident(inc, 'acknowledged')}
                        className="px-2.5 py-1 rounded-lg bg-[#58134B] text-white text-[11px] font-semibold hover:bg-[#8B276F] transition-colors whitespace-nowrap"
                      >
                        Acknowledge
                      </button>
                    )}
                    {inc.status === 'acknowledged' && (
                      <button
                        type="button"
                        onClick={() => onQuickUpdateIncident(inc, 'assistance_dispatched')}
                        className="px-2.5 py-1 rounded-lg bg-[#58134B] text-white text-[11px] font-semibold hover:bg-[#8B276F] transition-colors whitespace-nowrap"
                      >
                        Dispatch Unit
                      </button>
                    )}
                    {inc.status === 'assistance_dispatched' && (
                      <button
                        type="button"
                        onClick={() => onQuickUpdateIncident(inc, 'resolved')}
                        className="px-2.5 py-1 rounded-lg border border-[#16A34A]/40 bg-emerald-50 text-[#15803D] text-[11px] font-semibold hover:bg-emerald-100 transition-colors whitespace-nowrap"
                      >
                        Mark Resolved
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onManageAllIncidents}
                      aria-label={`Open ${inc.referenceId} in Incident Management`}
                      className="p-1 rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#171717]"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : clusters.length === 0 ? (
        <div className="p-5">
          <div className="p-4 rounded-xl bg-emerald-50 text-xs text-[#15803D] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            No high-risk incident clusters match the current filter.
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E7EB]/80 max-h-[340px] overflow-y-auto">
          {clusters.map((cluster) => {
            const tier = HOTSPOT_TIER_COLORS[cluster.riskTier];
            return (
              <button
                key={cluster.id}
                type="button"
                onClick={() => {
                  onSelectCluster(cluster);
                  onFocusCluster(cluster);
                }}
                className="w-full px-5 py-3.5 text-left hover:bg-[#F8F5FA] transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: tier.core }}
                    />
                    <span className="text-xs font-semibold text-[#171717] truncate">
                      {cluster.primaryLocation}
                    </span>
                  </div>
                  <div className="mt-1 pl-4 text-[11px] text-[#6B7280] flex items-center gap-1.5 flex-wrap tabular-nums">
                    <span className="font-medium" style={{ color: tier.core }}>
                      {tier.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{cluster.totalCount} incidents</span>
                    <span aria-hidden="true">·</span>
                    <span>{cluster.activeCount} active</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{cluster.dominantType}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className="text-sm font-mono font-bold tabular-nums"
                    style={{ color: tier.core }}
                  >
                    {cluster.riskIndex}
                  </div>
                  <div className="text-[10px] text-[#6B7280]">Risk</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
