export type UserRole = 'tourist' | 'police' | 'tourism' | 'admin';
export type LanguageCode = 'en' | 'hi';
export type RiskLevel = 'safe' | 'warning' | 'danger';
export type EmergencyType = 'medical' | 'threat' | 'accident' | 'lost' | 'other';
export type IncidentStatus =
  | 'pending_delivery'
  | 'alert_sent'
  | 'acknowledged'
  | 'assistance_dispatched'
  | 'resolved';
export type AlertCategory = 'geofence' | 'anomaly' | 'emergency' | 'advisory' | 'identity';
export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  language: LanguageCode;
  isDemoAccount?: boolean;
  createdAt: string;
}

export interface TouristProfile {
  userId: string;
  fullName: string;
  nationality: string;
  phone: string;
  email: string;
  photoUrl: string;
  bloodGroup: string;
  medicalNotes: string;
  locationConsent: boolean;
  notificationsEnabled: boolean;
  dataRetentionDays: number;
  updatedAt: string;
}

export interface TouristIdentity {
  id: string;
  touristIdCode: string;
  userId: string;
  fullName: string;
  nationality: string;
  visitingRegion: string;
  visitStartDate: string;
  visitEndDate: string;
  verificationStatus: 'pending' | 'verified' | 'revoked';
  issuingAuthority: string;
  commitmentHash: string;
  blockchainTxHash: string;
  blockchainSimulated: boolean;
  photoUrl?: string;
  issuedAt: string;
}

export interface TripRecord {
  id: string;
  userId: string;
  destination: string;
  region: string;
  startDate: string;
  endDate: string;
  accommodation: string;
  status: 'planned' | 'active' | 'completed';
  plannedCenter: LatLngPoint;
  createdAt: string;
}

export interface LocationEntry {
  id: string;
  userId: string;
  lat: number;
  lng: number;
  accuracy: number;
  speedKmh: number;
  zoneStatus: RiskLevel;
  zoneName: string;
  recordedAt: string;
}

export interface GeoFenceZone {
  id: string;
  name: string;
  city: string;
  geometryType: 'circle' | 'polygon';
  riskCategory: RiskLevel;
  centerLat: number;
  centerLng: number;
  radiusMeters?: number;
  polygonPoints?: LatLngPoint[];
  safetyInstructions: string;
  isOfficial: boolean;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SafetyScoreFactor {
  id: string;
  label: string;
  impact: number;
  status: RiskLevel;
  detail: string;
}

export interface SafetyScoreSnapshot {
  score: number;
  riskLevel: RiskLevel;
  zoneStatus: RiskLevel;
  zoneName: string;
  summary: string;
  factors: SafetyScoreFactor[];
  recommendations: string[];
  computedAt: string;
}

export interface SafetyAlert {
  id: string;
  userId: string;
  category: AlertCategory;
  severity: SeverityLevel;
  title: string;
  message: string;
  zoneName?: string;
  resolved: boolean;
  createdAt: string;
}

export interface IncidentRecord {
  id: string;
  referenceId: string;
  userId: string;
  touristName: string;
  touristIdCode: string;
  emergencyType: EmergencyType;
  severity: 'medium' | 'high' | 'critical';
  status: IncidentStatus;
  lat: number;
  lng: number;
  locationLabel: string;
  assignedResponder?: string;
  resolutionNotes?: string;
  notifiedContacts: string[];
  isDemoMode: boolean;
  queuedOffline?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentUpdateRecord {
  id: string;
  incidentId: string;
  touristUserId: string;
  status: IncidentStatus;
  note: string;
  updatedByRole: UserRole | 'system';
  updatedByName: string;
  createdAt: string;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  relation: string;
  phone: string;
  notifyOnSos: boolean;
  isOfficial?: boolean;
  createdAt: string;
}

export interface LocationSharingSession {
  id: string;
  userId: string;
  touristName: string;
  shareToken: string;
  contactIds: string[];
  contactNames: string[];
  durationMinutes: number; // 0 = until manually stopped
  active: boolean;
  lat: number;
  lng: number;
  locationLabel: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  category: AlertCategory;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface AuthorityOperator {
  uid: string;
  name: string;
  email: string;
  role: 'police' | 'tourism' | 'admin';
  department: string;
  badgeNumber: string;
  jurisdiction: string;
  avatarUrl: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorRole: UserRole;
  action: string;
  targetCollection: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface MonitoredTouristSummary {
  userId: string;
  touristIdCode: string;
  name: string;
  nationality: string;
  photoUrl: string;
  city: string;
  region: string;
  visitDates: string;
  lat: number;
  lng: number;
  locationLabel: string;
  safetyScore: number;
  zoneStatus: RiskLevel;
  sharingAuthorized: boolean;
  verificationStatus: 'verified' | 'pending' | 'revoked';
  lastUpdated: string;
  activeIncidentId?: string;
}

export interface AnomalyDetectionResult {
  detected: boolean;
  engineVersion: 'rule_based_v1_mvp';
  mlAdapterReady: true;
  type?: 'restricted_zone' | 'route_deviation' | 'prolonged_inactivity' | 'unusual_speed' | 'erratic_pattern';
  severity?: SeverityLevel;
  title?: string;
  description?: string;
  confidenceLabel?: string;
  detectedAt?: string;
}

export interface IoTSmartBandState {
  paired: boolean;
  deviceName: string;
  deviceId: string;
  connected: boolean;
  batteryPercent: number;
  heartRateBpm: number;
  lastSyncedAt: string;
  emergencyButtonStatus: 'ready' | 'pressed' | 'cooldown';
  isSimulated: true;
}

export type TouristView =
  | 'home'
  | 'tourist_id'
  | 'alerts'
  | 'profile'
  | 'share_location'
  | 'sos'
  | 'safety_score'
  | 'incidents'
  | 'ai_assistant'
  | 'offline_mode'
  | 'iot_band'
  | 'verify_id'
  | 'onboarding';

export type AuthorityView =
  | 'overview'
  | 'tourists'
  | 'incidents'
  | 'geofences'
  | 'analytics'
  | 'audit';
