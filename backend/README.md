# ELESFIT 90 Worker backend

## Current status
The deployed Cloudflare Worker remains a connectivity scaffold. In this branch, `cloudflare-worker.js` and `routes.js` contain guarded route implementations, but they are not deployed. No authentication or participant access is live.

## Worker secrets required later
- FIREBASE_SERVICE_ACCOUNT_JSON: complete JSON key for a dedicated Google service account in project elesfit-90. Add only through Cloudflare Worker Secrets. Never commit the JSON, paste it into chat, or put it in frontend code.
- FIREBASE_WEB_API_KEY: Firebase Web API key. This is public app configuration, but keep the Worker setting consistent with the frontend project.
- ADMIN_UID_ALLOWLIST: comma-separated exact Firebase UIDs permitted to administer the app. Do not configure until the account owner is verified out-of-band and the matching Auth custom claim is assigned through a privileged, audited process.

Do not create/download a service-account key until IAM permissions and deployment approach have been reviewed. Prefer a dedicated service account, not a project owner or Firebase Admin user. It must be able to sign custom-token JWTs and access Firestore for narrowly scoped server operations. OAuth service-account Firestore REST calls bypass Firestore Security Rules, so IAM and route-level authorization are critical.

## Authentication helper boundary
- `verifyFirebaseIdToken()` delegates ID-token validation to Firebase Identity Toolkit `accounts:lookup`; it returns the canonical UID, verified-email state, and the Auth-managed `admin` custom claim from the verified account record. The Worker must never decode an unverified JWT payload and trust its claims.
- Admin authorization must require all three checks: verified ID token, verified email + `admin: true` Auth custom claim + exact UID membership in `ADMIN_UID_ALLOWLIST`. The pure policy and tests for claim extraction, allowlist matching and closed cohort IDs are implemented. No admin middleware or route uses them yet.
- This is not an authorization decision for participant access. Each participant route must load the participant and specific edition enrollment using fixed server-generated paths, then enforce account `active`, enrollment `approved`, and edition state as appropriate.
- `account-service.js` contains registration with pending enrollment, username/password login, non-enumerating password recovery, and server-side edition authorization. Registration never accepts a UID, role, account status, enrollment status, edition ID, or payment approval from the browser as authoritative data.
- All account, edition and ranking routes fail closed when their Cloudflare Rate Limiting binding is absent. Actual bindings, thresholds and route-specific keys have NOT been provisioned; shared rate limiting remains a release blocker. Do not substitute per-isolate in-memory counters.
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
See `docs/configuracion-despliegue-worker.md` for endpoint contracts, required rate-limit bindings, secret handling, minimum IAM guidance and the manual activation sequence. The admin approval workflow is still design-only: there are no admin endpoints or panel. The admin policy now validates only the configured cohort IDs (`ene27`, `abr27`) and has a pure exact-UID allowlist helper. Administrative writes must use Firestore transactions to commit enrollment state and audit event atomically; a read-then-PATCH sequence is not acceptable.

The latest previously verified CI run passed 82 backend unit tests, 48 browser/client tests and 8 Firestore Rules Emulator tests. New admin-claim and cohort-policy tests have been added since that run and must be rerun before treating the branch as green. The branch is not deployed. Photo migration/storage, offline access isolation, server-side cohort assignment and physical Android testing remain release blockers.

## Ranking API — implementation status
- `POST /v1/ranking/consent` records or withdraws public-ranking consent for the authenticated participant.
- `POST /v1/ranking/progress` derives UID from the verified Firebase bearer token, checks active account + approved edition + ranking consent, validates progress fields and calculates weighted score on the server.
- `GET /v1/ranking/leaderboard` returns public display names, position, score, eligibility and update time, rechecking current account, consent, approved enrollment and edition lifecycle.
- The score is 40% coach review, 30% strength, 30% compliance; compliance is currently 80% workout completion and 20% achieved step-goal days. Eligibility requires at least 80% planned workouts and all four controls.
- Progress counters remain partly client-supplied and are not fraud-proof. The leaderboard is currently edition-wide; it must not be treated as official or used for prizes until admin approval, server-assigned cohorts, coach review and anti-fraud controls are implemented.

These routes are code only. They are not deployed. Cloudflare limiter bindings, Firestore service-account access, rules, emulator tests, real data schema and end-to-end client integration remain release blockers.
