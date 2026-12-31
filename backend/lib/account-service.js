/**
 * Trusted account workflows. Public access is only through backend/routes.js,
 * which applies strict origin checks, bounded JSON parsing, input validation,
 * shared rate limits and this module's server-side identity/edition checks.
 */
import { normalizeUsername, validateRegistrationInput } from "./account-policy.js";
import { challengeAccess, CHALLENGE_ID } from "./platform-policy.js";
import { betaWindowStatus } from "./beta-policy.js";
import {editionScope,editionDocumentPaths,scopedEditionAccess} from "./edition-scope.js";
import {
  createAuthUser, signInWithEmailAndPassword, sendPasswordReset, sendEmailVerification, deleteAuthUser, verifyFirebaseIdToken,
} from "./firebase-auth-rest.js";
import {
  getPrivateDocument, commitPrivateWrites, firestoreFields,
} from "./firestore-rest.js";
import { createFirebaseCustomToken } from "./google-auth.js";

function stringField(document, name) {
  const value = document?.fields?.[name]?.stringValue;
  return typeof value === "string" ? value : null;
}
function assertEditionId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
    throw new Error("Invalid server edition configuration");
  }
  return value;
}
const defaultDependencies = {
  createAuthUser, signInWithEmailAndPassword, sendPasswordReset, sendEmailVerification, deleteAuthUser, verifyFirebaseIdToken,
  getPrivateDocument, commitPrivateWrites, firestoreFields,
  createFirebaseCustomToken,
};

const PRODUCTION_FIREBASE_API_KEY = "AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk";
export function requiredApiKey(env) {
  const mode = env?.ELESFIT_ENVIRONMENT || "production";
  const projectId = env?.FIREBASE_PROJECT_ID || "elesfit-90";
  const apiKey = env?.FIREBASE_WEB_API_KEY;
  if (!["production", "staging"].includes(mode) ||
      typeof apiKey !== "string" || !apiKey ||
      (mode === "production" && projectId !== "elesfit-90") ||
      (mode === "staging" && (!env?.FIREBASE_PROJECT_ID || projectId === "elesfit-90" || apiKey === PRODUCTION_FIREBASE_API_KEY))) {
    throw new Error("Authentication is not configured");
  }
  return apiKey;
}
export function isStagingApiKey(env) {
  const apiKey = env?.FIREBASE_WEB_API_KEY;
  return (
    env?.ELESFIT_ENVIRONMENT === "staging" &&
    env?.FIREBASE_PROJECT_ID === "elesfit-90-staging" &&
    typeof apiKey === "string" &&
    apiKey.length > 0 &&
    apiKey !== PRODUCTION_FIREBASE_API_KEY
  );
}

/**
 * Creates Auth identity + private username/email indexes + public participant
 * profile + pending enrollment. The edition ID is server configuration only.
 * Firestore documents are created atomically; Auth is compensated only when
 * the write definitively did not commit. Ambiguous outcomes require reconciliation.
 */
export async function registerParticipant(env, input, { editionId, dependencies = defaultDependencies }) {
  const deps = dependencies;
  const { username, email, password, legalVersion } = validateRegistrationInput(input);
  const safeEditionId = assertEditionId(editionId);
  const apiKey = requiredApiKey(env);
  const auth = await deps.createAuthUser(apiKey, email, password);
  if (!auth.ok) {
    // Never disclose whether an email already exists.
    throw new Error("Registration could not be completed");
  }
  const uid = auth.data?.localId;
  const idToken = auth.data?.idToken;
  if (typeof uid !== "string" || !uid || typeof idToken !== "string" || !idToken) {
    if (typeof idToken === "string" && idToken) {
      try { await deps.deleteAuthUser(apiKey, idToken); } catch { /* manual reconciliation may be required */ }
    }
    throw new Error("Registration could not be completed");
  }

  let verification;
  try { verification = await deps.sendEmailVerification(apiKey, idToken); } catch { /* compensated below */ }
  if (!verification?.ok) {
    try { await deps.deleteAuthUser(apiKey, idToken); } catch { /* reconciliation required */ }
    throw new Error("Registration could not be completed");
  }

  const usernamePath = `usernames/${username}`;
  const privatePath = `privateAccounts/${uid}`;
  const participantPath = `participants/${uid}`;
  const enrollmentPath = `enrollments/${safeEditionId}_${uid}`;
  const now = new Date();
  let committed;
  try {
    committed = await deps.commitPrivateWrites(env, [
      { mode: "create", path: usernamePath, fields: deps.firestoreFields({ uid, createdAt: now }) },
      { mode: "create", path: privatePath, fields: deps.firestoreFields({ email, usernameLower: username, createdAt: now, legalAcceptedAt: now, legalVersion }) },
      { mode: "create", path: participantPath, fields: deps.firestoreFields({ usernameLower: username, accountStatus: "active", createdAt: now, updatedAt: now }) },
      { mode: "create", path: enrollmentPath, fields: deps.firestoreFields({ uid, editionId: safeEditionId, status: "pending", createdAt: now }) },
    ]);
  } catch {
    // A lost response can mean the commit succeeded. Do not delete an Auth
    // identity that may already have a complete pending enrollment.
    throw new Error("Registration could not be completed");
  }
  if (committed?.committed !== true) {
    if (committed?.committed === false) {
      try { await deps.deleteAuthUser(apiKey, idToken); } catch { /* reconciliation required */ }
    }
    throw new Error("Registration could not be completed");
  }
  return { ok: true, enrollmentStatus: "pending" };
}

/** Username login never returns the private email address to the browser. */
export async function loginWithUsername(env, usernameInput, password, { dependencies = defaultDependencies } = {}) {
  const deps = dependencies;
  let username;
  try { username = normalizeUsername(usernameInput); }
  catch { throw new Error("Invalid username or password"); }
  if (typeof password !== "string" || password.length < 1 || password.length > 128) {
    throw new Error("Invalid username or password");
  }
  const apiKey = requiredApiKey(env);
  const index = await deps.getPrivateDocument(env, `usernames/${username}`);
  const uid = stringField(index, "uid");
  if (!uid) throw new Error("Invalid username or password");
  const privateAccount = await deps.getPrivateDocument(env, `privateAccounts/${uid}`);
  const email = stringField(privateAccount, "email");
  if (!email) throw new Error("Invalid username or password");
  const signedIn = await deps.signInWithEmailAndPassword(apiKey, email, password);
  if (!signedIn.ok || signedIn.data?.localId !== uid || typeof signedIn.data?.idToken !== "string" || !signedIn.data.idToken) {
    throw new Error("Invalid username or password");
  }
  // signInWithPassword returns credentials, not the canonical emailVerified flag.
  // Validate the newly issued ID token and require the same UID and verified email.
  const identity = await deps.verifyFirebaseIdToken(apiKey, signedIn.data.idToken);
  if (!identity?.ok || identity.uid !== uid || identity.emailVerified !== true) {
    throw new Error("Invalid username or password");
  }
  const participant = await deps.getPrivateDocument(env, `participants/${uid}`);
  if (stringField(participant, "accountStatus") !== "active") {
    throw new Error("Invalid username or password");
  }
  const customToken = await deps.createFirebaseCustomToken(env, uid);
  return { ok: true, customToken };
}

/**
 * Resend the verification email. The caller must prove the password, and the
 * outward result never says whether the account, the password or the pending
 * verification existed.
 */
export async function resendEmailVerification(env, usernameInput, password, { dependencies = defaultDependencies } = {}) {
  const deps = dependencies;
  try {
    const username = normalizeUsername(usernameInput);
    if (typeof password !== "string" || password.length < 1 || password.length > 128) return { ok: true };
    const apiKey = requiredApiKey(env);
    const uid = stringField(await deps.getPrivateDocument(env, `usernames/${username}`), "uid");
    const email = uid && stringField(await deps.getPrivateDocument(env, `privateAccounts/${uid}`), "email");
    if (!email) return { ok: true };
    const signedIn = await deps.signInWithEmailAndPassword(apiKey, email, password);
    const idToken = signedIn?.ok && signedIn.data?.localId === uid ? signedIn.data.idToken : "";
    if (typeof idToken !== "string" || !idToken) return { ok: true };
    const identity = await deps.verifyFirebaseIdToken(apiKey, idToken);
    if (identity?.ok && identity.uid === uid && identity.emailVerified === false) await deps.sendEmailVerification(apiKey, idToken);
  } catch {
    // Deliberately swallow lookup/provider errors for a non-enumerating response.
  }
  return { ok: true };
}

/** Always return the same outward result to avoid username/email enumeration. */
export async function requestPasswordReset(env, usernameInput, { dependencies = defaultDependencies } = {}) {
  const deps = dependencies;
  try {
    const username = normalizeUsername(usernameInput);
    const index = await deps.getPrivateDocument(env, `usernames/${username}`);
    const uid = stringField(index, "uid");
    if (uid) {
      const privateAccount = await deps.getPrivateDocument(env, `privateAccounts/${uid}`);
      const email = stringField(privateAccount, "email");
      if (email) await deps.sendPasswordReset(requiredApiKey(env), email);
    }
  } catch {
    // Deliberately swallow lookup/provider errors for a non-enumerating response.
  }
  return { ok: true, message: "If the account exists, recovery instructions will be sent." };
}


function documentFields(document) {
  const source = document?.fields || {};
  const result = {};
  for (const [key, value] of Object.entries(source)) {
    if (Object.hasOwn(value, "stringValue")) result[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) result[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) result[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "doubleValue")) result[key] = value.doubleValue;
    else if (Object.hasOwn(value, "timestampValue")) result[key] = value.timestampValue;
  }
  return result;
}

/**
 * Server-side gate for sensitive participant operations (e.g. photo upload).
 * The edition ID must come from trusted route/config context, not the body.
 */
async function readPlatformContext(env, idToken, editionId, deps) {
  const safeEditionId = assertEditionId(editionId);
  const apiKey = requiredApiKey(env);
  const identity = await deps.verifyFirebaseIdToken(apiKey, idToken);
  if (!identity.ok) return { ok: false, status: 401 };
  if (identity.emailVerified !== true) return { ok: false, status: 403 };
  const uid = identity.uid;
  const [participantDoc, enrollmentDoc, editionDoc] = await Promise.all([
    deps.getPrivateDocument(env, `participants/${uid}`),
    deps.getPrivateDocument(env, `enrollments/${safeEditionId}_${uid}`),
    deps.getPrivateDocument(env, `editions/${safeEditionId}`),
  ]);
  const account = documentFields(participantDoc);
  const enrollment = documentFields(enrollmentDoc);
  const edition = documentFields(editionDoc);
  // Verify the relationship fields too; do not rely on a coincidentally named doc.
  if (account.accountStatus !== "active") return { ok: false, status: 403 };
  const enrolled = enrollment.uid === uid && enrollment.editionId === safeEditionId ? enrollment : null;
  const now = deps.now ? deps.now() : Date.now();
  let beta = null;
  try { beta = betaWindowStatus(env, now); } catch { return { ok: false, status: 503 }; }
  let challenge = challengeAccess({ account, enrollment: enrolled, edition, now });
  if (beta && ["prelaunch", "read-write", "read-only"].includes(challenge.state)) {
    challenge = beta.ended
      ? { ...challenge, state: "beta-ended", beta }
      : { ...challenge, beta };
  }
  const betaSocialConsent = beta
    ? {
        allowed: account.betaSocialConsent === true,
        acceptedAt: account.betaSocialConsent === true && typeof account.betaSocialConsentAt === "string" && account.betaSocialConsentAt ? account.betaSocialConsentAt : null,
      }
    : null;
  return { ok: true, uid, challenge, now, beta, betaSocialConsent };
}

export async function getPlatformAccess(env, idToken, { dependencies = defaultDependencies,includeSecondEdition=false } = {}) {
  const result = await readPlatformContext(env, idToken, CHALLENGE_ID, dependencies);
  if (!result.ok) return result;
  const response={ ok: true, serverNow: new Date(result.now).toISOString(), modules: {
    reto90: { editionId: CHALLENGE_ID, ...result.challenge, ...(result.betaSocialConsent ? { betaSocialConsent: result.betaSocialConsent } : {}) },
    coaching: { state: "development", allowed: false },
  }};
  if(includeSecondEdition&&secondEditionEnabled(env)){
    // Optional catalog status cannot block the existing E01 dashboard.
    try{
      const scope=editionScope("ELESFIT_90_2027_E02","jun27");
      const access=await readSecondEdition(env,result.uid,scope,result.now,dependencies);
      response.modules.reto90Editions=[{editionId:scope.editionId,groupId:scope.cohortId,state:access.state,startAt:scope.startAt,endAt:scope.endAt,mapAvailable:false}];
    }catch{/* omit E02 rather than misrepresent its enrollment status */}
  }
  return response;
}

function secondEditionEnabled(env){return env?.ELESFIT_ENVIRONMENT==="staging"&&env?.FIREBASE_PROJECT_ID==="elesfit-90-staging"&&env?.ELESFIT_E02_ENABLED==="true";}
async function readSecondEdition(env,uid,scope,now,dependencies){
  const paths=editionDocumentPaths({...scope,uid});
  const [account,enrollment,editionDocument]=await Promise.all([
    dependencies.getPrivateDocument(env,`participants/${uid}`),
    dependencies.getPrivateDocument(env,paths.enrollment),
    dependencies.getPrivateDocument(env,paths.edition),
  ]);
  return scopedEditionAccess({...scope,uid,account:documentFields(account),enrollment:documentFields(enrollment),editionDocument:documentFields(editionDocument),now});
}

// Internal E02 gate. Explicit server-selected scope, no public route yet.
// Legacy E01 authorization stays unchanged while its data is migrated.
export async function authorizeSecondEdition(env,idToken,{editionId,cohortId,write=false,dependencies=defaultDependencies}={}){
  if(!secondEditionEnabled(env))return {ok:false,status:503};
  if(editionId!=="ELESFIT_90_2027_E02"||cohortId!=="jun27")return {ok:false,status:403};
  try{
    const scope=editionScope(editionId,cohortId);
    const identity=await dependencies.verifyFirebaseIdToken(requiredApiKey(env),idToken);
    if(!identity.ok)return {ok:false,status:401};
    if(identity.emailVerified!==true||typeof identity.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(identity.uid))return {ok:false,status:403};
    const uid=identity.uid;
    const now=dependencies.now?+dependencies.now():Date.now();
    const access=await readSecondEdition(env,uid,scope,now,dependencies);
    const allowed=write?access.state==="read-write":["read-write","read-only"].includes(access.state);
    return allowed?{ok:true,...access,now}:{ok:false,status:403};
  }catch{return {ok:false,status:503};}
}

export async function authorizeParticipantEdition(env, idToken, editionId, { write = false, dependencies = defaultDependencies } = {}) {
  if (editionId !== CHALLENGE_ID) return { ok: false, status: 403 };
  const result = await readPlatformContext(env, idToken, editionId, dependencies);
  if (!result.ok) return result;
  const allowed = write ? result.challenge.state === "read-write" : ["read-write", "read-only"].includes(result.challenge.state);
  return allowed ? { ok: true, uid: result.uid, groupId: result.challenge.groupId } : { ok: false, status: 403 };
}

// Baseline is a separate permission, never a grant to use the competition.
export async function authorizeInitialControl(env,idToken,{write=false,dependencies=defaultDependencies}={}) {
  const result=await readPlatformContext(env,idToken,CHALLENGE_ID,dependencies);
  if(!result.ok)return result;
  const allowed=write?result.challenge.state==="prelaunch":["prelaunch","read-write","read-only"].includes(result.challenge.state);
  if(!allowed||!/^[A-Za-z0-9_-]{1,128}$/.test(result.uid))return {ok:false,status:403};
  return {ok:true,uid:result.uid,groupId:result.challenge.groupId};
}

export async function authorizeWeeklyProgress(env,idToken,{write=false,dependencies=defaultDependencies}={}) {
  const result=await readPlatformContext(env,idToken,CHALLENGE_ID,dependencies);
  if(!result.ok)return result;
  const {challenge,uid,now}=result;
  // Los términos dan un día más para la última carga de registros después del día 90.
  const end=Date.parse(challenge.endAt),lateSubmission=challenge.state==="read-only"&&now>=end&&now<end+86400000;
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||!(write?challenge.state==="read-write"||lateSubmission:["read-write","read-only"].includes(challenge.state)))return {ok:false,status:403};
  return {ok:true,uid,groupId:challenge.groupId,now,startAt:challenge.startAt,endAt:challenge.endAt};
}

export async function authorizeCurrentGoal(env,idToken,{write=false,dependencies=defaultDependencies}={}) {
  const result=await readPlatformContext(env,idToken,CHALLENGE_ID,dependencies);
  if(!result.ok)return result;
  const {uid,challenge,now}=result;
  const allowed=write?["prelaunch","read-write"]:["prelaunch","read-write","read-only"];
  if(!allowed.includes(challenge.state)||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))return {ok:false,status:403};
  return {ok:true,uid,groupId:challenge.groupId,now};
}
