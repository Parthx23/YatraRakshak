import React from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { YatraProvider, useYatra } from './context/YatraContext';
import { RolePortal } from './components/portal/RolePortal';
import { TouristShell } from './components/tourist/TouristShell';
import { AuthorityDashboard } from './components/authority/AuthorityDashboard';
import { MobileAuthorityFieldApp } from './components/authority/MobileAuthorityFieldApp';
import { PublicLiveSharePage, PublicVerifyIdentityPage } from './components/public/PublicPages';

const AppRouter: React.FC = () => {
  const { surface, toastMessage } = useYatra();

  return (
    <>
      {surface === 'portal' && <RolePortal />}
      {surface === 'tourist' && <TouristShell />}
      {surface === 'authority' && <AuthorityDashboard />}
      {surface === 'authority_mobile' && <MobileAuthorityFieldApp />}
      {surface === 'public_verify' && <PublicVerifyIdentityPage />}
      {surface === 'public_share' && <PublicLiveSharePage />}

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[150] max-w-[92vw] px-4 py-2.5 rounded-2xl bg-[#171717] text-white text-xs font-medium shadow-xl border border-white/10"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <YatraProvider>
        <AppRouter />
      </YatraProvider>
    </ErrorBoundary>
  );
}
