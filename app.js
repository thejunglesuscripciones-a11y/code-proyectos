{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const DAY = 864e5, WEEK = 7*DAY;
const dayKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const weekStart = ts => { const d = new Date(ts); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d.getTime(); };
const fmtWeek = ws => { const a = new Date(ws), b = new Date(ws + 6*DAY); const o = {day:"numeric",month:"short"}; return `${a.toLocaleDateString("es-PE",o)} al ${b.toLocaleDateString("es-PE",o)}`; };
const when = ts => new Date(ts).toLocaleString("es-PE",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
const money = n => "US$ " + Math.round(n).toLocaleString("es-PE");
async function shrink(file){
  const url = URL.createObjectURL(file);
  try{
    const img = await new Promise((ok,bad)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=bad; i.src=url; });
    const k = Math.min(1, 1280/Math.max(img.width,img.height));
    const c = document.createElement("canvas"); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    return await new Promise(r=>c.toBlob(r,"image/jpeg",0.82));
  } finally { URL.revokeObjectURL(url); }
}
/* ---------- movimiento (tokens en MOBILE-DESIGN.md) ---------- */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const E = {out:"cubic-bezier(.23,1,.32,1)", io:"cubic-bezier(.77,0,.175,1)", sheet:"cubic-bezier(.32,.72,0,1)", pop:"cubic-bezier(.34,1.56,.64,1)"};
// Anima con WAAPI; con movimiento reducido deja solo fundidos o salta al final.
function mv(el, k, o = {}){
  if(!el) return {finished:Promise.resolve(), cancel(){}};
  if(RM){ const soloOpacidad = k.every(f => Object.keys(f).every(p => p==="opacity" || p==="offset"));
    if(!soloOpacidad) return {finished:Promise.resolve(), cancel(){}}; }
  return el.animate(k, {easing:E.out, fill:"both", ...o});
}
function toast(t){
  const el = $("toast"); el.textContent = t; clearTimeout(toast.h); el.getAnimations().forEach(a=>a.cancel());
  el.hidden = false; mv(el,[{opacity:0, transform:"translate(-50%,16px)"},{opacity:1, transform:"translate(-50%,0)"}],{duration:400, easing:"ease"});
  toast.h = setTimeout(()=>{ mv(el,[{opacity:1, transform:"translate(-50%,0)"},{opacity:0, transform:"translate(-50%,16px)"}],{duration:260, easing:"ease"}).finished.then(()=>{ el.hidden = true; el.getAnimations().forEach(a=>a.cancel()); }); }, 3200);
}
function abrirHoja(el){ el.hidden = false; document.body.style.overflow = "hidden"; el.getAnimations().forEach(a=>a.cancel()); mv(el,[{transform:"translateY(100%)"},{transform:"translateY(0)"}],{duration:400, easing:E.sheet}); }
function cerrarHoja(el, fin){ if(el.hidden) return fin && fin(); mv(el,[{transform:"translateY(0)"},{transform:"translateY(100%)"}],{duration:260}).finished.then(()=>{ el.hidden = true; el.getAnimations().forEach(a=>a.cancel()); document.body.style.overflow = ""; fin && fin(); }); }
function rodar(box, de, a, ms = 300){ if(!box || de===a || RM) return; box.classList.add("roll"); const sube = a > de; box.innerHTML = sube ? `<span>${de}</span><span>${a}</span>` : `<span>${a}</span><span>${de}</span>`;
  [...box.children].forEach(c=>mv(c, sube ? [{transform:"translateY(0)"},{transform:"translateY(-100%)"}] : [{transform:"translateY(-100%)"},{transform:"translateY(0)"}], {duration:ms})); }
function contar(el, hasta, ms = 900){ const t0 = performance.now(), f = x => 1 - Math.pow(1-x, 4);
  if(RM){ el.textContent = money(hasta); return; }
  const paso = now => { const k = Math.min(1, (now-t0)/ms); el.textContent = money(hasta*f(k)); if(k<1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); }
const fx = {};   // efectos pendientes que se aplican después de renderizar
const setStatus = t => $("status").textContent = t;

/* ---------- requerimientos del club (guía FAM Club) ---------- */
const TIPOS = {
  gimnasio:{n:"Gimnasio", c:"#B07CFF", ic:"GYM", req:{min:45}, det:"Cualquier rutina en el gimnasio."},
  casa:{n:"En casa", c:"#D6AE5B", ic:"CASA", req:{kcal:175}, det:"Rutina en casa: 175 kcal o más, sin importar el tiempo."},
  correr:{n:"Correr", c:"#5BD67A", ic:"RUN", req:{km:3}, det:"Aire libre o en cinta. El tiempo no importa."},
  caminata:{n:"Caminata", c:"#9BD65B", ic:"WALK", req:{km:3}, det:"Caminata de al menos 3 km."},
  trekking:{n:"Trekking", c:"#C98A5B", ic:"TREK", req:{km:3}, det:"Cerro o sendero, al menos 3 km."},
  otro:{n:"Otro deporte", c:"#FF8A3D", ic:"TRAIL", req:{km:3}, det:"Running, trail u otro deporte similar."},
  nadar:{n:"Nadar", c:"#4DA3FF", ic:"SWIM", req:{km:3}, det:"En piscina. El tiempo no importa."},
  bici:{n:"Ciclismo", c:"#E8C15A", ic:"BIKE", req:{km:12}, det:"El tiempo no importa."}
};
const reqTxt = r => [r.min?`${r.min} min`:"", r.km?`${r.km} km`:"", r.kcal?`${r.kcal} kcal`:""].filter(Boolean).join(" + ");
function faltan(e){
  const t = TIPOS[e.tipo]; if(!t) return [];
  const f = [];
  if(t.req.min && (num(e.min)||0) < t.req.min) f.push(`${t.req.min} min`);
  if(t.req.km && (num(e.km)||0) < t.req.km) f.push(`${t.req.km} km`);
  if(t.req.kcal && (num(e.kcal)||0) < t.req.kcal) f.push(`${t.req.kcal} kcal`);
  if(!e.foto || !e.fotoReloj) f.push("las 2 fotos");
  return f;
}
const valido = e => !e.anulado && TIPOS[e.tipo] && faltan(e).length===0;

/* ---------- estado ---------- */
let db=null, fs=null, session=null, myId=null, isAdmin=false;
const C = window.FAM_CONFIG || {};
/* fotos: guardadas comprimidas en la colección "fotos" (plan gratuito de Firebase) */
const fotoCache = {};
const PIX = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const imgUrl = id => fotoCache[id] || PIX;
async function hidratar(){
  for(const img of document.querySelectorAll("img[data-fid]")){
    const id = img.dataset.fid; if(fotoCache[id]){ img.src = fotoCache[id]; continue; }
    if(hidratar.p[id]) continue;
    hidratar.p[id] = fs.collection("fotos").doc(id).get().then(d=>{ if(d.exists){ fotoCache[id] = d.data().d; document.querySelectorAll(`img[data-fid="${id}"]`).forEach(i=>i.src = fotoCache[id]); } }).catch(()=>{}).finally(()=>delete hidratar.p[id]);
  }
}
hidratar.p = {};
async function aDataURL(file){
  const url = URL.createObjectURL(file);
  try{
    const img = await new Promise((ok,bad)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=bad; i.src=url; });
    const k = Math.min(1, 900/Math.max(img.width,img.height));
    const c = document.createElement("canvas"); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally { URL.revokeObjectURL(url); }
}
let miembros=[], entrenos=[], estados={}, pedidos=[], empujones=[], empTodos=[];
let cfg = {meta:4, multa:20, pozoNombre:"", pozoMonto:0, inicio:null};
let vista = "semana", semanaVer = weekStart(Date.now()), fotoYo = null, fotoRel = null;

const yo = () => miembros.find(m=>m.uid && m.uid===myId);
const nombre = mid => miembros.find(m=>m.id===mid)?.apodo || "Miembro";
const entDe = (mid, ws) => entrenos.filter(e => e.mid===mid && weekStart(e.ts)===ws && valido(e));
const diasDe = (mid, ws) => new Set(entDe(mid, ws).map(e=>dayKey(e.ts))).size;
const inicioClub = () => cfg.inicio || weekStart(Date.now());
const estadoDe = (mid, ws) => estados[`${ws}_${mid}`]?.estado || null;

function cerradas(){ const out = [], hoy = weekStart(Date.now()); for(let ws = inicioClub(); ws < hoy; ws += WEEK) out.push(ws); return out; }
function multaDe(m, ws){
  if(weekStart(m.unido||0) > ws) return null;
  const d = diasDe(m.id, ws), est = estadoDe(m.id, ws);
  if(d >= cfg.meta) return null;
  if(est==="comodin" || est==="perdonado") return {estado:est, monto:0, dias:d};
  return {estado: est==="pagado" ? "pagado" : "pendiente", monto: num(cfg.multa)||20, dias:d};
}
function cuentas(){
  const porM = miembros.map(m => {
    const ini = num(m.deudaInicial)||0, iniPag = num(m.pagadoInicial)||0;
    let pend = Math.max(0, ini - iniPag), pag = iniPag; const lista = [];
    for(const ws of cerradas()){ const x = multaDe(m, ws); if(!x) continue; lista.push({ws, ...x}); if(x.estado==="pendiente") pend += x.monto; if(x.estado==="pagado") pag += x.monto; }
    const desc = descuentos(m); let saldo = 0;
    pend -= desc.total; if(pend < 0){ saldo = -pend; pend = 0; }
    return {m, pend, pag, ini, lista, desc, saldo};
  });
  return {porM, pend: porM.reduce((t,x)=>t+x.pend,0), pag: porM.reduce((t,x)=>t+x.pag,0)};
}
function racha(mid){
  let n = 0, ws = weekStart(Date.now());
  if(diasDe(mid, ws) >= cfg.meta) n++;
  ws -= WEEK;
  while(ws >= inicioClub() && (diasDe(mid, ws) >= cfg.meta || estadoDe(mid, ws)==="comodin")){ n++; ws -= WEEK; }
  return n;
}
// la mejor racha de la historia: las medallas de racha no se pierden si la racha se corta
function rachaMax(mid){ let n = 0, max = 0; for(const w of cerradas()){ n = diasDe(mid, w) >= cfg.meta ? n + 1 : 0; max = Math.max(max, n); } return Math.max(max, racha(mid)); }
// Topes de lo creíble en un solo entreno: si la IA o alguien escribe un número imposible, no suma a las medallas
// hasta que el administrador lo corrija (en el Muro sale "Revisar datos").
const TOPE = {kcal:2500, min:600, km:{correr:60, caminata:60, trekking:60, otro:60, nadar:15, ciclismo:250, gimnasio:0, casa:0}};
const raro = e => { const k = num(e.kcal)||0, m = num(e.min)||0, km = num(e.km)||0, tk = TOPE.km[e.tipo] ?? 60;
  return k > TOPE.kcal || m > TOPE.min || (km > 0 && tk === 0 ? false : km > tk); };
// Un entreno "por revisar" (doble chequeo con dudas, número subido a mano o fuera de tope) cuenta para la semana,
// pero no suma a medallas ni descuentos hasta que el administrador lo confirme con "Corregir datos".
const porRevisar = e => !e.corregido && (raro(e) || !!(e.ia && (e.ia.check?.revisar || e.ia.inflado)));
const kcalDe = e => { const k = num(e.kcal) || 0; return k > TOPE.kcal ? 0 : k; };
const kmDe = e => { const k = num(e.km) || 0, tk = TOPE.km[e.tipo] ?? 60; return tk && k > tk ? 0 : k; };
const mismoMes = (ts, ref = new Date()) => { const d = new Date(ts); return d.getMonth()===ref.getMonth() && d.getFullYear()===ref.getFullYear(); };
// Medallas personalizadas: definiciones y dibujo en /medallas.js (FAM_MEDALLAS)
const MED = () => window.FAM_MEDALLAS;
// Sello de los títulos del mes: misma familia "club", figura propia
function medallaSVG(fig, on){ return MED().svg({id:"t"+fig, n:"Título", fam:"club", fig, meta:1}, on?1:0, {uid:"t"}); }
// Estadísticas de medallas hasta un momento (hasta): sirve para saber en qué mes se ganó cada una.
const memoMed = new Map();
function statsMedallas(mid, hasta = Infinity){
  const corte = Math.min(hasta, Date.now());
  const es = entrenos.filter(e=>e.mid===mid && valido(e) && !porRevisar(e) && e.ts < corte);
  const me = miembros.find(m=>m.id===mid);
  const semanas = [...new Set(es.map(e=>weekStart(e.ts)))], dias = new Set(es.map(e=>dayKey(e.ts)));
  const diasW = ws => new Set(es.filter(e=>weekStart(e.ts)===ws).map(e=>dayKey(e.ts))).size;
  const kmTipo = {}, nTipo = {}, mesK = {}, mesD = {};
  es.forEach(e=>{ kmTipo[e.tipo] = (kmTipo[e.tipo]||0) + kmDe(e); nTipo[e.tipo] = (nTipo[e.tipo]||0) + 1;
    const d = new Date(e.ts), k = d.getFullYear()*12+d.getMonth(); mesK[k] = (mesK[k]||0) + kcalDe(e); (mesD[k] = mesD[k] || new Set()).add(dayKey(e.ts)); });
  const cerr = cerradas().filter(w=>w+WEEK <= corte);
  // racha máxima hasta el corte
  let n = 0, rmax = 0; for(const w of cerr){ n = diasDe(mid, w) >= cfg.meta ? n+1 : 0; rmax = Math.max(rmax, n); }
  if(corte >= Date.now()) rmax = Math.max(rmax, racha(mid));
  // meses con todas sus semanas (lunes en ese mes, ya terminadas) en 5 o 7 días
  const mesesCon = min => { let c = 0; const porMes = {}; cerr.forEach(w=>{ const d = new Date(w), k = d.getFullYear()*12+d.getMonth(); (porMes[k] = porMes[k] || []).push(w); });
    for(const k in porMes){ const ws = porMes[k]; if(ws.length >= 4 && ws.every(w=>diasW(w) >= min)) c++; } return c; };
  const perf = cerr.map(w=>{ const ms = miembros.filter(m=>(m.unido||0) < w+WEEK); return ms.length > 1 && ms.some(m=>m.id===mid) && ms.every(m=>diasDe(m.id,w) >= cfg.meta || estadoDe(m.id,w)==="perdonado"); });
  let ps = 0, psMax = 0; perf.forEach(p=>{ ps = p ? ps+1 : 0; psMax = Math.max(psMax, ps); });
  const vueltas = me ? cerr.filter(w=>{ const x = multaDe(me, w); return x && x.monto > 0 && (w+WEEK < corte) && diasDe(mid, w+WEEK) >= cfg.meta && (w+2*WEEK <= corte || corte >= Date.now()); }).length : 0;
  const empOk = me?.uid ? empTodos.filter(p=>p.de===me.uid && p.ws+WEEK <= corte && diasDe(p.mid, p.ws) >= cfg.meta).length : 0;
  return {
    dias: dias.size, racha: rmax, vueltas,
    maxSem: Math.max(0, ...semanas.map(diasW)), maxMes: Math.max(0, ...Object.values(mesD).map(x=>x.size)),
    mes5: mesesCon(5), mes7: mesesCon(7),
    madrugadas: new Set(es.filter(e=>new Date(e.ts).getHours()<7).map(e=>dayKey(e.ts))).size,
    noches: new Set(es.filter(e=>new Date(e.ts).getHours()>=21).map(e=>dayKey(e.ts))).size,
    runMax: Math.max(0, ...es.filter(e=>e.tipo==="correr").map(kmDe)),
    km: es.reduce((t,e)=>t+kmDe(e),0), kmTipo, nTipo,
    kcalSem: Math.max(0, ...semanas.map(ws=>es.filter(e=>weekStart(e.ts)===ws).reduce((t,e)=>t+kcalDe(e),0))),
    kcalMes: Math.max(0, ...Object.values(mesK)), kcalTot: es.reduce((t,e)=>t+kcalDe(e),0),
    kpm: Math.max(0, ...es.filter(e=>num(e.min)>=20 && num(e.min)<=TOPE.min).map(e=>kcalDe(e)/num(e.min))),
    tipos: new Set(es.map(e=>e.tipo)).size,
    vbDados: me?.uid ? entrenos.filter(e=>e.ok && e.ok[me.uid] && e.mid!==mid && e.ts < corte).length : 0,
    empujonesOk: empOk, perfectas: perf.filter(Boolean).length, perfectasSeguidas: psMax,
    casaGuiado: new Set(es.filter(e=>e.tipo==="casa" && e.guiado).map(e=>dayKey(e.ts))).size,
    planes: planesHechos(mid, corte)
  };
}
// Un plan del coach se gana con el 80% de las salidas y la carrera final (con una semana de margen).
function planesHechos(mid, corte){
  const out = {}, M = MED(); if(!M.plan) return out;
  const runs = entrenos.filter(e=>e.mid===mid && valido(e) && !porRevisar(e) && e.tipo==="correr" && e.ts < corte);
  const grupos = new Map(); runs.filter(e=>e.plan && e.plan.id).forEach(e=>grupos.set(e.plan.id+"|"+e.plan.inicio, e.plan));
  for(const pl of grupos.values()){
    const P = M.plan(pl.id); if(!P || out[pl.id]) continue;
    let hechas = 0;
    for(let i=0; i<P.sem; i++){ const ws = pl.inicio + i*WEEK, km = runs.filter(e=>weekStart(e.ts)===ws).map(e=>num(e.km)||0).sort((x,y)=>y-x);
      P.semanas[i].map(s=>s.km).sort((x,y)=>y-x).forEach(k=>{ const j = km.findIndex(r=>r >= k*0.9); if(j>=0){ hechas++; km.splice(j,1); } }); }
    const final = P.largos[P.sem-1], finIni = pl.inicio + (P.sem-1)*WEEK, finFin = pl.inicio + (P.sem+1)*WEEK;
    const carrera = runs.some(e=>e.ts >= finIni && e.ts < finFin && (num(e.km)||0) >= final*0.95);
    if(carrera && hechas >= Math.ceil(P.sem*3*0.8)) out[pl.id] = true;
  }
  return out;
}
function medallas(mid, hasta = Infinity){
  const key = `${mid}|${hasta}|${entrenos.length}|${empTodos.length}|${Object.keys(estados).length}|${miembros.length}|${cfg.meta}`;
  if(memoMed.has(key)) return memoMed.get(key);
  const s = statsMedallas(mid, hasta), L = MED().lista;
  const base = L.filter(d=>d.fam!=="club" || !d.id.startsWith("col")).map(d=>{ const v = d.v(s) || 0; return {d, v, on: v >= d.meta}; });
  s.medallas = base.filter(x=>x.on).length;
  const cols = L.filter(d=>d.id.startsWith("col") && d.id!=="colall").map(d=>{ const v = d.v(s) || 0; return {d, v, on: v >= d.meta}; });
  s.todas = base.every(x=>x.on) && cols.every(x=>x.on);
  const all = L.map(d=>[...base, ...cols].find(x=>x.d===d) || {d, v: d.v(s)||0, on: (d.v(s)||0) >= d.meta});
  if(memoMed.size > 400) memoMed.clear();
  memoMed.set(key, all); return all;
}
// Descuentos por medallas: automáticos, 2 por mes (los de mayor monto); el resto queda en fila.
function descuentos(m){
  const out = {aplicados:[], fila:[], total:0};
  const ini = new Date(inicioClub()), hoy = new Date();
  let previas = new Set(), fila = [];
  for(let y = ini.getFullYear(), mo = ini.getMonth(); y*12+mo <= hoy.getFullYear()*12+hoy.getMonth(); mo++ , (mo>11 && (mo=0, y++))){
    const fin = new Date(y, mo+1, 1).getTime(), esHoy = y===hoy.getFullYear() && mo===hoy.getMonth();
    const ganadas = medallas(m.id, esHoy ? Infinity : fin).filter(x=>x.on && x.d.d > 0);
    ganadas.filter(x=>!previas.has(x.d.id)).forEach(x=>fila.push({id:x.d.id, n:x.d.n, d:x.d.d, mes:y*12+mo}));
    previas = new Set(ganadas.map(x=>x.d.id));
    if(cfg.descPausa) continue;
    fila.sort((p,q)=>q.d-p.d);
    fila.splice(0, 2).forEach(x=>{ out.aplicados.push({...x, aplicado:y*12+mo}); out.total += x.d; });
  }
  out.fila = fila; return out;
}
const fmtMed = (v, u) => { const r = Math.round(v*10)/10; return `${r>=1000 ? Math.round(r).toLocaleString("es-PE") : String(r).replace(".",",")} ${u}`; };
function medallaHtml(x, mid){
  return `<button type="button" class="medal ${x.on?"on":""}" data-med="${x.d.id}" data-mid="${mid}" aria-label="${esc(x.d.n)}${x.on?", ganada":""}${x.d.d?`, baja ${x.d.d} dólares`:""}">${x.d.d?`<i class="mtag">${x.on?`−$${x.d.d}`:`$${x.d.d}`}</i>`:""}${MED().svg(x.d, x.v, {uid:mid})}<span>${esc(x.d.n)}</span></button>`;
}
// Para revisar una medalla: los entrenos que más aportan a ella (kcal o km).
function aportes(x, mid){
  const u = x.d.u; if(!mid || !(u === "kcal" || u === "km")) return "";
  const val = u === "kcal" ? kcalDe : kmDe;
  const es = entrenos.filter(e=>e.mid===mid && valido(e) && val(e) > 0).sort((a,b)=>val(b)-val(a)).slice(0,3);
  if(!es.length) return "";
  const f = ts => new Date(ts).toLocaleDateString("es-PE",{day:"numeric", month:"short"});
  return `<p class="note maport">Lo que más suma: ${es.map(e=>`${f(e.ts)}, ${esc(TIPOS[e.tipo]?.n || e.tipo)}: ${fmtMed(val(e), u)}`).join(" · ")}</p>`;
}
function medallaDetalle(x, quien, mid){
  const pct = Math.min(100, x.v / x.d.meta * 100);
  return `<div class="mdet ${x.on?"on":""}">${MED().svg(x.d, x.v, {uid:"det"})}<div>
    <b>${esc(x.d.n)}</b><p>${esc(x.d.como)}</p>${x.d.d ? `<span class="mdesc">Baja ${money(x.d.d)} de la deuda</span>` : ""}
    <div class="mbar"><i style="width:${pct}%"></i></div>
    ${x.on ? aportes(x, mid) : ""}<span class="note">${x.on ? `${esc(quien)} la ganó: lleva ${fmtMed(x.v, x.d.u)}.` : `Va en ${fmtMed(Math.min(x.v, x.d.meta), "")}de ${fmtMed(x.d.meta, x.d.u)}. Le ${x.d.meta - x.v === 1 ? "falta" : "faltan"} ${fmtMed(x.d.meta - x.v, x.d.u)}.`}</span>
  </div></div>`;
}
// Títulos del mes: quién lidera cada cosa (incluye uno en broma)
function titulosMes(){
  const now = new Date(), es = entrenos.filter(e=>valido(e) && mismoMes(e.ts, now));
  const por = (f) => miembros.map(m=>({m, v:f(m.id)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v)[0];
  const sin = mid => { let n = 0, max = 0; cerradas().forEach(w => { if((miembros.find(x=>x.id===mid)?.unido||0) >= w+WEEK) return; const ok = diasDe(mid,w) >= cfg.meta || estadoDe(mid,w)==="perdonado"; n = ok ? 0 : n+1; max = Math.max(max,n); }); return max; };
  return [
    ["llama","Más calorías del mes", por(mid=>es.filter(e=>e.mid===mid).reduce((t,e)=>t+kcalDe(e),0)), v=>`${Math.round(v).toLocaleString("es-PE")} kcal`],
    ["caminante","El más caminador", por(mid=>es.filter(e=>e.mid===mid && (e.tipo==="caminata"||e.tipo==="trekking")).reduce((t,e)=>t+(num(e.km)||0),0)), v=>`${Math.round(v*10)/10} km`],
    ["rayo","Más intenso", por(mid=>Math.max(0,...es.filter(e=>e.mid===mid && num(e.min)>=20).map(e=>kcalDe(e)/num(e.min)))), v=>`${Math.round(v*10)/10} kcal por minuto`],
    ["corona","Racha más larga", por(mid=>racha(mid)), v=>`${v} ${v===1?"semana":"semanas"}`],
    ["pozo","Patrocinador del pozo", por(sin), v=>`${v} ${v===1?"semana":"semanas"} seguidas sin cumplir`]
  ].map(([ico,n,x,fmt])=>({ico,n,x,fmt}));
}

/* ---------- cabecera ---------- */
const ico = (n, cls="") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const iniciales = s => (s||"?").trim().charAt(0).toUpperCase();
function renderHead(){
  const me = yo();
  $("me").textContent = me ? (isAdmin ? `${me.apodo}, administrador` : me.apodo) : (db ? (isAdmin ? "Administrador sin nombre" : "") : "");
  $("acctBtn").hidden = !session;
  $("acctBtn").textContent = iniciales(me?.apodo || myEmail);
  $("cuentaQuien").textContent = session ? `${me?.apodo || "Sin nombre"} · ${myEmail}` : "";
  $("tabs").hidden = !(session && !gate.modo && (me || isAdmin));
  $("regBtn").disabled = !(me || isAdmin);
  $("adminBtn").hidden = !(session && cfg && !cfg.adminId);
  $("adminBtn").querySelector("span").textContent = cfg.existe ? "Soy el administrador" : "Configurar el club";
  if(gate.modo){ mostrarGate(); return; }
  const showJoin = !!(db && myId && !me && cargado);
  $("joinBox").hidden = !showJoin;
  if(showJoin){
    $("gateT").textContent = isAdmin ? "Asígnate tu nombre" : "Vinculando tu cuenta";
    $("gateMsg").textContent = isAdmin
      ? `Entraste como ${myEmail}. En Pozo, sección Miembros, escribe este correo en tu nombre y guarda. La app te vincula sola.`
      : `Entraste como ${myEmail}. Si no se vincula en unos segundos, pide al administrador que revise tu correo en la lista.`;
    $("gateBtns").innerHTML = "";
  }
}

/* ---------- vistas ---------- */
function render(){
  renderHead();
  if(gate.modo || !session) { if(!session) $("view").innerHTML = ""; return; }
  document.querySelectorAll("nav.tabs [data-v]").forEach(b=>b.setAttribute("aria-selected", b.dataset.v===vista));
  if(vista!=="semana") fondo(0);
  if(entrenosListos && yo()) clearTimeout(render.dt), render.dt = setTimeout(()=>avisarDescuentos(cuentas()), 1500);
  ({semana:vSemana, muro:vMuro, pozo:vPozo, ranking:vRanking, reglas:vReglas})[vista]();
  aplicarFx();
}
function aplicarFx(){
  if(fx.celda && vista==="semana"){ const {mid, d, de, a} = fx.celda, c = document.querySelector(`[data-c="${mid}_${d}"]`);
    if(c && c.classList.contains("on")){ delete fx.celda; c.classList.remove("on"); const f = document.createElement("i"); f.className = "fill"; c.appendChild(f);
      mv(f,[{clipPath:"inset(100% 0 0 0)"},{clipPath:"inset(0 0 0 0)"}],{duration:360, delay:120}).finished.then(()=>{ c.classList.add("on"); f.remove(); });
      setTimeout(()=>rodar(document.querySelector(`[data-tot="${mid}"]`), de, a), 200); } }
  if(fx.vb && vista==="muro"){ const {id, on, de, a} = fx.vb, b = document.querySelector(`[data-vb="${id}"]`);
    if(b && (b.getAttribute("aria-pressed")==="true") === on){ delete fx.vb; if(on) mv(b.querySelector("path"),[{strokeDashoffset:1},{strokeDashoffset:0}],{duration:260}); rodar(b.querySelector(".num"), de||"", a||"", 240); } }
  if(vista==="pozo" && !fx.pozoVisto){ fx.pozoVisto = true; const n = $("potN"), b = $("potBar"); if(n) contar(n, Number(n.dataset.v)); if(b) mv(b,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:900}); }
  if(vista==="ranking" && !fx.rankVisto){ fx.rankVisto = true; document.querySelectorAll(".rk .rb").forEach((r,i)=>mv(r,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:420, delay:i*50}));
    document.querySelectorAll(".mm[open] .medal").forEach((m,i)=>{ mv(m,[{opacity:0, transform:"scale(.96)"},{opacity:1, transform:"none"}],{duration:260, delay:Math.min(i,10)*30}); const p = m.querySelector(".m-prog"); if(p){ const d = p.getAttribute("stroke-dasharray"); mv(p,[{strokeDasharray:"0 100"},{strokeDasharray:d}],{duration:700, delay:200+Math.min(i,10)*30}); } }); }
}
const segs = (d, meta) => `<div class="segs ${d>=meta?"done":""}" aria-hidden="true">${Array.from({length:meta},(_,i)=>`<i class="${i<d?"on":""}"></i>`).join("")}</div>`;
function vSemana(){
  const ws = semanaVer, hoy = weekStart(Date.now()), actual = ws===hoy, cerrada = ws < hoy;
  const hoyIdx = (new Date().getDay()+6)%7, letras = ["L","M","M","J","V","S","D"];
  const multa = num(cfg.multa)||20, me = yo(), meta = cfg.meta;
  if(!cargado){
    $("view").innerHTML = `<div class="board skel" aria-label="Cargando la pizarra">${Array.from({length:5},()=>`<div class="brow"><div class="who">Nombre</div>${"<i class='c'></i>".repeat(7)}<div class="tot">0</div></div>`).join("")}</div>`;
    return;
  }
  // héroe: tu semana (un solo número protagonista)
  let hero = "";
  fondo(me && actual ? diasDe(me.id, ws)/meta : 0);
  if(me){
    const d = diasDe(me.id, ws), r = racha(me.id), falta = Math.max(0, meta-d);
    const hito = HITOS.find(h=>h>r) || null, prev = [...HITOS].reverse().find(h=>h<=r) || 0;
    const txt = d>=meta ? "Semana cumplida." : actual ? `Te ${falta===1?"falta 1 entreno":`faltan ${falta} entrenos`} para no poner al pozo.` : cerrada ? `No llegaste a ${meta}.` : "";
    hero = `<section class="hero">
      <div class="hero-top"><div class="big">${d}<small>de ${meta}</small></div>
        <div class="racha ${r?"":"cero"}" aria-label="Racha de ${r} semanas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8c1.3 3.4 5.2 5.2 5.2 9.9a5.2 5.2 0 0 1-10.4 0c0-2.5 1.2-4 2.5-5 .1 2.4 1.3 3.6 2.7 3.6 0-3.6-1.4-5.7 0-8.5z"/></svg><b>${r}</b><span>${r===1?"semana":"semanas"}</span></div></div>
      ${segs(d, meta)}
      <p class="muted">${txt}</p>
      ${hito ? `<div class="hito"><div class="hito-t"><span>Próximo hito de racha</span><b>${hito} semanas</b></div><div class="hbar"><i style="width:${Math.round((r-prev)/(hito-prev)*100)}%"></i></div></div>` : ""}
    </section>`;
  }
  const rows = [...miembros].sort((a,b)=>diasDe(b.id,ws)-diasDe(a.id,ws) || a.apodo.localeCompare(b.apodo)).map(m=>{
    const on = new Set(entDe(m.id, ws).map(e=>(new Date(e.ts).getDay()+6)%7)), d = diasDe(m.id, ws), est = estadoDe(m.id, ws);
    const ped = pedidos.find(p=>p.mid===m.id && p.ws===ws && !est);
    const antesInicio = ws < inicioClub();
    let st;
    if(d >= meta) st = `<small class="okc">Cumplió</small>`;
    else if(est==="perdonado") st = `<small>Perdonado</small>`;
    else if(cerrada && !antesInicio) st = `<small class="debt">${est==="pagado"?"Multa pagada":"Debe "+money(multa)}</small>`;
    else if(cerrada) st = `<small>Antes de la app</small>`;
    else st = `<small>Falta${meta-d===1?"":"n"} ${meta-d}</small>`;
    const emp = empujones.filter(x=>x.mid===m.id).length, yaEmp = empujones.some(x=>x.mid===m.id && x.de===myId);
    if(emp && actual && d < meta) st = st.replace("</small>", `, ${emp} ${emp===1?"empujón":"empujones"}</small>`);
    const pushBtn = actual && me && m.id!==me.id && d < meta && hoyIdx >= 3 ? `<div class="adm"><button class="push press" data-push="${esc(m.id)}" ${yaEmp?"disabled":""}>${ico("push")}${yaEmp?"Ya lo empujaste":"Empujar"}</button></div>` : "";
    const adminBtns = isAdmin && d < meta && !antesInicio && (cerrada || est) ? `<div class="adm">
        ${cerrada && !est ? `<button class="btn sm" data-est="pagado" data-mid="${esc(m.id)}">Marcar pagado</button>` : ""}
        ${cerrada && !est ? `<button class="btn sm" data-est="perdonado" data-mid="${esc(m.id)}">Perdonar</button>` : ""}
        ${est ? `<button class="btn sm ghost" data-est="" data-mid="${esc(m.id)}">Deshacer</button>` : ""}
      </div>` : "";
    return `<div class="brow ${d>=meta?"ok":""} ${me?.id===m.id?"me":""}">
      <div class="who">${esc(m.apodo)}${st}</div>
      ${letras.map((l,i)=>`<i class="c ${on.has(i)?"on":""} ${actual&&i===hoyIdx?"today":""}" data-c="${esc(m.id)}_${i}" aria-label="${l}${on.has(i)?" entrenó":""}"></i>`).join("")}
      <div class="tot" data-tot="${esc(m.id)}">${d}</div>
      ${pushBtn}
      ${adminBtns}
    </div>`;
  }).join("");
  $("view").innerHTML = `
    ${hero}
    ${clubHtml(ws, actual)}
    <section style="display:grid;gap:12px">
      <div class="wk"><button class="iconbtn" id="wPrev" aria-label="Semana anterior">${ico("l")}</button><div class="lbl"><b>${actual?"Esta semana":"Semana cerrada"}</b><span class="note">${fmtWeek(ws)}</span></div><button class="iconbtn" id="wNext" aria-label="Semana siguiente" ${actual?"disabled":""}>${ico("r")}</button></div>
      ${miembros.length ? `<div class="board"><div class="bhead"><span></span>${letras.map(l=>`<span>${l}</span>`).join("")}<span style="text-align:right">Días</span></div>${rows}</div>` : `<p class="muted">Todavía no hay miembros.</p>`}
    </section>
    <p class="note">Cada lunes se cierra la semana anterior. Quien no llegó a ${meta} pone ${money(multa)} al pozo. <button class="link" id="verReglas" style="min-height:0">Ver reglas</button></p>`;
}
const HITOS = [4,8,12,26,52];
function fondo(p){ const g = $("glow"); if(!g) return; g.style.opacity = Math.max(0, Math.min(1, p)).toFixed(2); g.classList.toggle("lleno", p>=1); }
function rachaClub(){
  const ok = w => { const act = miembros.filter(m => (m.unido||0) < w + WEEK); return act.length && act.every(m => diasDe(m.id, w) >= cfg.meta || ["comodin","perdonado"].includes(estadoDe(m.id, w))); };
  const ws = cerradas(); let actual = 0, mejor = 0, run = 0;
  ws.forEach(w => { run = ok(w) ? run + 1 : 0; mejor = Math.max(mejor, run); });
  for(let i = ws.length - 1; i >= 0 && ok(ws[i]); i--) actual++;
  return {actual, mejor};
}
function clubHtml(ws, actual){
  if(!actual || !miembros.length) return "";
  const r = rachaClub(), n = miembros.length, listos = miembros.filter(m => diasDe(m.id, ws) >= cfg.meta || estadoDe(m.id, ws)==="comodin");
  const txt = r.actual ? `${r.actual===1?"semana":"semanas"} seguidas en que los ${n} cumplieron${r.mejor>r.actual?`. Récord: ${r.mejor}`:""}` : `Si los ${n} cumplen esta semana, empieza la racha${r.mejor?`. Récord: ${r.mejor}`:""}.`;
  return `<section class="club" aria-label="Racha del club">
    <div class="cn ${r.actual?"":"zero"}">${r.actual}</div>
    <div><b>Racha del club</b><p>${txt}</p></div>
    <div class="who6">${miembros.map(m=>`<span class="${listos.includes(m)?"ok":""}">${esc(m.apodo.split(" ")[0])}</span>`).join("")}</div>
  </section>`;
}
function vMuro(){
  const xs = [...entrenos].sort((a,b)=>b.ts-a.ts).slice(0, 60);
  if(!xs.length){ $("view").innerHTML = `<div class="empty">${ico("feed")}<h2 class="disp" style="font-size:var(--t-title)">El muro está vacío</h2><p>Aquí salen los entrenos de todos con sus dos fotos. Registra el primero.</p>${yo()||isAdmin?`<button class="btn gold press" id="muroReg">Registrar entreno</button>`:""}</div>`; return; }
  const me = yo();
  $("view").innerHTML = `<div class="feed">${xs.map(e=>{
    const t = TIPOS[e.tipo] || {n:e.tipo, c:"#999"}, n = Object.keys(e.ok||{}).filter(k=>e.ok[k]).length;
    const mio = me && e.mid===me.id, di = !!(e.ok && myId && e.ok[myId]), f = faltan(e);
    const dat = [e.min?esc(e.min)+" min":"", e.km?esc(e.km)+" km":"", e.kcal?esc(e.kcal)+" kcal":""].filter(Boolean).join(", ");
    return `<article class="post">
      <div class="pair">${[e.foto,e.fotoReloj].filter(Boolean).map((fid,i)=>`<img src="${esc(imgUrl(fid))}" alt="${i?"Reloj":"Foto"} de ${esc(nombre(e.mid))}" data-big="${esc(fid)}" data-fid="${esc(fid)}" loading="lazy">`).join("")}</div>
      <div class="pb">
        <div class="ph1"><b>${esc(nombre(e.mid))}</b><span class="note">${esc(when(e.ts))}</span></div>
        <div class="act"><i class="dot" style="--c:${t.c}"></i><span>${esc(t.n)}</span>${dat?`<span class="muted">${dat}</span>`:""}</div>
        ${e.anulado ? `<p class="bad">Anulado por el administrador</p>` : f.length ? `<p class="bad">No cuenta: falta ${esc(f.join(", "))}</p>` : ""}
        ${e.nota ? `<p>${esc(e.nota)}</p>` : ""}
        ${porRevisar(e) ? `<p class="note warn">Revisar datos: ${raro(e) ? `${num(e.kcal)>TOPE.kcal?`${esc(e.kcal)} kcal`:num(e.min)>TOPE.min?`${esc(e.min)} min`:`${esc(e.km)} km`} parece un error de lectura` : e.ia?.inflado ? "los números se subieron a mano por encima de lo que leyó la IA" : `las lecturas de la IA no coinciden (${[e.ia.check.a, e.ia.check.b].map(x=>`${x.kcal ?? "–"} kcal · ${x.km ?? "–"} km · ${x.min ?? "–"} min`).join(" / ")})`}. Cuenta para la semana, pero no suma a medallas hasta que el administrador lo confirme.</p>` : e.ia?.check?.ok ? `<p class="note">Doble chequeo de la IA ✓</p>` : ""}${e.corregido ? `<p class="note">Datos corregidos por el administrador</p>` : e.ia && e.ia.editado ? `<p class="note">Números corregidos a mano</p>` : e.ia && !e.ia.esReloj ? `<p class="note">La IA no reconoció un reloj en la foto</p>` : ""}
        <div class="row">
          ${mio ? `<span class="note">${n} ${n===1?"visto bueno":"vistos buenos"}</span><button class="btn sm ghost" data-del="${esc(e.id)}" style="margin-left:auto">Borrar</button>` :
            myId ? `<button class="vb press" data-vb="${esc(e.id)}" aria-pressed="${di}" aria-label="${di?"Quitar visto bueno":"Dar visto bueno"}"><svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>Visto bueno<span class="num">${n||""}</span></button>` : ""}
          ${isAdmin && !mio ? `<span class="row" style="margin-left:auto;gap:4px"><button class="btn sm ghost" data-anular="${esc(e.id)}">${e.anulado?"Reactivar":"Anular"}</button><button class="btn sm ghost" data-del="${esc(e.id)}">Borrar</button></span>` : ""}
        </div>
        ${isAdmin ? `<details class="corr"${porRevisar(e)?" open":""}><summary class="link">${porRevisar(e)?"Confirmar o corregir datos":"Corregir datos"}</summary>
          <form class="corrF" data-corr="${esc(e.id)}">
            <label>Actividad<select name="tipo">${Object.entries(TIPOS).map(([k,v])=>`<option value="${k}"${k===e.tipo?" selected":""}>${esc(v.n)}</option>`).join("")}</select></label>
            <div class="corrG"><label>Min<input name="min" inputmode="decimal" value="${esc(e.min??"")}"></label><label>Km<input name="km" inputmode="decimal" value="${esc(e.km??"")}"></label><label>Kcal<input name="kcal" inputmode="decimal" value="${esc(e.kcal??"")}"></label></div>
            <button class="btn sm gold press" type="submit">${porRevisar(e)?"Confirmar estos datos":"Guardar corrección"}</button>
          </form></details>` : ""}
      </div>
    </article>`;
  }).join("")}</div>`;
}
function avisarDescuentos(c){
  const me = yo(); if(!me) return; const mx = c.porM.find(x=>x.m.id===me.id); if(!mx) return;
  const hoy = new Date(), mes = hoy.getFullYear()*12+hoy.getMonth();
  mx.desc.aplicados.filter(d=>d.aplicado===mes).forEach(d=>{ const k = `famDesc_${me.id}_${d.id}`; let ya = true; try{ ya = !!localStorage.getItem(k); localStorage.setItem(k,"1"); }catch(_){}
    if(!ya){ avisar({tipo:"descuento", mid:me.id, medalla:d.n, monto:d.d}); toast(`${d.n}: -${money(d.d)} en tu deuda.`); } });
}
function descHtml(c){
  const me = yo(), mx = me && c.porM.find(x=>x.m.id===me.id), todos = c.porM.flatMap(x=>x.desc.aplicados.map(d=>({...d, quien:x.m.apodo}))).sort((p,q)=>q.aplicado-p.aplicado).slice(0, 8);
  const mesTxt = k => new Date(Math.floor(k/12), k%12, 1).toLocaleDateString("es-PE",{month:"long", year:"numeric"});
  return `<section class="sec"><h2>Descuentos por medallas</h2>
    <p class="note">Algunas medallas bajan tu deuda: máximo 2 por mes, primero las de mayor monto; las demás quedan en fila para los meses siguientes.${cfg.descPausa?" <b style=\"color:var(--debt)\">El admin los pausó por ahora.</b>":""}</p>
    ${mx ? `<div class="line"><div><b>Tú</b><p class="note">${mx.desc.aplicados.length} aplicados${mx.desc.fila.length?`, ${mx.desc.fila.length} en fila (${mx.desc.fila.map(f=>`${esc(f.n)} -${money(f.d)}`).join(", ")})`:""}${mx.saldo?`. Saldo a favor ${money(mx.saldo)}: cubre tus próximas multas.`:""}</p></div><div class="amt okc">-${money(mx.desc.total)}</div></div>` : ""}
    ${todos.length ? todos.map(d=>`<div class="line"><div><b>${esc(d.quien)}</b><p class="note">${esc(d.n)}, ${mesTxt(d.aplicado)}</p></div><div class="amt okc">-${money(d.d)}</div></div>`).join("") : `<p class="muted">Todavía nadie ganó una medalla con descuento.</p>`}
  </section>`;
}
function vPozo(){
  const c = cuentas();
  const total = c.pag + c.pend, meta = num(cfg.pozoMonto) || 0;
  const pct = meta ? Math.min(100, Math.round(total/meta*100)) : 0;
  $("view").innerHTML = `
    <section class="hero pot">
      <span class="muted">Pozo común</span>
      <div class="big" id="potN" data-v="${total}">${money(total)}</div>
      <p class="muted">${money(c.pag)} pagado, <span style="color:var(--debt)">${money(c.pend)} por cobrar</span></p>
      ${meta ? `<div class="bar" role="img" aria-label="${pct}% de la meta"><i id="potBar" style="width:${pct}%;transform-origin:left"></i></div><p class="note">${pct}% de ${money(meta)} para ${esc(cfg.pozoNombre||"la meta común")}</p>` : `<p class="note">${isAdmin?"Ponle una meta al pozo en Ajustes, más abajo.":"El administrador todavía no definió la meta del pozo."}</p>`}
    </section>
    ${descHtml(c)}
    <section class="sec">
      <h2>Quién debe</h2>
      ${c.porM.length ? c.porM.sort((a,b)=>b.pend-a.pend).map(x=>`<div class="line">
        <div><b>${esc(x.m.apodo)}</b>${x.m.uid?"":` <span class="note">sin cuenta</span>`}
          <p class="note">${[x.ini?`Deuda anterior ${money(x.ini)}`:"", `${x.lista.filter(l=>l.estado==="pendiente"||l.estado==="pagado").length} multas en la app`, `pagó ${money(x.pag)}`, x.desc.total?`medallas -${money(x.desc.total)}`:"", x.saldo?`saldo a favor ${money(x.saldo)}`:""].filter(Boolean).join(", ")}</p></div>
        <div class="amt ${x.pend?"debt":"okc"}">${money(x.pend)}</div>
        ${(isAdmin && (x.lista.some(l=>l.estado==="pendiente") || x.ini > (num(x.m.pagadoInicial)||0))) ? `<details class="sub"><summary class="link" style="list-style:none">Gestionar pagos</summary><div style="display:grid;gap:8px;padding-top:4px">
          ${x.lista.filter(l=>l.estado==="pendiente").map(l=>`<div class="row"><span class="note">${fmtWeek(l.ws)}: ${l.dias} de ${cfg.meta}</span><button class="btn sm" data-est="pagado" data-mid="${esc(x.m.id)}" data-ws="${l.ws}">Marcar pagado</button></div>`).join("")}
          ${x.ini > (num(x.m.pagadoInicial)||0) ? `<form class="row" data-abono="${esc(x.m.id)}"><input class="inp" name="v" inputmode="numeric" placeholder="Monto" aria-label="Abono a la deuda anterior de ${esc(x.m.apodo)}" style="width:120px;min-height:40px"><button class="btn sm" type="submit">Registrar abono</button></form>` : ""}
        </div></details>` : ""}
      </div>`).join("") : `<p class="muted">Sin miembros todavía.</p>`}
    </section>
    ${isAdmin ? `<form class="sec" id="cfgForm">
      <h2>Ajustes del club</h2>
      <div class="g2">
        <label class="f" for="cMeta">Entrenos por semana<select id="cMeta">${[2,3,4,5,6].map(n=>`<option${n===cfg.meta?" selected":""}>${n}</option>`).join("")}</select></label>
        <label class="f" for="cMulta">Multa por semana (US$)<input id="cMulta" inputmode="numeric" value="${esc(cfg.multa)}"></label>
        <label class="f" for="cPozoN">Para qué es el pozo<input id="cPozoN" value="${esc(cfg.pozoNombre)}" placeholder="Viaje a la maratón"></label>
        <label class="f" for="cPozoM">Monto de la meta (US$)<input id="cPozoM" inputmode="numeric" value="${esc(cfg.pozoMonto||"")}"></label>
      </div>
      <label class="row" for="cDescP" style="gap:10px;margin-top:6px"><input type="checkbox" id="cDescP"${cfg.descPausa?" checked":""} style="width:22px;height:22px"> Pausar descuentos por medallas</label>
      <button class="btn gold press" type="submit" style="margin-top:8px">Guardar ajustes</button>
    </form>
    <section class="sec">
      <h2>Miembros</h2>
      ${miembros.map(m=>`<form class="memf" data-mem="${esc(m.id)}">
        <div class="g2">
          <label class="f">Nombre<input name="apodo" value="${esc(m.apodo)}" autocomplete="off"></label>
          <label class="f">Correo autorizado<input name="email" type="email" autocomplete="off" value="${esc(m.email||"")}" placeholder="correo@gmail.com"></label>
          <label class="f">Deuda anterior (US$)<input name="deuda" inputmode="numeric" value="${esc(m.deudaInicial||0)}"></label>
        </div>
        <div class="row">
          <button class="btn sm gold" type="submit">Guardar</button>
          ${m.uid?`<button class="btn sm ghost" type="button" data-unlink="${esc(m.id)}">Desvincular cuenta</button>`:`<span class="note">Aún no entra a la app</span>`}
          <button class="btn sm ghost" type="button" data-delmem="${esc(m.id)}" style="color:var(--debt);margin-left:auto">Eliminar</button>
        </div>
      </form>`).join("")}
      <form class="memf" id="addMem">
        <div class="g2">
          <label class="f">Nuevo miembro<input id="newName" autocomplete="off" placeholder="Nombre"></label>
          <label class="f">Correo<input id="newEmail" type="email" autocomplete="off" placeholder="correo@gmail.com"></label>
          <label class="f">Deuda anterior (US$)<input id="newDebt" inputmode="numeric" placeholder="0"></label>
        </div>
        <div class="row"><button class="btn sm gold" type="submit">Agregar miembro</button></div>
      </form>
    </section>` : ""}`;
}
function vRanking(){
  const ws = weekStart(Date.now()), now = new Date();
  const mes = mid => new Set(entrenos.filter(e=>e.mid===mid && valido(e) && mismoMes(e.ts, now)).map(e=>dayKey(e.ts))).size;
  const kcalMes = mid => entrenos.filter(e=>e.mid===mid && valido(e) && mismoMes(e.ts, now)).reduce((t,e)=>t+kcalDe(e),0);
  const total = mid => new Set(entrenos.filter(e=>e.mid===mid && valido(e)).map(e=>dayKey(e.ts))).size;
  const data = miembros.map(m=>({m, s:diasDe(m.id, ws), mes:mes(m.id), r:racha(m.id), t:total(m.id), k:kcalMes(m.id)})).sort((a,b)=>b.mes-a.mes || b.k-a.k || b.s-a.s);
  const maxMes = Math.max(0, ...data.map(x=>x.mes));
  const mesNom = now.toLocaleDateString("es-PE",{month:"long"}).toLowerCase();
  const tit = titulosMes();
  const kfmt = k => k>=1000 ? (Math.round(k/100)/10)+"k" : Math.round(k);
  $("view").innerHTML = `
    <section class="sec">
      <h2>Ranking de ${mesNom}</h2>
      ${data.length ? `<div class="rk h"><span></span><span></span><span>Semana</span><span>Mes</span><span>Kcal</span><span>Racha</span></div>
        ${data.map((x,i)=>`<div class="rk"><span class="pos ${i===0&&x.mes>0?"first":""}">${i+1}</span><span class="nm">${esc(x.m.apodo)}<i class="rb ${i===0&&x.mes>0?"first":""}" style="width:${maxMes?Math.max(4,x.mes/maxMes*100):4}%"></i></span><span class="n">${x.s}</span><span class="n">${x.mes}</span><span class="n">${kfmt(x.k)}</span><span class="n">${x.r}</span></div>`).join("")}
        <p class="note" style="margin-top:8px">Entrenos válidos, uno por día. Kcal: calorías del mes que leyó la IA. Racha: semanas seguidas cumpliendo.</p>` : `<p class="muted">Sin miembros todavía.</p>`}
    </section>
    <section class="sec">
      <h2>Títulos del mes</h2>
      <div class="titulos">${tit.map(t=>`<div class="tit ${t.x?"":"vacio"}">${medallaSVG(t.ico, !!t.x)}<div><b>${esc(t.n)}</b><span>${t.x ? `${esc(t.x.m.apodo)}, ${esc(t.fmt(t.x.v))}` : "Nadie todavía"}</span></div></div>`).join("")}</div>
    </section>
    <section class="sec">
      <h2>Medallas</h2>
      ${data.map(x=>{ const ms = medallas(x.m.id), k = ms.filter(v=>v.on).length; return `<details class="mm" ${x.m.id===yo()?.id?"open":""}><summary><b>${esc(x.m.apodo)}</b><span class="note">${k} de ${ms.length}, ${x.t} entrenos</span></summary>
        <div class="medals">${ms.map(v=>medallaHtml(v, x.m.id)).join("")}</div><div class="mdbox" id="md_${x.m.id}"></div></details>`; }).join("") || `<p class="muted">Sin miembros todavía.</p>`}
      <p class="note" style="margin-top:8px">Toca una medalla para ver por qué se gana y cuánto falta.</p>
    </section>`;
}
function vReglas(){
  const multa = num(cfg.multa)||20;
  $("view").innerHTML = `
    <button class="link" id="volverSemana">${ico("l")}Volver a la semana</button>
    <section class="sec">
      <h2>Para que tu entreno cuente</h2>
      <p class="muted" style="margin-bottom:8px">Mínimo ${cfg.meta} a la semana. Si no llegas, pones ${money(multa)} al pozo.</p>
      ${Object.values(TIPOS).map(t=>`<div class="req"><span class="t"><i class="dot" style="--c:${t.c}"></i>${esc(t.n)}</span><span class="mn">${esc(reqTxt(t.req))}</span><span class="d">${esc(t.det)}</span></div>`).join("")}
    </section>
    <section class="sec">
      <h2>Evidencia</h2>
      <ol class="rules">
        <li>Una foto tuya entrenando o al terminar.</li>
        <li>Una foto del reloj donde se vea el tiempo o la distancia. En casa, también las kcal.</li>
        <li>Cuenta un entreno por día. Dos el mismo día suman uno.</li>
        <li>Cada lunes se revisa la semana anterior. Quien no llegó a ${cfg.meta} pone ${money(multa)} al pozo.</li>
        <li>La foto del reloj la lee una IA: saca los minutos, la distancia y las calorías. Si se equivoca, puedes corregir los números.</li>
      </ol>
    </section>`;
}

/* ---------- formulario de registro ---------- */
$("tipoR").innerHTML = Object.entries(TIPOS).map(([k,t])=>`<option value="${k}">${esc(t.n)}</option>`).join("");
$("tipoChips").innerHTML = Object.entries(TIPOS).map(([k,t],i)=>`<button type="button" class="chip" data-tipo="${k}" aria-pressed="${i===0}"><b>${esc(t.n)}</b><svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join("");
$("tipoChips").addEventListener("click", e=>{
  const b = e.target.closest("[data-tipo]"); if(!b) return;
  $("tipoR").value = b.dataset.tipo;
  $("tipoChips").querySelectorAll("[data-tipo]").forEach(x=>x.setAttribute("aria-pressed", x===b));
  syncForm();
});
/* lectura del reloj con IA (ia.js) */
let iaRes = null, iaLeyendo = false, iaEditado = false;
function datosIA(){
  const t = TIPOS[$("tipoR").value], v = {min:num($("minR").value), km:num($("kmR").value), kcal:num($("kcalR").value)};
  const celda = (k, et, u) => { if(v[k]==null && !t.req[k]) return ""; const req = t.req[k], ok = req ? (v[k]||0) >= req : null;
    return `<div class="${ok===null?"":ok?"ok":"no"}"><b>${v[k]==null?"–":esc(v[k])}</b><span>${et}${req?` (mín. ${req}${u})`:""}</span></div>`; };
  $("iaDatos").innerHTML = celda("min","Minutos"," min") + celda("km","Km"," km") + celda("kcal","Kcal"," kcal");
}
async function leerIA(blob){
  iaRes = null; iaEditado = false; iaLeyendo = true; if($("iaCheck")) $("iaCheck").hidden = true;
  const box = $("iaBox"); box.hidden = false; box.classList.add("cargando"); $("iaT").textContent = "Leyendo tu reloj"; $("iaDatos").innerHTML = ""; $("iaNota").textContent = "La IA saca los minutos, la distancia y las calorías de la foto.";
  $("iaEditar").hidden = true; $("iaEdit").hidden = true; $("saveR").disabled = true; $("saveR").textContent = "Leyendo el reloj";
  try{
    if(!window.leerReloj) await new Promise((ok, mal) => { addEventListener("ia-lista", ok, {once:true}); setTimeout(()=>mal(new Error("sin IA")), 6000); });
    const r = await window.leerReloj(blob, TIPOS[$("tipoR").value].n);
    iaRes = r; $("minR").value = r.min ?? ""; $("kmR").value = r.km ?? ""; $("kcalR").value = r.kcal ?? "";
    const visto = TIPOS[r.tipo];
    $("iaT").textContent = r.esReloj ? "La IA leyó tu reloj" : "No parece la foto de un reloj";
    $("iaNota").textContent = [r.nota, visto && r.tipo !== $("tipoR").value ? `La pantalla parece de ${visto.n}.` : ""].filter(Boolean).join(" ");
    const ck = r.check || {};
    $("iaCheck").hidden = false; $("iaCheck").className = "iacheck " + (ck.ok ? "ok" : ck.revisar ? "no" : "");
    $("iaCheck").textContent = ck.ok ? "Doble chequeo: dos lecturas independientes coinciden." : ck.lecturas === 3 && !ck.revisar ? "Doble chequeo: las lecturas no coincidían y un tercer chequeo confirmó estos números." : ck.revisar ? "Doble chequeo: las lecturas no coinciden. Revisa los números; el administrador lo va a confirmar." : "Se leyó una sola vez (la otra lectura no respondió).";
    $("iaEditar").hidden = false;
  }catch(err){
    console.error(err); $("iaT").textContent = "No se pudo leer la foto";
    $("iaNota").textContent = "Escribe los números a mano. El administrador los puede revisar."; $("iaEdit").hidden = false;
  }finally{
    iaLeyendo = false; box.classList.remove("cargando"); $("saveR").disabled = false; $("saveR").textContent = "Guardar entreno"; syncForm();
  }
}
$("iaEditar").onclick = () => { $("iaEdit").hidden = false; $("iaEditar").hidden = true; mv($("iaEdit"),[{opacity:0, transform:"translateY(-6px)"},{opacity:1, transform:"none"}],{duration:220}); };
["minR","kmR","kcalR"].forEach(id => $(id).addEventListener("input", () => { iaEditado = true; }));
// Si la persona sube a mano un número por encima de lo que leyó la IA (más de 10 %), el entreno queda para revisar.
function inflado(){ if(!iaRes || !iaEditado) return false; const sube = (k, id) => { const ia = iaRes[k], v = num($(id).value); return v != null && (ia == null ? v > 0 : v > ia * 1.1 + 1); };
  return sube("min","minR") || sube("km","kmR") || sube("kcal","kcalR"); }
function syncForm(){
  if(!$("iaBox").hidden) datosIA();
  const pasos = [true, !!(fotoYo && fotoRel), !!(fotoYo && fotoRel) && !iaLeyendo];
  document.querySelectorAll("#regPasos i").forEach((x,k)=>x.classList.toggle("on", pasos[k]));
  $("regPasosT").textContent = !pasos[1] ? "Paso 2 de 3: sube tus dos fotos" : iaLeyendo ? "Paso 2 de 3: la IA está leyendo" : "Paso 3 de 3: revisa y guarda";
  $("reqR").textContent = ""; $("reqR").className = "";
  ["phYo","phRel"].forEach(id=>{ const ok = id==="phYo" ? fotoYo : fotoRel; if(ok) $(id).classList.remove("err"); });
}
$("regForm").addEventListener("input", syncForm);
// marcas del coach: plan activo en salidas de correr, rutina guiada en entrenos en casa
let guiadoCoach = null;
function extraCoach(mid, tipo){
  const x = {};
  if(mid===yo()?.id){
    if(tipo==="correr"){ try{ const p = JSON.parse(localStorage.getItem("famPlan_" + myId) || "null"); if(p && p.id) x.plan = {id:p.id, inicio:p.inicio}; }catch(_){} }
    if(tipo==="casa" && guiadoCoach && Date.now() - guiadoCoach.ts < 3*3600e3) x.guiado = guiadoCoach.id;
  }
  return x;
}
window.famMarcarGuiado = id => { guiadoCoach = {id, ts:Date.now()}; };
function abrirReg(){
  if(!(yo() || isAdmin)) return;
  $("paraBox").hidden = !isAdmin;
  if(isAdmin) $("paraR").innerHTML = miembros.map(m=>`<option value="${esc(m.id)}"${yo()?.id===m.id?" selected":""}>${esc(m.apodo)}</option>`).join("");
  abrirHoja($("regForm")); syncForm();
}
$("regBtn").onclick = abrirReg;
const SHOT = {phYo:`${ico("cam")}<span>Foto tuya</span>`, phRel:`${ico("watch")}<span>Foto del reloj</span>`};
function closeR(){ cerrarHoja($("regForm"), ()=>{ $("regForm").reset(); fotoYo = fotoRel = null; iaRes = null; $("iaBox").hidden = true; $("phYo").innerHTML = SHOT.phYo; $("phRel").innerHTML = SHOT.phRel; ["phYo","phRel"].forEach(id=>$(id).classList.remove("err")); $("tipoChips").querySelectorAll("[data-tipo]").forEach((x,i)=>x.setAttribute("aria-pressed", i===0)); $("saveR").disabled = false; }); }
$("cancelR").onclick = closeR;
async function pick(input, ph, set){
  const f = input.files?.[0]; if(!f) return; ph.innerHTML = `<span>Cargando foto</span>`;
  try{ const b = await shrink(f); set(b); ph.innerHTML = `<img src="${URL.createObjectURL(b)}" alt="Foto elegida">`; mv(ph.firstChild,[{opacity:0, transform:"scale(.96)"},{opacity:1, transform:"scale(1)"}],{duration:240}); }catch(_){ set(null); ph.innerHTML = `<span>No se pudo leer la foto. Elige otra.</span>`; }
  syncForm();
}
let celeTxtShare = "";
function celebrar(d, o = {}){
  const c = $("cele"), me = yo(), r = me ? racha(me.id) : 0, nueva = o.nuevas && o.nuevas[0];
  $("celeH").textContent = o.cumplio ? "Semana cumplida" : nueva && o.dup ? "Medalla nueva" : "Día sumado";
  $("celeN").innerHTML = `${d}<small>de ${cfg.meta}</small>`;
  $("celeSegs").innerHTML = segs(Math.min(d, cfg.meta), cfg.meta);
  $("celeTxt").textContent = o.cumplio ? "Ya no pones al pozo esta semana." : d >= cfg.meta ? "Semana ya cumplida. Suma para tus medallas." : `${cfg.meta-d===1?"Falta 1 día":`Faltan ${cfg.meta-d} días`} para cumplir la semana.`;
  $("celeMed").innerHTML = nueva ? `<div class="cm-new">${MED().svg(nueva.d, nueva.v, {uid:"cele"})}<div><span>Medalla nueva</span><b>${esc(nueva.d.n)}</b><p>${esc(nueva.d.como)}</p>${nueva.d.d ? `<p class="mdesc">-${money(nueva.d.d)} en tu deuda (máx. 2 por mes)</p>` : ""}</div></div>`
    : o.proxima ? `<div class="cm-next"><span>Próxima medalla</span><b>${esc(o.proxima.d.n)}</b><div class="mbar"><i style="width:${Math.min(100, o.proxima.v/o.proxima.d.meta*100)}%"></i></div><p class="note">${fmtMed(Math.min(o.proxima.v, o.proxima.d.meta), "")}de ${fmtMed(o.proxima.d.meta, o.proxima.d.u)}</p></div>` : "";
  celeTxtShare = `FAM Club: ${me?.apodo || ""} sumó un día. Va ${d} de ${cfg.meta} esta semana${r?`, racha de ${r} ${r===1?"semana":"semanas"}`:""}.${nueva?` Ganó la medalla ${nueva.d.n}.`:""}`;
  c.hidden = false;
  setTimeout(()=>{ // después de que se llena la casilla
    mv(c,[{opacity:0},{opacity:1}],{duration:200});
    mv($("celeN"),[{opacity:0, transform:"scale(.6)"},{opacity:1, transform:"scale(1)"}],{duration:500, easing:E.pop, delay:80});
    const ms = c.querySelector(".cm-new .msvg"); if(ms){ mv(ms,[{transform:"scale(.4) rotateY(0deg)", opacity:0},{transform:"scale(1.08) rotateY(300deg)", opacity:1, offset:.7},{transform:"scale(1) rotateY(360deg)"}],{duration:900, delay:420});
      const br = ms.querySelector(".m-brillo"); if(br) mv(br,[{transform:"skewX(-20deg) translateX(0)"},{transform:"skewX(-20deg) translateX(130px)"}],{duration:700, delay:1300, easing:E.io}); }
    const nb = c.querySelector(".cm-next .mbar i"); if(nb) mv(nb,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:700, delay:500});
    [...c.querySelectorAll("h2,p,button,.segs,.cm-next,.cm-new>div")].forEach((x,i)=>mv(x,[{opacity:0, transform:"translateY(8px)"},{opacity:1, transform:"none"}],{duration:300, delay:300+i*60}));
    const sp = $("sparks"); sp.innerHTML = RM || !(o.cumplio || nueva) ? "" : Array.from({length:14},()=>"<i></i>").join("");
    [...sp.children].forEach((p,i)=>{ const ang = i/14*Math.PI*2 + Math.random()*.3, r = 90 + Math.random()*60;
      p.animate([{opacity:1, transform:`rotate(${ang}rad) translateY(0) scaleY(1)`},{opacity:0, transform:`rotate(${ang}rad) translateY(-${r}px) scaleY(.4)`}],{duration:700, delay:160+Math.random()*80, easing:E.out, fill:"forwards"}); });
  }, 650);
}
$("celeShare").onclick = async () => {
  try{ if(navigator.share){ await navigator.share({text:celeTxtShare}); return; } }catch(_){ return; }
  location.href = "https://wa.me/?text=" + encodeURIComponent(celeTxtShare);
};
$("celeOk").onclick = () => mv($("cele"),[{opacity:1},{opacity:0}],{duration:200}).finished.then(()=>{ $("cele").hidden = true; $("cele").getAnimations({subtree:true}).forEach(a=>a.cancel()); });
/* cuenta */
$("acctBtn").onclick = () => { abrirHoja($("cuenta")); estadoNotif(); };
$("cuentaX").onclick = () => cerrarHoja($("cuenta"));
$("reglasBtn").onclick = () => cerrarHoja($("cuenta"), ()=>irA("reglas"));
const ORDEN = ["semana","muro","pozo","ranking","reglas"];
function irA(v){ const dir = Math.sign(ORDEN.indexOf(v) - ORDEN.indexOf(vista)); vista = v; try{localStorage.setItem("vista",vista)}catch(_){}; history.replaceState(null,"","#"+vista); render(); scrollTo(0,0);
  if(dir) mv($("view"),[{opacity:0, transform:`translateX(${dir*12}px)`},{opacity:1, transform:"none"}],{duration:220}); }
$("fotoYo").addEventListener("change", e=>pick(e.target, $("phYo"), b=>fotoYo=b));
$("fotoRel").addEventListener("change", async e=>{ await pick(e.target, $("phRel"), b=>fotoRel=b); if(fotoRel) leerIA(fotoRel); });
$("regForm").addEventListener("submit", async e=>{
  e.preventDefault(); if(!db || iaLeyendo) return;
  if(!fotoYo || !fotoRel){
    [["phYo",fotoYo,"Falta tu foto"],["phRel",fotoRel,"Falta la foto del reloj"]].forEach(([id,ok,msg])=>{ if(ok) return; const p = $(id); p.classList.add("err"); p.querySelector("span") && (p.querySelector("span").textContent = msg);
      mv(p,[{transform:"translateX(0)"},{transform:"translateX(-8px)"},{transform:"translateX(7px)"},{transform:"translateX(-5px)"},{transform:"translateX(3px)"},{transform:"translateX(0)"}],{duration:320, easing:"ease-in-out", fill:"none"}); });
    $("reqR").className = ""; $("reqR").textContent = "Sube las dos fotos para guardar el entreno."; return; }
  const mid = isAdmin ? $("paraR").value : yo()?.id; if(!mid) return;
  $("saveR").disabled = true; $("saveR").textContent = "Subiendo fotos";
  try{
    const subir = async blob => { const d = await aDataURL(blob); const ref = fs.collection("fotos").doc(); await ref.set({d, uid:myId}); fotoCache[ref.id] = d; return ref.id; };
    const [a, b] = [await subir(fotoYo), await subir(fotoRel)];
    const d = {mid, tipo:$("tipoR").value, min:num($("minR").value), km:num($("kmR").value), kcal:num($("kcalR").value), nota:$("notaR").value.trim(), foto:a, fotoReloj:b, ok:{}, anulado:false, por:myId, ts:Date.now(), ...extraCoach(mid, $("tipoR").value),
      ia: iaRes ? {min:iaRes.min, km:iaRes.km, kcal:iaRes.kcal, tipo:iaRes.tipo, esReloj:iaRes.esReloj, confianza:iaRes.confianza, modelo:iaRes.modelo, editado:iaEditado, check:iaRes.check || null, inflado:inflado()} : null};
    const ws = weekStart(Date.now()), antes = diasDe(mid, ws);
    const ganadas0 = new Set(medallas(mid).filter(x=>x.on).map(x=>x.d.id));
    const ref = fs.collection("entrenos").doc(); await ref.set(d);
    const nuevo = {id:ref.id, ...d};
    const yaEsta = entrenos.some(x=>x.id===ref.id); if(!yaEsta) entrenos.push(nuevo);
    const medNuevas = medallas(mid).filter(x=>x.on && !ganadas0.has(x.d.id));
    const proxima = medallas(mid).filter(x=>!x.on).sort((p,q)=>q.v/q.d.meta - p.v/p.d.meta)[0];
    if(!yaEsta) entrenos.pop();
    closeR();
    if(valido(nuevo) && mid===yo()?.id){ const dup0 = entrenos.some(x=>x.mid===mid && x.id!==nuevo.id && valido(x) && dayKey(x.ts)===dayKey(nuevo.ts));
      if(!dup0){ fx.celda = {mid, d:(new Date(nuevo.ts).getDay()+6)%7, de:antes, a:antes+1}; semanaVer = weekStart(Date.now()); if(vista!=="semana") irA("semana"); else render(); } }
    if(!valido(nuevo)) toast("Guardado, pero no llega al mínimo. No cuenta para la semana.");
    else { const dup = entrenos.some(x=>x.mid===mid && x.id!==nuevo.id && valido(x) && dayKey(x.ts)===dayKey(nuevo.ts)); const des = antes + (dup?0:1);
      if(mid===yo()?.id && (!dup || medNuevas.length)) celebrar(des, {cumplio: des >= cfg.meta && antes < cfg.meta, nuevas: medNuevas, proxima, dup});
      else setTimeout(()=>toast(`Entreno válido. Vas ${des} de ${cfg.meta} esta semana.`), 500); }
    avisar({tipo:"entreno", id:nuevo.id});
  }catch(err){ console.error(err); setStatus("No se pudo guardar. Inténtalo otra vez."); }
  finally{ $("saveR").textContent = "Guardar entreno"; $("saveR").disabled = false; }
});
function avisar(body){
  if(!session) return;
  session.getIdToken().then(t => fetch("/api/notify", {method:"POST", headers:{"content-type":"application/json", authorization:"Bearer "+t}, body:JSON.stringify(body)})).catch(()=>{});
}

/* ---------- acceso: lista de correos autorizados ---------- */
let myEmail = "", cargado = false, entrenosListos = false;
const gate = {modo:null};
function mostrarGate(){
  splashListo(); $("joinBox").hidden = false; $("tabs").hidden = true; $("view").innerHTML = "";
  if(gate.modo === "verificar"){
    $("gateT").textContent = "Confirma tu correo";
    $("gateMsg").textContent = `Te enviamos un correo a ${myEmail}. Ábrelo, toca el enlace de confirmación y vuelve aquí. Si no lo ves, revisa Spam.`;
    $("gateBtns").innerHTML = `<button class="btn red" type="button" id="gYa">Ya lo confirmé</button><button class="btn" type="button" id="gRe">Reenviar correo</button>`;
  } else if(gate.modo === "noauth"){
    $("gateT").textContent = "Correo no autorizado";
    $("gateMsg").textContent = `${myEmail} no está en la lista de FAM Club. Si eres del club, pide al administrador que agregue tu correo exacto y vuelve a entrar.`;
    $("gateBtns").innerHTML = "";
  }
}
$("joinBox").addEventListener("click", async e=>{
  const u = firebase.auth().currentUser; if(!u) return;
  if(e.target.closest("#gRe")){ try{ await u.sendEmailVerification(); toast("Correo reenviado"); }catch(err){ setStatus("Espera un momento antes de reenviar."); } }
  if(e.target.closest("#gYa")){ await u.reload(); if(u.emailVerified){ await u.getIdToken(true); arrancarSesion(u); } else toast("Aún no aparece confirmado. Abre el enlace del correo."); }
});
async function autoVincular(){
  if(!myEmail || yo() || !cargado) return;
  const m = miembros.find(x => (x.email||"").toLowerCase() === myEmail && !x.uid);
  if(!m || autoVincular.hecho) return;
  autoVincular.hecho = true;
  try{ await fs.collection("miembros").doc(m.id).update({uid:myId}); toast(`Listo, ${m.apodo}. Ya estás en el club.`); }
  catch(err){ autoVincular.hecho = false; console.error(err); }
}
// Decide si mostrar "correo no autorizado": solo si no es admin y no puede leer la lista de correos.
async function revisarAcceso(){
  if(revisarAcceso.corriendo || gate.modo) return;
  revisarAcceso.corriendo = true;
  try{
    const c = await fs.collection("config").doc("club").get({source:"server"}).catch(()=>null);
    if(c && c.exists && c.data().adminUid === myId){ isAdmin = true; return; }
    try{ await fs.collection("config").doc("permitidos").get({source:"server"}); }
    catch(e){ if(e.code === "permission-denied"){ gate.modo = "noauth"; subsFS.forEach(f=>f()); subsFS = []; mostrarGate(); } }
  } finally { revisarAcceso.corriendo = false; }
}
async function guardarPermitidos(lista){
  const emails = [...new Set(lista.map(m => (m.email||"").trim().toLowerCase()).filter(Boolean))];
  await fs.collection("config").doc("permitidos").set({emails, ts:Date.now()});
}
const strip = m => { const {id, ...r} = m; return r; };

/* ---------- acciones en las vistas ---------- */
$("big").onclick = () => $("big").hidden = true;
document.querySelector("nav.tabs").addEventListener("click", e=>{ const b=e.target.closest("[data-v]"); if(!b) return; irA(b.dataset.v); });
$("view").addEventListener("click", async e=>{
  const t = e.target;
  const bg = t.closest("[data-big]"); if(bg){ $("bigImg").src = imgUrl(bg.dataset.big); $("big").hidden = false; return; }
  const md = t.closest("[data-med]");
  if(md){ const box = $("md_"+md.dataset.mid), m = miembros.find(v=>v.id===md.dataset.mid), x = medallas(md.dataset.mid).find(v=>v.d.id===md.dataset.med);
    const igual = box.dataset.k === md.dataset.med; box.dataset.k = igual ? "" : md.dataset.med;
    md.parentElement.querySelectorAll(".medal").forEach(b=>b.classList.toggle("sel", !igual && b===md));
    box.innerHTML = igual ? "" : medallaDetalle(x, m?.apodo || "", m?.id);
    if(!igual){ const d = box.firstElementChild; mv(d,[{opacity:0, transform:"translateY(6px)"},{opacity:1, transform:"none"}],{duration:220});
      mv(d.querySelector(".mbar i"),[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration:600, delay:80});
      box.scrollIntoView({block:"nearest", behavior: RM ? "auto" : "smooth"});
      if(x.on){ mv(d.querySelector(".msvg"),[{transform:"scale(.9) rotate(-8deg)"},{transform:"scale(1) rotate(0)"}],{duration:420, easing:E.pop}); const br = d.querySelector(".m-brillo"); if(br) mv(br,[{transform:"skewX(-20deg) translateX(0)"},{transform:"skewX(-20deg) translateX(130px)"}],{duration:700, delay:150, easing:E.io}); } }
    return; }
  if(t.closest("#verReglas")) return irA("reglas");
  if(t.closest("#volverSemana")) return irA("semana");
  if(t.closest("#muroReg")) return abrirReg();
  if(t.closest("#wPrev")){ semanaVer -= WEEK; return render(); }
  if(t.closest("#wNext")){ semanaVer = Math.min(weekStart(Date.now()), semanaVer + WEEK); return render(); }
  if(!db) return;
  const chk = r => { if(r && r.error) throw r.error; return r; };
  try{
    const vb = t.closest("[data-vb]");
    if(vb && myId){ const x = entrenos.find(v=>v.id===vb.dataset.vb); const dio = !(x.ok && x.ok[myId]); const n0 = Object.keys(x.ok||{}).filter(k=>x.ok[k]).length; fx.vb = {id:x.id, on:dio, de:n0, a:n0 + (dio?1:-1)}; await fs.collection("entrenos").doc(x.id).update({["ok."+myId]: dio ? true : firebase.firestore.FieldValue.delete()}); if(dio) avisar({tipo:"vb", id:x.id}); return; }
    const pu = t.closest("[data-push]");
    if(pu && yo() && !pu.disabled){ const ws = weekStart(Date.now()), id = `${ws}_${myId}_${pu.dataset.push}`; pu.disabled = true;
      await fs.collection("empujones").doc(id).set({de:myId, mid:pu.dataset.push, ws, ts:Date.now()}); avisar({tipo:"empujon", id}); toast(`Empujaste a ${nombre(pu.dataset.push)}.`); return; }
    const an = t.closest("[data-anular]");
    if(an && isAdmin){ const x = entrenos.find(v=>v.id===an.dataset.anular); await fs.collection("entrenos").doc(x.id).update({anulado:!x.anulado}); return; }
    const de = t.closest("[data-del]");
    if(de){ if(de.dataset.sure!=="1"){ de.dataset.sure="1"; de.textContent="¿Seguro?"; return; } await fs.collection("entrenos").doc(de.dataset.del).delete(); return; }
    const es = t.closest("[data-est]");
    if(es && isAdmin){ const ws = es.dataset.ws ? Number(es.dataset.ws) : semanaVer, k = `${ws}_${es.dataset.mid}`;
      if(es.dataset.est) await fs.collection("estados").doc(k).set({estado:es.dataset.est, ts:Date.now()}); else await fs.collection("estados").doc(k).delete();
      const p = pedidos.find(v=>v.mid===es.dataset.mid && v.ws===ws); if(p && es.dataset.est) await fs.collection("pedidos").doc(p.id).delete();
      return; }
    const dm = t.closest("[data-delmem]");
    if(dm && isAdmin){
      const m = miembros.find(x=>x.id===dm.dataset.delmem); if(!m) return;
      if(dm.dataset.sure!=="1"){ dm.dataset.sure="1"; dm.textContent = entrenos.some(e=>e.mid===m.id) ? "Tiene entrenos: ¿eliminar igual?" : "¿Eliminar a " + m.apodo + "?"; return; }
      await fs.collection("miembros").doc(m.id).delete(); await guardarPermitidos(miembros.filter(x=>x.id!==m.id)); toast(m.apodo + " eliminado"); return;
    }
    const ul = t.closest("[data-unlink]");
    if(ul && isAdmin){ await fs.collection("miembros").doc(ul.dataset.unlink).update({uid:null}); return; }
  }catch(err){ console.error(err); setStatus("No se pudo guardar: " + (err.message||"revisa tu conexión")); }
});
$("view").addEventListener("submit", async e=>{
  e.preventDefault(); if(!db || !isAdmin) return;
  const f = e.target;
  const chk = r => { if(r && r.error) throw r.error; return r; };
  try{
    const M = fs.collection("miembros");
    if(f.id==="cfgForm") await fs.collection("config").doc("club").update({meta:Number($("cMeta").value), multa:num($("cMulta").value)||20, pozoNombre:$("cPozoN").value.trim(), pozoMonto:num($("cPozoM").value)||0, inicio: inicioClub(), descPausa: $("cDescP").checked});
    if(f.id==="addMem"){ const n = $("newName").value.trim(); if(!n) return; const email = $("newEmail").value.trim().toLowerCase(); await M.add({apodo:n, email, deudaInicial:num($("newDebt").value)||0, pagadoInicial:0, uid:null, unido:Date.now()}); await guardarPermitidos([...miembros, {email}]); }
    if(f.dataset.mem){ const m = miembros.find(x=>x.id===f.dataset.mem); const email = f.email.value.trim().toLowerCase(); await M.doc(m.id).update({apodo:f.apodo.value.trim()||m.apodo, email, deudaInicial:num(f.deuda.value)||0}); await guardarPermitidos(miembros.map(x => x.id===m.id ? {...x, email} : x)); }
    if(f.dataset.abono){ const m = miembros.find(x=>x.id===f.dataset.abono), v = num(f.v.value); if(!v) return; await M.doc(m.id).update({pagadoInicial:(num(m.pagadoInicial)||0)+v}); }
    toast("Guardado");
  }catch(err){ console.error(err); setStatus("No se pudo guardar: " + (err.message||"")); }
});

document.addEventListener("submit", async e=>{
  const f = e.target.closest && e.target.closest(".corrF"); if(!f || !isAdmin) return;
  e.preventDefault(); const x = entrenos.find(v=>v.id===f.dataset.corr); if(!x) return;
  const g = n => { const v = num(f.elements[n].value); return v === null ? null : v; };
  try{ await fs.collection("entrenos").doc(x.id).update({tipo:f.elements.tipo.value, min:g("min"), km:g("km"), kcal:g("kcal"), ia:{...(x.ia||{}), editado:true}, corregido:{por:myId, ts:Date.now()}}); toast("Corrección guardada."); }
  catch(err){ console.error(err); toast("No se pudo guardar la corrección."); }
});
/* ---------- bienvenida: solo la primera vez ---------- */
const PASOS_BV = () => [
  {t:`${cfg.meta} entrenos por semana`, p:"Uno por día cuenta, de lunes a domingo. Cada lunes a las 00:00 se cierra la semana.", art:`<div class="bv-cells">${[1,1,0,1,1,0,0].map(x=>`<i class="${x?"on":""}"></i>`).join("")}</div>`},
  {t:"Dos fotos por entreno", p:"Una tuya y una del reloj. La IA lee los minutos, los km y las calorías.", art:`<div class="bv-shots"><span>${ico("cam")}Tú</span><span>${ico("watch")}Reloj</span></div>`},
  {t:"Si no cumples", p:`Pones ${money(num(cfg.multa)||20)} al pozo del club. Con medallas, racha y empujones del grupo es más fácil llegar.`, art:`<div class="bv-big">${money(num(cfg.multa)||20)}</div>`}
];
function bienvenida(){
  let visto = true; try{ visto = !!localStorage.getItem("famBienvenida"); }catch(_){}
  if(visto || !yo() || gate.modo) return;
  const el = $("bienv"), pasos = PASOS_BV(); let i = 0;
  const pinta = () => { const x = pasos[i];
    el.querySelector(".bv-art").innerHTML = x.art; el.querySelector("h2").textContent = x.t; el.querySelector("p").textContent = x.p;
    el.querySelector(".bv-dots").innerHTML = pasos.map((_,j)=>`<i class="${j===i?"on":""}"></i>`).join("");
    $("bvSig").textContent = i===pasos.length-1 ? "Empezar" : "Siguiente";
    mv(el.querySelector(".bv-in"),[{opacity:0, transform:"translateX(16px)"},{opacity:1, transform:"none"}],{duration:280}); };
  const fin = () => { try{ localStorage.setItem("famBienvenida","1"); }catch(_){} mv(el,[{opacity:1},{opacity:0}],{duration:200}).finished.then(()=>{ el.hidden = true; el.getAnimations({subtree:true}).forEach(a=>a.cancel()); }); };
  $("bvSig").onclick = () => { if(i < pasos.length-1){ i++; pinta(); } else fin(); };
  $("bvSaltar").onclick = fin;
  el.hidden = false; mv(el,[{opacity:0},{opacity:1}],{duration:240}); pinta();
}
/* ---------- arranque ---------- */
{ const V = ["semana","muro","pozo","ranking","reglas"], h = location.hash.slice(1); let v = V.includes(h) ? h : null; if(!v){ try{ v = localStorage.getItem("vista"); }catch(_){} } if(V.includes(v)) vista = v; }
render();
/* ---------- datos (Firestore, en tiempo real) ---------- */
function cargar(){}   // con onSnapshot todo se actualiza solo
let subsFS = [];
function escuchar(){
  const err = e => { console.error("FAM", e && e.code, e && e.message); if(e && e.code === "permission-denied"){ revisarAcceso(); return; } setStatus("Se perdió la conexión. Recarga la página."); };
  const on = (q, fn) => subsFS.push(q.onSnapshot(s => { fn(s); setStatus(""); render(); hidratar(); }, err));
  on(fs.collection("miembros"), s => { miembros = s.docs.map(d=>({id:d.id, ...d.data()})).sort((a,b)=>(a.unido||0)-(b.unido||0)); cargado = true; autoVincular(); splashListo(); if(yo() && !estadoNotif.ya){ estadoNotif.ya = true; estadoNotif(); } });
  on(fs.collection("entrenos").orderBy("ts","desc").limit(2000), s => { entrenos = s.docs.map(d=>({id:d.id, ...d.data()})); entrenosListos = true; });
  on(fs.collection("estados"), s => { estados = {}; s.docs.forEach(d => estados[d.id] = {id:d.id, ...d.data()}); });
  on(fs.collection("pedidos"), s => pedidos = s.docs.map(d=>({id:d.id, ...d.data()})));
  on(fs.collection("empujones"), s => { empTodos = s.docs.map(d=>({id:d.id, ...d.data()})); empujones = empTodos.filter(x=>x.ws===weekStart(Date.now())); });
  subsFS.push(fs.collection("config").doc("club").onSnapshot(d => {
    const x = d.exists ? d.data() : {};
    cfg = {meta:x.meta||4, multa:Number(x.multa)||20, pozoNombre:x.pozoNombre||"", pozoMonto:Number(x.pozoMonto)||0, inicio:x.inicio||null, adminId:x.adminUid||null, existe:d.exists};
    isAdmin = !!myId && x.adminUid === myId; render();
  }, err));
}
const MIEMBROS_INICIALES = [["Franco",360],["Antonio",300],["Apa",20],["Bryan",190],["Iván Ramírez",140],["Joaquín",40]];

/* ---------- sesión ---------- */
let modoAlta = false;
$("aSwitch").onclick = () => { modoAlta = !modoAlta; $("authTitle").textContent = modoAlta ? "Crea tu cuenta" : "Entra al club"; $("aGo").textContent = modoAlta ? "Crear cuenta" : "Entrar"; $("aSwitch").textContent = modoAlta ? "Ya tengo cuenta" : "Crear cuenta con correo"; $("aPass").autocomplete = modoAlta ? "new-password" : "current-password"; $("aMsg").textContent = ""; };
$("authForm").addEventListener("submit", async e=>{
  e.preventDefault(); $("aGo").disabled = true; $("aMsg").textContent = "";
  const email = $("aEmail").value.trim(), password = $("aPass").value, A = firebase.auth();
  try{ if(modoAlta){ const r = await A.createUserWithEmailAndPassword(email, password); try{ await r.user.sendEmailVerification(); }catch(_){} } else await A.signInWithEmailAndPassword(email, password); }
  catch(err){ const c = err.code||""; $("aMsg").textContent = c.includes("invalid") || c.includes("wrong") || c.includes("not-found") ? "Correo o contraseña incorrectos." : c.includes("email-already") ? "Ese correo ya tiene cuenta: usa Entrar." : c.includes("weak") ? "La contraseña debe tener al menos 6 caracteres." : err.message; }
  finally{ $("aGo").disabled = false; }
});
$("aGoogle").onclick = async () => {
  const prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({prompt:"select_account"});
  try{ if(C.authProxy && (esIOS || instalada)) return await firebase.auth().signInWithRedirect(prov); await firebase.auth().signInWithPopup(prov); }
  catch(err){ if(!/popup-closed|cancelled/.test(err.code||"")) $("aMsg").textContent = "No se pudo entrar con Google. Abre el link directo en Safari o Chrome (no dentro de otra app) e intenta de nuevo."; }
};
$("logoutBtn").onclick = () => firebase.auth().signOut();
$("adminBtn").onclick = async () => {
  try{
    const ref = fs.collection("config").doc("club");
    if(!cfg.existe){
      await ref.set({meta:4, multa:20, pozoNombre:"", pozoMonto:0, inicio:1798434000000, adminUid:myId});
      const b = fs.batch(); MIEMBROS_INICIALES.forEach(([apodo, deuda], i) => b.set(fs.collection("miembros").doc(), {apodo, deudaInicial:deuda, pagadoInicial:0, uid:null, unido:1798434000000 + i}));
      await b.commit();
      toast("Club configurado. Ahora pon los correos en Pozo → Miembros.");
    } else { await ref.update({adminUid:myId}); toast("Ahora eres el administrador"); }
  }catch(err){ console.error(err); setStatus("Ya hay un administrador."); }
};

/* ---------- notificaciones ---------- */
const b64 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from([...r].map(c=>c.charCodeAt(0))); };
const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent), instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const OFF = "famNotifOff", soporta = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const sidDe = j => btoa(j.endpoint).replace(/[^a-zA-Z0-9]/g,"").slice(-60);
let invitoCerrado = false;
async function suscribir(){
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64(C.VAPID_PUBLIC)});
  const j = sub.toJSON();
  await fs.collection("subs").doc(sidDe(j)).set({uid:myId, sub:j, ts:Date.now()});
}
async function activarNotif(){
  try{
    const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if(p !== "granted"){ setStatus("Los avisos están bloqueados. Actívalos en los ajustes del navegador o del teléfono."); estadoNotif(); return; }
    await suscribir(); localStorage.removeItem(OFF); toast("Avisos activados");
  }catch(err){ console.error(err); setStatus("No se pudieron activar los avisos."); }
  estadoNotif();
}
async function desactivarNotif(){
  try{
    localStorage.setItem(OFF, "1");
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if(sub){ await fs.collection("subs").doc(sidDe(sub.toJSON())).delete().catch(()=>{}); await sub.unsubscribe(); }
    toast("Avisos desactivados");
  }catch(err){ console.error(err); }
  estadoNotif();
}
async function estadoNotif(){
  const btn = $("notifBtn"), inv = $("notifInvite");
  if(!soporta() || !myId){ btn.hidden = true; inv.hidden = true; $("iosHint").hidden = !(esIOS && !instalada); return; }
  btn.hidden = false;
  const perm = Notification.permission, apagado = localStorage.getItem(OFF) === "1";
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  // Activadas por defecto: si ya hay permiso y no las apagó, se suscribe solo.
  if(perm === "granted" && !apagado){ try{ await suscribir(); sub = true; }catch(e){ console.error(e); } }
  const on = !!sub && perm === "granted" && !apagado;
  btn.querySelector("span").textContent = perm === "denied" ? "Avisos bloqueados en este teléfono" : on ? "Avisos activados (tocar para apagar)" : "Avisos apagados (tocar para activar)";
  btn.querySelector("use").setAttribute("href", on ? "#i-bell" : "#i-belloff");
  btn.dataset.on = on ? "1" : "0";
  inv.hidden = !(perm === "default" && !apagado && !invitoCerrado && !!yo());
}
$("notifBtn").onclick = () => {
  if(Notification.permission === "denied"){ setStatus("Bloqueaste los avisos para esta página. Actívalos en los ajustes del navegador (candado junto a la dirección) o del teléfono."); return; }
  $("notifBtn").dataset.on === "1" ? desactivarNotif() : activarNotif();
};
$("notifSi").onclick = () => { $("notifInvite").hidden = true; activarNotif(); };
$("notifNo").onclick = () => { invitoCerrado = true; $("notifInvite").hidden = true; };
/* ---------- instalar como app ---------- */
let promptInst = null;
function mostrarInstalar(){
  const ios = esIOS, card = $("instalar");
  let no = false; try{ no = !!sessionStorage.getItem("famInstNo"); }catch(_){}
  if(instalada || no){ card.hidden = true; return; }
  $("instIOS").hidden = !ios; $("instAndroid").hidden = ios || !promptInst; $("instBtn").hidden = ios || !promptInst;
  card.hidden = !(ios || promptInst);
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); promptInst = e; mostrarInstalar(); });
addEventListener("appinstalled", () => { promptInst = null; $("instalar").hidden = true; toast("Instalada. Abre FAM Club desde el ícono."); });
$("instBtn").onclick = async () => { if(!promptInst) return; promptInst.prompt(); await promptInst.userChoice.catch(()=>{}); promptInst = null; mostrarInstalar(); };
$("instNo").onclick = () => { try{ sessionStorage.setItem("famInstNo","1"); }catch(_){} $("instalar").hidden = true; };
mostrarInstalar();
if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
// Si hay una versión nueva de la app, se recarga sola al volver a abrirla (el ícono instalado a veces guarda la vieja).
const VERSION_APP = "2027-01-01-doblecheck";
async function revisarVersion(){
  try{ const r = await fetch("/version.json?t=" + Date.now(), {cache:"no-store"}); const j = await r.json();
    if(j.v && j.v !== VERSION_APP && !document.querySelector(".sheet:not([hidden]), #casaPlay:not([hidden])")) location.reload(); }catch(_){}
}
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") revisarVersion(); });
setTimeout(revisarVersion, 4000);

function arrancarSesion(u){
  session = u; myId = u?.uid || null; db = u ? fs : null; myEmail = (u?.email || "").toLowerCase();
  gate.modo = null; cargado = false; autoVincular.hecho = false;
  $("authForm").hidden = !!u;
  subsFS.forEach(f=>f()); subsFS = [];
  if(!u){ splashListo(); $("notifInvite").hidden = true; miembros = []; entrenos = []; isAdmin = false; $("view").innerHTML = ""; $("joinBox").hidden = true; $("cuenta").hidden = true; renderHead(); $("me").textContent = ""; return; }
  if(!u.emailVerified){ splashListo(); gate.modo = "verificar"; $("me").textContent = myEmail; mostrarGate(); return; }
  estadoNotif.ya = false; escuchar(); estadoNotif();
  $("iosHint").hidden = !(esIOS && !instalada);
}
/* ---------- entrada con logo ---------- */
const splash = { listo:false, fuera:false, t0:performance.now(), intro:false };
try{ splash.intro = !sessionStorage.getItem("famSplash"); sessionStorage.setItem("famSplash","1"); }catch(_){ splash.intro = false; }
(()=>{
  const q = [...document.querySelectorAll("#splash .q")];
  if(splash.intro && !RM){
    q.forEach((e,i)=>mv(e,[{transform:"scale(.85)", opacity:.4},{transform:"scale(1)", opacity:1}],{duration:300, delay:i*70}));
    mv(q[3],[{fill:"#2A2620", transform:"scale(.85)"},{fill:"#C9A24E", transform:"scale(1)"}],{duration:420, delay:360, easing:E.pop});
    mv($("splWord"),[{opacity:0, transform:"translateY(8px)"},{opacity:1, transform:"none"}],{duration:360, delay:520});
  }
  // Si internet tarda, aparece el logo de carga
  setTimeout(()=>{ if(splash.fuera) return; $("splash").classList.add("ld"); q.forEach(e=>e.getAnimations().forEach(a=>a.cancel())); mv($("splWord"),[{opacity:1},{opacity:0}],{duration:150}); mv($("splTxt"),[{opacity:0},{opacity:1}],{duration:240}); }, splash.intro ? 1400 : 500);
  setTimeout(()=>splashListo(), 9000);
})();
function splashListo(){
  if(splash.fuera) return; splash.listo = true;
  let espera = splash.intro && !RM ? Math.max(0, 950 - (performance.now() - splash.t0)) : 0;
  const me = yo();
  if(splash.intro && me && !splash.saludo){ splash.saludo = true; // saludo con tu número, una vez por sesión
    const d = diasDe(me.id, weekStart(Date.now())), f = Math.max(0, cfg.meta - d);
    setTimeout(()=>{ if(splash.fuera) return; $("splash").classList.remove("ld"); $("splWord").innerHTML = `Hola, <b>${esc(me.apodo.split(" ")[0])}</b>`;
      $("splTxt").textContent = entrenosListos ? (f ? `Vas ${d} de ${cfg.meta}. ${f===1?"Falta 1":`Faltan ${f}`}.` : `Semana cumplida: ${d} de ${cfg.meta}.`) : "";
      mv($("splWord"),[{opacity:0, transform:"translateY(6px)"},{opacity:1, transform:"none"}],{duration:260}); mv($("splTxt"),[{opacity:0},{opacity:1}],{duration:260, delay:80});
      $("splash").onclick = () => { espera = 0; splash.corte && splash.corte(); }; }, espera);
    espera += 1100; }
  const salir = ()=>{ if(splash.fuera) return; splash.fuera = true; const s = $("splash");
    mv(s,[{opacity:1},{opacity:0}],{duration:220, easing:"ease"}).finished.then(()=>{ s.remove(); bienvenida(); }); };
  splash.corte = salir; setTimeout(salir, espera);
}
/* API para coach.js (este archivo vive dentro de un bloque) */
window.FAM_APP = { get entrenos(){ return entrenos; }, get cfg(){ return cfg; }, get myId(){ return myId; }, get session(){ return session; }, get gate(){ return gate; },
  yo, diasDe, weekStart, dayKey, racha, valido, num, esc, mv, E, RM, abrirHoja, cerrarHoja, toast, abrirReg, TIPOS };
/* ---------- arranque ---------- */
(async ()=>{
  if(!window.firebase || !C.firebase){ splashListo(); setStatus("Falta la configuración de Firebase."); return; }
  if(C.authProxy && /vercel\.app$/.test(location.hostname)) C.firebase.authDomain = location.hostname; // login en el mismo dominio (iPhone)
  firebase.initializeApp(C.firebase);
  firebase.auth().getRedirectResult().catch(err => { console.error(err); setStatus("No se pudo entrar con Google. Abre el link en Safari o Chrome."); });
  fs = firebase.firestore();
  try{ await fs.enablePersistence({synchronizeTabs:true}); }catch(_){}
  firebase.auth().onAuthStateChanged(arrancarSesion);
})();
}
