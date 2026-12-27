// Guía de alimentación del Reto ELESFIT 90 (Leandro Espinosa), pasada tal cual del PDF «10 recetas - RETO90».
// Cada receta usa la foto de esa preparación. No agregar cantidades ni calorías que la guía no tenga.
const r = (id, momento, nombre, ingredientes, preparacion) => Object.freeze({ id, momento, nombre, foto: `../assets/v/food/${id}.webp`, ingredientes: Object.freeze(ingredientes), preparacion });

export const RECETAS = Object.freeze([
  r("g03", "desayuno", "Licuado proteico de banana", ["1 vaso de leche", "1 banana", "3 cucharadas de avena", "1 cucharada de maní"], "Licuá todo junto. Ideal si tenés poco tiempo o entrenás a la mañana."),
  r("g01", "desayuno", "Avena con yogur y banana", ["½ taza de avena", "1 yogur natural", "1 banana", "Canela"], "Mezclá la avena con el yogur la noche anterior y dejala en la heladera. A la mañana sumá la banana en rodajas y canela."),
  r("g02", "desayuno", "Tostadas con huevos revueltos", ["2 rebanadas de pan integral", "2 huevos", "Tomate", "Sal y orégano"], "Revolvé los huevos en una sartén con unas gotas de aceite. Serví sobre las tostadas con tomate en rodajas."),
  r("g06", "almuerzo", "Ensalada tibia de lentejas", ["Lentejas cocidas", "Huevo duro", "Tomate", "Cebolla morada", "Zanahoria rallada", "Limón y aceite"], "Mezclá todo y condimentá con limón, aceite y sal. Rinde para dos viandas."),
  r("g04", "almuerzo", "Bowl de arroz, pollo y verduras", ["Pollo en tiras", "Arroz", "Zanahoria, zapallito y morrón", "Aceite"], "Saltá el pollo con las verduras en tiras. Serví sobre el arroz y armá el plato ELESFIT: mitad verduras."),
  r("g05", "almuerzo", "Fideos con atún y tomate", ["Fideos", "1 lata de atún al natural", "Tomate triturado", "Cebolla", "Espinaca"], "Rehogá la cebolla, sumá el tomate y el atún, y al final la espinaca. Mezclá con los fideos."),
  r("g08", "cena", "Merluza al horno con papas", ["Filet de merluza", "Papas", "Limón", "Ajo y perejil", "Aceite"], "Horneá las papas en rodajas 20 minutos, sumá la merluza con limón, ajo y perejil y horneá 12 minutos más."),
  r("g07", "cena", "Bife con puré de calabaza", ["Bife de nalga o cuadril", "Calabaza", "Ensalada verde"], "Cociná la calabaza y pisala con sal y pimienta. Hacé el bife a la plancha y sumá una ensalada grande."),
  r("g10", "cena", "Tortilla de verduras al horno", ["4 huevos", "Zapallito", "Cebolla", "Espinaca", "Queso rallado"], "Rehogá las verduras, mezclá con los huevos batidos y el queso, y horneá 20 minutos. Comé la mitad con ensalada y guardá la otra."),
  r("g09", "cena", "Wok de cerdo con verduras", ["Lomo de cerdo en tiras", "Brócoli", "Morrón", "Cebolla", "Salsa de soja", "Arroz"], "Saltá el cerdo a fuego fuerte, sumá las verduras y un chorrito de soja. Acompañá con un puño de arroz."),
]);
export const MOMENTOS = Object.freeze([["desayuno", "Desayuno"], ["almuerzo", "Almuerzo"], ["cena", "Cena"]]);
/** Qué comida viene según la hora: es la que se muestra primero. */
export const momentoDe = (hora) => (hora >= 4 && hora < 11 ? "desayuno" : hora >= 11 && hora < 16 ? "almuerzo" : "cena");

export const PLATO = Object.freeze([
  ["½", "Verduras", "2 puños", "Crudas o cocidas, de distintos colores.", "Lechuga, tomate, zanahoria, zapallito, calabaza, cebolla, morrón, brócoli, espinaca, acelga, repollo, pepino y berenjena."],
  ["¼", "Proteína", "1 palma", "Carne, pollo, pescado, huevo o legumbres.", "Carne vacuna magra, pollo, cerdo magro, pescado, huevos, yogur, leche, queso fresco, lentejas, garbanzos, porotos o tofu."],
  ["¼", "Hidratos", "1 puño", "Arroz, fideos, papa, batata, pan o avena.", "Arroz, fideos, papa, batata, choclo, polenta, avena, pan y frutas de estación."],
  ["+", "Grasas", "1 pulgar", "Aceite, palta, frutos secos o semillas.", "Aceite de oliva o girasol alto oleico, palta, maní, nueces, almendras, semillas y aceitunas."],
]);
export const CAMBIOS = Object.freeze([
  ["No tengo pollo", "Carne magra, cerdo magro, huevo, atún o legumbres."],
  ["No tengo arroz", "Fideos, papa, batata, choclo o pan."],
  ["No me gustan las verduras", "Empezá por las que sí te gustan y probá una nueva por semana; también podés sumarlas a tortillas o salsas."],
  ["No tengo tiempo", "Cociná doble y guardá viandas; usá verduras congeladas y latas de atún o legumbres."],
  ["Tengo hambre a la tarde", "Sumá una colación con proteína: yogur, huevo duro o queso."],
  ["No como carne", "Huevos, lácteos, legumbres, tofu y frutos secos."],
]);
export const ENTRE_COMIDAS = Object.freeze([
  ["Colaciones", "Yogur con fruta, banana con maní, huevo duro, tostada con queso untable o licuado de leche y fruta."],
  ["Bebidas", "Agua como bebida principal. Mate, café y té pueden formar parte de tu día; moderá el azúcar."],
]);
export const AFUERA = Object.freeze([
  "Elegí un plato con proteína y pedí ensalada o verduras de guarnición.",
  "En un asado, combiná carne con ensalada; disfrutá también de lo que te gusta.",
  "Si tomás alcohol, intercalá con agua y evitá llegar con hambre.",
  "Disfrutá tu comida libre y retomá tu rutina en la siguiente comida, sin compensar.",
]);
