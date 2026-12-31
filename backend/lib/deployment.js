// Única fuente de verdad sobre en qué ambiente corre el Worker. Solo acepta
// las dos parejas exactas; cualquier mezcla o dato faltante falla cerrado.
// Cada función sigue teniendo además su propio interruptor, apagado por defecto.
export const DEPLOYMENTS = Object.freeze({
  staging: Object.freeze({ projectId: "elesfit-90-staging", host: "api-staging.elesfit.com.ar" }),
  production: Object.freeze({ projectId: "elesfit-90", host: "api.elesfit.com.ar" }),
});
export function deploymentOf(env) {
  const mode = env?.ELESFIT_ENVIRONMENT;
  if (typeof mode !== "string" || !Object.hasOwn(DEPLOYMENTS, mode)) return null;
  if (mode === "production" && env?.ELESFIT_STAGING_BETA_END !== undefined && String(env.ELESFIT_STAGING_BETA_END).trim() !== "") return null;
  return env.FIREBASE_PROJECT_ID === DEPLOYMENTS[mode].projectId ? mode : null;
}
export function featureEnabled(env, flag) {
  return deploymentOf(env) !== null && env[flag] === "true";
}
// Funciones que en prueba ya andan sin interruptor. En producción cada una necesita
// el suyo, exactamente "true": publicar el Worker no abre ninguna.
export const PRODUCTION_SWITCHES = Object.freeze({
  // La comunidad promete borrar a los 30 días: no abre sin su limpieza diaria.
  community: Object.freeze(["COMMUNITY_ENABLED", "COMMUNITY_PURGE_ENABLED"]),
  daily: Object.freeze(["EPS_DAILY_ENABLED"]),
  registrationNotice: Object.freeze(["REGISTRATION_NOTICE_ENABLED"]),
});
export function productionOpen(env, feature) {
  const mode = deploymentOf(env);
  if (mode === "staging") return true;
  return mode === "production" && Object.hasOwn(PRODUCTION_SWITCHES, feature) && PRODUCTION_SWITCHES[feature].every((flag) => env[flag] === "true");
}
export function servedByDeployment(env, hostname) {
  const mode = deploymentOf(env);
  return mode !== null && hostname === DEPLOYMENTS[mode].host;
}
