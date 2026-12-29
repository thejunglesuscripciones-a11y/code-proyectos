// Utilidades compartidas por las funciones de Vercel (no es una ruta: empieza con "_").
const { createClient } = require("@supabase/supabase-js");
const webpush = require("web-push");

const env = k => { const v = process.env[k]; if (!v) throw new Error("Falta la variable de entorno " + k); return v; };
const admin = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

const VAPID_PUBLIC = process.env.VAPID_PUBLIC || "BK5Zq2aCREIc34Im_iVJRYNj2F-4ClATlaBjL3Z9NR0SwuMBCrFNow1uvAfo4x5sk-FPrG1wzIm2WisuMWp3JdY"; // pública: es la misma que está en config.js
let vapidListo = false;
function vapid(){ if(!vapidListo){ webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:famclub@example.com", VAPID_PUBLIC, env("VAPID_PRIVATE")); vapidListo = true; } }

const OFFSET = -5 * 3600e3; // Perú, UTC-5 todo el año
const DAY = 864e5, WEEK = 7 * DAY;
const local = ts => new Date(ts + OFFSET);
const weekStart = ts => { const d = local(ts); const dow = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow) - OFFSET; };
const dayKey = ts => local(ts).toISOString().slice(0, 10);

const REQ = { gimnasio:{min:45}, casa:{min:45,kcal:170}, correr:{km:3}, otro:{km:3}, nadar:{km:3}, bici:{km:12} };
const NOMBRE = { gimnasio:"Gimnasio", casa:"En casa", correr:"Correr", otro:"Otro deporte", nadar:"Nadar", bici:"Ciclismo" };
function valido(e){
  const r = REQ[e.tipo]; if (!r || e.anulado || !e.foto || !e.foto_reloj) return false;
  if (r.min && (Number(e.min) || 0) < r.min) return false;
  if (r.km && (Number(e.km) || 0) < r.km) return false;
  if (r.kcal && (Number(e.kcal) || 0) < r.kcal) return false;
  return true;
}
function diasSemana(entrenos, miembroId, ws){
  return new Set(entrenos.filter(e => e.miembro_id === miembroId && valido(e) && weekStart(Date.parse(e.creado)) === ws).map(e => dayKey(Date.parse(e.creado)))).size;
}

async function enviar(db, subs, payload){
  vapid();
  const msg = JSON.stringify(payload);
  let ok = 0;
  await Promise.all(subs.map(async s => {
    try { await webpush.sendNotification(s.sub, msg, { TTL: 60 * 60 * 12 }); ok++; }
    catch (err) { if (err.statusCode === 404 || err.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }));
  return ok;
}

module.exports = { admin, enviar, valido, diasSemana, weekStart, dayKey, NOMBRE, WEEK, DAY, local };
