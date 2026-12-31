// Consultas por comienzo de texto y conteo, para los Firestore en memoria de las pruebas.
export function textQueries(docs) {
  const inside = (col) => [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1);
  const text = (p, field) => docs.get(p).fields[field]?.stringValue;
  return {
    prefixPrivateDocuments: async (_env, col, { field, prefix = "", after = null, limit = 30 }) => {
      const key = (p) => [text(p, field), p.split("/").pop()], cmp = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
      return { documents: inside(col).filter((p) => typeof text(p, field) === "string" && text(p, field).startsWith(prefix)).map((p) => [key(p), p]).sort((a, b) => cmp(a[0], b[0]))
        .filter(([k]) => !after || cmp(k, [after.value, after.id]) > 0).slice(0, limit).map(([, p]) => structuredClone(docs.get(p))) };
    },
    countPrivateDocuments: async (_env, col, { field, values }) => inside(col).filter((p) => values.includes(text(p, field))).length,
  };
}
