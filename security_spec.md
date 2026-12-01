# YatraRakshak Security Specification (Phase 0 TDD)

## Data Invariants

1. **Identity Integrity**: No user may create or mutate a personal record (`users`, `touristProfiles`, `touristIdentities`, `trips`, `locationHistory`, `safetyScores`, `alerts`, `incidents`, `emergencyContacts`, `locationSharingSessions`, `notifications`) with a `userId` / `uid` different from `request.auth.uid` (unless acting as a verified Authority/Admin on permitted operations).
2. **Role Escalation Guard**: Standard users cannot self-assign `role: "admin"`, `"police"`, or `"tourism"` in `/users/{userId}` or create `/authorityUsers/{authorityId}` documents.
3. **PII Isolation**: User profiles, phone numbers, emergency contacts, and GPS history are readable only by the document owner or verified authority/admin accounts—never via blanket `isSignedIn()` list queries.
4. **Incident State Integrity**: Incidents cannot be mutated once in terminal `resolved` state except by verified Admins; non-admin tourists can only create incidents with initial status `alert_sent` or `pending_delivery` and cannot forge `acknowledged` or `assistance_dispatched` statuses.
5. **Immutable Audit Trail**: `auditLogs` and `incidentUpdates` are append-only; no client can update or delete historical entries.
6. **Path & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), every string enforces explicit `.size()` limits, every array enforces bounded `.size()` limits, and server timestamps (`request.time`) are enforced on creation/update timestamps.

## Dirty Dozen Adversarial Payloads

1. **Identity Spoofing on Incident**: Tourist A creates `/incidents/inc_1` with `userId: "tourist_B"`. Expected: `PERMISSION_DENIED`.
2. **Role Self-Escalation**: Tourist creates `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Tourist creates `/emergencyContacts/c1` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **Oversized String Poisoning**: Tourist updates `/touristProfiles/{uid}` with 100KB `medicalNotes`. Expected: `PERMISSION_DENIED`.
5. **ID Poisoning**: Creating `/trips/../../evil` or 200-char ID. Expected: `PERMISSION_DENIED`.
6. **PII Blanket List Scraping**: Non-admin tourist lists `/users` or `/touristProfiles`. Expected: `PERMISSION_DENIED`.
7. **Incident Status Forgery**: Tourist updates own incident to `status: "assistance_dispatched"`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Tampering**: Non-admin modifies an already `resolved` incident. Expected: `PERMISSION_DENIED`.
9. **Audit Log Deletion**: Non-admin deletes `/auditLogs/log_1`. Expected: `PERMISSION_DENIED`.
10. **Unauthorized Geo-Fence Creation**: Standard tourist creates `/geoFences/zone_1`. Expected: `PERMISSION_DENIED`.
11. **Backdated Timestamp Forgery**: Creating an incident with `createdAt` in 2020 instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Unverified Admin Email Spoof**: Account with `email_verified: false` attempts admin read. Expected: `PERMISSION_DENIED`.
