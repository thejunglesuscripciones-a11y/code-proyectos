// Lectura de la foto del reloj con Gemini (Firebase AI Logic, Gemini Developer API, nivel gratuito).
// Expone window.leerReloj(blob, tipoElegido) -> {min, km, kcal, tipo, esReloj, confianza, nota}
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-ai.js";

const C = window.FAM_CONFIG || {};
const app = initializeApp(C.firebase, "ia");
const ai = getAI(app, { backend: new GoogleAIBackend() });

const TIPOS = ["gimnasio", "casa", "correr", "caminata", "trekking", "otro", "nadar", "bici", "desconocido"];
const esquema = Schema.object({
  properties: {
    esReloj: Schema.boolean({ description: "true si la foto muestra un reloj deportivo o una app de entrenamiento con datos del ejercicio" }),
    minutos: Schema.number({ description: "Duración total del entrenamiento en minutos (convierte h:mm:ss a minutos). null si no se ve", nullable: true }),
    km: Schema.number({ description: "Distancia en kilómetros (convierte millas o metros). null si no se ve", nullable: true }),
    kcal: Schema.number({ description: "Calorías ACTIVAS del entrenamiento; si solo hay totales, usa las totales. null si no se ve", nullable: true }),
    tipo: Schema.enumString({ enum: TIPOS, description: "Actividad que muestra la pantalla" }),
    confianza: Schema.enumString({ enum: ["alta", "media", "baja"] }),
    nota: Schema.string({ description: "Una frase corta en español explicando lo que leíste o qué no se ve bien" })
  }
});

const PROMPT = (tipo) => `Eres el verificador de FAM Club, un club de entrenamiento entre amigos.
Te mando la foto del reloj o de la app de ejercicio de un entrenamiento. La persona dice que hizo: "${tipo}".
Lee SOLO lo que se ve en la pantalla: duración, distancia y calorías. No inventes números: si algo no se ve, pon null.
Reglas de lectura:
- La duración puede verse como 0:52:10, 52:10 o 1 h 05 min: conviértela a minutos (52.2, 65).
- Si hay "calorías activas" y "totales", usa las activas.
- Si la distancia está en millas, conviértela a km. Si está en metros (natación), pásala a km.
- Si la foto no es de un reloj ni de una app de ejercicio, esReloj = false.
- En "tipo" pon la actividad que se ve en la pantalla (si no se distingue, "desconocido").
- En "nota" explica en una frase qué leíste, en español, sin exagerar.`;

// gemini-3.5-flash-lite: gratis y rápido (~3 s), lee bien los números. Si falla, prueba gemini-3.8-flash.
const MODELOS = [["gemini-3.5-flash-lite", 20000], ["gemini-3.8-flash", 25000]];
const conTiempo = (p, ms) => Promise.race([p, new Promise((_, mal) => setTimeout(() => mal(new Error("La IA tardó demasiado")), ms))]);

async function aBase64(blob) {
  const buf = await blob.arrayBuffer();
  let bin = ""; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}

const nums = j => { const n = v => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null);
  return { min: n(j.minutos), km: n(j.km), kcal: j.kcal == null ? null : Math.round(j.kcal), tipo: j.tipo || "desconocido", esReloj: !!j.esReloj, confianza: j.confianza || "baja", nota: j.nota || "" }; };
async function leerCon(nombre, ms, partes) {
  const model = getGenerativeModel(ai, { model: nombre, generationConfig: { responseMimeType: "application/json", responseSchema: esquema } });
  const r = await conTiempo(model.generateContent(partes), ms);
  return { ...nums(JSON.parse(r.response.text())), modelo: nombre };
}
// Dos números "coinciden" si difieren menos de 5 % (o 1 unidad en números chicos). null solo coincide con null.
const igual = (a, b) => (a == null && b == null) || (a != null && b != null && Math.abs(a - b) <= Math.max(1, 0.05 * Math.max(a, b)));
const coinciden = (a, b) => igual(a.min, b.min) && igual(a.km, b.km) && igual(a.kcal, b.kcal);
const ARBITRO = (tipo, a, b) => `${PROMPT(tipo)}
Dos lectores leyeron esta misma foto y no coinciden:
- Lectura A: ${a.min ?? "null"} min, ${a.km ?? "null"} km, ${a.kcal ?? "null"} kcal.
- Lectura B: ${b.min ?? "null"} min, ${b.km ?? "null"} km, ${b.kcal ?? "null"} kcal.
Mira la foto con calma, número por número, y da los valores correctos. Pueden ser de A, de B o distintos si los dos se equivocaron.
Si no estás seguro de un número, confianza = "baja".`;

// Doble chequeo: dos modelos leen la foto por separado. Si coinciden, listo.
// Si no, un tercer chequeo (el modelo más fuerte, viendo las dos lecturas) decide y el entreno queda para revisar si sigue la duda.
window.leerReloj = async function (blob, tipoElegido) {
  const data = await aBase64(blob), foto = { inlineData: { data, mimeType: blob.type || "image/jpeg" } };
  const [ra, rb] = await Promise.allSettled(MODELOS.map(([n, ms]) => leerCon(n, ms, [PROMPT(tipoElegido), foto])));
  const a = ra.status === "fulfilled" ? ra.value : null, b = rb.status === "fulfilled" ? rb.value : null;
  if (!a && !b) throw (ra.reason || rb.reason || new Error("La IA no respondió"));
  if (!a || !b) { const x = a || b; return { ...x, check: { ok: null, lecturas: 1 } }; }
  const corta = x => ({ min: x.min, km: x.km, kcal: x.kcal });
  if (coinciden(a, b)) return { ...a, confianza: a.confianza === "baja" && b.confianza === "baja" ? "baja" : "alta", check: { ok: true, lecturas: 2 } };
  try {
    const c = await leerCon(MODELOS[1][0], 30000, [ARBITRO(tipoElegido, a, b), foto]);
    const conUna = coinciden(c, a) || coinciden(c, b);
    return { ...c, check: { ok: false, lecturas: 3, a: corta(a), b: corta(b), revisar: !conUna || c.confianza === "baja" } };
  } catch (e) {
    // sin árbitro: se queda con la lectura más baja (no regala medallas) y pide revisión
    const m = (p, q) => p == null ? q : q == null ? p : Math.min(p, q);
    return { ...a, min: m(a.min, b.min), km: m(a.km, b.km), kcal: m(a.kcal, b.kcal), confianza: "baja", check: { ok: false, lecturas: 2, a: corta(a), b: corta(b), revisar: true } };
  }
};
// FAM Coach: conversación corta con el contexto del miembro (semana, racha, plan).
const COACH = `Eres FAM Coach, el entrenador del grupo FAM Club (amigos en Lima que entrenan juntos).
Reglas del club: 4 entrenos válidos por semana (uno por día), cada uno con foto propia y foto del reloj; si no cumplen, ponen una multa al pozo.
Mínimos: gimnasio 45 min; en casa 175 kcal (sin mínimo de tiempo); correr, caminata, trekking, otro deporte y nadar 3 km; ciclismo 12 km.
Cómo respondes:
- En español peruano neutro, cercano y directo, como un buen entrenador. Máximo 90 palabras salvo que pidan un plan.
- Propón acciones concretas (qué hacer hoy, cuántos km o minutos, qué día) usando los datos del miembro.
- Sé progresivo y sostenible: nada de dietas extremas ni sobreentrenamiento. Prioriza la constancia.
- Si mencionan dolor persistente, lesión, mareos o algo médico, diles que paren y consulten a un profesional antes de seguir.
- No inventes datos que no estén en el contexto.`;
window.coachIA = async function (historial, contexto) {
  const model = getGenerativeModel(ai, { model: MODELOS[0][0], systemInstruction: COACH + "\n\nDatos del miembro ahora:\n" + contexto });
  const prev = historial.slice(0, -1).map(m => ({ role: m.yo ? "user" : "model", parts: [{ text: m.t }] }));
  while (prev.length && prev[0].role !== "user") prev.shift();
  const chat = model.startChat({ history: prev });
  const r = await conTiempo(chat.sendMessage(historial[historial.length - 1].t), 25000);
  return r.response.text().trim();
};
window.dispatchEvent(new Event("ia-lista"));
