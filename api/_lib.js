// Utilidades compartidas por las funciones de Vercel (no es una ruta: empieza con "_").
const webpush = require("web-push");

const PROJECT = process.env.FIREBASE_PROJECT_ID || "famclub-3d808";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const env = k => { const v = process.env[k]; if (!v) throw new Error("Falta la variable de entorno " + k); return v; };

const VAPID_PUBLIC = process.env.VAPID_PUBLIC || "BK5Zq2aCREIc34Im_iVJRYNj2F-4ClATlaBjL3Z9NR0SwuMBCrFNow1uvAfo4x5sk-FPrG1wzIm2WisuMWp3JdY";
let vapidListo = false;
function vapid(){ if (!vapidListo){ webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:famclub@example.com", VAPID_PUBLIC, env("VAPID_PRIVATE")); vapidListo = true; } }

/* ---------- Firestore REST (con el token del usuario o del servidor) ---------- */
function decodificar(v){
  if (v == null) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("mapValue" in v) return campos(v.mapValue.fields || {});
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decodificar);
  return null;
}
const campos = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decodificar(v)]));
const doc = d => ({ id: d.name.split("/").pop(), ...campos(d.fields || {}) });

function cliente(token){
  const h = { authorization: "Bearer " + token, "content-type": "application/json" };
  return {
    async get(path){ const r = await fetch(`${BASE}/${path}`, { headers: h }); if (r.status === 404) return null; if (!r.ok) throw Object.assign(new Error("Firestore " + r.status), { status: r.status }); return doc(await r.json()); },
    async list(col){ const out = []; let t = ""; do { const r = await fetch(`${BASE}/${col}?pageSize=300${t ? "&pageToken=" + t : ""}`, { headers: h }); if (!r.ok) throw Object.assign(new Error("Firestore " + r.status), { status: r.status }); const j = await r.json(); (j.documents || []).forEach(d => out.push(doc(d))); t = j.nextPageToken || ""; } while (t); return out; },
    async where(col, field, value){
      const body = { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: { stringValue: value } } }, limit: 500 } };
      const r = await fetch(`${BASE}:runQuery`, { method: "POST", headers: h, body: JSON.stringify(body) });
      if (!r.ok) throw Object.assign(new Error("Firestore " + r.status), { status: r.status });
      return (await r.json()).filter(x => x.document).map(x => doc(x.document));
    },
    async del(path){ await fetch(`${BASE}/${path}`, { method: "DELETE", headers: h }); }
  };
}
// Lee el uid del token. Solo se confía en él después de que Firestore aceptó el mismo token.
function uidDe(token){ try { return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).user_id || null; } catch (_) { return null; } }

/* ---------- semanas (hora de Perú, UTC-5) ---------- */
const OFFSET = -5 * 3600e3, DAY = 864e5, WEEK = 7 * DAY;
const local = ts => new Date(ts + OFFSET);
const weekStart = ts => { const d = local(ts); const dow = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow) - OFFSET; };
const dayKey = ts => local(ts).toISOString().slice(0, 10);

/* ---------- requerimientos (igual que en app.js) ---------- */
const REQ = { gimnasio:{min:45}, casa:{min:45,kcal:175}, correr:{km:3}, caminata:{km:3}, trekking:{km:3}, otro:{km:3}, nadar:{km:3}, bici:{km:12} };
const NOMBRE = { gimnasio:"Gimnasio", casa:"En casa", correr:"Correr", caminata:"Caminata", trekking:"Trekking", otro:"Otro deporte", nadar:"Nadar", bici:"Ciclismo" };
function valido(e){
  const r = REQ[e.tipo]; if (!r || e.anulado || !e.foto || !e.fotoReloj) return false;
  if (r.min && (Number(e.min) || 0) < r.min) return false;
  if (r.km && (Number(e.km) || 0) < r.km) return false;
  if (r.kcal && (Number(e.kcal) || 0) < r.kcal) return false;
  return true;
}
const diasSemana = (es, mid, ws) => new Set(es.filter(e => e.mid === mid && valido(e) && weekStart(e.ts) === ws).map(e => dayKey(e.ts))).size;

async function enviar(subs, payload, borrar){
  vapid();
  const msg = JSON.stringify(payload);
  let ok = 0;
  await Promise.all(subs.map(async s => {
    try { await webpush.sendNotification(s.sub, msg, { TTL: 60 * 60 * 12 }); ok++; }
    catch (err) { if ((err.statusCode === 404 || err.statusCode === 410) && borrar) await borrar(s.id); }
  }));
  return ok;
}

module.exports = { cliente, uidDe, enviar, valido, diasSemana, weekStart, dayKey, local, NOMBRE, WEEK, DAY };
