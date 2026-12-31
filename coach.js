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
function plan(id){
  const P = {
    "5k":{n:"Plan 5K", sem:6, d:"De cero a correr 5 km seguidos.", largos:[3,3.5,4,4,4.5,5], faciles:[2,2.5,2.5,3,3,2], inter:["6 x 1 min rápido, 1 min suave","6 x 1:30 rápido, 1:30 suave","5 x 2 min rápido, 1 min suave","4 x 3 min rápido, 1 min suave","3 x 4 min rápido, 1 min suave","15 min suave con 4 aceleraciones"]},
    "10k":{n:"Plan 10K", sem:8, d:"Para quien ya corre 5 km y quiere llegar a 10.", largos:[5,6,6.5,7,8,8.5,9,10], faciles:[4,4,5,5,5,6,6,4], inter:["5 x 3 min a ritmo fuerte","20 min a ritmo cómodo-fuerte","6 x 3 min a ritmo fuerte","25 min a ritmo cómodo-fuerte","5 x 4 min a ritmo fuerte","30 min a ritmo cómodo-fuerte","6 x 4 min a ritmo fuerte","20 min suave con 4 aceleraciones"]},
    "21k":{n:"Plan 21K", sem:12, d:"Media maratón. Ideal si ya corres 8 a 10 km.", largos:[8,9,10,11,12,13,14,15,16,18,12,21], faciles:[5,5,6,6,6,7,7,7,8,8,6,4], inter:["5 x 4 min fuerte","25 min tempo","6 x 4 min fuerte","30 min tempo","5 x 5 min fuerte","35 min tempo","6 x 5 min fuerte","40 min tempo","4 x 8 min fuerte","40 min tempo","25 min suave con aceleraciones","15 min muy suave"]}
  }[id];
  if(!P) return null;
  P.id = id;
  P.semanas = P.largos.map((l,i)=>[
    {t:"Fácil", km:P.faciles[i], txt:`${P.faciles[i]} km a ritmo de conversación`},
    {t:i===P.sem-1 ? "Suelto" : "Calidad", km:3, txt:P.inter[i]},
    {t:i===P.sem-1 ? "Carrera" : "Largo", km:l, txt:i===P.sem-1 ? `La prueba: ${l} km` : `${l} km suave, sin apurarte`}
  ]);
  return P;
}
const PLANES = ["5k","10k","21k"];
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
  {id:"completa", n:"Completa FAM", min:45, d:"Cuenta para el club si tu reloj marca 175 kcal.", ej:["jacks","rodillas","sentadilla","flexiones","zancada","escalador","puente","plancha","burpee","abdominal"]}
];
const INT = {suave:{n:"Suave", w:30, r:30}, medio:{n:"Medio", w:40, r:20}, fuerte:{n:"Fuerte", w:45, r:15}};
const RETOS = ["¡Vamos, no pares!", "Mantén la forma, no la velocidad.", "Respira y sigue.", "Este es el que cuenta.", "Tú puedes, faltan pocos.", "Aprieta el abdomen.", "Más que ayer."];
const RETOS_FUERTE = ["Reto: 2 repeticiones extra antes de descansar.", "Reto: sube un poco el ritmo los últimos 10 segundos.", "Reto: no apoyes las rodillas en esta."];

function figuraSVG(){
  return `<svg viewBox="0 0 100 100" class="fig" aria-hidden="true"><line x1="6" y1="90" x2="94" y2="90" class="piso"/>
    <g class="cuerpo"><polyline class="b" data-k="n,ce,cm"/><polyline class="b" data-k="n,de,dm"/><polyline class="b" data-k="c,cr,cp"/><polyline class="b" data-k="c,dr,dp"/><polyline class="t" data-k="n,c"/><circle class="cab" r="6"/></g></svg>`;
}
let anim = null;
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
let run = null, audio = null;
function bip(f = 880, d = .09){ try{ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.value = .06; o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + d); }catch(_){} }
function armar(rut, int){
  const I = INT[int], total = rut.min*60, bloques = [];
  let t = 0, k = 0;
  while(t < total){ const ej = rut.ej[k % rut.ej.length]; bloques.push({ej, s:I.w}); t += I.w; if(t >= total) break; bloques.push({ej:"descanso", s:Math.min(I.r, total - t), sig:rut.ej[(k+1) % rut.ej.length]}); t += I.r; k++; }
  return bloques;
}
async function empezar(rid, int){
  const rut = RUTINAS.find(r=>r.id===rid); if(!rut) return;
  const bl = armar(rut, int), el = $c("casaPlay");
  run = {rut, int, bl, i:0, quedan:bl[0].s, pausa:false, hecho:0, lock:null};
  $c("cpPausa").hidden = false; $c("cpPausa").textContent = "Pausa"; $c("cpSalta").hidden = false; $c("cpReg").hidden = true;
  try{ run.lock = await navigator.wakeLock?.request("screen"); }catch(_){}
  el.hidden = false; document.body.style.overflow = "hidden"; mv(el,[{opacity:0},{opacity:1}],{duration:220});
  bip(660,.05); pintaBloque(); run.tick = setInterval(tick, 1000);
}
function pintaBloque(){
  const b = run.bl[run.i], e = EJ[b.ej], el = $c("casaPlay"), trab = b.ej !== "descanso";
  el.classList.toggle("rest", !trab);
  el.querySelector(".cp-n").textContent = trab ? e.n : "Descanso";
  el.querySelector(".cp-tip").textContent = trab ? e.tip : `Sigue: ${EJ[b.sig]?.n || "fin"}`;
  el.querySelector(".cp-reto").textContent = "";
  const fig = el.querySelector(".fig"); animarFigura(fig, trab ? b.ej : (b.sig || "descanso"));
  if(!trab) fig.classList.add("prev"); else fig.classList.remove("prev");
  const hechos = run.bl.slice(0, run.i).reduce((t,x)=>t+x.s, 0), tot = run.bl.reduce((t,x)=>t+x.s, 0);
  el.querySelector(".cp-bar i").style.width = (hechos/tot*100) + "%";
  el.querySelector(".cp-cnt").textContent = `${run.bl.slice(0, run.i+1).filter(x=>x.ej!=="descanso").length} de ${run.bl.filter(x=>x.ej!=="descanso").length}`;
  reloj();
  mv(el.querySelector(".cp-n"),[{opacity:0, transform:"translateY(8px)"},{opacity:1, transform:"none"}],{duration:260});
}
function reloj(){
  const b = run.bl[run.i], el = $c("casaPlay");
  el.querySelector(".cp-t").textContent = run.quedan;
  el.querySelector(".cp-ring").style.strokeDasharray = `${(run.quedan/b.s*100).toFixed(1)} 100`;
}
function tick(){
  if(!run || run.pausa) return;
  run.quedan--; const b = run.bl[run.i];
  if(b.ej !== "descanso"){ run.hecho++;
    if(run.quedan === Math.floor(b.s/2)){ const lista = run.int==="fuerte" && Math.random()<.5 ? RETOS_FUERTE : RETOS; const r = $c("casaPlay").querySelector(".cp-reto"); r.textContent = lista[Math.floor(Math.random()*lista.length)]; mv(r,[{opacity:0, transform:"scale(.96)"},{opacity:1, transform:"none"}],{duration:260, easing:E.pop}); } }
  if(run.quedan <= 3 && run.quedan > 0) bip(run.quedan===1?990:770);
  if(run.quedan <= 0){ run.i++; if(run.i >= run.bl.length) return terminar(true); run.quedan = run.bl[run.i].s; bip(1180,.14); pintaBloque(); return; }
  reloj();
}
function cerrarPlay(){ clearInterval(run?.tick); cancelAnimationFrame(anim); try{ run?.lock?.release(); }catch(_){}
  const el = $c("casaPlay"); mv(el,[{opacity:1},{opacity:0}],{duration:200}).finished.then(()=>{ el.hidden = true; el.getAnimations({subtree:true}).forEach(a=>a.cancel()); document.body.style.overflow = ""; }); }
function terminar(completa){
  const min = Math.round(run.hecho/60), rut = run.rut;
  clearInterval(run.tick); cancelAnimationFrame(anim);
  if(completa){ try{ const k = "famCasa_" + (F().myId||"x"); localStorage.setItem(k, String((+localStorage.getItem(k)||0) + 1)); }catch(_){} }
  const el = $c("casaPlay"); el.classList.remove("rest");
  el.querySelector(".cp-n").textContent = completa ? "¡Rutina completa!" : "Rutina terminada";
  el.querySelector(".cp-tip").textContent = completa ? `${rut.n}: ${rut.min} minutos. ${rut.min>=45 ? "Si tu reloj marca 175 kcal, cuenta para el club." : "Para que cuente en el club necesitas 45 min y 175 kcal: súmale otra rutina."}` : `Hiciste ${min} minutos de trabajo.`;
  el.querySelector(".cp-reto").textContent = completa ? "Saca la foto del reloj ahora, antes de cerrar el entreno." : "";
  el.querySelector(".cp-t").textContent = "✓"; el.querySelector(".cp-ring").style.strokeDasharray = "100 100";
  el.querySelector(".cp-bar i").style.width = "100%";
  $c("cpPausa").hidden = true; $c("cpSalta").hidden = true; $c("cpReg").hidden = false;
  if(completa){ bip(880,.1); setTimeout(()=>bip(1320,.18), 140); }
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
    ${RUTINAS.map(r=>`<div class="co-card co-rut"><div class="co-mini">${figuraSVG()}</div><div><span class="co-k">${r.min} min${r.min>=45?" · cuenta para el club":""}</span><b>${r.n}</b><p>${r.d}</p><button class="btn gold press" type="button" data-rut="${r.id}">Empezar</button></div></div>`).join("")}
    <p class="note">Rutinas completas: ${n}. Para que cuente en el club: 45 minutos, 175 kcal y tus dos fotos.</p>`;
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
  if(pesta==="casa") body.querySelectorAll(".co-mini .fig").forEach((f,i)=>animarMini(f, RUTINAS[i].ej[1]));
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
  const ru = t.closest("[data-rut]"); if(ru){ cerrarHoja($c("coach"), ()=>empezar(ru.dataset.rut, casaInt)); return; }
  const sg = t.closest("[data-sug]"); if(sg){ enviar(sg.dataset.sug); return; }
  if(t.closest("#cpPausa")){ run.pausa = !run.pausa; $c("cpPausa").textContent = run.pausa ? "Seguir" : "Pausa"; return; }
  if(t.closest("#cpSalta")){ run.i++; if(run.i >= run.bl.length) return terminar(true); run.quedan = run.bl[run.i].s; pintaBloque(); return; }
  if(t.closest("#cpX")){ if(run && $c("cpReg").hidden && run.hecho > 60) return terminar(false); cerrarPlay(); return; }
  if(t.closest("#cpReg")){ cerrarPlay(); setTimeout(()=>{ abrirReg(); const chip = document.querySelector('#tipoChips [data-tipo="casa"]'); chip && chip.click(); }, 250); return; }
});
document.addEventListener("submit", e=>{ if(e.target.id==="coForm"){ e.preventDefault(); const i = $c("coTxt"); const v = i.value; i.value = ""; enviar(v); } });
burbuja();
window.FAM_COACH = {abrir, consejo, plan};
})();
