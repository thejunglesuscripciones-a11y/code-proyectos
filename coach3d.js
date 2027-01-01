// FAM Coach 3D: muñeco articulado (mannequin.js sobre three.js) que hace cada ejercicio
// y enciende en dorado los músculos que trabaja. Se carga solo al empezar un entreno en casa.
import * as THREE from "three";
import { Male } from "mannequin/bodies/Male.js";
import { scene as ESCENA } from "mannequin/scene.js";

const GRIS = new THREE.Color("#4a443c"), GRIS2 = new THREE.Color("#2c2823"), PIEL = new THREE.Color("#5a5349");
const ORO = new THREE.Color("#C9A24E"), ORO2 = new THREE.Color("#F6D98E");

// Poses clave de cada ejercicio. Cada pose: ángulos en grados por articulación.
// vista: ángulo de la cámara alrededor del muñeco (0 = de frente, 90 = de perfil).
const P = (o) => o;
const PARADO = P({"body.turn":0, "torso.bend":2, "l_arm.raise":-5, "r_arm.raise":-5, "l_arm.straddle":8, "r_arm.straddle":8, "l_elbow.bend":15, "r_elbow.bend":15});
const PISO = {r:5.5, y:0.6, look:-0.32, dx:-0.12};
export const EJ3D = {
  jacks:{ vista:20, ms:720, musc:["l_leg","r_leg","l_arm","r_arm"], txt:"Piernas y hombros",
    p:[PARADO, P({"l_arm.straddle":165, "r_arm.straddle":165, "l_elbow.bend":10, "r_elbow.bend":10, "l_leg.straddle":22, "r_leg.straddle":22, "lift":0.08})] },
  rodillas:{ vista:60, ms:460, musc:["l_leg","r_leg","torso"], txt:"Piernas, core y cardio",
    p:[P({...PARADO, "l_leg.raise":85, "l_knee.bend":95, "r_arm.raise":50, "r_elbow.bend":85, "l_arm.raise":-35, "l_elbow.bend":70, "lift":0.04}),
       P({...PARADO, "r_leg.raise":85, "r_knee.bend":95, "l_arm.raise":50, "l_elbow.bend":85, "r_arm.raise":-35, "r_elbow.bend":70, "lift":0.04})] },
  sentadilla:{ vista:70, ms:1700, musc:["l_leg","r_leg","pelvis"], txt:"Cuádriceps y glúteos",
    p:[P({"torso.bend":3, "l_arm.raise":85, "r_arm.raise":85, "l_arm.straddle":6, "r_arm.straddle":6, "l_leg.straddle":8, "r_leg.straddle":8}),
       P({"torso.bend":42, "l_leg.raise":100, "r_leg.raise":100, "l_knee.bend":118, "r_knee.bend":118, "l_ankle.bend":-22, "r_ankle.bend":-22, "l_arm.raise":60, "r_arm.raise":60, "l_arm.straddle":6, "r_arm.straddle":6, "l_leg.straddle":10, "r_leg.straddle":10})] },
  zancada:{ vista:88, ms:1800, musc:["l_leg","r_leg","pelvis"], txt:"Piernas y glúteos",
    p:[P({...PARADO, "l_leg.raise":15, "r_leg.raise":-12}), P({"torso.bend":2, "l_leg.raise":85, "l_knee.bend":90, "l_ankle.bend":-5, "r_leg.raise":-22, "r_knee.bend":100, "r_ankle.bend":35, "l_arm.raise":-5, "r_arm.raise":-5, "l_arm.straddle":12, "r_arm.straddle":12})] },
  flexiones:{ vista:90, ms:1700, cam:PISO, musc:["l_arm","r_arm","torso","l_elbow","r_elbow"], txt:"Pecho, tríceps y core",
    p:[P({"rot":70, "l_arm.raise":70, "r_arm.raise":70, "l_arm.straddle":8, "r_arm.straddle":8, "l_ankle.bend":40, "r_ankle.bend":40, "head.nod":-15}),
       P({"rot":82, "l_arm.raise":15, "r_arm.raise":15, "l_arm.straddle":40, "r_arm.straddle":40, "l_elbow.bend":100, "r_elbow.bend":100, "l_ankle.bend":40, "r_ankle.bend":40, "head.nod":-15})] },
  plancha:{ vista:90, ms:2600, cam:PISO, musc:["torso","pelvis"], txt:"Abdomen y espalda baja",
    p:[P({"rot":76, "l_arm.raise":76, "r_arm.raise":76, "l_elbow.bend":90, "r_elbow.bend":90, "l_ankle.bend":40, "r_ankle.bend":40, "head.nod":-10}),
       P({"rot":75, "l_arm.raise":75, "r_arm.raise":75, "l_elbow.bend":90, "r_elbow.bend":90, "l_ankle.bend":40, "r_ankle.bend":40, "head.nod":-5})] },
  escalador:{ vista:90, ms:560, cam:PISO, musc:["torso","l_leg","r_leg"], txt:"Core, piernas y cardio",
    p:[P({"rot":70, "l_arm.raise":70, "r_arm.raise":70, "l_arm.straddle":8, "r_arm.straddle":8, "l_leg.raise":85, "l_knee.bend":100, "l_ankle.bend":20, "r_ankle.bend":40, "head.nod":-15}),
       P({"rot":70, "l_arm.raise":70, "r_arm.raise":70, "l_arm.straddle":8, "r_arm.straddle":8, "r_leg.raise":85, "r_knee.bend":100, "r_ankle.bend":20, "l_ankle.bend":40, "head.nod":-15})] },
  puente:{ vista:90, ms:1700, cam:PISO, musc:["pelvis","l_leg","r_leg"], txt:"Glúteos e isquiotibiales",
    p:[P({"rot":-90, "l_leg.raise":55, "r_leg.raise":55, "l_knee.bend":110, "r_knee.bend":110, "l_arm.straddle":12, "r_arm.straddle":12, "l_ankle.bend":-10, "r_ankle.bend":-10}),
       P({"rot":-68, "torso.bend":-28, "head.nod":20, "l_leg.raise":30, "r_leg.raise":30, "l_knee.bend":100, "r_knee.bend":100, "l_arm.straddle":12, "r_arm.straddle":12, "l_arm.raise":-25, "r_arm.raise":-25, "l_ankle.bend":-5, "r_ankle.bend":-5})] },
  abdominal:{ vista:90, ms:1500, cam:PISO, musc:["torso"], txt:"Abdominales",
    p:[P({"rot":-90, "l_leg.raise":55, "r_leg.raise":55, "l_knee.bend":110, "r_knee.bend":110, "l_arm.raise":150, "r_arm.raise":150, "l_elbow.bend":120, "r_elbow.bend":120, "l_arm.straddle":40, "r_arm.straddle":40}),
       P({"rot":-90, "torso.bend":48, "head.nod":15, "l_leg.raise":55, "r_leg.raise":55, "l_knee.bend":110, "r_knee.bend":110, "l_arm.raise":150, "r_arm.raise":150, "l_elbow.bend":120, "r_elbow.bend":120, "l_arm.straddle":40, "r_arm.straddle":40})] },
  burpee:{ vista:80, ms:1000, musc:["l_leg","r_leg","torso","l_arm","r_arm"], txt:"Cuerpo completo",
    p:[P({...PARADO, "l_arm.raise":170, "r_arm.raise":170, "l_arm.straddle":5, "r_arm.straddle":5, "lift":0.12}),
       P({"torso.bend":70, "l_leg.raise":110, "r_leg.raise":110, "l_knee.bend":130, "r_knee.bend":130, "l_ankle.bend":-25, "r_ankle.bend":-25, "l_arm.raise":80, "r_arm.raise":80}),
       P({"rot":70, "l_arm.raise":70, "r_arm.raise":70, "l_ankle.bend":40, "r_ankle.bend":40, "head.nod":-15}),
       P({"torso.bend":70, "l_leg.raise":110, "r_leg.raise":110, "l_knee.bend":130, "r_knee.bend":130, "l_ankle.bend":-25, "r_ankle.bend":-25, "l_arm.raise":80, "r_arm.raise":80})] },
  descanso:{ vista:25, ms:3200, musc:[], txt:"Respira",
    p:[PARADO, P({...PARADO, "torso.bend":4, "l_arm.raise":-2, "r_arm.raise":-2})] }
};

const CLAVES = ["rot","body.turn","body.bend","body.tilt","torso.bend","torso.turn","head.nod","l_leg.raise","r_leg.raise","l_leg.straddle","r_leg.straddle","l_knee.bend","r_knee.bend","l_ankle.bend","r_ankle.bend","l_arm.raise","r_arm.raise","l_arm.straddle","r_arm.straddle","l_elbow.bend","r_elbow.bend","lift"];
const BASE = Object.fromEntries(CLAVES.map(k=>[k,0]));

function sombraSuelo(){
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  const g = x.createRadialGradient(128,128,10,128,128,128); g.addColorStop(0,"rgba(201,162,78,.28)"); g.addColorStop(.55,"rgba(201,162,78,.08)"); g.addColorStop(1,"rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0,0,256,256); return new THREE.CanvasTexture(c);
}

export function crearCoach3D(canvas){
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = ESCENA; window.scene = scene;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x1a1510, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left:-3, right:3, top:3, bottom:-3}); scene.add(key);
  const rim = new THREE.DirectionalLight(0xC9A24E, 2.4); rim.position.set(-4, 3, -4); scene.add(rim);
  const piso = new THREE.Mesh(new THREE.CircleGeometry(2.4, 64), new THREE.MeshStandardMaterial({color:0x14110e, roughness:.95}));
  piso.rotation.x = -Math.PI/2; piso.position.y = -0.7; piso.receiveShadow = true; scene.add(piso);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshBasicMaterial({map:sombraSuelo(), transparent:true, depthWrite:false}));
  halo.rotation.x = -Math.PI/2; halo.position.y = -0.695; scene.add(halo);

  const man = new Male(1.8);
  man.traverse(o=>{ if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; if(o.material){ const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x=>{ x.shininess = 40; x.specular = new THREE.Color(0x3a3026); }); } } });
  const partes = ["body","pelvis","torso","neck","head","l_leg","r_leg","l_knee","r_knee","l_ankle","r_ankle","l_arm","r_arm","l_elbow","r_elbow","l_wrist","r_wrist"];
  const colorBase = n => n==="head" ? PIEL : (/knee|elbow|ankle|wrist|neck/.test(n) ? GRIS2 : GRIS);
  partes.forEach(n=>{ try{ man[n].recolor(colorBase(n).clone(), GRIS2.clone()); }catch(_){} });
  ["l_fingers","r_fingers"].forEach(n=>{ try{ man[n].recolor(GRIS2.clone(), GRIS2.clone()); }catch(_){} });

  // aplicar una pose (y guardar la altura sobre el suelo de cada pose clave)
  // mannequin reordena los ángulos de Euler en cada setter, así que el resultado depende de la pose anterior:
  // se ponen en cero las articulaciones antes de cada pose para que siempre salga igual.
  const JUNTAS = [...new Set(CLAVES.filter(k=>k.includes(".")).map(k=>k.split(".")[0]))];
  const aplicar = q => {
    JUNTAS.forEach(a=>{ try{ man[a].rotation.set(0,0,0); }catch(_){} });
    for(const k of CLAVES){ if(k==="lift") continue; const v = q[k] ?? 0; if(k==="rot"){ man.rotation.x = v*Math.PI/180; continue; } const [a,b] = k.split("."); if(a==="body" && b==="turn") man.body.turn = v - 90; else man[a][b] = v; }
  };
  const alturas = new Map();
  const altura = (ej, i) => { const key = ej + i + (ej === "__s" ? JSON.stringify(EJ3D.__s.p[i]) : ""); if(alturas.has(key)) return alturas.get(key); aplicar({...BASE, ...EJ3D[ej].p[i]}); man.stepOnGround(); const y = man.position.y + (EJ3D[ej].p[i].lift || 0); alturas.set(key, y); return y; };

  let ej = "descanso", t0 = performance.now(), anim = 0, vivo = true, activo = [], brillo = 1;
  const ajustar = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if(!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(ajustar); ro.observe(canvas);
  let vista = 20, vistaObj = 20, camR = 5.4, camY = 0.9, camL = 0.15, camX = 0;
  function setEjercicio(id, {preview=false} = {}){
    if(!EJ3D[id]) id = "descanso";
    ej = id; t0 = performance.now(); vistaObj = EJ3D[id].vista;
    EJ3D[id].p.forEach((_, i)=>altura(id, i));
    // músculos: apaga todo y enciende los que trabaja
    partes.forEach(n=>{ try{ man[n].recolor(colorBase(n).clone(), GRIS2.clone()); const mm = man[n].image.material; (Array.isArray(mm)?mm:[mm]).forEach(x=>x.emissive && x.emissive.set(0x000000)); }catch(_){} });
    activo = preview ? [] : EJ3D[id].musc.slice();
    brillo = preview ? 0.5 : 1;
  }
  const lerp = (a,b,t)=>a+(b-a)*t;
  function frame(now){
    if(!vivo) return;
    const E = EJ3D[ej], n = E.p.length, x = (Math.max(0, now - t0) / E.ms) % n, i = Math.floor(x), f = x - i, e = (1 - Math.cos(f*Math.PI))/2;
    const A = {...BASE, ...E.p[i]}, B = {...BASE, ...E.p[(i+1)%n]}, q = {};
    for(const k of CLAVES) q[k] = lerp(A[k] ?? 0, B[k] ?? 0, e);
    aplicar(q); man.position.y = lerp(altura(ej, i), altura(ej, (i+1)%n), e);
    // cámara que gira suave hacia la vista de cada ejercicio
    const dt = Math.min(0.1, (now - (frame.prev || now)) / 1000); frame.prev = now; const k = 1 - Math.exp(-dt / 0.22);
    const C = E.cam || {r:4.9, y:0.8, look:0.12}; camR += (C.r - camR)*k; camY += (C.y - camY)*k; camL += (C.look - camL)*k; camX += ((C.dx || 0) - camX)*k;
    vista += (vistaObj - vista) * k; const a = vista*Math.PI/180;
    const ox = Math.cos(a)*camX, oz = -Math.sin(a)*camX; cam.position.set(Math.sin(a)*camR + ox, camY, Math.cos(a)*camR + oz); cam.lookAt(ox, camL, oz);
    // músculos encendidos: pulso dorado
    const pul = 0.5 + 0.5*Math.sin(now/260);
    activo.forEach(nm=>{ try{ const c = ORO.clone().lerp(ORO2, pul*brillo); man[nm].recolor(c, GRIS2.clone()); const mm = man[nm].image.material; (Array.isArray(mm)?mm:[mm]).forEach(z=>z.emissive && z.emissive.setRGB(0.18*pul*brillo, 0.12*pul*brillo, 0.03*pul*brillo)); }catch(_){} });
    renderer.render(scene, cam);
    anim = requestAnimationFrame(frame);
  }
  ajustar(); setEjercicio("descanso"); anim = requestAnimationFrame(frame);
  return { setEjercicio, destroy(){ vivo = false; cancelAnimationFrame(anim); ro.disconnect(); renderer.dispose(); }, info: id => EJ3D[id] };
}
