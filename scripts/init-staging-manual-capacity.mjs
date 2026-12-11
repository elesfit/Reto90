#!/usr/bin/env node
// Usage (staging only, never production):
//   ELESFIT_ENVIRONMENT=staging FIREBASE_PROJECT_ID=elesfit-90-staging \
//   FIREBASE_SERVICE_ACCOUNT_FILE=/ruta/local/cuenta-staging.json \
//   node scripts/init-staging-manual-capacity.mjs
// Safe to run repeatedly: creates the counter only if it is missing and prints
// the stored counts. It never overwrites, resets or edits an existing counter.
// The service-account file stays on the operator's machine; nothing is printed
// except the document path and the four integer counts.
import { readFile } from "node:fs/promises";
import { ensureManualCapacityCounter } from "../backend/lib/manual-capacity-init.js";

const file = process.env.FIREBASE_SERVICE_ACCOUNT_FILE;
if (!file) { console.error("Falta FIREBASE_SERVICE_ACCOUNT_FILE (cuenta de servicio de staging)."); process.exit(2); }
const env = {
  ELESFIT_ENVIRONMENT: process.env.ELESFIT_ENVIRONMENT,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_SERVICE_ACCOUNT_JSON: await readFile(file, "utf8"),
};
try {
  const result = await ensureManualCapacityCounter(env);
  console.log(JSON.stringify({ path: result.path, created: result.created, counts: result.counts }));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
