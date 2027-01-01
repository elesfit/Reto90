const ultima = new Map();
/** Lo que dice y cómo vibra cada personaje al tocarlo. Para cambiar un texto alcanza con este archivo. */
export const PERSONAJES = {
  personaje: { vibra: [30], frases: ["¡Hoy no se falla!", "Un día más cerca de la meta.", "La disciplina le gana a la motivación.", "¡Vamos por ese 100 %!"] },
  sillon: { vibra: [45, 30, 45], frases: ["¿En serio vas a entrenar hoy? Quedate cinco minutitos más…", "¡Ey! No me despiertes…", "Mañana arrancás con todo, hoy descansá.", "Zzz… está nublado, mejor mirá una serie."] },
  sinTiempo: { vibra: [20, 20, 20, 20, 20], frases: ["¡No te alcanza el día para entrenar!", "Tenés mil cosas. Dejalo para la semana que viene.", "Tic, tac… ya se te hizo tarde.", "¡Dejá de mirar el reloj!"] },
  estancado: { vibra: [85], frases: ["¿Para qué esforzarte si ya no ves cambios?", "¡Estas cadenas no se rompen fácil!", "Siempre levantás el mismo peso…", "¡Grrr! ¡No vas a pasar de acá!"] },
  versionAnterior: { vibra: [50, 40, 90], frases: ["Yo sé exactamente cuándo vas a rendirte.", "¿Creés que podés superarme?", "Antes abandonabas en la semana 3…", "Demostrá que cambiaste de verdad."] },
};
export const VENCIDO = ["Ya me venciste… seguí adelante.", "Nada mal, superaste esta fase."];
/** Una frase al azar que no repite la anterior del mismo personaje. */
export function fraseDe(id, vencido = false, azar = Math.random) {
  const lista = vencido ? VENCIDO : PERSONAJES[id].frases, clave = id + vencido, antes = ultima.get(clave);
  const libres = lista.map((_, i) => i).filter(i => i !== antes), i = libres[Math.floor(azar() * libres.length)];
  ultima.set(clave, i); return lista[i];
}
/** Rafi a los costados del camino: dormida donde todavía no llegaste. */
export const RAFI_MAPA = {
  dormida: ["Zzz… nos vemos cuando llegues.", "Zzz… te guardo el lugar.", "Shh… todavía falta para esta parada."],
  despierta: ["¡Por acá vamos!", "Cada entreno te acerca al regalo.", "Te acompaño hasta la próxima parada."],
  contenta: ["¡Semana completa!", "Esta la hiciste entera.", "¡Así se arma una racha!"],
};
export function fraseRafi(animo, azar = Math.random) {
  const lista = RAFI_MAPA[animo], antes = ultima.get(lista), libres = lista.map((_, i) => i).filter(i => i !== antes), i = libres[Math.floor(azar() * libres.length)];
  ultima.set(lista, i); return lista[i];
}
