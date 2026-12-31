// POST /api/notify  { tipo: "entreno" | "vb" | "empujon" | "descuento", id }  ·  la app lo llama al registrar, dar visto bueno o empujar.
const { cliente, uidDe, enviar, valido, diasSemana, weekStart, NOMBRE } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const db = cliente(token);
    if (body.tipo === "descuento") {
      // Aviso al grupo: alguien ganó una medalla que baja su deuda. Solo lo manda el propio miembro.
      const yo = uidDe(token);
      const miembros = await db.list("miembros").catch(() => null);
      if (!miembros) return res.status(401).json({ error: "Sesión no válida" });
      const quien = miembros.find(m => m.id === body.mid);
      if (!quien || quien.uid !== yo) return res.status(403).json({ error: "No autorizado" });
      const monto = Math.min(50, Math.max(0, Number(body.monto) || 0)), med = String(body.medalla || "").slice(0, 40);
      if (!monto || !med) return res.json({ enviados: 0 });
      const subs = await db.list("subs");
      const n = await enviar(subs.filter(s => s.uid !== yo), { title: "🏅 Medalla con descuento", body: `${quien.apodo} ganó ${med}: -US$ ${monto} en su deuda del pozo.`, tag: "desc-" + body.mid + "-" + med, url: "/#pozo" }, id => db.del("subs/" + id));
      return res.json({ enviados: n });
    }
    if (body.tipo === "empujon") {
      const p = await db.get("empujones/" + encodeURIComponent(body.id || "x")).catch(err => { if (err.status === 401 || err.status === 403) return "x"; throw err; });
      if (p === "x") return res.status(401).json({ error: "Sesión no válida" });
      const yo = uidDe(token);
      if (!p || p.de !== yo || Date.now() - p.ts > 10 * 60e3) return res.json({ enviados: 0 });
      const [miembros, subs, cfg] = await Promise.all([db.list("miembros"), db.list("subs"), db.get("config/club")]);
      const quien = miembros.find(m => m.id === p.mid), dador = miembros.find(m => m.uid === yo);
      if (!quien?.uid) return res.json({ enviados: 0 });
      const meta = (cfg && cfg.meta) || 4, dias = diasSemana(await db.where("entrenos", "mid", p.mid), p.mid, p.ws), falta = Math.max(0, meta - dias);
      const n = await enviar(subs.filter(s => s.uid === quien.uid), { title: "FAM Club", body: `${dador?.apodo || "Alguien del club"} te empujó: te ${falta === 1 ? "falta 1 entreno" : `faltan ${falta} entrenos`} esta semana.`, tag: "emp-" + p.ws, url: "/#semana" }, id => db.del("subs/" + id));
      return res.json({ enviados: n });
    }
    const e = await db.get("entrenos/" + encodeURIComponent(body.id || "x")).catch(err => { if (err.status === 401 || err.status === 403) return "x"; throw err; });
    if (e === "x") return res.status(401).json({ error: "Sesión no válida" });
    if (!e) return res.status(404).json({ error: "No existe" });
    const yo = uidDe(token);
    const [miembros, subs] = await Promise.all([db.list("miembros"), db.list("subs")]);
    const quien = miembros.find(m => m.id === e.mid);
    const borrar = id => db.del("subs/" + id);

    if (body.tipo === "vb") {
      if (!e.ok || !e.ok[yo] || !quien?.uid || quien.uid === yo) return res.json({ enviados: 0 });
      const dador = miembros.find(m => m.uid === yo);
      const n = await enviar(subs.filter(s => s.uid === quien.uid), { title: "FAM Club", body: `${dador?.apodo || "Alguien"} le dio visto bueno a tu entrenamiento 👊`, tag: "vb-" + e.id, url: "/#muro" }, borrar);
      return res.json({ enviados: n });
    }

    if (e.por !== yo) return res.status(403).json({ error: "No autorizado" });
    if (Date.now() - e.ts > 10 * 60e3) return res.json({ enviados: 0 }); // solo entrenamientos recién registrados
    const cfg = (await db.get("config/club")) || {};
    const meta = cfg.meta || 4, ws = weekStart(e.ts);
    const suyos = await db.where("entrenos", "mid", e.mid);
    const dias = diasSemana(suyos, e.mid, ws);
    const dato = [e.min ? `${e.min} min` : "", e.km ? `${e.km} km` : "", e.kcal ? `${e.kcal} kcal` : ""].filter(Boolean).join(" · ");
    const hora = new Date(e.ts).toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", timeZone: "America/Lima" });
    const estado = !valido(e) ? "No llega al mínimo, no cuenta" : dias >= meta ? `¡Cumplió la meta de la semana! ${dias} de ${meta} ✅` : `Lleva ${dias} de ${meta} esta semana 🔥`;
    const n = await enviar(subs.filter(s => s.uid !== yo), {
      title: `🏋️ ${quien?.apodo || "Alguien"} entrenó`,
      body: `${NOMBRE[e.tipo] || e.tipo}${dato ? " · " + dato : ""} · ${hora}\n${estado}`,
      tag: "e-" + e.id, url: "/#muro"
    }, borrar);
    res.json({ enviados: n });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
