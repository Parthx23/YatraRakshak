import React from 'react';
import { AlertTriangle, CheckCircle2, LifeBuoy, Siren } from 'lucide-react';
import { useYatra } from '../../context/YatraContext';
import { t } from '../../i18n/translations';

export const AnomalyModal: React.FC = () => {
  const {
    language,
    activeAnomaly,
    dismissAnomalySafe,
    requestAnomalyAssistance,
    setTouristView,
  } = useYatra();

  if (!activeAnomaly || !activeAnomaly.detected) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#EF4444] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#58134B]">
              {activeAnomaly.confidenceLabel || 'Safety Check-In'}
            </div>
            <h2 className="text-lg font-bold text-[#171717] mt-0.5">
              {activeAnomaly.title}
            </h2>
          </div>
        </div>

        <p className="text-sm text-[#6B7280] leading-relaxed">
          {activeAnomaly.description}
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={dismissAnomalySafe}
            className="w-full h-12 rounded-[14px] bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            {t(language, 'iAmSafe')}
          </button>

          <button
            type="button"
            onClick={() => void requestAnomalyAssistance()}
            className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LifeBuoy className="w-4 h-4" />
            {t(language, 'requestAssistance')}
          </button>

          <button
            type="button"
            onClick={() => {
              dismissAnomalySafe();
              setTouristView('sos');
            }}
            className="w-full h-11 rounded-[14px] border border-red-200 bg-red-50 hover:bg-red-100 text-[#EF4444] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Siren className="w-4 h-4" />
            {t(language, 'openEmergencySos')}
          </button>
        </div>
      </div>
    </div>
  );
};
