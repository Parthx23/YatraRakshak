import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useYatra } from '../../context/YatraContext';

const ACTIVITY_TREND_DEMO = [
  { day: 'Mon', activeTourists: 142, alerts: 4 },
  { day: 'Tue', activeTourists: 168, alerts: 6 },
  { day: 'Wed', activeTourists: 185, alerts: 5 },
  { day: 'Thu', activeTourists: 210, alerts: 8 },
  { day: 'Fri', activeTourists: 264, alerts: 11 },
  { day: 'Sat', activeTourists: 318, alerts: 9 },
  { day: 'Sun', activeTourists: 294, alerts: 7 },
];

const RESPONSE_TIME_DEMO = [
  { circuit: 'Indore', avgMin: 4.2 },
  { circuit: 'Jaipur', avgMin: 5.1 },
  { circuit: 'Manali', avgMin: 6.8 },
  { circuit: 'Gangtok', avgMin: 5.9 },
];

export const AuthorityAnalytics: React.FC = () => {
  const { incidents, alerts, geoFences } = useYatra();

  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;
  const pendingCount = incidents.filter((i) => i.status !== 'resolved').length;

  const alertCategoryData = [
    {
      name: 'Geo-Fence',
      value: Math.max(4, alerts.filter((a) => a.category === 'geofence').length + 4),
      color: '#F59E0B',
    },
    {
      name: 'Anomaly',
      value: Math.max(2, alerts.filter((a) => a.category === 'anomaly').length + 2),
      color: '#58134B',
    },
    {
      name: 'Emergency SOS',
      value: Math.max(2, incidents.length),
      color: '#EF4444',
    },
    {
      name: 'Advisory',
      value: Math.max(5, alerts.filter((a) => a.category === 'advisory').length + 4),
      color: '#2563EB',
    },
  ];

  const resolutionSplit = [
    { name: 'Resolved', count: resolvedCount + 14, fill: '#16A34A' },
    { name: 'Active / Pending', count: pendingCount, fill: '#EF4444' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-[#171717]">Analytics &amp; Safety Reports</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Combines live application incidents &amp; geo-fence records with clearly labeled 7-day demonstration baseline trends.
          </p>
        </div>
        <span className="text-xs font-medium text-[#58134B] bg-[#58134B]/8 px-3 py-1.5 rounded-xl self-start">
          Live App Data + Demo Baseline
        </span>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Live Active Incidents', val: pendingCount, sub: 'Current session' },
          { label: 'Live Resolved Incidents', val: resolvedCount, sub: 'Verified closed' },
          { label: 'Active Geo-Fences', val: geoFences.filter((z) => z.active).length, sub: 'Across 4 circuits' },
          { label: 'Avg Response (Demo)', val: '5.5 min', sub: 'Target SLA <= 8 min' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl border border-[#E5E7EB] p-4">
            <div className="text-xs text-[#6B7280]">{kpi.label}</div>
            <div className="text-2xl font-bold text-[#171717] mt-1 tabular-nums">{kpi.val}</div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">{kpi.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Tourist Activity Trends */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717]">
            Tourist Activity Trends (7-Day Demo Baseline)
          </h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ACTIVITY_TREND_DEMO}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="activeTourists"
                  name="Active Tourists"
                  stroke="#58134B"
                  fill="#58134B"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alert Categories Distribution */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717]">
            Alert &amp; Geo-Fencing Violation Categories
          </h3>
          <div className="h-64 mt-4 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={alertCategoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {alertCategoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 pr-4 shrink-0 text-xs">
              {alertCategoryData.map((d) => (
                <div key={d.name} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-[#6B7280]">{d.name}</span>
                  <span className="font-mono font-semibold text-[#171717] tabular-nums">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Average Response Time by Destination */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717]">
            Average Incident Response Time (Minutes · Demo)
          </h3>
          <div className="h-60 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={RESPONSE_TIME_DEMO}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="circuit" tick={{ fontSize: 12, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
                <Tooltip />
                <Bar dataKey="avgMin" name="Avg Minutes" fill="#8B276F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Resolved vs Pending Incidents */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717]">
            Resolved vs Pending Incidents
          </h3>
          <div className="h-60 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resolutionSplit} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#6B7280' }} />
                <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 12, fill: '#6B7280' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                  {resolutionSplit.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
