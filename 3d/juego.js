// ============================================================================
// REINO 3D — estrategia en tiempo real sobre un mapa hexagonal
// Modelos y animaciones: KayKit de Kay Lousberg (CC0). Motor: Three.js (MIT)
// ============================================================================
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clone as clonarEsqueleto} from 'three/addons/utils/SkeletonUtils.js';

// ============================ DATOS ============================
const COLS = 72, FILAS = 72, TOTAL = COLS * FILAS, CLAVE = 'reino3d-v1';
const EQUIPOS = [
  {nombre:'Tu reino', color:'blue',   hex:0x3d8bff},
  {nombre:'Kareth',   color:'red',    hex:0xe8503a},
  {nombre:'Solmar',   color:'green',  hex:0x3fbf6a},
  {nombre:'Dorada',   color:'yellow', hex:0xf2b932}
];
const ICO = {comida:'🌽', madera:'🪵', piedra:'🪨', oro:'🪙', hierro:'⛓️'};
const ERAS = ['', 'Aldea', 'Villa', 'Reino'];
const COSTE_ERA = {2:{comida:300, madera:200}, 3:{comida:600, oro:250, piedra:200}};
const EDIFICIOS = {
  castillo:  {n:'Ayuntamiento', i:'🏰', modelo:'castle', escala:1.15, vida:2200, pob:10, era:1, t:60, coste:{madera:400,piedra:300}},
  casa:      {n:'Casa', i:'🏠', modelo:'home_A', vida:300, pob:6, era:1, t:10, coste:{madera:40}, ayuda:'+6 de población'},
  granja:    {n:'Granja', i:'🌾', modelo:'windmill', vida:350, era:1, t:12, coste:{madera:60}, obreros:3, produce:'comida', ayuda:'3 campesinos, comida'},
  aserradero:{n:'Aserradero', i:'🪚', modelo:'lumbermill', vida:400, era:1, t:12, coste:{madera:50}, obreros:3, produce:'madera', junto:['bosque'], ayuda:'junto a un bosque'},
  mina:      {n:'Mina', i:'⛏️', modelo:'mine', vida:500, era:1, t:16, coste:{madera:80}, obreros:3, junto:['piedra','oro','hierro'], ayuda:'junto a piedra, oro o hierro'},
  cuartel:   {n:'Cuartel', i:'⚔️', modelo:'barracks', vida:800, era:1, t:20, coste:{madera:120,piedra:30}, entrena:['espada'], ayuda:'forma espadachines'},
  torre:     {n:'Torre', i:'🗼', modelo:'tower_A', vida:700, era:1, t:18, coste:{madera:50,piedra:80}, alcance:9, dano:14, ayuda:'dispara flechas'},
  arqueria:  {n:'Arquería', i:'🏹', modelo:'archeryrange', vida:600, era:2, t:20, coste:{madera:150,piedra:30}, entrena:['arquero'], ayuda:'forma arqueros'},
  herreria:  {n:'Herrería', i:'⚒️', modelo:'blacksmith', vida:600, era:2, t:22, coste:{madera:120,piedra:100}, ayuda:'forja armas y mejoras'},
  establo:   {n:'Establo', i:'🐎', modelo:'home_B', escala:1.15, vida:700, era:2, t:24, coste:{madera:180,piedra:60}, entrena:['caballero'], requiere:'herreria', ayuda:'caballería (pide herrería)'},
  muralla:   {n:'Muralla', i:'🧱', modelo:'wall_straight', vida:900, era:2, t:6, coste:{piedra:20}, ayuda:'tus tropas pasan, el enemigo no'},
  mercado:   {n:'Mercado', i:'🛒', modelo:'market', vida:400, era:2, t:16, coste:{madera:140}, ayuda:'oro constante'},
  iglesia:   {n:'Iglesia', i:'⛪', modelo:'church', vida:700, era:3, t:25, coste:{piedra:160,oro:80}, ayuda:'cura a tus tropas cercanas'},
  taller:    {n:'Taller de asedio', i:'🪨', modelo:'tower_catapult', vida:800, era:3, t:28, coste:{madera:220,piedra:120}, entrena:['catapulta'], requiere:'herreria', ayuda:'catapultas'}
};
const UNIDADES = {
  aldeano:   {n:'Aldeano', i:'🧑‍🌾', vida:45, dano:3, alcance:1.1, vel:2.1, cad:1.2, t:8, vista:6, coste:{comida:50}},
  espada:    {n:'Espadachín', i:'🗡️', vida:130, dano:13, alcance:1.2, vel:2.2, cad:1.1, t:10, vista:7, coste:{comida:60,hierro:10}, fuerte:{caballero:1.7}},
  arquero:   {n:'Arquero', i:'🏹', vida:75, dano:10, alcance:7, vel:2.3, cad:1.5, t:10, vista:9, coste:{comida:40,madera:40}, fuerte:{espada:1.5}},
  caballero: {n:'Caballero', i:'🐎', vida:220, dano:19, alcance:1.5, vel:4, cad:1.2, t:16, vista:9, coste:{comida:100,oro:40,hierro:30}, fuerte:{arquero:1.9,catapulta:2.5}},
  catapulta: {n:'Catapulta', i:'🪨', vida:170, dano:45, alcance:11, vel:1.1, cad:4, t:26, vista:11, coste:{madera:200,hierro:60,oro:50}, edificios:4}
};
const MEJORAS = {
  herramientas:{en:'castillo', n:'Herramientas', i:'🔨', ayuda:'aldeanos +30% rendimiento', coste:{comida:150,madera:100}},
  murosaltos:  {en:'castillo', n:'Cimientos', i:'🏛️', ayuda:'edificios +25% resistencia', coste:{piedra:200}, era:2},
  espadas:     {en:'herreria', n:'Espadas de acero', i:'⚔️', ayuda:'espadas y caballeros +25% daño', coste:{hierro:100,oro:60}},
  armaduras:   {en:'herreria', n:'Armaduras', i:'🛡️', ayuda:'soldados +25% vida', coste:{hierro:150,oro:80}},
  flechas:     {en:'herreria', n:'Puntas de hierro', i:'🏹', ayuda:'arqueros y torres +30% daño', coste:{hierro:80,madera:120}}
};
const DIFS = {
  Tranquilo:{primero:900, cada:270, extra:0.8, i:'🌤️', nota:'construye en paz'},
  Normal:   {primero:540, cada:190, extra:1,   i:'⚔️', nota:'te van a buscar'},
  Brutal:   {primero:330, cada:130, extra:1.4, i:'🔥', nota:'sin piedad'}
};

// ============================ ESTADO ============================
let S = null;                       // partida
let tiles = [], ocupado = new Map(), edificios = [], unidades = [], proyectiles = [], particulas = [], flotantes = [];
let visto = new Uint8Array(TOTAL), ve = new Uint8Array(TOTAL);
let seleccion = [], colocando = null, pausa = true, velocidad = 1, sonido = true, idSig = 1;
const $ = id => document.getElementById(id);
const azar = n => Math.floor(Math.random()*n), uno = a => a[azar(a.length)], lim = (v,a,b) => Math.max(a, Math.min(b, v));

// ============================ HEXÁGONOS ============================
const idx = (c,r) => r*COLS + c;
const pos = i => { const c=i%COLS, r=(i/COLS)|0; return [c*2 + (r&1), r*1.7320508]; };
function celdaEn(x,z) {
  const r0 = Math.round(z/1.7320508); let mejor=-1, d=1e9;
  for (let r=r0-1; r<=r0+1; r++) { if (r<0||r>=FILAS) continue; const c=Math.round((x-(r&1))/2);
    if (c<0||c>=COLS) continue; const [a,b]=pos(idx(c,r)), k=(a-x)**2+(b-z)**2; if (k<d) { d=k; mejor=idx(c,r); } }
  return mejor;
}
const vecinosCache = [];
function vecinos(i) {
  if (vecinosCache[i]) return vecinosCache[i];
  const c=i%COLS, r=(i/COLS)|0, o=r&1;
  return vecinosCache[i] = [[c-1,r],[c+1,r],[c-1+o,r-1],[c+o,r-1],[c-1+o,r+1],[c+o,r+1]].filter(([a,b])=>a>=0&&b>=0&&a<COLS&&b<FILAS).map(([a,b])=>idx(a,b));
}
const dist = (i,j) => { const [a,b]=pos(i), [c,d]=pos(j); return Math.hypot(a-c,b-d); };
function anillo(i, radio) { const s=new Set([i]); let f=[i]; for (let k=0;k<radio;k++) { const n=[]; for (const x of f) for (const v of vecinos(x)) if (!s.has(v)) { s.add(v); n.push(v); } f=n; } return [...s]; }

// ============================ MAPA ============================
function dado(sem) { return () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem>>>15), 1|sem); t = (t + Math.imul(t ^ (t>>>7), 61|t)) ^ t; return ((t ^ (t>>>14))>>>0)/4294967296; }; }
function ruidoCon(sem) {
  const h=(x,y)=>{ let n=Math.imul(x,374761393)^Math.imul(y,668265263)^sem; n=Math.imul(n^(n>>>13),1274126177); return ((n^(n>>>16))>>>0)/4294967295; };
  const una=(x,y)=>{ const a=Math.floor(x), b=Math.floor(y), u=x-a, v=y-b, s=u*u*(3-2*u), t=v*v*(3-2*v); return (h(a,b)*(1-s)+h(a+1,b)*s)*(1-t)+(h(a,b+1)*(1-s)+h(a+1,b+1)*s)*t; };
  return (x,y) => una(x,y)*0.62 + una(x*2.3,y*2.3)*0.26 + una(x*5,y*5)*0.12;
}
const BASES = [idx(11,11), idx(COLS-12,FILAS-12), idx(COLS-12,11), idx(11,FILAS-12)];
function generarMapa(sem) {
  const agua=ruidoCon(sem), bosque=ruidoCon(sem+7), monte=ruidoCon(sem+13), al=dado(sem+99);
  tiles = [];
  for (let i=0;i<TOTAL;i++) {
    const [x,z]=pos(i), borde=Math.min(i%COLS, COLS-1-i%COLS, (i/COLS)|0, FILAS-1-((i/COLS)|0));
    let t='pasto';
    if (agua(x/17,z/17) < 0.33 || borde < 2) t='agua';
    else if (monte(x/9,z/9) > 0.70) t='monte';
    else if (bosque(x/8,z/8) > 0.58) t='bosque';
    else if (al() < 0.006) t = uno3(al, ['piedra','oro','hierro']);
    tiles.push(t);
  }
  // Cada reino arranca en un claro con bosque, piedra, oro y hierro cerca
  BASES.forEach(b => {
    anillo(b,7).forEach(i => { if (dist(i,b) < 9) tiles[i]='pasto'; });
    const orilla = anillo(b,7).filter(i => dist(i,b) > 8);
    const pon = (tipo, n) => { let c = orilla[(al()*orilla.length)|0]; [c, ...vecinos(c)].slice(0,n).forEach(i => tiles[i]=tipo); };
    pon('bosque',7); pon('bosque',7); pon('bosque',7); pon('piedra',4); pon('oro',3); pon('hierro',3); pon('piedra',3);
  });
  // Los cuatro reinos quedan unidos por tierra
  BASES.forEach(b => { const fin = idx(COLS>>1, FILAS>>1); let x=b, g=0; while (x!==fin && g++<200) { x = vecinos(x).reduce((m,v)=>dist(v,fin)<dist(m,fin)?v:m, x); if (tiles[x]==='agua'||tiles[x]==='monte') { tiles[x]='pasto'; vecinos(x).forEach(v=>{ if (tiles[v]==='monte') tiles[v]='pasto'; }); } } });
}
function uno3(al,a) { return a[(al()*a.length)|0]; }

// ============================ ESCENA ============================
const lienzo = $('vista'), capa = $('capa'), c2 = capa.getContext('2d');
const render = new THREE.WebGLRenderer({canvas:lienzo, antialias:true, powerPreference:'high-performance'});
render.setPixelRatio(Math.min(devicePixelRatio, 1.6));
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
const escena = new THREE.Scene(); escena.background = new THREE.Color(0x8fc4e8); escena.fog = new THREE.Fog(0x8fc4e8, 60, 130);
const camara = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
const vistaCam = {x:0, z:0, dist:28, giro:0};
const hemi = new THREE.HemisphereLight(0xdfefff, 0x54684a, 1.5); escena.add(hemi);
const sol = new THREE.DirectionalLight(0xfff0d0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(2048,2048);
Object.assign(sol.shadow.camera, {left:-38, right:38, top:38, bottom:-38, near:1, far:120}); sol.shadow.bias=-0.0006;
escena.add(sol, sol.target);
function medir() { render.setSize(innerWidth, innerHeight, false); lienzo.style.width='100%'; lienzo.style.height='100%'; capa.width=innerWidth; capa.height=innerHeight; camara.aspect=innerWidth/innerHeight;
  if (innerWidth<760) camara.setViewOffset(innerWidth,innerHeight,0,innerHeight*0.18,innerWidth,innerHeight); else camara.clearViewOffset();
  camara.updateProjectionMatrix(); }
addEventListener('resize', medir); medir();
function ponerCamara() {
  const d=vistaCam.dist, x=vistaCam.x, z=vistaCam.z;
  camara.position.set(x + Math.sin(vistaCam.giro)*d*0.68, d*0.78, z + Math.cos(vistaCam.giro)*d*0.68); camara.lookAt(x,0,z);
  sol.target.position.set(x,0,z); sol.position.set(x+22, 40, z+14);
}

// ============================ MODELOS ============================
let material, geo = {}, personajes = {};
async function cargar() {
  const L = new GLTFLoader();
  const mundo = await L.loadAsync('./assets/mundo.glb');
  mundo.scene.updateMatrixWorld(true);
  for (const raiz of mundo.scene.children) {
    const partes = [];
    raiz.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
      // Todas las piezas deben tener el mismo formato para poder unirse
      for (const k of Object.keys(g.attributes)) { const x=g.attributes[k], n=x.itemSize, arr=new Float32Array(x.count*n);
        for (let i=0;i<x.count;i++) for (let c=0;c<n;c++) arr[i*n+c]=x.getComponent(i,c);
        g.setAttribute(k, new THREE.BufferAttribute(arr,n)); }
      partes.push(g); material = material || o.material; });
    if (partes.length) geo[raiz.name] = partes.length>1 ? mergeGeometries(partes) : partes[0];
  }
  for (const n of ['Knight','Rogue_Hooded','Rogue','Barbarian']) personajes[n] = await L.loadAsync(`./assets/${n}.glb`);
}
function malla(nombre, escala=1) { const m=new THREE.Mesh(geo[nombre], material); m.scale.setScalar(escala); m.castShadow=m.receiveShadow=true; return m; }

// ============================ TERRENO ============================
let grupoMapa = null, inst = {}, ranura = [], nieblaSucia = true;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0,1,0), color = new THREE.Color();
function crearTerreno() {
  if (grupoMapa) escena.remove(grupoMapa);
  grupoMapa = new THREE.Group(); escena.add(grupoMapa); inst = {}; ranura = Array.from({length:TOTAL},()=>[]);
  const listas = {}, al = dado(S.semilla+5);
  const poner = (nombre, i, dx, dz, y, esc, giro, tinte) => (listas[nombre] = listas[nombre]||[]).push({i,dx,dz,y,esc,giro,tinte});
  for (let i=0;i<TOTAL;i++) {
    const t=tiles[i], v=0.9+al()*0.16;
    if (t==='agua') { poner('hex_water',i,0,0,0,1,0,[1,1,1]); if (al()<0.04) poner(al()<0.5?'waterlily_A':'waterplant_A',i,al()-0.5,al()-0.5,-0.2,1,al()*6,[1,1,1]); continue; }
    poner('hex_grass',i,0,0,0,1,0, t==='bosque'?[v*0.6,v*0.76,v*0.66]:[v*0.74,v*0.84,v*0.74]);
    if (t==='bosque') poner(['trees_A_large','trees_B_large','trees_A_medium'][(al()*3)|0],i,0,0,0,0.95+al()*0.25,((al()*6)|0)*Math.PI/3,[1,1,1]);
    else if (t==='monte') poner(['mountain_A_grass_trees','mountain_B_grass','mountain_C'][(al()*3)|0],i,0,0,0,1+al()*0.35,((al()*6)|0)*Math.PI/3,[1,1,1]);
    else if (t==='piedra'||t==='oro'||t==='hierro') { const tn = t==='oro'?[2.6,1.9,0.35]:t==='hierro'?[1.25,0.62,0.45]:[1,1,1];
      ['rock_single_A','rock_single_B','rock_single_D'].forEach((n,k)=>poner(n,i,Math.cos(k*2.1)*0.45,Math.sin(k*2.1)*0.45,0,1.5+al()*0.6,al()*6,tn)); }
    else if (al()<0.035) poner(al()<0.5?'tree_single_A':'tree_single_B',i,al()-0.5,al()-0.5,0,0.8+al()*0.4,al()*6,[1,1,1]);
  }
  for (const [n,l] of Object.entries(listas)) {
    if (!geo[n]) continue;
    const m = new THREE.InstancedMesh(geo[n], material, l.length); m.receiveShadow=true; m.castShadow = !n.startsWith('hex_'); m.frustumCulled=false;
    l.forEach((o,k) => ranura[o.i].push({m:n, k, ...o}));
    inst[n]=m; grupoMapa.add(m);
  }
  // Mar alrededor del mapa
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(900,900), new THREE.MeshStandardMaterial({color:0x2f7fb0, roughness:0.35, metalness:0.1}));
  mar.rotation.x=-Math.PI/2; mar.position.set(COLS, -0.45, FILAS*0.866); grupoMapa.add(mar);
  nubes = Array.from({length:14},(_,k)=>{ const n=malla(k%2?'cloud_big':'cloud_small', 0.8+Math.random()*0.8); n.castShadow=false; n.material = n.material.clone(); n.material.transparent=true; n.material.opacity=0.3; n.material.depthWrite=false; n.position.set(Math.random()*COLS*2, 17+Math.random()*4, Math.random()*FILAS*1.73); grupoMapa.add(n); return n; });
  nieblaSucia = true;
  for (let i=0;i<TOTAL;i++) pintarCelda(i);
}
let nubes = [];
// Lo no explorado se ve oscuro y sin detalle; los edificios ocultan la decoración de su casilla
function pintarCelda(i) {
  const [x,z]=pos(i), visible=visto[i], tapada=ocupado.has(i);
  for (const o of ranura[i]) {
    const base = o.m.startsWith('hex_'), m=inst[o.m]; if (!m) continue;
    const esc = base ? 1 : (visible && !tapada ? o.esc : 0);
    M4.compose(V.set(x+o.dx, o.y, z+o.dz), Q.setFromAxisAngle(Y,o.giro), E.setScalar(esc)); m.setMatrixAt(o.k, M4);
    const f = !visible ? 0.13 : ve[i] ? 1 : 0.62; m.setColorAt(o.k, color.setRGB(o.tinte[0]*f, o.tinte[1]*f, o.tinte[2]*f));
    m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true;
  }
}
function actualizarNiebla() {
  const antes = ve; ve = new Uint8Array(TOTAL);
  const mira = (i, radio) => { const [x,z]=pos(i); const r=Math.ceil(radio/1.6); const c=i%COLS, f=(i/COLS)|0;
    for (let b=f-r;b<=f+r;b++) for (let a=c-r;a<=c+r;a++) { if (a<0||b<0||a>=COLS||b>=FILAS) continue; const j=idx(a,b), [p,q]=pos(j); if ((p-x)**2+(q-z)**2 <= radio*radio) ve[j]=1; } };
  for (const e of edificios) if (e.equipo===0) mira(e.i, e.tipo==='castillo'?17:e.tipo==='torre'?14:9);
  for (const u of unidades) if (u.equipo===0 && u.vida>0) mira(u.celda, UNIDADES[u.tipo].vista+2);
  let cambios=0;
  for (let i=0;i<TOTAL;i++) { const nuevo = ve[i] && !visto[i]; if (nuevo) visto[i]=1; if (nieblaSucia || nuevo || ve[i]!==antes[i]) { pintarCelda(i); cambios++; } }
  nieblaSucia=false; if (cambios) miniSucio=true;
}

// ============================ EDIFICIOS ============================
const eq = e => S.equipos[e];
const nivelVida = equipo => eq(equipo).mejoras.includes('murosaltos') ? 1.25 : 1;
function puedePagar(equipo, coste) { return Object.entries(coste).every(([k,v]) => eq(equipo).res[k] >= v); }
function pagar(equipo, coste) { if (!puedePagar(equipo,coste)) return false; for (const [k,v] of Object.entries(coste)) eq(equipo).res[k]-=v; return true; }
const falta = coste => Object.entries(coste).filter(([k,v])=>eq(0).res[k]<v).map(([k,v])=>`${Math.ceil(v-eq(0).res[k])} ${ICO[k]} ${k}`).join(', ');
const costeTexto = c => Object.entries(c).map(([k,v])=>v+' '+ICO[k]).join(' ');
const castilloDe = e => edificios.find(b => b.equipo===e && b.tipo==='castillo' && b.listo);
function porQueNo(equipo, tipo, i) {
  const d=EDIFICIOS[tipo];
  if (eq(equipo).era < d.era) return `Requiere la era ${ERAS[d.era]}`;
  if (d.requiere && !edificios.some(b=>b.equipo===equipo&&b.tipo===d.requiere&&b.listo)) return `Primero construye: ${EDIFICIOS[d.requiere].n}`;
  if (i===undefined) return '';
  if (tiles[i]!=='pasto' || ocupado.has(i)) return 'Elige una casilla de pasto libre';
  if (!edificios.some(b => b.equipo===equipo && (b.tipo==='castillo'||b.tipo==='torre') && dist(b.i,i) <= (b.tipo==='castillo'?19:11))) return 'Está fuera de tu territorio (una torre lo amplía)';
  if (d.junto && !anillo(i,2).some(j=>d.junto.includes(tiles[j]))) return `Debe estar junto a: ${d.junto.join(', ')}`;
  return '';
}
function crearEdificio(tipo, equipo, i, listo=false, datos={}) {
  const d=EDIFICIOS[tipo], e={id:idSig++, tipo, equipo, i, listo, avance:listo?1:0, vida:0, cola:[], reloj:0, giro:0, ...datos};
  e.max = d.vida*nivelVida(equipo); if (!datos.vida) e.vida = listo ? e.max : e.max*0.15;
  if (tipo==='mina' && !e.produce) { const j = anillo(i,2).find(j=>['oro','hierro','piedra'].includes(tiles[j])); e.produce = j===undefined?'piedra':tiles[j]; }
  if (d.produce) e.produce = d.produce;
  edificios.push(e); ocupado.set(i,e); pintarCelda(i); vestir(e);
  return e;
}
function vestir(e) {
  const d=EDIFICIOS[e.tipo], [x,z]=pos(e.i), col=EQUIPOS[e.equipo].color;
  const g = new THREE.Group(); g.position.set(x,0,z);
  const nombre = e.tipo==='muralla' ? 'wall_straight' : `${d.modelo}_${col}`;
  const cuerpo = malla(nombre, d.escala||1); g.add(cuerpo); e.cuerpo=cuerpo;
  const extra = (n,a,b,esc=1,giro=0,y=0) => { const m=malla(n,esc); m.position.set(a,y,b); m.rotation.y=giro; g.add(m); return m; };
  if (e.tipo==='granja') for (let k=0;k<6;k++) { const a=k*Math.PI/3; extra('building_grain', Math.cos(a)*0.75, Math.sin(a)*0.75, 0.42, a); }
  if (e.tipo==='castillo') { extra(`flag_${col}`, 1.05, 0.55, 1.6); extra('barrel',-0.9,0.8,1.3); }
  if (e.tipo==='cuartel') { extra('tent',-0.85,0.65,0.8,0.6); extra('weaponrack',0.85,0.75,1.4,-0.5); }
  if (e.tipo==='arqueria') { extra('target',0.9,0.8,1.3,-0.6); extra('target',0.45,1.0,1.3,-0.3); }
  if (e.tipo==='herreria') { extra('weaponrack',-0.85,0.7,1.3,0.6); extra('crate_A_big',0.9,0.6,1.1); extra('barrel',0.8,0.95,1.2);
    const fuego=new THREE.PointLight(0xff7a20, 6, 4); fuego.position.set(0.2,0.5,0.9); g.add(fuego); e.fuego=fuego; }
  if (e.tipo==='establo') { for (let k=-1;k<=1;k++) extra('fence_wood_straight', k*0.62, 1.0, 0.32); const c=caballo(0x7a4a26); c.position.set(-0.75,0,0.55); c.rotation.y=1.2; g.add(c); extra('sack',0.85,0.65,1.3); }
  if (e.tipo==='aserradero') { extra('resource_lumber',0.8,0.85,1.3,0.4); extra('wheelbarrow',-0.85,0.8,1.2,1); }
  if (e.tipo==='mina') { extra('wheelbarrow',0.8,0.9,1.2,-0.8); extra('resource_stone',-0.8,0.9,1.3); }
  if (e.tipo==='muralla') { const lado = vecinos(e.i).find(j=>['muralla','torre'].includes(ocupado.get(j)?.tipo)); if (lado!==undefined) { const [a,b]=pos(lado); g.rotation.y = -Math.atan2(b-z, a-x); }
    else g.rotation.y = e.giro; cuerpo.scale.set(1.05,1.1,1); }
  e.andamio = extra('building_scaffolding',0,0,0.8); e.tierra = extra('building_dirt',0,0,0.9); e.tierra.castShadow=false;
  e.grupo=g; escena.add(g); avanceVisual(e);
  if (e.tipo==='muralla') for (const j of vecinos(e.i)) { const o=ocupado.get(j); if (o && o!==e && o.tipo==='muralla') { const [a,b]=pos(e.i), [c,f]=pos(j); o.grupo.rotation.y=-Math.atan2(f-b, c-a); } }
}
function avanceVisual(e) {
  const obra = !e.listo;
  e.andamio.visible = e.tierra.visible = obra;
  const d=EDIFICIOS[e.tipo], esc=d.escala||1;
  if (e.tipo!=='muralla') e.cuerpo.scale.set(esc, obra ? esc*Math.max(0.06,e.avance) : esc, esc);
}
function destruir(e) {
  if (e.muerto) return; e.muerto=true;
  escena.remove(e.grupo); edificios.splice(edificios.indexOf(e),1); ocupado.delete(e.i);
  const [x,z]=pos(e.i), r=malla('building_destroyed'); r.position.set(x,0,z); escena.add(r); setTimeout(()=>{ escena.remove(r); }, 25000);
  for (let k=0;k<40;k++) chispa(x,0.6,z, k%2?0xff8a2a:0x6b6258, 2.5, 1.4);
  pintarCelda(e.i); sfx.derrumbe();
  seleccion = seleccion.filter(s=>s!==e);
  if (e.equipo===0) avisa(`Perdiste: ${EDIFICIOS[e.tipo].n}`);
  if (e.tipo==='castillo' && !edificios.some(b=>b.equipo===e.equipo&&b.tipo==='castillo')) {
    eq(e.equipo).vivo=false;
    unidades.filter(u=>u.equipo===e.equipo).forEach(u=>dano(u, 9999));
    if (e.equipo===0) fin('💀 Tu castillo cayó'); else { avisa(`🏆 Cayó el reino de ${EQUIPOS[e.equipo].nombre}`); if (!S.equipos.slice(1).some(t=>t.vivo)) fin('👑 ¡Ganaste! El mundo es tuyo'); }
  }
  miniSucio=true;
}

// ============================ UNIDADES ============================
const APARIENCIA = {
  aldeano:  {m:['Barbarian','Rogue'], ocultar:/Offhand|Shield|2H_|Mug|Crossbow|Knife|Throwable|Cape/},
  espada:   {m:['Knight'], ocultar:/Offhand|2H_|Badge|Rectangle|Spike/},
  arquero:  {m:['Rogue_Hooded'], ocultar:/Knife|1H_Crossbow|Throwable/},
  caballero:{m:['Knight'], ocultar:/Offhand|2H_|Round|Rectangle|Spike/}
};
const matEquipo = {};
function tinte(mat, equipo) { const k=mat.uuid+equipo; if (!matEquipo[k]) { const m=mat.clone(); m.color.set(EQUIPOS[equipo].hex); matEquipo[k]=m; } return matEquipo[k]; }
const aro = new THREE.RingGeometry(0.26,0.34,20).rotateX(-Math.PI/2);
const aroSel = new THREE.RingGeometry(0.4,0.5,24).rotateX(-Math.PI/2);
const matAro = EQUIPOS.map(t=>new THREE.MeshBasicMaterial({color:t.hex}));
const matSel = new THREE.MeshBasicMaterial({color:0xffffff});
const cajas = {}; const caja = (x,y,z) => cajas[[x,y,z]] = cajas[[x,y,z]] || new THREE.BoxGeometry(x,y,z);
const pintura = {}; const mate = c => pintura[c] = pintura[c] || new THREE.MeshStandardMaterial({color:c, roughness:0.85});
function pieza(g, geom, c, x, y, z) { const m=new THREE.Mesh(geom, mate(c)); m.position.set(x,y,z); m.castShadow=true; g.add(m); return m; }
// Caballo articulado (cuerpo, cuello, cabeza, crin, cola y cuatro patas con rodilla)
function caballo(pelaje, montura) {
  const g=new THREE.Group(); g.patas=[];
  const cuerpo=pieza(g, new THREE.CapsuleGeometry(0.16,0.36,4,10), pelaje, 0,0.46,0); cuerpo.rotation.x=Math.PI/2;
  const cuello=pieza(g, caja(0.13,0.34,0.15), pelaje, 0,0.66,0.3); cuello.rotation.x=0.55;
  pieza(g, caja(0.13,0.13,0.27), pelaje, 0,0.82,0.46).rotation.x=0.35;
  const crin=pieza(g, caja(0.05,0.34,0.06), 0x241710, 0,0.71,0.23); crin.rotation.x=0.55;
  [-0.045,0.045].forEach(x=>pieza(g, caja(0.03,0.08,0.03), pelaje, x,0.93,0.4));
  g.cola = pieza(g, caja(0.06,0.3,0.06), 0x241710, 0,0.4,-0.4); g.cola.rotation.x=0.5;
  [[-0.1,0.22],[0.1,0.22],[-0.1,-0.22],[0.1,-0.22]].forEach(([x,z])=>{ const p=new THREE.Group(); p.position.set(x,0.42,z); pieza(p, caja(0.07,0.24,0.08), pelaje, 0,-0.11,0); const b=new THREE.Group(); b.position.y=-0.22; pieza(b, caja(0.055,0.2,0.065), pelaje, 0,-0.09,0); pieza(b, caja(0.075,0.05,0.09), 0x1a1210, 0,-0.19,0.01); p.add(b); p.rodilla=b; g.add(p); g.patas.push(p); });
  if (montura) { pieza(g, caja(0.36,0.06,0.3), montura, 0,0.62,-0.02); pieza(g, caja(0.37,0.16,0.04), montura, 0,0.54,0.12); }
  return g;
}
function catapultaModelo(c) {
  const g=new THREE.Group(); pieza(g, caja(0.62,0.12,0.95), 0x6d4523, 0,0.24,0); [-0.3,0.3].forEach(x=>pieza(g, caja(0.07,0.4,0.09), 0x8a5a30, x,0.46,0.05)); pieza(g, caja(0.66,0.07,0.07), 0x4a2f18, 0,0.62,0.05);
  g.ruedas=[[-0.37,0.3],[0.37,0.3],[-0.37,-0.3],[0.37,-0.3]].map(([x,z])=>{ const r=pieza(g, new THREE.CylinderGeometry(0.17,0.17,0.07,10).rotateZ(Math.PI/2), 0x3c2714, x,0.17,z); pieza(r, caja(0.08,0.3,0.04), 0x9a7040, 0,0,0); return r; });
  const brazo=new THREE.Group(); brazo.position.set(0,0.6,0.05); pieza(brazo, caja(0.08,0.08,0.95), 0x8a5a30, 0,0,-0.28); pieza(brazo, caja(0.22,0.08,0.22), 0x4a2f18, 0,0.03,-0.75); pieza(brazo, new THREE.IcosahedronGeometry(0.1), 0x8d8a85, 0,0.13,-0.75); g.add(brazo); g.brazo=brazo;
  pieza(g, caja(0.04,0.3,0.04), 0x4a2f18, 0.28,0.5,0.42); pieza(g, caja(0.22,0.13,0.02), c, 0.38,0.6,0.42);
  return g;
}
function monigote(nombre, tipo, equipo, sentado) {
  const gl=personajes[nombre], o=clonarEsqueleto(gl.scene);
  o.traverse(n => { if (n.isMesh||n.isSkinnedMesh) { n.castShadow=true; n.frustumCulled=false;
    if (APARIENCIA[tipo].ocultar.test(n.name)) n.visible=false;
    else if (/Cape|Shield|Helmet|Hat/.test(n.name)) n.material=tinte(n.material, equipo); } });
  o.scale.setScalar(0.34);
  const mixer=new THREE.AnimationMixer(o), acciones={};
  for (const a of gl.animations) acciones[a.name]=mixer.clipAction(a);
  return {o, mixer, acciones};
}
function crearUnidad(tipo, equipo, x, z, datos={}) {
  const d=UNIDADES[tipo];
  const u={id:idSig++, tipo, equipo, x, z, giro:0, camino:null, destino:null, obj:null, orden:null, fase:'', t:0, cd:0, carga:null, oficio:null, anim:'', celda:celdaEn(x,z), ...datos};
  u.max = d.vida * (tipo!=='aldeano' && eq(equipo).mejoras.includes('armaduras') ? 1.25 : 1); if (u.vida===undefined) u.vida=u.max;
  const g=new THREE.Group();
  if (tipo==='catapulta') { u.maquina=catapultaModelo(EQUIPOS[equipo].hex); g.add(u.maquina); }
  else {
    const nombre = APARIENCIA[tipo].m[u.id % APARIENCIA[tipo].m.length];
    Object.assign(u, monigote(nombre, tipo, equipo));
    if (tipo==='caballero') { u.montado=caballo([0x7a4a26,0x2f2722,0xd8cfc0,0x9a6b3f][u.id%4], EQUIPOS[equipo].hex); g.add(u.montado); u.o.position.set(0,0.34,-0.02); }
    g.add(u.o);
  }
  const a=new THREE.Mesh(aro, matAro[equipo]); a.position.y=0.03; if (tipo==='caballero'||tipo==='catapulta') a.scale.setScalar(1.6); g.add(a);
  u.marca=new THREE.Mesh(aroSel, matSel); u.marca.position.y=0.04; u.marca.visible=false; g.add(u.marca);
  g.position.set(x,0,z); u.grupo=g; escena.add(g); unidades.push(u); animar(u, 'Idle');
  return u;
}
function animar(u, nombre, ritmo=1) {
  if (!u.acciones) return;
  if (u.tipo==='caballero' && nombre!=='Death_A') nombre = /Attack/.test(nombre) ? nombre : 'Sit_Chair_Idle';
  const a=u.acciones[nombre] || u.acciones.Idle; if (!a) return;
  a.timeScale=ritmo;
  if (u.anim===nombre) return;
  const antes=u.acciones[u.anim]; u.anim=nombre; a.reset(); a.enabled=true;
  if (nombre==='Death_A') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished=true; }
  a.fadeIn(0.18).play(); if (antes && antes!==a) antes.fadeOut(0.18);
}
function quitar(u) { escena.remove(u.grupo); const k=unidades.indexOf(u); if (k>=0) unidades.splice(k,1); seleccion=seleccion.filter(s=>s!==u); }

// ============================ CAMINOS (A*) ============================
const puerta = (i, equipo) => { const e=ocupado.get(i); return equipo!==undefined && e?.tipo==='muralla' && e.equipo===equipo; };
const libre = (i, equipo) => tiles[i]!=='agua' && tiles[i]!=='monte' && (!ocupado.has(i) || puerta(i,equipo));
function buscarCamino(a, b, equipo) {
  if (a<0||b<0) return null; if (a===b) return [];
  const de=new Map([[a,-1]]), g=new Map([[a,0]]), pila=[[0,a]];
  const meter=(p,n)=>{ pila.push([p,n]); let k=pila.length-1; while (k>0) { const m=(k-1)>>1; if (pila[m][0]<=pila[k][0]) break; [pila[m],pila[k]]=[pila[k],pila[m]]; k=m; } };
  const sacar=()=>{ const s=pila[0], u=pila.pop(); if (pila.length) { pila[0]=u; let k=0; for(;;) { let h=2*k+1; if (h>=pila.length) break; if (h+1<pila.length && pila[h+1][0]<pila[h][0]) h++; if (pila[k][0]<=pila[h][0]) break; [pila[k],pila[h]]=[pila[h],pila[k]]; k=h; } } return s; };
  let cerca=a, dc=dist(a,b), vueltas=0;
  while (pila.length && vueltas++ < 3500) {
    const x=sacar()[1];
    if (x===b) { cerca=b; break; }
    const h=dist(x,b); if (h<dc) { dc=h; cerca=x; }
    for (const v of vecinos(x)) {
      if (!libre(v,equipo) && v!==b) continue;
      const c=g.get(x) + (tiles[v]==='bosque'?2.8:2);
      if (c < (g.get(v) ?? 1e9)) { g.set(v,c); de.set(v,x); meter(c+dist(v,b), v); }
    }
  }
  const camino=[]; for (let x=cerca; x!==a; x=de.get(x)) camino.push(x);
  return camino.reverse();
}
function ir(u, x, z) {
  const fin=celdaEn(x,z); if (fin<0) return;
  const c=buscarCamino(u.celda, fin, u.equipo); if (!c) return;
  u.camino=c.map(i=>pos(i));
  if (libre(fin,u.equipo) && (!c.length || c[c.length-1]===fin)) { if (u.camino.length) u.camino[u.camino.length-1]=[x,z]; else u.camino=[[x,z]]; }
  else if (ocupado.has(fin) && !puerta(fin,u.equipo) && u.camino.length) { const [a,b]=pos(fin), p=u.camino.length>1?u.camino[u.camino.length-2]:[u.x,u.z], l=Math.hypot(p[0]-a,p[1]-b)||1; u.camino[u.camino.length-1]=[a+(p[0]-a)/l*1.15, b+(p[1]-b)/l*1.15]; }
}
function empujar(u, dx, dz) { const i=celdaEn(u.x+dx,u.z+dz); if (i>=0 && libre(i,u.equipo)) { u.x+=dx; u.z+=dz; u.celda=i; } }
function andar(u, dt) {
  if (!u.camino || !u.camino.length) return false;
  const [x,z]=u.camino[0], dx=x-u.x, dz=z-u.z, d=Math.hypot(dx,dz);
  const paso=UNIDADES[u.tipo].vel * (tiles[u.celda]==='bosque'?0.75:1) * dt;
  if (d<=paso) { u.x=x; u.z=z; u.camino.shift(); } else { u.x+=dx/d*paso; u.z+=dz/d*paso; u.giro=Math.atan2(dx,dz); }
  u.celda=celdaEn(u.x,u.z);
  return true;
}

// ============================ ALDEANOS ============================
function empleo(equipo) {
  // Primero las obras pendientes, luego los edificios de producción con lugar libre
  const mios=unidades.filter(u=>u.tipo==='aldeano'&&u.equipo===equipo&&u.vida>0);
  const obras=edificios.filter(e=>e.equipo===equipo&&!e.listo);
  const cuantos=id=>mios.filter(u=>u.oficio===id).length;
  for (const e of obras) { let n=cuantos(e.id); while (n < (e.tipo==='muralla'?1:2)) {
    const c = mios.filter(u=>!u.oficio && !u.orden).sort((a,b)=>dist(a.celda,e.i)-dist(b.celda,e.i))[0] || mios.filter(u=>{ const t=edificios.find(x=>x.id===u.oficio); return t&&t.listo; })[0];
    if (!c) break; c.oficio=e.id; c.fase=''; c.camino=null; n++; } }
  for (const e of edificios.filter(e=>e.equipo===equipo&&e.listo&&EDIFICIOS[e.tipo].obreros)) {
    let n=cuantos(e.id); while (n<EDIFICIOS[e.tipo].obreros) { const c=mios.find(u=>!u.oficio&&!u.orden); if (!c) return; c.oficio=e.id; c.fase=''; n++; } }
}
const RECURSO_EN = {comida:null, madera:'bosque', piedra:'piedra', oro:'oro', hierro:'hierro'};
function trabajar(u, dt) {
  const e=edificios.find(x=>x.id===u.oficio);
  if (!e) { u.oficio=null; u.fase=''; return false; }
  const [ex,ez]=pos(e.i);
  if (!e.listo) {                                               // construir
    const d=Math.hypot(ex-u.x, ez-u.z);
    if (d>1.7) { if (!u.camino?.length) ir(u,ex,ez); const m=andar(u,dt); animar(u, m?'Running_A':'Idle'); if (!m) u.camino=null; }
    else { u.camino=null; u.giro=Math.atan2(ex-u.x, ez-u.z); animar(u,'1H_Melee_Attack_Chop',0.8);
      e.avance=Math.min(1, e.avance + dt/EDIFICIOS[e.tipo].t/1.6); e.vida=Math.min(e.max, e.vida + e.max*0.85*dt/EDIFICIOS[e.tipo].t/1.6);
      u.t+=dt; if (u.t>0.8) { u.t=0; for (let k=0;k<5;k++) chispa(ex+(Math.random()-0.5),0.3,ez+(Math.random()-0.5), 0xcdb58c, 0.8, 0.8); if (e.equipo===0) sfx.martillo(u.x,u.z); }
      if (e.avance>=1) { e.listo=true; e.vida=e.max; if (e.equipo===0) { avisa(`${EDIFICIOS[e.tipo].n} terminado`); sfx.listo(); flota(ex,2,ez,'✅'); }
        unidades.filter(x=>x.oficio===e.id).forEach(x=>{ x.oficio=null; x.fase=''; }); }
      avanceVisual(e); }
    return true;
  }
  if (!EDIFICIOS[e.tipo].obreros) { u.oficio=null; return false; }
  if (!u.fase) {                                                // escoger dónde trabajar
    let lugares;
    if (e.produce==='comida') lugares=vecinos(e.i).filter(j=>libre(j));
    else lugares=anillo(e.i,3).filter(j=>tiles[j]===RECURSO_EN[e.produce]).sort((a,b)=>dist(a,e.i)-dist(b,e.i)).slice(0,5);
    if (!lugares.length) { u.oficio=null; return false; }
    const j=uno(lugares), [a,b]=pos(j); u.meta=[a+(Math.random()-0.5)*0.9, b+(Math.random()-0.5)*0.9]; u.fase='ir'; ir(u,...u.meta);
  }
  if (u.fase==='ir') { const m=andar(u,dt); animar(u, m?'Walking_A':'Idle'); if (!m) { u.fase='labor'; u.t=0; } }
  else if (u.fase==='labor') {
    animar(u, e.produce==='comida'?'PickUp':'1H_Melee_Attack_Chop', 0.75); u.t+=dt;
    if (e.produce!=='comida' && Math.random()<dt*2.5) chispa(u.x+Math.sin(u.giro)*0.3, 0.35, u.z+Math.cos(u.giro)*0.3, e.produce==='madera'?0xa9743c:e.produce==='oro'?0xffd23f:0xb9b9b9, 1, 0.5);
    if (u.t>4) { u.fase='volver'; u.camino=null; ir(u,ex,ez); }
  } else if (u.fase==='volver') {
    const m=andar(u,dt); animar(u, m?'Walking_A':'Idle');
    if (!m || Math.hypot(ex-u.x,ez-u.z)<1.35) {
      const base = {comida:9, madera:8, piedra:6, oro:5, hierro:5}[e.produce];
      const n = base * (eq(u.equipo).mejoras.includes('herramientas')?1.3:1) * (u.equipo ? DIFS[S.dif].extra : 1);
      eq(u.equipo).res[e.produce]+=n; if (u.equipo===0) flota(ex,1.8,ez, `+${Math.round(n)} ${ICO[e.produce]}`);
      u.fase=''; u.camino=null;
    }
  }
  return true;
}

// ============================ COMBATE ============================
const vivoObj = o => o && (o.cuerpo ? !o.muerto : o.vida>0);
const dondeEsta = o => o.cuerpo ? pos(o.i) : [o.x,o.z];
function dano(o, n) {
  if (!vivoObj(o)) return;
  o.vida-=n; o.herido=3;
  if (o.cuerpo) { if (o.vida<=0) destruir(o); return; }
  if (o.vida<=0) { o.vida=0; o.muriendo=2.4; o.camino=null; o.marca.visible=false; animar(o,'Death_A'); if (o.maquina) o.maquina.rotation.z=0.5; seleccion=seleccion.filter(s=>s!==o); }
}
function potencia(a, o) {
  const d=UNIDADES[a.tipo]; let n=d.dano;
  const m=eq(a.equipo).mejoras;
  if (m.includes('espadas') && (a.tipo==='espada'||a.tipo==='caballero')) n*=1.25;
  if (m.includes('flechas') && a.tipo==='arquero') n*=1.3;
  if (o.cuerpo) n*= d.edificios || (a.tipo==='arquero'?0.35:0.8); else n*= d.fuerte?.[o.tipo] || (a.tipo==='catapulta'?0.6:1);
  return n;
}
const geoFlecha = new THREE.CylinderGeometry(0.015,0.015,0.42,4).rotateX(Math.PI/2);
function disparar(x,y,z, obj, n, piedra) {
  const m = piedra ? malla('projectile_catapult',1.1) : new THREE.Mesh(geoFlecha, mate(0xf4ead0));
  const [a,b]=dondeEsta(obj);
  proyectiles.push({m, x,y,z, a:a+(piedra?0:(Math.random()-0.5)*0.2), b, obj, n, t:0, dur:Math.max(0.25, Math.hypot(a-x,b-z)/(piedra?7:13)), arco:piedra?3.5:0.8, piedra});
  escena.add(m);
}
function buscarEnemigo(u, radio) {
  let mejor=null, d=radio;
  for (const o of unidades) if (o.equipo!==u.equipo && o.vida>0) { const k=Math.hypot(o.x-u.x,o.z-u.z); if (k<d) { d=k; mejor=o; } }
  if (u.tipo==='catapulta' || !mejor) for (const e of edificios) if (e.equipo!==u.equipo) { const [a,b]=pos(e.i), k=Math.hypot(a-u.x,b-u.z)+(e.tipo==='muralla'?3:0); if (k<d) { d=k; mejor=e; } }
  return mejor;
}
function pelear(u, dt) {
  const d=UNIDADES[u.tipo], [a,b]=dondeEsta(u.obj), lejos=Math.hypot(a-u.x,b-u.z), alcance=d.alcance + (u.obj.cuerpo?1.05:0);
  u.cd-=dt;
  if (lejos>alcance) {
    u.t-=dt; if (!u.camino?.length || u.t<=0) { u.t=1; ir(u,a,b); }
    const avanza=andar(u,dt); animar(u, avanza?'Running_A':'Idle');
    if (!avanza && u.obj.tipo!=='muralla') { const m=edificios.find(e=>e.tipo==='muralla'&&e.equipo!==u.equipo&&dist(e.i,u.celda)<5); if (m) u.obj=m; }
    return;
  }
  u.camino=null; u.giro=Math.atan2(a-u.x,b-u.z);
  const atq = u.tipo==='arquero'?'2H_Ranged_Shoot':'1H_Melee_Attack_Slice_Diagonal';
  if (u.cd<=0) {
    u.cd=d.cad; u.golpe=0.5;
    if (u.acciones) { u.anim=''; animar(u, atq, 1.2); }
    if (u.tipo==='arquero') { disparar(u.x,0.6,u.z,u.obj,potencia(u,u.obj)); sfx.flecha(u.x,u.z); }
    else if (u.tipo==='catapulta') { disparar(u.x,1,u.z,u.obj,potencia(u,u.obj),true); u.golpe=0.8; sfx.derrumbe(u.x,u.z); }
    else { dano(u.obj, potencia(u,u.obj)); chispa(a+(u.x-a)*0.3,0.55,b+(u.z-b)*0.3, 0xffe9a0, 1.4, 0.35); sfx.choque(u.x,u.z); }
  }
}
function pensarUnidad(u, dt) {
  if (u.vida<=0) { u.muriendo-=dt; if (u.muriendo<=0) quitar(u); return; }
  u.golpe=Math.max(0,(u.golpe||0)-dt);
  if (u.obj && !vivoObj(u.obj)) { u.obj=null; u.camino=null; }
  const d=UNIDADES[u.tipo];
  if (u.orden?.tipo==='ir') {                                   // orden del jugador: obedecer antes de pelear
    const m=andar(u,dt); animar(u, m?'Running_A':'Idle'); if (!m) u.orden=null; return;
  }
  if (!u.obj && u.tipo!=='aldeano') { u.busca=(u.busca||0)-dt; if (u.busca<=0) { u.busca=0.5+Math.random()*0.3; u.obj=buscarEnemigo(u, u.orden?.tipo==='atacar'?d.vista+1:d.vista); } }
  if (u.obj) { pelear(u,dt); return; }
  if (u.orden?.tipo==='atacar') { if (!u.camino?.length) { if (Math.hypot(u.orden.x-u.x,u.orden.z-u.z)<2) u.orden=null; else ir(u,u.orden.x,u.orden.z); } animar(u, andar(u,dt)?'Running_A':'Idle'); return; }
  if (u.tipo==='aldeano' && u.oficio && trabajar(u,dt)) return;
  const m=andar(u,dt);
  if (!m && u.tipo==='aldeano') { u.ocio=(u.ocio||0)-dt; if (u.ocio<=0) { u.ocio=4+Math.random()*7; const c=castilloDe(u.equipo); if (c) { const j=uno(anillo(c.i,2).filter(j=>libre(j))); if (j!==undefined) ir(u,...pos(j)); } } }
  animar(u, m?'Walking_A':'Idle');
}
function moverModelo(u, dt, t) {
  const g=u.grupo; g.position.set(u.x,0,u.z);
  let dif=u.giro-g.rotation.y; dif=Math.atan2(Math.sin(dif),Math.cos(dif)); g.rotation.y+=dif*Math.min(1,dt*10);
  const anda = u.camino?.length>0;
  if (u.montado) { u.montado.patas.forEach((p,k)=>{ const f=t*11+[0,Math.PI,Math.PI,0][k]; p.rotation.x=anda?Math.sin(f)*0.65:0; p.rodilla.rotation.x=anda?Math.max(0,Math.cos(f))*0.9:0; });
    const bote=anda?Math.abs(Math.sin(t*11))*0.07:0; u.montado.position.y=bote; u.o.position.y=0.34+bote; u.montado.cola.rotation.x=0.5+Math.sin(t*5+u.id)*0.2; u.montado.rotation.x=u.golpe>0?-u.golpe*0.35:0; }
  if (u.maquina) { if (anda) u.maquina.ruedas.forEach(r=>r.rotation.x+=dt*6); u.maquina.brazo.rotation.x = u.golpe>0 ? (u.golpe>0.45?(0.8-u.golpe)*4.4:u.golpe*3.4) : 0; }
  g.visible = u.equipo===0 || !!ve[u.celda];
  if (g.visible && u.mixer) u.mixer.update(dt);
}

// ============================ EDIFICIOS: producción, torres, iglesia ============================
const poblacion = e => unidades.filter(u=>u.equipo===e&&u.vida>0).length + edificios.filter(b=>b.equipo===e).reduce((n,b)=>n+b.cola.filter(c=>UNIDADES[c]).length,0);
const tope = e => Math.min(120, edificios.filter(b=>b.equipo===e&&b.listo).reduce((n,b)=>n+(EDIFICIOS[b.tipo].pob||0),0));
function encargar(e, que) {
  if (!e.listo) return 'El edificio sigue en obra';
  if (e.cola.length>=5) return 'La fila está llena';
  if (que==='era') { const n=eq(e.equipo).era+1; if (e.cola.includes('era')) return 'Ya estás avanzando'; if (!pagar(e.equipo,COSTE_ERA[n])) return 'No te alcanza'; e.cola.push('era'); return ''; }
  const coste = (UNIDADES[que]||MEJORAS[que]).coste;
  if (UNIDADES[que] && poblacion(e.equipo)>=tope(e.equipo)) return 'Población al tope: construye casas';
  if (MEJORAS[que] && edificios.some(b=>b.equipo===e.equipo&&b.cola.includes(que))) return 'Ya está en camino';
  if (!pagar(e.equipo,coste)) return 'No te alcanza';
  e.cola.push(que); return '';
}
const duracion = que => que==='era' ? 40 : UNIDADES[que] ? UNIDADES[que].t : 30;
function pensarEdificio(e, dt) {
  e.herido=Math.max(0,(e.herido||0)-dt);
  const d=EDIFICIOS[e.tipo], [x,z]=pos(e.i);
  if (e.vida<e.max*0.55 && e.listo && Math.random()<dt*9) chispa(x+(Math.random()-0.5)*0.8, 0.9, z+(Math.random()-0.5)*0.8, Math.random()<0.6?0xff7a1a:0x454038, 1.6, 0.9);
  if (!e.listo) return;
  if (e.cola.length) {
    e.reloj+=dt;
    const que=e.cola[0];
    if (UNIDADES[que] && Math.random()<dt*3) chispa(x+0.6,0.4,z+0.9, 0xffd77a, 0.9, 0.4);
    if (e.reloj>=duracion(que)) {
      e.cola.shift(); e.reloj=0;
      if (que==='era') { eq(e.equipo).era++; if (e.equipo===0) { avisa(`✨ Avanzaste a la era ${ERAS[eq(0).era]}`); sfx.listo(); } }
      else if (MEJORAS[que]) { eq(e.equipo).mejoras.push(que); if (e.equipo===0) { avisa(`${MEJORAS[que].n}: lista`); sfx.listo(); }
        if (que==='armaduras') unidades.filter(u=>u.equipo===e.equipo&&u.tipo!=='aldeano').forEach(u=>{ u.max*=1.25; u.vida*=1.25; });
        if (que==='murosaltos') edificios.filter(b=>b.equipo===e.equipo).forEach(b=>{ b.max*=1.25; b.vida*=1.25; }); }
      else {
        const sitio = vecinos(e.i).filter(j=>libre(j)).sort((a,b)=>pos(b)[1]-pos(a)[1])[0] ?? e.i;
        const [a,b]=pos(sitio), u=crearUnidad(que, e.equipo, a+(Math.random()-0.5)*0.8, b+(Math.random()-0.5)*0.8);
        if (e.reunion) { u.orden={tipo:'ir'}; ir(u,...e.reunion); }
        if (e.equipo===0) flota(x,2,z, UNIDADES[que].i);
      }
    }
  }
  if (d.dano || e.tipo==='castillo') {
    e.cd=(e.cd||0)-dt;
    if (e.cd<=0) { e.cd=1.4; const alc=d.alcance||8; const o=unidades.find(u=>u.equipo!==e.equipo&&u.vida>0&&Math.hypot(u.x-x,u.z-z)<alc);
      if (o) disparar(x, e.tipo==='torre'?2.3:3, z, o, (d.dano||12)*(eq(e.equipo).mejoras.includes('flechas')?1.3:1)); else e.cd=0.5; }
  }
  if (e.tipo==='mercado') eq(e.equipo).res.oro+=dt*0.5;
  if (e.tipo==='iglesia') for (const u of unidades) if (u.equipo===e.equipo&&u.vida>0&&u.vida<u.max&&Math.hypot(u.x-x,u.z-z)<6) u.vida=Math.min(u.max,u.vida+dt*5);
  // Humo en las chimeneas y chispas en la forja
  if (['casa','herreria','cuartel'].includes(e.tipo) && Math.random()<dt*(e.tipo==='herreria'?3:0.9)) chispa(x-0.25,1.45,z-0.2,0xdcdcdc,0.35,2.2,true);
  if (e.tipo==='herreria') { e.fuego.intensity=4+Math.sin(performance.now()/90)*2; if (Math.random()<dt*7) chispa(x+0.2,0.4,z+0.9, Math.random()<0.5?0xffb020:0xff5a10, 1.8, 0.5); }
}

// ============================ EFECTOS ============================
const geoChispa = new THREE.IcosahedronGeometry(0.045,0), matChispa = {};
function chispa(x,y,z,c,fuerza=1,vida=0.6,humo=false) {
  if (particulas.length>700 || !ve[celdaEn(x,z)]) return;
  const m=new THREE.Mesh(geoChispa, matChispa[c] = matChispa[c] || new THREE.MeshBasicMaterial({color:c, transparent:humo, opacity:humo?0.55:1}));
  m.position.set(x,y,z); if (humo) m.scale.setScalar(2);
  particulas.push({m, vx:(Math.random()-0.5)*fuerza*(humo?0.4:1), vy:humo?0.55:Math.random()*fuerza*1.2, vz:(Math.random()-0.5)*fuerza*(humo?0.4:1), t:vida, humo}); escena.add(m);
}
function efectos(dt) {
  for (let k=particulas.length-1;k>=0;k--) { const p=particulas[k]; p.t-=dt; if (!p.humo) p.vy-=4*dt; else p.m.scale.addScalar(dt*1.6);
    p.m.position.x+=p.vx*dt; p.m.position.y=Math.max(0.03,p.m.position.y+p.vy*dt); p.m.position.z+=p.vz*dt; if (p.t<=0) { escena.remove(p.m); particulas.splice(k,1); } }
  for (let k=proyectiles.length-1;k>=0;k--) { const p=proyectiles[k]; p.t+=dt; const f=Math.min(1,p.t/p.dur);
    const x=p.x+(p.a-p.x)*f, z=p.z+(p.b-p.z)*f, y=p.y*(1-f)+0.45*f+Math.sin(f*Math.PI)*p.arco;
    if (!p.piedra) p.m.lookAt(x+(x-p.m.position.x), y+(y-p.m.position.y), z+(z-p.m.position.z)); else p.m.rotation.x+=dt*9;
    p.m.position.set(x,y,z);
    if (f>=1) { dano(p.obj,p.n); if (p.piedra) { for (let j=0;j<25;j++) chispa(p.a,0.3,p.b, j%3?0x8d8a85:0xff8a2a, 2.6, 0.8); unidades.forEach(u=>{ if (u!==p.obj && u.vida>0 && Math.hypot(u.x-p.a,u.z-p.b)<1.2) dano(u,p.n*0.3); }); } escena.remove(p.m); proyectiles.splice(k,1); } }
}
function flota(x,y,z,texto) { if (flotantes.length<60) flotantes.push({x,y,z,texto,t:1.6}); }

// ============================ RIVALES ============================
const PLAN = ['aserradero','granja','casa','cuartel','mina','granja','casa','torre','mina','aserradero','era','arqueria','casa','herreria','mina','granja','casa','torre','establo','casa','mercado','era','taller','casa','iglesia','torre','cuartel','casa'];
function construirIA(t, tipo) {
  const c=castilloDe(t); if (!c) return false;
  if (porQueNo(t,tipo) || !puedePagar(t,EDIFICIOS[tipo].coste)) return false;
  const sitios=anillo(c.i,9).filter(i=>dist(i,c.i)>2.5 && !porQueNo(t,tipo,i) && vecinos(i).filter(j=>ocupado.has(j)).length<2);
  if (!sitios.length) return true;                                // sin lugar: se salta
  sitios.sort((a,b)=>dist(a,c.i)-dist(b,c.i));
  pagar(t,EDIFICIOS[tipo].coste); crearEdificio(tipo, t, sitios[azar(Math.min(6,sitios.length))]); return true;
}
function pensarIA(t) {
  const E=eq(t), c=castilloDe(t); if (!E.vivo || !c) return;
  const D=DIFS[S.dif];
  E.res.comida+=1.5*D.extra; E.res.madera+=1.2*D.extra; E.res.hierro+=0.25*D.extra; E.res.oro+=0.25*D.extra; E.res.piedra+=0.3*D.extra;
  const mios=unidades.filter(u=>u.equipo===t&&u.vida>0), aldeanos=mios.filter(u=>u.tipo==='aldeano').length, ejercito=mios.filter(u=>u.tipo!=='aldeano');
  if (aldeanos<14 && !c.cola.length) encargar(c,'aldeano');
  const paso=PLAN[E.paso % PLAN.length];
  if (!edificios.some(e=>e.equipo===t&&!e.listo)) {
    if (poblacion(t)>=tope(t)-2 && tope(t)<90) construirIA(t,'casa');
    else if (paso==='era') { if (E.era>=3 || !encargar(c,'era')) E.paso++; }
    else if (construirIA(t,paso) || porQueNo(t,paso)) E.paso++;
  }
  for (const e of edificios) if (e.equipo===t && e.listo && EDIFICIOS[e.tipo].entrena && !e.cola.length && ejercito.length < 8+E.ataques*5) encargar(e, EDIFICIOS[e.tipo].entrena[0]);
  if (S.tiempo>D.primero + (t-1)*140 && S.tiempo>E.proximo && ejercito.length>=5+Math.min(8,E.ataques*3)) {
    const vivos=[0,1,2,3].filter(k=>k!==t && eq(k).vivo); const blanco = (vivos.includes(0) && (Math.random()<0.45||vivos.length===1)) ? 0 : uno(vivos);
    const obj=castilloDe(blanco); if (!obj) return;
    const [x,z]=pos(obj.i);
    ejercito.forEach(u=>{ u.orden={tipo:'atacar', x, z}; u.camino=null; });
    E.proximo=S.tiempo+D.cada; E.ataques++;
    if (blanco===0) { avisa(`⚠️ ${EQUIPOS[t].nombre} marcha contra ti con ${ejercito.length} soldados`); sfx.alarma(); }
  }
}

// ============================ PARTIDA ============================
function limpiar() {
  [...unidades].forEach(quitar); edificios.forEach(e=>escena.remove(e.grupo)); edificios=[]; ocupado=new Map();
  proyectiles.forEach(p=>escena.remove(p.m)); particulas.forEach(p=>escena.remove(p.m)); proyectiles=[]; particulas=[]; flotantes=[]; seleccion=[]; colocando=null;
  visto=new Uint8Array(TOTAL); ve=new Uint8Array(TOTAL);
}
function nueva(dif) {
  limpiar();
  S={semilla:1+azar(1e9), dif, tiempo:0, fin:'', equipos:EQUIPOS.map(()=>({res:{comida:250,madera:250,piedra:100,oro:50,hierro:30}, era:1, mejoras:[], vivo:true, paso:0, proximo:0, ataques:0}))};
  generarMapa(S.semilla); crearTerreno();
  BASES.forEach((b,t)=>{
    crearEdificio('castillo',t,b,true);
    for (let k=0;k<6;k++) { const [x,z]=pos(b); crearUnidad('aldeano',t, x+Math.cos(k)*2.2, z+Math.sin(k)*2.2); }
    for (let k=0;k<2;k++) { const [x,z]=pos(b); crearUnidad('espada',t, x-1+k*2, z+3); }
  });
  [vistaCam.x, vistaCam.z]=pos(BASES[0]); vistaCam.dist=innerWidth<760?38:24; vistaCam.giro=0;
  nieblaSucia=true; actualizarNiebla(); seleccion=[]; arrancar();
  avisa('Construye con el panel de la derecha. Aserradero junto al bosque, mina junto a las rocas.');
}
function guardar() {
  if (!S || S.fin) return;
  const d={S, visto:btoa(String.fromCharCode(...visto)), edificios:edificios.map(e=>({tipo:e.tipo,equipo:e.equipo,i:e.i,listo:e.listo,avance:e.avance,vida:e.vida,cola:e.cola,reloj:e.reloj,giro:e.giro,produce:e.produce,reunion:e.reunion,id:e.id})),
    unidades:unidades.filter(u=>u.vida>0).map(u=>({tipo:u.tipo,equipo:u.equipo,x:u.x,z:u.z,vida:u.vida,oficio:u.oficio,orden:u.orden})), idSig};
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch(err) {}
}
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch(err) { return null; } }
function continuar(d) {
  limpiar(); S=d.S; visto=Uint8Array.from(atob(d.visto), c=>c.charCodeAt(0));
  generarMapa(S.semilla); crearTerreno();
  d.edificios.forEach(e=>crearEdificio(e.tipo,e.equipo,e.i,e.listo,e));
  idSig=d.idSig; d.unidades.forEach(u=>{ const n=crearUnidad(u.tipo,u.equipo,u.x,u.z,{vida:u.vida, oficio:u.oficio, orden:u.orden?.tipo==='atacar'?u.orden:null}); n.vida=u.vida; });
  [vistaCam.x, vistaCam.z]=pos((castilloDe(0)||{i:BASES[0]}).i); nieblaSucia=true; actualizarNiebla(); arrancar();
}
function arrancar() { $('menu').style.display='none'; pausa=false; miniSucio=true; refrescar(); }
function menu(titulo='') {
  pausa=true; const g=leer();
  $('menucuerpo').innerHTML = (titulo?`<h3>${titulo}</h3>`:'<p>Levanta tu ciudad, forja tu ejército y conquista los otros tres reinos.</p>')
    + (S && !S.fin ? '<button data-a="seguir"><i>▶️</i>Volver a la partida</button>' : g ? '<button data-a="continuar"><i>💾</i>Continuar partida guardada</button>' : '')
    + '<h3>Partida nueva</h3>' + Object.entries(DIFS).map(([n,v])=>`<button data-a="nueva:${n}"><i>${v.i}</i>${n}<small>${v.nota}</small></button>`).join('')
    + '<div class="t"><b>En computadora:</b> clic para elegir, arrastra para elegir varios soldados, clic derecho para mover o atacar, rueda para acercar, WASD para moverte, Q y E para girar, espacio para pausar.<br><b>En celular:</b> toca para elegir y vuelve a tocar para mover; un dedo mueve el mapa, dos acercan.</div>';
  $('menu').style.display='flex';
}
function fin(texto) { if (S.fin) return; S.fin=texto; try { localStorage.removeItem(CLAVE); } catch(err) {} setTimeout(()=>menu(texto), 1500); }

// ============================ INTERFAZ ============================
let relojAviso=0, ultimoHtml='', ultimoRec='';
function avisa(m) { const el=$('aviso'); el.textContent=m; el.style.display='block'; clearTimeout(relojAviso); relojAviso=setTimeout(()=>el.style.display='none', 3800); }
const boton = (a,i,n,sub,no='',activo=false) => `<button data-a="${a}" class="${no?'no':''}${activo?' on':''}" data-porque="${no}"><i>${i}</i><b>${n}</b><small>${sub}</small></button>`;
function panel() {
  const E=eq(0), s=seleccion[0];
  let h='';
  if (s && s.cuerpo) {
    const d=EDIFICIOS[s.tipo];
    h+=`<div class="t"><b>${d.i} ${d.n}</b> · ${EQUIPOS[s.equipo].nombre}<div class="barra"><b style="width:${Math.max(0,s.vida/s.max*100)}%"></b></div>❤️ ${Math.ceil(s.vida)} / ${Math.round(s.max)}${s.listo?'':` · obra ${Math.round(s.avance*100)}%`}
      ${d.obreros&&s.listo?`<br>Saca ${ICO[s.produce]} ${s.produce} · ${unidades.filter(u=>u.oficio===s.id&&u.vida>0).length}/${d.obreros} aldeanos`:''}</div>`;
    if (s.equipo===0 && s.listo) {
      if (s.cola.length) { const q=s.cola[0]; h+=`<div class="t">En proceso: ${s.cola.map(c=>c==='era'?'✨':(UNIDADES[c]||MEJORAS[c]).i).join(' ')} · ${Math.ceil(duracion(q)-s.reloj)} s<div class="barra"><b style="width:${s.reloj/duracion(q)*100}%"></b></div></div>`; }
      const ent = s.tipo==='castillo' ? ['aldeano'] : d.entrena||[];
      ent.forEach(k=>{ const u=UNIDADES[k]; h+=boton('entrenar:'+k,u.i,u.n,costeTexto(u.coste)+' · '+u.t+' s', falta(u.coste)?'Te falta '+falta(u.coste):poblacion(0)>=tope(0)?'Construye casas para más población':''); });
      if (s.tipo==='castillo' && E.era<3) h+=boton('entrenar:era','✨','Avanzar a '+ERAS[E.era+1], costeTexto(COSTE_ERA[E.era+1]), falta(COSTE_ERA[E.era+1])?'Te falta '+falta(COSTE_ERA[E.era+1]):'');
      Object.entries(MEJORAS).filter(([k,m])=>m.en===s.tipo && !E.mejoras.includes(k)).forEach(([k,m])=>h+=boton('entrenar:'+k,m.i,m.n,m.ayuda+' · '+costeTexto(m.coste), m.era&&E.era<m.era?'Requiere la era '+ERAS[m.era]:falta(m.coste)?'Te falta '+falta(m.coste):''));
      if (ent.length) h+='<div class="t">Clic derecho (o toca) en el mapa para fijar el punto de reunión.</div>';
      if (s.tipo!=='castillo') h+=boton('demoler','🧨','Demoler','recuperas la mitad');
    }
    h+=boton('soltar','↩️','Volver a construir','');
  } else if (seleccion.length) {
    const cuenta={}; seleccion.forEach(u=>cuenta[u.tipo]=(cuenta[u.tipo]||0)+1);
    h+=`<div class="t">${Object.entries(cuenta).map(([k,n])=>`${UNIDADES[k].i} ${n} × ${UNIDADES[k].n}`).join('<br>')}<br><small>Clic derecho o toca el destino para mover o atacar.</small></div>`;
    h+=boton('ejercito','🎖️','Todo mi ejército','elegir todos los soldados')+boton('soltar','↩️','Soltar selección','');
  } else {
    const soldados=unidades.filter(u=>u.equipo===0&&u.tipo!=='aldeano'&&u.vida>0).length;
    h+=boton('ejercito','🎖️',`Mi ejército (${soldados})`,'elegir todos los soldados', soldados?'':'Aún no tienes soldados')+boton('casa0','🏰','Ayuntamiento','aldeanos, eras y mejoras');
    h+='<h3>Construir</h3>';
    for (const [k,d] of Object.entries(EDIFICIOS)) { if (k==='castillo') continue;
      const no = porQueNo(0,k) || (falta(d.coste) ? 'Te falta '+falta(d.coste) : '');
      h+=boton('construir:'+k, d.i, d.n, porQueNo(0,k) || costeTexto(d.coste)+' · '+d.ayuda, no, colocando===k); }
  }
  return h;
}
function refrescar() {
  if (!S) return;
  const E=eq(0), ociosos=unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&!u.oficio&&u.vida>0).length;
  const r = Object.entries(ICO).map(([k,i])=>`<div class="c">${i} ${Math.floor(E.res[k])}</div>`).join('') + `<div class="c">👥 ${poblacion(0)}/${tope(0)}</div><div class="c">😴 ${ociosos}</div><div class="c">✨ ${ERAS[E.era]}</div><div class="c">⏱️ ${Math.floor(S.tiempo/60)}:${String(Math.floor(S.tiempo%60)).padStart(2,'0')}</div>`;
  if (r!==ultimoRec) $('recursos').innerHTML = ultimoRec = r;
  const h=panel(); if (h!==ultimoHtml) { const y=$('lado').scrollTop; $('lado').innerHTML=ultimoHtml=h; $('lado').scrollTop=y; }
  const c=`<button data-a="pausa">${pausa?'▶️':'⏸️'}</button>`+[1,2,3].map(v=>`<button data-a="vel:${v}" class="${velocidad===v?'on':''}">x${v}</button>`).join('')+`<button data-a="girar">🔄</button><button data-a="mas">＋</button><button data-a="menos">－</button><button data-a="sonido">${sonido?'🔊':'🔇'}</button><button data-a="menu">☰</button>`;
  if ($('controles').dataset.h!==c) { $('controles').innerHTML=c; $('controles').dataset.h=c; }
}
// pointerdown en lugar de click: el panel se redibuja sin que se pierdan toques
addEventListener('click', ev => {
  const b=ev.target.closest('[data-a]'); if (!b) return;
  if (b.classList.contains('no')) { avisa(b.dataset.porque); return; }
  const [a,v]=b.dataset.a.split(':');
  if (a==='nueva') nueva(v);
  else if (a==='continuar') continuar(leer());
  else if (a==='seguir') arrancar();
  else if (a==='menu') { guardar(); menu(); }
  else if (a==='pausa') pausa=!pausa;
  else if (a==='vel') { velocidad=+v; pausa=false; }
  else if (a==='girar') vistaCam.giro+=Math.PI/3;
  else if (a==='mas') vistaCam.dist=lim(vistaCam.dist*0.8,9,70);
  else if (a==='menos') vistaCam.dist=lim(vistaCam.dist*1.25,9,70);
  else if (a==='sonido') sonido=!sonido;
  else if (a==='construir') { colocando = colocando===v?null:v; if (colocando) avisa(`Elige dónde va: ${EDIFICIOS[v].n} (las casillas verdes sirven)`); }
  else if (a==='entrenar') { const m=encargar(seleccion[0], v); if (m) avisa(m); else sfx.martillo(); }
  else if (a==='soltar') seleccionar([]);
  else if (a==='ejercito') { const l=unidades.filter(u=>u.equipo===0&&u.tipo!=='aldeano'&&u.vida>0); seleccionar(l); }
  else if (a==='casa0') { const c=castilloDe(0); if (c) { seleccionar([c]); [vistaCam.x,vistaCam.z]=pos(c.i); } }
  else if (a==='demoler') { const e=seleccion[0]; for (const [k,n] of Object.entries(EDIFICIOS[e.tipo].coste)) eq(0).res[k]+=n/2; destruir(e); }
  refrescar();
});
function seleccionar(l) { seleccion.forEach(s=>s.marca && (s.marca.visible=false)); seleccion=l; l.forEach(s=>s.marca && (s.marca.visible=true)); colocando=null; }

// ============================ MARCAS DE CONSTRUCCIÓN ============================
const geoHex = new THREE.CircleGeometry(1.08,6,Math.PI/6).rotateX(-Math.PI/2);
const marcas = new THREE.InstancedMesh(geoHex, new THREE.MeshBasicMaterial({color:0x6dff7a, transparent:true, opacity:0.28, depthWrite:false}), 600); marcas.frustumCulled=false; escena.add(marcas);
const marcaSel = new THREE.Mesh(new THREE.RingGeometry(1.0,1.15,6,1,Math.PI/6).rotateX(-Math.PI/2), matSel); marcaSel.visible=false; escena.add(marcaSel);
function marcar() {
  let n=0;
  if (colocando) { const c=celdaEn(vistaCam.x,vistaCam.z);
    if (c>=0) for (const i of anillo(c,12)) if (n<600 && visto[i] && !porQueNo(0,colocando,i)) { const [x,z]=pos(i); marcas.setMatrixAt(n++, M4.makeTranslation(x,0.04,z)); } }
  marcas.count=n; marcas.instanceMatrix.needsUpdate=true;
  const e=seleccion[0]; marcaSel.visible=!!(e&&e.cuerpo); if (marcaSel.visible) { const [x,z]=pos(e.i); marcaSel.position.set(x,0.06,z); }
}

// ============================ CONTROLES ============================
const rayo = new THREE.Raycaster(), suelo = new THREE.Plane(new THREE.Vector3(0,1,0),0), punto = new THREE.Vector3(), ndc = new THREE.Vector2();
function enSuelo(px,py,alto=0) { ndc.set(px/innerWidth*2-1, -(py/innerHeight)*2+1); rayo.setFromCamera(ndc,camara); suelo.constant=-alto; return rayo.ray.intersectPlane(suelo,punto) ? [punto.x,punto.z] : null; }
const enPantalla = (x,y,z) => { V.set(x,y,z).project(camara); return [(V.x+1)/2*innerWidth, (1-V.y)/2*innerHeight, V.z<1]; };
function tocado(px,py) {
  let mejor=null, d=26;
  for (const u of unidades) { if (u.vida<=0 || !u.grupo.visible) continue; const [a,b,ok]=enPantalla(u.x,0.45,u.z); const k=Math.hypot(a-px,b-py); if (ok&&k<d) { d=k; mejor=u; } }
  if (mejor) return mejor;
  for (const alto of [1.2,0.4,0]) { const p=enSuelo(px,py,alto); if (!p) continue; const i=celdaEn(...p), e=ocupado.get(i); if (e && visto[i]) return e; }
  return null;
}
function ordenar(px,py) {
  const p=enSuelo(px,py); if (!p) return;
  const obj=tocado(px,py);
  if (seleccion[0]?.cuerpo) { const e=seleccion[0]; if (e.equipo===0 && EDIFICIOS[e.tipo].entrena) { e.reunion=p; avisa('Punto de reunión fijado'); for (let k=0;k<14;k++) chispa(p[0],0.2,p[1],0x8affb0,1.4,0.9); } return; }
  const mios=seleccion.filter(u=>u.equipo===0);
  mios.forEach((u,k)=>{
    u.oficio=null; u.fase=''; u.camino=null;
    if (obj && obj.equipo!==0) { u.obj=obj; u.orden={tipo:'atacar', x:p[0], z:p[1]}; }
    else if (obj?.cuerpo && u.tipo==='aldeano' && (!obj.listo || EDIFICIOS[obj.tipo].obreros)) { u.oficio=obj.id; u.orden=null; u.obj=null; }
    else { const ang=k*2.4, r=0.55*Math.sqrt(k); u.obj=null; u.orden={tipo:'ir'}; ir(u, p[0]+Math.cos(ang)*r, p[1]+Math.sin(ang)*r); }
  });
  for (let k=0;k<12;k++) chispa(p[0],0.2,p[1], obj&&obj.equipo!==0?0xff5030:0xffffff, 1.2, 0.6);
}
function construirEn(px,py) {
  const p=enSuelo(px,py); if (!p) return;
  const i=celdaEn(...p), no=porQueNo(0,colocando,i);
  if (no) { avisa(no); return; }
  if (!pagar(0,EDIFICIOS[colocando].coste)) { avisa('No te alcanza'); colocando=null; return; }
  crearEdificio(colocando, 0, i); sfx.martillo(); empleo(0);
  if (colocando!=='muralla') colocando=null;
}
const dedos=new Map(); let arrastre=null, marco=null, pellizco=0;
lienzo.addEventListener('pointerdown', ev => { despertarAudio(); lienzo.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId,[ev.clientX,ev.clientY]); pellizco=0;
  if (dedos.size===1) arrastre={x:ev.clientX,y:ev.clientY,movido:0,boton:ev.button,tactil:ev.pointerType==='touch'}; });
lienzo.addEventListener('pointermove', ev => {
  const a=dedos.get(ev.pointerId); if (!a||!arrastre) return; dedos.set(ev.pointerId,[ev.clientX,ev.clientY]);
  if (dedos.size===2) { const [p,q]=[...dedos.values()], d=Math.hypot(p[0]-q[0],p[1]-q[1]); if (pellizco) vistaCam.dist=lim(vistaCam.dist*pellizco/d,9,70); pellizco=d; arrastre.movido=99; return; }
  const dx=ev.clientX-a[0], dy=ev.clientY-a[1]; arrastre.movido+=Math.abs(dx)+Math.abs(dy);
  if (!arrastre.tactil && arrastre.boton===0) { if (arrastre.movido>8) marco={x0:arrastre.x,y0:arrastre.y,x1:ev.clientX,y1:ev.clientY}; }
  else if (arrastre.movido>8) { const k=vistaCam.dist/innerHeight*1.15, s=Math.sin(vistaCam.giro), c=Math.cos(vistaCam.giro); mover(-(dx*c+dy*s*1.35)*k, -(-dx*s+dy*c*1.35)*k); }
});
function soltarDedo(ev) {
  dedos.delete(ev.pointerId); const a=arrastre; if (!a || dedos.size) return; arrastre=null;
  if (!S || S.fin) return;
  if (marco) { const [x0,x1]=[marco.x0,marco.x1].sort((p,q)=>p-q), [y0,y1]=[marco.y0,marco.y1].sort((p,q)=>p-q); marco=null;
    let l=unidades.filter(u=>{ if (u.equipo!==0||u.vida<=0) return false; const [p,q]=enPantalla(u.x,0.4,u.z); return p>=x0&&p<=x1&&q>=y0&&q<=y1; });
    if (l.some(u=>u.tipo!=='aldeano')) l=l.filter(u=>u.tipo!=='aldeano'); seleccionar(l); refrescar(); return; }
  if (a.movido>8) return;
  if (ev.button===2) { if (colocando) colocando=null; else ordenar(ev.clientX,ev.clientY); }
  else if (colocando) construirEn(ev.clientX,ev.clientY);
  else {
    const o=tocado(ev.clientX,ev.clientY);
    if (a.tactil && seleccion.length && !(o && o.equipo===0 && !(o.cuerpo && seleccion[0].tipo==='aldeano'))) ordenar(ev.clientX,ev.clientY);
    else seleccionar(o?[o]:[]);
  }
  refrescar();
}
lienzo.addEventListener('pointerup', soltarDedo); lienzo.addEventListener('pointercancel', ev=>{ dedos.delete(ev.pointerId); arrastre=marco=null; });
lienzo.addEventListener('contextmenu', ev=>ev.preventDefault());
lienzo.addEventListener('wheel', ev => { ev.preventDefault(); vistaCam.dist=lim(vistaCam.dist*(ev.deltaY>0?1.12:0.89),9,70); }, {passive:false});
function mover(dx,dz) { vistaCam.x=lim(vistaCam.x+dx,4,COLS*2-4); vistaCam.z=lim(vistaCam.z+dz,4,FILAS*1.73-2); miniSucio=true; }
const teclas = new Set();
addEventListener('keydown', ev => { const k=ev.key.toLowerCase(); teclas.add(k);
  if (k===' ') { pausa=!pausa; ev.preventDefault(); refrescar(); }
  if (k==='q') vistaCam.giro-=Math.PI/6; if (k==='e') vistaCam.giro+=Math.PI/6;
  if (k==='escape') { seleccionar([]); refrescar(); }
  if (k==='h') { const c=castilloDe(0); if (c) [vistaCam.x,vistaCam.z]=pos(c.i); } });
addEventListener('keyup', ev => teclas.delete(ev.key.toLowerCase()));
function teclado(dt) {
  const v=vistaCam.dist*0.9*dt, s=Math.sin(vistaCam.giro), c=Math.cos(vistaCam.giro);
  const ax=(teclas.has('d')||teclas.has('arrowright')?1:0)-(teclas.has('a')||teclas.has('arrowleft')?1:0);
  const az=(teclas.has('s')||teclas.has('arrowdown')?1:0)-(teclas.has('w')||teclas.has('arrowup')?1:0);
  if (ax||az) mover((ax*c+az*s)*v, (-ax*s+az*c)*v);
}

// ============================ MINIMAPA ============================
const mini=$('mini'), mc=mini.getContext('2d'); let miniSucio=true;
const COLOR_MINI={pasto:'#6fa244',bosque:'#356b2e',monte:'#8d8578',agua:'#2f6f9f',piedra:'#c9c9c9',oro:'#ffd23f',hierro:'#c0603a'};
function dibujarMini() {
  const kx=mini.width/(COLS*2+1), kz=mini.height/(FILAS*1.732);
  mc.fillStyle='#0a0d12'; mc.fillRect(0,0,mini.width,mini.height);
  for (let i=0;i<TOTAL;i++) if (visto[i]) { const [x,z]=pos(i); mc.fillStyle=COLOR_MINI[tiles[i]]; mc.fillRect(x*kx,z*kz,2.2*kx,2*kz); }
  for (const e of edificios) if (visto[e.i]) { const [x,z]=pos(e.i); mc.fillStyle='#'+EQUIPOS[e.equipo].hex.toString(16).padStart(6,'0'); const t=e.tipo==='castillo'?7:4; mc.fillRect(x*kx-t/2,z*kz-t/2,t,t); }
  for (const u of unidades) if (u.vida>0 && (u.equipo===0||ve[u.celda])) { mc.fillStyle=u.equipo?'#ff5a40':'#ffffff'; mc.fillRect(u.x*kx-1,u.z*kz-1,2,2); }
  mc.strokeStyle='#fff'; mc.lineWidth=1.5; const w=vistaCam.dist*1.3*kx, h=vistaCam.dist*0.8*kz; mc.strokeRect(vistaCam.x*kx-w/2, vistaCam.z*kz-h/2, w, h);
}
mini.addEventListener('pointerdown', ev => { const r=mini.getBoundingClientRect(); vistaCam.x=(ev.clientX-r.left)/r.width*(COLS*2+1); vistaCam.z=(ev.clientY-r.top)/r.height*FILAS*1.732; miniSucio=true; });

// ============================ CAPA 2D: vida, textos, selección ============================
function dibujarCapa(dt) {
  c2.clearRect(0,0,capa.width,capa.height);
  const vidaBarra=(x,y,z,f,ancho,equipo)=>{ const [a,b,ok]=enPantalla(x,y,z); if (!ok) return; c2.fillStyle='#000a'; c2.fillRect(a-ancho/2-1,b-1,ancho+2,6); c2.fillStyle=equipo?'#ff6a4a':f>0.5?'#7ddc5a':'#f2c032'; c2.fillRect(a-ancho/2,b,ancho*f,4); };
  for (const u of unidades) if (u.vida>0 && u.grupo.visible && (u.vida<u.max || u.marca.visible)) vidaBarra(u.x, u.tipo==='caballero'?1.45:1, u.z, u.vida/u.max, 24, u.equipo);
  c2.textAlign='center'; c2.font='600 12px system-ui'; c2.lineWidth=3; c2.strokeStyle='#000b';
  for (const e of edificios) { if (!visto[e.i]) continue; const [x,z]=pos(e.i);
    if (!e.listo || e.vida<e.max || seleccion[0]===e) vidaBarra(x, e.tipo==='castillo'?4.8:2.3, z, e.listo?e.vida/e.max:e.avance, 46, e.equipo);
    const texto = !e.listo ? `Construyendo ${Math.round(e.avance*100)}%` : e.cola.length&&e.equipo===0 ? `${e.cola[0]==='era'?'✨':(UNIDADES[e.cola[0]]||MEJORAS[e.cola[0]]).i} ${Math.ceil(duracion(e.cola[0])-e.reloj)}s` : e.tipo==='castillo'&&e.equipo ? EQUIPOS[e.equipo].nombre : '';
    if (texto) { const [a,b,ok]=enPantalla(x, e.tipo==='castillo'?5.3:2.7, z); if (ok) { c2.strokeText(texto,a,b); c2.fillStyle='#fff'; c2.fillText(texto,a,b); } } }
  c2.font='700 14px system-ui';
  for (let k=flotantes.length-1;k>=0;k--) { const f=flotantes[k]; f.t-=dt; if (f.t<=0) { flotantes.splice(k,1); continue; } const [a,b,ok]=enPantalla(f.x, f.y+(1.6-f.t)*0.8, f.z); if (ok) { c2.globalAlpha=Math.min(1,f.t); c2.strokeText(f.texto,a,b); c2.fillStyle='#ffe28a'; c2.fillText(f.texto,a,b); c2.globalAlpha=1; } }
  if (marco) { c2.strokeStyle='#fff'; c2.lineWidth=1.5; c2.fillStyle='#ffffff22'; c2.fillRect(marco.x0,marco.y0,marco.x1-marco.x0,marco.y1-marco.y0); c2.strokeRect(marco.x0,marco.y0,marco.x1-marco.x0,marco.y1-marco.y0); }
}

// ============================ SONIDO ============================
let audio=null; const ultimoSfx={};
function despertarAudio() { try { audio=audio||new AudioContext(); if (audio.state==='suspended') audio.resume(); } catch(err) {} }
function suena(clave, cada, x, z, fn) {
  if (!sonido || !audio || audio.state!=='running') return;
  const ahora=audio.currentTime; if (ahora-(ultimoSfx[clave]||0)<cada) return;
  const vol = x===undefined ? 1 : lim(1-Math.hypot(x-vistaCam.x,z-vistaCam.z)/35, 0, 1); if (!vol) return;
  ultimoSfx[clave]=ahora; fn(ahora, vol);
}
function nota(t,f,dur,tipo,vol,fin=f) { const o=audio.createOscillator(), g=audio.createGain(); o.type=tipo; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(fin,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+dur); }
function ruidoSfx(t,dur,vol,frec) { const n=(audio.sampleRate*dur)|0, buf=audio.createBuffer(1,n,audio.sampleRate), d=buf.getChannelData(0); for (let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n); const o=audio.createBufferSource(), f=audio.createBiquadFilter(), g=audio.createGain(); o.buffer=buf; f.type='bandpass'; f.frequency.value=frec; g.gain.value=vol; o.connect(f).connect(g).connect(audio.destination); o.start(t); }
const sfx = {
  martillo:(x,z)=>suena('m',0.22,x,z,(t,v)=>{ ruidoSfx(t,0.05,0.16*v,1800); nota(t,200,0.07,'square',0.02*v,90); }),
  choque:(x,z)=>suena('c',0.14,x,z,(t,v)=>{ ruidoSfx(t,0.1,0.13*v,3400); nota(t,1200+Math.random()*800,0.16,'triangle',0.035*v,500); }),
  flecha:(x,z)=>suena('f',0.16,x,z,(t,v)=>ruidoSfx(t,0.18,0.09*v,5200)),
  derrumbe:(x,z)=>suena('d',0.4,x,z,(t,v)=>{ ruidoSfx(t,0.7,0.35*v,260); nota(t,90,0.5,'sine',0.14*v,35); }),
  listo:()=>suena('l',0.5,undefined,undefined,t=>[523,659,784,1047].forEach((f,i)=>nota(t+i*0.1,f,0.22,'triangle',0.05))),
  alarma:()=>suena('a',2,undefined,undefined,t=>[0,0.35,0.7].forEach(d=>nota(t+d,330,0.3,'sawtooth',0.04,262))),
  pajaros:()=>suena('p',3,undefined,undefined,t=>[0,0.14].forEach(d=>nota(t+d,2400+Math.random()*900,0.1,'sine',0.012,3300)))
};

// ============================ RELOJ PRINCIPAL ============================
let antes=0, rNiebla=0, rEmpleo=0, rIA=0, rUI=0, rMini=0, rGuardar=0;
function simular(dt) {
  S.tiempo+=dt;
  for (const e of [...edificios]) pensarEdificio(e,dt);
  for (const u of [...unidades]) pensarUnidad(u,dt);
  // Que no se encimen
  const rej=new Map();
  for (const u of unidades) if (u.vida>0) { const k=((u.x*1.6)|0)+','+((u.z*1.6)|0); const l=rej.get(k); if (l) { for (const o of l) { const dx=u.x-o.x, dz=u.z-o.z, d=Math.hypot(dx,dz)||0.01; if (d<0.42) { const p=(0.42-d)*0.25; empujar(u, dx/d*p, dz/d*p); empujar(o, -dx/d*p, -dz/d*p); } } l.push(u); } else rej.set(k,[u]); }
  rEmpleo+=dt; if (rEmpleo>1) { rEmpleo=0; for (let t=0;t<4;t++) if (eq(t).vivo) empleo(t); }
  rIA+=dt; if (rIA>2) { rIA=0; for (let t=1;t<4;t++) pensarIA(t); }
  efectos(dt);
}
function cuadro(ms) {
  const dt=Math.min((ms-antes)/1000, 0.1); antes=ms;
  if (S) {
    teclado(dt);
    const corre = !pausa && !S.fin;
    const pasos = corre ? velocidad : 0;
    for (let k=0;k<pasos;k++) simular(Math.min(dt,0.05));
    for (const u of unidades) moverModelo(u, dt*pasos, ms/1000);
    rNiebla+=dt; if (rNiebla>0.5) { rNiebla=0; actualizarNiebla(); if (Math.random()<0.15) sfx.pajaros(); }
    // Luz del día que va cambiando y nubes que pasan
    const dia=0.5+0.5*Math.sin(S.tiempo/90+1.3); sol.intensity=1.3+dia*1.3; sol.color.setHSL(0.1, 0.55+(1-dia)*0.35, 0.72+dia*0.16); hemi.intensity=0.95+dia*0.65;
    escena.background.setHSL(0.57, 0.55, 0.45+dia*0.27); escena.fog.color.copy(escena.background);
    escena.fog.near=vistaCam.dist*2.2; escena.fog.far=vistaCam.dist*4.5+40;
    for (const n of nubes) { n.position.x+=dt*0.5; if (n.position.x>COLS*2+10) n.position.x=-10; }
    marcar(); ponerCamara(); camara.updateMatrixWorld(); render.render(escena,camara); dibujarCapa(dt*Math.max(1,pasos));
    rUI+=dt; if (rUI>0.25) { rUI=0; refrescar(); }
    rMini+=dt; if (rMini>0.5||miniSucio) { rMini=0; miniSucio=false; dibujarMini(); }
    rGuardar+=dt; if (rGuardar>15) { rGuardar=0; guardar(); }
  }
  requestAnimationFrame(cuadro);
}
addEventListener('pagehide', guardar);
cargar().then(()=>{ menu(); requestAnimationFrame(cuadro); window.__listo=true; }).catch(err=>{ $('menucuerpo').innerHTML='No se pudo cargar el mundo: '+err.message; console.error(err); });
// Acceso para pruebas
window.juego = {get S(){return S;}, get unidades(){return unidades;}, get edificios(){return edificios;}, nueva, simular, crearUnidad, crearEdificio, porQueNo, pos, BASES, vistaCam, seleccionar, anillo, empleo, encargar, castilloDe, guardar, continuar, leer, get pausa(){return pausa;}, set pausa(v){pausa=v;}, verTodo(){ visto.fill(1); nieblaSucia=true; actualizarNiebla(); }};
