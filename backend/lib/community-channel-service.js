/**
 * Canal: solo escribe Leandro (panel de administración); quienes participan
 * leen y reaccionan. No admite respuestas. Cada mensaje puede ir a todas las
 * ediciones o a una sola. Publicar y borrar quedan en adminAudit.
 */
import { authorizeAdministrator } from "./admin-service.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import { cleanChannelMessage, isDocId, postId, reactionCounts, reactionOf } from "./community-policy.js";
import { SPACE_PATH, CLEANUP_PATH, channelPath, communityContext, communityDefaults, fieldsOf } from "./community-service.js";

const EDITION_ID = "ELESFIT_90", CHANNEL = `${SPACE_PATH}/channel`, READ_SIZE = 30, SCAN_SIZE = 100;
const idOf = (document) => String(document?.name || "").split("/").pop();
const message = (id, m) => ({ id, text: m.text || "", createdAt: m.createdAt || null, fuerza: Math.max(0, m.fuerza || 0), reactions: reactionCounts(m) });

/** Se puede leer sin sumarse a la comunidad; reaccionar pide haberse sumado. */
export async function readCommunityChannel(env, idToken, { dependencies = {} } = {}) {
  const deps = { ...communityDefaults, ...dependencies };
  const c = await communityContext(env, idToken, deps, { member: false });
  if (!c.ok) return c;
  const page = await deps.listPrivateDocuments(env, CHANNEL, SCAN_SIZE, "");
  const list = (page.documents || []).map((d) => ({ id: idOf(d), m: fieldsOf(d) }))
    .filter(({ id, m }) => isDocId(id) && (!m.edition || m.edition === c.groupId)).slice(0, READ_SIZE);
  const mine = c.active ? await Promise.all(list.map(({ id }) => deps.getPrivateDocument(env, `${channelPath(id)}/fuerza/${c.uid}`))) : [];
  return { ok: true, messages: list.map(({ id, m }, i) => ({ ...message(id, m), myReaction: reactionOf(mine[i] && fieldsOf(mine[i])) })) };
}

/**
 * Para el aviso del teléfono: solo el identificador del último mensaje de la edición.
 * Es público a propósito, sin texto ni datos de nadie. El teléfono lo compara con el último que vio.
 */
export async function latestChannelMessage(env, groupId, { dependencies = {} } = {}) {
  const deps = { ...communityDefaults, ...dependencies };
  if (!ALLOWED_GROUP_IDS.includes(groupId)) return { ok: false, status: 400 };
  const page = await deps.listPrivateDocuments(env, CHANNEL, 20, "");
  const ultimo = (page.documents || []).find((d) => { const e = fieldsOf(d).edition; return isDocId(idOf(d)) && (!e || e === groupId); });
  return { ok: true, id: ultimo ? idOf(ultimo) : "" };
}

const adminDefaults = { ...communityDefaults, authorizeAdmin: authorizeAdministrator, auditId: () => crypto.randomUUID() };
const audit = (deps, actorUid, action, edition, from, to, reason, now) => ({ mode: "create", path: `adminAudit/${deps.auditId()}`,
  fields: deps.firestoreFields({ actorUid, action, editionId: EDITION_ID, ...(edition ? { groupId: edition } : {}), fromStatus: from, toStatus: to, reason, createdAt: now }) });

export async function listChannelMessages(env, idToken, { dependencies = {} } = {}) {
  const deps = { ...adminDefaults, ...dependencies };
  if (!await deps.authorizeAdmin(env, idToken)) return { ok: false, status: 403 };
  const page = await deps.listPrivateDocuments(env, CHANNEL, SCAN_SIZE, "");
  return { ok: true, items: (page.documents || []).filter((d) => isDocId(idOf(d))).map((d) => { const m = fieldsOf(d); return { ...message(idOf(d), m), groupId: m.edition || "" }; }) };
}

export async function publishChannelMessage(env, idToken, input, { dependencies = {} } = {}) {
  const deps = { ...adminDefaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["text", "groupId"].includes(k))) throw new Error("Pedido inválido");
  const text = cleanChannelMessage(input.text), edition = input.groupId ?? "";
  if (edition !== "" && !ALLOWED_GROUP_IDS.includes(edition)) throw new Error("Edición inválida");
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  const ms = Number(deps.now()), now = new Date(ms), id = postId(ms, deps.random(8));
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "create", path: channelPath(id), fields: deps.firestoreFields({ text, edition, fuerza: 0, createdAt: now }) },
    audit(deps, actorUid, "community.channel.publicar", edition, "nuevo", "publicado", "Mensaje del canal", now)]);
  return committed.committed ? { ok: true, item: { ...message(id, { text, createdAt: now.toISOString() }), groupId: edition } } : { ok: false, status: 409 };
}

export async function deleteChannelMessage(env, idToken, input, { dependencies = {} } = {}) {
  const deps = { ...adminDefaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).length !== 1 || !isDocId(input.id)) throw new Error("Pedido inválido");
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  const document = await deps.getPrivateDocument(env, channelPath(input.id));
  if (!document) return { ok: false, status: 404 };
  // Las reacciones que colgaban del mensaje las borra la tarea programada.
  const committed = await deps.commitPrivateWrites(env, [{ mode: "delete", path: channelPath(input.id) },
    { mode: "create", path: `${CLEANUP_PATH}/canal.${input.id}`, fields: deps.firestoreFields({ channel: input.id }) },
    audit(deps, actorUid, "community.channel.borrar", fieldsOf(document).edition || "", "publicado", "borrado", "Mensaje del canal", new Date(Number(deps.now())))]);
  return committed.committed ? { ok: true, id: input.id } : { ok: false, status: 409 };
}
