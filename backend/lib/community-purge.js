/**
 * Borrado definitivo de la comunidad: a los 30 días de salir se elimina todo
 * lo que la persona publicó (publicaciones con sus fotos, comentarios y lo que
 * colgaba de ellos), sus «fuerza», sus reportes, sus amistades y bloqueos, su
 * identificador público y su perfil de comunidad. Volver antes lo cancela.
 *
 * Lo corre la tarea programada del Worker. Es idempotente: si se corta a la
 * mitad, la próxima corrida sigue desde lo que quedó en el índice.
 */
import { getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields } from "./firestore-rest.js";
import { COMMUNITY_RETENTION_DAYS, CHISPA_REVIEW_DAYS, isChispaId, chispaLive, FEATURED_COMMENT_MIN, isHandle, isDocId, reactionOf, shiftReaction } from "./community-policy.js";
import { SPACE_PATH, CHISPAS_PATH, contentPath, LEAVING_PATH, REVIEW_PATH, PHOTO_REVIEW_PATH, COMMUNITY_SPACE, CLEANUP_PATH, channelPath, photoPath, facePath, reviewKey, memberPath, fieldsOf, trailPath, handlePath, profileReviewKey } from "./community-service.js";

const DAY = 86_400_000;
const defaults = { getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields, now: () => Date.now() };
const CLEAR_TOP = { topComment: "", topUid: "", topWho: "", topName: "", topText: "", topFuerza: 0 };
const idOf = (document) => String(document?.name || "").split("/").pop();
const inSpace = (path) => typeof path === "string" && path.startsWith(SPACE_PATH + "/") && !path.includes("..");

async function listAll(env, deps, path, pages = 20, showMissing = false) {
  const docs = [];
  let token = "";
  for (let i = 0; i < pages; i++) {
    const page = await deps.listPrivateDocuments(env, path, 100, token, showMissing);
    docs.push(...(page.documents || []));
    token = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!token) break;
  }
  if(token)throw new Error("Límite de paginación de limpieza");
  return docs;
}
async function deleteAll(env, deps, paths) {
  for (let i = 0; i < paths.length; i += 10) {
    const { committed } = await deps.commitPrivateWrites(env, paths.slice(i, i + 10).map((path) => ({ mode: "delete", path })));
    if (!committed) throw new Error("Borrado incompleto");
  }
}
/** Suma o resta en un contador con precondición; si otro lo cambió entre medio, reintenta. */
async function adjust(env, deps, path, change) {
  for (let i = 0; i < 3; i++) {
    const document = await deps.getPrivateDocument(env, path);
    if (!document?.updateTime) return;
    const fields = change(fieldsOf(document));
    if (!fields) return;
    const { committed } = await deps.commitPrivateWrites(env, [{ mode: "update", path, updateTime: document.updateTime, fields: deps.firestoreFields(fields) }]);
    if (committed) return;
  }
  throw new Error("Contador ocupado");
}

/** Una publicación con todo lo que cuelga de ella. */
async function deletePostTree(env, deps, postPath) {
  const post = postPath.split("/").pop();
  const paths = [];
  for (const comment of await listAll(env, deps, `${postPath}/comments`,20,true)) {
    const cpath = `${postPath}/comments/${idOf(comment)}`;
    for (const sub of ["fuerza", "reports"]) for (const d of await listAll(env, deps, `${cpath}/${sub}`)) {const child=`${cpath}/${sub}/${idOf(d)}`;paths.push(child,trailPath(idOf(d),child));}
    const author=fieldsOf(comment).uid;if(author)paths.push(trailPath(author,cpath));
    paths.push(cpath, `${REVIEW_PATH}/${reviewKey(COMMUNITY_SPACE, post, idOf(comment))}`);
  }
  for (const sub of ["fuerza", "reports"]) for (const d of await listAll(env, deps, `${postPath}/${sub}`)) {const child=`${postPath}/${sub}/${idOf(d)}`;paths.push(child,trailPath(idOf(d),child));}
  paths.push(photoPath(post), `${PHOTO_REVIEW_PATH}/${post}`, `${REVIEW_PATH}/${reviewKey(COMMUNITY_SPACE, post)}`, postPath);
  await deleteAll(env, deps, paths);
}

/**
 * Tarea programada: borra las Chispas vencidas con su foto y sus reacciones. Primero
 * saca todas las fotos y después el resto, de a pocas. Una reportada espera la revisión.
 */
export async function purgeExpiredChispas(env, { dependencies = defaults, max = 10 } = {}) {
  const deps = { ...defaults, ...dependencies }, now = deps.now(), expired = [];
  for (const d of await listAll(env, deps, CHISPAS_PATH)) {
    const id = idOf(d), p = fieldsOf(d);
    if (!isChispaId(id) || chispaLive(p, now)) continue;
    if (p.needsReview === true && now - Date.parse(p.until || "") < CHISPA_REVIEW_DAYS * DAY) continue;
    expired.push({ id, uid: p.uid });
  }
  await deleteAll(env, deps, expired.flatMap(({ id }) => [photoPath(id), `${PHOTO_REVIEW_PATH}/${id}`]));
  // Las más viejas primero: vienen al final del listado.
  const lote = expired.reverse().slice(0, max);
  for (const { id, uid } of lote) {
    await deletePostTree(env, deps, contentPath(id));
    if (typeof uid === "string") await deleteAll(env, deps, [trailPath(uid, contentPath(id))]);
  }
  return { expired: expired.length, deleted: lote.length };
}

export async function drainCommunityCleanup(env,{dependencies=defaults,max=5}={}){
  const deps={...defaults,...dependencies};
  const queue=await deps.listPrivateDocuments(env,CLEANUP_PATH,Math.min(100,max),"");
  let cleaned=0;
  for(const entry of queue.documents||[]){
    const {post,comment,channel}=fieldsOf(entry);
    if(isDocId(channel)&&idOf(entry)===`canal.${channel}`){
      const path=channelPath(channel);
      if(await deps.getPrivateDocument(env,path))continue;
      const paths=(await listAll(env,deps,`${path}/fuerza`)).flatMap(d=>{const child=`${path}/fuerza/${idOf(d)}`;return [child,trailPath(idOf(d),child)];});
      await deleteAll(env,deps,[...paths,`${CLEANUP_PATH}/${idOf(entry)}`]);
      cleaned++;continue;
    }
    if(!isDocId(post)||(comment&&!isDocId(comment))||idOf(entry)!==reviewKey(COMMUNITY_SPACE,post,comment))continue;
    const parent=contentPath(post);
    if(comment){
      const path=`${parent}/comments/${comment}`;
      if(await deps.getPrivateDocument(env,path))continue;
      const paths=[];
      for(const sub of ["fuerza","reports"])for(const d of await listAll(env,deps,`${path}/${sub}`)){const child=`${path}/${sub}/${idOf(d)}`;paths.push(child,trailPath(idOf(d),child));}
      await deleteAll(env,deps,paths);
    }else{
      if(await deps.getPrivateDocument(env,parent))continue;
      await deletePostTree(env,deps,parent);
    }
    await deleteAll(env,deps,[`${CLEANUP_PATH}/${idOf(entry)}`]);
    cleaned++;
  }
  return {cleaned};
}

async function purgeEntry(env, deps, { path, type }) {
  if (!inSpace(path)) return;
  const parts = path.slice(SPACE_PATH.length + 1).split("/");
  if (type === "post" && parts.length === 2 && path === contentPath(parts[1])) return deletePostTree(env, deps, path);
  if (type === "comment" && parts.length === 4 && parts[2] === "comments") {
    if (!await deps.getPrivateDocument(env, path)) return;
    const postPath = contentPath(parts[1]), cid = parts[3];
    const subs = [];
    for (const sub of ["fuerza", "reports"]) for (const d of await listAll(env, deps, `${path}/${sub}`)) subs.push(`${path}/${sub}/${idOf(d)}`);
    await deleteAll(env, deps, [...subs, `${REVIEW_PATH}/${reviewKey(COMMUNITY_SPACE, parts[1], cid)}`, path]);
    return adjust(env, deps, postPath, (p) => ({ comments: Math.max(0, (p.comments || 0) - 1), ...(p.topComment === cid ? CLEAR_TOP : {}) }));
  }
  if (type === "fuerza" && (parts.length === 4 || parts.length === 6) && parts.at(-2) === "fuerza") {
    const saved = await deps.getPrivateDocument(env, path);
    if (!saved) return;
    await deleteAll(env, deps, [path]);
    const target = path.split("/").slice(0, -2).join("/");
    await adjust(env, deps, target, (t) => shiftReaction(t, reactionOf(fieldsOf(saved)), null));
    if (parts.length === 6) {
      const cid = parts[3], postPath = contentPath(parts[1]);
      const left = fieldsOf(await deps.getPrivateDocument(env, target)).fuerza || 0;
      await adjust(env, deps, postPath, (p) => p.topComment !== cid ? null : left < FEATURED_COMMENT_MIN ? CLEAR_TOP : { topFuerza: left });
    }
    return;
  }
  if (type === "report" && parts.at(-2) === "reports") return deleteAll(env, deps, [path]);
}

/** Borra todo lo de una persona. Devuelve false si todavía quedan cosas para la próxima corrida. */
export async function purgeCommunityMember(env, uid, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error("uid inválido");
  const profilePath = memberPath(uid), profileDoc=await deps.getPrivateDocument(env,profilePath), profile = fieldsOf(profileDoc);
  if (profile.communityConsent === true) { await deleteAll(env, deps, [`${LEAVING_PATH}/${uid}`]); return true; }
  // Claim the expired profile before touching its data. Rejoining and claiming
  // use the same revision; only one can win.
  if(profileDoc?.updateTime && profile.communityPurging!==true){
    const claim=await deps.commitPrivateWrites(env,[{mode:"update",path:profilePath,updateTime:profileDoc.updateTime,fields:deps.firestoreFields({communityPurging:true})}]);
    if(!claim.committed)return false;
  }
  const entries = await listAll(env, deps, `${profilePath}/trail`);
  for (const entry of entries) {
    await purgeEntry(env, deps, fieldsOf(entry));
    await deleteAll(env, deps, [`${profilePath}/trail/${idOf(entry)}`]);
  }
  const links = await listAll(env, deps, `${SPACE_PATH}/links/${uid}/with`);
  // Quien era amigo pierde una amistad en su cuenta. Primero la cuenta y el lazo juntos, así un reintento no la baja dos veces.
  for (const d of links) if (fieldsOf(d).state === "amigo") {
    const other = idOf(d), doc = await deps.getPrivateDocument(env, memberPath(other));
    if (!doc?.updateTime) continue;
    const cut = await deps.commitPrivateWrites(env, [{ mode: "delete", path: `${SPACE_PATH}/links/${uid}/with/${other}` }, { mode: "delete", path: `${SPACE_PATH}/links/${other}/with/${uid}` },
      { mode: "update", path: memberPath(other), updateTime: doc.updateTime, fields: deps.firestoreFields({ friendsCount: Math.max(0, (fieldsOf(doc).friendsCount || 0) - 1) }) }]);
    if (!cut.committed) return false;
  }
  const linkPaths = links.flatMap((d) => [`${SPACE_PATH}/links/${uid}/with/${idOf(d)}`, `${SPACE_PATH}/links/${idOf(d)}/with/${uid}`]);
  await deleteAll(env, deps, linkPaths);
  if ((await deps.listPrivateDocuments(env, `${profilePath}/trail`, 1, "")).documents?.length) return false;
  // Reportes que otras personas hicieron a este perfil.
  if (isHandle(profile.communityHandle)) {
    const who = profile.communityHandle, reports = await listAll(env, deps, `${handlePath(who)}/reports`);
    await deleteAll(env, deps, [...reports.flatMap((d) => { const path = `${handlePath(who)}/reports/${idOf(d)}`; return [path, trailPath(idOf(d), path)]; }), `${REVIEW_PATH}/${profileReviewKey(who)}`]);
  }
  await deleteAll(env, deps, [...(isHandle(profile.communityHandle) ? [`${SPACE_PATH}/handles/${profile.communityHandle}`, facePath(profile.communityHandle)] : []), profilePath, `${LEAVING_PATH}/${uid}`]);
  return true;
}

/** Tarea programada: borra a quienes salieron hace 30 días o más (unas pocas personas por corrida). */
export async function purgeExpiredCommunityMembers(env, { dependencies = defaults, max = 5 } = {}) {
  const deps = { ...defaults, ...dependencies };
  const limit = deps.now() - COMMUNITY_RETENTION_DAYS * DAY;
  const queue = await listAll(env, deps, LEAVING_PATH, 3);
  const done = [];
  for (const entry of queue) {
    if (done.length >= max) break;
    const uid = idOf(entry), leftAt = Date.parse(fieldsOf(entry).leftAt || "");
    if (!Number.isFinite(leftAt) || leftAt > limit || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) continue;
    if (await purgeCommunityMember(env, uid, { dependencies: deps })) done.push(uid);
  }
  return { purged: done.length };
}
