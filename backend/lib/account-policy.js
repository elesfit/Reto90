/**
 * Pure account and enrollment policy. This module performs no I/O and never
 * trusts role, UID, edition, or approval values supplied by a browser.
 */

export function normalizeUsername(value) {
  if (typeof value !== "string") throw new Error("Invalid username");
  const username = value.trim().normalize("NFKC").toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) {
    throw new Error("Invalid username");
  }
  return username;
}

export const CURRENT_LEGAL_VERSION = "2026-12-e01-v1";

export function validateRegistrationInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid registration data");
  }
  const username = normalizeUsername(input.username);
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = input.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid registration data");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new Error("Invalid registration data");
  }
  if (input.legalAccepted !== true || input.legalVersion !== CURRENT_LEGAL_VERSION) {
    throw new Error("Legal acceptance is required");
  }
  // Return only identity credentials and legal proof. Never copy caller-supplied role/status/UID.
  return { username, email, password, legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION };
}

export function canAccessEdition({ account, enrollment, edition, now = Date.now() }) {
  if (!account || account.accountStatus !== "active") return false;
  if (!enrollment || enrollment.status !== "approved") return false;
  if (!edition || typeof edition.status !== "string") return false;
  if (edition.status === "finished") return true; // historical, read-only policy
  if (edition.status !== "active") return false;
  const startsAt = Date.parse(edition.startAt);
  const endsAt = Date.parse(edition.endAt);
  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) return false;
  return now >= startsAt && now < endsAt;
}

export function canWriteEdition({ account, enrollment, edition, now = Date.now() }) {
  if (!account || account.accountStatus !== "active") return false;
  if (!enrollment || enrollment.status !== "approved") return false;
  if (!edition || edition.status !== "active") return false;
  const startsAt = Date.parse(edition.startAt);
  const endsAt = Date.parse(edition.endAt);
  return Number.isFinite(startsAt) && Number.isFinite(endsAt) &&
    endsAt > startsAt && now >= startsAt && now < endsAt;
}
