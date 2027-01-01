/* FAM Coach: burbuja flotante, consejo del día, planes de carrera (5K, 10K, 21K),
   entrenos en casa guiados con figuras animadas, y chat con Gemini.
   Usa la API que expone app.js en window.FAM_APP. */
(function(){
const $c = id => document.getElementById(id);
const F = () => window.FAM_APP;
const yo = () => F().yo(), diasDe = (...x) => F().diasDe(...x), weekStart = x => F().weekStart(x), dayKey = x => F().dayKey(x), racha = x => F().racha(x),
  valido = x => F().valido(x), num = x => F().num(x), esc = x => F().esc(x), mv = (...x) => F().mv(...x), abrirHoja = x => F().abrirHoja(x),
  cerrarHoja = (...x) => F().cerrarHoja(...x), toast = x => F().toast(x), abrirReg = () => F().abrirReg();
const E = {pop:"cubic-bezier(.34,1.56,.64,1)", io:"cubic-bezier(.77,0,.175,1)"}, RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TIPOS = new Proxy({}, {get:(_, k) => F().TIPOS[k]});

const DIA = 864e5;

/* ---------- planes de carrera: 3 salidas por semana ---------- */
const plan = id => window.FAM_MEDALLAS.plan(id);
const PLANES = ["5k","10k","15k","21k"];
const clave = () => "famPlan_" + (F().myId || "x");
const leerPlan = () => { try{ return JSON.parse(localStorage.getItem(clave()) || "null"); }catch(_){ return null; } };
const guardarPlan = v => { try{ v ? localStorage.setItem(clave(), JSON.stringify(v)) : localStorage.removeItem(clave()); }catch(_){} };
// salidas de correr de una semana, emparejadas con las sesiones del plan (de mayor a menor)
function progresoSemana(p, i, inicio){
  const me = yo(); if(!me) return [false,false,false];
  const ws = inicio + i*7*DIA;
  const runs = F().entrenos.filter(e=>e.mid===me.id && e.tipo==="correr" && valido(e) && weekStart(e.ts)===ws).map(e=>num(e.km)||0).sort((a,b)=>b-a);
  const ses = p.semanas[i].map((s,k)=>({k, km:s.km})).sort((a,b)=>b.km-a.km), hecho = [false,false,false];
  ses.forEach(s=>{ const j = runs.findIndex(r=>r >= s.km*0.9); if(j>=0){ hecho[s.k] = true; runs.splice(j,1); } });
  return hecho;
}

/* ---------- consejo del día (sin IA, al instante) ---------- */
function consejo(){
  const me = yo(); if(!me) return {t:"Hola", p:"Vincula tu cuenta para que pueda ayudarte."};
  const ws = weekStart(Date.now()), d = diasDe(me.id, ws), f = Math.max(0, F().cfg.meta - d);
  const hoyIdx = (new Date().getDay()+6)%7, quedan = 7 - hoyIdx, hoyHecho = F().entrenos.some(e=>e.mid===me.id && valido(e) && dayKey(e.ts)===dayKey(Date.now()));
  const r = racha(me.id), pl = leerPlan();
  let t, p;
  if(f===0){ t = "Semana cumplida"; p = r>=3 ? `Llevas ${r} semanas seguidas. Si entrenas más, que sea suave: recuperar también es entrenar.` : "Ya no pones al pozo. Un día extra suma para tus medallas."; }
  else if(f > quedan - (hoyHecho?1:0)){ t = "Esta semana ya no alcanza"; p = `Te faltan ${f} y quedan ${quedan - (hoyHecho?1:0)} días. Igual entrena: sostiene tu racha de medallas y te deja listo para la próxima.`; }
  else if(f === quedan - (hoyHecho?1:0)){ t = "Sin margen"; p = `Te faltan ${f} y quedan justo ${f} días. Tienes que entrenar todos, empezando ${hoyHecho?"mañana":"hoy"}.`; }
  else if(hoyIdx >= 3){ t = `Vas ${d} de ${F().cfg.meta}`; p = `Te ${f===1?"falta 1":`faltan ${f}`}. ${hoyHecho?"Hoy ya cumpliste: descansa y mañana":"Si entrenas hoy y"} ${f>1?`otro día antes del domingo, cumples.`:"cumples."}`; }
  else { t = `Vas ${d} de ${F().cfg.meta}`; p = hoyHecho ? "Hoy ya sumaste. Buen ritmo para la semana." : "Hoy es buen día para sumar. Aunque sean 3 km caminando, cuenta."; }
  let ses = null;
  if(pl){ const P = plan(pl.id), i = Math.floor((ws - pl.inicio)/(7*DIA)); if(P && i>=0 && i<P.sem){ const h = progresoSemana(P, i, pl.inicio), k = h.findIndex(x=>!x); if(k>=0) ses = {P, i, s:P.semanas[i][k]}; } }
  return {t, p, ses};
}

/* ---------- entreno en casa: figura animada por poses ---------- */
// puntos: cabeza(h), cuello(n), cadera(c), codos(ce,de), manos(cm,dm), rodillas(cr,dr), pies(cp,dp). Caja 100x100.
const P0 = {h:[50,14],n:[50,25],c:[50,52],ce:[43,38],cm:[41,52],de:[57,38],dm:[59,52],cr:[46,70],cp:[45,88],dr:[54,70],dp:[55,88]};
const pose = o => ({...P0, ...o});
const EJ = {
  jacks:{n:"Saltos de tijera", tip:"Abre brazos y piernas a la vez. Aterriza suave.", ms:700, p:[pose({}), pose({h:[50,11],n:[50,22],c:[50,49],ce:[38,15],cm:[33,5],de:[62,15],dm:[67,5],cr:[41,68],cp:[35,86],dr:[59,68],dp:[65,86]})]},
  rodillas:{n:"Rodillas arriba", tip:"Trota en el sitio subiendo las rodillas a la cadera.", ms:420, p:[pose({cr:[44,52],cp:[46,68],de:[58,36],dm:[56,26],ce:[42,40],cm:[40,52]}), pose({dr:[56,52],dp:[54,68],ce:[42,36],cm:[44,26],de:[58,40],dm:[60,52]})]},
  sentadilla:{n:"Sentadillas", tip:"Cadera atrás y abajo, espalda recta, rodillas sobre los pies.", ms:1500, p:[
    pose({h:[48,14],n:[48,25],c:[48,52],ce:[56,36],cm:[66,34],de:[56,36],dm:[66,34],cr:[50,70],cp:[48,88],dr:[50,70],dp:[48,88]}),
    pose({h:[56,32],n:[54,42],c:[38,64],ce:[62,48],cm:[72,46],de:[62,48],dm:[72,46],cr:[56,70],cp:[50,88],dr:[56,70],dp:[50,88]})]},
  flexiones:{n:"Flexiones", tip:"Cuerpo recto como tabla. Si cuesta, apoya las rodillas.", ms:1500, p:[
    pose({h:[84,48],n:[76,52],c:[46,58],ce:[76,64],cm:[76,76],de:[76,64],dm:[76,76],cr:[30,66],cp:[14,74],dr:[30,66],dp:[14,74]}),
    pose({h:[86,62],n:[78,66],c:[46,68],ce:[66,64],cm:[76,76],de:[66,64],dm:[76,76],cr:[30,71],cp:[14,75],dr:[30,71],dp:[14,75]})]},
  plancha:{n:"Plancha", tip:"Antebrazos en el piso, abdomen firme, no hundas la cadera.", ms:2400, p:[
    pose({h:[82,58],n:[74,62],c:[44,64],ce:[72,76],cm:[86,76],de:[72,76],dm:[86,76],cr:[28,69],cp:[12,75],dr:[28,69],dp:[12,75]}),
    pose({h:[82,57],n:[74,61],c:[44,62],ce:[72,76],cm:[86,76],de:[72,76],dm:[86,76],cr:[28,68],cp:[12,75],dr:[28,68],dp:[12,75]})]},
  zancada:{n:"Zancadas", tip:"Paso largo, baja hasta que ambas rodillas formen ángulo recto.", ms:1600, p:[
    pose({ce:[50,40],cm:[50,54],de:[50,40],dm:[50,54]}),
    pose({h:[50,26],n:[50,37],c:[50,62],ce:[50,50],cm:[50,64],de:[50,50],dm:[50,64],cr:[64,68],cp:[66,88],dr:[40,80],dp:[28,88]})]},
  escalador:{n:"Escaladores", tip:"En posición de flexión, lleva las rodillas al pecho alternando rápido.", ms:500, p:[
    pose({h:[84,46],n:[76,50],c:[48,58],ce:[76,62],cm:[76,76],de:[76,62],dm:[76,76],cr:[62,64],cp:[52,74],dr:[32,66],dp:[16,75]}),
    pose({h:[84,46],n:[76,50],c:[48,58],ce:[76,62],cm:[76,76],de:[76,62],dm:[76,76],cr:[32,66],cp:[16,75],dr:[62,64],dp:[52,74]})]},
  puente:{n:"Puente de glúteo", tip:"Boca arriba, rodillas dobladas. Sube la cadera y aprieta.", ms:1600, p:[
    pose({h:[14,78],n:[24,78],c:[50,80],ce:[34,84],cm:[46,86],de:[34,84],dm:[46,86],cr:[66,64],cp:[74,86],dr:[66,64],dp:[74,86]}),
    pose({h:[14,78],n:[24,76],c:[50,62],ce:[34,84],cm:[46,86],de:[34,84],dm:[46,86],cr:[68,58],cp:[74,86],dr:[68,58],dp:[74,86]})]},
  abdominal:{n:"Abdominales", tip:"Sube el pecho hacia las rodillas sin jalar el cuello.", ms:1400, p:[
    pose({h:[14,80],n:[24,80],c:[50,82],ce:[18,72],cm:[12,70],de:[18,72],dm:[12,70],cr:[64,64],cp:[76,86],dr:[64,64],dp:[76,86]}),
    pose({h:[30,62],n:[36,68],c:[50,82],ce:[46,62],cm:[54,56],de:[46,62],dm:[54,56],cr:[64,64],cp:[76,86],dr:[64,64],dp:[76,86]})]},
  burpee:{n:"Burpees", tip:"Abajo, patada atrás, vuelve y salta. A tu ritmo, sin perder forma.", ms:900, p:[
    pose({ce:[38,16],cm:[34,6],de:[62,16],dm:[66,6],h:[50,10],n:[50,21],c:[50,48],cr:[47,66],cp:[46,84],dr:[53,66],dp:[54,84]}),
    pose({h:[60,46],n:[56,54],c:[40,66],ce:[62,66],cm:[64,80],de:[62,66],dm:[64,80],cr:[56,74],cp:[50,88],dr:[56,74],dp:[50,88]}),
    pose({h:[84,52],n:[76,56],c:[46,62],ce:[76,68],cm:[76,80],de:[76,68],dm:[76,80],cr:[30,70],cp:[14,78],dr:[30,70],dp:[14,78]}),
    pose({h:[60,46],n:[56,54],c:[40,66],ce:[62,66],cm:[64,80],de:[62,66],dm:[64,80],cr:[56,74],cp:[50,88],dr:[56,74],dp:[50,88]})]},
  descanso:{n:"Descanso", tip:"Respira. Toma agua si necesitas.", ms:3000, p:[pose({}), pose({h:[50,13],n:[50,24]})]}
};
const RUTINAS = [
  {id:"express", n:"Express", min:20, d:"Cuerpo completo para un día apurado.", ej:["jacks","sentadilla","flexiones","escalador","zancada","plancha","burpee","abdominal"]},
  {id:"fuerza", n:"Fuerza en casa", min:30, d:"Piernas, pecho y core sin equipo.", ej:["rodillas","sentadilla","flexiones","zancada","puente","plancha","abdominal","sentadilla","flexiones","escalador"]},
  {id:"completa", n:"Completa FAM", min:45, d:"La más completa. Con cualquiera llegas a 175 kcal si le pones intensidad.", ej:["jacks","rodillas","sentadilla","flexiones","zancada","escalador","puente","plancha","burpee","abdominal"]}
];
const INT = {suave:{n:"Suave", w:30, r:30}, medio:{n:"Medio", w:40, r:20}, fuerte:{n:"Fuerte", w:45, r:15}};
const RETOS = ["¡Vamos, no pares!", "Mantén la forma, no la velocidad.", "Respira y sigue.", "Este es el que cuenta.", "Tú puedes, faltan pocos.", "Aprieta el abdomen.", "Más que ayer."];
const RETOS_FUERTE = ["Reto: 2 repeticiones extra antes de descansar.", "Reto: sube un poco el ritmo los últimos 10 segundos.", "Reto: no apoyes las rodillas en esta."];

function figuraSVG(){
  return `<svg viewBox="0 0 100 100" class="fig" aria-hidden="true"><line x1="6" y1="90" x2="94" y2="90" class="piso"/>
    <g class="cuerpo"><polyline class="b" data-k="n,ce,cm"/><polyline class="b" data-k="n,de,dm"/><polyline class="b" data-k="c,cr,cp"/><polyline class="b" data-k="c,dr,dp"/><polyline class="t" data-k="n,c"/><circle class="cab" r="6"/></g></svg>`;
}
let anim = null; window.__figSVG = figuraSVG();
function animarFigura(svg, ej){
  cancelAnimationFrame(anim);
  const lines = [...svg.querySelectorAll("[data-k]")], cab = svg.querySelector(".cab"), ps = EJ[ej].p, ms = EJ[ej].ms, t0 = performance.now();
  const lerp = (a,b,t)=>[a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
  const dibuja = P => { lines.forEach(l=>l.setAttribute("points", l.dataset.k.split(",").map(k=>P[k].join(",")).join(" "))); cab.setAttribute("cx", P.h[0]); cab.setAttribute("cy", P.h[1]); };
  if(RM){ dibuja(ps[0]); return; }
  const paso = now => { const x = (Math.max(0, now - t0) / ms) % ps.length, i = Math.floor(x), f = x - i, e = (1 - Math.cos(f*Math.PI))/2;
    const A = ps[i], B = ps[(i+1)%ps.length], P = {}; for(const k in A) P[k] = lerp(A[k], B[k], e); dibuja(P); anim = requestAnimationFrame(paso); };
  anim = requestAnimationFrame(paso);
}

/* ---------- reproductor de rutina ---------- */
// Cada ejercicio: dos fotos del mismo atleta (posición inicial y final) con los músculos que trabaja en dorado.
// Si las fotos no cargan, queda la figura de líneas.
let run = null;
const IMG_V = "1";
const img = (ej, k) => `/img/ej/${ej}_${k}.webp?v=${IMG_V}`;
const INFO = {
  jacks:{m:"Hombros, gemelos y cadera", c:["Aterriza suave en la punta de los pies.","Brazos estirados hasta arriba.","Rodillas un poco flexionadas, nunca trabadas."]},
  rodillas:{m:"Flexores de cadera, cuádriceps y abdomen", c:["Sube la rodilla hasta la altura de la cadera.","Tronco recto, no te eches hacia atrás.","Mueve los brazos al ritmo de las piernas."]},
  sentadilla:{m:"Cuádriceps y glúteos", c:["Cadera atrás, como si te sentaras en una silla.","Rodillas en la línea de los pies, sin juntarlas.","Talones apoyados y pecho arriba."]},
  zancada:{m:"Cuádriceps, glúteos e isquiotibiales", c:["Baja hasta que ambas rodillas formen 90°.","Rodilla de adelante encima del tobillo.","Tronco recto, no te inclines."]},
  flexiones:{m:"Pecho, tríceps y hombros", c:["Cuerpo recto de la cabeza a los talones.","Codos a 45°, pegados al cuerpo.","Si cuesta, apoya las rodillas y sigue."]},
  plancha:{m:"Abdomen, oblicuos y espalda baja", c:["Codos justo debajo de los hombros.","No hundas ni subas la cadera.","Respira, no aguantes el aire."]},
  escalador:{m:"Abdomen, cadera y hombros", c:["Manos debajo de los hombros.","Espalda plana, cadera a la altura de los hombros.","Mira al piso un poco adelante, no a tus pies."]},
  puente:{m:"Glúteos e isquiotibiales", c:["Sube hasta alinear hombros, cadera y rodillas.","Aprieta los glúteos arriba un segundo.","No arquees la espalda baja."]},
  abdominal:{m:"Abdomen", c:["Espalda baja pegada al piso.","No jales el cuello con las manos.","Sube con el abdomen, despacio."]},
  burpee:{m:"Piernas, pecho, hombros y abdomen", c:["Manos al piso delante de los pies.","Salta con los brazos arriba.","A tu ritmo, sin perder la forma."]},
  descanso:{m:"", c:["Respira hondo por la nariz.","Toma agua si lo necesitas."]}
};
const fotosOk = {};
function probarFotos(ej){ if(ej in fotosOk) return fotosOk[ej]; fotosOk[ej] = new Promise(r => { let n = 0, ok = 0; ["a","b"].forEach(k => { const im = new Image(); im.onload = () => { ok++; if(++n === 2) r(ok === 2); }; im.onerror = () => { if(++n === 2) r(false); }; im.src = img(ej, k); }); }); return fotosOk[ej]; }
let flip = 0;
function mostrarEj(ej, preview){
  clearInterval(flip); cancelAnimationFrame(anim);
  const el = $c("casaPlay"), st = el.querySelector(".cp-stage"), A = st.querySelector(".cp-f.a"), B = st.querySelector(".cp-f.b"), fig = st.querySelector(".fig");
  st.classList.toggle("prev", !!preview);
  probarFotos(ej).then(ok => {
    if(!run || (run.vista !== ej)) return;
    st.classList.toggle("foto", ok);
    if(!ok){ animarFigura(fig, ej); return; }
    A.src = img(ej, "a"); B.src = img(ej, "b"); A.classList.add("on"); B.classList.remove("on");
    if(RM) return;
    const paso = Math.max(450, (EJ[ej]?.ms || 1500) / 2); let t = 0;
    flip = setInterval(() => { if(run?.pausa) return; t ^= 1; A.classList.toggle("on", !t); B.classList.toggle("on", !!t); }, paso);
  });
}

/* Sonido: WebAudio con envolventes (nada de pitidos planos) */
let audio = null;
const pref = (k, d) => { try{ const v = localStorage.getItem("famCoach_" + k); return v === null ? d : v === "1"; }catch(_){ return d; } };
const setPref = (k, v) => { try{ localStorage.setItem("famCoach_" + k, v ? "1" : "0"); }catch(_){} };
function ac(){ try{ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if(audio.state === "suspended") audio.resume(); return audio; }catch(_){ return null; } }
function tono(f, d = .12, {tipo = "sine", vol = .12, en = 0, baja = 0} = {}){
  const a = ac(); if(!a || !pref("sonido", true)) return;
  const t = a.currentTime + en, o = a.createOscillator(), g = a.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if(baja) o.frequency.exponentialRampToValueAtTime(baja, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02);
}
const SFX = {
  tick:  () => tono(1500, .03, {vol:.03}),
  cuenta:() => { tono(880, .16, {tipo:"triangle", vol:.16}); tono(1760, .08, {vol:.04}); },
  go:    () => { [523, 659, 784, 1047].forEach((f,i) => tono(f, .28, {tipo:"triangle", vol:.12, en:i*.06})); tono(90, .25, {vol:.25, baja:45}); },
  pausa: () => { tono(784, .22, {tipo:"sine", vol:.1}); tono(523, .34, {tipo:"sine", vol:.1, en:.14}); },
  mitad: () => { tono(1175, .1, {tipo:"triangle", vol:.08}); tono(1568, .14, {tipo:"triangle", vol:.08, en:.09}); },
  diez:  () => { tono(660, .09, {tipo:"square", vol:.05}); tono(660, .09, {tipo:"square", vol:.05, en:.14}); },
  fin:   () => { [523, 659, 784, 1047, 1319].forEach((f,i) => tono(f, .5, {tipo:"triangle", vol:.11, en:i*.11})); [1047,1319,1568].forEach(f => tono(f, 1.1, {vol:.06, en:.6})); }
};

/* Voz del coach con el nombre de cada socio */
let vozEs = null;
function elegirVoz(){
  const vs = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); if(!vs.length) return null;
  const rank = v => (/(419|MX|US|PE|CO|AR|CL)/i.test(v.lang) ? 4 : 0) + (/google|paulina|m[oó]nica|helena|sabina|premium|enhanced|natural/i.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0);
  return vs.sort((a,b) => rank(b) - rank(a))[0];
}
try{ speechSynthesis.onvoiceschanged = () => { vozEs = elegirVoz(); }; vozEs = elegirVoz(); }catch(_){}
function decir(t, {cortar = true} = {}){
  if(!pref("voz", true) || !("speechSynthesis" in window)) return;
  try{ if(cortar) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = vozEs?.lang || "es-419"; if(vozEs) u.voice = vozEs; u.rate = 1.06; u.pitch = 1.02; u.volume = 1; speechSynthesis.speak(u); }catch(_){}
}
const nom = () => (yo()?.apodo || "").split(" ")[0];
const al = a => a[Math.floor(Math.random()*a.length)];
const FRASES = {
  empieza: n => al([`¡Vamos ${n}! `, `¡Dale ${n}! `, `¡Con todo ${n}! `, "¡Arrancamos! "]),
  mitad:   n => al([`Mitad, ${n}. Mantén la forma.`, `Vas a la mitad. Sigue así, ${n}.`, "Mitad. Respira y sigue.", `Bien ${n}, ya es la mitad.`]),
  diez:    n => al([`¡Faltan diez segundos, ${n}!`, `Diez segundos, ${n}. ¡Aprieta!`, `¡Últimos diez, ${n}! No pares.`]),
  descanso:(n, s) => al([`Descansa. Sigue ${s}.`, `Bien hecho, ${n}. Ahora ${s}.`, `Respira. Lo que viene: ${s}.`]),
  fin:     n => `¡Rutina completa, ${n}! Eres una máquina. Saca la foto del reloj.`
};

function armar(rut, int){
  const I = INT[int], total = rut.min*60, bloques = [];
  let t = 0, k = 0; const L = rut.ej.length;
  while(t < total){ const ej = rut.ej[k % L]; bloques.push({ej, s:I.w, r:Math.floor(k/L)+1, p:(k%L)+1}); t += I.w; if(t >= total) break; bloques.push({ej:"descanso", s:Math.min(I.r, total - t), sig:rut.ej[(k+1) % L]}); t += I.r; k++; }
  const rondas = Math.max(...bloques.map(b => b.r || 0));
  bloques.forEach(b => b.R = rondas);
  return bloques;
}
const mmss = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
function restante(){ if(!run) return 0; const i = Math.max(0, run.i); return run.quedan + run.bl.slice(i+1).reduce((t,b)=>t+b.s, 0) + (run.i < 0 ? run.bl[0].s : 0); }
function pintaTop(){
  const el = $c("casaPlay"), tot = run.bl.reduce((t,b)=>t+b.s, 0), r = restante();
  el.querySelector(".cp-left").textContent = mmss(r);
  el.querySelector(".cp-bar i").style.width = ((1 - r/tot)*100).toFixed(2) + "%";
}
function pintaSig(ej){
  const el = $c("casaPlay"), n = el.querySelector(".cp-next");
  if(!ej){ n.hidden = true; return; }
  n.hidden = false; n.querySelector("b").textContent = EJ[ej]?.n || "";
  const im = n.querySelector("img"); probarFotos(ej).then(ok => { im.hidden = !ok; if(ok) im.src = img(ej, "a"); });
}
let claveT = 0;
function claves(ej){
  clearInterval(claveT); const c = INFO[ej]?.c || [], p = $c("casaPlay").querySelector(".cp-clave"); let k = 0;
  const pon = t => { p.textContent = t; mv(p,[{opacity:0, transform:"translateY(6px)"},{opacity:1, transform:"none"}],{duration:280, easing:"cubic-bezier(.23,1,.32,1)"}); };
  if(!c.length){ p.textContent = ""; return; }
  pon(c[0]); claveT = setInterval(() => { if(run?.pausa) return; k = (k+1) % c.length; pon(c[k]); }, 7000);
}
function siguienteTrab(){ for(let j = run.i + 1; j < run.bl.length; j++) if(run.bl[j].ej !== "descanso") return run.bl[j].ej; return null; }
async function empezar(rid, int){
  const rut = RUTINAS.find(r=>r.id===rid); if(!rut) return;
  const bl = armar(rut, int), el = $c("casaPlay");
  ac(); decir(`Prepárate, ${nom() || "campeón"}. Empezamos con ${EJ[bl[0].ej].n.toLowerCase()}. ${INFO[bl[0].ej].c[0]}`);
  run = {rut, int, bl, i:-1, quedan:5, prep:5, pausa:false, hecho:0, lock:null};
  $c("cpPausa").hidden = false; $c("cpPausa").textContent = "Pausa"; $c("cpSalta").hidden = false; $c("cpReg").hidden = true;
  $c("cpVoz").setAttribute("aria-pressed", pref("voz", true)); $c("cpSon").setAttribute("aria-pressed", pref("sonido", true));
  try{ run.lock = await navigator.wakeLock?.request("screen"); }catch(_){}
  el.hidden = false; el.classList.remove("done","rest","fin","pausa"); el.classList.add("prep"); document.body.style.overflow = "hidden"; mv(el,[{opacity:0},{opacity:1}],{duration:220});
  const b = bl[0];
  el.querySelector(".cp-ronda").textContent = `${rut.n} · ${INT[int].n}`;
  el.querySelector(".cp-cnt").textContent = "Primer ejercicio";
  el.querySelector(".cp-n").textContent = EJ[b.ej].n;
  el.querySelector(".cp-musc").textContent = INFO[b.ej].m;
  claves(b.ej); pintaSig(null);
  run.vista = b.ej; mostrarEj(b.ej, true);
  reloj(); run.tick = setInterval(tick, 1000);
}
function pintaBloque(){
  const b = run.bl[run.i], e = EJ[b.ej], el = $c("casaPlay"), trab = b.ej !== "descanso", ver = trab ? b.ej : (b.sig || "descanso");
  el.classList.remove("prep","fin"); el.classList.toggle("rest", !trab);
  const ref = trab ? b : run.bl[run.i+1] || b, L = run.rut.ej.length;
  el.querySelector(".cp-ronda").textContent = ref.R > 1 ? `Ronda ${ref.r || 1} de ${ref.R}` : run.rut.n;
  el.querySelector(".cp-cnt").textContent = trab ? `Ejercicio ${b.p} de ${Math.min(L, run.bl.filter(x=>x.r===b.r).length)}` : "Descanso · lo que viene";
  el.querySelector(".cp-n").textContent = trab ? e.n : EJ[b.sig]?.n || "Último esfuerzo";
  el.querySelector(".cp-musc").textContent = INFO[ver]?.m || "";
  claves(ver); pintaSig(trab ? siguienteTrab() : null);
  run.vista = ver; mostrarEj(ver, !trab);
  reloj();
  mv(el.querySelector(".cp-n"),[{opacity:0, transform:"translateY(10px) scale(.97)"},{opacity:1, transform:"none"}],{duration:320, easing:"cubic-bezier(.23,1,.32,1)"});
  if(trab){ SFX.go(); decir(FRASES.empieza(nom()) + e.n + ". " + (INFO[b.ej]?.c[0] || "")); }
  else { SFX.pausa(); decir(FRASES.descanso(nom(), (EJ[b.sig]?.n || "el final").toLowerCase())); }
}
function reloj(){
  const el = $c("casaPlay"), tot = run.i < 0 ? run.prep : run.bl[run.i].s;
  el.querySelector(".cp-t").textContent = run.quedan;
  el.querySelector(".cp-ring").style.strokeDasharray = `${(run.quedan/tot*100).toFixed(1)} 100`;
  pintaTop();
}
function golpe(n){
  const g = $c("casaPlay").querySelector(".cp-big"); g.textContent = n;
  mv(g,[{opacity:0, transform:"scale(1.6)"},{opacity:1, transform:"scale(1)", offset:.25},{opacity:0, transform:"scale(.8)"}],{duration:900, easing:"cubic-bezier(.23,1,.32,1)"});
}
function aviso(t){ const p = $c("casaPlay").querySelector(".cp-clave"); p.textContent = t; p.classList.add("reto"); setTimeout(()=>p.classList.remove("reto"), 4000); mv(p,[{opacity:0, transform:"scale(.96)"},{opacity:1, transform:"none"}],{duration:260, easing:E.pop}); }
function tick(){
  if(!run || run.pausa || run.fin) return;
  run.quedan--;
  if(run.i < 0){
    if(run.quedan <= 3 && run.quedan > 0){ SFX.cuenta(); golpe(run.quedan); }
    if(run.quedan <= 0){ run.i = 0; run.quedan = run.bl[0].s; golpe("¡YA!"); pintaBloque(); return; }
    return reloj();
  }
  const b = run.bl[run.i], trab = b.ej !== "descanso", el = $c("casaPlay");
  if(trab){ run.hecho++;
    if(run.quedan === Math.floor(b.s/2) && b.s >= 20){ SFX.mitad(); decir(FRASES.mitad(nom())); aviso(al(run.int==="fuerte" && Math.random()<.5 ? RETOS_FUERTE : RETOS)); }
    if(run.quedan === 10 && b.s > 14){ SFX.diez(); decir(FRASES.diez(nom())); el.classList.add("fin"); }
  } else if(run.quedan === 3 && b.s > 5) decir("Listo…", {cortar:false});
  if(run.quedan <= 3 && run.quedan > 0){ SFX.cuenta(); golpe(run.quedan); }
  else if(trab && run.quedan > 10) SFX.tick();
  if(run.quedan <= 0){ run.i++; if(run.i >= run.bl.length) return terminar(true); run.quedan = run.bl[run.i].s; pintaBloque(); return; }
  reloj();
}
function confeti(){
  if(RM) return; const el = $c("casaPlay"), cols = ["#C9A24E","#F6D98E","#fff","#8a6d2b"];
  for(let i = 0; i < 46; i++){ const p = document.createElement("i"); p.className = "cp-conf"; p.style.background = cols[i%4]; p.style.left = (50 + (Math.random()-.5)*20) + "%"; el.appendChild(p);
    const dx = (Math.random()-.5)*360, dy = -180 - Math.random()*260, r = Math.random()*720;
    p.animate([{transform:"translate(0,0) rotate(0)", opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(${r/2}deg)`, opacity:1, offset:.45},{transform:`translate(${dx*1.3}px,${dy+520}px) rotate(${r}deg)`, opacity:0}],{duration:2200 + Math.random()*800, easing:"cubic-bezier(.2,.7,.4,1)"}).finished.then(()=>p.remove()); }
}
function cerrarPlay(){ clearInterval(run?.tick); clearInterval(flip); clearInterval(claveT); cancelAnimationFrame(anim); try{ speechSynthesis.cancel(); }catch(_){} try{ run?.lock?.release(); }catch(_){} run = null;
  const el = $c("casaPlay"); mv(el,[{opacity:1},{opacity:0}],{duration:200}).finished.then(()=>{ el.hidden = true; el.getAnimations({subtree:true}).forEach(a=>a.cancel()); document.body.style.overflow = ""; }); }
function terminar(completa){
  if(!run || run.fin) return; run.fin = true;
  const min = Math.round(run.hecho/60), rut = run.rut, n = run.bl.slice(0, Math.max(0, run.i)).filter(x=>x.ej!=="descanso").length;
  clearInterval(run.tick); clearInterval(claveT);
  if(completa){ try{ const k = "famCasa_" + (F().myId||"x"); localStorage.setItem(k, String((+localStorage.getItem(k)||0) + 1)); }catch(_){} }
  const el = $c("casaPlay"); el.classList.remove("rest","fin","prep"); el.classList.add("done");
  el.querySelector(".cp-ronda").textContent = `${rut.n} · ${INT[run.int].n}`;
  el.querySelector(".cp-left").textContent = completa ? "0:00" : mmss(restante());
  el.querySelector(".cp-cnt").textContent = completa ? `${rut.min} minutos · ${n} ejercicios` : `${min} min de trabajo · ${n} ejercicios`;
  el.querySelector(".cp-n").textContent = completa ? `¡Rutina completa${nom() ? ", " + nom() : ""}!` : "Rutina terminada";
  el.querySelector(".cp-musc").textContent = completa ? "Hecho" : "Parcial";
  el.querySelector(".cp-clave").textContent = completa ? "Saca la foto del reloj ahora. Con 175 kcal o más, cuenta para el club." : "Si tu reloj marca 175 kcal o más, igual cuenta.";
  el.querySelector(".cp-t").textContent = "✓"; el.querySelector(".cp-ring").style.strokeDasharray = "100 100";
  if(completa) el.querySelector(".cp-bar i").style.width = "100%";
  pintaSig(null);
  $c("cpPausa").hidden = true; $c("cpSalta").hidden = true; $c("cpReg").hidden = false;
  if(completa){ SFX.fin(); confeti(); decir(FRASES.fin(nom())); }
}

/* ---------- panel del coach ---------- */
let pesta = "hoy", chat = [];
const chatKey = () => "famChat_" + (F().myId||"x");
try{ chat = JSON.parse(sessionStorage.getItem("famChat") || "[]"); }catch(_){ chat = []; }
function contexto(){
  const me = yo(); if(!me) return "Sin cuenta vinculada.";
  const ws = weekStart(Date.now()), d = diasDe(me.id, ws), pl = leerPlan();
  const mes = F().entrenos.filter(e=>e.mid===me.id && valido(e) && Date.now()-e.ts < 30*DIA);
  const por = {}; mes.forEach(e=>{ por[e.tipo] = por[e.tipo] || {n:0, km:0, min:0}; por[e.tipo].n++; por[e.tipo].km += num(e.km)||0; por[e.tipo].min += num(e.min)||0; });
  const hoy = new Date().toLocaleDateString("es-PE",{weekday:"long", day:"numeric", month:"long"});
  return [`Nombre: ${me.apodo}. Hoy es ${hoy}.`, `Esta semana: ${d} de ${F().cfg.meta} entrenos válidos.`, `Racha: ${racha(me.id)} semanas seguidas cumpliendo.`,
    `Últimos 30 días: ${Object.entries(por).map(([k,v])=>`${TIPOS[k]?.n||k} ${v.n} veces${v.km?`, ${Math.round(v.km*10)/10} km`:""}${v.min?`, ${Math.round(v.min)} min`:""}`).join("; ") || "sin entrenos"}.`,
    pl ? `Plan activo: ${plan(pl.id)?.n}, semana ${Math.floor((ws-pl.inicio)/(7*DIA))+1} de ${plan(pl.id)?.sem}.` : "Sin plan de carrera activo."].join("\n");
}
function vHoy(){
  const c = consejo();
  return `<div class="co-card"><span class="co-k">Hoy</span><b>${esc(c.t)}</b><p>${esc(c.p)}</p></div>
    ${c.ses ? `<div class="co-card gold"><span class="co-k">${esc(c.ses.P.n)} · semana ${c.ses.i+1}</span><b>${esc(c.ses.s.t)}</b><p>${esc(c.ses.s.txt)}</p></div>` : `<button class="co-card co-cta" type="button" data-cot="planes"><span class="co-k">Planes</span><b>Elige un plan de carrera</b><p>5K, 10K o media maratón, con 3 salidas por semana.</p></button>`}
    <button class="co-card co-cta" type="button" data-cot="casa"><span class="co-k">En casa</span><b>Entrena guiado sin salir</b><p>Rutinas de 20, 30 o 45 minutos con figuras animadas y temporizador.</p></button>
    <button class="co-card co-cta" type="button" data-cot="chat"><span class="co-k">Pregúntame</span><b>¿Qué hago hoy con 30 minutos?</b><p>Te respondo con tus datos de la semana.</p></button>`;
}
function vPlanes(){
  const pl = leerPlan(), P = pl && plan(pl.id);
  if(P){ const ws = weekStart(Date.now()), cur = Math.floor((ws - pl.inicio)/(7*DIA));
    const hechos = P.semanas.map((_,i)=>i<=cur ? progresoSemana(P, i, pl.inicio).filter(Boolean).length : 0).reduce((a,b)=>a+b,0);
    return `<div class="co-card gold"><span class="co-k">Tu plan</span><b>${esc(P.n)}</b><p>${cur<0?"Empieza el lunes.":cur>=P.sem?"Terminó el plan.":`Semana ${cur+1} de ${P.sem}.`} ${hechos} de ${P.sem*3} salidas hechas.</p><div class="mbar"><i style="width:${hechos/(P.sem*3)*100}%"></i></div></div>
      <div class="co-sem">${P.semanas.map((s,i)=>{ const h = i<=cur ? progresoSemana(P, i, pl.inicio) : [false,false,false];
        return `<details ${i===cur?"open":""}><summary><b>Semana ${i+1}</b><span>${h.filter(Boolean).length}/3</span></summary>${s.map((x,k)=>`<div class="co-ses ${h[k]?"ok":""}"><i>${h[k]?"✓":""}</i><div><b>${esc(x.t)}</b><span>${esc(x.txt)}</span></div></div>`).join("")}</details>`; }).join("")}</div>
      <p class="note">Las salidas se marcan solas cuando registras "Correr" con esa distancia o más.</p>
      <button class="btn ghost" type="button" id="coDejar">Dejar el plan</button>`;
  }
  return `<p class="note">Tres salidas por semana, que encajan con la meta de ${F().cfg.meta} del club. Empiezan el lunes.</p>${PLANES.map(id=>{ const x = plan(id);
    return `<div class="co-card"><span class="co-k">${x.sem} semanas</span><b>${x.n}</b><p>${x.d}</p><p class="note">Largo final: ${x.largos[x.sem-1]} km</p><button class="btn gold press" type="button" data-plan="${id}">Empezar ${x.n}</button></div>`; }).join("")}`;
}
let casaInt = "medio";
function vCasa(){
  let n = 0; try{ n = +localStorage.getItem("famCasa_" + (F().myId||"x")) || 0; }catch(_){}
  return `<div class="co-int" role="group" aria-label="Intensidad">${Object.entries(INT).map(([k,v])=>`<button type="button" data-int="${k}" aria-pressed="${k===casaInt}">${v.n}<small>${v.w}s / ${v.r}s</small></button>`).join("")}</div>
    ${RUTINAS.map(r=>`<div class="co-card co-rut"><div class="co-mini"><img alt="" loading="lazy" src="${img(r.ej[2], "b")}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'co-fb',innerHTML:window.__figSVG}))"></div><div><span class="co-k">${r.min} min</span><b>${r.n}</b><p>${r.d}</p><div class="co-tira">${[...new Set(r.ej)].map(e=>`<span>${EJ[e].n}</span>`).join("")}</div><button class="btn gold press" type="button" data-rut="${r.id}">Empezar</button></div></div>`).join("")}
    <p class="note">Rutinas completas: ${n}. Para que cuente en el club: 175 kcal en tu reloj y tus dos fotos, sin importar el tiempo.</p>`;
}
function vChat(){
  return `<div class="co-chat" id="coLog">${chat.length ? "" : `<div class="co-msg ia">Hola${yo()?`, ${esc(yo().apodo.split(" ")[0])}`:""}. Pregúntame lo que quieras de tu entrenamiento: qué hacer hoy, cómo llegar a la meta o cómo preparar tu carrera.</div>`}${chat.map(m=>`<div class="co-msg ${m.yo?"yo":"ia"}">${esc(m.t)}</div>`).join("")}</div>
    <div class="co-sug">${["¿Qué hago hoy con 30 minutos?","¿Cómo llego a 10K?","Estoy cansado, ¿descanso?"].map(s=>`<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    <form class="co-in" id="coForm"><label for="coTxt" class="sr">Mensaje para el coach</label><input id="coTxt" autocomplete="off" placeholder="Escribe al coach"><button class="btn gold" type="submit">Enviar</button></form>
    <p class="note">Usa Gemini con tus datos del club. No reemplaza a un médico ni a un nutricionista.</p>`;
}
function pintar(){
  const body = $c("coBody");
  body.innerHTML = ({hoy:vHoy, planes:vPlanes, casa:vCasa, chat:vChat})[pesta]();
  document.querySelectorAll("#coTabs [data-cot]").forEach(b=>b.setAttribute("aria-selected", b.dataset.cot===pesta));
  if(pesta==="casa") body.querySelectorAll(".co-mini .fig").forEach((f,i)=>animarMini(f, RUTINAS[i].ej[2]));
  if(pesta==="chat"){ const l = $c("coLog"); l.scrollTop = l.scrollHeight; }
  [...body.children].forEach((x,i)=>mv(x,[{opacity:0, transform:"translateY(6px)"},{opacity:1, transform:"none"}],{duration:220, delay:Math.min(i,6)*30}));
}
// figura pequeña quieta en la tarjeta (pose intermedia)
function animarMini(svg, ej){ const P = EJ[ej].p[1]; svg.querySelectorAll("[data-k]").forEach(l=>l.setAttribute("points", l.dataset.k.split(",").map(k=>P[k].join(",")).join(" "))); const c = svg.querySelector(".cab"); c.setAttribute("cx", P.h[0]); c.setAttribute("cy", P.h[1]); }
async function enviar(t){
  t = (t||"").trim(); if(!t) return;
  chat.push({yo:true, t}); chat = chat.slice(-16); pintar();
  const l = $c("coLog"); l.insertAdjacentHTML("beforeend", `<div class="co-msg ia esc" id="coPens"><i></i><i></i><i></i></div>`); l.scrollTop = l.scrollHeight;
  try{
    if(!window.coachIA) await new Promise((ok, mal)=>{ addEventListener("ia-lista", ok, {once:true}); setTimeout(()=>mal(new Error("sin IA")), 6000); });
    const r = await window.coachIA(chat, contexto());
    chat.push({yo:false, t:r});
  }catch(e){ console.error(e); chat.push({yo:false, t:"No pude responder ahora. Revisa tu conexión e inténtalo otra vez."}); }
  try{ sessionStorage.setItem("famChat", JSON.stringify(chat)); }catch(_){}
  if(pesta==="chat") pintar();
}
function abrir(p){ if(p) pesta = p; pintar(); abrirHoja($c("coach")); }

/* ---------- burbuja flotante que se arrastra ---------- */
function burbuja(){
  const b = $c("coachBtn"); if(!b) return;
  let pos = null; try{ pos = JSON.parse(localStorage.getItem("famCoachPos")||"null"); }catch(_){}
  const colocar = (x, y) => { const W = innerWidth, H = innerHeight, s = 56; x = Math.min(W - s - 8, Math.max(8, x)); y = Math.min(H - s - 96, Math.max(70, y)); b.style.left = x + "px"; b.style.top = y + "px"; return [x, y]; };
  const inicial = () => colocar(pos ? (pos[0] < 0.5 ? 12 : innerWidth - 68) : innerWidth - 68, pos ? pos[1]*innerHeight : innerHeight - 180);
  inicial(); addEventListener("resize", inicial);
  let drag = null;
  b.addEventListener("pointerdown", e=>{ drag = {x:e.clientX, y:e.clientY, bx:b.offsetLeft, by:b.offsetTop, mov:false}; b.setPointerCapture(e.pointerId); });
  b.addEventListener("pointermove", e=>{ if(!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if(Math.hypot(dx,dy) > 6) drag.mov = true; if(drag.mov){ b.classList.add("drag"); colocar(drag.bx + dx, drag.by + dy); } });
  b.addEventListener("pointerup", ()=>{ if(!drag) return; const mov = drag.mov; drag = null; b.classList.remove("drag");
    if(!mov){ abrir(); return; }
    const izq = b.offsetLeft + 28 < innerWidth/2, [x, y] = [izq ? 12 : innerWidth - 68, b.offsetTop];
    mv(b,[{left:b.style.left},{left:x+"px"}],{duration:320, easing:E.pop, fill:"none"}); colocar(x, y);
    try{ localStorage.setItem("famCoachPos", JSON.stringify([izq?0:1, y/innerHeight])); }catch(_){} });
  b.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); abrir(); } });
}
function mostrarBurbuja(){ const b = $c("coachBtn"); if(!b) return; const ver = !!(F().session && yo() && !F().gate.modo); if(b.hidden === !ver) return; b.hidden = !ver; if(ver) mv(b,[{opacity:0, transform:"scale(.6)"},{opacity:1, transform:"scale(1)"}],{duration:420, easing:E.pop}); }
setInterval(mostrarBurbuja, 1500);

/* ---------- eventos ---------- */
document.addEventListener("click", async e=>{
  const t = e.target;
  const tab = t.closest("[data-cot]"); if(tab && t.closest("#coach")){ pesta = tab.dataset.cot; pintar(); return; }
  if(t.closest("#coachX")) return cerrarHoja($c("coach"));
  const pl = t.closest("[data-plan]"); if(pl){ const hoy = weekStart(Date.now()), dia = (new Date().getDay()+6)%7; guardarPlan({id:pl.dataset.plan, inicio: dia <= 1 ? hoy : hoy + 7*DIA}); pintar(); toast(`${plan(pl.dataset.plan).n} listo. ${dia<=1?"Empieza esta semana.":"Empieza el lunes."}`); return; }
  if(t.closest("#coDejar")){ guardarPlan(null); pintar(); return; }
  const it = t.closest("[data-int]"); if(it){ casaInt = it.dataset.int; pintar(); return; }
  const ru = t.closest("[data-rut]"); if(ru){ ac(); try{ speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(" ")); }catch(_){} cerrarHoja($c("coach"), ()=>empezar(ru.dataset.rut, casaInt)); return; }
  const sg = t.closest("[data-sug]"); if(sg){ enviar(sg.dataset.sug); return; }
  if(t.closest("#cpPausa")){ if(!run || run.fin) return; run.pausa = !run.pausa; $c("cpPausa").textContent = run.pausa ? "Seguir" : "Pausa"; $c("casaPlay").classList.toggle("pausa", run.pausa); if(run.pausa){ try{ speechSynthesis.cancel(); }catch(_){} } else decir(`Seguimos, ${nom()}.`); return; }
  const tg = t.closest("#cpVoz,#cpSon"); if(tg){ const k = tg.id === "cpVoz" ? "voz" : "sonido", v = !pref(k, true); setPref(k, v); tg.setAttribute("aria-pressed", v); if(k === "voz" && !v){ try{ speechSynthesis.cancel(); }catch(_){} } return; }
  if(t.closest("#cpSalta")){ if(!run || run.fin) return; run.i++; if(run.i >= run.bl.length) return terminar(true); run.quedan = run.bl[run.i].s; pintaBloque(); return; }
  if(t.closest("#cpX")){ if(run && $c("cpReg").hidden && run.hecho > 60) return terminar(false); cerrarPlay(); return; }
  if(t.closest("#cpReg")){ window.famMarcarGuiado && window.famMarcarGuiado(run?.rut?.id || "casa"); cerrarPlay(); setTimeout(()=>{ abrirReg(); const chip = document.querySelector('#tipoChips [data-tipo="casa"]'); chip && chip.click(); }, 250); return; }
});
document.addEventListener("submit", e=>{ if(e.target.id==="coForm"){ e.preventDefault(); const i = $c("coTxt"); const v = i.value; i.value = ""; enviar(v); } });
burbuja();
window.FAM_COACH = {abrir, consejo, plan};
})();
