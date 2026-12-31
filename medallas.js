/* Medallas de FAM Club: cada una con su figura, su forma por familia y el motivo por el que se gana.
   Uso: window.FAM_MEDALLAS.lista (definiciones) y window.FAM_MEDALLAS.svg(def, valor, opciones) */
(function(){
  // Figuras (24x24, trazo). Cada medalla dibuja lo que premia.
  const F = {
    pie: '<path d="M8.5 3.5c1.8 0 2.8 2 2.8 4.8S10.3 13.5 8.5 13.5 5.7 11.2 5.7 8.3 6.7 3.5 8.5 3.5z"/><path d="M15.8 9.5c1.6 0 2.5 1.8 2.5 4.2s-1 4.5-2.5 4.5-2.6-2-2.6-4.5 1-4.2 2.6-4.2z"/><circle cx="8.3" cy="16.3" r="1.4"/><circle cx="15.6" cy="20.6" r="1.2"/>',
    pesa: '<path d="M2.5 12h19M6.5 7.5v9M17.5 7.5v9M4 9.5v5M20 9.5v5"/>',
    pesas: '<path d="M2.5 9h19M6 5.5v7M18 5.5v7M2.5 16h19M6 12.5v7M18 12.5v7"/>',
    copa: '<path d="M8 3.5h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5.5V7A2.5 2.5 0 0 0 8 9.5M16 5.5h2.5V7A2.5 2.5 0 0 1 16 9.5M12 13v3.5M9.5 16.5h5l.8 4h-6.6z"/>',
    llama: '<path d="M12 2.8c1.3 3.4 5.2 5.2 5.2 9.9a5.2 5.2 0 0 1-10.4 0c0-2.5 1.2-4 2.5-5 .1 2.4 1.3 3.6 2.7 3.6 0-3.6-1.4-5.7 0-8.5z"/>',
    llamas: '<path d="M9.5 4c1 2.6 4 4 4 7.6a4 4 0 0 1-8 0c0-1.9 1-3.1 1.9-3.8.1 1.8 1 2.8 2.1 2.8 0-2.8-1.1-4.4 0-6.6z"/><path d="M16.5 9.5c.7 1.8 2.8 2.8 2.8 5.3a2.8 2.8 0 0 1-5.6 0"/><path d="M4 21h16"/>',
    calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/><path d="m7.5 14 1.2 1.2 2-2.2M13.5 14l1.2 1.2 2-2.2" />',
    amanecer: '<path d="M3 16.5h18M7 16.5a5 5 0 0 1 10 0M12 5.5V8M5 9.8l1.8 1.3M19 9.8l-1.8 1.3M6.5 20h11"/>',
    ruta: '<path d="M8.5 21 11 3M15.5 21 13 3M12 6v1.6M12 10.2v2M12 15v2.6"/>',
    corredor: '<circle cx="15" cy="4.4" r="1.9"/><path d="M14.2 7.6 11 12.2l3 2.6-1.6 5.6M11 12.2l-4.2.9M13.6 8.7l3.4 2.6 2.6-1.5M14 14.8l4 1.4.9 3.3"/>',
    caminante: '<circle cx="12" cy="4" r="1.9"/><path d="M12 6.6v6.6M12 13.2l-2.6 7M12 13.2l2.8 7M12 8.6 8.8 12M12 8.6l3 3.2M17.5 9.5 16 21"/>',
    montana: '<path d="M2.5 20.5 9.5 9l3 4.6L15 10l6.5 10.5z"/><path d="M15 10V3.5l3.8 1.6L15 6.8"/>',
    nadador: '<circle cx="17" cy="6.8" r="1.9"/><path d="M5.5 12.5 9.8 8.4l3 2.6 3.2-1.6"/><path d="M2.5 16.5c1.6 1 3.1 1 4.7 0s3.1-1 4.7 0 3.1 1 4.7 0 3.1-1 4.7 0M2.5 20.2c1.6 1 3.1 1 4.7 0s3.1-1 4.7 0 3.1 1 4.7 0 3.1-1 4.7 0"/>',
    bici: '<circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16l4-7h5.2l2.8 7M10 9l3.5 7H6M14 5.5h2.6"/>',
    volcan: '<path d="M2.5 20.5 8.5 10h7l6 10.5z"/><path d="M10 10l1-3M14 10l-1-3M12 7V3.2M8.8 4.3l1.3 1.3M15.2 4.3l-1.3 1.3"/>',
    rayo: '<path d="M13.2 2.5 5.5 13.6H11l-1.1 7.9 8.1-11.6h-5.6z"/>',
    brujula: '<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-2 4.5-4.4 1.9 2-4.5z"/>',
    megafono: '<path d="M4 10v4l3 .5 9 4.5V5L7 9.5z"/><path d="m7.2 14.6 1.5 5h2.6l-1-4.6M19 9.4a3.2 3.2 0 0 1 0 5.2"/>',
    club: '<circle cx="12" cy="4.6" r="1.7"/><circle cx="18.4" cy="8.3" r="1.7"/><circle cx="18.4" cy="15.7" r="1.7"/><circle cx="12" cy="19.4" r="1.7"/><circle cx="5.6" cy="15.7" r="1.7"/><circle cx="5.6" cy="8.3" r="1.7"/><path d="m9.6 12 1.7 1.7 3.2-3.4"/>',
    corona: '<path d="M4 17.5 5 8l4 4 3-6.5 3 6.5 4-4 1 9.5z"/><path d="M4.5 20.5h15"/>',
    luna: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/><path d="M16 4.5v3M14.5 6h3"/>',
    casa: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    coleccion: '<circle cx="8.5" cy="9" r="4.5"/><circle cx="15.5" cy="9" r="4.5"/><path d="m6.5 13-1.5 8 3.5-2 1.5 2.5 1-7M17.5 13l1.5 8-3.5-2-1.5 2.5-1-7"/>',
    plan: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/><path d="m14.5 16.5 1.3 1.3 2.4-2.6"/>',
    vuelta: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
    mano: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V7a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.8-3a1.4 1.4 0 0 1 2.3-1.6L8 14"/>',
    pozo: '<ellipse cx="12" cy="7.5" rx="7" ry="2.6"/><path d="M5 7.5v8.5c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V7.5M9.5 12.5h5"/>'
  };
  // Formas por familia: constancia = círculo, racha = escudo, distancia = hexágono, calorías = rombo, club = estrella
  const FORMA = {
    constancia: (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`,
    racha: (cx, cy, r) => `<path d="M${cx} ${cy-r} L${cx+r*.92} ${cy-r*.62} V${cy+r*.12} C${cx+r*.92} ${cy+r*.62} ${cx+r*.45} ${cy+r*.92} ${cx} ${cy+r*1.05} C${cx-r*.45} ${cy+r*.92} ${cx-r*.92} ${cy+r*.62} ${cx-r*.92} ${cy+r*.12} V${cy-r*.62}Z"/>`,
    distancia: (cx, cy, r) => { const p = [...Array(6)].map((_, i) => { const a = Math.PI/3*i - Math.PI/2; return `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`; }); return `<polygon points="${p.join(" ")}"/>`; },
    calorias: (cx, cy, r) => `<rect x="${cx-r*.74}" y="${cy-r*.74}" width="${r*1.48}" height="${r*1.48}" rx="${r*.22}" transform="rotate(45 ${cx} ${cy})"/>`,
    club: (cx, cy, r) => { const p = [...Array(20)].map((_, i) => { const a = Math.PI/10*i - Math.PI/2, rr = i % 2 ? r*.86 : r; return `${(cx+rr*Math.cos(a)).toFixed(1)},${(cy+rr*Math.sin(a)).toFixed(1)}`; }); return `<polygon points="${p.join(" ")}"/>`; }
  };
  // Definiciones. valor(s) lee las estadísticas del miembro (s) que arma la app.
  const lista = [
    {id:"primer", tier:"bronce", fam:"constancia", fig:"pie", n:"Primer paso", como:"Tu primer entreno válido en el club.", meta:1, u:"entreno", v:s=>s.dias},
    {id:"e10", tier:"bronce", fam:"constancia", fig:"pesa", n:"Diez", como:"10 entrenos válidos.", meta:10, u:"entrenos", v:s=>s.dias, num:"10"},
    {id:"e50", tier:"oro", fam:"constancia", fig:"pesas", n:"Cincuenta", como:"50 entrenos válidos.", meta:50, u:"entrenos", v:s=>s.dias, num:"50"},
    {id:"e100", tier:"oro", fam:"constancia", fig:"copa", n:"Centenario", como:"100 entrenos válidos.", meta:100, u:"entrenos", v:s=>s.dias, num:"100"},
    {id:"r4", tier:"bronce", fam:"racha", fig:"llama", n:"En llamas", como:"4 semanas seguidas cumpliendo la meta.", meta:4, u:"semanas", v:s=>s.racha, num:"4"},
    {id:"r8", tier:"plata", fam:"racha", fig:"llama", n:"Dos meses", como:"8 semanas seguidas cumpliendo la meta.", meta:8, u:"semanas", v:s=>s.racha, num:"8"},
    {id:"r12", tier:"oro", fam:"racha", fig:"llamas", n:"Imparable", como:"12 semanas seguidas cumpliendo la meta.", meta:12, u:"semanas", v:s=>s.racha, num:"12"},
    {id:"r26", tier:"oro", fam:"racha", fig:"llamas", n:"Medio año", como:"26 semanas seguidas cumpliendo la meta.", meta:26, u:"semanas", v:s=>s.racha, num:"26"},
    {id:"r52", tier:"leyenda", fam:"racha", fig:"llamas", n:"Un año entero", como:"52 semanas seguidas cumpliendo la meta.", meta:52, u:"semanas", v:s=>s.racha, num:"52"},
    {id:"s6", tier:"plata", fam:"racha", fig:"calendario", n:"Semana de 6", como:"6 días entrenados en una misma semana.", meta:6, u:"días", v:s=>s.maxSem},
    {id:"am", tier:"bronce", fam:"racha", fig:"amanecer", n:"Madrugador", como:"5 entrenos registrados antes de las 7 a. m.", meta:5, u:"entrenos", v:s=>s.madrugadas},
    {id:"km100", tier:"plata", fam:"distancia", fig:"ruta", n:"100 kilómetros", como:"100 km sumando todas tus actividades.", meta:100, u:"km", v:s=>s.km},
    {id:"run50", tier:"plata", fam:"distancia", fig:"corredor", n:"Corredor", como:"50 km corriendo.", meta:50, u:"km", v:s=>s.kmTipo.correr||0},
    {id:"walk30", tier:"bronce", fam:"distancia", fig:"caminante", n:"Caminante", como:"30 km entre caminatas.", meta:30, u:"km", v:s=>s.kmTipo.caminata||0},
    {id:"trek", tier:"plata", fam:"distancia", fig:"montana", n:"Montañero", como:"5 trekkings registrados.", meta:5, u:"trekkings", v:s=>s.nTipo.trekking||0},
    {id:"swim", tier:"oro", fam:"distancia", fig:"nadador", n:"Nadador", como:"10 km nadando.", meta:10, u:"km", v:s=>s.kmTipo.nadar||0},
    {id:"bike", tier:"oro", fam:"distancia", fig:"bici", n:"Ciclista", como:"200 km en bicicleta.", meta:200, u:"km", v:s=>s.kmTipo.bici||0},
    {id:"horno", tier:"bronce", fam:"calorias", fig:"llama", n:"Horno", como:"1.000 kcal en una sola semana.", meta:1000, u:"kcal", v:s=>s.kcalSem},
    {id:"volcan", tier:"plata", fam:"calorias", fig:"volcan", n:"Volcán", como:"5.000 kcal en un mismo mes.", meta:5000, u:"kcal", v:s=>s.kcalMes},
    {id:"turbo", tier:"bronce", fam:"calorias", fig:"rayo", n:"Turbo", como:"Un entreno de 20 min o más quemando 10 kcal por minuto.", meta:10, u:"kcal/min", v:s=>s.kpm},
    {id:"mix", tier:"bronce", fam:"club", fig:"brujula", n:"Todoterreno", como:"Entrenar 4 actividades distintas.", meta:4, u:"actividades", v:s=>s.tipos},
    {id:"vb", tier:"bronce", fam:"club", fig:"megafono", n:"Hinchada", como:"Dar 30 vistos buenos a los demás.", meta:30, u:"vistos buenos", v:s=>s.vbDados},
    {id:"perfecta", tier:"plata", fam:"club", fig:"club", n:"Semana perfecta", como:"Estar en una semana en que todo el club cumplió.", meta:1, u:"semana", v:s=>s.perfectas}
  ];
  const TIER = {
    bronce:["#E7B48A","#A9713F","#6B4424","#2A1608"],
    plata:["#F2F2F0","#B9B9B5","#6E6E6A","#1E1E1C"],
    oro:["#F1D894","#C9A24E","#8E6F2E","#1A1406"],
    leyenda:["#3A3428","#1A1712","#C9A24E","#F1D894"]
  };
  // Esmalte por familia: el color del fondo dice de qué trata la medalla.
  const ESMALTE = {constancia:["#2B4F7E","#14253D"], racha:["#A3361F","#4A140B"], distancia:["#246B5E","#0E302A"], calorias:["#8E2A3E","#3D0F1A"], club:["#5A3F8C","#24183D"]};
  // Medalla acuñada: canto de metal (nivel), bisel, campo de esmalte (familia), figura en relieve, cinta y número en banda.
  function svg(def, valor, o = {}){
    const on = valor >= def.meta, pct = Math.max(0, Math.min(1, (valor||0) / def.meta));
    const id = "m" + def.id + (o.uid || "") + Math.random().toString(36).slice(2,6), cx = 50, cy = 46, R = 35;
    const tier = def.tier || "oro", T = TIER[tier] || TIER.oro, ley = tier === "leyenda";
    const metal = ley ? ["#F6E3A8","#C9A24E","#7A5C22"] : [T[0], T[1], T[2]];
    const esm = on ? (ley ? ["#26221A","#0B0A08"] : (ESMALTE[def.fam] || ESMALTE.club)) : ["#1A1816","#0F0E0D"];
    const forma = k => FORMA[def.fam](cx, cy, R*k);
    const g = (n, c) => `url(#${n}${id})`;
    const gris = !on;
    const M = gris ? ["#4A453E","#34302B","#24211D"] : metal;
    const cintaC = on ? (ley ? "#C9A24E" : esm[0]) : "#2A2622";
    const anillo = gris ? `<circle cx="${cx}" cy="${cy}" r="${R+8}" fill="none" stroke="#2A2620" stroke-width="3"/>${pct > 0 ? `<circle cx="${cx}" cy="${cy}" r="${R+8}" fill="none" stroke="#C9A24E" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="${(pct*100).toFixed(1)} 100" transform="rotate(-90 ${cx} ${cy})" class="m-prog"/>` : ""}` : "";
    // cinta: dos colas con muesca, borde de metal y franja central
    const cola = (x1, x2, x3) => `M${x1} 70 L${x2} 110 L${(x2+x3)/2} 104 L${x3} 110 L${x1 + (x3-x2)} 70Z`;
    const cinta = `<g stroke="${M[2]}" stroke-width="1" stroke-linejoin="round"><path d="${cola(33,25,38)}" fill="${cintaC}"/><path d="${cola(54,62,75).replace(/L(\d+) 70Z/, "L67 70Z")}" fill="${cintaC}"/></g>
      ${on ? `<path d="M37.5 72 31 106M62.5 72 69 106" stroke="${M[0]}" stroke-width="2" opacity=".55"/>` : ""}`;
    // laureles para leyenda
    const hoja = (x, y, rot) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="5.2" transform="rotate(${rot} ${x} ${y})"/>`;
    let laurel = "";
    if(ley && on){ const hs = []; const r = R+5;
      for(let i=0;i<8;i++){ const da = 118 + i*16, a = da*Math.PI/180; hs.push(hoja(cx + Math.cos(a)*r, cy + Math.sin(a)*r, da - 22)); const db = 62 - i*16, b = db*Math.PI/180; hs.push(hoja(cx + Math.cos(b)*r, cy + Math.sin(b)*r, db + 22)); }
      const arco = (a1, a2) => { const p = d => [cx + Math.cos(d*Math.PI/180)*(r-1.5), cy + Math.sin(d*Math.PI/180)*(r-1.5)]; const [x1,y1] = p(a1), [x2,y2] = p(a2); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r-1.5} ${r-1.5} 0 0 ${a2>a1?1:0} ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
      laurel = `<path d="${arco(110,240)} ${arco(70,-60)}" fill="none" stroke="#9C7A34" stroke-width="1.2"/><g fill="${g("mt")}" stroke="#7A5C22" stroke-width=".5">${hs.join("")}</g>`; }
    // canto estriado en oro y leyenda (solo en círculos)
    const estrias = on && (tier==="oro" || ley) && def.fam==="constancia" ? `<circle cx="${cx}" cy="${cy}" r="${R-1.2}" fill="none" stroke="${M[2]}" stroke-width="1.6" stroke-dasharray="1 2.2" opacity=".7"/>` : "";
    const k = def.num ? 1.3 : 1.75, dy = def.num ? -7 : 0;
    const icon = F[def.fig];
    const fig = `<g transform="translate(${cx-12*k} ${cy-12*k+dy}) scale(${k})" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <g stroke="${gris ? "#0A0908" : "rgba(0,0,0,.55)"}" stroke-width="2.6" transform="translate(.45 .6)">${icon}</g>
        <g stroke="${gris ? "#5E584F" : g("ic")}" stroke-width="2.3">${icon}</g>
        ${on ? `<g stroke="rgba(255,255,255,.35)" stroke-width=".7" transform="translate(-.35 -.4)">${icon}</g>` : ""}
      </g>`;
    const banda = def.num ? `<g><path d="M24 ${cy+9} H76 L72 ${cy+17} L76 ${cy+25} H24 L28 ${cy+17}Z" fill="${g("mt")}" stroke="${M[2]}" stroke-width=".9"/>
        <text x="${cx}" y="${cy+21.8}" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-weight="700" font-size="${def.num.length>3?11:13}" letter-spacing=".3" fill="${gris ? "#1A1816" : (ley ? "#1A1406" : T[3])}">${def.num}</text></g>` : "";
    return `<svg viewBox="0 0 100 114" class="msvg ${on ? "gana" : "falta"} t-${tier}" role="img" aria-label="${def.n}${on ? ", ganada" : ""}">
      <defs>
        <linearGradient id="mt${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${M[0]}"/><stop offset=".5" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>
        <linearGradient id="mb${id}" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${M[0]}"/><stop offset=".55" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>
        <radialGradient id="es${id}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${esm[0]}"/><stop offset="1" stop-color="${esm[1]}"/></radialGradient>
        <linearGradient id="ic${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ley ? "#F6E3A8" : M[0]}"/><stop offset="1" stop-color="${ley ? "#C9A24E" : M[1]}"/></linearGradient>
        <clipPath id="c${id}">${forma(1)}</clipPath>
      </defs>
      ${anillo}${cinta}${laurel}
      <g fill="${g("mt")}">${forma(1)}</g>
      <g fill="${g("mb")}">${forma(.9)}</g>
      <g fill="${g("es")}" stroke="${gris ? "#0A0908" : "rgba(0,0,0,.45)"}" stroke-width="1">${forma(.8)}</g>
      ${estrias}
      ${on ? `<g fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.2">${forma(.74)}</g>` : ""}
      ${fig}${banda}
      ${on ? `<g clip-path="url(#c${id})"><rect class="m-brillo" x="-40" y="0" width="18" height="100" fill="#fff" opacity=".28" transform="skewX(-20)"/></g>` : ""}
    </svg>`;
  }
  const fmt = (v, u) => `${Math.round((v||0)*10)/10 >= 1000 ? Math.round(v).toLocaleString("es-PE") : Math.round((v||0)*10)/10} ${u}`;
  const progreso = (def, v) => v >= def.meta ? "Ganada" : `${fmt(Math.min(v, def.meta), "")}/ ${fmt(def.meta, def.u)}`.replace(" / ", " de ").replace("/ ", "de ");
  window.FAM_MEDALLAS = { lista, svg, F, progreso };
})();
