# ELESFIT 90 Worker backend

## Current status
The deployed Cloudflare Worker remains a connectivity scaffold. Helper modules in lib/ are building blocks and are not wired to public routes. No authentication or participant access is live.

## Worker secrets required later
- FIREBASE_SERVICE_ACCOUNT_JSON: complete JSON key for a dedicated Google service account in project elesfit-90. Add only through Cloudflare Worker Secrets. Never commit the JSON, paste it into chat, or put it in frontend code.
- FIREBASE_WEB_API_KEY: Firebase Web API key. This is public app configuration, but keep the Worker setting consistent with the frontend project.

Do not create/download a service-account key until IAM permissions and deployment approach have been reviewed. Prefer a dedicated service account, not a project owner or Firebase Admin user. It must be able to sign custom-token JWTs and access Firestore for narrowly scoped server operations. OAuth service-account Firestore REST calls bypass Firestore Security Rules, so IAM and route-level authorization are critical.

## Runtime compatibility
The helpers use Fetch, URL, URLSearchParams, TextEncoder, atob/btoa, and Web Crypto APIs available in Cloudflare Workers. They do not import Node.js modules or an Admin SDK.

## Security boundary
- Never expose service-account JSON, private key, OAuth access token, custom token, ID token, refresh token, password, or private email in logs.
- Do not create a generic Firestore proxy. Routes must use fixed document paths and validated fields.
- Do not expose the usernames index to browser clients.
- Keep Firestore Security Rules deny-by-default until emulator tests are complete.
- Do not deploy these helpers as working authentication endpoints until registration/login flows and tests are implemented.
