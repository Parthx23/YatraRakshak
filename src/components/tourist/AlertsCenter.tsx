import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCheck,
  Cpu,
  MapPin,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { AlertCategory } from '../../types/yatra';

const CATEGORIES: Array<{ id: 'all' | AlertCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'geofence', label: 'Geo-Fence' },
  { id: 'anomaly', label: 'Anomaly' },
  { id: 'emergency', label: 'Emergency' },
  { id: 'advisory', label: 'Advisory' },
  { id: 'identity', label: 'Identity' },
];

export const AlertsCenter: React.FC = () => {
  const {
    notifications,
    alerts,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    resolveAlert,
    setTouristView,
  } = useYatra();

  const [filter, setFilter] = useState<'all' | AlertCategory>('all');

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => n.category === filter);
  }, [notifications, filter]);

  const activeAlerts = useMemo(() => alerts.filter((a) => !a.resolved), [alerts]);

  const getIcon = (cat: AlertCategory) => {
    switch (cat) {
      case 'geofence':
        return <MapPin className="w-4 h-4 text-[#F59E0B]" />;
      case 'anomaly':
        return <Cpu className="w-4 h-4 text-[#58134B]" />;
      case 'emergency':
        return <Siren className="w-4 h-4 text-[#EF4444]" />;
      case 'identity':
        return <ShieldCheck className="w-4 h-4 text-[#16A34A]" />;
      default:
        return <Bell className="w-4 h-4 text-[#2563EB]" />;
    }
  };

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
        <h1 className="text-[16px] font-semibold text-[#171717]">Alerts &amp; Notifications</h1>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          disabled={unreadCount === 0}
          className="text-xs font-semibold text-[#58134B] disabled:opacity-40 inline-flex items-center gap-1"
        >
          <CheckCheck className="w-4 h-4" />
          Read all
        </button>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Active Unresolved Zone / Anomaly Alerts */}
        {activeAlerts.length > 0 && (
          <div className="bg-white rounded-2xl border border-red-200 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#EF4444]">
              <AlertTriangle className="w-4 h-4" />
              Active Safety Alerts ({activeAlerts.length})
            </div>
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-xl bg-red-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-[#171717]">{alert.title}</div>
                  <div className="text-xs text-[#6B7280] mt-0.5">{alert.message}</div>
                </div>
                <button
                  type="button"
                  onClick={() => resolveAlert(alert.id)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#171717] hover:bg-[#F8F5FA] whitespace-nowrap shrink-0"
                >
                  Mark Safe
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === cat.id
                  ? 'bg-[#58134B] text-white'
                  : 'bg-white border border-[#E5E7EB] text-[#6B7280] hover:text-[#171717]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]/70 overflow-hidden">
          {filteredNotifications.length === 0 ? (
            <div className="p-10 text-center">
              <Bell className="w-8 h-8 text-[#6B7280]/50 mx-auto" />
              <div className="mt-2 text-sm font-semibold text-[#171717]">No notifications in this category</div>
              <p className="text-xs text-[#6B7280] mt-1">
                Geo-fence advisories, anomaly check-ins, and SOS updates will appear here.
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => markNotificationRead(item.id)}
                className={`w-full p-4 text-left flex items-start gap-3.5 hover:bg-[#F8F5FA]/70 transition-colors ${
                  !item.read ? 'bg-[#58134B]/[0.03]' : ''
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#F8F5FA] border border-[#E5E7EB] flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(item.category)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#171717] truncate">
                      {item.title}
                    </span>
                    {!item.read && (
                      <span className="w-2 h-2 rounded-full bg-[#58134B] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{item.body}</p>
                  <div className="mt-2 text-[11px] text-[#6B7280] flex items-center gap-2">
                    <span className="capitalize font-medium text-[#58134B]">{item.category}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
