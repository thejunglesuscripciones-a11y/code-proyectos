// Tareas programadas (vercel.json): sábado = recordatorio a quien le falta; lunes 00:00 (Lima) = cierre de la semana con multas y avisos.
// Necesita la variable FIREBASE_SERVICE_ACCOUNT (el JSON de una cuenta de servicio del proyecto).
const { cliente, enviar, diasSemana, weekStart, local, WEEK } = require("./_lib");

async function tokenServidor(){
  const { GoogleAuth } = require("google-auth-library");
  const auth = new GoogleAuth({ credentials: JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT), scopes: ["https://www.googleapis.com/auth/datastore"] });
  return (await (await auth.getClient()).getAccessToken()).token;
}

module.exports = async (req, res) => {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).end();
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return res.status(501).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT" });
  try {
    const db = cliente(await tokenServidor()), tipo = req.query.tipo;
    const [cfg, miembros, subs, entrenos, estados] = await Promise.all([db.get("config/club"), db.list("miembros"), db.list("subs"), db.list("entrenos"), db.list("estados")]);
    const meta = cfg?.meta || 4, multa = Number(cfg?.multa) || 20, hoyWs = weekStart(Date.now());
    const borrar = id => db.del("subs/" + id);

    // Verificación sin efectos: confirma que la cuenta de servicio lee la base. No envía avisos.
    if (tipo === "prueba") {
      const ws = hoyWs - WEEK, activos = miembros.filter(m => (m.unido || 0) < ws + WEEK);
      return res.json({ ok: true, miembros: miembros.length, suscripciones: subs.length, entrenos: entrenos.length, semanaCerrada: new Date(ws).toISOString(), fallarian: activos.filter(m => diasSemana(entrenos, m.id, ws) < meta).map(m => m.apodo) });
    }

    if (tipo === "recordatorio") {
      const quedan = 7 - ((local(Date.now()).getUTCDay() + 6) % 7);
      let n = 0;
      for (const m of miembros) {
        if (!m.uid) continue;
        const d = diasSemana(entrenos, m.id, hoyWs);
        if (d >= meta) continue;
        const falta = meta - d;
        n += await enviar(subs.filter(s => s.uid === m.uid), {
          title: "⏰ FAM Club",
          body: `${m.apodo}, te ${falta === 1 ? "falta 1 entrenamiento" : `faltan ${falta} entrenamientos`} y quedan ${quedan} ${quedan === 1 ? "día" : "días"}. ¡A cumplir!`,
          tag: "recordatorio", url: "/#semana"
        }, borrar);
      }
      return res.json({ enviados: n });
    }

    if (tipo === "cierre") {
      const ws = hoyWs - WEEK;
      if (cfg?.inicio && ws < Number(cfg.inicio)) return res.json({ omitido: "antes del inicio" });
      const libre = new Set(estados.filter(x => x.id.startsWith(ws + "_") && x.estado === "perdonado").map(x => x.id.split("_")[1]));
      const activos = miembros.filter(m => (m.unido || 0) < ws + WEEK);
      const fallan = activos.filter(m => diasSemana(entrenos, m.id, ws) < meta && !libre.has(m.id));
      const body = fallan.length
        ? `${activos.length - fallan.length} de ${activos.length} cumplieron. Multa de US$ ${multa}: ${fallan.map(m => m.apodo).join(", ")}. Al pozo: US$ ${fallan.length * multa}.`
        : `¡Semana perfecta! Los ${activos.length} cumplieron 🏆`;
      let n = 0;
      // Aviso personal a cada uno que no cumplió (la multa ya se suma sola en el pozo de la app).
      for (const m of fallan) {
        if (!m.uid) continue;
        const d = diasSemana(entrenos, m.id, ws);
        n += await enviar(subs.filter(s => s.uid === m.uid), { title: "FAM Club · Multa", body: `${m.apodo}, la semana cerró con ${d} de ${meta} entrenos. Se sumaron US$ ${multa} a tu cuenta del pozo.`, tag: "multa-" + ws, url: "/#pozo" }, borrar);
      }
      // Resumen para todo el grupo (los multados también lo ven).
      n += await enviar(subs, { title: "Semana cerrada", body, tag: "cierre-" + ws, url: "/#pozo" }, borrar);
      return res.json({ enviados: n, multados: fallan.map(m => m.apodo) });
    }
    res.status(400).json({ error: "tipo desconocido" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
