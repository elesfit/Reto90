# ELESFIT 90 Worker backend

## Current status
The deployed Cloudflare Worker remains a connectivity scaffold. In this branch, `cloudflare-worker.js` and `routes.js` contain guarded route implementations, but they are not deployed. No authentication or participant access is live.

## Worker secrets required later
- FIREBASE_SERVICE_ACCOUNT_JSON: complete JSON key for a dedicated Google service account in project elesfit-90. Add only through Cloudflare Worker Secrets. Never commit the JSON, paste it into chat, or put it in frontend code.
- FIREBASE_WEB_API_KEY: Firebase Web API key. This is public app configuration, but keep the Worker setting consistent with the frontend project.
- ADMIN_UID_ALLOWLIST: comma-separated exact Firebase UIDs permitted to administer the app. Do not configure until the account owner is verified out-of-band and the matching Auth custom claim is assigned through a privileged, audited process.

Do not create/download a service-account key until IAM permissions and deployment approach have been reviewed. Prefer a dedicated service account, not a project owner or Firebase Admin user. It must be able to sign custom-token JWTs and access Firestore for narrowly scoped server operations. OAuth service-account Firestore REST calls bypass Firestore Security Rules, so IAM and route-level authorization are critical.

## Authentication helper boundary
- `verifyFirebaseIdToken()` delegates ID-token validation to Firebase Identity Toolkit `accounts:lookup` and returns canonical UID + verified-email state. Admin custom claims are queried separately through a developer-authenticated Identity Toolkit lookup using the service account; the Worker never decodes an unverified JWT payload or assumes end-user lookup returns claims.
- Admin authorization requires a verified ID token, verified email, `admin: true` Auth custom claim obtained through the privileged lookup, and exact UID membership in `ADMIN_UID_ALLOWLIST`. The admin API is implemented in this branch: list pending, approve to `ene27`/`abr27`, reject with reason, suspend/reactivate accounts by username, save trainer ranking reviews by username (score, strength, completed controls), and list sanitized audit events. Ranking review writes require an active participant with current ranking consent and an approved enrollment in a valid cohort, and commit the private review + audit record atomically. Each mutation and append-only audit event are written together through Firestore `documents:commit` with an `updateTime` precondition. All admin routes require `ADMIN_LIMITER` and fail closed when it is absent.
- This is not an authorization decision for participant access. Each participant route must load the participant and specific edition enrollment using fixed server-generated paths, then enforce account `active`, enrollment `approved`, and edition state as appropriate.
- `account-service.js` contains registration with pending enrollment, username/password login, non-enumerating password recovery, and server-side edition authorization. Registration never accepts a UID, role, account status, enrollment status, edition ID, or payment approval from the browser as authoritative data.
- All account, edition, ranking and administrative routes fail closed when their Cloudflare Rate Limiting binding is absent. Six bindings are required: `REGISTER_LIMITER`, `LOGIN_LIMITER`, `RECOVERY_LIMITER`, `EDITION_LIMITER`, `RANKING_LIMITER`, `ADMIN_LIMITER`. Actual bindings, thresholds and route-specific keys have NOT been provisioned; shared rate limiting remains a release blocker. Do not substitute per-isolate in-memory counters.
- HTTP body limits, input validation, generic authentication errors, username reservation, Firestore serialization, and best-effort compensation are implemented and tested. HTTP boundary helpers require `application/json` for parsed request bodies and enforce a strict CORS preflight allowlist: canonical `https://elesfit.com.ar` origin, `POST` only, and `content-type` / `authorization` headers.

## Runtime compatibility
The helpers use Fetch, URL, URLSearchParams, TextEncoder, atob/btoa, and Web Crypto APIs available in Cloudflare Workers. They do not import Node.js modules or an Admin SDK.

## Security boundary
- Never expose service-account JSON, private key, OAuth access token, custom token, ID token, refresh token, password, or private email in logs.
- Do not create a generic Firestore proxy. Routes must use fixed document paths and validated fields.
- Do not expose the usernames index to browser clients.
- Verify bearer ID tokens server-side through Firebase Identity Toolkit; never trust a UID sent in the request body.
- Keep Firestore Security Rules deny-by-default until emulator tests are complete.
- Do not deploy these helpers as working authentication endpoints until shared rate limiting is provisioned, the service-account IAM/signing approach is reviewed, and frontend integration plus end-to-end tests are complete.

## API routes and activation
See `docs/configuracion-despliegue-worker.md` for endpoint contracts, required rate-limit bindings, secret handling, minimum IAM guidance and the manual activation sequence. The admin API exists in this branch but is not deployed; the static admin panel under `mapa/admin/` supports enrollment decisions, account suspension/reactivation, trainer ranking reviews and audit browsing, but requires a verified admin claim and configured allowlist. Trainer review updates are restricted to active participants with approved enrollment and are audited atomically; an existing valid ranking snapshot is recomputed in the same Firestore commit. The admin policy validates only `ene27` / `abr27`. Approval/rejection uses atomic conditional Firestore commits; do not replace them with read-then-PATCH.

The latest completed CI run on the admin/cohort implementation passed 90 backend tests, 49 browser/client tests and 8 Firestore Rules Emulator tests (147 total), all passing. The branch is not deployed. Admin identity provisioning, Cloudflare bindings, staging validation, photo migration/storage, offline access isolation, anti-fraud controls and physical Android testing remain release blockers.

## Ranking API — implementation status
- `POST /v1/ranking/consent` records or withdraws public-ranking consent for the authenticated participant.
- `POST /v1/ranking/progress` derives UID from the verified Firebase bearer token, checks active account + approved edition + ranking consent, validates progress fields and calculates weighted score on the server.
- `GET /v1/ranking/leaderboard` returns public display names, position, score, eligibility and update time, rechecking current account, consent, approved enrollment and edition lifecycle.
- The score is 40% coach review, 30% strength, 30% compliance; compliance is currently 80% workout completion and 20% achieved step-goal days. Eligibility requires at least 80% planned workouts and all four controls.
- Progress counters remain partly client-supplied and are not fraud-proof. Edition authorization now returns the server-assigned cohort; the client cannot change it. Ranking progress stores that cohort and the leaderboard is filtered server-side to the authenticated participant’s assigned cohort. It must not be treated as official or used for prizes until coach review and anti-fraud controls are implemented.

These routes are code only. They are not deployed. Cloudflare limiter bindings, Firestore service-account access, rules, emulator tests, real data schema and end-to-end client integration remain release blockers.
