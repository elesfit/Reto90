/** Recorridos cortos de Rafi dentro de cada pantalla. Aparecen una sola vez, la primera vez que se abre.
   `espera`: qué tiene que estar dibujado antes de empezar. `si`: el paso se saltea cuando eso no está a la vista.
   `abre`: desplegable que se abre para mostrarlo. */
export const RECORRIDOS = Object.freeze({
  inicio: { espera: "#h-steps", pasos: [
    { titulo: "Tu día de un vistazo", texto: "Marcá tu comida y anotá tus pasos. Los entrenos, los minutos y tu próximo cofre se actualizan solos.", foco: "#hoy-datos" },
    { titulo: "¿Un día difícil?", texto: "Hacé 15 minutos y tu racha sigue. Podés usarlo una vez por semana.", foco: "#h-dificil", si: "#h-dificil" },
    { titulo: "Todo a mano", texto: "En «Ver todo» están tu nutrición, el Atlas muscular, tus logros y el canal de Leandro.", foco: ".hoy-todo", cara: "risa" },
  ] },
  semana: { espera: "#s-body .tr-switch", pasos: [
    { titulo: "Elegí tu sesión", texto: "Tenés tres por semana. Cada una se puede cargar desde su día.", foco: "#s-body .tr-switch" },
    { titulo: "Anotá cada serie", texto: "Poné los kilos y las repeticiones, y marcá el círculo al terminar. La próxima vez vas a ver tu marca anterior.", foco: "#s-body .exr-fold", abre: "#s-body .exr-fold" },
    { titulo: "¿Dudas con un ejercicio?", texto: "El Atlas te muestra qué músculos trabajás.", foco: "#s-atlas" },
    { titulo: "Pantalla completa", texto: "Con «Empezar» te llevo ejercicio por ejercicio, con los descansos.", foco: "#s-body .tr-start", si: "#s-body .tr-start", cara: "risa" },
  ] },
  reto: { espera: "#rank-list .rt-puntos", pasos: [
    { titulo: "Tres vistas del reto", texto: "El ranking, tu mapa de 13 semanas y tus logros.", vista: "reto", foco: "#v-reto .cm-sol" },
    { titulo: "Qué suma puntos", texto: "Entrenar, moverte, mejorar y hacer tus controles. Te comparás con tu propio plan.", vista: "reto", foco: "#rank-list .rt-puntos" },
    { titulo: "Tu mapa", texto: "Cada semana es una plataforma. El aro se enciende a medida que avanzás.", vista: "mapa", foco: "#path [aria-current=step]" },
    { titulo: "Tus logros", texto: "Tus insignias y cómo se gana cada una.", vista: "insignias", foco: "#bd-box .bd-sum", cara: "risa" },
  ] },
  sumarse: { espera: "#cm-join", pasos: [
    { titulo: "Sumate si querés", texto: "Es voluntario. Elegí tu nombre y quién ve lo que publicás. Podés salir cuando quieras.", foco: "#cm-join", cara: "risa" },
  ] },
  comunidad: { espera: "#cm-box .cm-post, #cm-box .cm-vacio", pasos: [
    { titulo: "Subí tu chispa", texto: "Es una foto o tu entreno de hoy. Se ve durante 24 horas.", foco: ".cm-gente .yo", si: "#cm-box .cm-gente [data-act=chispa]" },
    { titulo: "Contá cómo te fue", texto: "Tocá el + y compartí un entreno, tu racha, una insignia o una foto.", foco: ".cm-mas", si: ".cm-mas:not([hidden])" },
    { titulo: "Elegí qué ver", texto: "Todos, solo a quienes seguís, o los avisos de Leandro.", foco: "#cm-box .cm-sol", si: "#cm-box .cm-sol" },
    { titulo: "Reaccioná", texto: "Tocá para alentar. Si mantenés apretado, elegís entre seis reacciones.", foco: "#cm-box .cm-post footer", si: "#cm-box .cm-post footer", cara: "risa" },
  ] },
  progreso: { espera: "#prog .pg-top", pasos: [
    { titulo: "Cómo venís", texto: "Los entrenamientos que hiciste y los días que completaste.", foco: "#prog .pg-top" },
    { titulo: "Tus controles", texto: "Peso, medidas y fotos los días 1, 30, 60 y 90. Las fotos quedan en este celular, salvo que las compartas con Leandro.", foco: "#prog [data-ctl]", si: "#prog [data-ctl]" },
    { titulo: "Tu evolución", texto: "Mirá cómo cambian tu peso, tus pasos y tu fuerza semana a semana.", foco: "#pg-hero", si: "#pg-hero", cara: "risa" },
  ] },
  todo: { espera: ".todo", pasos: [
    { titulo: "Toda la app, acá", texto: "Nutrición, Atlas, racha y logros.", foco: ".todo [data-go=nutricion]" },
    { titulo: "El canal de Leandro", texto: "Ahí deja sus avisos y mensajes para el grupo.", foco: ".todo [data-ir=canal]" },
    { titulo: "Cuidá tus datos", texto: "Con el respaldo recuperás tus registros si cambiás de celular.", foco: ".todo [data-ir=respaldo]", cara: "risa" },
  ] },
  racha: { espera: "#rk-box .rk-hero", pasos: [
    { titulo: "Tu racha", texto: "Suma cuando entrenás y, en los días de descanso, cuando llegás a tu meta de pasos.", foco: "#rk-box .rk-hero", cara: "racha" },
    { titulo: "Tu Escudo", texto: "Si faltás a un entreno, cuida tu racha. Tenés uno cada 30 días y se usa solo.", foco: "#rk-box .rk-duo" },
    { titulo: "Cofres", texto: "Hay uno a los 7, 30, 60 y 90 días, con marcos y fondos para tu perfil.", foco: "#rk-box .rk-track" },
    { titulo: "Tu calendario", texto: "Los días seguidos se unen. Tocá uno para ver qué hiciste.", foco: "#rk-box .rk-cal", cara: "risa" },
  ] },
  perfil: { espera: "#pf-premios .pf-hero", pasos: [
    { titulo: "Este es tu perfil", texto: "Tu foto y tu nombre son los mismos en toda la app. Tocá la cámara para cambiarlos.", foco: "#pf-premios .pf-hero" },
    { titulo: "Respaldo y privacidad", texto: "Guardá tus datos en tu cuenta y decidí qué compartís.", foco: "#pf-sec-respaldo" },
    { titulo: "¿Me necesitás de nuevo?", texto: "En «Ayuda» podés repetir la guía cuando quieras.", foco: "#pf-sec-ayuda", cara: "risa" },
  ] },
});
