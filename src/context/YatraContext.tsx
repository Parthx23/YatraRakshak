import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  AnomalyDetectionResult,
  AppNotification,
  AuditLogRecord,
  AuthorityOperator,
  AuthorityView,
  EmergencyContact,
  EmergencyType,
  GeoFenceZone,
  IncidentRecord,
  IncidentStatus,
  IncidentUpdateRecord,
  IoTSmartBandState,
  LanguageCode,
  LatLngPoint,
  LocationEntry,
  LocationSharingSession,
  MonitoredTouristSummary,
  SafetyAlert,
  SafetyScoreSnapshot,
  TouristIdentity,
  TouristProfile,
  TouristView,
  TripRecord,
  UserRole,
} from '../types/yatra';
import {
  AVATAR_PARTH,
  DEMO_AUTHORITY_OPERATORS,
  DEMO_MONITORED_TOURISTS,
  INDIAN_DESTINATIONS,
  INITIAL_ALERTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONTACTS,
  INITIAL_GEOFENCES,
  INITIAL_INCIDENT_UPDATES,
  INITIAL_INCIDENTS,
  INITIAL_IOT_BAND,
  INITIAL_NOTIFICATIONS,
  INITIAL_TOURIST_IDENTITY,
  INITIAL_TOURIST_PROFILE,
  INITIAL_TRIP,
} from '../data/demoSeed';
import { calculateSafetyScore, evaluateGeoFences } from '../utils/geoEngine';
import { anomalyDetector } from '../utils/anomalyEngine';
import {
  generateIdentityCommitmentHash,
  generateIncidentRefId,
  generateShareToken,
  generateSimulatedEthereumTx,
  generateTouristIdCode,
} from '../utils/cryptoIdentity';

const CACHE_KEY = 'yatrarakshak_offline_state_v1';

export type AppSurface =
  | 'portal'
  | 'tourist'
  | 'authority'
  | 'authority_mobile'
  | 'public_share'
  | 'public_verify';

interface YatraContextValue {
  // Auth & Navigation
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isDemoMode: boolean;
  role: UserRole;
  surface: AppSurface;
  touristView: TouristView;
  authorityView: AuthorityView;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  setSurface: (surface: AppSurface) => void;
  setTouristView: (view: TouristView) => void;
  setAuthorityView: (view: AuthorityView) => void;
  signInWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  enterDemoRole: (role: UserRole, startOnboarding?: boolean) => void;
  logout: () => Promise<void>;
  activeAuthorityOperator: AuthorityOperator;

  // Deep link views
  publicShareToken: string | null;
  publicVerifyCode: string | null;
  openPublicShare: (token: string) => void;
  openPublicVerify: (code: string) => void;

  // Tourist Profile, ID & Trip
  profile: TouristProfile;
  identity: TouristIdentity;
  trip: TripRecord;
  updateProfile: (patch: Partial<TouristProfile>) => Promise<void>;
  registerTripAndIdentity: (payload: {
    fullName: string;
    email: string;
    phone: string;
    nationality: string;
    destination: string;
    region: string;
    startDate: string;
    endDate: string;
    accommodation: string;
    emergencyName: string;
    emergencyPhone: string;
    locationConsent: boolean;
    notificationsEnabled: boolean;
  }) => Promise<void>;

  // Live Location, Geo-Fencing, Safety Score & Anomaly
  currentLocation: LatLngPoint;
  currentLocationLabel: string;
  currentCity: string;
  gpsMode: 'live' | 'simulated';
  speedKmh: number;
  inactiveMinutes: number;
  lastLocationSyncMs: number;
  geoFences: GeoFenceZone[];
  locationHistory: LocationEntry[];
  safetyScore: SafetyScoreSnapshot;
  activeAnomaly: AnomalyDetectionResult | null;
  dismissAnomalySafe: () => void;
  requestAnomalyAssistance: () => Promise<void>;
  moveTouristLocation: (
    point: LatLngPoint,
    label: string,
    city?: string,
    options?: { speedKmh?: number; inactiveMinutes?: number }
  ) => void;
  requestRealGps: () => void;
  triggerSimulatedAnomaly: (
    type: 'restricted_zone' | 'unusual_speed' | 'prolonged_inactivity' | 'route_deviation'
  ) => void;

  // Emergency Contacts & Live Sharing
  contacts: EmergencyContact[];
  addContact: (contact: { name: string; relation: string; phone: string }) => Promise<void>;
  toggleContactSos: (id: string) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  activeShareSession: LocationSharingSession | null;
  allShareSessions: LocationSharingSession[];
  startLocationSharing: (contactIds: string[], durationMinutes: number) => Promise<LocationSharingSession>;
  stopLocationSharing: () => Promise<void>;

  // SOS & Incidents
  incidents: IncidentRecord[];
  incidentUpdates: IncidentUpdateRecord[];
  activeTouristIncident: IncidentRecord | null;
  triggerEmergencySos: (emergencyType: EmergencyType, contactNames: string[]) => Promise<IncidentRecord>;
  simulateLiveIncident: (nearPoint?: LatLngPoint, regionLabel?: string) => IncidentRecord;
  updateIncidentByAuthority: (
    incidentId: string,
    nextStatus: IncidentStatus,
    note: string,
    assignedResponder?: string
  ) => Promise<void>;

  // Alerts, Notifications & Authority Management
  alerts: SafetyAlert[];
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resolveAlert: (id: string) => void;
  monitoredTourists: MonitoredTouristSummary[];
  verifyTouristIdentityByAuthority: (touristIdCode: string, status: 'verified' | 'revoked') => Promise<void>;
  addGeoFence: (zone: Omit<GeoFenceZone, 'id' | 'createdBy' | 'createdAt'>) => Promise<void>;
  deleteGeoFence: (zoneId: string) => Promise<void>;
  toggleGeoFenceActive: (zoneId: string) => Promise<void>;
  auditLogs: AuditLogRecord[];

  // Offline Mode & IoT Smart Band
  browserOnline: boolean;
  simulatedOffline: boolean;
  isEffectivelyOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  offlineQueuedIncidents: IncidentRecord[];
  lastOfflineCacheSync: string;
  syncOfflineQueueNow: () => Promise<void>;
  iotBand: IoTSmartBandState;
  toggleIotPairing: () => void;
  simulateIotSosButton: () => Promise<void>;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const YatraContext = createContext<YatraContextValue | null>(null);

function loadCached<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY}_${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveCached(key: string, value: unknown) {
  try {
    localStorage.setItem(`${CACHE_KEY}_${key}`, JSON.stringify(value));
  } catch {
    // Storage quota exceeded — ignore gracefully
  }
}

export const YatraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const browserOnline = useOnlineStatus();
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const isEffectivelyOffline = !browserOnline || simulatedOffline;

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [role, setRole] = useState<UserRole>('tourist');
  const [surface, setSurface] = useState<AppSurface>('portal');
  const [touristView, setTouristView] = useState<TouristView>('home');
  const [authorityView, setAuthorityView] = useState<AuthorityView>('overview');
  const [language, setLanguage] = useState<LanguageCode>(() => loadCached('lang', 'en'));

  const [publicShareToken, setPublicShareToken] = useState<string | null>(null);
  const [publicVerifyCode, setPublicVerifyCode] = useState<string | null>(null);

  const [profile, setProfile] = useState<TouristProfile>(() => loadCached('profile', INITIAL_TOURIST_PROFILE));
  const [identity, setIdentity] = useState<TouristIdentity>(() => loadCached('identity', INITIAL_TOURIST_IDENTITY));
  const [trip, setTrip] = useState<TripRecord>(() => loadCached('trip', INITIAL_TRIP));
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => loadCached('contacts', INITIAL_CONTACTS));
  const [geoFences, setGeoFences] = useState<GeoFenceZone[]>(() => loadCached('geoFences', INITIAL_GEOFENCES));
  const [alerts, setAlerts] = useState<SafetyAlert[]>(() => loadCached('alerts', INITIAL_ALERTS));
  const [notifications, setNotifications] = useState<AppNotification[]>(() => loadCached('notifications', INITIAL_NOTIFICATIONS));
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() => {
    const cached = loadCached<IncidentRecord[]>('incidents', INITIAL_INCIDENTS);
    const existingIds = new Set(cached.map((i) => i.id));
    const missingSeeds = INITIAL_INCIDENTS.filter((seed) => !existingIds.has(seed.id));
    return missingSeeds.length > 0 ? [...cached, ...missingSeeds] : cached;
  });
  const [incidentUpdates, setIncidentUpdates] = useState<IncidentUpdateRecord[]>(() =>
    loadCached('incidentUpdates', INITIAL_INCIDENT_UPDATES)
  );
  const [allShareSessions, setAllShareSessions] = useState<LocationSharingSession[]>(() =>
    loadCached('shareSessions', [])
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(() => loadCached('auditLogs', INITIAL_AUDIT_LOGS));
  const [locationHistory, setLocationHistory] = useState<LocationEntry[]>([]);
  const [offlineQueuedIncidents, setOfflineQueuedIncidents] = useState<IncidentRecord[]>(() =>
    loadCached('offlineQueue', [])
  );
  const [lastOfflineCacheSync, setLastOfflineCacheSync] = useState<string>(() => new Date().toISOString());

  // Live location telemetry
  const [currentLocation, setCurrentLocation] = useState<LatLngPoint>({ lat: 22.7196, lng: 75.8577 });
  const [currentLocationLabel, setCurrentLocationLabel] = useState('Rajwada Area, Indore, MP');
  const [currentCity, setCurrentCity] = useState('Indore');
  const [gpsMode, setGpsMode] = useState<'live' | 'simulated'>('simulated');
  const [speedKmh, setSpeedKmh] = useState(4);
  const [inactiveMinutes, setInactiveMinutes] = useState(3);
  const [lastLocationSyncMs, setLastLocationSyncMs] = useState(Date.now());
  const [activeAnomaly, setActiveAnomaly] = useState<AnomalyDetectionResult | null>(null);
  const [iotBand, setIotBand] = useState<IoTSmartBandState>(INITIAL_IOT_BAND);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastZoneIdRef = useRef<string | null>('zone_indore_rajwada_safe');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3400);
  }, []);

  // Persist offline cache locally
  useEffect(() => {
    saveCached('lang', language);
    saveCached('profile', profile);
    saveCached('identity', identity);
    saveCached('trip', trip);
    saveCached('contacts', contacts);
    saveCached('geoFences', geoFences);
    saveCached('alerts', alerts);
    saveCached('notifications', notifications);
    saveCached('incidents', incidents);
    saveCached('incidentUpdates', incidentUpdates);
    saveCached('shareSessions', allShareSessions);
    saveCached('auditLogs', auditLogs);
    saveCached('offlineQueue', offlineQueuedIncidents);
    if (!isEffectivelyOffline) {
      setLastOfflineCacheSync(new Date().toISOString());
    }
  }, [
    language,
    profile,
    identity,
    trip,
    contacts,
    geoFences,
    alerts,
    notifications,
    incidents,
    incidentUpdates,
    allShareSessions,
    auditLogs,
    offlineQueuedIncidents,
    isEffectivelyOffline,
  ]);

  // URL route & PWA standalone mobile launch check
  useEffect(() => {
    const pathname = window.location.pathname;
    const params = new URLSearchParams(window.location.search);

    if (pathname.startsWith('/verify/')) {
      const code = pathname.replace('/verify/', '').trim();
      if (code) {
        setPublicVerifyCode(code);
        setSurface('public_verify');
        return;
      }
    } else if (pathname.startsWith('/share/')) {
      const token = pathname.replace('/share/', '').trim();
      if (token) {
        setPublicShareToken(token);
        setSurface('public_share');
        return;
      }
    }

    const appParam = params.get('app');
    const viewParam = params.get('view') as TouristView | null;
    const isStandaloneLaunch =
      params.get('standalone') === 'mobile' ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (appParam === 'field_mobile') {
      setRole('police');
      setSurface('authority_mobile');
      return;
    }

    if (appParam === 'tourist' || isStandaloneLaunch) {
      setRole('tourist');
      setSurface('tourist');
      const allowedViews: TouristView[] = ['home', 'tourist_id', 'alerts', 'profile', 'share_location', 'sos', 'safety_score', 'incidents', 'ai_assistant', 'offline_mode', 'iot_band'];
      if (viewParam && allowedViews.includes(viewParam)) {
        setTouristView(viewParam);
      }
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setIsDemoMode(false);
        setProfile((prev) => ({
          ...prev,
          userId: user.uid,
          fullName: user.displayName || prev.fullName,
          email: user.email || prev.email,
        }));
        setIdentity((prev) => ({
          ...prev,
          userId: user.uid,
          fullName: user.displayName || prev.fullName,
        }));
      }
    });
    return () => unsub();
  }, []);

  // Real-time Firestore sync when authenticated with Firebase
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const uid = firebaseUser.uid;
    const isAdminEmail = firebaseUser.email === 'parthjaakar2006@gmail.com' && firebaseUser.emailVerified;

    const unsubs: Array<() => void> = [];

    // 1. GeoFences listener
    const qZones = query(collection(db, 'geoFences'), where('active', '==', true));
    unsubs.push(
      onSnapshot(
        qZones,
        (snap) => {
          if (!snap.empty) {
            const fetched: GeoFenceZone[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                name: data.name,
                city: data.city,
                geometryType: data.geometryType,
                riskCategory: data.riskCategory,
                centerLat: data.centerLat,
                centerLng: data.centerLng,
                radiusMeters: data.radiusMeters,
                polygonPoints: data.polygonPoints,
                safetyInstructions: data.safetyInstructions,
                isOfficial: Boolean(data.isOfficial),
                active: Boolean(data.active),
                createdBy: data.createdBy,
                createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            });
            setGeoFences((prev) => {
              const ids = new Set(fetched.map((z) => z.id));
              return [...fetched, ...prev.filter((z) => !ids.has(z.id))];
            });
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'geoFences');
        }
      )
    );

    // 2. Incidents listener
    const qIncidents = isAdminEmail
      ? collection(db, 'incidents')
      : query(collection(db, 'incidents'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        qIncidents,
        (snap) => {
          if (!snap.empty) {
            const fetched: IncidentRecord[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                referenceId: data.referenceId,
                userId: data.userId,
                touristName: data.touristName,
                touristIdCode: data.touristIdCode || 'TYR842631',
                emergencyType: data.emergencyType,
                severity: data.severity,
                status: data.status,
                lat: data.lat,
                lng: data.lng,
                locationLabel: data.locationLabel,
                assignedResponder: data.assignedResponder,
                resolutionNotes: data.resolutionNotes,
                notifiedContacts: ['Emergency Contacts', 'Authority Dispatch'],
                isDemoMode: Boolean(data.isDemoMode),
                createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            });
            setIncidents((prev) => {
              const ids = new Set(fetched.map((i) => i.id));
              return [...fetched, ...prev.filter((i) => !ids.has(i.id))].sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'incidents');
        }
      )
    );

    // 3. Emergency Contacts listener
    const qContacts = query(collection(db, 'emergencyContacts'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        qContacts,
        (snap) => {
          if (!snap.empty) {
            const fetched: EmergencyContact[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                userId: data.userId,
                name: data.name,
                relation: data.relation,
                phone: data.phone,
                notifyOnSos: Boolean(data.notifyOnSos),
                createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              };
            });
            setContacts((prev) => {
              const official = prev.filter((c) => c.isOfficial);
              const ids = new Set(fetched.map((c) => c.id));
              return [...fetched, ...official.filter((c) => !ids.has(c.id))];
            });
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'emergencyContacts');
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser]);

  // Safety score calculation
  const safetyScore = useMemo(() => {
    return calculateSafetyScore({
      point: currentLocation,
      plannedCenter: trip.plannedCenter,
      zones: geoFences,
      recentAlerts: alerts,
      lastLocationTimestampMs: lastLocationSyncMs,
      inactiveMinutes,
      speedKmh,
      isOffline: isEffectivelyOffline,
    });
  }, [currentLocation, trip.plannedCenter, geoFences, alerts, lastLocationSyncMs, inactiveMinutes, speedKmh, isEffectivelyOffline]);

  // Append local + Firestore audit log
  const logAudit = useCallback(
    async (action: string, targetCollection: string, targetId: string, details: string) => {
      const actorUid = firebaseUser?.uid || `demo_${role}`;
      const record: AuditLogRecord = {
        id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        actorUid,
        actorRole: role,
        action,
        targetCollection,
        targetId,
        details,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [record, ...prev].slice(0, 100));

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'auditLogs', record.id), {
            actorUid: firebaseUser.uid,
            actorRole: role,
            action: action.slice(0, 100),
            targetCollection: targetCollection.slice(0, 64),
            targetId: targetId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
            details: details.slice(0, 400),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Audit log cloud write skipped:', err);
        }
      }
    },
    [firebaseUser, role, isEffectivelyOffline]
  );

  // Add notification helper
  const pushNotification = useCallback(
    (category: AppNotification['category'], title: string, body: string) => {
      const notif: AppNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: firebaseUser?.uid || profile.userId,
        category,
        title,
        body,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [notif, ...prev]);
    },
    [firebaseUser?.uid, profile.userId]
  );

  // Sign in with Google
  const signInWithGoogle = useCallback(
    async (preferredRole: UserRole = 'tourist') => {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const user = cred.user;
        setIsDemoMode(false);
        const effectiveRole: UserRole =
          user.email === 'parthjaakar2006@gmail.com' ? preferredRole : preferredRole;
        setRole(effectiveRole);
        setSurface(effectiveRole === 'tourist' ? 'tourist' : 'authority');

        // Persist user document in Firestore
        try {
          await setDoc(
            doc(db, 'users', user.uid),
            {
              uid: user.uid,
              name: (user.displayName || 'YatraRakshak Traveller').slice(0, 120),
              email: (user.email || 'user@yatrarakshak.app').slice(0, 160),
              phone: profile.phone.slice(0, 32),
              role: user.email === 'parthjaakar2006@gmail.com' ? effectiveRole : 'tourist',
              language,
              createdAt: serverTimestamp(),
            },
            { merge: false }
          );
        } catch {
          // Document may already exist — safe to continue
        }

        showToast(`Signed in as ${user.displayName || user.email}`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Google Sign-In cancelled';
        showToast(message.includes('popup-closed') ? 'Sign-in popup closed.' : 'Sign-in unavailable; you can use Demo Mode.');
      }
    },
    [language, profile.phone, showToast]
  );

  const enterDemoRole = useCallback(
    (selectedRole: UserRole, startOnboarding = false) => {
      setRole(selectedRole);
      if (selectedRole === 'tourist') {
        setSurface('tourist');
        setTouristView(startOnboarding ? 'onboarding' : 'home');
      } else {
        setSurface('authority');
        setAuthorityView('overview');
      }
      showToast(
        selectedRole === 'tourist'
          ? 'Entered Tourist App (Demo Mode)'
          : `Entered ${selectedRole.toUpperCase()} Authority Dashboard (Demo Mode)`
      );
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsDemoMode(true);
    setSurface('portal');
    setTouristView('home');
    showToast('Signed out of YatraRakshak.');
  }, [firebaseUser, showToast]);

  // Update profile
  const updateProfile = useCallback(
    async (patch: Partial<TouristProfile>) => {
      const updated: TouristProfile = {
        ...profile,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setProfile(updated);
      if (patch.fullName || patch.nationality) {
        setIdentity((prev) => ({
          ...prev,
          fullName: patch.fullName ?? prev.fullName,
          nationality: patch.nationality ?? prev.nationality,
        }));
      }
      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'touristProfiles', firebaseUser.uid), {
            userId: firebaseUser.uid,
            fullName: updated.fullName.slice(0, 120),
            nationality: updated.nationality.slice(0, 80),
            phone: updated.phone.slice(0, 32),
            photoUrl: updated.photoUrl.slice(0, 500),
            bloodGroup: updated.bloodGroup.slice(0, 12),
            medicalNotes: updated.medicalNotes.slice(0, 400),
            locationConsent: updated.locationConsent,
            notificationsEnabled: updated.notificationsEnabled,
            dataRetentionDays: updated.dataRetentionDays,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `touristProfiles/${firebaseUser.uid}`);
        }
      }
      showToast('Profile settings saved.');
    },
    [profile, firebaseUser, isEffectivelyOffline, showToast]
  );

  // Full Tourist Registration & Digital ID issuance
  const registerTripAndIdentity = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      nationality: string;
      destination: string;
      region: string;
      startDate: string;
      endDate: string;
      accommodation: string;
      emergencyName: string;
      emergencyPhone: string;
      locationConsent: boolean;
      notificationsEnabled: boolean;
    }) => {
      const uid = firebaseUser?.uid || profile.userId;
      const newCode = generateTouristIdCode();
      const commitmentHash = await generateIdentityCommitmentHash({
        touristIdCode: newCode,
        issuingAuthority: 'Tourism Department',
        visitStartDate: payload.startDate,
        visitEndDate: payload.endDate,
        salt: uid,
      });
      const txHash = generateSimulatedEthereumTx(commitmentHash);

      const matchedCity =
        INDIAN_DESTINATIONS.find(
          (c) =>
            payload.destination.toLowerCase().includes(c.name.toLowerCase()) ||
            payload.region.toLowerCase().includes(c.region.toLowerCase())
        ) || INDIAN_DESTINATIONS[0];

      const newProfile: TouristProfile = {
        ...profile,
        userId: uid,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        nationality: payload.nationality,
        photoUrl: profile.photoUrl || AVATAR_PARTH,
        locationConsent: payload.locationConsent,
        notificationsEnabled: payload.notificationsEnabled,
        updatedAt: new Date().toISOString(),
      };
      const newIdentity: TouristIdentity = {
        id: newCode,
        touristIdCode: newCode,
        userId: uid,
        fullName: payload.fullName,
        nationality: payload.nationality,
        visitingRegion: payload.region,
        visitStartDate: payload.startDate,
        visitEndDate: payload.endDate,
        verificationStatus: 'verified',
        issuingAuthority: 'Tourism Department',
        commitmentHash,
        blockchainTxHash: txHash,
        blockchainSimulated: true,
        photoUrl: newProfile.photoUrl,
        issuedAt: new Date().toISOString(),
      };
      const newTrip: TripRecord = {
        id: `trip_${Date.now()}`,
        userId: uid,
        destination: payload.destination,
        region: payload.region,
        startDate: payload.startDate,
        endDate: payload.endDate,
        accommodation: payload.accommodation,
        status: 'active',
        plannedCenter: { lat: matchedCity.lat, lng: matchedCity.lng },
        createdAt: new Date().toISOString(),
      };

      setProfile(newProfile);
      setIdentity(newIdentity);
      setTrip(newTrip);
      setCurrentLocation({ lat: matchedCity.lat, lng: matchedCity.lng });
      setCurrentLocationLabel(`${matchedCity.landmark}, ${matchedCity.name}`);
      setCurrentCity(matchedCity.name);

      if (payload.emergencyName.trim() && payload.emergencyPhone.trim()) {
        const contact: EmergencyContact = {
          id: `contact_${Date.now()}`,
          userId: uid,
          name: payload.emergencyName.trim(),
          relation: 'Primary Emergency Contact',
          phone: payload.emergencyPhone.trim(),
          notifyOnSos: true,
          createdAt: new Date().toISOString(),
        };
        setContacts((prev) => [contact, ...prev]);
      }

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'touristIdentities', newCode), {
            touristIdCode: newCode,
            userId: firebaseUser.uid,
            fullName: newIdentity.fullName.slice(0, 120),
            nationality: newIdentity.nationality.slice(0, 80),
            visitingRegion: newIdentity.visitingRegion.slice(0, 120),
            visitStartDate: newIdentity.visitStartDate.slice(0, 32),
            visitEndDate: newIdentity.visitEndDate.slice(0, 32),
            verificationStatus: 'verified',
            issuingAuthority: 'Tourism Department',
            commitmentHash: commitmentHash.slice(0, 128),
            blockchainTxHash: txHash.slice(0, 128),
            blockchainSimulated: true,
            issuedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'trips', newTrip.id), {
            userId: firebaseUser.uid,
            destination: newTrip.destination.slice(0, 120),
            region: newTrip.region.slice(0, 120),
            startDate: newTrip.startDate.slice(0, 32),
            endDate: newTrip.endDate.slice(0, 32),
            accommodation: newTrip.accommodation.slice(0, 200),
            status: 'active',
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Cloud registration sync warning:', err);
        }
      }

      pushNotification(
        'identity',
        `Digital Tourist ID ${newCode} Issued`,
        `Your QR ID for ${payload.destination} is active with non-PII SHA-256 verification.`
      );
      setTouristView('home');
      showToast(`Digital Tourist ID ${newCode} issued successfully!`);
    },
    [firebaseUser, profile, isEffectivelyOffline, pushNotification, showToast]
  );

  // Move location & evaluate geo-fences + anomalies
  const moveTouristLocation = useCallback(
    (
      point: LatLngPoint,
      label: string,
      city?: string,
      options?: { speedKmh?: number; inactiveMinutes?: number }
    ) => {
      const nextSpeed = options?.speedKmh ?? 5;
      const nextInactive = options?.inactiveMinutes ?? 1;

      setCurrentLocation(point);
      setCurrentLocationLabel(label);
      if (city) setCurrentCity(city);
      setSpeedKmh(nextSpeed);
      setInactiveMinutes(nextInactive);
      setLastLocationSyncMs(Date.now());

      const evalRes = evaluateGeoFences(point, geoFences);

      const entry: LocationEntry = {
        id: `loc_${Date.now()}`,
        userId: firebaseUser?.uid || profile.userId,
        lat: point.lat,
        lng: point.lng,
        accuracy: 12,
        speedKmh: nextSpeed,
        zoneStatus: evalRes.status,
        zoneName: evalRes.matchedZone?.name || 'Monitored Corridor',
        recordedAt: new Date().toISOString(),
      };
      setLocationHistory((prev) => [entry, ...prev].slice(0, 40));

      // Update active location sharing sessions with fresh coordinates
      setAllShareSessions((prev) =>
        prev.map((s) =>
          s.active && s.userId === (firebaseUser?.uid || profile.userId)
            ? { ...s, lat: point.lat, lng: point.lng, locationLabel: label, updatedAt: new Date().toISOString() }
            : s
        )
      );

      // Check zone boundary crossing
      const newZoneId = evalRes.matchedZone?.id || null;
      if (newZoneId !== lastZoneIdRef.current && evalRes.matchedZone) {
        lastZoneIdRef.current = newZoneId;
        if (evalRes.status === 'danger' || evalRes.status === 'warning') {
          const alertObj: SafetyAlert = {
            id: `alert_${Date.now()}`,
            userId: firebaseUser?.uid || profile.userId,
            category: 'geofence',
            severity: evalRes.status === 'danger' ? 'critical' : 'medium',
            title:
              evalRes.status === 'danger'
                ? `Restricted Zone Entered: ${evalRes.matchedZone.name}`
                : `Caution Zone Advisory: ${evalRes.matchedZone.name}`,
            message: evalRes.matchedZone.safetyInstructions,
            zoneName: evalRes.matchedZone.name,
            resolved: false,
            createdAt: new Date().toISOString(),
          };
          setAlerts((prev) => [alertObj, ...prev]);
          pushNotification('geofence', alertObj.title, alertObj.message);
        }
      }

      // Run rule-based anomaly detector
      const anomaly = anomalyDetector.evaluate({
        point,
        plannedCenter: trip.plannedCenter,
        speedKmh: nextSpeed,
        inactiveMinutes: nextInactive,
        recentHeadingChanges: 1,
        zones: geoFences,
      });

      if (anomaly.detected) {
        setActiveAnomaly(anomaly);
      }
    },
    [geoFences, firebaseUser?.uid, profile.userId, trip.plannedCenter, pushNotification]
  );

  // Request real browser Geolocation
  const requestRealGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      showToast('Browser geolocation unavailable. Using simulated GPS coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGpsMode('live');
        moveTouristLocation(
          pt,
          `Live GPS (${pt.lat.toFixed(4)}° N, ${pt.lng.toFixed(4)}° E)`,
          currentCity,
          { speedKmh: Math.round((pos.coords.speed ?? 0) * 3.6), inactiveMinutes: 0 }
        );
        showToast('Locked onto live device GPS coordinates.');
      },
      () => {
        showToast('Location permission declined or unavailable — staying on Indore demo GPS.');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  }, [currentCity, moveTouristLocation, showToast]);

  // Trigger test anomaly scenarios for interactive verification
  const triggerSimulatedAnomaly = useCallback(
    (type: 'restricted_zone' | 'unusual_speed' | 'prolonged_inactivity' | 'route_deviation') => {
      if (type === 'restricted_zone') {
        moveTouristLocation(
          { lat: 22.7242, lng: 75.8648 },
          'Old Mill Construction Restricted Zone, Indore',
          'Indore'
        );
      } else if (type === 'unusual_speed') {
        moveTouristLocation(currentLocation, currentLocationLabel, currentCity, {
          speedKmh: 124,
          inactiveMinutes: 0,
        });
      } else if (type === 'prolonged_inactivity') {
        moveTouristLocation(currentLocation, currentLocationLabel, currentCity, {
          speedKmh: 0,
          inactiveMinutes: 58,
        });
      } else if (type === 'route_deviation') {
        moveTouristLocation(
          { lat: 22.912, lng: 76.045 },
          'Unplanned Highway Detour (26 km from Rajwada)',
          'Indore Outskirts'
        );
      }
    },
    [currentLocation, currentLocationLabel, currentCity, moveTouristLocation]
  );

  const dismissAnomalySafe = useCallback(() => {
    setActiveAnomaly(null);
    setInactiveMinutes(0);
    setSpeedKmh(4);
    showToast('Safety check-in confirmed. Thank you!');
  }, [showToast]);

  // Contacts CRUD
  const addContact = useCallback(
    async (c: { name: string; relation: string; phone: string }) => {
      const uid = firebaseUser?.uid || profile.userId;
      const record: EmergencyContact = {
        id: `contact_${Date.now()}`,
        userId: uid,
        name: c.name.trim(),
        relation: c.relation.trim() || 'Family',
        phone: c.phone.trim(),
        notifyOnSos: true,
        createdAt: new Date().toISOString(),
      };
      setContacts((prev) => [record, ...prev]);

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'emergencyContacts', record.id), {
            userId: firebaseUser.uid,
            name: record.name.slice(0, 100),
            relation: record.relation.slice(0, 60),
            phone: record.phone.slice(0, 32),
            notifyOnSos: true,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `emergencyContacts/${record.id}`);
        }
      }
      showToast(`Added ${record.name} to emergency contacts.`);
    },
    [firebaseUser, profile.userId, isEffectivelyOffline, showToast]
  );

  const toggleContactSos = useCallback(
    async (id: string) => {
      let nextVal = true;
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id === id) {
            nextVal = !c.notifyOnSos;
            return { ...c, notifyOnSos: nextVal };
          }
          return c;
        })
      );
      if (firebaseUser && !isEffectivelyOffline && !id.startsWith('contact_')) {
        try {
          await updateDoc(doc(db, 'emergencyContacts', id), { notifyOnSos: nextVal });
        } catch {
          // Demo contact only
        }
      }
    },
    [firebaseUser, isEffectivelyOffline]
  );

  const removeContact = useCallback(
    async (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await deleteDoc(doc(db, 'emergencyContacts', id));
        } catch {
          // Local/demo contact
        }
      }
      showToast('Emergency contact removed.');
    },
    [firebaseUser, isEffectivelyOffline, showToast]
  );

  // Live Location Sharing (expiring & revocable)
  const activeShareSession = useMemo(() => {
    const now = Date.now();
    return (
      allShareSessions.find(
        (s) =>
          s.active &&
          s.userId === (firebaseUser?.uid || profile.userId) &&
          new Date(s.expiresAt).getTime() > now
      ) || null
    );
  }, [allShareSessions, firebaseUser?.uid, profile.userId]);

  const startLocationSharing = useCallback(
    async (contactIds: string[], durationMinutes: number): Promise<LocationSharingSession> => {
      const uid = firebaseUser?.uid || profile.userId;
      const token = generateShareToken();
      const minutes = durationMinutes === 0 ? 720 : durationMinutes;
      const expiresDate = new Date(Date.now() + minutes * 60 * 1000);
      const selectedNames = contacts
        .filter((c) => contactIds.includes(c.id))
        .map((c) => c.name);

      const session: LocationSharingSession = {
        id: token,
        userId: uid,
        touristName: profile.fullName,
        shareToken: token,
        contactIds,
        contactNames: selectedNames.length ? selectedNames : ['Emergency Contact 1'],
        durationMinutes,
        active: true,
        lat: currentLocation.lat,
        lng: currentLocation.lng,
        locationLabel: currentLocationLabel,
        expiresAt: expiresDate.toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setAllShareSessions((prev) => [
        session,
        ...prev.map((s) => (s.userId === uid ? { ...s, active: false } : s)),
      ]);

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'locationSharingSessions', session.id), {
            userId: firebaseUser.uid,
            touristName: session.touristName.slice(0, 120),
            shareToken: session.shareToken,
            contactNames: session.contactNames.slice(0, 10),
            durationMinutes: Math.min(1440, Math.max(0, durationMinutes)),
            active: true,
            lat: session.lat,
            lng: session.lng,
            locationLabel: session.locationLabel.slice(0, 200),
            expiresAt: Timestamp.fromDate(expiresDate),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Location share session cloud sync skipped:', err);
        }
      }

      pushNotification(
        'advisory',
        'Live Location Sharing Active',
        `Sharing live GPS with ${session.contactNames.join(', ')} (${durationMinutes === 0 ? 'until stopped' : `${durationMinutes} min`}).`
      );
      showToast('Live location sharing started.');
      return session;
    },
    [firebaseUser, profile.userId, profile.fullName, contacts, currentLocation, currentLocationLabel, isEffectivelyOffline, pushNotification, showToast]
  );

  const stopLocationSharing = useCallback(async () => {
    const active = activeShareSession;
    if (!active) return;
    setAllShareSessions((prev) =>
      prev.map((s) => (s.id === active.id ? { ...s, active: false, updatedAt: new Date().toISOString() } : s))
    );
    if (firebaseUser && !isEffectivelyOffline) {
      try {
        await updateDoc(doc(db, 'locationSharingSessions', active.id), {
          active: false,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Local session
      }
    }
    showToast('Live location sharing stopped and link revoked.');
  }, [activeShareSession, firebaseUser, isEffectivelyOffline, showToast]);

  // Emergency SOS Creation (with honest offline queuing!)
  const triggerEmergencySos = useCallback(
    async (emergencyType: EmergencyType, contactNames: string[]): Promise<IncidentRecord> => {
      const uid = firebaseUser?.uid || profile.userId;
      const incId = `inc_${Date.now()}`;
      const refId = generateIncidentRefId();
      const nowIso = new Date().toISOString();

      const incident: IncidentRecord = {
        id: incId,
        referenceId: refId,
        userId: uid,
        touristName: profile.fullName,
        touristIdCode: identity.touristIdCode,
        emergencyType,
        severity: emergencyType === 'threat' || emergencyType === 'medical' ? 'critical' : 'high',
        status: isEffectivelyOffline ? 'pending_delivery' : 'alert_sent',
        lat: currentLocation.lat,
        lng: currentLocation.lng,
        locationLabel: currentLocationLabel,
        notifiedContacts: contactNames,
        isDemoMode: true,
        queuedOffline: isEffectivelyOffline,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const initialUpdate: IncidentUpdateRecord = {
        id: `upd_${Date.now()}`,
        incidentId: incId,
        touristUserId: uid,
        status: incident.status,
        note: isEffectivelyOffline
          ? 'Device is offline. SOS queued securely on device and NOT yet delivered to authorities.'
          : `SOS Alert sent with GPS (${currentLocation.lat.toFixed(4)}° N, ${currentLocation.lng.toFixed(4)}° E). Demo Mode active.`,
        updatedByRole: 'tourist',
        updatedByName: profile.fullName,
        createdAt: nowIso,
      };

      setIncidents((prev) => [incident, ...prev]);
      setIncidentUpdates((prev) => [initialUpdate, ...prev]);

      if (isEffectivelyOffline) {
        setOfflineQueuedIncidents((prev) => [incident, ...prev]);
        pushNotification(
          'emergency',
          `SOS Queued Offline (${refId})`,
          'No network connection. Alert will auto-deliver to authorities as soon as connectivity returns.'
        );
        showToast('Offline: SOS queued locally — NOT yet delivered.');
        return incident;
      }

      // Sync to Firestore when signed in
      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'incidents', incId), {
            referenceId: refId,
            userId: firebaseUser.uid,
            touristName: incident.touristName.slice(0, 120),
            touristIdCode: incident.touristIdCode.slice(0, 32),
            emergencyType: incident.emergencyType,
            severity: incident.severity,
            status: 'alert_sent',
            lat: incident.lat,
            lng: incident.lng,
            locationLabel: incident.locationLabel.slice(0, 200),
            isDemoMode: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'incidentUpdates', initialUpdate.id), {
            incidentId: incId,
            touristUserId: firebaseUser.uid,
            status: 'alert_sent',
            note: initialUpdate.note.slice(0, 500),
            updatedByRole: 'tourist',
            updatedByName: incident.touristName.slice(0, 120),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Firestore SOS write warning:', err);
        }
      }

      pushNotification(
        'emergency',
        `Emergency SOS Sent (${refId})`,
        `Alert delivered to Authority Dispatch (Demo Mode). Notified: ${contactNames.join(', ')}.`
      );
      await logAudit('SOS_CREATED', 'incidents', incId, `Created ${emergencyType} SOS ${refId}`);
      showToast(`SOS Alert ${refId} sent to Authority Dashboard (Demo Mode).`);
      return incident;
    },
    [
      firebaseUser,
      profile.userId,
      profile.fullName,
      identity.touristIdCode,
      isEffectivelyOffline,
      currentLocation,
      currentLocationLabel,
      pushNotification,
      logAudit,
      showToast,
    ]
  );

  // Sync queued offline SOS requests automatically on reconnect
  const syncOfflineQueueNow = useCallback(async () => {
    if (isEffectivelyOffline || offlineQueuedIncidents.length === 0) return;

    const toSync = [...offlineQueuedIncidents];
    setOfflineQueuedIncidents([]);

    for (const queued of toSync) {
      const syncedAt = new Date().toISOString();
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === queued.id
            ? { ...inc, status: 'alert_sent', queuedOffline: false, updatedAt: syncedAt }
            : inc
        )
      );
      const upd: IncidentUpdateRecord = {
        id: `upd_sync_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        incidentId: queued.id,
        touristUserId: queued.userId,
        status: 'alert_sent',
        note: 'Connectivity restored. Queued emergency SOS delivered to Authority Dashboard.',
        updatedByRole: 'system',
        updatedByName: 'Offline Sync Engine',
        createdAt: syncedAt,
      };
      setIncidentUpdates((prev) => [upd, ...prev]);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'incidents', queued.id), {
            referenceId: queued.referenceId,
            userId: firebaseUser.uid,
            touristName: queued.touristName.slice(0, 120),
            touristIdCode: queued.touristIdCode.slice(0, 32),
            emergencyType: queued.emergencyType,
            severity: queued.severity,
            status: 'alert_sent',
            lat: queued.lat,
            lng: queued.lng,
            locationLabel: queued.locationLabel.slice(0, 200),
            isDemoMode: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Keep synced locally
        }
      }
    }

    pushNotification(
      'emergency',
      `Synced ${toSync.length} Queued SOS Alert(s)`,
      'Previously queued offline emergency request(s) have now been delivered.'
    );
    showToast(`Delivered ${toSync.length} queued offline SOS alert(s).`);
  }, [isEffectivelyOffline, offlineQueuedIncidents, firebaseUser, pushNotification, showToast]);

  useEffect(() => {
    if (!isEffectivelyOffline && offlineQueuedIncidents.length > 0) {
      void syncOfflineQueueNow();
    }
  }, [isEffectivelyOffline, offlineQueuedIncidents.length, syncOfflineQueueNow]);

  // Anomaly request assistance action
  const requestAnomalyAssistance = useCallback(async () => {
    setActiveAnomaly(null);
    await triggerEmergencySos(
      'other',
      contacts.filter((c) => c.notifyOnSos).map((c) => c.name)
    );
    setTouristView('incidents');
  }, [contacts, triggerEmergencySos]);

  // Active authority operator profile
  const activeAuthorityOperator = useMemo<AuthorityOperator>(() => {
    const key = role === 'police' || role === 'tourism' || role === 'admin' ? role : 'police';
    return DEMO_AUTHORITY_OPERATORS[key];
  }, [role]);

  // Authority updates an incident (syncs immediately to Tourist App!)
  const updateIncidentByAuthority = useCallback(
    async (
      incidentId: string,
      nextStatus: IncidentStatus,
      note: string,
      assignedResponder?: string
    ) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) return;
      const nowIso = new Date().toISOString();

      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                status: nextStatus,
                assignedResponder: assignedResponder ?? inc.assignedResponder,
                resolutionNotes: nextStatus === 'resolved' ? note : inc.resolutionNotes,
                updatedAt: nowIso,
              }
            : inc
        )
      );

      const upd: IncidentUpdateRecord = {
        id: `upd_${Date.now()}`,
        incidentId,
        touristUserId: target.userId,
        status: nextStatus,
        note,
        updatedByRole: role === 'tourist' ? 'police' : role,
        updatedByName: activeAuthorityOperator.name,
        createdAt: nowIso,
      };
      setIncidentUpdates((prev) => [upd, ...prev]);

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await updateDoc(doc(db, 'incidents', incidentId), {
            status: nextStatus,
            ...(assignedResponder ? { assignedResponder: assignedResponder.slice(0, 120) } : {}),
            ...(nextStatus === 'resolved' ? { resolutionNotes: note.slice(0, 500) } : {}),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'incidentUpdates', upd.id), {
            incidentId,
            touristUserId: target.userId,
            status: nextStatus,
            note: note.slice(0, 500),
            updatedByRole: upd.updatedByRole,
            updatedByName: upd.updatedByName.slice(0, 120),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Demo incident not in Firestore
        }
      }

      pushNotification(
        'emergency',
        `Incident ${target.referenceId}: ${nextStatus.replace(/_/g, ' ')}`,
        `${activeAuthorityOperator.name}: ${note}`
      );
      await logAudit('INCIDENT_UPDATED', 'incidents', incidentId, `Status -> ${nextStatus}: ${note}`);
      showToast(`Incident ${target.referenceId} updated to ${nextStatus.replace(/_/g, ' ')}.`);
    },
    [incidents, role, activeAuthorityOperator.name, firebaseUser, isEffectivelyOffline, pushNotification, logAudit, showToast]
  );

  // Authority Geo-Fence CRUD
  const addGeoFence = useCallback(
    async (zone: Omit<GeoFenceZone, 'id' | 'createdBy' | 'createdAt'>) => {
      const id = `zone_${Date.now()}`;
      const record: GeoFenceZone = {
        ...zone,
        id,
        createdBy: firebaseUser?.uid || activeAuthorityOperator.uid,
        createdAt: new Date().toISOString(),
      };
      setGeoFences((prev) => [record, ...prev]);

      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await setDoc(doc(db, 'geoFences', id), {
            name: record.name.slice(0, 120),
            city: record.city.slice(0, 80),
            geometryType: record.geometryType,
            riskCategory: record.riskCategory,
            centerLat: record.centerLat,
            centerLng: record.centerLng,
            ...(record.radiusMeters ? { radiusMeters: record.radiusMeters } : {}),
            ...(record.polygonPoints ? { polygonPoints: record.polygonPoints } : {}),
            safetyInstructions: record.safetyInstructions.slice(0, 500),
            isOfficial: record.isOfficial,
            active: record.active,
            createdBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Cloud geofence save skipped:', err);
        }
      }

      await logAudit('GEOFENCE_CREATED', 'geoFences', id, `Published ${record.riskCategory} zone "${record.name}"`);
      showToast(`Geo-fence "${record.name}" published to map.`);
    },
    [firebaseUser, activeAuthorityOperator.uid, isEffectivelyOffline, logAudit, showToast]
  );

  const deleteGeoFence = useCallback(
    async (zoneId: string) => {
      const target = geoFences.find((z) => z.id === zoneId);
      setGeoFences((prev) => prev.filter((z) => z.id !== zoneId));
      if (firebaseUser && !isEffectivelyOffline) {
        try {
          await deleteDoc(doc(db, 'geoFences', zoneId));
        } catch {
          // Demo zone
        }
      }
      await logAudit('GEOFENCE_DELETED', 'geoFences', zoneId, `Removed zone ${target?.name || zoneId}`);
      showToast('Geo-fence zone removed.');
    },
    [geoFences, firebaseUser, isEffectivelyOffline, logAudit, showToast]
  );

  const toggleGeoFenceActive = useCallback(
    async (zoneId: string) => {
      setGeoFences((prev) =>
        prev.map((z) => (z.id === zoneId ? { ...z, active: !z.active } : z))
      );
      showToast('Geo-fence status updated.');
    },
    [showToast]
  );

  // Monitored tourist list combining live current tourist + realistic demo roster
  const [touristVerificationOverrides, setTouristVerificationOverrides] = useState<
    Record<string, 'verified' | 'revoked'>
  >({});

  const monitoredTourists = useMemo<MonitoredTouristSummary[]>(() => {
    const activeUid = firebaseUser?.uid || profile.userId;
    const liveActiveInc = incidents.find((i) => i.userId === activeUid && i.status !== 'resolved');

    const currentTouristRow: MonitoredTouristSummary = {
      userId: activeUid,
      touristIdCode: identity.touristIdCode,
      name: profile.fullName,
      nationality: profile.nationality,
      photoUrl: profile.photoUrl || AVATAR_PARTH,
      city: currentCity,
      region: identity.visitingRegion,
      visitDates: `${identity.visitStartDate} – ${identity.visitEndDate}`,
      lat: currentLocation.lat,
      lng: currentLocation.lng,
      locationLabel: currentLocationLabel,
      safetyScore: safetyScore.score,
      zoneStatus: safetyScore.zoneStatus,
      sharingAuthorized: Boolean(activeShareSession || profile.locationConsent),
      verificationStatus:
        touristVerificationOverrides[identity.touristIdCode] || identity.verificationStatus,
      lastUpdated: 'Just now',
      activeIncidentId: liveActiveInc?.id,
    };

    const others = DEMO_MONITORED_TOURISTS.filter((t) => t.userId !== 'demo_tourist_parth').map(
      (t) => ({
        ...t,
        verificationStatus: touristVerificationOverrides[t.touristIdCode] || t.verificationStatus,
      })
    );

    return [currentTouristRow, ...others];
  }, [
    firebaseUser?.uid,
    profile,
    identity,
    currentCity,
    currentLocation,
    currentLocationLabel,
    safetyScore,
    activeShareSession,
    incidents,
    touristVerificationOverrides,
  ]);

  const verifyTouristIdentityByAuthority = useCallback(
    async (touristIdCode: string, status: 'verified' | 'revoked') => {
      setTouristVerificationOverrides((prev) => ({ ...prev, [touristIdCode]: status }));
      if (identity.touristIdCode === touristIdCode) {
        setIdentity((prev) => ({ ...prev, verificationStatus: status }));
      }
      await logAudit('IDENTITY_VERIFICATION_UPDATED', 'touristIdentities', touristIdCode, `Set status to ${status}`);
      showToast(`Tourist ID ${touristIdCode} marked ${status}.`);
    },
    [identity.touristIdCode, logAudit, showToast]
  );

  // Active tourist incident (most recent open SOS for current user)
  const activeTouristIncident = useMemo(() => {
    const uid = firebaseUser?.uid || profile.userId;
    return incidents.find((i) => i.userId === uid && i.status !== 'resolved') || null;
  }, [incidents, firebaseUser?.uid, profile.userId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resolveAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
  }, []);

  // Optional IoT Smart Band simulator
  const toggleIotPairing = useCallback(() => {
    setIotBand((prev) => {
      const nextPaired = !prev.paired;
      showToast(nextPaired ? 'Paired with YatraBand S2 (Simulated BLE).' : 'Disconnected YatraBand S2.');
      return {
        ...prev,
        paired: nextPaired,
        connected: nextPaired,
        lastSyncedAt: new Date().toISOString(),
        emergencyButtonStatus: 'ready',
      };
    });
  }, [showToast]);

  const simulateIotSosButton = useCallback(async () => {
    setIotBand((prev) => ({
      ...prev,
      emergencyButtonStatus: 'pressed',
      lastSyncedAt: new Date().toISOString(),
    }));
    await triggerEmergencySos(
      'threat',
      contacts.filter((c) => c.notifyOnSos).map((c) => c.name)
    );
    window.setTimeout(() => {
      setIotBand((prev) => ({ ...prev, emergencyButtonStatus: 'ready' }));
    }, 3000);
  }, [contacts, triggerEmergencySos]);

  const simulateLiveIncident = useCallback(
    (nearPoint?: LatLngPoint, regionLabel?: string): IncidentRecord => {
      const target = nearPoint || { lat: 22.7242, lng: 75.8648 };
      // Slight realistic spatial jitter (~80-320m) so clusters dynamically grow or merge
      const jitterLat = (Math.random() - 0.5) * 0.0042;
      const jitterLng = (Math.random() - 0.5) * 0.0042;
      const sampleTypes: EmergencyType[] = ['threat', 'medical', 'accident', 'lost'];
      const sampleNames = ['Aarav Kapoor', 'Diya Nair', 'Siddharth Sen', 'Hannah Brooks', 'Vikram Patel'];
      const emergencyType = sampleTypes[Math.floor(Math.random() * sampleTypes.length)];
      const severity: 'high' | 'critical' = emergencyType === 'threat' || emergencyType === 'medical' ? 'critical' : 'high';
      const nowIso = new Date().toISOString();
      const refId = generateIncidentRefId();

      const simulated: IncidentRecord = {
        id: `inc_sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        referenceId: refId,
        userId: `sim_tourist_${Math.floor(1000 + Math.random() * 9000)}`,
        touristName: sampleNames[Math.floor(Math.random() * sampleNames.length)],
        touristIdCode: generateTouristIdCode(),
        emergencyType,
        severity,
        status: 'alert_sent',
        lat: Number((target.lat + jitterLat).toFixed(5)),
        lng: Number((target.lng + jitterLng).toFixed(5)),
        locationLabel: regionLabel ? `${regionLabel} Sector (Simulated Alert)` : 'Indore Corridor Sector (Simulated Alert)',
        notifiedContacts: ['Local Police Dispatch', 'Tourism Helpline (1363)'],
        isDemoMode: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setIncidents((prev) => [simulated, ...prev]);
      setAlerts((prev) => [
        {
          id: `alert_sim_${Date.now()}`,
          userId: simulated.userId,
          category: 'emergency',
          severity,
          title: `Live ${severity.toUpperCase()} Incident · ${refId}`,
          message: `${simulated.touristName} triggered a simulated ${emergencyType} alert near ${simulated.locationLabel}.`,
          zoneName: regionLabel || 'Active Circuit',
          resolved: false,
          createdAt: nowIso,
        },
        ...prev,
      ]);
      showToast(`Simulated ${severity} incident ${refId} added to live hotspot layer.`);
      return simulated;
    },
    [showToast]
  );

  const openPublicShare = useCallback((token: string) => {
    setPublicShareToken(token);
    setSurface('public_share');
  }, []);

  const openPublicVerify = useCallback((code: string) => {
    setPublicVerifyCode(code);
    setSurface('public_verify');
  }, []);

  const value: YatraContextValue = {
    firebaseUser,
    authReady,
    isDemoMode,
    role,
    surface,
    touristView,
    authorityView,
    language,
    setLanguage,
    setSurface,
    setTouristView,
    setAuthorityView,
    signInWithGoogle,
    enterDemoRole,
    logout,
    activeAuthorityOperator,
    publicShareToken,
    publicVerifyCode,
    openPublicShare,
    openPublicVerify,
    profile,
    identity,
    trip,
    updateProfile,
    registerTripAndIdentity,
    currentLocation,
    currentLocationLabel,
    currentCity,
    gpsMode,
    speedKmh,
    inactiveMinutes,
    lastLocationSyncMs,
    geoFences,
    locationHistory,
    safetyScore,
    activeAnomaly,
    dismissAnomalySafe,
    requestAnomalyAssistance,
    moveTouristLocation,
    requestRealGps,
    triggerSimulatedAnomaly,
    contacts,
    addContact,
    toggleContactSos,
    removeContact,
    activeShareSession,
    allShareSessions,
    startLocationSharing,
    stopLocationSharing,
    incidents,
    incidentUpdates,
    activeTouristIncident,
    triggerEmergencySos,
    simulateLiveIncident,
    updateIncidentByAuthority,
    alerts,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    resolveAlert,
    monitoredTourists,
    verifyTouristIdentityByAuthority,
    addGeoFence,
    deleteGeoFence,
    toggleGeoFenceActive,
    auditLogs,
    browserOnline,
    simulatedOffline,
    isEffectivelyOffline,
    setSimulatedOffline,
    offlineQueuedIncidents,
    lastOfflineCacheSync,
    syncOfflineQueueNow,
    iotBand,
    toggleIotPairing,
    simulateIotSosButton,
    toastMessage,
    showToast,
  };

  return <YatraContext.Provider value={value}>{children}</YatraContext.Provider>;
};

export function useYatra(): YatraContextValue {
  const ctx = useContext(YatraContext);
  if (!ctx) throw new Error('useYatra must be used inside YatraProvider');
  return ctx;
}
