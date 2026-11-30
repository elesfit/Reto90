# ELESFIT 90 Worker backend

## Current status
The deployed Cloudflare Worker remains a connectivity scaffold. In this branch, `cloudflare-worker.js` and `routes.js` now contain the guarded route implementation, but it is not deployed. No authentication or participant access is live.

## Worker secrets required later
- FIREBASE_SERVICE_ACCOUNT_JSON: complete JSON key for a dedicated Google service account in project elesfit-90. Add only through Cloudflare Worker Secrets. Never commit the JSON, paste it into chat, or put it in frontend code.
- FIREBASE_WEB_API_KEY: Firebase Web API key. This is public app configuration, but keep the Worker setting consistent with the frontend project.

Do not create/download a service-account key until IAM permissions and deployment approach have been reviewed. Prefer a dedicated service account, not a project owner or Firebase Admin user. It must be able to sign custom-token JWTs and access Firestore for narrowly scoped server operations. OAuth service-account Firestore REST calls bypass Firestore Security Rules, so IAM and route-level authorization are critical.

## Authentication helper boundary

- `verifyFirebaseIdToken()` delegates ID-token validation to Firebase Identity Toolkit over HTTPS and returns only the canonical UID plus email-verification state.
- This is not an authorization decision. Each route must load the participant and the specific edition enrollment using fixed server-generated paths, then enforce account `active`, enrollment `approved`, and edition state as appropriate.
- `account-service.js` contains registration with pending enrollment, username/password login, non-enumerating password recovery, and server-side edition authorization. `routes.js` exposes only fixed POST endpoints for registration, login, recovery and edition authorization; the edition ID is server-configured. Login/recovery failures are generic, and all account and edition authorization routes fail closed when their Cloudflare Rate Limiting binding is absent. Ranking reads and writes also use the shared ranking limiter. These are internal workflows only; the public Worker still exposes no account routes. HTTP body limits, input validation, generic authentication errors, username reservation, Firestore serialization, and best-effort compensation are implemented and tested. A fail-closed adapter for Cloudflare Rate Limiting bindings now exists in `lib/rate-limit.js` with unit tests. The actual bindings, thresholds and route-specific keys have NOT been provisioned; shared rate limiting remains a release blocker before exposing login, registration, or recovery routes. Missing or malformed bindings deny the operation. Do not substitute per-isolate in-memory counters.
- Registration must never accept a UID, role, account status, enrollment status, edition ID, or payment approval from the browser as authoritative data.\n- HTTP boundary helpers now require `application/json` for parsed request bodies and enforce a strict CORS preflight allowlist: canonical `https://elesfit.com.ar` origin, `POST` only, and `content-type` / `authorization` headers. This remains helper-level coverage; no public routes are connected.

## Runtime compatibility
The helpers use Fetch, URL, URLSearchParams, TextEncoder, atob/btoa, and Web Crypto APIs available in Cloudflare Workers. They do not import Node.js modules or an Admin SDK.

## Security boundary
- Never expose service-account JSON, private key, OAuth access token, custom token, ID token, refresh token, password, or private email in logs.
- Do not create a generic Firestore proxy. Routes must use fixed document paths and validated fields.
- Do not expose the usernames index to browser clients.
- Verify bearer ID tokens server-side through Firebase Identity Toolkit `accounts:lookup`; never trust a UID sent in the request body. The helper returns the canonical UID, but route handlers must still check account and enrollment state.
- Keep Firestore Security Rules deny-by-default until emulator tests are complete.
- Do not deploy these helpers as working authentication endpoints until shared rate limiting is provisioned, the service-account IAM/signing approach is reviewed, and frontend integration plus end-to-end tests are complete. Mocked workflow tests cover pending registration, username collision cleanup, partial-write compensation, private username login, suspended accounts, generic recovery, invalid identity, pending enrollment, and edition authorization. The Firestore rules now also enforce edition date windows for reads and writes; they remain an un-deployed draft pending Emulator Suite validation.


## API routes and activation

See `docs/configuracion-despliegue-worker.md` for endpoint contracts, required rate-limit bindings, secret handling, minimum IAM guidance and the manual activation sequence. The route tests are included in `npm test`. The latest CI run on 2026-11-30 passed 82 backend unit tests, 48 browser/client tests (including an HTML script-balance regression test), and 8 Firestore Rules Emulator tests, including an RS256 signature verification test for Firebase custom tokens. The Firestore emulator tests cover verified-email access, public edition metadata allowlisting, participant isolation and lifecycle state. The `auth-access-control` branch now gates the map behind Firebase Auth + Worker edition authorization, partitions local state by UID and edition, and includes a participant ranking-consent UI plus progress snapshot integration. The ranking UI and sync code are not active in production until the Worker is deployed and its shared rate-limit bindings and service-account secrets are configured. The admin approval workflow is specified in docs/administracion-segura.md but has no endpoints or panel. Photo migration/storage and offline access isolation are also pending; do not deploy these routes or rules as a complete participant experience until those parts are implemented and tested.


## Ranking API — implementation status

The authentication branch now includes a first server-side Firestore ranking implementation:
- `POST /v1/ranking/consent` records or withdraws public-ranking consent for the authenticated participant. The public display name is separate from the private username.
- `POST /v1/ranking/progress` derives the participant UID from the verified Firebase bearer token, checks active account + approved edition + ranking consent, validates progress fields, and calculates the weighted score on the server.
- `GET /v1/ranking/leaderboard` returns only public display names, position, score, eligibility and update time. It rechecks current account, consent, approved enrollment and edition lifecycle before returning each entry.
- Ranking snapshots and coach-review scores are stored in Firestore under the fixed `ELESFIT_90` edition paths. The participant request cannot set the coach-review score, group, UID, public display name, or eligibility.

The ranking policy implements 40% coach review, 30% strength, 30% compliance; compliance is currently 80% workout completion and 20% achieved step-goal days. Eligibility requires at least 80% of planned workouts and all four controls. The client currently derives progress counters from the authenticated participant map: required workout sessions, achieved step-goal days, completed controls, and a provisional strength score based on improvements across the five day-one tests (flexions, squats, plank, goblet reps and goblet load). The 30% strength score is an average of positive percentage improvements, each capped at 100. These client-supplied values are validated but are not independently fraud-proof. A later hardening pass must derive as much as possible from server-verified progress events and device submissions. The ranking backend is a single edition-wide leaderboard; server-side cohort assignment/group-specific ranking remains pending.

These routes are code only. They are not deployed. Cloudflare `EDITION_LIMITER` and `RANKING_LIMITER` bindings are required for edition authorization and ranking reads/writes; missing rate-limit bindings fail closed. Firestore service-account access, rules, emulator tests, real data schema and end-to-end client integration remain release blockers. Do not publish or expose these routes before those checks pass.
