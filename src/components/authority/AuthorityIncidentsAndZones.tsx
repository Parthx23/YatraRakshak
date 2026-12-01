import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Plus,
  Siren,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { SafetyMap } from '../map/SafetyMap';
import { IncidentStatus, LatLngPoint, RiskLevel } from '../../types/yatra';
import { INDIAN_DESTINATIONS } from '../../data/demoSeed';
import { formatCoords } from '../../utils/geoEngine';

export const AuthorityIncidentsPanel: React.FC = () => {
  const { incidents, incidentUpdates, updateIncidentByAuthority } = useYatra();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved'>('active');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(incidents[0]?.id || '');
  const [responderInput, setResponderInput] = useState('Unit MP-09 · Rapid Tourist Patrol');
  const [noteInput, setNoteInput] = useState('');

  const filtered = useMemo(() => {
    if (statusFilter === 'active') return incidents.filter((i) => i.status !== 'resolved');
    if (statusFilter === 'resolved') return incidents.filter((i) => i.status === 'resolved');
    return incidents;
  }, [incidents, statusFilter]);

  const selected =
    incidents.find((i) => i.id === selectedIncidentId) || filtered[0] || incidents[0] || null;

  const selectedUpdates = useMemo(
    () => (selected ? incidentUpdates.filter((u) => u.incidentId === selected.id) : []),
    [incidentUpdates, selected]
  );

  const handleAction = async (nextStatus: IncidentStatus, defaultNote: string) => {
    if (!selected) return;
    await updateIncidentByAuthority(
      selected.id,
      nextStatus,
      noteInput.trim() || defaultNote,
      responderInput.trim() || selected.assignedResponder
    );
    setNoteInput('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#171717]">Incident Management &amp; Dispatch</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            All acknowledgments, responder assignments, and resolutions sync immediately to the Tourist App.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-[#E5E7EB] self-start">
          {(['active', 'resolved', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === tab ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Incident Queue List */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]/70 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280]">
              No incidents match this filter.
            </div>
          ) : (
            filtered.map((inc) => {
              const isSelected = selected?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => setSelectedIncidentId(inc.id)}
                  className={`w-full p-4 text-left transition-colors ${
                    isSelected ? 'bg-[#58134B]/[0.06]' : 'hover:bg-[#F8F5FA]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#58134B]">
                        {inc.referenceId}
                      </span>
                      <span className="text-xs text-[#6B7280] capitalize">
                        · {inc.emergencyType}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded-md ${
                        inc.status === 'resolved'
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : inc.severity === 'critical'
                            ? 'bg-red-50 text-[#EF4444]'
                            : 'bg-amber-50 text-[#D97706]'
                      }`}
                    >
                      {inc.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#171717] mt-1">
                    {inc.touristName}{' '}
                    <span className="font-mono text-xs font-normal text-[#6B7280]">
                      ({inc.touristIdCode})
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280] mt-0.5 truncate">{inc.locationLabel}</div>
                  <div className="text-[11px] text-[#6B7280] mt-1.5 tabular-nums">
                    {new Date(inc.createdAt).toLocaleString()}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Incident Command Detail */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                    <Siren className="w-4 h-4 text-[#EF4444]" />
                    <span className="font-mono font-bold text-[#171717]">{selected.referenceId}</span>
                    <span>·</span>
                    <span className="capitalize">{selected.severity} severity</span>
                    {selected.isDemoMode && <span>· Demo Simulation</span>}
                  </div>
                  <h3 className="text-lg font-bold text-[#171717] mt-1">
                    {selected.touristName} — {selected.emergencyType.toUpperCase()} SOS
                  </h3>
                  <div className="text-xs text-[#6B7280] mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#58134B]" />
                    <span>{selected.locationLabel}</span>
                    <span className="font-mono tabular-nums">
                      ({formatCoords(selected.lat, selected.lng)})
                    </span>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-lg capitalize ${
                    selected.status === 'resolved'
                      ? 'bg-emerald-50 text-[#16A34A]'
                      : 'bg-red-50 text-[#EF4444]'
                  }`}
                >
                  {selected.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Dispatch Controls */}
              {selected.status !== 'resolved' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#6B7280] mb-1">
                        Assign Field Responder / Patrol Unit
                      </label>
                      <input
                        value={responderInput}
                        onChange={(e) => setResponderInput(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#E5E7EB] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#6B7280] mb-1">
                        Response Note / Resolution Update
                      </label>
                      <input
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Optional message sent to tourist tracker..."
                        className="w-full h-10 px-3 rounded-xl border border-[#E5E7EB] text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleAction(
                          'acknowledged',
                          'Emergency SOS acknowledged by Police Control Room.'
                        )
                      }
                      className="px-4 py-2.5 rounded-[12px] bg-[#58134B] hover:bg-[#8B276F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Acknowledge SOS
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleAction(
                          'assistance_dispatched',
                          `${responderInput} dispatched to tourist GPS coordinates.`
                        )
                      }
                      className="px-4 py-2.5 rounded-[12px] bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Dispatch Assistance
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleAction(
                          'resolved',
                          'Field patrol confirmed tourist safety and closed incident.'
                        )
                      }
                      className="px-4 py-2.5 rounded-[12px] bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#15803D]">
                  <strong>Resolved:</strong> {selected.resolutionNotes || 'Incident closed.'}
                </div>
              )}

              {/* Timeline */}
              <div>
                <div className="text-xs font-semibold text-[#171717] mb-2">
                  Incident Synchronization Timeline
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {selectedUpdates.map((u) => (
                    <div key={u.id} className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] text-xs">
                      <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                        <span className="font-semibold text-[#58134B]">
                          {u.updatedByName} ({u.updatedByRole}) · {u.status.replace(/_/g, ' ')}
                        </span>
                        <span className="tabular-nums">
                          {new Date(u.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[#171717] mt-1">{u.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-[#6B7280]">
              Select an incident from the queue to dispatch assistance.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const AuthorityGeoFencesPanel: React.FC = () => {
  const { geoFences, addGeoFence, deleteGeoFence, toggleGeoFenceActive, alerts } = useYatra();

  const [selectedCity, setSelectedCity] = useState(INDIAN_DESTINATIONS[0]);
  const [drawMode, setDrawMode] = useState<'circle' | 'polygon'>('circle');
  const [name, setName] = useState('');
  const [riskCategory, setRiskCategory] = useState<RiskLevel>('warning');
  const [radiusMeters, setRadiusMeters] = useState(350);
  const [isOfficial, setIsOfficial] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [draftCenter, setDraftCenter] = useState<LatLngPoint>({
    lat: INDIAN_DESTINATIONS[0].lat + 0.002,
    lng: INDIAN_DESTINATIONS[0].lng + 0.002,
  });
  const [draftPolygon, setDraftPolygon] = useState<LatLngPoint[]>([]);

  const handleMapClick = (pt: LatLngPoint) => {
    if (drawMode === 'circle') {
      setDraftCenter(pt);
    } else {
      setDraftPolygon((prev) => [...prev, pt]);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (drawMode === 'polygon' && draftPolygon.length < 3) return;

    const polyCenter =
      drawMode === 'polygon'
        ? {
            lat: draftPolygon.reduce((s, p) => s + p.lat, 0) / draftPolygon.length,
            lng: draftPolygon.reduce((s, p) => s + p.lng, 0) / draftPolygon.length,
          }
        : draftCenter;

    await addGeoFence({
      name: name.trim(),
      city: selectedCity.name,
      geometryType: drawMode,
      riskCategory,
      centerLat: polyCenter.lat,
      centerLng: polyCenter.lng,
      radiusMeters: drawMode === 'circle' ? radiusMeters : undefined,
      polygonPoints: drawMode === 'polygon' ? draftPolygon : undefined,
      safetyInstructions:
        instructions.trim() ||
        'Follow local tourism police guidance and stay on designated paths.',
      isOfficial,
      active: true,
    });

    setName('');
    setInstructions('');
    setDraftPolygon([]);
  };

  const zoneEvents = alerts.filter((a) => a.category === 'geofence');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#171717]">Geo-Fencing Management</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Click directly on the map to place circular zones or draw polygon vertices. Published zones immediately update the Tourist App map.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {INDIAN_DESTINATIONS.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                setSelectedCity(city);
                setDraftCenter({ lat: city.lat + 0.002, lng: city.lng + 0.002 });
                setDraftPolygon([]);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                selectedCity.id === city.id
                  ? 'bg-[#58134B] text-white border-[#58134B]'
                  : 'bg-white text-[#171717] border-[#E5E7EB]'
              }`}
            >
              {city.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Interactive Draw Map */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#171717]">
              Interactive Zone Canvas · {selectedCity.name}
            </span>
            <span className="text-[#58134B] font-medium">
              {drawMode === 'circle'
                ? 'Click map to set circle center'
                : `Click map to add vertices (${draftPolygon.length} placed, min 3)`}
            </span>
          </div>
          <div className="h-[400px] w-full">
            <SafetyMap
              center={{ lat: selectedCity.lat, lng: selectedCity.lng }}
              zones={geoFences}
              interactiveDrawMode={drawMode}
              draftCircleCenter={drawMode === 'circle' ? draftCenter : null}
              draftCircleRadius={radiusMeters}
              draftPolygonPoints={drawMode === 'polygon' ? draftPolygon : []}
              draftRiskCategory={riskCategory}
              onMapClick={handleMapClick}
              showControls={true}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Zone Authoring Form */}
        <form
          onSubmit={(e) => void handlePublish(e)}
          className="xl:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-[#171717]">Create New Geo-Fence Zone</h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDrawMode('circle');
                setDraftPolygon([]);
              }}
              className={`py-2 rounded-xl text-xs font-semibold border ${
                drawMode === 'circle'
                  ? 'bg-[#58134B] text-white border-[#58134B]'
                  : 'bg-[#F8F5FA] text-[#171717] border-[#E5E7EB]'
              }`}
            >
              Circular Zone
            </button>
            <button
              type="button"
              onClick={() => setDrawMode('polygon')}
              className={`py-2 rounded-xl text-xs font-semibold border ${
                drawMode === 'polygon'
                  ? 'bg-[#58134B] text-white border-[#58134B]'
                  : 'bg-[#F8F5FA] text-[#171717] border-[#E5E7EB]'
              }`}
            >
              Polygon Zone
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#6B7280] mb-1">Zone Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chhappan Dukan Evening Safe Zone"
              className="w-full h-10 px-3 rounded-xl border border-[#E5E7EB] text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['safe', 'warning', 'danger'] as RiskLevel[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRiskCategory(cat)}
                className={`py-2 rounded-xl text-xs font-semibold capitalize border ${
                  riskCategory === cat
                    ? cat === 'danger'
                      ? 'bg-[#EF4444] text-white border-[#EF4444]'
                      : cat === 'warning'
                        ? 'bg-[#F59E0B] text-white border-[#F59E0B]'
                        : 'bg-[#16A34A] text-white border-[#16A34A]'
                    : 'bg-white text-[#6B7280] border-[#E5E7EB]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {drawMode === 'circle' ? (
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">
                Radius ({radiusMeters} meters)
              </label>
              <input
                type="range"
                min={100}
                max={1500}
                step={50}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full accent-[#58134B]"
              />
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs bg-[#F8F5FA] p-3 rounded-xl border border-[#E5E7EB]">
              <span className="text-[#171717]">Polygon vertices: {draftPolygon.length}</span>
              <button
                type="button"
                onClick={() => setDraftPolygon([])}
                className="text-[#EF4444] font-semibold"
              >
                Clear Points
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#6B7280] mb-1">
              Safety Instructions Displayed to Tourists
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Clear instructions shown upon entering this zone..."
              className="w-full p-3 rounded-xl border border-[#E5E7EB] text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#6B7280] cursor-pointer">
            <input
              type="checkbox"
              checked={isOfficial}
              onChange={(e) => setIsOfficial(e.target.checked)}
              className="accent-[#58134B]"
            />
            <span>Mark as Officially Verified Authority Zone (otherwise labeled Sample Demo Zone)</span>
          </label>

          <button
            type="submit"
            disabled={drawMode === 'polygon' && draftPolygon.length < 3}
            className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-45"
          >
            <Plus className="w-4 h-4" />
            Publish Geo-Fence Zone
          </button>
        </form>
      </div>

      {/* Existing Zones Table + Zone Entry Events */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] text-sm font-semibold text-[#171717]">
            Configured Geo-Fences ({geoFences.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F5FA] text-[#6B7280] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Zone Name</th>
                  <th className="py-2.5 px-3 font-semibold">City</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Risk</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]/70">
                {geoFences.map((z) => (
                  <tr key={z.id} className="hover:bg-[#F8F5FA]/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#171717]">{z.name}</div>
                      <div className="text-[11px] text-[#6B7280]">
                        {z.isOfficial ? 'Official Verified' : 'Demo Sample Zone'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#6B7280]">{z.city}</td>
                    <td className="py-3 px-3 capitalize text-[#6B7280]">{z.geometryType}</td>
                    <td className="py-3 px-3">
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
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => void toggleGeoFenceActive(z.id)}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          z.active ? 'bg-emerald-50 text-[#16A34A]' : 'bg-gray-100 text-[#6B7280]'
                        }`}
                      >
                        {z.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteGeoFence(z.id)}
                        aria-label={`Delete ${z.name}`}
                        className="p-1.5 rounded-lg text-[#EF4444] hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#171717]">Recent Zone-Entry Events</h3>
          {zoneEvents.length === 0 ? (
            <p className="text-xs text-[#6B7280]">
              No restricted or caution zone breaches logged yet. Trigger a simulated zone entry in the Tourist App to see live events appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {zoneEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] text-xs">
                  <div className="font-semibold text-[#171717]">{ev.title}</div>
                  <div className="text-[#6B7280] mt-0.5">{ev.message}</div>
                  <div className="text-[11px] text-[#58134B] mt-1 tabular-nums">
                    {new Date(ev.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
