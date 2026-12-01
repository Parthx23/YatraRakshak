import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';

export const SafetyScoreDashboard: React.FC = () => {
  const {
    language,
    safetyScore,
    setTouristView,
    triggerSimulatedAnomaly,
    moveTouristLocation,
    currentCity,
  } = useYatra();

  const scoreColor =
    safetyScore.riskLevel === 'danger'
      ? '#EF4444'
      : safetyScore.riskLevel === 'warning'
        ? '#F59E0B'
        : '#16A34A';

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safetyScore.score / 100) * circumference;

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
        <h1 className="text-[16px] font-semibold text-[#171717]">
          {t(language, 'safetyScore')} &amp; Risk Analysis
        </h1>
        <div className="w-10" />
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-4">
        {/* Hero Score Summary Card */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="10" />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={scoreColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-[#171717] tabular-nums leading-none">
                {safetyScore.score}
              </span>
              <span className="text-xs text-[#6B7280] mt-1 tabular-nums">out of 100</span>
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#58134B]">
              {safetyScore.riskLevel === 'danger' ? (
                <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              )}
              <span>{safetyScore.zoneName}</span>
            </div>
            <h2 className="text-lg font-bold text-[#171717] mt-1">
              {safetyScore.riskLevel === 'safe'
                ? 'Low Estimated Risk'
                : safetyScore.riskLevel === 'warning'
                  ? 'Moderate Caution Advised'
                  : 'Elevated Risk Detected'}
            </h2>
            <p className="text-sm text-[#6B7280] mt-1 leading-relaxed">{safetyScore.summary}</p>
            <p className="text-[11px] text-[#6B7280] mt-3 pt-2.5 border-t border-[#E5E7EB]">
              {t(language, 'scoreDisclaimer')}
            </p>
          </div>
        </div>

        {/* Contributing Factors Breakdown */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717] mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#58134B]" />
            Contributing Risk Factors
          </h3>
          <div className="divide-y divide-[#E5E7EB]/70">
            {safetyScore.factors.map((factor) => {
              const colorClass =
                factor.status === 'danger'
                  ? 'text-[#EF4444]'
                  : factor.status === 'warning'
                    ? 'text-[#D97706]'
                    : 'text-[#16A34A]';
              return (
                <div key={factor.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#171717]">{factor.label}</div>
                    <div className="text-xs text-[#6B7280] mt-0.5">{factor.detail}</div>
                  </div>
                  <span className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${colorClass}`}>
                    {factor.impact === 0 ? 'Nominal' : `${factor.impact} pts`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recommended Actions */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5">
          <h3 className="text-sm font-semibold text-[#171717] mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            Recommended Safety Actions
          </h3>
          <ul className="space-y-2 text-sm text-[#6B7280]">
            {safetyScore.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#F8F5FA] text-[#58134B] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Rule-Based Anomaly Detection Module Transparency & Simulator */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#171717] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#58134B]" />
                Anomaly Detection Module (Rule-Based MVP)
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                Currently powered by configurable deterministic geo-spatial &amp; movement rules. Structured with an adapter interface so a trained Isolation Forest ML model can be plugged in without refactoring.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <div className="text-xs font-medium text-[#171717] mb-2 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#58134B]" />
              Test Anomaly Check-In Triggers
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('restricted_zone')}
                className="p-2.5 rounded-xl border border-red-200 bg-red-50 text-xs font-medium text-[#EF4444] hover:bg-red-100/70 transition-colors"
              >
                Restricted Zone Entry
              </button>
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('unusual_speed')}
                className="p-2.5 rounded-xl border border-amber-200 bg-amber-50 text-xs font-medium text-[#B45309] hover:bg-amber-100/70 transition-colors"
              >
                Unusual Speed (124 km/h)
              </button>
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('prolonged_inactivity')}
                className="p-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F5FA] text-xs font-medium text-[#171717] hover:bg-gray-100 transition-colors"
              >
                Prolonged Inactivity (58m)
              </button>
              <button
                type="button"
                onClick={() => triggerSimulatedAnomaly('route_deviation')}
                className="p-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F5FA] text-xs font-medium text-[#171717] hover:bg-gray-100 transition-colors"
              >
                Route Deviation (26 km)
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                moveTouristLocation(
                  { lat: 22.7196, lng: 75.8577 },
                  `Rajwada Area, ${currentCity}`,
                  'Indore',
                  { speedKmh: 4, inactiveMinutes: 1 }
                )
              }
              className="mt-2.5 w-full py-2 rounded-xl border border-[#E5E7EB] text-xs font-medium text-[#58134B] hover:bg-[#F8F5FA]"
            >
              Reset Telemetry to Safe Zone Baseline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
