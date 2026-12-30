{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const DAY = 864e5, WEEK = 7*DAY;
const dayKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const weekStart = ts => { const d = new Date(ts); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d.getTime(); };
const fmtWeek = ws => { const a = new Date(ws), b = new Date(ws + 6*DAY); const o = {day:"numeric",month:"short"}; return `${a.toLocaleDateString("es-PE",o)} – ${b.toLocaleDateString("es-PE",o)}`; };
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
function toast(t){ $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toast.h); toast.h = setTimeout(()=>$("toast").hidden = true, 3500); }
const setStatus = t => $("status").textContent = t;

/* ---------- requerimientos del club (guía FAM Club) ---------- */
const TIPOS = {
  gimnasio:{n:"Gimnasio", c:"#B07CFF", ic:"GYM", req:{min:45}, det:"Cualquier rutina en el gimnasio."},
  casa:{n:"En casa", c:"#D6AE5B", ic:"CASA", req:{min:45, kcal:170}, det:"Rutina en casa: 45 minutos y 170 kcal."},
  correr:{n:"Correr", c:"#5BD67A", ic:"RUN", req:{km:3}, det:"Aire libre o en cinta. El tiempo no importa."},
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
let miembros=[], entrenos=[], estados={}, pedidos=[];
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
    return {m, pend, pag, ini, lista};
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
function medallas(mid){
  const es = entrenos.filter(e=>e.mid===mid && valido(e)), dias = new Set(es.map(e=>dayKey(e.ts))).size, r = racha(mid);
  const maxSem = Math.max(0, ...[...new Set(es.map(e=>weekStart(e.ts)))].map(ws=>diasDe(mid, ws)));
  const me = miembros.find(m=>m.id===mid);
  const vbDados = me?.uid ? entrenos.filter(e=>e.ok && e.ok[me.uid]).length : 0;
  const km = es.reduce((t,e)=>t+(num(e.km)||0),0);
  const tipos = new Set(es.map(e=>e.tipo)).size;
  return [
    ["1","Primer entreno", dias>=1], ["10","10 entrenos", dias>=10], ["50","50 entrenos", dias>=50], ["100","100 entrenos", dias>=100],
    ["4S","Racha de 4 semanas", r>=4], ["12S","Racha de 12 semanas", r>=12],
    ["6D","Semana de 6 días", maxSem>=6], ["AM","Madrugador (antes de las 7)", es.some(e=>new Date(e.ts).getHours()<7)],
    ["100K","100 km acumulados", km>=100], ["MIX","Todoterreno: 3 actividades", tipos>=3],
    ["VB","Hinchada: 20 vistos buenos", vbDados>=20]
  ].map(([i,n,on])=>({i,n,on}));
}

/* ---------- cabecera ---------- */
function renderHead(){
  const me = yo();
  $("me").textContent = me ? `${me.apodo}${isAdmin?" · administrador":""}` : (db ? (isAdmin ? "Administrador · vincula tu nombre" : "Aún no te vinculas") : "Inicia sesión para entrar");
  const d = me ? diasDe(me.id, weekStart(Date.now())) : 0, meta = cfg.meta;
  $("ringArc").setAttribute("stroke-dasharray", `${Math.min(100, d/meta*100)} 100`);
  $("ringArc").setAttribute("stroke", d>=meta ? "#3DDC84" : "#D6AE5B");
  $("ringTxt").innerHTML = `${d}/${meta}<small>esta semana</small>`;
  $("regBtn").hidden = !(me || isAdmin);
  $("adminBtn").hidden = !(session && cfg && !cfg.adminId);
  $("adminBtn").textContent = cfg.existe ? "Soy el administrador" : "Configurar el club (administrador)";
  if(gate.modo){ mostrarGate(); return; }
  const showJoin = !!(db && myId && !me && cargado);
  $("joinBox").hidden = !showJoin;
  if(showJoin){
    $("gateT").textContent = isAdmin ? "Asígnate tu nombre" : "Vinculando tu cuenta…";
    $("gateMsg").textContent = isAdmin
      ? `Entraste como ${myEmail}. En Pozo → Miembros escribe este correo en tu nombre y guarda: la app te vincula sola.`
      : `Entraste como ${myEmail}. Si no se vincula en unos segundos, pide al administrador que revise tu correo en la lista.`;
    $("gateBtns").innerHTML = "";
  }
}

/* ---------- vistas ---------- */
function render(){
  renderHead();
  if(gate.modo) return;
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected", b.dataset.v===vista));
  ({semana:vSemana, muro:vMuro, pozo:vPozo, ranking:vRanking, reglas:vReglas})[vista]();
}
function vSemana(){
  const ws = semanaVer, hoy = weekStart(Date.now()), actual = ws===hoy, cerrada = ws < hoy;
  const hoyIdx = (new Date().getDay()+6)%7, letras = ["L","M","M","J","V","S","D"];
  const multa = num(cfg.multa)||20;
  const rows = [...miembros].sort((a,b)=>diasDe(b.id,ws)-diasDe(a.id,ws)).map(m=>{
    const on = new Set(entDe(m.id, ws).map(e=>(new Date(e.ts).getDay()+6)%7)), d = diasDe(m.id, ws), est = estadoDe(m.id, ws);
    const ped = pedidos.find(p=>p.mid===m.id && p.ws===ws && !est);
    const antesInicio = ws < inicioClub();
    let pill;
    if(d >= cfg.meta) pill = `<span class="pill ok">Cumplió</span>`;
    else if(est==="comodin") pill = `<span class="pill wild">Comodín</span>`;
    else if(est==="perdonado") pill = `<span class="pill grey">Perdonado</span>`;
    else if(cerrada && !antesInicio) pill = `<span class="pill no">${est==="pagado"?"Multa pagada":"Multa "+money(multa)}</span>`;
    else if(cerrada) pill = `<span class="pill grey">Antes de la app</span>`;
    else pill = `<span class="pill grey">Le faltan ${cfg.meta-d}</span>`;
    const adminBtns = isAdmin && d < cfg.meta && !antesInicio ? `<div class="row" style="grid-column:1/-1">
        ${cerrada && !est ? `<button class="btn sm" data-est="pagado" data-mid="${esc(m.id)}">Marcar pagado</button>` : ""}
        ${est!=="comodin" ? `<button class="btn sm" data-est="comodin" data-mid="${esc(m.id)}">${ped?"Aprobar comodín":"Comodín"}</button>` : ""}
        ${cerrada && !est ? `<button class="btn sm" data-est="perdonado" data-mid="${esc(m.id)}">Perdonar</button>` : ""}
        ${est ? `<button class="btn sm" data-est="" data-mid="${esc(m.id)}">Deshacer</button>` : ""}
      </div>` : "";
    const r = racha(m.id);
    return `<div class="mrow ${d>=cfg.meta?"ok":""}">
      <div><div class="nm">${esc(m.apodo)}${yo()?.id===m.id?" <span class='muted' style='font-size:13px'>(tú)</span>":""}</div><div class="row" style="margin-top:4px">${pill}${ped?`<span class="pill wild">Pidió comodín</span>`:""}${r>1?`<span class="muted" style="font-size:13px">racha ${r} sem.</span>`:""}</div></div>
      <div class="cnt">${d}<small>de ${cfg.meta}</small></div>
      <div class="days">${letras.map((l,i)=>`<span class="${on.has(i)?"on":""} ${actual&&i===hoyIdx?"today":""}">${l}</span>`).join("")}</div>
      ${adminBtns}
    </div>`;
  }).join("");
  const me = yo();
  const yaPedi = me && (pedidos.some(p=>p.mid===me.id && p.ws===ws) || estadoDe(me.id, ws)==="comodin");
  const mesUsados = me ? [...pedidos.filter(p=>p.mid===me.id).map(p=>p.ws), ...Object.values(estados).filter(x=>x.estado==="comodin" && x.id.endsWith("_"+me.id)).map(x=>Number(x.id.split("_")[0]))].filter(w=>new Date(w).getMonth()===new Date(ws).getMonth()).length : 0;
  $("view").innerHTML = `
    <div class="weeknav"><button class="btn sm" id="wPrev" aria-label="Semana anterior">‹</button><div style="text-align:center"><b>${actual?"Esta semana":cerrada?"Semana cerrada":"Semana"}</b><div class="muted" style="font-size:14px">${fmtWeek(ws)}</div></div><button class="btn sm" id="wNext" aria-label="Semana siguiente" ${actual?"disabled":""}>›</button></div>
    ${miembros.length ? `<div class="board">${rows}</div>` : `<div class="empty">Todavía no hay miembros.</div>`}
    ${me && actual && diasDe(me.id, ws) < cfg.meta && !yaPedi ? `<div class="row"><button class="btn" id="pedirC" ${mesUsados>=1?"disabled":""}>Pedir comodín esta semana</button><span class="muted" style="font-size:13px">${mesUsados>=1?"Ya usaste tu comodín del mes.":"1 al mes, por enfermedad o viaje. Lo aprueba el administrador."}</span></div>` : ""}
    <p class="muted" style="margin:0;font-size:13px">Meta: ${cfg.meta} entrenamientos válidos por semana, uno por día. Cada lunes la semana anterior se cierra y a quien no llegó se le suma ${money(multa)} al pozo.</p>`;
}
function vMuro(){
  const xs = [...entrenos].sort((a,b)=>b.ts-a.ts).slice(0, 60);
  if(!xs.length){ $("view").innerHTML = `<div class="empty">Aquí aparecen los entrenamientos de todos, con sus dos fotos.</div>`; return; }
  const me = yo();
  $("view").innerHTML = xs.map(e=>{
    const t = TIPOS[e.tipo] || {n:e.tipo, c:"#999"}, n = Object.keys(e.ok||{}).filter(k=>e.ok[k]).length;
    const mio = me && e.mid===me.id, di = !!(e.ok && myId && e.ok[myId]), f = faltan(e);
    const dat = [e.min?esc(e.min)+" min":"", e.km?esc(e.km)+" km":"", e.kcal?esc(e.kcal)+" kcal":""].filter(Boolean).join(" · ");
    return `<article class="post">
      <div class="pair">${e.foto?`<img src="${esc(imgUrl(e.foto))}" alt="Foto de ${esc(nombre(e.mid))}" data-big="${esc(e.foto)}" data-fid="${esc(e.foto)}" style="aspect-ratio:3/4;object-fit:cover">`:""}${e.fotoReloj?`<img src="${esc(imgUrl(e.fotoReloj))}" alt="Reloj de ${esc(nombre(e.mid))}" data-big="${esc(e.fotoReloj)}" data-fid="${esc(e.fotoReloj)}" style="aspect-ratio:3/4;object-fit:cover">`:""}</div>
      <div class="pb">
        <div class="pt"><b>${esc(nombre(e.mid))}</b><span class="muted" style="font-size:13px">${esc(when(e.ts))}</span></div>
        <div class="row"><span class="pill" style="background:${t.c};color:#111">${esc(t.n)}</span>${dat?`<span class="muted">${dat}</span>`:""}${valido(e)?`<span class="pill ok">Válido</span>`:""}</div>
        ${e.anulado ? `<div class="inval">Anulado por el administrador</div>` : f.length ? `<div class="inval">No cuenta: falta ${esc(f.join(", "))}</div>` : ""}
        ${e.nota ? `<div>${esc(e.nota)}</div>` : ""}
        <div class="row">
          ${mio ? `<span class="muted" style="font-size:14px">${n} ${n===1?"visto bueno":"vistos buenos"}</span><button class="btn sm" data-del="${esc(e.id)}">Borrar</button>` :
            myId ? `<button class="vb" data-vb="${esc(e.id)}" aria-pressed="${di}">✓ Visto bueno · ${n}</button>` : ""}
          ${isAdmin && !mio ? `<button class="btn sm" data-anular="${esc(e.id)}">${e.anulado?"Reactivar":"Anular"}</button><button class="btn sm" data-del="${esc(e.id)}">Borrar</button>` : ""}
        </div>
      </div>
    </article>`;
  }).join("");
}
function vPozo(){
  const c = cuentas(), total = c.pag + c.pend, meta = num(cfg.pozoMonto) || 0;
  $("view").innerHTML = `
    <section class="card">
      <span class="tag">Pozo común</span>
      <div class="big">${money(total)}</div>
      <div class="row muted" style="font-size:14px"><span>Pagado ${money(c.pag)}</span><span>·</span><span style="color:var(--red)">Por cobrar ${money(c.pend)}</span></div>
      ${meta ? `<div><div class="row" style="justify-content:space-between;font-weight:700"><span>Meta: ${esc(cfg.pozoNombre||"meta común")}</span><span>${Math.min(100,Math.round(total/meta*100))}%</span></div><div class="bar"><i style="width:${Math.min(100,total/meta*100)}%"></i></div><span class="muted" style="font-size:13px">${money(total)} de ${money(meta)}</span></div>` : `<span class="muted">${isAdmin?"Ponle una meta al pozo en los ajustes de abajo.":"El administrador todavía no definió la meta del pozo."}</span>`}
    </section>
    <section class="card">
      <h2>Quién debe</h2>
      ${c.porM.length ? c.porM.sort((a,b)=>b.pend-a.pend).map(x=>`<div class="debt">
        <div><b>${esc(x.m.apodo)}</b>${x.m.uid?"":` <span class="muted" style="font-size:12px">(sin vincular)</span>`}
          <div class="muted" style="font-size:13px">${x.ini?`Deuda anterior ${money(x.ini)} · `:""}${x.lista.filter(l=>l.estado==="pendiente"||l.estado==="pagado").length} multas en la app · pagó ${money(x.pag)}</div>
          ${x.lista.filter(l=>l.estado==="pendiente").map(l=>`<div class="row" style="margin-top:4px"><span class="muted" style="font-size:13px">${fmtWeek(l.ws)} · ${l.dias} de ${cfg.meta}</span>${isAdmin?`<button class="btn sm" data-est="pagado" data-mid="${esc(x.m.id)}" data-ws="${l.ws}">Pagado</button>`:""}</div>`).join("")}
          ${isAdmin && x.ini > (num(x.m.pagadoInicial)||0) ? `<form class="row" data-abono="${esc(x.m.id)}" style="margin-top:6px"><input name="v" inputmode="numeric" placeholder="Abono a deuda anterior" aria-label="Abono a deuda anterior de ${esc(x.m.apodo)}" style="font-size:16px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px;min-height:40px;width:170px;color:var(--ink)"><button class="btn sm" type="submit">Registrar pago</button></form>` : ""}
        </div>
        <div class="cnt" style="font-size:24px;color:${x.pend?"var(--red)":"var(--ok)"}">${money(x.pend)}<small>pendiente</small></div>
      </div>`).join("") : `<div class="empty">Sin miembros todavía.</div>`}
    </section>
    ${isAdmin ? `<form class="card" id="cfgForm">
      <h2>Ajustes del club</h2>
      <div class="g2">
        <label class="f" for="cMeta">Entrenamientos por semana<select id="cMeta">${[2,3,4,5,6].map(n=>`<option${n===cfg.meta?" selected":""}>${n}</option>`).join("")}</select></label>
        <label class="f" for="cMulta">Multa por semana (US$)<input id="cMulta" inputmode="numeric" value="${esc(cfg.multa)}"></label>
        <label class="f" for="cPozoN">Meta del pozo<input id="cPozoN" value="${esc(cfg.pozoNombre)}" placeholder="Carrera de 10K juntos"></label>
        <label class="f" for="cPozoM">Monto de la meta (US$)<input id="cPozoM" inputmode="numeric" value="${esc(cfg.pozoMonto||"")}" placeholder="1000"></label>
      </div>
      <button class="btn red" type="submit">Guardar ajustes</button>
    </form>
    <section class="card">
      <h2>Miembros</h2>
      ${miembros.map(m=>`<form class="row" data-mem="${esc(m.id)}" style="align-items:end;border-bottom:1px solid var(--line);padding-bottom:10px">
        <label class="f" style="flex:1 1 140px">Nombre<input name="apodo" value="${esc(m.apodo)}"></label>
        <label class="f" style="flex:2 1 220px">Correo autorizado<input name="email" type="email" autocomplete="off" value="${esc(m.email||"")}" placeholder="correo@gmail.com"></label>
        <label class="f" style="flex:0 1 120px">Deuda anterior US$<input name="deuda" inputmode="numeric" value="${esc(m.deudaInicial||0)}"></label>
        <button class="btn sm" type="submit">Guardar</button>
        ${m.uid?`<button class="btn sm" type="button" data-unlink="${esc(m.id)}">Desvincular cuenta</button>`:`<span class="muted" style="font-size:12px">sin cuenta</span>`}
        <button class="btn sm" type="button" data-delmem="${esc(m.id)}" style="color:var(--red)">Eliminar</button>
      </form>`).join("")}
      <form class="row" id="addMem" style="align-items:end">
        <label class="f" style="flex:1 1 140px">Nuevo miembro<input id="newName" placeholder="Nombre"></label>
        <label class="f" style="flex:2 1 220px">Correo<input id="newEmail" type="email" autocomplete="off" placeholder="correo@gmail.com"></label>
        <label class="f" style="flex:0 1 120px">Deuda anterior<input id="newDebt" inputmode="numeric" placeholder="0"></label>
        <button class="btn sm" type="submit">Agregar</button>
      </form>
    </section>` : ""}`;
}
function vRanking(){
  const ws = weekStart(Date.now()), now = new Date();
  const mes = mid => new Set(entrenos.filter(e=>e.mid===mid && valido(e) && new Date(e.ts).getMonth()===now.getMonth() && new Date(e.ts).getFullYear()===now.getFullYear()).map(e=>dayKey(e.ts))).size;
  const total = mid => new Set(entrenos.filter(e=>e.mid===mid && valido(e)).map(e=>dayKey(e.ts))).size;
  const data = miembros.map(m=>({m, s:diasDe(m.id, ws), mes:mes(m.id), r:racha(m.id), t:total(m.id)})).sort((a,b)=>b.mes-a.mes || b.s-a.s);
  $("view").innerHTML = `
    <section class="card">
      <h2>Ranking del mes</h2>
      ${data.length ? `<table><thead><tr><th>#</th><th>Miembro</th><th style="text-align:right">Semana</th><th style="text-align:right">Mes</th><th style="text-align:right">Racha</th></tr></thead><tbody>
        ${data.map((x,i)=>`<tr><td style="font-weight:900;color:${i===0?"var(--gold)":"var(--muted)"}">${i+1}</td><td><b>${esc(x.m.apodo)}</b></td><td class="n">${x.s}</td><td class="n">${x.mes}</td><td class="n">${x.r}</td></tr>`).join("")}
      </tbody></table><p class="muted" style="margin:0;font-size:13px">Entrenamientos válidos (uno por día). Racha = semanas seguidas cumpliendo.</p>` : `<div class="empty">Sin miembros todavía.</div>`}
    </section>
    <section class="card">
      <h2>Medallas</h2>
      ${data.map(x=>{ const ms = medallas(x.m.id); return `<div style="display:grid;gap:6px"><b>${esc(x.m.apodo)} <span class="muted" style="font-size:13px;font-weight:500">${ms.filter(v=>v.on).length} de ${ms.length} · ${x.t} entrenos</span></b>
        <div class="medals">${ms.map(v=>`<span class="medal ${v.on?"":"off"}"><i>${esc(v.i)}</i>${esc(v.n)}</span>`).join("")}</div></div>`; }).join("") || `<div class="empty">Sin miembros todavía.</div>`}
    </section>`;
}
function vReglas(){
  const multa = num(cfg.multa)||20;
  $("view").innerHTML = `
    <section class="card">
      <span class="tag">Guía de requerimientos</span>
      <h2 style="font-size:30px">Para validar tu entrenamiento</h2>
      <div class="row"><span class="pill wild">Mínimo semanal: ${cfg.meta} entrenamientos</span><span class="pill no">Si no cumples: ${money(multa)}</span></div>
      <div>${Object.values(TIPOS).map(t=>`<div class="req" style="--c:${t.c}">
        <span class="ic">${esc(t.ic)}</span>
        <div><b style="font-size:18px">${esc(t.n)}</b><div class="muted" style="font-size:14px">${esc(t.det)}</div></div>
        <div class="mn">${esc(reqTxt(t.req))}<small>mínimo</small></div>
      </div>`).join("")}</div>
    </section>
    <section class="card">
      <h2>Evidencia requerida</h2>
      <ol class="rules">
        <li>Foto tuya entrenando o al terminar.</li>
        <li>Foto del reloj que muestre el tiempo o la distancia (y las kcal en casa).</li>
        <li>Cuenta un entrenamiento por día: dos el mismo día suman 1.</li>
        <li>Cada lunes se revisa la semana anterior. Quien no llegó a ${cfg.meta} suma ${money(multa)} al pozo.</li>
        <li>1 comodín al mes por enfermedad o viaje, aprobado por el administrador.</li>
      </ol>
      <p class="muted" style="margin:0">Entrena, cumple y sé constante.</p>
    </section>`;
}

/* ---------- formulario de registro ---------- */
$("tipoR").innerHTML = Object.entries(TIPOS).map(([k,t])=>`<option value="${k}">${esc(t.n)} · ${esc(reqTxt(t.req))}</option>`).join("");
function syncForm(){
  const t = TIPOS[$("tipoR").value];
  $("minBox").hidden = !t.req.min && $("tipoR").value!=="gimnasio";
  $("kmBox").hidden = !t.req.km; $("kcalBox").hidden = !t.req.kcal;
  const e = {tipo:$("tipoR").value, min:$("minR").value, km:$("kmR").value, kcal:$("kcalR").value, foto:fotoYo?1:0, fotoReloj:fotoRel?1:0};
  const f = faltan(e);
  $("reqR").innerHTML = f.length ? `Mínimo para ${esc(t.n.toLowerCase())}: <b>${esc(reqTxt(t.req))}</b> y las 2 fotos. Falta: ${esc(f.join(", "))}.` : `<span style="color:var(--ok);font-weight:700">Cumple el mínimo. ¡Cuenta para la semana!</span>`;
  $("saveR").disabled = !(fotoYo && fotoRel);
}
$("regForm").addEventListener("input", syncForm);
$("regBtn").onclick = () => {
  $("paraBox").hidden = !isAdmin;
  if(isAdmin) $("paraR").innerHTML = miembros.map(m=>`<option value="${esc(m.id)}"${yo()?.id===m.id?" selected":""}>${esc(m.apodo)}</option>`).join("");
  $("regForm").hidden = false; syncForm(); $("regForm").scrollIntoView({behavior:"smooth",block:"start"});
};
function closeR(){ $("regForm").reset(); $("regForm").hidden = true; fotoYo = fotoRel = null; $("phYo").textContent = "Tu foto"; $("phRel").textContent = "Reloj"; $("saveR").disabled = true; }
$("cancelR").onclick = closeR;
async function pick(input, ph, set){
  const f = input.files?.[0]; if(!f) return; ph.textContent = "…";
  try{ const b = await shrink(f); set(b); ph.innerHTML = `<img src="${URL.createObjectURL(b)}" alt="Foto elegida">`; }catch(_){ set(null); ph.textContent = "Error"; }
  syncForm();
}
$("fotoYo").addEventListener("change", e=>pick(e.target, $("phYo"), b=>fotoYo=b));
$("fotoRel").addEventListener("change", e=>pick(e.target, $("phRel"), b=>fotoRel=b));
$("regForm").addEventListener("submit", async e=>{
  e.preventDefault(); if(!db || !fotoYo || !fotoRel) return;
  const mid = isAdmin ? $("paraR").value : yo()?.id; if(!mid) return;
  $("saveR").disabled = true; $("saveR").textContent = "Subiendo…";
  try{
    const subir = async blob => { const d = await aDataURL(blob); const ref = fs.collection("fotos").doc(); await ref.set({d, uid:myId}); fotoCache[ref.id] = d; return ref.id; };
    const [a, b] = [await subir(fotoYo), await subir(fotoRel)];
    const d = {mid, tipo:$("tipoR").value, min:num($("minR").value), km:num($("kmR").value), kcal:num($("kcalR").value), nota:$("notaR").value.trim(), foto:a, fotoReloj:b, ok:{}, anulado:false, por:myId, ts:Date.now()};
    const ws = weekStart(Date.now()), antes = diasDe(mid, ws);
    const ref = fs.collection("entrenos").doc(); await ref.set(d);
    const nuevo = {id:ref.id, ...d};
    closeR();
    if(!valido(nuevo)) toast("Guardado, pero no llega al mínimo: no cuenta para la semana.");
    else { const dup = entrenos.some(x=>x.mid===mid && x.id!==nuevo.id && valido(x) && dayKey(x.ts)===dayKey(nuevo.ts)); const des = antes + (dup?0:1);
      toast(des >= cfg.meta && antes < cfg.meta ? "¡Meta de la semana cumplida!" : `Válido · ${des} de ${cfg.meta} esta semana`); }
    avisar({tipo:"entreno", id:nuevo.id});
  }catch(err){ console.error(err); setStatus("No se pudo guardar. Inténtalo otra vez."); }
  finally{ $("saveR").textContent = "Guardar"; $("saveR").disabled = !(fotoYo && fotoRel); }
});
function avisar(body){
  if(!session) return;
  session.getIdToken().then(t => fetch("/api/notify", {method:"POST", headers:{"content-type":"application/json", authorization:"Bearer "+t}, body:JSON.stringify(body)})).catch(()=>{});
}

/* ---------- acceso: lista de correos autorizados ---------- */
let myEmail = "", cargado = false;
const gate = {modo:null};
function mostrarGate(){
  $("joinBox").hidden = false; $("regBtn").hidden = true; $("view").innerHTML = "";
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
  try{ await fs.collection("miembros").doc(m.id).update({uid:myId}); toast(`¡Bienvenido, ${m.apodo}!`); }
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
document.querySelector("nav").addEventListener("click", e=>{ const b=e.target.closest("[data-v]"); if(!b) return; vista=b.dataset.v; try{localStorage.setItem("vista",vista)}catch(_){}; history.replaceState(null,"","#"+vista); render(); });
$("view").addEventListener("click", async e=>{
  const t = e.target;
  const bg = t.closest("[data-big]"); if(bg){ $("bigImg").src = imgUrl(bg.dataset.big); $("big").hidden = false; return; }
  if(t.closest("#wPrev")){ semanaVer -= WEEK; return render(); }
  if(t.closest("#wNext")){ semanaVer = Math.min(weekStart(Date.now()), semanaVer + WEEK); return render(); }
  if(!db) return;
  const chk = r => { if(r && r.error) throw r.error; return r; };
  try{
    const vb = t.closest("[data-vb]");
    if(vb && myId){ const x = entrenos.find(v=>v.id===vb.dataset.vb); const dio = !(x.ok && x.ok[myId]); await fs.collection("entrenos").doc(x.id).update({["ok."+myId]: dio ? true : firebase.firestore.FieldValue.delete()}); if(dio) avisar({tipo:"vb", id:x.id}); return; }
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
    if(t.closest("#pedirC") && yo()){ await fs.collection("pedidos").add({mid:yo().id, ws:weekStart(Date.now()), uid:myId, ts:Date.now()}); toast("Comodín pedido. El administrador lo revisará."); return; }
  }catch(err){ console.error(err); setStatus("No se pudo guardar: " + (err.message||"revisa tu conexión")); }
});
$("view").addEventListener("submit", async e=>{
  e.preventDefault(); if(!db || !isAdmin) return;
  const f = e.target;
  const chk = r => { if(r && r.error) throw r.error; return r; };
  try{
    const M = fs.collection("miembros");
    if(f.id==="cfgForm") await fs.collection("config").doc("club").update({meta:Number($("cMeta").value), multa:num($("cMulta").value)||20, pozoNombre:$("cPozoN").value.trim(), pozoMonto:num($("cPozoM").value)||0, inicio: inicioClub()});
    if(f.id==="addMem"){ const n = $("newName").value.trim(); if(!n) return; const email = $("newEmail").value.trim().toLowerCase(); await M.add({apodo:n, email, deudaInicial:num($("newDebt").value)||0, pagadoInicial:0, uid:null, unido:Date.now()}); await guardarPermitidos([...miembros, {email}]); }
    if(f.dataset.mem){ const m = miembros.find(x=>x.id===f.dataset.mem); const email = f.email.value.trim().toLowerCase(); await M.doc(m.id).update({apodo:f.apodo.value.trim()||m.apodo, email, deudaInicial:num(f.deuda.value)||0}); await guardarPermitidos(miembros.map(x => x.id===m.id ? {...x, email} : x)); }
    if(f.dataset.abono){ const m = miembros.find(x=>x.id===f.dataset.abono), v = num(f.v.value); if(!v) return; await M.doc(m.id).update({pagadoInicial:(num(m.pagadoInicial)||0)+v}); }
    toast("Guardado");
  }catch(err){ console.error(err); setStatus("No se pudo guardar: " + (err.message||"")); }
});

/* ---------- arranque ---------- */
{ const V = ["semana","muro","pozo","ranking","reglas"], h = location.hash.slice(1); let v = V.includes(h) ? h : null; if(!v){ try{ v = localStorage.getItem("vista"); }catch(_){} } if(V.includes(v)) vista = v; }
render();
/* ---------- datos (Firestore, en tiempo real) ---------- */
function cargar(){}   // con onSnapshot todo se actualiza solo
let subsFS = [];
function escuchar(){
  const err = e => { console.error("FAM", e && e.code, e && e.message); if(e && e.code === "permission-denied"){ revisarAcceso(); return; } setStatus("Se perdió la conexión. Recarga la página."); };
  const on = (q, fn) => subsFS.push(q.onSnapshot(s => { fn(s); setStatus(""); render(); hidratar(); }, err));
  on(fs.collection("miembros"), s => { miembros = s.docs.map(d=>({id:d.id, ...d.data()})).sort((a,b)=>(a.unido||0)-(b.unido||0)); cargado = true; autoVincular(); });
  on(fs.collection("entrenos").orderBy("ts","desc").limit(2000), s => entrenos = s.docs.map(d=>({id:d.id, ...d.data()})));
  on(fs.collection("estados"), s => { estados = {}; s.docs.forEach(d => estados[d.id] = {id:d.id, ...d.data()}); });
  on(fs.collection("pedidos"), s => pedidos = s.docs.map(d=>({id:d.id, ...d.data()})));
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
    await suscribir(); localStorage.removeItem(OFF); toast("Avisos activados 🔔");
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
  btn.textContent = perm === "denied" ? "🔕 Avisos bloqueados" : on ? "🔔 Avisos: activados" : "🔕 Avisos: apagados";
  btn.dataset.on = on ? "1" : "0";
  inv.hidden = !(perm === "default" && !apagado && !invitoCerrado);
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
addEventListener("appinstalled", () => { promptInst = null; $("instalar").hidden = true; toast("¡Listo! Abre FAM Club desde el ícono"); });
$("instBtn").onclick = async () => { if(!promptInst) return; promptInst.prompt(); await promptInst.userChoice.catch(()=>{}); promptInst = null; mostrarInstalar(); };
$("instNo").onclick = () => { try{ sessionStorage.setItem("famInstNo","1"); }catch(_){} $("instalar").hidden = true; };
mostrarInstalar();
if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});

function arrancarSesion(u){
  session = u; myId = u?.uid || null; db = u ? fs : null; myEmail = (u?.email || "").toLowerCase();
  gate.modo = null; cargado = false; autoVincular.hecho = false;
  $("authForm").hidden = !!u; $("headActs").hidden = !u;
  subsFS.forEach(f=>f()); subsFS = [];
  if(!u){ $("notifInvite").hidden = true; miembros = []; entrenos = []; isAdmin = false; $("view").innerHTML = ""; $("joinBox").hidden = true; renderHead(); $("me").textContent = "Inicia sesión para entrar"; $("regBtn").hidden = true; return; }
  if(!u.emailVerified){ gate.modo = "verificar"; $("me").textContent = myEmail; mostrarGate(); return; }
  setStatus("Cargando…"); escuchar(); estadoNotif();
  $("iosHint").hidden = !(esIOS && !instalada);
}
/* ---------- arranque ---------- */
(async ()=>{
  if(!window.firebase || !C.firebase){ setStatus("Falta la configuración de Firebase."); return; }
  if(C.authProxy && /vercel\.app$/.test(location.hostname)) C.firebase.authDomain = location.hostname; // login en el mismo dominio (iPhone)
  firebase.initializeApp(C.firebase);
  firebase.auth().getRedirectResult().catch(err => { console.error(err); setStatus("No se pudo entrar con Google. Abre el link en Safari o Chrome."); });
  fs = firebase.firestore();
  try{ await fs.enablePersistence({synchronizeTabs:true}); }catch(_){}
  firebase.auth().onAuthStateChanged(arrancarSesion);
})();
}
