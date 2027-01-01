/** La app maestra se abre en la app de prueba y en una computadora de desarrollo, nunca en la app pública. */
export const puedeVerse = ({ hostname, pathname }) => ["localhost", "127.0.0.1"].includes(hostname) || /staging/i.test(hostname) || /^\/Reto90-staging\//i.test(pathname);
