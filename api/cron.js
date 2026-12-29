// Tareas programadas (vercel.json): sábado = recordatorio a quien le falta; lunes = resumen de la semana cerrada.
const { admin, enviar, diasSemana, weekStart, WEEK, DAY, local } = require("./_lib");

module.exports = async (req, res) => {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).end();
  try {
    const db = admin(), tipo = req.query.tipo;
    const { data: cfg } = await db.from("config").select("*").eq("id", 1).single();
    const meta = cfg?.meta || 4, multa = Number(cfg?.multa) || 20;
    const { data: miembros } = await db.from("miembros").select("*");
    const { data: subs } = await db.from("push_subs").select("*");
    const hoyWs = weekStart(Date.now());

    if (tipo === "recordatorio") {
      const { data: es } = await db.from("entrenos").select("*").gte("creado", new Date(hoyWs).toISOString());
      const quedan = 7 - ((local(Date.now()).getUTCDay() + 6) % 7);
      let n = 0;
      for (const m of miembros) {
        if (!m.user_id) continue;
        const d = diasSemana(es || [], m.id, hoyWs);
        if (d >= meta) continue;
        const falta = meta - d;
        n += await enviar(db, subs.filter(s => s.user_id === m.user_id), {
          title: "⏰ FAM Club",
          body: `${m.apodo}, te ${falta === 1 ? "falta 1 entrenamiento" : `faltan ${falta} entrenamientos`} y quedan ${quedan} ${quedan === 1 ? "día" : "días"}. ¡A cumplir!`,
          tag: "recordatorio", url: "/#semana"
        });
      }
      return res.json({ enviados: n });
    }

    if (tipo === "cierre") {
      const ws = hoyWs - WEEK;
      if (cfg?.inicio && ws < Number(cfg.inicio)) return res.json({ omitido: "antes del inicio" });
      const { data: es } = await db.from("entrenos").select("*").gte("creado", new Date(ws).toISOString()).lt("creado", new Date(hoyWs).toISOString());
      const { data: est } = await db.from("estados").select("*").like("id", ws + "_%");
      const libre = new Set((est || []).filter(x => x.estado === "comodin" || x.estado === "perdonado").map(x => x.id.split("_")[1]));
      const activos = miembros.filter(m => Date.parse(m.unido) < ws + WEEK);
      const fallan = activos.filter(m => diasSemana(es || [], m.id, ws) < meta && !libre.has(m.id));
      const cumplen = activos.length - fallan.length;
      const body = fallan.length
        ? `${cumplen} de ${activos.length} cumplieron. Multa de US$ ${multa}: ${fallan.map(m => m.apodo).join(", ")}. Al pozo: US$ ${fallan.length * multa}.`
        : `¡Semana perfecta! Los ${activos.length} cumplieron 🏆`;
      const n = await enviar(db, subs, { title: "📊 Semana cerrada", body, tag: "cierre-" + ws, url: "/#pozo" });
      return res.json({ enviados: n });
    }
    res.status(400).json({ error: "tipo desconocido" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
