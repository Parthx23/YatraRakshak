/**
 * YatraRakshak Firestore Security Rules Adversarial Test Specification
 * Verifies all 12 "Dirty Dozen" attack payloads against the Eight Pillars ruleset.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  { id: 1, name: 'Identity Spoofing on Incident', collection: 'incidents', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'incoming().userId must equal request.auth.uid' },
  { id: 2, name: 'Role Self-Escalation', collection: 'users', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'Non-admin users can only create role == tourist' },
  { id: 3, name: 'Shadow Field Injection', collection: 'emergencyContacts', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'hasOnly() blocks extra fields like isAdmin' },
  { id: 4, name: 'Oversized String Poisoning', collection: 'touristProfiles', operation: 'update', expected: 'PERMISSION_DENIED', rationale: 'isBoundedString enforces strict max lengths' },
  { id: 5, name: 'Path Variable ID Poisoning', collection: 'trips', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'isValidId enforces ^[a-zA-Z0-9_-]+$ <= 128 chars' },
  { id: 6, name: 'PII Blanket List Scraping', collection: 'users', operation: 'list', expected: 'PERMISSION_DENIED', rationale: 'allow list restricted to verified bootstrapped admin' },
  { id: 7, name: 'Incident Status Forgery', collection: 'incidents', operation: 'update', expected: 'PERMISSION_DENIED', rationale: 'Tourists cannot modify status field on update' },
  { id: 8, name: 'Terminal State Tampering', collection: 'incidents', operation: 'update', expected: 'PERMISSION_DENIED', rationale: 'Resolved incidents are locked for non-admins' },
  { id: 9, name: 'Audit Log Deletion', collection: 'auditLogs', operation: 'delete', expected: 'PERMISSION_DENIED', rationale: 'Audit logs are strictly append-only' },
  { id: 10, name: 'Unauthorized Geo-Fence Creation', collection: 'geoFences', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'Only verified authorities/admins can author zones' },
  { id: 11, name: 'Backdated Timestamp Forgery', collection: 'incidents', operation: 'create', expected: 'PERMISSION_DENIED', rationale: 'createdAt must equal server request.time' },
  { id: 12, name: 'Unverified Email Admin Spoof', collection: 'users', operation: 'list', expected: 'PERMISSION_DENIED', rationale: 'isBootstrappedAdmin requires email_verified == true' },
];
