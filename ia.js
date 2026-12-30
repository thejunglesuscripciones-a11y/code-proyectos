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

window.leerReloj = async function (blob, tipoElegido) {
  const data = await aBase64(blob);
  let ultimo;
  for (const [nombre, ms] of MODELOS) {
    try {
      const model = getGenerativeModel(ai, { model: nombre, generationConfig: { responseMimeType: "application/json", responseSchema: esquema } });
      const r = await conTiempo(model.generateContent([PROMPT(tipoElegido), { inlineData: { data, mimeType: blob.type || "image/jpeg" } }]), ms);
      const j = JSON.parse(r.response.text());
      const n = v => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null);
      return { min: n(j.minutos), km: n(j.km), kcal: j.kcal == null ? null : Math.round(j.kcal), tipo: j.tipo || "desconocido", esReloj: !!j.esReloj, confianza: j.confianza || "baja", nota: j.nota || "", modelo: nombre };
    } catch (e) { ultimo = e; console.warn("IA", nombre, e && e.message); }
  }
  throw ultimo || new Error("La IA no respondió");
};
window.dispatchEvent(new Event("ia-lista"));
