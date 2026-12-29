// POST /api/notify  { tipo: "entreno" | "vb", id }  ·  lo llama la app después de registrar o dar visto bueno.
const { admin, enviar, valido, diasSemana, weekStart, NOMBRE } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    const db = admin();
    const { data: u, error: ue } = await db.auth.getUser(token);
    if (ue || !u?.user) return res.status(401).json({ error: "Sesión no válida" });
    const yo = u.user.id;
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

    const { data: e } = await db.from("entrenos").select("*").eq("id", body.id).maybeSingle();
    if (!e) return res.status(404).json({ error: "No existe" });
    const { data: miembros } = await db.from("miembros").select("id, apodo, user_id");
    const quien = miembros.find(m => m.id === e.miembro_id);
    const base = (process.env.SUPABASE_URL || "") + "/storage/v1/object/public/fotos/";

    if (body.tipo === "vb") {
      const dador = miembros.find(m => m.user_id === yo);
      if (!quien?.user_id || quien.user_id === yo) return res.json({ enviados: 0 });
      const { data: subs } = await db.from("push_subs").select("*").eq("user_id", quien.user_id);
      const n = await enviar(db, subs || [], { title: "FAM Club", body: `${dador?.apodo || "Alguien"} le dio visto bueno a tu entrenamiento 👊`, tag: "vb-" + e.id, url: "/#muro" });
      return res.json({ enviados: n });
    }

    // Nuevo entrenamiento: solo puede avisarlo quien lo registró.
    if (e.por !== yo) return res.status(403).json({ error: "No autorizado" });
    const { data: cfg } = await db.from("config").select("meta").eq("id", 1).single();
    const meta = cfg?.meta || 4;
    const ts = Date.parse(e.creado), ws = weekStart(ts);
    const { data: semana } = await db.from("entrenos").select("*").eq("miembro_id", e.miembro_id).gte("creado", new Date(ws).toISOString());
    const dias = diasSemana(semana || [], e.miembro_id, ws);
    const dato = [e.min ? `${e.min} min` : "", e.km ? `${e.km} km` : "", e.kcal ? `${e.kcal} kcal` : ""].filter(Boolean).join(" · ");
    const hora = new Date(ts).toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", timeZone: "America/Lima" });
    const estado = !valido(e) ? "No llega al mínimo, no cuenta" : dias >= meta ? `¡Cumplió la meta de la semana! ${dias} de ${meta} ✅` : `Lleva ${dias} de ${meta} esta semana 🔥`;
    const { data: subs } = await db.from("push_subs").select("*").neq("user_id", yo);
    const n = await enviar(db, subs || [], {
      title: `🏋️ ${quien?.apodo || "Alguien"} entrenó`,
      body: `${NOMBRE[e.tipo] || e.tipo}${dato ? " · " + dato : ""} · ${hora}\n${estado}`,
      image: e.foto ? base + e.foto : undefined,
      tag: "e-" + e.id, url: "/#muro"
    });
    res.json({ enviados: n });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
