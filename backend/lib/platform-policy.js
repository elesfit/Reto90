// The challenge's calendar is independent of the device clock and of the
// account itself. Other services must have their own server-issued permission.
export const CHALLENGE_ID = "ELESFIT_90";
export const COHORT_STARTS = Object.freeze({
  ene27: "2027-02-01T03:00:00.000Z",
  abr27: "2027-05-10T03:00:00.000Z",
});

export function challengeAccess({ account, enrollment, edition, now = Date.now() }) {
  if (account?.accountStatus !== "active") return { state: "blocked" };
  if (enrollment?.status !== "approved") {
    return { state: enrollment?.status === "pending" ? "pending" : "blocked" };
  }
  if (!Object.hasOwn(COHORT_STARTS, enrollment.groupId)) return { state: "blocked" };
  const cohortStart = Date.parse(COHORT_STARTS[enrollment.groupId]);
  const configuredStart = Date.parse(edition?.startAt);
  const configuredEnd = Date.parse(edition?.endAt);
  if (!Number.isFinite(now) || !Number.isFinite(configuredStart) || !Number.isFinite(configuredEnd)
      || configuredEnd <= configuredStart || !["upcoming", "active", "finished"].includes(edition?.status)) {
    return { state: "blocked" };
  }
  const start = Math.max(cohortStart, configuredStart);
  const end = Math.min(cohortStart + 90 * 86400000, configuredEnd);
  if (end <= start) return { state: "blocked" };
  if (edition.status === "finished" && now < start) return { state: "blocked" };
  const state = edition.status === "finished" || now >= end ? "read-only" : now < start ? "prelaunch" : "read-write";
  return { state, groupId: enrollment.groupId, startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString() };
}
