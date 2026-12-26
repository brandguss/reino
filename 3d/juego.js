// ============================================================================
// REINO 3D — estrategia en tiempo real sobre un mapa hexagonal
// Modelos y animaciones: KayKit de Kay Lousberg (CC0). Motor: Three.js (MIT)
// ============================================================================
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {persona, cargarFiguras} from './figuras.js?v=2';
import {material, crearGeometrias, modeloEdificio, modeloComplejo, crearSuelo, crearFronteras, CULTURAS_ARQ} from './realista.js?v=9';
import {EDIF_ALMACEN, crearAlmacenes} from './almacenes.js?v=1';
import {crearAnimados} from './animados.js?v=1';
import {crearPueblo} from './pueblo.js?v=1';
import {crearCampeones} from './campeones.js?v=1';
import {crearEtapas} from './etapas.js?v=1';
import {ICONO} from './iconos.js?v=1';
import {crearEmisarios} from './emisarios.js?v=2';
import {crearSociedad} from './sociedad.js?v=7';
import {crearMundo2, PERSONALIDADES} from './mundo2.js?v=6';
import {crearReino, EDIFICIOS_EXTRA, UNIDADES_EXTRA, INFLUYENTES} from './reino.js?v=10';

// ============================ DATOS ============================
const COLS = 72, FILAS = 72, TOTAL = COLS * FILAS, CLAVE = 'reino3d-v3', DIA = 240;
const EQUIPOS = [
  {nombre:'Tu reino', color:'blue',   hex:0x3d8bff},
  {nombre:'Kareth',   color:'red',    hex:0xe8503a},
  {nombre:'Solmar',   color:'green',  hex:0x3fbf6a},
  {nombre:'Dorada',   color:'yellow', hex:0xf2b932},
  {nombre:'Rebeldes', color:'red',    hex:0x3a3a42}
];
const ICO = {comida:'🌽', madera:'🪵', piedra:'🪨', oro:'🪙', hierro:'⛓️'};
const ERAS = ['', 'Aldea', 'Villa', 'Reino'];
const COSTE_ERA = {2:{comida:300, madera:200}, 3:{comida:600, oro:250, piedra:200}};
const EDIFICIOS = {
  castillo:  {n:'Ayuntamiento', i:'🏰', modelo:'castle', escala:1.15, vida:2200, pob:10, era:1, t:60, coste:{madera:400,piedra:300}},
  escuela:   {n:'Escuela', i:'🏫', modelo:'school', vida:600, era:1, t:20, coste:{madera:120,piedra:40}, obreros:1, gente:14, ayuda:'estudia para abrir más edificios'},
  taberna:   {n:'Taberna', i:'🍺', modelo:'tavern', vida:450, era:1, t:14, coste:{madera:90}, obreros:1, ayuda:'ánimo y cultura del pueblo'},
  casa:      {n:'Casa', i:'🏠', modelo:'home_A', vida:300, pob:6, era:1, t:10, coste:{madera:40}, ayuda:'+6 de población'},
  granja:    {n:'Granja', i:'🌾', modelo:'windmill', vida:350, era:1, t:12, coste:{madera:60}, obreros:3, produce:'comida', ayuda:'3 campesinos, comida'},
  aserradero:{n:'Aserradero', i:'🪚', modelo:'lumbermill', vida:400, era:1, t:12, coste:{madera:50}, obreros:3, produce:'madera', junto:['bosque'], ayuda:'junto a un bosque'},
  mina:      {n:'Mina', i:'⛏️', modelo:'mine', vida:500, era:1, t:16, coste:{madera:80}, obreros:3, junto:['piedra','oro','hierro'], ayuda:'junto a piedra, oro o hierro'},
  cuartel:   {n:'Cuartel', i:'⚔️', modelo:'barracks', vida:800, era:1, t:20, coste:{madera:120,piedra:30}, obreros:1, entrena:['espada'], ayuda:'forma espadachines'},
  torre:     {n:'Torre', i:'🗼', modelo:'tower_A', obreros:1, vida:700, era:1, t:18, coste:{madera:50,piedra:80}, alcance:9, dano:14, ayuda:'dispara flechas'},
  arqueria:  {n:'Arquería', i:'🏹', modelo:'archeryrange', vida:600, era:2, t:20, coste:{madera:150,piedra:30}, obreros:1, entrena:['arquero'], ayuda:'forma arqueros'},
  herreria:  {n:'Herrería', i:'⚒️', modelo:'blacksmith', obreros:2, vida:600, era:2, t:22, coste:{madera:120,piedra:100}, ayuda:'forja armas y mejoras'},
  establo:   {n:'Establo', i:'🐎', modelo:'home_B', escala:1.15, vida:700, era:2, t:24, coste:{madera:180,piedra:60}, obreros:1, entrena:['caballero'], requiere:'herreria', ayuda:'caballería (pide herrería)'},
  muralla:   {n:'Muralla', i:'🧱', modelo:'wall_straight', vida:900, era:2, t:6, coste:{piedra:20}, ayuda:'tus tropas pasan, el enemigo no'},
  mercado:   {n:'Mercado', i:'🛒', modelo:'market', obreros:2, vida:400, era:2, t:16, coste:{madera:140}, ayuda:'oro constante'},
  iglesia:   {n:'Iglesia', i:'⛪', modelo:'church', obreros:1, vida:700, era:3, t:25, coste:{piedra:160,oro:80}, ayuda:'cura a tus tropas cercanas'},
  taller:    {n:'Taller de asedio', i:'🪨', modelo:'tower_catapult', vida:800, era:3, t:28, coste:{madera:220,piedra:120}, obreros:1, entrena:['catapulta'], requiere:'herreria', ayuda:'catapultas'}
};
const UNIDADES = {
  milicia:   {n:'Miliciano', i:'🪓', vida:80, dano:8, alcance:1.2, vel:2.3, cad:1.3, t:4, vista:7, coste:{comida:20}},
  caravana:  {n:'Caravana', i:'🐴', vida:110, dano:0, alcance:1, vel:1.7, cad:9, t:1, vista:8, coste:{}},
  noble:     {n:'Consejo', i:'👑', vida:500, dano:0, alcance:1, vel:2.2, cad:9, t:1, vista:6, coste:{}},
  aldeano:   {n:'Aldeano', i:'🧑‍🌾', vida:45, dano:3, alcance:1.1, vel:2.1, cad:1.2, t:8, vista:6, coste:{comida:50}},
  espada:    {n:'Espadachín', i:'🗡️', vida:130, dano:13, alcance:1.2, vel:2.2, cad:1.1, t:10, vista:7, coste:{comida:60}, fuerte:{caballero:1.7}},
  arquero:   {n:'Arquero', i:'🏹', vida:75, dano:10, alcance:7, vel:2.3, cad:1.5, t:10, vista:9, coste:{comida:40,madera:40}, fuerte:{espada:1.5}},
  caballero: {n:'Caballero', i:'🐎', vida:220, dano:19, alcance:1.5, vel:4, cad:1.2, t:16, vista:9, coste:{comida:100,oro:30}, fuerte:{arquero:1.9,catapulta:2.5}},
  catapulta: {n:'Catapulta', i:'🪨', vida:170, dano:45, alcance:11, vel:1.1, cad:4, t:26, vista:11, coste:{madera:200,oro:60}, edificios:4}
};
Object.assign(EDIFICIOS, EDIFICIOS_EXTRA, EDIF_ALMACEN); Object.assign(UNIDADES, UNIDADES_EXTRA);
Object.assign(EDIFICIOS, {
  panaderia: {n:'Panadería', i:'🍞', modelo:'bakery', vida:400, era:1, t:14, coste:{madera:100}, obreros:2, ayuda:'convierte comida en pan'},
  maravilla: {n:'Maravilla', i:'🏛️', modelo:'maravilla', vida:3000, era:3, t:150, escala:1.1, coste:{madera:800,piedra:1000,oro:400}, ayuda:'consérvala 10 min y ganas'}
});
EDIFICIOS.herreria.era=1; EDIFICIOS.herreria.ayuda='forja armas y mejoras';
const reserva = new Set(), caminos = new Set();
const BASICOS = ['casa','granja','aserradero','mina','granero','bodega','escuela'];
const CATS = {pueblo:['🏘️ Pueblo',[]], economia:['🌾 Economía',['granja','aserradero','mina','granero','bodega','mercado','panaderia','puerto']], militar:['⚔️ Militar',['cuartel','arqueria','establo','taller','torre','muralla','herreria']]};
const catDe = t => CATS.economia[1].includes(t)?'economia':CATS.militar[1].includes(t)?'militar':'pueblo';
let cat='pueblo', ajustes=false, verConsejo=false, trazando=null;
let senderos = [];
function pisado(x,z) {
  let v=0; for (const e of edificiosCerca(x,z)) { if (e.tipo==='muralla') continue; const [a,b]=sitio(e), d=distLote(e,x,z); v=Math.max(v, Math.min(1,(0.55-d)/0.7)*0.85); }
  for (const [ax,az,bx,bz] of senderos) { const dx=bx-ax, dz=bz-az, t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))), d=Math.hypot(x-ax-dx*t-Math.sin(t*9+ax)*0.22, z-az-dz*t-Math.cos(t*7+az)*0.22); v=Math.max(v, Math.min(1,(0.55-d)/0.35)*0.75); }
  return v;
}
// ---------- culturas de cada reino y relieve ----------
let estiloElegido = 'castellana';
const estiloDe = equipo => !S?.estilo ? 'castellana' : equipo===0 ? S.estilo : (S.estilos?.[equipo] || 'castellana');
const bonoCultura = (equipo,k) => (equipo<4 && S?.estilo ? CULTURAS_ARQ[estiloDe(equipo)].b[k]||0 : 0) + (equipo===0 && S?.soc ? N.bono(k) : 0);
const malEdificio = (nombre, color, estilo, nivel) => modeloEdificio(geo, nombre, color, estilo, nivel);
function altura(x,z) {
  if (!S?.relieve) return 0;
  let n=0; if (tiles[celdaEn(x,z)]==='colina') n+=2;
  for (let k=0;k<6;k++) if (tiles[celdaEn(x+Math.cos(k*1.047)*1.15, z+Math.sin(k*1.047)*1.15)]==='colina') n++;
  return Math.min(1,n/8)*0.85;
}
function trazarColinas(sem) {
  const rui=ruidoCon(sem+611);
  for (let i=0;i<TOTAL;i++) if (tiles[i]==='pasto' && !BASES.some(b=>dist(b,i)<13)) { const [x,z]=pos(i); if (rui(x/6,z/6)>0.66) tiles[i]='colina'; }
}
function trazarCaminos() {
  caminos.clear(); senderos=[]; if (!S) return;
  for (const e of edificios) { const c=castilloDe(e.equipo); if (!c || e===c || e.tipo==='muralla' || dist(c.i,e.i)>20) continue;
    const [ax,az]=sitio(e), [bx,bz]=sitio(c), l=Math.hypot(bx-ax,bz-az); let seco=true;
    for (let d=0;d<=l;d+=0.8) { const k=celdaEn(ax+(bx-ax)*d/l, az+(bz-az)*d/l); if (tiles[k]==='agua'||tiles[k]==='monte') seco=false; else { caminos.add(k); vecinos(k).forEach(v=>caminos.add(v)); } }
    if (seco) senderos.push([ax,az,bx,bz]); }
}
const MEJORAS = {
  herramientas:{en:'castillo', n:'Herramientas', i:'🔨', ayuda:'aldeanos +30% rendimiento', coste:{comida:150,madera:100}},
  murosaltos:  {en:'castillo', n:'Cimientos', i:'🏛️', ayuda:'edificios +25% resistencia', coste:{piedra:200}, era:2},
  espadas:     {en:'herreria', n:'Espadas de acero', i:'⚔️', ayuda:'espadas y caballeros +25% daño', coste:{hierro:60,oro:40}},
  armaduras:   {en:'herreria', n:'Armaduras', i:'🛡️', ayuda:'soldados +25% vida', coste:{hierro:80,oro:50}},
  flechas:     {en:'herreria', n:'Puntas de hierro', i:'🏹', ayuda:'arqueros y torres +30% daño', coste:{hierro:40,madera:100}}
};
const DIFS = {
  Tranquilo:{primero:2400, cada:420, extra:0.8, i:'🌤️', nota:'construye en paz'},
  Normal:   {primero:1500, cada:330, extra:1,   i:'⚔️', nota:'te van a buscar'},
  Brutal:   {primero:720, cada:210, extra:1.4, i:'🔥', nota:'sin piedad'}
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
const sitio = e => e.x!==undefined && e.cuerpo ? [e.x,e.z] : pos(e.i);
// cada edificio ocupa su propio terreno (radio en el suelo) y no se puede encimar con otro
const PREGUNTAS = false;   // por ahora sin '¿apoyas esto?': asambleas, consejos ni sucesos
const PASO = 1.1;                                   // tamaño de un cuadro de la cuadrícula
const CUADROS = {castillo:3, maravilla:3, muralla:1};  // cuadros por lado; los demás ocupan 2×2
const ladoDe = tipo => (CUADROS[tipo]||2)*PASO;
const radioDe = tipo => ladoDe(tipo)/2;
const ajustar = (tipo,x,z) => { if (tipo==='muralla') return [x,z]; const n=CUADROS[tipo]||2; return [(Math.round(x/PASO-n/2)+n/2)*PASO, (Math.round(z/PASO-n/2)+n/2)*PASO]; };
// un edificio combinado tiene varios módulos, cada uno en su cuadro
const partesDe = e => { const [x,z]=sitio(e); return (e.partes||[[0,0]]).map(([a,b])=>[x+a,z+b]); };
const modulos = e => Math.max(1, (e.partes?.length||1) - (e.anexo!==undefined?1:0));
const distLote = (e,x,z) => Math.min(...partesDe(e).map(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-z)))) - radioDe(e.tipo);
const GIRABLE = t => !['muralla','puerto','castillo','maravilla'].includes(t);
const girar = (a,b,f) => [[a,b],[b,-a],[-a,-b],[-b,a]][f];
const COMBINABLE = t => !['castillo','maravilla','muralla','puerto'].includes(t);
const APODOS = {escuela:['Academia','Universidad','Gran universidad'], casa:['Casona','Palacete','Vecindad'], granja:['Hacienda','Gran hacienda','Latifundio'], mercado:['Plaza de mercado','Gran bazar','Lonja'], cuartel:['Cuartel mayor','Fortín','Ciudadela'], herreria:['Gran forja','Fundición','Arsenal']};
const nombreDe = e => { const m=e.partes?.length||1; return m>1 ? (APODOS[e.tipo]?.[m-2] || `${EDIFICIOS[e.tipo].n} ×${m}`) : EDIFICIOS[e.tipo].n; };
// vecindad: edificios pegados que se ayudan entre sí
const VECINDAD = [
  ['granja',['panaderia'],'prod',0.2,'+20% cosecha'], ['panaderia',['granja'],'pan',0.3,'+30% pan'], ['mina',['herreria'],'prod',0.2,'+20% mineral'], ['herreria',['mina'],'armas',0.5,'+50% armas'],
  ['cuartel',['herreria'],'entrena',0.25,'entrena 25% más rápido'], ['arqueria',['herreria','aserradero'],'entrena',0.25,'entrena 25% más rápido'], ['establo',['granja','herreria'],'entrena',0.25,'entrena 25% más rápido'],
  ['casa',['taberna','iglesia'],'pob',2,'+2 habitantes'], ['mercado',['casa'],'oro',0.3,'+30% oro'], ['aserradero',['taller'],'prod',0.15,'+15% madera']];
const pegados = (a,b) => { const l=radioDe(a.tipo)+radioDe(b.tipo)+0.75; return partesDe(a).some(([x,z])=>partesDe(b).some(([u,v])=>Math.abs(x-u)<l && Math.abs(z-v)<l)); };
const bonosDe = e => VECINDAD.filter(([t,con])=>t===e.tipo && edificios.some(o=>o!==e && o.equipo===e.equipo && o.listo && con.includes(o.tipo) && pegados(e,o)));
const vecBono = (e,k) => bonosDe(e).reduce((n,b)=>n+(b[2]===k?b[3]:0),0);
function edificiosCerca(x,z) { const i=celdaEn(x,z); if (i<0) return []; const l=[]; for (const j of [i,...vecinos(i).flatMap(v=>[v,...vecinos(v).flatMap(w=>[w,...vecinos(w)])])]) { const e=ocupado.get(j); if (e && !l.includes(e)) l.push(e); } return l; }
const tapado = (x,z,margen=0.15) => edificiosCerca(x,z).some(e=>distLote(e,x,z)<margen);
function lugarDe(x,z) { const i=celdaEn(x,z); if (i<0 || !ocupado.has(i)) return i; return vecinos(i).filter(v=>!ocupado.has(v)).sort((a,b)=>Math.hypot(pos(a)[0]-x,pos(a)[1]-z)-Math.hypot(pos(b)[0]-x,pos(b)[1]-z))[0] ?? i; }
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
function generarMapa(sem, rios) {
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
  if (rios) trazarRios(sem);
  const colinas=S?.relieve;
  // Cada reino arranca en un claro con bosque, piedra, oro y hierro cerca
  BASES.forEach(b => {
    anillo(b,7).forEach(i => { if (dist(i,b) < 9) tiles[i]='pasto'; });
    const orilla = anillo(b,7).filter(i => dist(i,b) > 8);
    const pon = (tipo, n) => { let c = orilla[(al()*orilla.length)|0]; [c, ...vecinos(c)].slice(0,n).forEach(i => tiles[i]=tipo); };
    pon('bosque',7); pon('bosque',7); pon('bosque',7); pon('piedra',4); pon('oro',3); pon('hierro',3); pon('piedra',3);
  });
  if (colinas) trazarColinas(sem);
  // Los cuatro reinos quedan unidos por tierra
  BASES.forEach(b => { const fin = idx(COLS>>1, FILAS>>1); let x=b, g=0; while (x!==fin && g++<200) { x = vecinos(x).reduce((m,v)=>dist(v,fin)<dist(m,fin)?v:m, x); if (tiles[x]==='agua'||tiles[x]==='monte') { tiles[x]='pasto'; vecinos(x).forEach(v=>{ if (tiles[v]==='monte') tiles[v]='pasto'; }); } } });
}
function trazarRios(sem) {
  const al=dado(sem+501), curva=ruidoCon(sem+502);
  for (let n=0;n<3;n++) {
    // cada río cruza el mapa serpenteando, evitando las capitales
    let x = n===1 ? 2 : 14+al()*(COLS*2-30), z = n===1 ? 20+al()*(FILAS*1.732-40) : 2;
    let ang = n===1 ? 0 : Math.PI/2, ultimo=-1, k=0;
    for (let paso=0; paso<320; paso++) {
      ang = (n===1?0:Math.PI/2) + (curva(paso/13, n*7.3)-0.5)*3.2;
      for (const b of BASES) { const [a,c]=pos(b), d=Math.hypot(a-x,c-z); if (d<21) ang=Math.atan2(z-c, x-a); }
      x+=Math.cos(ang)*0.9; z+=Math.sin(ang)*0.9;
      const i=celdaEn(x,z); if (i<0) break; if (i===ultimo) continue;
      if (ultimo>=0 && !vecinos(ultimo).includes(i)) continue;
      ultimo=i; k++;
      if (BASES.some(b=>dist(b,i)<14)) continue;
      tiles[i] = k%9===5 ? 'puente' : 'agua';
    }
  }
  // un puente solo sirve si tiene tierra en dos lados opuestos
  for (let i=0;i<TOTAL;i++) if (tiles[i]==='puente') { const [a,b]=pos(i);
    const ok=[0,1,2].some(k=>[1,-1].every(l=>{ const j=celdaEn(a+l*Math.cos(k*Math.PI/3)*2, b+l*Math.sin(k*Math.PI/3)*2); return j>=0 && !['agua','puente'].includes(tiles[j]); }));
    if (!ok) tiles[i]='agua'; else for (const v of vecinos(i)) if (tiles[v]==='monte') tiles[v]='pasto'; }
}
function uno3(al,a) { return a[(al()*a.length)|0]; }

// ============================ ESCENA ============================
const lienzo = $('vista'), capa = $('capa'), c2 = capa.getContext('2d');
const render = new THREE.WebGLRenderer({canvas:lienzo, antialias:true, powerPreference:'high-performance'});
render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.05;
render.shadowMap.enabled = true; render.shadowMap.autoUpdate = false; render.shadowMap.type = THREE.PCFSoftShadowMap;
const escena = new THREE.Scene(); escena.background = new THREE.Color(0x8fc4e8); escena.fog = new THREE.Fog(0x8fc4e8, 60, 130);
const camara = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
const vistaCam = {x:0, z:0, dist:28, giro:0};
const hemi = new THREE.HemisphereLight(0xdfefff, 0x54684a, 1.5); escena.add(hemi);
const sol = new THREE.DirectionalLight(0xfff0d0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(2048,2048);
Object.assign(sol.shadow.camera, {left:-38, right:38, top:38, bottom:-38, near:1, far:120}); sol.shadow.bias=-0.0004; sol.shadow.normalBias=0.025;
escena.add(sol, sol.target);
// ---------- celular: siempre en horizontal ----------
const MOVIL = matchMedia('(pointer:coarse)').matches || /[?&]movil/.test(location.search);
let girado=false;
const W = () => girado ? innerHeight : innerWidth, H = () => girado ? innerWidth : innerHeight;
if (MOVIL) { document.body.classList.add('movil'); sol.shadow.mapSize.set(1024,1024); }
// la nitidez baja sola si el equipo no da, y vuelve a subir cuando le sobra
const NITIDEZ_MAX = Math.min(devicePixelRatio, MOVIL?1.5:2);
let nitidez=NITIDEZ_MAX, cuadros=0, tMedida=0, nCuadro=0;
render.setPixelRatio(nitidez);
function medirFluidez(ms) {
  cuadros++; if (!tMedida) tMedida=ms; if (ms-tMedida<3000) return;
  const fps=cuadros*1000/(ms-tMedida); cuadros=0; tMedida=ms; if (!alta || document.hidden) return;
  const n = fps<30 ? Math.max(0.85, nitidez-0.25) : fps>55 ? Math.min(NITIDEZ_MAX, nitidez+0.25) : nitidez;
  if (n!==nitidez) { nitidez=n; render.setPixelRatio(n); medir(); }
}
function medir() {
  // si el teléfono está vertical, todo el juego se gira 90° y el alto pasa a ser el ancho
  girado = MOVIL && innerHeight>innerWidth; const b=document.body;
  b.classList.toggle('girado', girado);
  b.style.width = girado ? innerHeight+'px' : ''; b.style.height = girado ? innerWidth+'px' : '';
  b.style.transform = girado ? `translateX(${innerWidth}px) rotate(90deg)` : '';
  render.setSize(W(), H(), false); lienzo.style.width='100%'; lienzo.style.height='100%'; capa.width=W(); capa.height=H(); camara.aspect=W()/H();
  if (!MOVIL && W()<760) camara.setViewOffset(W(),H(),0,H()*0.18,W(),H()); else camara.clearViewOffset();
  camara.updateProjectionMatrix(); }
// en Android se puede pedir pantalla completa y bloquear en horizontal
async function pantallaCompleta() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else { await document.exitFullscreen(); return; } await screen.orientation.lock('landscape'); } catch(err) {}
  setTimeout(medir, 400);
}
addEventListener('resize', medir); medir();
function ponerCamara() {
  const d=vistaCam.dist, x=vistaCam.x, z=vistaCam.z;
  const k=lim((d-9)/26,0,1), alto=0.55+k*0.27, atras=0.82-k*0.18;
  camara.position.set(x + Math.sin(vistaCam.giro)*d*atras, d*alto, z + Math.cos(vistaCam.giro)*d*atras); camara.lookAt(x,0.4*(1-k),z);
  const m=lim(d*1.15,18,55); if (Math.abs(sol.shadow.camera.right-m)>2) { Object.assign(sol.shadow.camera,{left:-m,right:m,top:m,bottom:-m}); sol.shadow.camera.updateProjectionMatrix(); }
  sol.target.position.set(x,0,z); sol.position.set(x+24, 34, z+20);
}

// ============================ MODELOS ============================
let geo = {};
async function cargar() {
  await new Promise(ok=>setTimeout(ok,30));    // deja pintar el menú antes de modelar
  await cargarFiguras((n,t)=>{ $('menucuerpo').innerHTML=`<div class="mcarga"><p>Vistiendo a tu gente… ${Math.round(n*100/t)}%</p><u><s style="width:${n*100/t}%"></s></u></div>`; });
  geo = crearGeometrias();
  crearDetalle();
}
function malla(nombre, escala=1) { const m=new THREE.Mesh(geo[nombre], material); m.scale.setScalar(escala); m.castShadow=m.receiveShadow=true; return m; }

// ============================ DETALLE: hierba, flores, viento y agua ============================
const uTiempo = {value:0};
const matDe = {};
function conViento(base, fuerza) {
  if (Array.isArray(base)) return base.map(x=>conViento(x,fuerza));
  const m=base.clone();
  m.onBeforeCompile = sh => { sh.uniforms.uTiempo=uTiempo;
    sh.vertexShader = 'uniform float uTiempo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float fase = instanceMatrix[3][0]*0.7 + instanceMatrix[3][2]*0.45;
        float alto = max(position.y, 0.0);
        transformed.x += sin(uTiempo*1.7 + fase) * alto * ${fuerza.toFixed(3)};
        transformed.z += cos(uTiempo*1.3 + fase*1.4) * alto * ${(fuerza*0.6).toFixed(3)};
      #endif`); };
  m.customProgramCacheKey = () => 'viento'+fuerza;
  return m;
}
function crearDetalle() {
  const hoja = (x,z,h,inc) => new THREE.ConeGeometry(0.035,h,4).translate(0,h/2,0).rotateZ(inc).translate(x,0,z);
  geo.mata = mergeGeometries([hoja(0,0,0.22,0), hoja(0.07,0.02,0.17,-0.35), hoja(-0.06,-0.03,0.15,0.4), hoja(0.01,0.08,0.13,0.15)]);
  geo.flor = mergeGeometries([new THREE.CylinderGeometry(0.008,0.008,0.14,4).translate(0,0.07,0).toNonIndexed(), new THREE.IcosahedronGeometry(0.045,0).translate(0,0.16,0)]);
  geo.piedrita = new THREE.DodecahedronGeometry(0.09,0).scale(1,0.55,1).translate(0,0.02,0);
  geo.arbusto = mergeGeometries([new THREE.IcosahedronGeometry(0.19,0).translate(0,0.13,0), new THREE.IcosahedronGeometry(0.14,0).translate(0.18,0.09,0.06), new THREE.IcosahedronGeometry(0.12,0).translate(-0.15,0.08,-0.08)]);
  const plano = () => new THREE.MeshStandardMaterial({color:0xffffff, roughness:0.9, flatShading:true});
  matDe.mata = conViento(plano(), 0.35); matDe.flor = conViento(plano(), 0.25); matDe.arbusto = conViento(plano(), 0.06); matDe.piedrita = plano();
  for (const n of ['trees_A_large','trees_B_large','trees_A_medium','tree_single_A','tree_single_B','waterplant_A']) matDe[n]=conViento(material, 0.02);
}
// Textura de oleaje generada en el momento
function mapaOlas() {
  const N=128, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'), img=x.createImageData(N,N), T=Math.PI*2/N;
  const h=(i,j)=>Math.sin(i*T*3+j*T)*0.5+Math.sin(j*T*5-i*T*2)*0.3+Math.sin((i+j)*T*7)*0.2;
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) { const k=(j*N+i)*4, dx=(h(i+1,j)-h(i-1,j))*2.2, dy=(h(i,j+1)-h(i,j-1))*2.2, l=Math.hypot(dx,dy,1);
    img.data[k]=(-dx/l*0.5+0.5)*255; img.data[k+1]=(-dy/l*0.5+0.5)*255; img.data[k+2]=(1/l*0.5+0.5)*255; img.data[k+3]=255; }
  x.putImageData(img,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;
}
const olas = mapaOlas();
const matAgua = new THREE.MeshStandardMaterial({color:0x2f6d80, roughness:0.16, metalness:0.3, normalMap:olas, normalScale:new THREE.Vector2(0.7,0.7)});
let superficie=null, ranAgua=new Map();
function crearAgua() {
  const ancho=COLS*2+3, largo=FILAS*1.7320508+3, g=new THREE.PlaneGeometry(ancho,largo,Math.round(ancho/1.2),Math.round(largo/1.2)).rotateX(-Math.PI/2).translate(ancho/2-2,-0.11,largo/2-2);
  const p=g.attributes.position, col=new Float32Array(p.count*3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(col,3));
  ranAgua=new Map(); for (let k=0;k<p.count;k++) { const i=celdaEn(Math.min(Math.max(p.getX(k),0),COLS*2-1), Math.min(Math.max(p.getZ(k),0),(FILAS-1)*1.732)); if (!ranAgua.has(i)) ranAgua.set(i,[]); ranAgua.get(i).push(k); }
  matAgua.vertexColors=true; superficie=new THREE.Mesh(g, matAgua); superficie.frustumCulled=false; superficie.receiveShadow=true; grupoMapa.add(superficie);
}
let alta = true;
function calidad(v) {
  alta=v; render.setPixelRatio(v?nitidez:1); sol.castShadow=v; medir();
  for (const m of Object.values(inst)) if (['mata','flor','arbusto','piedrita'].includes(m.nombre)) m.visible=v;
}

// ============================ TERRENO ============================
let grupoMapa = null, inst = {}, ranura = [], nieblaSucia = true, suelo3d = null;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0,1,0), color = new THREE.Color();
function crearTerreno() {
  if (grupoMapa) escena.remove(grupoMapa);
  suelo3d=null;
  grupoMapa = new THREE.Group(); escena.add(grupoMapa); inst = {}; ranura = Array.from({length:TOTAL},()=>[]);
  const listas = {}, al = dado(S.semilla+5), manchas = ruidoCon(S.semilla+21);
  const poner = (nombre, i, dx, dz, y, esc, giro, tinte) => { const [a,b]=pos(i), k=nombre+'|'+((a/16)|0)+'_'+((b/16)|0); (listas[k] = listas[k]||[]).push({i,dx,dz,y,esc,giro,tinte}); };
  for (let i=0;i<TOTAL;i++) {
    const t=tiles[i], v=0.9+al()*0.16;
    if (t==='puente') { const lado=[0,1,2].find(k=>{ const [a,b]=pos(i), j=celdaEn(a+Math.cos(k*Math.PI/3)*2, b+Math.sin(k*Math.PI/3)*2), h=celdaEn(a-Math.cos(k*Math.PI/3)*2, b-Math.sin(k*Math.PI/3)*2); return !['agua','monte','puente'].includes(tiles[j]) && !['agua','monte','puente'].includes(tiles[h]); }) ?? 0; poner('puente',i,0,0,0,1,-lado*Math.PI/3,[1,1,1]); continue; }
    if (t==='agua') { if (al()<0.05) poner(al()<0.5?'waterlily_A':'waterplant_A',i,al()-0.5,al()-0.5,-0.16,1,al()*6,[1,1,1]); continue; }
    const [px,pz]=pos(i), mancha=manchas(px/7,pz/7), seco=manchas(px/15+9,pz/15+4), tono=0.82+mancha*0.36;
    if (t==='pasto'||t==='colina') { const n=al()<0.55?1+((al()*3)|0):0; for (let k=0;k<n;k++) { const g=0.8+al()*0.5; poner('mata',i,(al()-0.5)*1.5,(al()-0.5)*1.5,0,0.8+al()*0.9,al()*6,[0.17*g,0.27*g,0.07*g]); }
      if (mancha>0.62 && al()<0.3) { const c=[[1,0.85,0.2],[1,0.35,0.4],[0.95,0.95,1],[0.6,0.45,1]][(al()*4)|0]; for (let k=0;k<4;k++) poner('flor',i,(al()-0.5)*1.3,(al()-0.5)*1.3,0,0.4+al()*0.3,0,c); }
      if (al()<0.07) poner('arbusto',i,(al()-0.5),(al()-0.5),0,0.8+al()*0.7,al()*6,[0.12,0.3+al()*0.1,0.09]);
      if (al()<0.09) poner('piedrita',i,(al()-0.5)*1.4,(al()-0.5)*1.4,0,0.7+al()*1.2,al()*6,[0.42,0.4,0.36]); }
    else if (t==='bosque') for (let k=0;k<2;k++) poner('arbusto',i,(al()-0.5)*1.4,(al()-0.5)*1.4,0,0.7+al()*0.6,al()*6,[0.07,0.2,0.08]);
    if (t==='bosque') poner(['trees_A_large','trees_B_large','trees_A_medium'][(al()*3)|0],i,(al()-0.5)*0.9,(al()-0.5)*0.9,0,0.9+al()*0.35,al()*6.28,[1,1,1]);
    else if (t==='monte') poner(['mountain_A_grass_trees','mountain_B_grass','mountain_C'][(al()*3)|0],i,(al()-0.5)*0.6,(al()-0.5)*0.6,0,0.95+al()*0.45,al()*6.28,[1,1,1]);
    else if (t==='piedra'||t==='oro'||t==='hierro') { const tn = t==='oro'?[2.6,1.9,0.35]:t==='hierro'?[1.25,0.62,0.45]:[1,1,1];
      ['rock_single_A','rock_single_B','rock_single_D'].forEach((n,k)=>poner(n,i,Math.cos(k*2.1)*0.45,Math.sin(k*2.1)*0.45,0,1.5+al()*0.6,al()*6,tn)); }
    else if (al()<0.035) poner(al()<0.5?'tree_single_A':'tree_single_B',i,al()-0.5,al()-0.5,0,0.8+al()*0.4,al()*6,[1,1,1]);
  }
  for (const [clave,l] of Object.entries(listas)) {
    const n=clave.split('|')[0]; if (!geo[n]) continue;
    const chico=['mata','flor','arbusto','piedrita'].includes(n);
    const m = new THREE.InstancedMesh(geo[n], matDe[n]||material, l.length); m.receiveShadow=true; m.castShadow = !['mata','flor','piedrita'].includes(n); m.nombre=n; if (chico) m.visible=alta;
    l.forEach((o,k) => ranura[o.i].push({m:clave, n, k, ...o}));
    inst[clave]=m; grupoMapa.add(m);
  }
  suelo3d=crearSuelo({tiles, celdaEn, ocupado:()=>ocupado, ruido:ruidoCon(S.semilla+77), COLS, FILAS, altura, pisado}); grupoMapa.add(suelo3d.malla);
  crearAgua();
  // Mar alrededor del mapa
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(900,900), new THREE.MeshStandardMaterial({color:0x24566a, roughness:0.18, metalness:0.3, normalMap:(()=>{ const t=olas.clone(); t.repeat.set(160,160); olasMar=t; return t; })()}));
  mar.rotation.x=-Math.PI/2; mar.position.set(COLS, -0.75, FILAS*0.866); grupoMapa.add(mar);
  nubes = [];
  nieblaSucia = true;
  for (let i=0;i<TOTAL;i++) pintarCelda(i);
  for (const m of Object.values(inst)) { m.computeBoundingSphere(); m.boundingSphere.radius+=3; }
}
let nubes = [], olasMar=null;
// Lo no explorado se ve oscuro y sin detalle; los edificios ocultan la decoración de su casilla
function pintarCelda(i, repintarSuelo) {
  const [x,z]=pos(i), visible=visto[i], tapada=ocupado.has(i)||reserva.has(i);
  if (suelo3d) suelo3d.pintar(i, !visible?0.13:ve[i]?1:0.62, repintarSuelo);
  if (superficie && ranAgua.has(i)) { const a=superficie.geometry.attributes.color, b=!visto[i]?0.13:(ve[i]?1:0.6); for (const k of ranAgua.get(i)) a.setXYZ(k,b,b,b); a.needsUpdate=true; }
  for (const o of ranura[i]) {
    const base = o.m.startsWith('hex_'), m=inst[o.m]; if (!m) continue;
    const gone = (o.n==='puente' && tiles[i]!=='puente') || (/^(trees_|arbusto)/.test(o.m) && S?.soc?.talado[i]) || (/^(trees_|arbusto)/.test(o.m) && S?.soc?.plantones.some(p=>p.i===i));
    const bajo = !base && tapado(pos(i)[0]+o.dx, pos(i)[1]+o.dz);
    const esc = base ? 1 : (visible && !tapada && !gone && !bajo ? o.esc : 0);
    M4.compose(V.set(x+o.dx, o.y+altura(x+o.dx,z+o.dz), z+o.dz), Q.setFromAxisAngle(Y,o.giro), E.setScalar(esc)); m.setMatrixAt(o.k, M4);
    const f = !visible ? 0.13 : ve[i] ? 1 : 0.62; m.setColorAt(o.k, color.setRGB(o.tinte[0]*f, o.tinte[1]*f, o.tinte[2]*f));
    m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true;
  }
}
function actualizarNiebla() {
  const antes = ve; ve = new Uint8Array(TOTAL);
  const mira = (i, radio) => { const [x,z]=pos(i); const r=Math.ceil(radio/1.6); const c=i%COLS, f=(i/COLS)|0;
    for (let b=f-r;b<=f+r;b++) for (let a=c-r;a<=c+r;a++) { if (a<0||b<0||a>=COLS||b>=FILAS) continue; const j=idx(a,b), [p,q]=pos(j); if ((p-x)**2+(q-z)**2 <= radio*radio) ve[j]=1; } };
  for (const e of edificios) if (e.equipo===0) mira(e.i, (e.tipo==='castillo'?17:e.tipo==='torre'?14:9)+R.bono(0,'vista'));
  for (const u of unidades) if (u.equipo===0 && u.vida>0) mira(u.celda, UNIDADES[u.tipo].vista+2+R.bono(0,'vista'));
  for (const p of S.pueblos||[]) if (p.dueno===0) mira(p.i, 11);
  let cambios=0;
  for (let i=0;i<TOTAL;i++) { const nuevo = ve[i] && !visto[i]; if (nuevo) visto[i]=1; if (nieblaSucia || nuevo || ve[i]!==antes[i]) { pintarCelda(i); cambios++; } }
  nieblaSucia=false; if (cambios) miniSucio=true;
}

// ============================ EDIFICIOS ============================
const eq = e => S.equipos[e];
const geoFuego = new THREE.ConeGeometry(0.14,0.46,6).translate(0,0.23,0), matFuego = new THREE.MeshBasicMaterial({color:0xff7a1a, transparent:true, opacity:0.85, depthWrite:false});
const nivelVida = equipo => eq(equipo).mejoras.includes('murosaltos') ? 1.25 : 1;
function puedePagar(equipo, coste) { return Object.entries(coste).every(([k,v]) => eq(equipo).res[k] >= v); }
function pagar(equipo, coste) { if (!puedePagar(equipo,coste)) return false; for (const [k,v] of Object.entries(coste)) eq(equipo).res[k]-=v; return true; }
const falta = coste => Object.entries(coste).filter(([k,v])=>eq(0).res[k]<v).map(([k,v])=>`${Math.ceil(v-eq(0).res[k])} ${ICO[k]} ${k}`).join(', ');
const costeTexto = c => Object.entries(c).map(([k,v])=>v+' '+ICO[k]).join(' ');
const castilloDe = e => edificios.find(b => b.equipo===e && b.tipo==='castillo' && b.listo);
function porQueNo(equipo, tipo, i, x, z, op={}) {
  const d=EDIFICIOS[tipo];
  if (equipo===0) { const no=R.falta(tipo); if (no) return no; if (d.gente && !S.libre && poblacion(0)<d.gente) return `Junta ${d.gente} habitantes (tienes ${poblacion(0)})`; }
  else if (eq(equipo).era < d.era) return `Requiere la era ${ERAS[d.era]}`;
  if (tipo==='puerto' && equipo===0 && S.libre && !R.tiene('navegacion')) return 'Investiga Navegación';
  if (d.requiere && !edificios.some(b=>b.equipo===equipo&&b.tipo===d.requiere&&b.listo)) return `Primero construye: ${EDIFICIOS[d.requiere].n}`;
  if (i===undefined) return '';
  if (x===undefined) [x,z]=ajustar(tipo,...pos(i));
  const rad=radioDe(tipo), llano=(a,b)=>{ const k=celdaEn(a,b); return k>=0 && (tiles[k]==='pasto'||tiles[k]==='colina'); };
  if ((ocupado.has(i) && !op.comb && ocupado.get(i)!==op.ignora) || reserva.has(i) || [[0,0],[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[0,1],[-1,0],[0,-1]].some(([a,b])=>!llano(x+a*rad*0.8, z+b*rad*0.8))) return 'Busca un terreno plano y despejado';
  if (S.pueblo?.mesa!==undefined && Math.hypot(pos(S.pueblo.mesa)[0]-x, pos(S.pueblo.mesa)[1]-z)<rad+0.5) return 'Ahí está la mesa del consejo';
  if (edificios.some(o=>o!==op.ignora && (tipo==='muralla'&&o.tipo==='muralla' ? Math.hypot(o.x-x,o.z-z)<1.5 : partesDe(o).some(([a,b])=>Math.abs(a-x)<rad+radioDe(o.tipo)-0.05 && Math.abs(b-z)<rad+radioDe(o.tipo)-0.05)))) return 'Se encima con otro edificio';
  if (!edificios.some(b => b.equipo===equipo && (b.tipo==='castillo'||b.tipo==='torre') && dist(b.i,i) <= (b.tipo==='castillo'?19:11)) && !(equipo===0 && (S.pueblos||[]).some(p=>p.dueno===0&&dist(p.i,i)<=7))) return 'Está fuera de tu territorio (una torre lo amplía)';
  if (op.comb) return '';
  if (d.junta && !vecinos(i).some(hondo)) return 'Debe estar pegado al agua';
  if (d.junto && !d.junta && !anillo(i,2).some(j=>d.junto.includes(tiles[j]))) return `Debe estar junto a: ${d.junto.join(', ')}`;
  return '';
}
function crearEdificio(tipo, equipo, i, listo=false, datos={}) {
  const d=EDIFICIOS[tipo], [px,pz]=ajustar(tipo,...pos(i)), e={id:idSig++, cuerpo:true, x:px, z:pz, tipo, equipo, i, listo, avance:listo?1:0, vida:0, cola:[], reloj:0, giro:0, nivel:1, ...datos};
  e.max = d.vida*nivelVida(equipo)*Math.pow(1.35,e.nivel-1)*(e.partes?.length||1); if (!datos.vida) e.vida = listo ? e.max : e.max*0.15;
  if (tipo==='mina' && !e.produce) { const j = anillo(i,2).find(j=>['oro','hierro','piedra'].includes(tiles[j])); e.produce = j===undefined?'piedra':tiles[j]; }
  if (d.produce) e.produce = d.produce;
  if (e.cupo===undefined) e.cupo = d.obreros||0;
  edificios.push(e); taparVias(e);
  ocupado.set(i,e); vestir(e); for (const k of [i,...vecinos(i)]) pintarCelda(k, true);
  return e;
}
function vestir(e, rehacer) {
  if (rehacer) escena.remove(e.grupo);
  const d=EDIFICIOS[e.tipo], [x,z]=sitio(e), col=EQUIPOS[e.equipo].color;
  const g = new THREE.Group(); g.position.set(x,altura(x,z),z);
  const nombre = malEdificio(e.tipo==='muralla'?'wall_straight':d.modelo, col, estiloDe(e.equipo), e.nivel||1);
  e.aspas=null; e.llamas=null;
  // con dos o más módulos terminados es un solo edificio con diseño propio
  const l=ladoDe(e.tipo), todas=e.partes||[[0,0]], listas=e.anexo!==undefined?todas.slice(0,-1):todas;
  e.complejo = e.tipo!=='muralla' && listas.length>1;
  // hacia dónde mira: 0 sur, 1 este, 2 norte, 3 oeste
  let frente=GIRABLE(e.tipo) ? (e.frente||0) : 0, cuerpo;
  if (e.complejo) {
    const celdas=listas.map(([a,b])=>[Math.round(a/l), Math.round(b/l)]);
    // en una fila, la fachada siempre va a lo largo (nunca en la punta)
    const ancho=Math.max(...celdas.map(c=>c[0]))-Math.min(...celdas.map(c=>c[0])), fondo_=Math.max(...celdas.map(c=>c[1]))-Math.min(...celdas.map(c=>c[1]));
    if (ancho>fondo_ && frente%2) frente=(frente+1)%4; else if (fondo_>ancho && !(frente%2)) frente=(frente+1)%4;
    // el modelo se arma mirando al sur y luego se gira completo
    const local=celdas.map(([a,b])=>[[a,b],[-b,a],[-a,-b],[b,-a]][frente]);
    cuerpo=malla(modeloComplejo(geo, e.tipo, col, estiloDe(e.equipo), e.nivel||1, local));
  } else cuerpo=malla(nombre, d.escala||1);
  const rumbo=frente*Math.PI/2; cuerpo.rotation.y=rumbo;
  if (e.tipo!=='muralla') { const culto=estiloDe(e.equipo);
    const suelo=culto==='mexica'||culto==='andalusi'?0xbfa57a:culto==='nordica'?0x6f665a:0x948a78;
    const hay=(a,b)=>todas.some(q=>Math.abs(q[0]-a)<0.1&&Math.abs(q[1]-b)<0.1);
    for (const [a,b] of todas) {
      pieza(g, caja(todas.length>1?l:l-0.08, 0.05, todas.length>1?l:l-0.08), suelo, a,0.025,b).castShadow=false;
      for (const u of [-1,1]) for (const v of [-1,1]) if (!hay(a+u*l,b) && !hay(a,b+v*l)) pieza(g, caja(0.13,0.14,0.13), 0x5c5348, a+u*(l/2-0.1), 0.07, b+v*(l/2-0.1)); }
    cuerpo.position.y=0.03; }
  if (e.nivel>1 && e.tipo!=='muralla' && e.tipo!=='castillo' && !e.complejo) for (let k=1;k<e.nivel;k++) { const b=malla(`flag_${col}`,1.3); b.position.set(k===1?-1.05:1.05, 0, -0.45); g.add(b); } g.add(cuerpo); e.cuerpo=cuerpo;
  const extra = (n,a,b,esc=1,giro=0,y=0) => { const m=malla(n,esc), [x_,z_]=girar(a,b,frente); m.position.set(x_,y,z_); m.rotation.y=giro+rumbo; g.add(m); return m; };
  const fijo = (n,a,b,esc) => { const m=malla(n,esc); m.position.set(a,0,b); g.add(m); return m; };
  if (e.complejo) { const fuego=e.tipo==='herreria'; if (fuego) { e.fuego=new THREE.PointLight(0xff7a20, 6, 4); e.fuego.position.set(0,0.5,0.9); g.add(e.fuego); } }
  else {
  if (e.tipo==='granja') { e.aspas=extra('aspas',0,0.47,1,0,1.02); }
  if (e.tipo==='granja') for (let k=0;k<6;k++) { const a=k*Math.PI/3; extra('building_grain', Math.cos(a)*0.75, Math.sin(a)*0.75, 0.42, a); }
  if (e.tipo==='cuartel') { extra('tent',-0.85,0.65,0.8,0.6); extra('weaponrack',0.85,0.75,1.4,-0.5); }
  if (e.tipo==='arqueria') { extra('target',0.9,0.8,1.3,-0.6); extra('target',0.45,1.0,1.3,-0.3); }
  if (e.tipo==='herreria') { extra('weaponrack',-0.85,0.7,1.3,0.6); extra('crate_A_big',0.9,0.6,1.1); extra('barrel',0.8,0.95,1.2);
    const fuego=new THREE.PointLight(0xff7a20, 6, 4); fuego.position.set(0.2,0.5,0.9); g.add(fuego); e.fuego=fuego; }
  if (e.tipo==='establo') { for (let k=-1;k<=1;k++) extra('fence_wood_straight', k*0.62, 1.0, 0.32); const c=caballo(0x7a4a26); c.position.set(-0.75,0,0.55); c.rotation.y=1.2; g.add(c); extra('sack',0.85,0.65,1.3); }
  if (e.tipo==='aserradero') { extra('resource_lumber',0.8,0.85,1.3,0.4); extra('wheelbarrow',-0.85,0.8,1.2,1); }
  if (e.tipo==='mina') { extra('wheelbarrow',0.8,0.9,1.2,-0.8); extra('resource_stone',-0.8,0.9,1.3); }
  if (e.tipo==='puerto') { const w=vecinos(e.i).find(hondo); if (w!==undefined) { const [a,b]=pos(w), [px,pz]=sitio(e); for (let k=1;k<=4;k++) pieza(g, caja(0.5,0.08,0.28), 0x8a5a30, (a-px)*k*0.22, 0.04, (b-pz)*k*0.22).rotation.y=-Math.atan2(b-pz,a-px)+Math.PI/2; } extra('crate_A_big',0.9,0.7,1.1); }
  if (e.tipo==='juzgado') { [-0.55,0.55].forEach(x=>pieza(g, new THREE.CylinderGeometry(0.09,0.11,0.9,8), 0xe8e2d0, x,0.45,0.85)); pieza(g, caja(1.4,0.12,0.22), 0xe8e2d0, 0,0.96,0.85); }
  if (e.tipo==='muralla') { const lado = vecinos(e.i).find(j=>['muralla','torre'].includes(ocupado.get(j)?.tipo)); if (lado!==undefined) { const [a,b]=pos(lado); g.rotation.y = -Math.atan2(b-z, a-x); }
    else g.rotation.y = e.giro; cuerpo.scale.set(1.05,1.1,1); }
  }
  const palo=new THREE.Group(); pieza(palo, caja(0.05,0.45,0.05), 0x4a2f18, 0,0.22,0); palo.flama=new THREE.Mesh(geoFlama, matFlama); palo.flama.position.y=0.52; palo.add(palo.flama); palo.position.set(e.tipo==='castillo'?-0.7:0.55, 0, e.tipo==='muralla'?0.55:e.tipo==='castillo'?1.45:0.95); g.add(palo); e.antorcha=palo;
  e.llamas=new THREE.Group(); [[-0.35,0.75,0.1],[0.3,0.95,-0.15],[0.05,0.55,0.4]].forEach(([a,b,c])=>{ const f=new THREE.Mesh(geoFuego, matFuego); f.position.set(a,b,c); e.llamas.add(f); }); e.llamas.visible=false; g.add(e.llamas);
  const pa = e.anexo!==undefined ? e.partes.at(-1) : [0,0];
  e.vivo_?.soltar(); e.vivo_ = crearAnimados(e, {rumbo, complejo:e.complejo, equipo:e.equipo, partes:listas}); e.vivo_.g.position.y=0.03; g.add(e.vivo_.g);
  e.andamio = fijo('building_scaffolding',pa[0],pa[1],0.8); e.tierra = fijo('building_dirt',pa[0],pa[1],0.9); e.tierra.castShadow=false;
  e.grupo=g; escena.add(g); avanceVisual(e);
  if (e.tipo==='muralla') for (const j of vecinos(e.i)) { const o=ocupado.get(j); if (o && o!==e && o.tipo==='muralla') { const [a,b]=sitio(e), [c,f]=pos(j); o.grupo.rotation.y=-Math.atan2(f-b, c-a); } }
}
function avanceVisual(e) {
  const obra = !e.listo;
  e.andamio.visible = e.tierra.visible = obra || e.anexo!==undefined;
  const d=EDIFICIOS[e.tipo], esc=e.complejo?1:(d.escala||1)*(1+0.045*((e.nivel||1)-1));
  if (e.tipo!=='muralla') { e.cuerpo.scale.set(esc, obra ? esc*Math.max(0.06,e.avance) : esc, esc);
  }
}
function destruir(e) {
  if (e.muerto) return; e.muerto=true;
  escena.remove(e.grupo); edificios.splice(edificios.indexOf(e),1); ocupado.delete(e.i); e.vivo_?.soltar(); if (e.listo) AL.perdido(e);
  const [x,z]=sitio(e), r=malla('building_destroyed'); r.position.set(x,0,z); escena.add(r); setTimeout(()=>{ escena.remove(r); }, 25000);
  for (let k=0;k<40;k++) chispa(x,0.6,z, k%2?0xff8a2a:0x6b6258, 2.5, 1.4);
  pintarCelda(e.i, true); sfx.derrumbe();
  seleccion = seleccion.filter(s=>s!==e);
  if (e.equipo===0) animo(-5);
  unidades.forEach(u=>{ if (u.dentro===e.id) u.dentro=null; });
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
  explorador:{m:['Rogue'], ocultar:/Crossbow|Throwable/},
  milicia:  {m:['Barbarian'], ocultar:/Offhand|Shield|2H_|Mug|Cape|Hat/},
  aldeano:  {m:['Barbarian','Rogue'], ocultar:/Offhand|Shield|2H_|Mug|Crossbow|Knife|Throwable|Cape/},
  espada:   {m:['Knight'], ocultar:/Offhand|2H_|Badge|Rectangle|Spike/},
  arquero:  {m:['Rogue_Hooded'], ocultar:/Knife|1H_Crossbow|Throwable/},
  caballero:{m:['Knight'], ocultar:/Offhand|2H_|Round|Rectangle|Spike/}
};
const matEquipo = {};
function tinte(mat, equipo) { const k=mat.uuid+equipo; if (!matEquipo[k]) { const m=mat.clone(); m.color.set(EQUIPOS[equipo].hex); matEquipo[k]=m; } return matEquipo[k]; }
const aro = new THREE.RingGeometry(0.19,0.23,20).rotateX(-Math.PI/2);
const aroSel = new THREE.RingGeometry(0.4,0.5,24).rotateX(-Math.PI/2);
const matAro = EQUIPOS.map(t=>new THREE.MeshBasicMaterial({color:t.hex, transparent:true, opacity:0.65, depthWrite:false}));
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
// compatibilidad: el resto del juego pide "monigotes"
function monigote(nombre, tipo, equipo, variante=0, estilo) { return persona(tipo, variante, equipo, estilo||estiloDe(equipo)); }
function carreta(c) {
  const g=new THREE.Group(); const mula=caballo(0x5a4636); mula.position.set(0,0,0.55); mula.scale.setScalar(0.85); g.add(mula); g.mula=mula;
  pieza(g, caja(0.42,0.07,0.6), 0x7a5634, 0,0.3,-0.25); [-0.2,0.2].forEach(x=>pieza(g, caja(0.03,0.14,0.6), 0x5a3b22, x,0.4,-0.25));
  pieza(g, caja(0.34,0.2,0.3), 0xb99a68, 0,0.45,-0.34); pieza(g, caja(0.2,0.16,0.18), 0x8a5a30, 0.02,0.43,-0.08); pieza(g, caja(0.3,0.04,0.22), c, 0,0.57,-0.34);
  g.ruedas=[-0.26,0.26].map(x=>{ const w=pieza(g, new THREE.CylinderGeometry(0.17,0.17,0.05,12).rotateZ(Math.PI/2), 0x3c2714, x,0.17,-0.3); pieza(w, caja(0.06,0.3,0.035), 0x9a7040, 0,0,0); return w; });
  [-0.13,0.13].forEach(x=>pieza(g, caja(0.025,0.025,0.55), 0x4a2f18, x,0.36,0.25));
  return g;
}
function crearUnidad(tipo, equipo, x, z, datos={}) {
  const d=UNIDADES[tipo];
  const u={id:idSig++, tipo, equipo, x, z, giro:0, camino:null, destino:null, obj:null, orden:null, pref:'auto', nombre: tipo==='aldeano'?uno(NOMBRES):undefined, fase:'', t:0, cd:0, carga:null, oficio:null, anim:'', celda:celdaEn(x,z), ...datos};
  u.max = d.vida * (tipo!=='aldeano' && tipo!=='noble' && eq(equipo).mejoras.includes('armaduras') ? 1.25 : 1); if (u.vida===undefined) u.vida=u.max;
  const g=new THREE.Group();
  if (tipo==='catapulta') { u.maquina=catapultaModelo(EQUIPOS[equipo].hex); g.add(u.maquina); }
  else if (tipo==='barco') { u.nave=barcoModelo(EQUIPOS[equipo].hex); g.add(u.nave); }
  else if (tipo==='noble') vestirNoble(u, g, equipo);
  else if (tipo==='caravana') { u.carro=carreta(EQUIPOS[equipo].hex); g.add(u.carro); }
  else {
    const estilo = ['espada','caballero'].includes(tipo) && u.id%7===0 ? 'guardia' : tipo;   // abanderados
    Object.assign(u, persona(estilo, u.id, equipo, estiloDe(equipo)));
        g.add(u.o);
  }
  const a=new THREE.Mesh(aro, matAro[equipo]); a.position.y=0.03; if (tipo==='caballero'||tipo==='catapulta') a.scale.setScalar(1.6); g.add(a);
  u.marca=new THREE.Mesh(aroSel, matSel); u.marca.position.y=0.04; u.marca.visible=false; g.add(u.marca);
  g.position.set(x,0,z); u.grupo=g; escena.add(g); unidades.push(u); animar(u, 'Idle'); if (u.heroe && u.o) u.o.scale.setScalar(0.43);
  return u;
}
function animar(u, nombre, ritmo=1) {
  if (!u.acciones) return;
  const a=u.acciones[nombre] || u.acciones.Idle; if (!a) return;
  a.timeScale=ritmo;
  if (u.anim===nombre) return;
  const antes=u.acciones[u.anim]; u.anim=nombre; a.reset(); a.enabled=true;
  if (nombre==='Death_A') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished=true; }
  a.fadeIn(0.18).play(); if (antes && antes!==a) antes.fadeOut(0.18);
}
function quitar(u) { escena.remove(u.grupo); const k=unidades.indexOf(u); if (k>=0) unidades.splice(k,1); seleccion=seleccion.filter(s=>s!==u); }

function barcoModelo(c) {
  const g=new THREE.Group(); pieza(g, caja(0.62,0.26,1.25), 0x6d4523, 0,0.14,0); pieza(g, new THREE.ConeGeometry(0.44,0.6,4).rotateX(Math.PI/2).rotateZ(Math.PI/4).scale(1,0.42,1), 0x6d4523, 0,0.14,0.9);
  pieza(g, caja(0.7,0.08,1.3), 0x8a5a30, 0,0.3,0); pieza(g, caja(0.5,0.26,0.36), 0x8a5a30, 0,0.44,-0.45); pieza(g, caja(0.05,1.3,0.05), 0x4a2f18, 0,0.95,0.1);
  pieza(g, caja(0.9,0.72,0.04), 0xf2ead6, 0,1.05,0.14); pieza(g, caja(0.9,0.18,0.05), c, 0,1.05,0.15); pieza(g, caja(0.3,0.16,0.02), c, 0.17,1.68,0.1);
  return g;
}
// Los barcos comercian entre su puerto y mar abierto, y disparan a la costa enemiga
function navegar(u, dt) {
  u.cd-=dt;
  if (u.cd<=0) { u.cd=2; const o=unidades.find(o=>hostil(u.equipo,o.equipo)&&atacable(o)&&Math.hypot(o.x-u.x,o.z-u.z)<6.5); if (o) disparar(u.x,0.9,u.z,o,14*(1+R.bono(u.equipo,'ataque')),false,u.equipo); }
  if (andar(u,dt)) return;
  if (u.orden) { u.orden=null; return; }
  if (u.auto===false) return;
  u.ocio=(u.ocio||0)-dt; if (u.ocio>0) return; u.ocio=2;
  const puerto=edificios.find(e=>e.equipo===u.equipo&&e.tipo==='puerto'&&e.listo); if (!puerto) return;
  if (u.lejos) { u.lejos=false; const w=vecinos(puerto.i).find(hondo); if (w!==undefined) ir(u,...pos(w)); }
  else { if (u.viajo) { eq(u.equipo).res.oro+=18; if (u.equipo===0) flota(u.x,1.5,u.z,'+18 🪙'); } u.viajo=true; u.lejos=true; const l=anillo(u.celda,14).filter(i=>hondo(i)&&dist(i,u.celda)>10); if (l.length) ir(u,...pos(uno(l))); }
}
// ============================ CAMINOS (A*) ============================
const hondo = i => tiles[i]==='agua';
const puerta = (i, equipo) => { const e=ocupado.get(i); return equipo!==undefined && e?.tipo==='muralla' && e.equipo===equipo; };
const libre = (i, equipo) => tiles[i]!=='agua' && tiles[i]!=='monte' && !reserva.has(i) && (!ocupado.has(i) || puerta(i,equipo));
const transitable = (i, equipo) => tiles[i]!=='agua' && tiles[i]!=='monte' && (!ocupado.has(i) || ocupado.get(i).equipo===equipo);
function buscarCamino(a, b, equipo, pasa=transitable) {
  if (a<0||b<0) return null; if (a===b) return [];
  const de=new Map([[a,-1]]), g=new Map([[a,0]]), pila=[[0,a]];
  const meter=(p,n)=>{ pila.push([p,n]); let k=pila.length-1; while (k>0) { const m=(k-1)>>1; if (pila[m][0]<=pila[k][0]) break; [pila[m],pila[k]]=[pila[k],pila[m]]; k=m; } };
  const sacar=()=>{ const s=pila[0], u=pila.pop(); if (pila.length) { pila[0]=u; let k=0; for(;;) { let h=2*k+1; if (h>=pila.length) break; if (h+1<pila.length && pila[h+1][0]<pila[h][0]) h++; if (pila[k][0]<=pila[h][0]) break; [pila[k],pila[h]]=[pila[h],pila[k]]; k=h; } } return s; };
  let cerca=a, dc=dist(a,b), vueltas=0;
  while (pila.length && vueltas++ < 6000) {
    const x=sacar()[1];
    if (x===b) { cerca=b; break; }
    const h=dist(x,b); if (h<dc) { dc=h; cerca=x; }
    for (const v of vecinos(x)) {
      if (!pasa(v,equipo) && v!==b) continue;
      const c=g.get(x) + (tiles[v]==='bosque'?2.8:viasCelda.has(v)&&equipo===0?1.3:2) + (pasa===transitable && (reserva.has(v) || (ocupado.has(v) && !puerta(v,equipo))) ? 7 : 0);
      if (c < (g.get(v) ?? 1e9)) { g.set(v,c); de.set(v,x); meter(c+dist(v,b), v); }
    }
  }
  const camino=[]; for (let x=cerca; x!==a; x=de.get(x)) camino.push(x);
  return camino.reverse();
}
function ir(u, x, z) {
  const fin=celdaEn(x,z); if (fin<0) return;
  if (u.tipo==='barco') { const w=hondo(fin)?fin:anillo(fin,3).filter(hondo).sort((a,b)=>dist(a,fin)-dist(b,fin))[0]; if (w===undefined) return; const ruta=buscarCamino(u.celda,w,u.equipo,hondo); if (ruta) u.camino=ruta.filter(hondo).map(i=>pos(i)); return; }
  const c=buscarCamino(u.celda, fin, u.equipo); if (!c) return;
  u.camino=c.map(i=>u.equipo===0&&viasCelda.get(i)||pos(i));
  if (libre(fin,u.equipo) && (!c.length || c[c.length-1]===fin)) { if (u.camino.length) u.camino[u.camino.length-1]=[x,z]; else u.camino=[[x,z]]; }
  else if (ocupado.has(fin) && !puerta(fin,u.equipo) && u.camino.length) { const [a,b]=pos(fin), p=u.camino.length>1?u.camino[u.camino.length-2]:[u.x,u.z], l=Math.hypot(p[0]-a,p[1]-b)||1; u.camino[u.camino.length-1]=[a+(p[0]-a)/l*1.15, b+(p[1]-b)/l*1.15]; }
}
function empujar(u, dx, dz) { const i=celdaEn(u.x+dx,u.z+dz); if (i>=0 && (u.tipo==='barco'?hondo(i):libre(i,u.equipo))) { u.x+=dx; u.z+=dz; u.celda=i; } }
function andar(u, dt) {
  if (!u.camino || !u.camino.length) { u.atasco=0; return false; }
  const [x,z]=u.camino[0], dx=x-u.x, dz=z-u.z, d=Math.hypot(dx,dz);
  const paso=UNIDADES[u.tipo].vel * (tiles[u.celda]==='bosque'?0.75:u.equipo===0&&viasCelda.has(u.celda)?1.35:1) * (1+R.bono(u.equipo,'marcha')+(u.tipo==='caballero'?R.bono(u.equipo,'caballo'):0)) * (u.forma==='carga'?1.25:u.forma==='escudos'?0.8:1) * dt;
  // los puntos intermedios se dan por alcanzados antes, para no dar vueltas sobre ellos
  if (d<=Math.max(paso, u.camino.length>1?0.45:0.08)) { if (u.camino.length===1) { u.x=x; u.z=z; } u.camino.shift(); }
  else { u.x+=dx/d*paso; u.z+=dz/d*paso; u.giro=Math.atan2(dx,dz); }
  u.celda=celdaEn(u.x,u.z);
  // vigilante de atascos: si casi no avanza en 1.5 s, salta el punto que estorba
  u.reloj=(u.reloj||0)+dt;
  if (u.reloj>1.5) { if (u.ult && Math.hypot(u.x-u.ult[0],u.z-u.ult[1])<0.35) { u.atasco=(u.atasco||0)+1; const q=u.camino.shift(); if (u.atasco>1 && q) { u.x=q[0]; u.z=q[1]; u.celda=celdaEn(u.x,u.z); } } else u.atasco=0; u.reloj=0; u.ult=[u.x,u.z]; }
  return true;
}
// Nadie se queda dentro del agua o de una montaña
function rescatar(u) {
  if (u.tipo==='barco' || (tiles[u.celda]!=='agua' && tiles[u.celda]!=='monte')) return;
  for (let k=1;k<6;k++) { const j=anillo(u.celda,k).find(i=>libre(i)); if (j!==undefined) { [u.x,u.z]=pos(j); u.celda=j; u.camino=null; return; } }
}

// ============================ ALDEANOS ============================
function empleo(equipo) {
  const mios=unidades.filter(u=>u.tipo==='aldeano'&&u.equipo===equipo&&u.vida>0&&!u.recluta);
  const libreDe = u => !u.oficio && !u.orden && u.pref!=='libre';
  const sirve = (u,e) => u.pref==='auto' || u.pref===(e.produce||'');
  const cuantos=id=>mios.filter(u=>u.oficio===id).length;
  // 1) obras pendientes
  for (const e of edificios.filter(e=>e.equipo===equipo&&!e.listo)) { let n=cuantos(e.id); while (n < (e.tipo==='muralla'?1:2)) {
    const c = mios.filter(u=>libreDe(u)&&(u.pref==='auto'||u.pref==='construir')).sort((a,b)=>(b.pref==='construir')-(a.pref==='construir')||dist(a.celda,e.i)-dist(b.celda,e.i))[0]
      || mios.find(u=>{ const t=edificios.find(x=>x.id===u.oficio); return t&&t.listo&&u.pref==='auto'; })
      || (n===0 ? mios.find(u=>{ const t=edificios.find(x=>x.id===u.oficio); return !u.orden && u.pref!=='libre' && (!t||t.listo); }) : null);
    if (!c) break; c.oficio=e.id; c.suelto=null; c.fase=''; c.camino=null; n++; } }
  // 2) puestos: primero los que producen
  const puestos=edificios.filter(e=>e.equipo===equipo&&e.listo&&EDIFICIOS[e.tipo].obreros).sort((a,b)=>(b.produce?1:0)-(a.produce?1:0));
  for (const e of puestos) {
    let n=cuantos(e.id);
    while (n>e.cupo) { const c=mios.find(u=>u.oficio===e.id); c.oficio=null; c.fase=''; c.camino=null; n--; }
    while (n<e.cupo) { const c=mios.find(u=>libreDe(u)&&sirve(u,e)); if (!c) break; c.oficio=e.id; c.suelto=null; c.fase=''; c.camino=null; n++; }
  }
  // 3) quien tiene tarea asignada y no hay edificio, la hace a mano
  for (const u of mios) if (!u.oficio && !u.orden && ICO[u.pref] && !u.suelto) { u.suelto=u.pref; u.fase=''; }
}
const enPuesto = e => unidades.filter(u=>u.oficio===e.id && u.vida>0 && u.fase==='puesto').length;
// Asignar una tarea a un aldeano
function asignar(u, tarea) {
  Object.assign(u, {pref:tarea, oficio:null, suelto:null, fase:'', orden:null, camino:null, obj:null});
  if (ICO[tarea]) { const e=edificios.find(e=>e.equipo===u.equipo&&e.listo&&e.produce===tarea&&unidades.filter(x=>x.oficio===e.id).length<R.maxObreros(e));
    if (e) { u.oficio=e.id; e.cupo=Math.max(e.cupo, unidades.filter(x=>x.oficio===e.id).length); } else u.suelto=tarea; }
  u.dice={texto:{comida:'A sembrar',madera:'A talar',piedra:'A picar piedra',oro:'A buscar oro',hierro:'Por hierro',construir:'A construir',auto:'Donde haga falta',libre:'A descansar'}[tarea], t:3};
}
// Recolectar sin edificio: rinde menos y se entrega en el Ayuntamiento
function trabajarSuelto(u, dt) {
  const c=castilloDe(u.equipo); if (!c) return false;
  if (!u.fase) {
    let lugares = u.suelto==='comida' ? anillo(c.i,4).filter(j=>libre(j)&&dist(j,c.i)>3) : [];
    if (u.suelto!=='comida') { let mejor=-1, d=60; for (let i=0;i<TOTAL;i++) if (tiles[i]===RECURSO_EN[u.suelto] && visto[i]) { const k=dist(i,c.i); if (k<d) { d=k; mejor=i; } }
      if (mejor>=0) lugares=anillo(mejor,1).filter(j=>tiles[j]===RECURSO_EN[u.suelto]); }
    if (!lugares.length) { u.suelto=null; u.pref='auto'; u.dice={texto:'No encuentro dónde', t:3}; return false; }
    const [a,b]=pos(uno(lugares)); u.meta=[a+(Math.random()-0.5), b+(Math.random()-0.5)]; u.fase='ir'; ir(u,...u.meta);
  }
  const [ex,ez]=sitio(c);
  if (u.fase==='ir') { const m=andar(u,dt); animar(u, m?'Walking_A':'Idle'); if (!m) { u.fase='labor'; u.t=0; } }
  else if (u.fase==='labor') { animar(u, u.suelto==='comida'?'PickUp':'1H_Melee_Attack_Chop', 0.75); u.t+=dt; if (u.t>6) { u.fase='volver'; ir(u,ex,ez); } }
  else if (u.fase==='volver') { const m=andar(u,dt); animar(u, m?'Walking_A':'Idle');
    if (!m || Math.hypot(ex-u.x,ez-u.z)<1.5) { const n=Math.round(({comida:7,madera:6,piedra:4,oro:3,hierro:3}[u.suelto])*rinde(u.equipo,u.suelto)); eq(u.equipo).res[u.suelto]+=n; if (u.equipo===0) flota(ex,1.8,ez,`+${n} ${ICO[u.suelto]}`); u.fase=''; u.camino=null; } }
  return true;
}
// ---------- puestos de trabajo visibles en cada edificio ----------
// [x, z, mira x, mira z, animación, altura, chispa]  (posiciones relativas al edificio)
const PUESTOS = {
  panaderia: [[0.48,0.82, 0.48,0.4,'PickUp',0,0xffb020], [-0.2,0.76, -0.2,0.5,'Interact'], [-0.68,0.6, -0.2,0.5,'PickUp']],
  herreria:  [[0.05,0.68, 0.05,0.34,'1H_Melee_Attack_Chop',0,0xffb020], [0.46,0.56, 0.24,0.02,'Interact'], [-0.5,0.66, -0.85,0.7,'PickUp']],
  cuartel:   [[0.34,0.98, 0.34,0.62,'1H_Melee_Attack_Slice_Diagonal',0,0xd8c48a], [-0.3,0.82, 0.1,1.2,'Cheer'], [0.75,0.55, 0.34,0.62,'1H_Melee_Attack_Chop']],
  arqueria:  [[0.15,0.55, 0.9,0.8,'2H_Ranged_Shoot'], [-0.3,0.72, 0.45,1.0,'2H_Ranged_Shoot'], [-0.6,0.5, 0.45,1.0,'2H_Ranged_Shoot']],
  establo:   [[-0.4,0.72, -0.75,0.55,'Interact'], [0.45,0.82, 0.85,0.65,'PickUp'], [0,0.9, 0,1.0,'1H_Melee_Attack_Chop',0,0xa9743c]],
  mercado:   [[-0.42,-0.62, -0.42,0,'Interact'], [0.45,-0.56, 0.45,0,'Interact'], [0.35,0.78, -0.02,0.45,'Cheer']],
  taberna:   [[-0.1,0.95, -0.1,0.66,'Interact'], [0.45,0.82, 0.6,0.5,'PickUp'], [-0.55,0.8, -0.1,0.66,'Cheer']],
  iglesia:   [[0.12,0.92, 0.12,2,'Cheer'], [-0.36,0.9, -0.36,0.4,'Interact'], [0.62,0.6, 0.12,0.9,'Idle']],
  juzgado:   [[0,0.98, 0,2,'Interact'], [0.62,0.9, 0,0.98,'Idle'], [-0.62,0.9, 0,0.98,'Idle']],
  taller:    [[0.38,0.98, 0.38,0.3,'1H_Melee_Attack_Chop',0,0xa9743c], [0.86,0.3, 0.38,0.2,'1H_Melee_Attack_Chop'], [-0.1,0.6, 0.38,0.2,'PickUp']],
  torre:     [[0.02,0.43, 0.02,2,'Idle',1.72], [-0.43,0, -2,0,'Idle',1.72], [0.43,0, 2,0,'Idle',1.72]],
  puerto:    [[0.4,0.75, 0.9,0.7,'PickUp'], [-0.45,0.7, -0.45,2,'Interact'], [0,0.9, 0,2,'1H_Melee_Attack_Chop']],
  // productores: aquí procesan lo que traen
  granja:    [[-0.55,0.66, -0.8,0.2,'1H_Melee_Attack_Slice_Diagonal',0,0xe0bd55], [0.55,0.66, 0.8,0.2,'PickUp',0,0xe0bd55], [0,0.86, 0,0.4,'Interact',0,0xe0bd55]],
  aserradero:[[-0.05,0.34, -0.05,0,'1H_Melee_Attack_Chop',0,0xc79a5c], [0.55,0.9, 0.1,0.66,'Interact',0,0xc79a5c], [-0.62,0.62, -0.05,0.1,'PickUp']],
  mina:      [[0.34,0.68, 0,0.68,'PickUp'], [-0.34,0.6, 0,0.3,'1H_Melee_Attack_Chop',0,0xb9b9b9], [0.05,0.98, 0,0.68,'Interact']]
};
function puestoDe(u, e) {
  const l=PUESTOS[e.tipo]; if (!l) return null;
  const mios=unidades.filter(o=>o.oficio===e.id && o.vida>0), k=Math.max(0, mios.indexOf(u));
  const [dx_,dz_,mx_,mz_,anim,alto=0,color]=l[k%l.length], f=GIRABLE(e.tipo)&&!e.complejo?(e.frente||0):0, [dx,dz]=girar(dx_,dz_,f), [mx,mz]=girar(mx_,mz_,f), [x,z]=sitio(e), m=(EDIFICIOS[e.tipo].escala||1)*(1+0.045*((e.nivel||1)-1)), extra=((k/l.length)|0)*0.22;
  return {x:x+dx*m+extra, z:z+dz*m+extra, mx:x+mx*m, mz:z+mz*m, anim, alto:alto*m, color};
}
function irPuesto(u, p) { ir(u,p.x,p.z); if (!u.camino) u.camino=[]; const f=u.camino[u.camino.length-1]; if (!f || Math.hypot(f[0]-p.x,f[1]-p.z)>0.05) u.camino.push([p.x,p.z]); }
function laborar(u, p, dt, activo=true) {
  u.giro=Math.atan2(p.mx-u.x, p.mz-u.z); u.alto=p.alto;
  animar(u, activo?p.anim:'Idle', 0.85);
  if (activo && p.color && Math.random()<dt*2.5) { chispa(u.x+Math.sin(u.giro)*0.25, p.alto+0.3, u.z+Math.cos(u.giro)*0.25, p.color, 1.2, 0.45); if (u.equipo===0 && p.color===0xffb020) sfx.martillo(u.x,u.z); }
}

const RECURSO_EN = {comida:null, madera:'bosque', piedra:'piedra', oro:'oro', hierro:'hierro'};
function trabajar(u, dt) {
  const e=edificios.find(x=>x.id===u.oficio);
  if (!e) { u.oficio=null; u.fase=''; return false; }
  const [ex,ez]=sitio(e);
  if (!e.listo) {                                               // construir
    // se construye desde la orilla del lote (no desde el centro): así nadie se queda a un paso
    if (distLote(e,u.x,u.z)>0.6) {
      const r=radioDe(e.tipo)+0.25, [a,b]=partesDe(e).at(-1), tx=a+lim(u.x-a,-r,r), tz=b+lim(u.z-b,-r,r);
      u.obraT=(u.obraT||0)+dt;
      if (u.obraT>14) { u.x=tx; u.z=tz; u.celda=celdaEn(tx,tz); u.camino=null; }       // red de seguridad
      else { if (!u.camino?.length) { if (Math.hypot(tx-u.x,tz-u.z)<3) u.camino=[[tx,tz]]; else irPuesto(u,{x:tx,z:tz}); }
        const m=andar(u,dt); animar(u, m?'Running_A':'Idle'); if (!m) u.camino=null; }
    }
    else { u.camino=null; u.obraT=0; u.giro=Math.atan2(ex-u.x, ez-u.z); animar(u,'1H_Melee_Attack_Chop',0.8);
      const ritmo = (u.equipo===0 && S.pueblo.lider.rasgo==='constructor' ? 1.35 : 1) * (1+R.bono(u.equipo,'obra'));
      e.avance=Math.min(1, e.avance + ritmo*dt/EDIFICIOS[e.tipo].t/1.6); e.vida=Math.min(e.max, e.vida + e.max*0.85*dt/EDIFICIOS[e.tipo].t/1.6);
      u.t+=dt; if (u.t>0.8) { u.t=0; for (let k=0;k<5;k++) chispa(ex+(Math.random()-0.5),0.3,ez+(Math.random()-0.5), 0xcdb58c, 0.8, 0.8); if (e.equipo===0) sfx.martillo(u.x,u.z); }
      if (e.avance>=1) { e.listo=true; e.vida=e.max; if (e.equipo===0) { avisa(`${EDIFICIOS[e.tipo].n} terminado`); sfx.listo(); flota(ex,2,ez,'✅'); }
        unidades.filter(x=>x.oficio===e.id).forEach(x=>{ x.oficio=null; x.fase=''; }); }
      avanceVisual(e); }
    return true;
  }
  if (!EDIFICIOS[e.tipo].obreros) { u.oficio=null; return false; }
  if (!e.produce) {                                             // puesto fijo: instructor, herrero, guardia, tabernero
    const p=puestoDe(u,e) || {x:ex, z:ez+1.1, mx:ex, mz:ez, anim:'Interact', alto:0};
    if (u.fase!=='ir' && u.fase!=='puesto') { u.fase='ir'; irPuesto(u,p); }
    if (u.fase==='ir') { const m=andar(u,dt); animar(u, m?'Walking_A':'Idle'); if (!m) u.fase='puesto'; }
    else if (Math.hypot(p.x-u.x,p.z-u.z)>0.4) u.fase='';        // cambió el puesto (mejora o relevo)
    else laborar(u,p,dt);
    return true;
  }
  if (!u.fase) {                                                // escoger dónde trabajar
    let lugares;
    if (e.produce==='comida') lugares=vecinos(e.i).filter(j=>libre(j));
    else lugares=anillo(e.i,3).filter(j=>tiles[j]===RECURSO_EN[e.produce]).sort((a,b)=>dist(a,e.i)-dist(b,e.i)).slice(0,5);
    if (!lugares.length) { u.oficio=null; return false; }
    const j=uno(lugares), [a,b]=pos(j); u.cortado=j; u.meta=[a+(Math.random()-0.5)*0.9, b+(Math.random()-0.5)*0.9]; u.fase='ir'; ir(u,...u.meta);
  }
  if (u.fase==='ir') { const m=andar(u,dt); animar(u, m?'Walking_A':'Idle'); if (!m) { u.fase='labor'; u.t=0; } }
  else if (u.fase==='labor') {
    animar(u, e.produce==='comida'?'PickUp':'1H_Melee_Attack_Chop', 0.75); u.t+=dt;
    if (e.produce!=='comida' && Math.random()<dt*2.5) chispa(u.x+Math.sin(u.giro)*0.3, 0.35, u.z+Math.cos(u.giro)*0.3, e.produce==='madera'?0xa9743c:e.produce==='oro'?0xffd23f:0xb9b9b9, 1, 0.5);
    if (u.t>2.5) { u.fase='volver'; u.camino=null; const p=puestoDe(u,e); if (p) irPuesto(u,p); else ir(u,ex,ez); }
  } else if (u.fase==='volver') {
    const m=andar(u,dt); animar(u, m?'Walking_A':'Idle');
    if (!m) { u.fase='procesar'; u.t=0; u.camino=null; }
  } else if (u.fase==='procesar') {                             // trabaja en el propio edificio antes de entregar
    const p=puestoDe(u,e); if (p) laborar(u,p,dt); u.t+=dt;
    if (u.t>2.5) {
      const base = {comida:9, madera:8, piedra:6, oro:5, hierro:5}[e.produce];
      const n = base * 1.45 * rinde(u.equipo, e.produce) * (1+0.2*(e.nivel-1)) * (1+vecBono(e,'prod')) * (e.turbo>0?2:1) * (u.equipo===0?AL.cercania(e):1);
      eq(u.equipo).res[e.produce]+=n; if (e.produce==='madera' && u.equipo===0 && u.cortado!==undefined) N.talar(u.cortado, n); if (u.equipo===0) flota(ex,1.8,ez, `+${Math.round(n)} ${ICO[e.produce]}`);
      u.fase=''; u.camino=null;
    }
  }
  return true;
}

// ============================ COMBATE ============================
const esSoldado = u => !['aldeano','noble','explorador','barco','caravana'].includes(u.tipo);
const hostil = (a,b) => R.hostil(a,b);
const atacable = u => u.vida>0 && !u.dentro && u.tipo!=='noble';
const vivoObj = o => o && (o.cuerpo ? !o.muerto : o.vida>0 && !o.dentro);
const dondeEsta = o => o.cuerpo ? pos(o.i) : [o.x,o.z];
function dano(o, n) {
  if (!vivoObj(o)) return;
  if (!o.cuerpo) n*=(1-R.bono(o.equipo,'defensa')-bonoCultura(o.equipo,'defensa'))*(o.forma==='escudos'?0.7:1);
  o.vida-=n; o.herido=3;
  if (o.cuerpo) { if (o.vida<=0) destruir(o); return; }
  if (o.vida<=0) { N.caido(o); CH.caido(o); if (o.tipo==='caravana') { if (o.equipo===0) { avisa('🔥 Perdiste una caravana'); } else { eq(0).res.oro+=60; avisa('💰 Saqueaste una caravana: +60 de oro'); } o.carro.rotation.z=0.5; }
    if (o.equipo===0) animo(-1.2); o.vida=0; o.muriendo=2.4; o.camino=null; o.marca.visible=false; animar(o,'Death_A'); if (o.maquina) o.maquina.rotation.z=0.5; seleccion=seleccion.filter(s=>s!==o); }
}
function potencia(a, o) {
  const d=UNIDADES[a.tipo]; let n=d.dano;
  const m=eq(a.equipo).mejoras;
  if (m.includes('espadas') && (a.tipo==='espada'||a.tipo==='caballero')) n*=1.25;
  if (m.includes('flechas') && a.tipo==='arquero') n*=1.3;
  if (a.equipo===0 && S.pueblo.lider.rasgo==='guerrera') n*=1.15;
  n*=1+bonoCultura(a.equipo,'ataque'); if (a.heroe) n*=1.4; n*=CH.fuerza(a,o);
  if (a.equipo===0) { const l=PU.lealtad(); if (l>=3) n*=1.15; else if (l<=-3) n*=0.9; }
  // el terreno cuenta: altura, emboscada en el bosque y defensa de puentes
  if (!o.cuerpo) { if (tiles[a.celda]==='colina' && tiles[o.celda]!=='colina') n*=1.25; if (tiles[a.celda]==='bosque' && o.vida>=o.max) n*=1.6; if (tiles[o.celda]==='puente' && tiles[a.celda]!=='puente') n*=0.7; }
  if (cultura(a.equipo).k==='guerrera') n*=1.1;
  n*=1+R.bono(a.equipo,'ataque'); if (a.equipo===0 && S.furia>0) n*=1.2; if (a.forma==='carga') n*=1.12;
  if (o.cuerpo) n*= d.edificios || (a.tipo==='arquero'?0.35:0.8); else n*= d.fuerte?.[o.tipo] || (a.tipo==='catapulta'?0.6:1);
  return n;
}
const geoFlecha = new THREE.CylinderGeometry(0.015,0.015,0.42,4).rotateX(Math.PI/2);
function disparar(x,y,z, obj, n, piedra, quien=0) {
  const m = piedra ? malla('projectile_catapult',1.1) : new THREE.Mesh(geoFlecha, mate(0xf4ead0));
  const [a,b]=dondeEsta(obj);
  proyectiles.push({m, quien, x,y,z, a:a+(piedra?0:(Math.random()-0.5)*0.2), b, obj, n, t:0, dur:Math.max(0.25, Math.hypot(a-x,b-z)/(piedra?7:13)), arco:piedra?3.5:0.8, piedra});
  escena.add(m);
}
function buscarEnemigo(u, radio) {
  let mejor=null, d=radio;
  for (const o of unidades) if (hostil(u.equipo,o.equipo) && atacable(o)) { const k=Math.hypot(o.x-u.x,o.z-u.z)*(tiles[o.celda]==='bosque'?1.5:1); if (k<d) { d=k; mejor=o; } }
  if (u.tipo==='catapulta' || !mejor) for (const e of edificios) if (hostil(u.equipo,e.equipo)) { const [a,b]=sitio(e), k=Math.hypot(a-u.x,b-u.z)+(e.tipo==='muralla'?3:0); if (k<d) { d=k; mejor=e; } }
  return mejor;
}
function pelear(u, dt) {
  const d=UNIDADES[u.tipo], [a,b]=dondeEsta(u.obj), lejos=Math.hypot(a-u.x,b-u.z), alcance=d.alcance + CH.alcance(u) + (u.obj.cuerpo?1.05:0) + (u.tipo==='arquero'?R.bono(u.equipo,'alcance')+(u.forma==='linea'?1.5:0):0);
  u.cd-=dt;
  if (lejos>alcance) {
    u.t-=dt; if (!u.camino?.length || u.t<=0) { u.t=1; ir(u,a,b); }
    const avanza=andar(u,dt); animar(u, avanza?'Running_A':'Idle');
    if (!avanza && u.obj.tipo!=='muralla') { const m=edificios.find(e=>e.tipo==='muralla'&&hostil(u.equipo,e.equipo)&&dist(e.i,u.celda)<5); if (m) u.obj=m; }
    return;
  }
  u.camino=null; u.giro=Math.atan2(a-u.x,b-u.z);
  const atq = u.tipo==='arquero'?'2H_Ranged_Shoot':'1H_Melee_Attack_Slice_Diagonal';
  if (u.cd<=0) {
    u.cd=d.cad; u.golpe=0.5;
    if (u.acciones) { u.anim=''; animar(u, atq, 1.2); }
    if (u.tipo==='arquero') { const golpe=potencia(u,u.obj); N.experiencia(u,golpe); disparar(u.x,0.6,u.z,u.obj,golpe,false,u.equipo); sfx.flecha(u.x,u.z); }
    else if (u.tipo==='catapulta') { disparar(u.x,1,u.z,u.obj,potencia(u,u.obj),true,u.equipo); u.golpe=0.8; sfx.derrumbe(u.x,u.z); }
    else { const golpe=potencia(u,u.obj); dano(u.obj, golpe); N.experiencia(u,golpe); chispa(a+(u.x-a)*0.3,0.55,b+(u.z-b)*0.3, 0xffe9a0, 1.4, 0.35); sfx.choque(u.x,u.z); }
  }
}
function pensarUnidad(u, dt) {
  if (u.vida<=0) { u.muriendo-=dt; if (u.muriendo<=0) quitar(u); return; }
  u.golpe=Math.max(0,(u.golpe||0)-dt);
  if (u.obj && !vivoObj(u.obj)) { u.obj=null; u.camino=null; }
  const d=UNIDADES[u.tipo];
  if (u.dice) { u.dice.t-=dt; if (u.dice.t<=0) u.dice=null; }
  if (u.tipo==='noble') { vidaNoble(u,dt); return; }
  if (u.recluta) { irARecluta(u,dt); return; }
  if (u.tipo==='aldeano' && refugiarse(u,dt)) return;
  if (u.tipo==='barco') { navegar(u,dt); return; }
  if (u.tipo==='caravana') { M.caravana(u,dt); return; }
  if (u.tipo==='explorador') { if (!u.camino?.length && u.auto!==false && !u.orden) { u.ocio=(u.ocio||0)-dt; if (u.ocio<=0) { u.ocio=0.6; let m=-1,dm=1e9; for (let k=0;k<60;k++) { const i=azar(TOTAL); if (!visto[i]&&libre(i)) { const q=dist(i,u.celda); if (q<dm) { dm=q; m=i; } } } if (m>=0) ir(u,...pos(m)); } }
    const m=andar(u,dt); animar(u, m?'Running_A':'Idle'); if (!m) u.orden=null; return; }
  if (u.orden?.tipo==='ir') {                                   // orden del jugador: obedecer antes de pelear
    const m=andar(u,dt); animar(u, m?'Running_A':'Idle'); if (!m) u.orden=null; return;
  }
  if (!u.obj && esSoldado(u)) { u.busca=(u.busca||0)-dt; if (u.busca<=0) { u.busca=0.5+Math.random()*0.3; u.obj=buscarEnemigo(u, u.orden?.tipo==='atacar'?d.vista+1:d.vista); } }
  if (u.obj) { pelear(u,dt); return; }
  if (u.orden?.tipo==='atacar') { if (!u.camino?.length) { if (Math.hypot(u.orden.x-u.x,u.orden.z-u.z)<2) u.orden=null; else ir(u,u.orden.x,u.orden.z); } animar(u, andar(u,dt)?'Running_A':'Idle'); return; }
  if (u.tipo==='aldeano' && u.oficio && trabajar(u,dt)) return;
  if (u.tipo==='aldeano' && u.suelto && trabajarSuelto(u,dt)) return;
  if (esSoldado(u) && !u.camino?.length) { if (u.guardia && Math.hypot(u.guardia[0]-u.x,u.guardia[1]-u.z)>1) ir(u,...u.guardia);
    else if (u.patrulla) { u.ocio=(u.ocio||0)-dt; if (u.ocio<=0) { u.ocio=1+Math.random()*3; const c=castilloDe(u.equipo); if (c) { const j=uno(anillo(c.i,5).filter(j=>libre(j)&&dist(j,c.i)>5)); if (j!==undefined) ir(u,...pos(j)); } } } }
  const m=andar(u,dt);
  if (!m && u.tipo==='aldeano') { u.ocio=(u.ocio||0)-dt; if (u.ocio<=0) { u.ocio=4+Math.random()*7; const c=castilloDe(u.equipo); if (c) { const j=uno(anillo(c.i,2).filter(j=>libre(j))); if (j!==undefined) ir(u,...pos(j)); } } }
  animar(u, m?'Walking_A':'Idle');
}
function moverModelo(u, dt, t) {
  const g=u.grupo; if (u.alto && (u.fase!=='puesto' || !u.oficio || u.camino?.length || u.obj || u.dentro)) u.alto=0; g.position.set(u.x,(u.alto||0)+altura(u.x,u.z),u.z);
  let dif=u.giro-g.rotation.y; dif=Math.atan2(Math.sin(dif),Math.cos(dif)); g.rotation.y+=dif*Math.min(1,dt*10);
  const anda = u.camino?.length>0;
  if (u.nave) { u.nave.position.y=-0.2+Math.sin(t*2+u.id)*0.04; u.nave.rotation.z=Math.sin(t*1.6+u.id)*0.05; }
  if (u.carro) { if (anda) { u.carro.ruedas.forEach(w=>w.rotation.x+=dt*5); u.carro.mula.patas.forEach((p,k)=>{ const f=t*8+[0,Math.PI,Math.PI,0][k]; p.rotation.x=Math.sin(f)*0.45; p.rodilla.rotation.x=Math.max(0,Math.cos(f))*0.7; }); } else u.carro.mula.patas.forEach(p=>{ p.rotation.x=0; p.rodilla.rotation.x=0; }); }
  if (u.maquina) { if (anda) u.maquina.ruedas.forEach(r=>r.rotation.x+=dt*6); u.maquina.brazo.rotation.x = u.golpe>0 ? (u.golpe>0.45?(0.8-u.golpe)*4.4:u.golpe*3.4) : 0; }
  g.visible = !u.dentro && (u.equipo===0 || !!ve[u.celda]);
  if (g.visible && u.mixer && Math.hypot(u.x-vistaCam.x, u.z-vistaCam.z) < vistaCam.dist*1.4+6) u.mixer.update(dt);
}

// ============================ EDIFICIOS: producción, torres, iglesia ============================
const poblacion = e => unidades.filter(u=>u.equipo===e&&u.vida>0&&u.tipo!=='noble'&&u.tipo!=='caravana'&&!u.recluta).length + edificios.filter(b=>b.equipo===e).reduce((n,b)=>n+b.cola.filter(c=>UNIDADES[c]).length,0);
const tope = e => Math.min(160, R.bono(e,'pob') + edificios.filter(b=>b.equipo===e&&b.listo).reduce((n,b)=>n+(EDIFICIOS[b.tipo].pob?Math.round((EDIFICIOS[b.tipo].pob+(b.tipo==='casa'?3:6)*((b.nivel||1)-1))*modulos(b)*(modulos(b)>1?1.15:1))+vecBono(b,'pob'):0),0));
function encargar(e, que) {
  if (!e.listo) return 'El edificio sigue en obra';
  if (e.cola.length>=5) return 'La fila está llena';
  if (que==='era') { const n=eq(e.equipo).era+1; if (e.cola.includes('era')) return 'Ya estás avanzando'; if (!pagar(e.equipo,COSTE_ERA[n])) return 'No te alcanza'; e.cola.push('era'); return ''; }
  const coste = (UNIDADES[que]||MEJORAS[que]).coste;
  if (que==='aldeano' && poblacion(e.equipo)>=tope(e.equipo)) return 'Población al tope: construye casas';
  if (MEJORAS[que] && edificios.some(b=>b.equipo===e.equipo&&b.cola.includes(que))) return 'Ya está en camino';
  let voluntario=null;
  const armado = e.equipo===0 && ['espada','arquero','caballero'].includes(que);
  if (UNIDADES[que] && que!=='aldeano' && que!=='barco') { voluntario=buscarVoluntario(e); if (!voluntario) return 'No hay aldeanos para reclutar: forma más en el Ayuntamiento'; }
  if (!pagar(e.equipo,coste)) return 'No te alcanza';
  if (voluntario) { Object.assign(voluntario, {recluta:e.id, oficio:null, suelto:null, fase:'', orden:null, camino:null, dentro:null}); voluntario.dice={texto:'¡Me enlisto!', t:3}; seleccion=seleccion.filter(x=>x!==voluntario); if (voluntario.marca) voluntario.marca.visible=false; }
  if (armado && N.armas()>=1) { N.gastarArma(); if (!e.cola.length) e.reloj=3; }   // con armas guardadas entrena más rápido
  e.cola.push(que); return '';
}
const duracion = que => que==='nivel' ? 25 : que==='era' ? 40 : UNIDADES[que] ? UNIDADES[que].t : 30;
function pensarEdificio(e, dt) {
  e.herido=Math.max(0,(e.herido||0)-dt);
  if (e.anexo!==undefined) { e.anexo+=dt; const total=EDIFICIOS[e.tipo].t*0.6;
    if (e.anexo>=total) { delete e.anexo; e.cupo=R.maxObreros(e); if (e.equipo===0) { avisa(`🧱 Ampliación lista: ${nombreDe(e)}`); sfx.listo(); empleo(0); } vestir(e,true); }
    else { avanceVisual(e); if (Math.random()<dt*4) { const [a,b]=partesDe(e).at(-1); chispa(a+(Math.random()-0.5)*1.4, 0.2+Math.random()*0.6, b+(Math.random()-0.5)*1.4, 0xc9b98a, 0.5, 0.7); } } }
  const d=EDIFICIOS[e.tipo], [x,z]=sitio(e);
  if (e.vida<e.max*0.55 && e.listo && Math.random()<dt*9) chispa(x+(Math.random()-0.5)*0.8, 0.9, z+(Math.random()-0.5)*0.8, Math.random()<0.6?0xff7a1a:0x454038, 1.6, 0.9);
  if (!e.listo) return;
  if (e.cola.length) {
    e.reloj+=dt*(e.cola[0]!=='aldeano' && enPuesto(e)? 1+0.4*enPuesto(e) : 1) * (1+0.25*(e.nivel-1)) * (1+0.3*(modulos(e)-1)+vecBono(e,'entrena')) * (UNIDADES[e.cola[0]]?1+R.bono(e.equipo,'recluta'):1);
    const que=e.cola[0];
    if (UNIDADES[que] && Math.random()<dt*3) chispa(x+0.6,0.4,z+0.9, 0xffd77a, 0.9, 0.4);
    if (e.reloj>=duracion(que)) {
      e.cola.shift(); e.reloj=0;
      if (que==='nivel') R.subirNivel(e);
      else if (que==='era') { eq(e.equipo).era++; if (e.equipo===0) { avisa(`✨ Avanzaste a la era ${ERAS[eq(0).era]}`); sfx.listo(); } }
      else if (MEJORAS[que]) { eq(e.equipo).mejoras.push(que); if (e.equipo===0) { avisa(`${MEJORAS[que].n}: lista`); sfx.listo(); }
        if (que==='armaduras') unidades.filter(u=>u.equipo===e.equipo&&esSoldado(u)).forEach(u=>{ u.max*=1.25; u.vida*=1.25; });
        if (que==='murosaltos') edificios.filter(b=>b.equipo===e.equipo).forEach(b=>{ b.max*=1.25; b.vida*=1.25; }); }
      else {
        const sitio = vecinos(e.i).filter(j=>que==='barco'?hondo(j):libre(j)).sort((a,b)=>pos(b)[1]-pos(a)[1])[0] ?? e.i;
        const [a,b]=pos(sitio), u=crearUnidad(que, e.equipo, a+(Math.random()-0.5)*(que==='barco'?0:0.8), b+(Math.random()-0.5)*(que==='barco'?0:0.8));
        if (e.reunion) { u.orden={tipo:'ir'}; ir(u,...e.reunion); }
        if (e.equipo===0) flota(x,2,z, UNIDADES[que].i);
      }
    }
  }
  if (d.dano || e.tipo==='castillo') {
    e.cd=(e.cd||0)-dt;
    if (e.cd<=0) { e.cd = enPuesto(e)||e.tipo==='castillo' ? 1.4 : 2.8; if (e.tipo==='castillo') e.cd/=1+Math.min(8,unidades.filter(u=>u.dentro===e.id).length)*0.2; const alc=(d.alcance||8)+(e.nivel-1)*1.2+R.bono(e.equipo,'alcance'); const o=unidades.find(u=>hostil(e.equipo,u.equipo)&&atacable(u)&&Math.hypot(u.x-x,u.z-z)<alc);
      if (o) disparar(x, e.tipo==='torre'?2.3:3, z, o, (d.dano||12)*(1+0.35*(e.nivel-1))*(eq(e.equipo).mejoras.includes('flechas')?1.3:1)); else e.cd=0.5; }
  }
  if (e.tipo==='mercado') eq(e.equipo).res.oro+=dt*0.35*enPuesto(e)*(1+bonoCultura(e.equipo,'oro')+vecBono(e,'oro'));
  if (e.tipo==='iglesia') for (const u of unidades) if (u.equipo===e.equipo&&u.vida>0&&u.vida<u.max&&Math.hypot(u.x-x,u.z-z)<6) u.vida=Math.min(u.max,u.vida+dt*5);
  // Humo en las chimeneas y chispas en la forja
  if (['casa','herreria','cuartel'].includes(e.tipo) && Math.random()<dt*(e.tipo==='herreria'?3:0.9)) chispa(x-0.25,1.45,z-0.2,0xdcdcdc,0.35,2.2,true);
  if (e.tipo==='herreria') { e.fuego.intensity=4+Math.sin(performance.now()/90)*2; if (Math.random()<dt*7) chispa(x+0.2,0.4,z+0.9, Math.random()<0.5?0xffb020:0xff5a10, 1.8, 0.5); }
}

// ============================ EFECTOS ============================
const geoChispa = new THREE.IcosahedronGeometry(0.045,0), matChispa = {};
function chispa(x,y,z,c,fuerza=1,vida=0.6,humo=false) {
  if (particulas.length>700 || !ve[celdaEn(x,z)]) return;
  const m=new THREE.Mesh(geoChispa, matChispa[c] = matChispa[c] || new THREE.MeshBasicMaterial({color:c, transparent:humo, opacity:humo?0.28:1, depthWrite:!humo}));
  m.position.set(x,y,z); if (humo) m.scale.setScalar(1);
  particulas.push({m, vx:(Math.random()-0.5)*fuerza*(humo?0.4:1), vy:humo?0.55:Math.random()*fuerza*1.2, vz:(Math.random()-0.5)*fuerza*(humo?0.4:1), t:vida, humo}); escena.add(m);
}
function efectos(dt) {
  for (let k=particulas.length-1;k>=0;k--) { const p=particulas[k]; p.t-=dt; if (!p.humo) p.vy-=4*dt; else p.m.scale.addScalar(dt*(p.t>0.7?0.8:-0.9)); if (p.m.scale.x<0.05) p.m.scale.setScalar(0.05);
    p.m.position.x+=p.vx*dt; p.m.position.y=Math.max(0.03,p.m.position.y+p.vy*dt); p.m.position.z+=p.vz*dt; if (p.t<=0) { escena.remove(p.m); particulas.splice(k,1); } }
  for (let k=proyectiles.length-1;k>=0;k--) { const p=proyectiles[k]; p.t+=dt; const f=Math.min(1,p.t/p.dur);
    const x=p.x+(p.a-p.x)*f, z=p.z+(p.b-p.z)*f, y=p.y*(1-f)+0.45*f+Math.sin(f*Math.PI)*p.arco;
    if (!p.piedra) p.m.lookAt(x+(x-p.m.position.x), y+(y-p.m.position.y), z+(z-p.m.position.z)); else p.m.rotation.x+=dt*9;
    p.m.position.set(x,y,z);
    if (f>=1) { dano(p.obj,p.n); if (p.piedra) { for (let j=0;j<25;j++) chispa(p.a,0.3,p.b, j%3?0x8d8a85:0xff8a2a, 2.6, 0.8); unidades.forEach(u=>{ if (u!==p.obj && atacable(u) && hostil(p.quien,u.equipo) && Math.hypot(u.x-p.a,u.z-p.b)<1.2) dano(u,p.n*0.3); }); } escena.remove(p.m); proyectiles.splice(k,1); } }
}
function flota(x,y,z,texto) { if (flotantes.length<60) flotantes.push({x,y,z,texto,t:1.6}); }

// ============================ VIDA DEL PUEBLO ============================
const ROLES = {
  curandera:{n:'Curandera', i:'🌿'}, mercader:{n:'Mercader mayor', i:'💰'}, capitan:{n:'Veterano de guerra', i:'🎖️'}, maestra:{n:'Maestra herrera', i:'⚒️'},
  lider:   {n:'Líder del pueblo', i:'👑'},
  tesoro:  {n:'Tesorería y cosechas', i:'💰'},
  guerra:  {n:'General del ejército', i:'⚔️'},
  voz:     {n:'Vocera del pueblo', i:'🗣️'},
  heraldo: {n:'Heraldo', i:'📯'}
};
const RASGOS = {
  labrador:    {n:'Gente del campo: +25% comida'},
  guerrera:    {n:'Mano firme: +15% daño de tus tropas'},
  constructor: {n:'Constructor: obras 35% más rápidas'},
  mercader:    {n:'Mercader: oro extra'},
  justa:       {n:'Justa: el pueblo está más contento'}
};
const NOMBRES = ['Alba','Bruno','Citlali','Darío','Elena','Fabián','Gael','Itzel','Joaquín','Lucía','Mateo','Nayeli','Ramiro','Sofía','Tadeo','Ximena'];
const CULTURAS = {
  campesina:{n:'Cultura campesina', i:'🌾', ayuda:'+15% comida'},
  guerrera: {n:'Cultura guerrera', i:'⚔️', ayuda:'+10% daño'},
  artesana: {n:'Cultura artesana', i:'⚒️', ayuda:'+10% piedra, oro, hierro y madera'},
  festiva:  {n:'Cultura festiva y devota', i:'🎉', ayuda:'+10 de ánimo'}
};
// La cultura nace de lo que construye y hace tu gente
function cultura(equipo) {
  const n = l => edificios.filter(e=>e.equipo===equipo&&e.listo&&l.includes(e.tipo)).length;
  const puntos = {campesina:n(['granja'])*1.2+n(['casa'])*0.3, guerrera:n(['cuartel','arqueria','establo','taller','torre']), artesana:n(['mina','herreria','aserradero','mercado'])*0.9, festiva:n(['taberna','iglesia'])*1.8};
  const k = Object.keys(puntos).reduce((a,b)=>puntos[b]>puntos[a]?b:a);
  return {k, ...CULTURAS[k]};
}
function rinde(equipo, res) {
  const c=cultura(equipo).k; let n = eq(equipo).mejoras.includes('herramientas')?1.3:1;
  if (equipo) n*=DIFS[S.dif].extra;
  if (c==='campesina' && res==='comida') n*=1.15;
  if (c==='artesana' && res!=='comida') n*=1.1;
  n*=1+R.bono(equipo,res)+bonoCultura(equipo,res); if (res==='comida') n*=M.multComida();
  if (equipo===0) { const p=S.pueblo; n *= p.apoyo>70?1.15:p.apoyo<35?0.8:1; if (p.lider.rasgo==='labrador' && res==='comida') n*=1.25; }
  return n;
}
const hora = () => (S.tiempo/DIA + 0.08) % 1;
const esNoche = () => { const h=hora(); return h>0.72 || h<0.03; };
const animo = n => { if (S?.pueblo) S.pueblo.apoyo=lim(S.pueblo.apoyo+n, 0, 100); };
function nuevoPueblo() { return {apoyo:65, lider:{rasgo:uno(Object.keys(RASGOS))}, mesa:-1, alarma:[false,false,false,false], campana:false, junta:0, asunto:null, eleccion:null, ultimaJunta:0, ultimaEleccion:0}; }

// --- mesa del consejo y corte ---
let mesaGrupo=null, verPueblo=false;
function ponerMesa() {
  if (mesaGrupo) escena.remove(mesaGrupo);
  const i=S.pueblo.mesa; if (i<0) return;
  const [x,z]=pos(i), g=mesaGrupo=new THREE.Group(); g.position.set(x,0,z);
  pieza(g, new THREE.CylinderGeometry(0.42,0.42,0.06,14), 0x7a4a26, 0,0.27,0); pieza(g, new THREE.CylinderGeometry(0.08,0.12,0.26,8), 0x4a2f18, 0,0.13,0);
  pieza(g, caja(0.3,0.012,0.22), 0xe8dcb4, 0,0.307,0);
  for (let k=0;k<4;k++) { const a=k*Math.PI/2+Math.PI/4; pieza(g, caja(0.16,0.14,0.16), 0x5c3a1e, Math.cos(a)*0.66, 0.07, Math.sin(a)*0.66); }
  escena.add(g); pintarCelda(i);
}
function vestirNoble(u, g, equipo) {
  Object.assign(u, persona('noble_'+(u.rol||'lider'), u.id, equipo, estiloDe(equipo))); g.add(u.o);
  if (u.rol==='lider') u.o.scale.setScalar(0.4);
}
function fundarCorte() {
  const c=castilloDe(0), [x,z]=sitio(c);
  S.pueblo.mesa = anillo(c.i,3).filter(i=>tiles[i]==='pasto'&&!ocupado.has(i)&&dist(i,c.i)>3).sort((a,b)=>(pos(b)[1]-pos(a)[1]) || Math.abs(pos(a)[0]-x)-Math.abs(pos(b)[0]-x))[0] ?? -1;
  ponerMesa();
  const nombres=[...NOMBRES].sort(()=>Math.random()-0.5);
  ['lider','tesoro','guerra','voz','heraldo'].forEach((rol,k)=>crearUnidad('noble',0, x-2+k, z+1.8, {rol, nombre:nombres[k]}));
  for (let t=1;t<4;t++) { const b=castilloDe(t); if (b) { const [p,q]=sitio(b); crearUnidad('noble',t,p,q+1.8,{rol:'lider', nombre:'Rey de '+EQUIPOS[t].nombre}); } }
}
const noble = rol => unidades.find(u=>u.tipo==='noble'&&u.equipo===0&&u.rol===rol);
function decir(u, texto, t=4) { if (u) u.dice={texto,t}; }
function pregonar(texto) { R.cronica('📯 '+texto); avisa('📯 '+texto); decir(noble('heraldo'), texto.length>34?'¡Oigan todos!':texto, 5); sfx.listo(); }

function caminarA(u, dt, x, z, correr, cerca=0.45) {
  const d=Math.hypot(x-u.x,z-u.z);
  if (d<=cerca) { u.camino=null; return true; }
  if (!u.camino?.length) { ir(u,x,z); if (!u.camino?.length) return true; }
  animar(u, andar(u,dt)?(correr?'Running_A':'Walking_A'):'Idle');
  return false;
}
// Entrar a un edificio (a dormir o a protegerse)
function entrar(u, dt, e, correr) {
  const [x,z]=sitio(e);
  if (Math.hypot(x-u.x,z-u.z)<1.5) { u.dentro=e.id; u.camino=null; u.fase=''; if (u.marca) u.marca.visible=false; seleccion=seleccion.filter(s=>s!==u); return; }
  if (!u.camino?.length) ir(u,x,z);
  if (!andar(u,dt)) { u.dentro=e.id; u.fase=''; } else animar(u, correr?'Running_A':'Walking_A');
}
function refugiarse(u, dt) {
  const peligro = S.pueblo.alarma[u.equipo] || (u.equipo===0&&S.pueblo.campana);
  const sueno = S.dormir && esNoche() && !u.orden;
  if (!peligro && !sueno) { if (u.dentro) { const e=edificios.find(x=>x.id===u.dentro); u.dentro=null; u.fase=''; u.camino=null; if (e) { const [x,z]=sitio(e); u.x=x+(Math.random()-0.5); u.z=z+1.2; u.celda=celdaEn(u.x,u.z); } } return false; }
  if (u.dentro) { const e=edificios.find(x=>x.id===u.dentro); if (e && (!peligro || e.tipo==='castillo')) return true; u.dentro=null; }
  const casas = !peligro ? edificios.filter(e=>e.equipo===u.equipo&&e.listo&&e.tipo==='casa'&&unidades.filter(x=>x.dentro===e.id).length<6) : [];
  const destino = casas.sort((a,b)=>dist(a.i,u.celda)-dist(b.i,u.celda))[0] || castilloDe(u.equipo);
  if (!destino) return false;
  if (!u.avisado && Math.random()<0.3) decir(u, peligro?'¡Nos atacan!':'Ya me dio sueño', 2.5);
  u.avisado=true; entrar(u,dt,destino,peligro); if (u.dentro) u.avisado=false;
  return true;
}
function vidaNoble(u, dt) {
  const c=castilloDe(u.equipo); if (!c) return;
  const [x,z]=sitio(c), p=S.pueblo;
  if (p.alarma[u.equipo] || (u.equipo===0&&p.campana) || (S.dormir && esNoche() && !(u.equipo===0&&p.junta>0))) { if (!u.dentro) entrar(u,dt,c,p.alarma[u.equipo]); return; }
  if (u.dentro) { u.dentro=null; u.x=x+(Math.random()-0.5)*2; u.z=z+1.5; u.celda=celdaEn(u.x,u.z); u.camino=null; }
  if (u.equipo===0 && p.junta>0 && p.mesa>=0 && ['lider','tesoro','guerra','voz'].includes(u.rol)) {              // junta del gabinete
    const k=['lider','tesoro','guerra','voz'].indexOf(u.rol), a=k*Math.PI/2+Math.PI/4, [mx,mz]=pos(p.mesa), tx=mx+Math.cos(a)*0.66, tz=mz+Math.sin(a)*0.66;
    if (Math.hypot(tx-u.x,tz-u.z)<0.5) { u.x=tx; u.z=tz; u.camino=null; u.giro=Math.atan2(mx-tx,mz-tz); animar(u,'Sit_Chair_Idle'); if (Math.random()<dt*0.12) decir(u, uno(['Propongo que…','No estoy de acuerdo','Las cuentas no dan','El pueblo opina…','Hay que prepararnos','Secundo la idea']), 2.5); }
    else caminarA(u,dt,tx,tz,true);
    return;
  }
  if (u.equipo===0 && p.eleccion && u.rol==='lider') { if (caminarA(u,dt,x,z+2.3)) { u.giro=0; animar(u,'Idle'); } return; }
  if (u.camino?.length) { animar(u, andar(u,dt)?'Walking_A':'Idle'); return; }
  u.ocio=(u.ocio||0)-dt; animar(u,'Idle');
  if (u.ocio<=0) {
    u.ocio=3+Math.random()*6;
    const sitios={tesoro:['mercado','granja','castillo'], guerra:['cuartel','arqueria','torre','castillo'], voz:['taberna','casa','castillo'], heraldo:['casa','granja','aserradero','mina','castillo'], lider:['castillo','herreria','iglesia','casa','cuartel'], curandera:['iglesia','casa'], mercader:['mercado','taberna','puerto'], capitan:['cuartel','torre'], maestra:['herreria','mina']}[u.rol] || ['casa'];
    const obj=uno(edificios.filter(e=>e.equipo===u.equipo&&sitios.includes(e.tipo))) || c;
    const j=uno(anillo(obj.i,1).filter(j=>libre(j,u.equipo))); if (j!==undefined) ir(u,...pos(j));
    if (u.equipo===0 && Math.random()<0.04) if (ROLES[u.rol] && ['lider','tesoro','guerra','voz','heraldo'].includes(u.rol)) decir(u, uno({lider:['¿Cómo va todo?','Buen trabajo','Cuentan conmigo'], tesoro:['Cuidemos la comida','Falta madera…','Todo anotado'], guerra:['¡Firmes!','Hay que entrenar','Ojo al horizonte'], voz:['La gente comenta…','¿Qué les hace falta?','Hagamos fiesta'], heraldo:['¡Noticias frescas!','¡Oigan, oigan!','Todo en orden']}[u.rol]), 3);
  }
}

// --- la gente: qué hace cada quien y reparto por cantidad ---
let verGente=false;
const TAREAS = [['comida','🌾','Sembrar'],['madera','🪓','Talar'],['piedra','🪨','Picar piedra'],['oro','🪙','Sacar oro'],['hierro','⛓️','Sacar hierro'],['construir','🔨','Construir'],['edificio','🏠','Atender edificios'],['libre','🛋️','Sin tarea / descanso']];
const vecinosDelPueblo = () => unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&u.vida>0&&!u.recluta);
function tareaDe(u) {
  const e=u.oficio&&edificios.find(x=>x.id===u.oficio);
  if (e) return !e.listo?'construir':(e.produce||'edificio');
  if (u.suelto) return u.suelto;
  return u.pref!=='auto'?u.pref:'libre';
}
function actividad(u) {
  if (u.dentro) return S.pueblo.alarma[u.equipo]||S.pueblo.campana ? '🛡️ Refugiado' : '💤 Durmiendo';
  if (u.recluta) return '🎖️ Va a enlistarse';
  if (u.tipo==='noble') return S.pueblo.junta>0&&['lider','tesoro','guerra','voz'].includes(u.rol) ? '🪑 En junta' : u.camino?.length ? '🚶 Recorriendo' : '👀 Observando';
  if (u.obj) return '⚔️ Peleando';
  if (u.tipo==='explorador') return u.camino?.length?'🧭 Explorando':'🧭 Sin zonas nuevas';
  if (u.tipo==='barco') return u.camino?.length?'⛵ Navegando':'⚓ Anclado';
  if (esSoldado(u)) return u.orden?.tipo==='atacar'?'⚔️ Marchando':u.patrulla?'🚶 Patrullando':u.guardia?'🛡️ De guardia':u.camino?.length?'🚶 En camino':'⏳ En espera';
  const e=u.oficio&&edificios.find(x=>x.id===u.oficio), va=u.camino?.length?'🚶 ':'';
  if (e && e.listo && u.fase==='procesar') return EDIFICIOS[e.tipo].i+' Trabaja en '+EDIFICIOS[e.tipo].n;
  if (e && e.listo && u.fase==='puesto' && e.tipo==='torre') return '🗼 Vigila desde la torre';
  if (e) return !e.listo ? va+'🔨 Construye '+EDIFICIOS[e.tipo].n : va+EDIFICIOS[e.tipo].i+' '+(e.produce?{comida:'Siembra',madera:'Tala',piedra:'Pica piedra',oro:'Saca oro',hierro:'Saca hierro'}[e.produce]:'Atiende '+EDIFICIOS[e.tipo].n);
  if (u.suelto) return va+ICO[u.suelto]+' Recolecta '+u.suelto;
  if (u.orden) return '🚶 Caminando';
  return u.pref==='libre'?'🛋️ Descansando':'❔ Sin tarea';
}
function mas(tarea) {
  const l=vecinosDelPueblo().filter(u=>tareaDe(u)!==tarea);
  const peso=u=>({libre:0, edificio:1}[tareaDe(u)] ?? 2);
  const u=l.sort((a,b)=>peso(a)-peso(b))[0];
  if (!u) { avisa('No hay más aldeanos: forma otros en el Ayuntamiento'); return; }
  if (tarea==='edificio') { const e=edificios.find(e=>e.equipo===0&&e.listo&&!e.produce&&EDIFICIOS[e.tipo].obreros&&unidades.filter(x=>x.oficio===e.id).length<R.maxObreros(e)); if (!e) { avisa('No hay puestos libres en edificios'); return; } Object.assign(u,{pref:'auto',oficio:e.id,suelto:null,fase:'',camino:null,orden:null}); e.cupo=Math.max(e.cupo, unidades.filter(x=>x.oficio===e.id).length); return; }
  if (tarea==='construir' && !edificios.some(e=>e.equipo===0&&!e.listo)) avisa('Aún no hay obras: esperará a la siguiente');
  asignar(u,tarea);
}
function menos(tarea) {
  const u=vecinosDelPueblo().find(u=>tareaDe(u)===tarea); if (!u) return;
  const e=u.oficio&&edificios.find(x=>x.id===u.oficio);
  asignar(u,'libre');
  if (e && e.listo && e.cupo>0) e.cupo=unidades.filter(x=>x.oficio===e.id).length;
}
function panelGente() {
  const l=vecinosDelPueblo(), cuenta={}; l.forEach(u=>{ const t=tareaDe(u); cuenta[t]=(cuenta[t]||0)+1; });
  const sold=unidades.filter(u=>u.equipo===0&&u.vida>0&&esSoldado(u)).length;
  const fila=(k,i,n,c,a)=>`<div class="reparto"><span>${i} ${n}</span><button data-a="${a}menos:${k}">➖</button><b>${c}</b><button data-a="${a}mas:${k}">➕</button></div>`;
  let h=`<div class="t"><b>👥 Mi gente</b> · ${l.length} aldeanos<br><small>Reparte por cantidad; no hace falta atraparlos.</small></div>`
    + TAREAS.map(([k,i,n])=>k==='libre'?`<div class="reparto"><span>${i} ${n}</span><b>${cuenta[k]||0}</b></div>`:fila(k,i,n,cuenta[k]||0,'t')).join('')
    + fila('milicia','⚔️','Soldados',sold,'s')
    + boton('auto','🔄','Que trabajen solos','todos a donde haga falta') + boton('dormir','💤','Dormir de noche: '+(S.dormir?'SÍ':'NO'),'toca para cambiar','',S.dormir)
    + '<h3>Cada persona</h3>';
  const todos=unidades.filter(u=>u.equipo===0&&u.vida>0);
  h+=todos.map(u=>`<button data-a="ver:${u.id}" class="persona"><i>${u.tipo==='noble'?ROLES[u.rol].i:UNIDADES[u.tipo].i}</i><b>${u.heroe?'★ '+u.heroe:(u.nombre||UNIDADES[u.tipo].n+' '+u.id)+' '+(u.fam||'')}${u.edad?' · '+Math.floor(u.edad):''}</b><small>${actividad(u)}</small></button>`).join('');
  return h+boton('soltar','↩️','Volver a construir','');
}

// --- reclutas y conversiones ---
function buscarVoluntario(e) {
  const l=unidades.filter(u=>u.equipo===e.equipo&&u.tipo==='aldeano'&&u.vida>0&&!u.recluta);
  return l.sort((a,b)=>(!!a.oficio-!!b.oficio) || dist(a.celda,e.i)-dist(b.celda,e.i))[0];
}
function irARecluta(u, dt) {
  const e=edificios.find(x=>x.id===u.recluta);
  if (!e) { u.recluta=null; return; }
  const [x,z]=sitio(e);
  if (Math.hypot(x-u.x,z-u.z)<1.6) { quitar(u); return; }
  if (!u.camino?.length) { ir(u,x,z); if (!u.camino?.length) { quitar(u); return; } }
  animar(u, andar(u,dt)?'Running_A':'Idle');
}
function convertir(u, tipo) {
  const {x,z,equipo}=u; quitar(u);
  const n=crearUnidad(tipo,equipo,x,z,{fam:u.fam, edad:u.edad, xp:u.xp, heroe:u.heroe, nombre:u.nombre}); decir(n, tipo==='milicia'?'¡Por el reino!':'De vuelta al trabajo', 3);
  return n;
}

// --- consejo, elecciones y ánimo ---
const ASUNTOS = [
  {t:'La cosecha salió buena. ¿Qué hacemos?', o:[['Fiesta para el pueblo',{comida:-80},14,true],['Guardar en los graneros',{comida:90},-3]]},
  {t:'Los leñadores piden descanso.', o:[['Darles el día',{madera:-40},10],['Seguir trabajando',{madera:90},-10]]},
  {t:'El general pide impuestos para armas.', o:[['Cobrar impuestos',{hierro:60,oro:40},-12],['No cobrar',{},6]]},
  {t:'Llegaron viajeros sin hogar.', o:[['Recibirlos (+2 aldeanos)',{comida:-60},6,false,'llegan'],['Que sigan su camino',{},-5]]},
  {t:'Hay edificios dañados y goteras.', o:[['Reparar todo',{piedra:-60},6,false,'reparar'],['Que aguanten',{},-4]]},
  {t:'Juzgado: acusan a un mercader de robar.', o:[['Multarlo',{oro:45},3],['Perdonarlo',{},7]]}
];
function convocar(aMano) {
  const p=S.pueblo;
  if (p.junta>0 || p.eleccion) return;
  if (p.alarma[0] || p.campana) { if (aMano) avisa('No hay junta durante un ataque'); return; }
  if (aMano && S.tiempo-p.ultimaJunta<45) { avisa('El consejo se acaba de reunir'); return; }
  p.junta=60; verConsejo=!!aMano; p.ultimaJunta=S.tiempo; p.asunto=azar(ASUNTOS.length); pregonar('¡Se reúne el consejo!');
}
function decidir(k) {
  const p=S.pueblo; if (p.asunto===null) return;
  const [nombre,res,apoyo,fiesta,extra]=ASUNTOS[p.asunto].o[k], R=eq(0).res;
  if (Object.entries(res).some(([r,v])=>v<0&&R[r]<-v)) { avisa('No alcanza para esa decisión'); return; }
  for (const [r,v] of Object.entries(res)) R[r]+=v;
  animo(apoyo); p.asunto=null; p.junta=Math.min(p.junta,4); pregonar('El consejo decidió: '+nombre);
  const c=castilloDe(0); if (!c) return; const [x,z]=sitio(c);
  if (extra==='llegan') for (let i=0;i<2;i++) decir(crearUnidad('aldeano',0,x-1+i*2,z+2.5), '¡Gracias!');
  if (extra==='reparar') edificios.filter(e=>e.equipo===0&&e.listo).forEach(e=>e.vida=e.max);
  if (fiesta) festejar();
}
function festejar() { const c=castilloDe(0); if (!c) return; const [x,z]=sitio(c); for (let k=0;k<60;k++) chispa(x+(Math.random()-0.5)*5, 1+Math.random()*2, z+(Math.random()-0.5)*5, uno([0xffd23f,0xff6a4a,0x6ad0ff,0x8aff8a]), 2, 1.6);
  S.pueblo.fiesta=6; unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&!u.dentro).slice(0,6).forEach(u=>decir(u,'¡Fiesta!',3)); }
function abrirEleccion() {
  const p=S.pueblo;
  if (S.gob==='Monarquía' && S.heredero && p.apoyo>=25) { const v=noble('lider'); if (v) { v.nombre=S.heredero; S.heredero=null; p.ultimaEleccion=S.tiempo; pregonar(`${v.nombre} hereda el trono`); festejar(); } return; }
  const gente=unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&u.vida>0&&!u.recluta);
  if (gente.length<3 || p.eleccion || p.alarma[0]) return;
  const nombres=[...NOMBRES].filter(n=>!unidades.some(u=>u.nombre===n)).sort(()=>Math.random()-0.5), rasgos=Object.keys(RASGOS).sort(()=>Math.random()-0.5);
  p.eleccion={t:35, apoyo:-1, cand:[0,1,2].map(k=>({nombre:nombres[k], rasgo:rasgos[k]}))};
  p.ultimaEleccion=S.tiempo; p.junta=0; p.asunto=null; pregonar('¡El pueblo elegirá a su líder!');
}
function votar(k) { const e=S.pueblo.eleccion; if (e) { e.apoyo=k; avisa(`Apoyas a ${e.cand[k].nombre}. El pueblo tiene la última palabra.`); } }
function contarVotos() {
  const p=S.pueblo, e=p.eleccion; p.eleccion=null;
  const pesos=e.cand.map((c,k)=>1+Math.random()+(k===e.apoyo?(p.apoyo/100)*2:0)); const g=pesos.indexOf(Math.max(...pesos)), gana=e.cand[g];
  const viejo=noble('lider'), gente=unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&u.vida>0&&!u.recluta&&!u.dentro);
  const elegido=uno(gente); let x, z;
  if (elegido) { x=elegido.x; z=elegido.z; quitar(elegido); } else if (viejo) { x=viejo.x; z=viejo.z; } else return;
  if (viejo) { const v=viejo; decir(crearUnidad('aldeano',0,v.x,v.z), 'Vuelvo al campo'); quitar(v); }
  p.lider={rasgo:gana.rasgo}; decir(crearUnidad('noble',0,x,z,{rol:'lider', nombre:gana.nombre}), '¡Gracias, pueblo!', 6);
  animo(g===e.apoyo?12:6); pregonar(`${gana.nombre} es quien gobierna ahora`); festejar();
}
function panelPueblo() {
  const p=S.pueblo, c=cultura(0), lider=noble('lider'), e=p.eleccion;
  return `<div class="t"><b>🏛️ Mi pueblo</b><div class="barra"><b style="width:${p.apoyo}%"></b></div>Ánimo ${Math.round(p.apoyo)}% · ${p.apoyo>70?'produce 15% más':p.apoyo<35?'produce 20% menos':'trabaja normal'}</div>
    <div class="t">👑 <b>${lider?lider.nombre:'—'}</b><br>${RASGOS[p.lider.rasgo].n}<br><small>${S.gob}: la gente vota cada ${R.GOBIERNOS[S.gob].cada} días, o antes si está muy molesta.</small></div>
    <div class="t">${c.i} <b>${c.n}</b><br>${c.ayuda}<br><small>Cambia según lo que construyas.</small></div>`
    + boton('consejo','🪑','Reunir al consejo','el gabinete se sienta con el líder') + boton('soltar','↩️','Volver a construir','');
}
function tarjeta() {
  const p=S.pueblo, e=p.eleccion; let h='';
  if (e) h=`<b>🗳️ Asamblea del pueblo</b> · ${Math.ceil(e.t)} s<br><small>Puedes apoyar a alguien, pero decide la gente.</small>`+e.cand.map((c,k)=>boton('voto:'+k,'🙋',c.nombre,RASGOS[c.rasgo].n,'',e.apoyo===k)).join('');
  else if (p.asunto!==null && p.junta>0 && !verConsejo) h=boton('verConsejo','🪑','El consejo te espera',Math.ceil(p.junta)+' s · toca para ver');
  else if (p.asunto!==null && p.junta>0) h=`<b>🪑 Consejo</b> · ${Math.ceil(p.junta)} s<br>${ASUNTOS[p.asunto].t}`+ASUNTOS[p.asunto].o.map((o,k)=>boton('decidir:'+k,'📜',o[0],Object.entries(o[1]).map(([r,v])=>(v>0?'+':'')+v+' '+ICO[r]).join(' ')+` · ánimo ${o[2]>0?'+':''}${o[2]}`)).join('');
  if (!h) h=R.tarjeta();
  const el=$('tarjeta'); if (el.dataset.h!==h) { el.innerHTML=h; el.dataset.h=h; el.style.display=h?'block':'none'; }
  el.classList.toggle('chica', !e && p.asunto!==null && !verConsejo);
}
let rPueblo=0;
function vidaPueblo(dt) {
  const p=S.pueblo;
  if (p.junta>0) { p.junta-=dt; if (p.junta<=0) { if (p.asunto!==null) { animo(-2); avisa('El consejo se levantó sin acuerdo'); } p.junta=0; p.asunto=null; } }
  if (p.eleccion) { p.eleccion.t-=dt; if (p.eleccion.t<=0) contarVotos(); }
  if (p.fiesta>0) { p.fiesta-=dt; unidades.forEach(u=>{ if (u.equipo===0 && u.tipo!=='catapulta' && !u.dentro && !u.camino?.length && !u.obj) animar(u,'Cheer'); }); }
  if (p.lider.rasgo==='mercader') eq(0).res.oro+=dt*0.3;
  rPueblo+=dt; if (rPueblo<1) return; rPueblo=0; sincVias();
  // ¿hay enemigos en la ciudad?
  for (let t=0;t<4;t++) { const c=castilloDe(t); if (!c) continue; const [x,z]=sitio(c);
    const hay=unidades.some(u=>hostil(t,u.equipo)&&esSoldado(u)&&u.vida>0&&Math.hypot(u.x-x,u.z-z)<14);
    if (t===0 && hay && !p.alarma[0]) { pregonar('¡Enemigos! Todos al Ayuntamiento'); sfx.alarma(); p.junta=0; p.asunto=null; }
    p.alarma[t]=hay; }
  const bienestar=55 + (eq(0).res.comida>100?10:-20) + (poblacion(0)<tope(0)?5:-8) + Math.min(18, edificios.filter(e=>e.equipo===0&&e.listo&&(e.tipo==='taberna'||e.tipo==='iglesia')).reduce((n,e)=>n+(enPuesto(e)?9:3),0))
    + R.bono(0,'animo') + (cultura(0).k==='festiva'?10:0) + (p.lider.rasgo==='justa'?10:0) - (p.alarma[0]?8:0);
  p.apoyo+=Math.sign(bienestar-p.apoyo)*0.25;
  const dia=S.tiempo/DIA;
  if (PREGUNTAS && !p.eleccion && !esNoche() && ((S.tiempo-p.ultimaEleccion>DIA*R.GOBIERNOS[S.gob].cada) || (p.apoyo<25 && S.tiempo-p.ultimaEleccion>DIA))) abrirEleccion();
  if (PREGUNTAS && dia>0.2 && hora()>0.3 && hora()<0.5 && S.tiempo-p.ultimaJunta>DIA*(S.gob==='Consejo de ancianos'?1.2:2)) convocar(false);
  // pláticas sueltas
  if (Math.random()<0.04) { const l=unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&!u.dentro&&!u.recluta); if (l.length) decir(uno(l), uno(p.apoyo<35?['Esto va mal…','Queremos otro líder','Tengo hambre']:['Buen día','¡Qué calor!','Ya casi es hora','¿Viste al heraldo?','Se ve buena cosecha']), 2.5); }
}

function golpearZona(p, atacantes) {
  const u=uno(atacantes); if (u) { dano(u, p.def/22); const [x,z]=pos(p.i); if (u.acciones) { u.giro=Math.atan2(x-u.x,z-u.z); u.anim=''; animar(u,'1H_Melee_Attack_Slice_Diagonal'); } chispa(x+(Math.random()-0.5)*2,0.6,z+(Math.random()-0.5)*2, 0xff8a2a, 2, 0.8); sfx.choque(u.x,u.z); }
}
// Todo lo que la capa de gobierno necesita del motor
const R = crearReino({sitio, modulos, THREE, TOTAL, COLS, FILAS, BASES, EQUIPOS, EDIFICIOS, ERAS, ICO, tiles:new Proxy([], {get:(_,k)=>tiles[k]}), reserva, vista:vistaCam, escena, sfx:new Proxy({}, {get:(_,k)=>sfx[k]}),
  get S(){return S;}, get edificios(){return edificios;}, get unidades(){return unidades;}, get ocupado(){return ocupado;}, get seleccion(){return seleccion;},
  pos, dist, vecinos, anillo, azar, uno, eq, malla, monigote, pintarCelda, vestir, crearUnidad, castilloDe, esSoldado, esNoche, animo, festejar, pregonar, avisa, boton:(...x)=>boton(...x), costeTexto, falta, fin, seleccionar, enSuelo, golpearZona,
  modelo:malEdificio, contenidoReino:()=>N.contenido(), contenidoFamilia:()=>N.contenidoFamilia(), contenidoObjetos:()=>N.contenidoObjetos(), visto:i=>visto[i], hostilEq:(a,b)=>hostil(a,b), diaActual:()=>1+Math.floor(S.tiempo/DIA+0.08),
  revelar(i,radio){ const [x,z]=pos(i); for (let j=0;j<TOTAL;j++) { const [a,b]=pos(j); if ((a-x)**2+(b-z)**2<radio*radio) visto[j]=1; } nieblaSucia=true; miniSucio=true; },
  irA(i){ [vistaCam.x,vistaCam.z]=pos(i); miniSucio=true; }});

// Almacenes: topes de recursos
const AL = crearAlmacenes({get S(){return S;}, get edificios(){return edificios;}, eq, modulos, sitio, avisa});
// El pueblo que recuerda y los campeones
const PU = crearPueblo({get S(){return S;}, get unidades(){return unidades;}, escena, castilloDe, sitio, quitar, animo, avisa, decir, festejar, enPantalla:(x,y,z)=>enPantalla(x,y,z),
  res:()=>eq(0).res, poblacion:()=>poblacion(0), tope:()=>tope(0), hay:t=>edificios.some(e=>e.equipo===0&&e.tipo===t&&e.listo),
  invierno:()=>!!M.estacion().nieve, pregonar:t=>pregonar(t), cronica:t=>R.cronica(t), levantar:()=>M.levantamiento(), resolverAmbicion:(id,si)=>CH.resolverAmbicion(id,si),
  ancho:()=>W(), alto:()=>H(), ocultar:()=>!S || S.fin || colocando || trazando || R.sala || $('menu').style.display!=='none'});
const CH = crearCampeones({get S(){return S;}, get unidades(){return unidades;}, escena, castilloDe, sitio, animo, avisa, esSoldado, pregonar:t=>pregonar(t), cronica:t=>R.cronica(t),
  hostil:(a,b)=>hostil(a,b), dano:(o,n)=>dano(o,n), ambicion:u=>PU.ambicion(u), chispas:(x,z)=>{ for (let k=0;k<30;k++) chispa(x,0.6,z, k%2?0xffd23f:0xffffff, 2.4, 0.8); },
  desertar:u=>{ const n=crearUnidad(u.tipo,4,u.x,u.z,{rebelde:true}); n.max=u.max; n.vida=u.vida; quitar(u); }});
// Rangos, exploración, comercio, batallas y crónica final
const ET = crearEtapas({get S(){return S;}, get unidades(){return unidades;}, get edificios(){return edificios;}, escena, eq, BASES, pos, sitio, castilloDe, crearUnidad, avisa, festejar, esSoldado,
  res:()=>eq(0).res, poblacion:()=>poblacion(0), hay:t=>edificios.some(e=>e.equipo===0&&e.tipo===t&&e.listo), pregonar:t=>pregonar(t), cronica:t=>R.cronica(t), hostil:(a,b)=>hostil(a,b),
  hallar:t=>N.hallar(t), vestir:e=>vestir(e,true), flota:(x,y,z,t)=>flota(x,y,z,t), sfx:{alarma:()=>sfx.alarma()}, fin:t=>fin(t), dia:()=>1+Math.floor(S.tiempo/DIA+0.08),
  nombreEquipo:t=>EQUIPOS[t].nombre, altura:(x,z)=>altura(x,z), visto:(x,z)=>!!visto[celdaEn(x,z)], irA:(x,z)=>{ vistaCam.x=x; vistaCam.z=z; },
  ocultar:()=>!S || S.fin || colocando || trazando || R.sala || $('menu').style.display!=='none',
  sitioAlAzar:()=>{ const i=Math.floor(Math.random()*TOTAL); if (!libre(i)) return null; const p=pos(i); return BASES.every(b=>{ const q=pos(b); return Math.hypot(p[0]-q[0],p[1]-q[1])>15; }) ? p : null; }});
// Emisarios de otros reinos y pueblos
const EM = crearEmisarios({respondiste:(p,si)=>ET.respondiste(p,si), THREE, escena, sfx:new Proxy({}, {get:(_,k)=>sfx[k]}), EQUIPOS, BASES, pos, sitio, altura, monigote, castilloDe, eq, uno, avisa, costeTexto, falta,
  get S(){return S;}, cronica:t=>R.cronica(t), unir:n=>R.unir(n),
  calmar(t) { unidades.filter(u=>u.equipo===t||u.equipo===0).forEach(u=>{ u.obj=null; u.orden=null; u.camino=null; }); }});

// Estaciones, guerra civil, caravanas, carácter de rivales y guía
const M = crearMundo2({sitio, get S(){return S;}, get unidades(){return unidades;}, get edificios(){return edificios;}, EQUIPOS, INFLUYENTES,
  pos, dist, vecinos, anillo, azar, celdaEn, libre:i=>libre(i), eq, res:()=>eq(0).res, castilloDe, esSoldado, crearUnidad, quitar, ir, andar, flota, avisa, pregonar,
  cronica:t=>R.cronica(t), guerra:(t,m)=>R.guerra(t,m), tiene:id=>R.tiene(id), sala:()=>R.sala, animo, festejar, apoyo:()=>S.pueblo.apoyo,
  gente:()=>unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&u.vida>0&&!u.recluta),
  fuerza:t=>unidades.filter(u=>u.equipo===t&&u.vida>0&&esSoldado(u)).length,
  hay:tipo=>edificios.some(e=>e.equipo===0&&e.tipo===tipo), viendoGente:()=>verGente,
  modulosMax:()=>Math.max(1,...edificios.filter(e=>e.equipo===0&&e.listo).map(modulos)), vecindades:()=>edificios.filter(e=>e.equipo===0&&e.listo&&bonosDe(e).length).length,
  cuadrosVia:()=>S.vias?.length||0, nivelMax:()=>Math.max(1,...edificios.filter(e=>e.equipo===0&&e.listo).map(e=>e.nivel)), habitantes:()=>poblacion(0), soldados:()=>unidades.filter(u=>u.equipo===0&&u.vida>0&&esSoldado(u)).length,
  avances:()=>S.tech.length, alarma:()=>sfx.alarma(), irA:i=>{ [vistaCam.x,vistaCam.z]=pos(i); miniSucio=true; }, nevar:v=>suelo3d&&suelo3d.nevar(v)});

const N = crearSociedad({sitio, vecBono, modulos, dip:t=>S.dip[t], get S(){return S;}, get unidades(){return unidades;}, get edificios(){return edificios;}, get ocupado(){return ocupado;}, get seleccion(){return seleccion;},
  EQUIPOS, BASES, TOTAL, pos, dist, vecinos, anillo, azar, celdaEn, altura, escena, malla, tiles:new Proxy([], {get:(_,k)=>tiles[k], set:(_,k,v)=>{ tiles[k]=v; return true; }}),
  eq, res:()=>eq(0).res, castilloDe, esSoldado, hostil:(a,b)=>hostil(a,b), crearUnidad, quitar, enPuesto, poblacion, tope, flota, avisa, pregonar, animo, festejar, fin,
  cronica:t=>R.cronica(t), guerra:(t,m)=>R.guerra(t,m), regalarAvance:()=>R.regalarAvance(), levantamiento:()=>M.levantamiento(),
  dia:()=>1+Math.floor(S.tiempo/DIA+0.08), estacion:()=>Math.floor(S.tiempo/300)%4, rasgo:k=>RASGOS[k].n, ve:i=>ve[i],
  repintar:i=>{ pintarCelda(i,true); nieblaSucia=true; }, chispas:i=>{ const [x,z]=pos(i); for (let k=0;k<10;k++) chispa(x+(Math.random()-0.5)*1.6, 0.3+Math.random(), z+(Math.random()-0.5)*1.6, Math.random()<0.6?0xff7a1a:0x55504a, 1.4, 1); },
  adoptar:v=>{ S.estilo=v; S.estilos[0]=v; edificios.filter(e=>e.equipo===0).forEach(e=>vestir(e,true));
    unidades.filter(u=>u.equipo===0&&u.vida>0&&!u.recluta).forEach(u=>{ if (u.maquina||u.nave||u.carro) return; const g=u.grupo; g.remove(u.o); Object.assign(u, persona(u.tipo==='noble'?'noble_'+u.rol:u.tipo, u.id, 0, v)); if (u.rol==='lider') u.o.scale.setScalar(0.4); if (u.heroe) u.o.scale.setScalar(0.43); if (u.montado) u.o.position.set(0,0.34,-0.02); g.add(u.o); u.anim=''; animar(u,'Idle'); });
    R.cronica(`🎭 El reino adopta la cultura ${CULTURAS_ARQ[v].n}.`); pregonar('Nuevas costumbres: cultura '+CULTURAS_ARQ[v].n); }});

// ---------- fronteras del reino ----------
const dibujarFronteras = crearFronteras(escena, EQUIPOS.map(t=>t.hex));
let territorio = new Map(), firmaTerritorio='';
function calcularTerritorio(forzar) {
  const fuentes=[];
  for (const e of edificios) if (e.tipo==='castillo'||e.tipo==='torre') fuentes.push([e.i, e.equipo, e.tipo==='castillo'?19:11, sitio(e)]);
  for (const p of S.pueblos||[]) fuentes.push([p.i, p.dueno, p.dueno<0?5:7]);
  let vistas=0; for (let i=0;i<TOTAL;i++) vistas+=visto[i];
  const firma=fuentes.join('|')+'#'+vistas; if (!forzar && firma===firmaTerritorio) return; firmaTerritorio=firma;
  const mejor=new Map(); territorio=new Map();
  for (const [c,equipo,radio] of fuentes) { const [x,z]=pos(c);
    for (const i of anillo(c, Math.ceil(radio/1.7))) { const [a,b]=pos(i), d=Math.hypot(a-x,b-z); if (d>radio || tiles[i]==='agua') continue;
      const nota=d/radio+(equipo<0?1:0); if (!mejor.has(i) || nota<mejor.get(i)) { mejor.set(i,nota); territorio.set(i,equipo); } } }
  dibujarFronteras(fuentes.map(([c,eq,r,p])=>[...(p||pos(c)), r, eq]), {ancho:COLS*2, largo:FILAS*1.7320508, altura, ruido:ruidoCon(S.semilla+404),
    visible:(x,z)=>{ const i=celdaEn(x,z); return i>=0 && !!visto[i] && tiles[i]!=='agua'; }}); miniSucio=true;
}

// --- ambiente: luz de la plaza y pájaros ---
const geoFlama = new THREE.IcosahedronGeometry(0.075,0), matFlama = new THREE.MeshBasicMaterial({color:0xffa630});
const luzPlaza = new THREE.PointLight(0xffa850, 0, 12, 1.4); escena.add(luzPlaza);
const aves = Array.from({length:12},(_,k)=>{ const g=new THREE.Group(); g.scale.setScalar(0.4); const alas=[-1,1].map(l=>{ const a=new THREE.Mesh(new THREE.PlaneGeometry(0.28,0.09).rotateX(-Math.PI/2).translate(l*0.14,0,0), new THREE.MeshBasicMaterial({color:0x222a30, side:THREE.DoubleSide})); g.add(a); return a; }); g.alas=alas; g.k=k; escena.add(g); return g; });
function volar(t) {
  for (const g of aves) { const b=(g.k/4)|0, a=t*0.22+b*2.1+(g.k%4)*0.13, r=9+b*4; g.visible=!esNoche();
    g.position.set(vistaCam.x+Math.cos(a)*r+(g.k%4)*0.3, 6+b+Math.sin(t+g.k)*0.3, vistaCam.z+Math.sin(a)*r*0.7); g.rotation.y=-a;
    const f=Math.sin(t*9+g.k)*0.6; g.alas[0].rotation.z=-f; g.alas[1].rotation.z=f; }
}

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
  E.res.comida+=1.5*D.extra*Math.max(0.75,M.multComida()); E.res.madera+=1.2*D.extra; E.res.hierro+=0.25*D.extra*(N.embargado(t)?0.4:1); E.res.oro+=0.9*D.extra*(N.embargado(t)?0.4:1); E.res.piedra+=0.3*D.extra;
  const mios=unidades.filter(u=>u.equipo===t&&u.vida>0), aldeanos=mios.filter(u=>u.tipo==='aldeano').length, ejercito=mios.filter(esSoldado);
  if (aldeanos<22 && !c.cola.length) encargar(c,'aldeano');
  const paso=PLAN[E.paso % PLAN.length];
  if (!edificios.some(e=>e.equipo===t&&!e.listo)) {
    if (poblacion(t)>=tope(t)-2 && tope(t)<90) construirIA(t,'casa');
    else if (paso==='era') { if (E.era>=3 || !encargar(c,'era')) E.paso++; }
    else if (construirIA(t,paso) || porQueNo(t,paso)) E.paso++;
  }
  for (const e of edificios) if (e.equipo===t && e.listo && EDIFICIOS[e.tipo].entrena && !e.cola.length && ejercito.length < 8+E.ataques*5+(PERSONALIDADES[E.perso]?.tropa||0)) encargar(e, EDIFICIOS[e.tipo].entrena[0]);
  if (S.tiempo>D.primero + (t-1)*240 && S.tiempo>E.proximo && ejercito.length>=5+Math.min(8,E.ataques*3)) {
    const vivos=[0,1,2,3].filter(k=>k!==t && eq(k).vivo && hostil(t,k)); if (!vivos.length) return; const blanco = (vivos.includes(0) && (Math.random()<0.45||vivos.length===1)) ? 0 : uno(vivos);
    const obj=castilloDe(blanco); if (!obj) return;
    const [x,z]=sitio(obj);
    const oleada=ejercito.slice(0, 4+E.ataques*3);
    oleada.forEach(u=>{ u.orden={tipo:'atacar', x, z}; u.camino=null; });
    E.proximo=S.tiempo+D.cada*(PERSONALIDADES[E.perso]?.cada||1); E.ataques++;
    if (blanco===0) { avisa(`⚠️ ${EQUIPOS[t].nombre} marcha contra ti con ${oleada.length} soldados`); sfx.alarma(); }
  }
}

// ============================ PARTIDA ============================
function limpiar() {
  R.crear(); R.cerrar(); EM.limpiar(); PU.limpiar(); CH.limpiar(); ET.limpiar();
  [...unidades].forEach(quitar); edificios.forEach(e=>escena.remove(e.grupo)); edificios=[]; ocupado=new Map();
  proyectiles.forEach(p=>escena.remove(p.m)); particulas.forEach(p=>escena.remove(p.m)); proyectiles=[]; particulas=[]; flotantes=[]; seleccion=[]; colocando=null;
  visto=new Uint8Array(TOTAL); ve=new Uint8Array(TOTAL);
}
function nueva(dif) {
  limpiar();
  S={...R.estadoInicial(dif), rios:1, relieve:1, estilo:estiloElegido, estilos:[estiloElegido, ...Object.keys(CULTURAS_ARQ).filter(k=>k!==estiloElegido).sort(()=>Math.random()-0.5).slice(0,3)], semilla:1+azar(1e9), dif, tiempo:0, fin:'', paz:DIFS[dif].primero, progreso:1, equipos:EQUIPOS.map(()=>({res:{comida:250,madera:250,piedra:100,oro:50,hierro:30}, era:1, mejoras:[], vivo:true, paso:0, proximo:0, ataques:0}))};
  S.equipos[4]={res:{comida:0,madera:0,piedra:0,oro:0,hierro:0}, era:1, mejoras:[], vivo:false, paso:0, proximo:0, ataques:0};
  S.pueblo=nuevoPueblo();
  generarMapa(S.semilla, S.rios); crearTerreno();
  BASES.forEach((b,t)=>{
    crearEdificio('castillo',t,b,true);
    for (let k=0;k<6;k++) { const [x,z]=pos(b); crearUnidad('aldeano',t, x+Math.cos(k)*2.2, z+Math.sin(k)*2.2); }
    for (let k=0;k<2;k++) { const [x,z]=pos(b); crearUnidad('espada',t, x-1+k*2, z+3); }
  });
  fundarCorte();
  R.nuevaPartida();
  M.nuevaPartida(); N.nuevaPartida(); firmaTerritorio='';
  [vistaCam.x, vistaCam.z]=pos(BASES[0]); vistaCam.dist=MOVIL?22:W()<760?38:24; vistaCam.giro=0;
  nieblaSucia=true; actualizarNiebla(); seleccion=[]; arrancar();
  avisa('Tu aldea empieza: casas, granja, aserradero y mina. Hay paz por un buen rato.');
}
function guardar() {
  if (!S || S.fin) return;
  const d={S, visto:btoa(String.fromCharCode(...visto)), edificios:edificios.map(e=>({partes:e.partes,anexo:e.anexo,x:e.x,z:e.z,frente:e.frente,tipo:e.tipo,equipo:e.equipo,i:e.i,listo:e.listo,avance:e.avance,vida:e.vida,cola:e.cola,cupo:e.cupo,nivel:e.nivel,cds:e.cds,reloj:e.reloj,giro:e.giro,produce:e.produce,reunion:e.reunion,id:e.id})),
    unidades:unidades.filter(u=>u.vida>0&&u.tipo!=='caravana'&&!u.bandido).map(u=>({fam:u.fam, edad:u.edad, xp:u.xp, heroe:u.heroe, champ:u.champ, max:u.heroe?u.max:undefined, rebelde:u.rebelde, tipo:u.tipo,equipo:u.equipo,x:u.x,z:u.z,vida:u.vida,oficio:u.oficio,orden:u.orden,pref:u.pref,suelto:u.suelto,rol:u.rol,nombre:u.nombre,guardia:u.guardia,patrulla:u.patrulla,forma:u.forma})), idSig};
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch(err) {}
}
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch(err) { return null; } }
function continuar(d) {
  limpiar(); S=d.S; if (!S.progreso) S.libre=true; S.equipos[4]=S.equipos[4]||{res:{}, era:1, mejoras:[], vivo:false}; visto=Uint8Array.from(atob(d.visto), c=>c.charCodeAt(0));
  generarMapa(S.semilla, S.rios); N.aplicarMapa(); crearTerreno(); ponerMesa();
  d.edificios.forEach(e=>crearEdificio(e.tipo,e.equipo,e.i,e.listo,e));
  R.cargarPartida(); firmaTerritorio='';
  S.estilo=S.estilo||'castellana';
  [1,2,3].forEach(t=>{ S.equipos[t].perso=S.equipos[t].perso||['guerrero','comerciante','traidor'][t-1]; });
  idSig=d.idSig; d.unidades.forEach(u=>{ const n=crearUnidad(u.tipo,u.equipo,u.x,u.z,{vida:u.vida, ...(u.heroe?{max:u.max, champ:u.champ}:{}), oficio:u.oficio, pref:u.pref||'auto', suelto:u.suelto, rol:u.rol, nombre:u.nombre, guardia:u.guardia, patrulla:u.patrulla, forma:u.forma, rebelde:u.rebelde, fam:u.fam, edad:u.edad, xp:u.xp, heroe:u.heroe, orden:u.orden?.tipo==='atacar'?u.orden:null}); if (u.heroe && u.max) n.max=u.max; n.vida=u.vida; });
  [vistaCam.x, vistaCam.z]=pos((castilloDe(0)||{i:BASES[0]}).i); N.cargarPartida(); trazarCaminos(); for (let i=0;i<TOTAL;i++) suelo3d.pintar(i, !visto[i]?0.13:1, true); nieblaSucia=true; actualizarNiebla(); suelo3d.nevar(M.estacion().nieve); arrancar();
}
function exportar() {
  if (S && !S.fin) guardar();
  let d=null; try { d=localStorage.getItem(CLAVE); } catch(err) {}
  if (!d) { avisa('No hay partida para guardar'); return; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([d],{type:'application/json'})); a.download='mi-reino.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
$('archivo').addEventListener('change', async ev => {
  const f=ev.target.files[0]; ev.target.value=''; if (!f) return;
  try { const d=JSON.parse(await f.text()); if (!d.S || !d.edificios) throw new Error('formato'); continuar(d); avisa('Partida cargada del archivo'); }
  catch(err) { avisa('Ese archivo no es una partida de Reino'); }
});
function arrancar() { $('menu').style.display='none'; pausa=false; miniSucio=true; refrescar(); }
let pantallaMenu='', tituloMenu='';
function menu(titulo='') { pausa=true; tituloMenu=titulo; pantalla('inicio', true); $('menu').style.display='flex'; $('menu').className='entra'; }
function pantalla(cual, animada) {
  animada = animada || cual!==pantallaMenu; pantallaMenu=cual;
  const g=leer(), jugando=S&&!S.fin, m=(a,i,n,sub,cl='')=>`<button class="mbtn ${cl}" data-a="${a}"><i>${i}</i><span><b>${n}</b>${sub?`<small>${sub}</small>`:''}</span></button>`;
  const atras=a=>`<button class="matras" data-a="${a}">← Atrás</button>`;
  let h='';
  if (cual==='inicio') h=(tituloMenu?`<div class="mfin">${tituloMenu}</div>`:'<p class="mlema">De una aldea a todo un reino</p>')
    + '<div class="mlista">'
    + (jugando?m('seguir','▶️','Seguir jugando','vuelve a tu reino','oro'):g?m('continuar','💾','Continuar','tu partida guardada','oro'):'')
    + m('m:cultura','🏰','Nuevo reino','elige tu pueblo y dificultad', jugando||g?'':'oro')
    + m('m:mas','📂','Partidas','guardar o cargar un archivo') + m('m:ayuda','❔','Cómo jugar','') + '</div>';
  else if (cual==='cultura') h=atras('m:inicio')+'<h2>Elige tu pueblo</h2><div class="mcartas">'+Object.entries(CULTURAS_ARQ).map(([k,v])=>`<button class="mcarta ${estiloElegido===k?'on':''}" data-a="estilo:${k}"><i>${v.i}</i><b>${v.n}</b><small>${v.nota}</small></button>`).join('')+'</div>'+m('m:dificultad','➡️','Siguiente','','oro ancho');
  else if (cual==='dificultad') h=atras('m:cultura')+'<h2>¿Qué tan bravo?</h2><div class="mlista">'+Object.entries(DIFS).map(([n,v])=>m('nueva:'+n,v.i,n,`${v.nota} · ${Math.round(v.primero/60)} min de paz`)).join('')+'</div>';
  else if (cual==='mas') h=atras('m:inicio')+'<h2>Partidas</h2><div class="mlista">'+(jugando||g?m('exportar','⬇️','Guardar en un archivo','para llevarla a otro equipo'):'')+m('importar','⬆️','Cargar un archivo','')+'</div>';
  else h=atras('m:inicio')+'<h2>Cómo jugar</h2><div class="mayuda"><p><b>1.</b> Pon casas, granja, aserradero y mina.</p><p><b>2.</b> Junta 14 habitantes y levanta la 🏫 Escuela.</p><p><b>3.</b> Estudia para abrir edificios y mejoras.</p><p><b>Celular:</b> toca para elegir, arrastra para moverte, dos dedos para acercar.</p><p><b>Compu:</b> clic elige, clic derecho manda, rueda acerca, WASD mueve.</p></div>';
  if (cual==='inicio') h+='<p class="mcreditos">Figuras: 0 A.D. (Wildfire Games) y Millennium A.D. · <a href="./CREDITOS.md">CC BY-SA 3.0</a></p>';
  const el=$('menucuerpo'); el.innerHTML=h; if (animada) { el.classList.remove('pasa'); void el.offsetWidth; el.classList.add('pasa'); }
}
// cortina entre el menú y el mapa
let cortinando=false;
function transicion(texto, fn) {
  if (cortinando) return; cortinando=true; const t=$('telon'); t.innerHTML=`<div><i>🏰</i><b>${texto}</b></div>`; t.classList.add('on');
  setTimeout(()=>{ try { fn(); } finally { setTimeout(()=>{ t.classList.remove('on'); cortinando=false; }, 500); } }, 550);
}
function fin(texto) { if (S.fin) return; S.fin=texto; try { localStorage.removeItem(CLAVE); } catch(err) {} setTimeout(()=>menu(texto+'<br><small>'+N.resumen()+'</small>'+ET.cronicaFinal()), 1500); }

// ============================ INTERFAZ ============================
let relojAviso=0, ultimoHtml='', ultimoRec='';
function avisa(m) { const el=$('aviso'); el.textContent=m; el.style.display='block'; clearTimeout(relojAviso); relojAviso=setTimeout(()=>el.style.display='none', 3800); }
const boton = (a,i,n,sub,no='',activo=false) => `<button data-a="${a}" class="${no?'no':''}${activo?' on':''}" data-porque="${no}"><i>${i}</i><b>${n}</b><small>${sub}</small></button>`;
let pest='usar';
const escuelaLista = () => edificios.some(e=>e.equipo===0&&e.tipo==='escuela'&&e.listo);
function panel() {
  const E=eq(0), s=seleccion[0];
  let h='';
  if (s && s.pueblo!==undefined) return h+R.panelPuebloLibre(s.pueblo);
  if (s && s.cuerpo) {
    const d=EDIFICIOS[s.tipo];
    h+=`<div class="t"><b>${d.i} ${nombreDe(s)}</b>${modulos(s)>1?' · '+modulos(s)+' módulos':''} · ${EQUIPOS[s.equipo].nombre}<div class="barra"><b style="width:${Math.max(0,s.vida/s.max*100)}%"></b></div>❤️ ${Math.ceil(s.vida)} / ${Math.round(s.max)}${s.listo?'':` · obra ${Math.round(s.avance*100)}%`}
      ${d.obreros&&s.listo&&s.produce?`<br>Saca ${ICO[s.produce]} ${s.produce} · ${unidades.filter(u=>u.oficio===s.id&&u.vida>0).length}/${d.obreros} aldeanos`:''}</div>`;
    if (s.equipo===0 && s.listo) {
      h+=`<div class="pestanas"><button data-a="pest:usar" class="${pest==='usar'?'on':''}">⚙️ Funciones</button><button data-a="pest:editar" class="${pest==='editar'?'on':''}">🔧 Editar</button></div>`;
      if (pest==='editar') {
      const bs=bonosDe(s), pot=VECINDAD.filter(v=>v[0]===s.tipo);
      if (bs.length) h+=`<div class="t">🏘️ Vecindad: <b>${bs.map(b=>b[4]).join(', ')}</b></div>`;
      else if (pot.length) h+=`<div class="t">🏘️ <small>Pégale ${pot.map(p=>p[1].map(t=>EDIFICIOS[t].n).join(' o ')+' y ganas '+p[4]).join('; ')}</small></div>`;
      if (COMBINABLE(s.tipo)) h+=`<div class="t">🧱 <small>${(s.partes?.length||1)<4?`Pega otro módulo de ${d.n} y se combinan (${s.partes?.length||1}/4).`:'Ya está combinado al máximo.'}</small></div>`;
      if (s.tipo!=='castillo' && s.anexo===undefined) h+=boton('trasladar','✥','Mover edificio','20 🪵');
      if (GIRABLE(s.tipo)) h+=boton('rotar','🔄','Girar fachada','mira al '+['sur','este','norte','oeste'][s.frente||0]);
      h+=R.panelEdificio(s,'editar');
      if (s.tipo!=='castillo') h+=boton('demoler','🧨','Demoler','recuperas la mitad');
      } else {
      if (d.obreros) { const n=unidades.filter(u=>u.oficio===s.id&&u.vida>0).length; h+=`<div class="t">👷 Trabajadores: <b>${n}</b> de ${s.cupo} pedidos (máximo ${R.maxObreros(s)})<br><small>${s.produce?'Cada uno recolecta':d.entrena?'Entrena 40% más rápido por instructor':s.tipo==='torre'?'Con guardia dispara el doble de rápido':s.tipo==='herreria'?'Forjan las mejoras más rápido':s.tipo==='mercado'?'Cada comerciante trae oro':'Sube el ánimo del pueblo'}</small></div>`+boton('cupo:1','➕','Un trabajador más','',s.cupo>=R.maxObreros(s)?'Ya está al máximo':'')+boton('cupo:-1','➖','Un trabajador menos','',s.cupo<=0?'Ya no tiene puestos':''); }
      if (s.tipo==='escuela') h+=boton('sala:ciencia','📚','Estudiar','abrir edificios y mejoras');
      if (s.tipo==='mina') h+=[['piedra','Piedra'],['hierro','Hierro'],['oro','Oro']].map(([k,n])=>boton('mineral:'+k,ICO[k],'Sacar '+n,s.produce===k?'sacando ahora':'toca para cambiar','',s.produce===k)).join('');
      if (s.cola.length) { const q=s.cola[0]; h+=`<div class="t">En proceso: ${s.cola.map(c=>c==='era'?'✨':c==='nivel'?'⬆️':(UNIDADES[c]||MEJORAS[c]).i).join(' ')} · ${Math.ceil(duracion(q)-s.reloj)} s<div class="barra"><b style="width:${s.reloj/duracion(q)*100}%"></b></div></div>`; }
      const ent = s.tipo==='castillo' ? ['aldeano','explorador'] : d.entrena||[];
      ent.forEach(k=>{ const u=UNIDADES[k]; h+=boton('entrenar:'+k,u.i,u.n,costeTexto(u.coste)+' · '+u.t+' s', falta(u.coste)?'Te falta '+falta(u.coste):k==='aldeano'&&poblacion(0)>=tope(0)?'Construye casas para más población':''); });
      if (s.tipo==='castillo' && E.era<3) h+=boton('entrenar:era','✨','Avanzar a '+ERAS[E.era+1], costeTexto(COSTE_ERA[E.era+1]), falta(COSTE_ERA[E.era+1])?'Te falta '+falta(COSTE_ERA[E.era+1]):'');
      Object.entries(MEJORAS).filter(([k,m])=>m.en===s.tipo && !E.mejoras.includes(k)).forEach(([k,m])=>h+=boton('entrenar:'+k,m.i,m.n,m.ayuda+' · '+costeTexto(m.coste), m.era&&E.era<m.era?'Requiere la era '+ERAS[m.era]:falta(m.coste)?'Te falta '+falta(m.coste):''));
      if (ent.length) h+='<div class="t">Clic derecho (o toca) en el mapa para fijar el punto de reunión.</div>';
      h+=R.panelEdificio(s,'usar');
      if (s.tipo==='aserradero') h+=boton('replantar','🌱','Replantar bosque','40 🌽');
          }
    } else if (s.equipo===0) h+=`<div class="t">🏗️ Los aldeanos la están levantando.</div>`+boton('demoler','🧨','Cancelar obra','recuperas la mitad');
    h+=boton('soltar','↩️','Volver a construir','');
  } else if (seleccion.length===1 && s.tipo==='noble') {
    h+=`<div class="t"><b>${ROLES[s.rol].i} ${s.nombre}</b><br>${ROLES[s.rol].n}${s.rol==='lider'?'<br>'+RASGOS[S.pueblo.lider.rasgo].n:''}</div>`+boton('pueblo','🏛️','Ver mi pueblo','ánimo, líder y cultura')+boton('soltar','↩️','Volver','');
  } else if (seleccion.length) {
    const cuenta={}; seleccion.forEach(u=>cuenta[u.tipo]=(cuenta[u.tipo]||0)+1);
    if (seleccion.length===1) h+=`<div class="t"><b>${seleccion[0].heroe?'★ '+seleccion[0].heroe:(seleccion[0].nombre||'')+' '+(seleccion[0].fam||'')}</b>${seleccion[0].edad?' · '+Math.floor(seleccion[0].edad)+' años':''}<br>${actividad(seleccion[0])}</div>`;
    h+=`<div class="t">${Object.entries(cuenta).map(([k,n])=>`${UNIDADES[k].i} ${n} × ${UNIDADES[k].n}`).join('<br>')}<br><small>Clic derecho o toca el destino para mover o atacar.</small></div>`;
    if (seleccion.every(u=>u.tipo==='aldeano')) { const t=seleccion[0].pref; h+='<h3>Asignar tarea</h3>'+[['auto','🔄','Donde haga falta'],['comida','🌾','Sembrar'],['madera','🪓','Talar'],['piedra','🪨','Picar piedra'],['oro','🪙','Sacar oro'],['hierro','⛓️','Sacar hierro'],['construir','🔨','Construir'],['libre','🛋️','Descansar']].map(([k,i,n])=>boton('tarea:'+k,i,n,'','',t===k)).join('')+boton('armas','⚔️','Tomar las armas','se vuelve miliciano · 20 🌽 c/u'); }
    else if (seleccion.every(esSoldado)) h+='<h3>Órdenes</h3>'+boton('guardia','🛡️','Defender aquí','regresan a este punto')+boton('patrulla','🚶','Patrullar la ciudad','rondan el pueblo')+boton('alpueblo','🧑‍🌾','Volver al pueblo','dejan las armas')+boton('puente','🌉','Derribar o rehacer puente','el más cercano')+'<h3>Formación</h3>'+boton('forma:carga','🐎','Carga','más rápidos y pegan más','',s.forma==='carga')+boton('forma:escudos','🛡️','Muro de escudos','aguantan más, caminan lento','',s.forma==='escudos')+boton('forma:linea','🏹','Línea de tiro','arqueros con más alcance','',s.forma==='linea');
    h+=boton('ejercito','🎖️','Todo mi ejército','elegir todos los soldados')+boton('soltar','↩️','Soltar selección','');
  } else if (verGente) h+=panelGente();
  else if (verPueblo) h+=panelPueblo();
  else {
    const soldados=unidades.filter(u=>u.equipo===0&&esSoldado(u)&&u.vida>0).length;
    const sala=(k,i,n,sub)=>boton('sala:'+k,i,n,sub);
    if (cajon==='reino') {
      const inv=S.inv;
      if (inv) h+=`<div class="t">🔬 Estudiando<div class="barra"><b style="width:${inv.t/inv.dur*100}%"></b></div></div>`;
      h+='<h3>Gobierno</h3>'+sala('gobierno','🏛️','Leyes',S.gob)+boton('pueblo','🙂','Mi pueblo',`ánimo ${Math.round(S.pueblo.apoyo)}%`)+sala('familia','👨‍👩‍👧','Familia','herederos')+sala('reino','👑','Resumen','cómo va todo');
      h+=ET.lista()+'<h3>Saber y memoria</h3>'+sala('ciencia','🏫','Escuela',escuelaLista()?'estudiar avances':'falta construirla')+sala('cronica','📜','Crónica','misiones y noticias')+sala('objetos','🎒','Objetos','tesoros')+boton('gente','👥','Censo','quién hace qué');
      h+='<h3>Órdenes al pueblo</h3>'+boton('campana','🔔',S.pueblo.campana?'Quitar campana':'Tocar campana','todos al Ayuntamiento','',S.pueblo.campana)+boton('dormir','💤','Dormir: '+(S.dormir?'SÍ':'NO'),'de noche','',S.dormir);
    }
    if (cajon==='ejercito') {
      const cuenta={}; unidades.filter(u=>u.equipo===0&&esSoldado(u)&&u.vida>0).forEach(u=>cuenta[u.tipo]=(cuenta[u.tipo]||0)+1);
      h+= soldados ? `<div class="t tropas">${Object.entries(cuenta).map(([k,n])=>`<span>${UNIDADES[k].i}<b>${n}</b><small>${UNIDADES[k].n}</small></span>`).join('')}</div>`+boton('ejercito','🎖️','Elegir a todos','y toca el destino')+boton('casa0','🏰','Ir al centro','Ayuntamiento')
        : '<div class="t vacio">Aún no tienes soldados.</div>';
      h+=CH.lista();
      const cuarteles=edificios.filter(e=>e.equipo===0&&e.listo&&e.tipo!=='castillo'&&EDIFICIOS[e.tipo].entrena);
      h+='<h3>Reclutar</h3>';
      if (!cuarteles.length) h+=`<div class="t vacio">${R.falta('cuartel')?'Primero estudia <b>Milicia</b> en la Escuela.':'Construye un Cuartel para reclutar.'}</div>`;
      cuarteles.forEach(e=>EDIFICIOS[e.tipo].entrena.forEach(k=>{ const u=UNIDADES[k]; h+=boton(`recluta:${e.id}:${k}`,u.i,u.n,costeTexto(u.coste)+(e.cola.length?' · en cola '+e.cola.length:''), falta(u.coste)?'Te falta '+falta(u.coste):''); }));
    }
    if (cajon==='diplo') {
      h+='<h3>Emisarios</h3>'+EM.tarjetas()+'<h3>Reinos</h3>'+[1,2,3].map(t=>R.diplomaciaDe(t)).join('')+sala('mundo','🗺️','Pueblos',`${S.pueblos.filter(p=>p.dueno===0).length} tuyos de ${S.pueblos.length}`);
    }
    if (cajon==='ajustes') {
      h+=boton('calidad','✨','Gráficos: '+(alta?'altos':'ligeros'),'toca para cambiar')+boton('sonido',sonido?'🔊':'🔇','Sonido: '+(sonido?'SÍ':'NO'),'toca para cambiar')+boton('girar','🔄','Girar cámara','')+boton('completa','⛶','Pantalla completa','')+boton('exportar','⬇️','Guardar archivo','')+boton('menu','🚪','Salir al menú','se guarda solo');
    }
    if (cajon==='construir') {
    const lista=Object.entries(EDIFICIOS).filter(([k])=>k!=='castillo'), abiertos=lista.filter(([k])=>!R.falta(k)), cerrados=lista.length-abiertos.length;
    const escuela=escuelaLista(), conTabs=S.libre||abiertos.length>8;   // al empezar todo lo básico va junto, sin pestañas
    const tarjetaDe=([k,d])=>{ const no = porQueNo(0,k) || (falta(d.coste) ? 'Te falta '+falta(d.coste) : ''); return boton('construir:'+k, d.i, d.n, porQueNo(0,k) || costeTexto(d.coste), no, colocando===k); };
    if (conTabs) h+='<div class="cats">'+Object.entries(CATS).map(([k,c])=>`<button data-a="cat:${k}" class="${cat===k?'on':''}">${c[0]}</button>`).join('')+'</div>';
    if (!conTabs || cat==='pueblo') h+=boton('trazar','🛣️','Camino','2 🪵 por cuadro');
    h+=abiertos.filter(([k])=>!conTabs||catDe(k)===cat).map(tarjetaDe).join('');
    if (cerrados) h+=escuela ? boton('sala:ciencia','🏫','Abrir más',cerrados+' edificios por estudiar') : `<div class="t">🔒 <b>${cerrados} edificios</b> se abren en la Escuela. Junta 14 habitantes y constrúyela.</div>`;
    }
  }
  return h;
}
// ---------- HUD del celular: barra de acciones, cajón lateral y barra de obra ----------
let htmlDock='', htmlBarra='';
const esTropa = () => seleccion.length && !seleccion[0].cuerpo && seleccion[0].pueblo===undefined;
const cajonAbierto = () => !!(cajon || (seleccion.length && (!esTropa() || ordenes)) || verPueblo);
function hudMovil() {
  const btn=(a,i,n,on,num,urge)=>`<button data-a="${a}" class="${on?'on':''}"><i>${i}</i><small>${n}</small>${num?`<em class="${urge?'urge':''}">${num}</em>`:''}</button>`;
  const sold=unidades.filter(u=>u.equipo===0&&esSoldado(u)&&u.vida>0).length;
  const abierto=cajonAbierto(), dock = colocando||trazando ? '' : btn('cajon:construir',ICONO.construir,'Construir',cajon==='construir')+btn('gente',ICONO.gente,'Gente',cajon==='gente')+btn('cajon:ejercito',ICONO.ejercito,'Ejército',cajon==='ejercito',sold)+btn('cajon:diplo',ICONO.diplo,'Diplomacia',cajon==='diplo',EM.esperando(),true)+btn('cajon:reino',ICONO.reino,'Reino',cajon==='reino');
  if (dock!==htmlDock) $('dock').innerHTML=htmlDock=dock;
  let barra='';
  if (colocando && !MOVIL) { const d=EDIFICIOS[colocando]; barra=`<span>${d.i} <b>${moviendo?'Mover ':''}${d.n}</b><small>${d.ayuda||''} · clic donde lo quieras (el cuadro verde cabe)</small></span>${COMBINABLE(colocando)&&!moviendo?`<button data-a="aparte" class="${aparte?'on':''}">${aparte?'Aparte ✓':'Aparte'}</button>`:''}<button data-a="obraNo">✖</button>`; }
  else if (colocando) { const d=EDIFICIOS[colocando], pr=propuesta(...centroVista());
    const nota = (!puntoObra && pr.no ? 'Toca el terreno donde lo quieres' : pr.no) || (pr.e ? `Se combina con tu ${nombreDe(pr.e)}` : puntoObra?'Cabe aquí':'Toca el terreno para moverla');
    barra=`<span>${d.i} <b>${moviendo?'Mover ':''}${d.n}</b><small>${nota}</small></span><button data-a="obraSi" class="si${pr.no?' no':''}" data-porque="${pr.no}">✔ ${moviendo?'Aquí':pr.e?'Combinar':'Construir'}</button>${COMBINABLE(colocando)&&!moviendo?`<button data-a="aparte" class="${aparte?'on':''}">${aparte?'Aparte ✓':'Aparte'}</button>`:''}<button data-a="obraNo">✖</button>`; }
  else if (esTropa() && !ordenes) barra=`<span><b>${seleccion.length===1?(seleccion[0].nombre||UNIDADES[seleccion[0].tipo].n):seleccion.length+' unidades'}</b><small>Toca el destino para mover o atacar</small></span><button data-a="ordenes">Órdenes</button><button data-a="cerrarCajon">✖</button>`;
  if (barra!==htmlBarra) { $('obra').innerHTML=htmlBarra=barra; $('obra').style.display=barra?'flex':'none'; }
  document.body.classList.toggle('cajon', abierto); document.body.classList.toggle('obrando', !!barra||!!trazando);
}
function botonMovil(a,v) {
  if (a==='cajon') { const q=cajon===v&&!seleccion.length?null:v; seleccionar([]); verPueblo=verGente=false; cajon=q; }
  else if (a==='cerrarCajon') { seleccionar([]); verPueblo=verGente=false; }
  else if (a==='ordenes') ordenes=true;
  else if (a==='obraSi') construirAqui(centroVista());
  else if (a==='obraNo') { colocando=null; puntoObra=null; moviendo=null; }
  else if (a==='aparte') aparte=!aparte;
  else if (a==='cat') cat=v;
  else if (a==='pest') pest=v;
  else if (a==='ajustes') ajustes=!ajustes;
  else if (a==='verConsejo') verConsejo=true;
  else if (a==='trazar') { seleccionar([]); cajon=null; trazando={desde:null,borrar:false}; return true; }
  else if (a==='viaOtro') trazando.desde=null;
  else if (a==='viaBorrar') { trazando.borrar=!trazando.borrar; trazando.desde=null; }
  else if (a==='viaListo') trazando=null;
  else if (a==='completa') pantallaCompleta();
  else return false;
  $('lado').scrollTop=0; return true;
}

function refrescar() {
  if (!S) return;
  hudMovil();
  const E=eq(0), ociosos=unidades.filter(u=>u.equipo===0&&u.tipo==='aldeano'&&!u.oficio&&u.vida>0).length;
  const c_=(i,t,que)=>`<div class="c" title="${que}"><i>${i}</i>${t}</div>`;
  const r = '<div class="grupo">'+Object.entries(ICO).map(([k,i])=>c_(ICONO[k],(AL.lleno(k)?`<b class="lleno">${Math.floor(E.res[k])}</b>`:Math.floor(E.res[k]))+(MOVIL?'':`<small class="tp">/${AL.tope(k)||AL.calcular()[k]}</small>`),`${k}: caben ${AL.tope(k)}`)).join('')+c_(ICONO.pob,poblacion(0)+'/'+tope(0),'población')+c_(ICONO.armas,Math.floor(S.soc.armas),'armas')+c_(ICONO.pan,Math.floor(S.soc.pan),'pan')+(ociosos?c_('😴',ociosos,'aldeanos sin tarea'):'')+'</div>'
    +'<div class="grupo">'+c_('✨',ERAS[E.era],'era')+c_(esNoche()?'🌙':'☀️','Día '+(1+Math.floor(S.tiempo/DIA+0.08)),'día')+c_(M.estacion().i,M.estacion().n,'estación')+(S.paz>S.tiempo?c_('🕊️',Math.ceil((S.paz-S.tiempo)/60)+' min','paz: nadie te ataca todavía'):'')+c_(S.pueblo.apoyo>70?'😄':S.pueblo.apoyo<35?'😠':'🙂',Math.round(S.pueblo.apoyo)+'%','ánimo del pueblo')+'</div>';
  if (r!==ultimoRec) $('recursos').innerHTML = ultimoRec = r;
  const sel=seleccion[0];
  const [ti,tn]= sel ? (sel.cuerpo?[EDIFICIOS[sel.tipo].i,nombreDe(sel)]:sel.pueblo!==undefined?['🛖','Pueblo']:['🧍','Selección']) : verGente?['👥','Mi gente']:verPueblo?['🙂','Mi pueblo']:({construir:['🔨','Construir'],ejercito:['⚔️','Ejército'],diplo:['🤝','Diplomacia'],reino:['👑','Reino'],ajustes:['⚙️','Ajustes']}[cajon]||['📋','']);
  const h=`<div class="cabeza"><i>${ti}</i><b>${tn}</b><button data-a="cerrarCajon" title="cerrar">✖</button></div>`+panel();
  if (h!==ultimoHtml && !tocandoPanel) { const y=$('lado').scrollTop; $('lado').innerHTML=ultimoHtml=h; $('lado').scrollTop=y; }
  const c=`<button data-a="casa0" title="ir al Ayuntamiento">🏰</button><button data-a="pausa" title="pausa">${pausa?'▶️':'⏸️'}</button><button data-a="vel:${velocidad%3+1}" title="velocidad">x${velocidad}</button><button data-a="cajon:ajustes" title="ajustes">⚙️</button>`;
  if ($('controles').dataset.h!==c) { $('controles').innerHTML=c; $('controles').dataset.h=c; }
}
let tocandoPanel=false;
$('lado').addEventListener('pointerdown', ()=>tocandoPanel=true);
addEventListener('pointerup', ()=>setTimeout(()=>tocandoPanel=false, 80)); addEventListener('pointercancel', ()=>tocandoPanel=false);
addEventListener('click', ev => {
  setTimeout(()=>{ refrescar(); }, 0);
  const b=ev.target.closest('[data-a]'); if (!b) return;
  if (b.classList.contains('no')) { avisa(b.dataset.porque); return; }
  const [a,v,v2]=b.dataset.a.split(':');
  if (S && botonMovil(a,v)) { refrescar(); tarjeta(); return; }
  if (S && (ET.boton(a) || PU.boton(a,v) || R.boton(a,v,v2) || M.boton(a) || N.boton(a,v,v2))) { refrescar(); M.pintarGuia(); N.pintarCarta(); if (R.sala) R.pintar(true); return; }
  if (a==='crear') { crearDesde(+v); return; }
  if (a==='m') { pantalla(v); return; }
  if (a==='estilo') { estiloElegido=v; pantalla('cultura'); return; }
  if (a==='exportar') { exportar(); return; }
  if (a==='importar') { $('archivo').click(); return; }
  if (a==='nueva') { transicion('Fundando tu reino…', ()=>{ nueva(v); refrescar(); }); return; }
  else if (a==='continuar') { transicion('Volviendo a casa…', ()=>{ continuar(leer()); refrescar(); }); return; }
  else if (a==='seguir') arrancar();
  else if (a==='menu') { guardar(); menu(); }
  else if (a==='pausa') pausa=!pausa;
  else if (a==='vel') { velocidad=+v; pausa=false; }
  else if (a==='girar') vistaCam.giro+=Math.PI/3;
  else if (a==='mas') vistaCam.dist=lim(vistaCam.dist*0.8,6,70);
  else if (a==='menos') vistaCam.dist=lim(vistaCam.dist*1.25,6,70);
  else if (a==='sonido') sonido=!sonido;
  else if (a==='calidad') { calidad(!alta); avisa(alta?'Gráficos altos':'Gráficos ligeros (más fluido)'); }
  else if (a==='construir') { colocando = colocando===v?null:v; puntoObra=null; cajon=null; }
  else if (a==='recluta') { const e=edificios.find(e=>e.id===+v); if (e) { const m=encargar(e, v2); if (m) avisa(m); else { sfx.martillo(); avisa(`${UNIDADES[v2].n} en entrenamiento`); } } }
  else if (a==='emb') EM.responder(+v2, v==='si');
  else if (a==='entrenar') { const m=encargar(seleccion[0], v); if (m) avisa(m); else sfx.martillo(); }
  else if (a==='soltar') { seleccionar([]); verPueblo=false; verGente=false; }
  else if (a==='gente') { seleccionar([]); verPueblo=false; verGente=true; cajon='gente'; $('lado').scrollTop=0; }
  else if (a==='tmas') mas(v); else if (a==='tmenos') menos(v);
  else if (a==='smas') { const u=vecinosDelPueblo().sort((x,y)=>(tareaDe(x)!=='libre')-(tareaDe(y)!=='libre'))[0]; if (!u) avisa('No hay aldeanos disponibles'); else if (vecinosDelPueblo().length<=1) avisa('Deja al menos un aldeano'); else if (pagar(0,UNIDADES.milicia.coste)) convertir(u,'milicia'); else avisa('Te falta comida'); }
  else if (a==='smenos') { const u=unidades.find(u=>u.equipo===0&&u.tipo==='milicia'&&u.vida>0) || unidades.find(u=>u.equipo===0&&u.vida>0&&esSoldado(u)&&u.tipo!=='catapulta'); if (u) convertir(u,'aldeano'); }
  else if (a==='auto') { vecinosDelPueblo().forEach(u=>Object.assign(u,{pref:'auto',suelto:null,oficio:null,fase:'',camino:null})); edificios.filter(e=>e.equipo===0).forEach(e=>e.cupo=R.maxObreros(e)); empleo(0); }
  else if (a==='dormir') { S.dormir=!S.dormir; avisa(S.dormir?'De noche se irán a dormir':'Trabajarán también de noche'); }
  else if (a==='ver') { const u=unidades.find(u=>u.id===+v); if (u) { vistaCam.x=u.x; vistaCam.z=u.z; vistaCam.dist=12; siguiendo=u; miniSucio=true; if (MOVIL) { cajon=null; verGente=false; } } }
  else if (a==='pueblo') { seleccionar([]); verPueblo=true; }
  else if (a==='campana') { S.pueblo.campana=!S.pueblo.campana; if (S.pueblo.campana) sfx.alarma(); }
  else if (a==='consejo') convocar(true);
  else if (a==='voto') votar(+v);
  else if (a==='decidir') decidir(+v);
  else if (a==='cupo') { const e=seleccion[0]; e.cupo=lim(e.cupo+(+v),0,R.maxObreros(e)); empleo(0); }
  else if (a==='verEd') { const e=edificios.find(e=>e.id===+v); if (e) seleccionar([e]); }
  else if (a==='rotar') { const e=seleccion[0];
    // una fila solo puede mirar a sus dos costados: salta de uno al otro
    const fila=e.complejo && new Set(e.partes.map(p=>Math.round(p[0]))).size!==new Set(e.partes.map(p=>Math.round(p[1]))).size;
    e.frente=((e.frente||0)+(fila?2:1))%4; if (fila) { const vert=new Set(e.partes.map(p=>Math.round(p[0]))).size<new Set(e.partes.map(p=>Math.round(p[1]))).size; if ((e.frente%2===1)!==vert) e.frente=(e.frente+1)%4; }
    vestir(e,true); unidades.filter(u=>u.oficio===e.id).forEach(u=>{ u.fase=''; u.camino=null; }); }
  else if (a==='mineral') { const e=seleccion[0]; e.produce=v; unidades.filter(u=>u.oficio===e.id).forEach(u=>{ u.fase=''; u.camino=null; }); avisa(`La mina ahora saca ${v}`); }
  else if (a==='tarea') seleccion.forEach(u=>asignar(u,v));
  else if (a==='armas') { const l=[...seleccion].filter(u=>u.tipo==='aldeano'); let n=0; for (const u of l) if (pagar(0,UNIDADES.milicia.coste)) { convertir(u,'milicia'); n++; } if (!n) avisa('Te falta comida para armarlos'); seleccionar([]); }
  else if (a==='forma') { const q=seleccion[0].forma===v?null:v; seleccion.forEach(u=>u.forma=q); }
  else if (a==='guardia') { seleccion.forEach(u=>{ u.guardia=[u.x,u.z]; u.patrulla=false; u.orden=null; u.camino=null; u.dice={texto:'¡Aquí me quedo!',t:2.5}; }); }
  else if (a==='patrulla') seleccion.forEach(u=>{ u.patrulla=true; u.guardia=null; u.orden=null; u.dice={texto:'De ronda',t:2.5}; });
  else if (a==='alpueblo') { [...seleccion].forEach(u=>convertir(u,'aldeano')); seleccionar([]); }
  else if (a==='ejercito') { const l=unidades.filter(u=>u.equipo===0&&esSoldado(u)&&u.vida>0); seleccionar(l); }
  else if (a==='casa0') { const c=castilloDe(0); if (c) { seleccionar([c]); [vistaCam.x,vistaCam.z]=sitio(c); } }
  else if (a==='demoler') { const e=seleccion[0]; for (const [k,n] of Object.entries(EDIFICIOS[e.tipo].coste)) eq(0).res[k]+=n/2*(e.partes?.length||1); destruir(e); }
  else if (a==='trasladar') { const e=seleccion[0]; seleccionar([]); colocando=e.tipo; moviendo=e; puntoObra=sitio(e); if (!MOVIL) avisa('Toca el nuevo lugar (Esc para cancelar)'); }
  refrescar();
});
let siguiendo=null;
function seleccionar(l) { if (l[0]!==seleccion[0]) pest='usar'; if (l.length) { verPueblo=false; verGente=false; } seleccion.forEach(s=>s.marca && (s.marca.visible=false)); seleccion=l; l.forEach(s=>s.marca && (s.marca.visible=true)); colocando=null; puntoObra=null; moviendo=null; trazando=null; cajon=null; ordenes=false; }

// ============================ MARCAS DE CONSTRUCCIÓN ============================
const geoLoseta = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), geoAro = new THREE.RingGeometry(0.93,1,48).rotateX(-Math.PI/2);
const geoMarco = new THREE.RingGeometry(0.66,0.707,4,1,Math.PI/4).rotateX(-Math.PI/2);    // marco cuadrado de lado 1
const matMarca = (c,o) => new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:o, depthWrite:false});
const marcas = new THREE.InstancedMesh(geoMarco, matMarca(0xffffff,0.65), 400); marcas.frustumCulled=false; escena.add(marcas);
const fantasma = new THREE.Mesh(geoLoseta, matMarca(0x6dff7a,0.42)); fantasma.visible=false; fantasma.renderOrder=3; escena.add(fantasma);
const rejilla = (()=>{ const v=[], n=8, t=n*PASO; for (let k=-n;k<=n;k++) { v.push(-t,0,k*PASO, t,0,k*PASO, k*PASO,0,-t, k*PASO,0,t); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); const l=new THREE.LineSegments(g, new THREE.LineBasicMaterial({color:0xfff2c8, transparent:true, opacity:0.22, depthWrite:false})); l.visible=false; escena.add(l); return l; })();
const marcaSel = new THREE.Mesh(geoAro, matSel); marcaSel.visible=false; escena.add(marcaSel);
let puntero=null;
function marcar() {
  let n=0; sincVias(); barraVia(); fantasma.visible=rejilla.visible=!!(colocando||trazando);
  if (trazando) { const p=puntero && enSuelo(...puntero) || trazando.desde || [vistaCam.x,vistaCam.z], celdas=trazando.desde&&!trazando.borrar?lineaCuadros(trazando.desde,p):lineaCuadros(p,p);
    for (const k of celdas) if (n<400) { const [a,b]=centroCuadro(k); marcas.setMatrixAt(n++, M4.compose(V.set(a, altura(a,b)+0.1, b), Q.identity(), E.set(PASO,1,PASO))); }
    rejilla.position.set(Math.round(p[0]/PASO)*PASO, altura(...p)+0.08, Math.round(p[1]/PASO)*PASO);
    const [a,b]=centroCuadro(cuadroDe(...(trazando.desde||p)).join()); fantasma.position.set(a, altura(a,b)+0.11, b); fantasma.scale.set(PASO-0.06,1,PASO-0.06); fantasma.material.color.set(trazando.borrar?0xff5a40:0x6dff7a); }
  if (colocando) {
    const p=puntero && enSuelo(...puntero) || centroVista(), l=ladoDe(colocando), pr=propuesta(...p);
    for (const e of edificios) if (visto[e.i]) for (const [a,b] of partesDe(e)) if (n<400) { const s=ladoDe(e.tipo); marcas.setMatrixAt(n++, M4.compose(V.set(a, altura(a,b)+0.09, b), Q.identity(), E.set(s,1,s))); }
    rejilla.position.set(Math.round(p[0]/PASO)*PASO, altura(...p)+0.08, Math.round(p[1]/PASO)*PASO);
    fantasma.position.set(pr.x, altura(pr.x,pr.z)+0.11, pr.z); fantasma.scale.set(l-0.06,1,l-0.06); fantasma.material.color.set(pr.no?0xff5a40:pr.e?0xffd23f:0x6dff7a); }
  marcas.count=n; marcas.instanceMatrix.needsUpdate=true;
  const e=seleccion[0]; marcaSel.visible=!!(e&&e.cuerpo); if (marcaSel.visible) { const r=radioDe(e.tipo)*1.12; marcaSel.position.set(e.x, altura(e.x,e.z)+0.1, e.z); marcaSel.scale.set(r,1,r); }
}

// ============================ CONTROLES ============================
const rayo = new THREE.Raycaster(), suelo = new THREE.Plane(new THREE.Vector3(0,1,0),0), punto = new THREE.Vector3(), ndc = new THREE.Vector2();
function enSuelo(px,py,alto=0) { ndc.set(px/W()*2-1, -(py/H())*2+1); rayo.setFromCamera(ndc,camara); suelo.constant=-alto; return rayo.ray.intersectPlane(suelo,punto) ? [punto.x,punto.z] : null; }
const enPantalla = (x,y,z) => { V.set(x,y,z).project(camara); return [(V.x+1)/2*W(), (1-V.y)/2*H(), V.z<1]; };
function tocado(px,py) {
  let mejor=null, d=26;
  for (const u of unidades) { if (u.vida<=0 || !u.grupo.visible || u.recluta) continue; const [a,b,ok]=enPantalla(u.x,0.45,u.z); const k=Math.hypot(a-px,b-py); if (ok&&k<d) { d=k; mejor=u; } }
  if (mejor) return mejor;
  const pl=R.tocado(px,py); if (pl) return pl;
  for (const alto of [1.2,0.4,0]) { const p=enSuelo(px,py,alto); if (!p) continue; const e=edificiosCerca(...p).map(e=>[distLote(e,...p),e]).sort((a,b)=>a[0]-b[0])[0]; if (e && e[0]<0.25 && visto[e[1].i]) return e[1]; }
  return null;
}
function ordenar(px,py) {
  const p=enSuelo(px,py); if (!p) return;
  const obj=tocado(px,py);
  if (seleccion[0]?.pueblo!==undefined) return;
  if (seleccion[0]?.cuerpo) { const e=seleccion[0]; if (e.equipo===0 && EDIFICIOS[e.tipo].entrena) { e.reunion=p; avisa('Punto de reunión fijado'); for (let k=0;k<14;k++) chispa(p[0],0.2,p[1],0x8affb0,1.4,0.9); } return; }
  const mios=seleccion.filter(u=>u.equipo===0&&u.tipo!=='noble'&&!u.recluta);
  mios.forEach(u=>{ u.guardia=null; u.patrulla=false; u.dentro=null; });
  mios.forEach((u,k)=>{
    u.oficio=null; u.fase=''; u.camino=null;
    if (obj && obj.pueblo===undefined && obj.equipo!==0) { if (!hostil(0,obj.equipo)) R.guerra(obj.equipo); u.obj=obj; u.orden={tipo:'atacar', x:p[0], z:p[1]}; }
    else if (obj?.cuerpo && u.tipo==='aldeano' && (!obj.listo || EDIFICIOS[obj.tipo].obreros)) { u.oficio=obj.id; u.suelto=null; u.pref='auto'; u.orden=null; u.obj=null; if (obj.listo) obj.cupo=Math.min(R.maxObreros(obj), Math.max(obj.cupo, unidades.filter(x=>x.oficio===obj.id).length)); }
    else { const ang=k*2.4, r=0.55*Math.sqrt(k); u.obj=null; u.orden={tipo:'ir'}; ir(u, p[0]+Math.cos(ang)*r, p[1]+Math.sin(ang)*r); }
  });
  for (let k=0;k<12;k++) chispa(p[0],0.2,p[1], obj&&obj.equipo!==0?0xff5030:0xffffff, 1.2, 0.6);
}
// ---------- caminos que traza el jugador, sobre la misma cuadrícula ----------
const cuadroDe = (x,z) => [Math.floor(x/PASO), Math.floor(z/PASO)];
const centroCuadro = k => k.split(',').map(n=>(+n+0.5)*PASO);
let viasCelda=new Map(), viasDe=null, viasN=-1, mallaVias=null;
function sincVias() {
  if (!S) return; S.vias=S.vias||[]; if (viasDe===S.vias && viasN===S.vias.length) return; viasDe=S.vias; viasN=S.vias.length;
  if (!mallaVias) { const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.fillStyle='#6f6353'; x.fillRect(0,0,64,64);
    for (let a=0;a<4;a++) for (let b=0;b<4;b++) { const t=150+((a*7+b*13)%5)*13; x.fillStyle=`rgb(${t},${t-12},${t-34})`; x.beginPath(); x.roundRect(a*16+1+(b%2)*3, b*16+1, 13, 13, 5); x.fill(); }
    const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace;
    mallaVias=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), new THREE.MeshLambertMaterial({map:tx}), 2000); mallaVias.frustumCulled=false; mallaVias.receiveShadow=true; escena.add(mallaVias); }
  viasCelda=new Map(); let n=0;
  for (const k of S.vias) { const [x,z]=centroCuadro(k), i=celdaEn(x,z); if (i>=0) viasCelda.set(i,[x,z]); if (n<2000) mallaVias.setMatrixAt(n++, M4.compose(V.set(x, altura(x,z)+0.04, z), Q.identity(), E.set(PASO,1,PASO))); }
  mallaVias.count=n; mallaVias.instanceMatrix.needsUpdate=true;
}
// lo que se construye encima se come el camino
function taparVias(e) { if (S.vias?.length) { const q=S.vias.filter(k=>distLote(e,...centroCuadro(k))>=0); if (q.length!==S.vias.length) S.vias=q; } }
// cuadros de una línea, avanzando de lado en lado (sin esquinas sueltas)
function lineaCuadros(a,b) {
  let [x,z]=cuadroDe(...a); const [u,v]=cuadroDe(...b), dx=Math.abs(u-x), dz=Math.abs(v-z), l=[`${x},${z}`];
  for (let i=0,k=0; i<dx || k<dz; ) { if (k>=dz || (i<dx && (i+0.5)/dx < (k+0.5)/dz)) { x+=Math.sign(u-x); i++; } else { z+=Math.sign(v-z); k++; } l.push(`${x},${z}`); }
  return l;
}
const cabeVia = k => { const [x,z]=centroCuadro(k), i=celdaEn(x,z); return i>=0 && (tiles[i]==='pasto'||tiles[i]==='colina') && !edificios.some(e=>distLote(e,x,z)<0); };
function tocarVia(p) {
  if (!trazando) return; sincVias();
  if (trazando.borrar) { const [a,b]=cuadroDe(...p), antes=S.vias.length; S.vias=S.vias.filter(k=>{ const [x,z]=k.split(',').map(Number); return Math.abs(x-a)>0||Math.abs(z-b)>0; }); if (S.vias.length===antes) avisa('Ahí no hay camino'); sincVias(); return; }
  const linea=trazando.desde ? lineaCuadros(trazando.desde,p) : lineaCuadros(p,p), tiene=new Set(S.vias), nuevos=linea.filter(k=>!tiene.has(k)&&cabeVia(k));
  if (!nuevos.length && !trazando.desde && !tiene.has(linea[0])) { avisa('Ahí no se puede trazar'); return; }
  if (nuevos.length && !pagar(0,{madera:2*nuevos.length})) { avisa(`Ese tramo cuesta ${2*nuevos.length} de madera`); return; }
  S.vias=S.vias.concat(nuevos); trazando.desde=p; sfx.martillo(); sincVias();
}
function barraVia() {
  const t=trazando, h=!t?'':`<span>🛣️ <b>Camino</b><small>${t.borrar?'Toca un cuadro para quitarlo':t.desde?'Toca hasta dónde llega':'Toca dónde empieza'}</small></span>`+(t.desde&&!t.borrar?'<button data-a="viaOtro">Otro tramo</button>':'')+`<button data-a="viaBorrar" class="${t.borrar?'on':''}">🧽 Borrar</button><button data-a="viaListo" class="si">✔ Listo</button>`;
  document.body.classList.toggle('trazando', !!t);
  const el=$('via'); if (el.dataset.h!==h) { el.innerHTML=h; el.dataset.h=h; el.style.display=h?'flex':'none'; }
}
let puntoObra=null, cajon=null, ordenes=false, moviendo=null, aparte=false;
// Qué pasaría si sueltas el edificio aquí: nuevo en su lote, o combinado con uno igual
function propuesta(x,z,solo=aparte) {
  const tipo=colocando, l=ladoDe(tipo);
  if (!solo && !moviendo && COMBINABLE(tipo)) {
    let mejor=null;
    for (const e of edificios) { if (e.equipo!==0 || e.tipo!==tipo || !e.listo || e.anexo!==undefined || (e.partes?.length||1)>=4) continue;
      if (distLote(e,x,z)>l*0.6) continue;
      for (const [a,b] of partesDe(e)) for (const [dx,dz] of [[l,0],[-l,0],[0,l],[0,-l]]) { const sx=a+dx, sz=b+dz, d=Math.hypot(sx-x,sz-z);
        if (mejor && d>=mejor.d) continue; const i=lugarDe(sx,sz); if (i>=0 && !porQueNo(0,tipo,i,sx,sz,{comb:true})) mejor={d,e,x:sx,z:sz,i,no:''}; } }
    if (mejor) return mejor;
  }
  [x,z]=ajustar(tipo,x,z); const i = moviendo && celdaEn(x,z)===moviendo.i ? moviendo.i : lugarDe(x,z);
  return {x,z,i, no: i<0?'Fuera del mapa':porQueNo(0,tipo,i,x,z,{ignora:moviendo})};
}
function moverEdificio(e, i, x, z) {
  const viejas=[e.i,...vecinos(e.i)]; ocupado.delete(e.i); e.i=i; e.x=x; e.z=z; ocupado.set(i,e); vestir(e,true); taparVias(e);
  new Set([...viejas,i,...vecinos(i)]).forEach(k=>pintarCelda(k,true)); firmaCaminos='';
  unidades.filter(u=>u.oficio===e.id).forEach(u=>{ u.fase=''; u.camino=null; });
}
const centroVista = () => puntoObra || [vistaCam.x,vistaCam.z];
function construirEn(px,py) { const p=enSuelo(px,py); if (!p) return; if (trazando) { tocarVia(p); return; } if (MOVIL) { puntoObra=p; return; } construirAqui(p, teclas.has('shift')); }
function construirAqui(p, solo) {
  if (!colocando) return;
  let [x,z]=p;
  if (colocando==='muralla') { // los tramos se enganchan con el anterior
    const m=edificios.filter(e=>e.equipo===0&&e.tipo==='muralla'&&e!==moviendo).map(e=>[Math.hypot(e.x-x,e.z-z),e]).sort((a,b)=>a[0]-b[0])[0];
    if (m && m[0]<2.8) { const k=1.62/(m[0]||1); x=m[1].x+(x-m[1].x)*k; z=m[1].z+(z-m[1].z)*k; } }
  const pr=propuesta(x,z,solo);
  if (pr.no) { avisa(pr.no); return; }
  if (moviendo) { if (!pagar(0,{madera:20})) { avisa('Mover cuesta 20 de madera'); return; } moverEdificio(moviendo,pr.i,pr.x,pr.z); sfx.martillo(); moviendo=null; colocando=null; puntoObra=null; return; }
  if (!pagar(0,EDIFICIOS[colocando].coste)) { avisa('No te alcanza'); colocando=null; return; }
  if (pr.e) { const e=pr.e, [ex,ez]=sitio(e); e.partes=[...(e.partes||[[0,0]]), [pr.x-ex, pr.z-ez]]; e.anexo=0; const extra=EDIFICIOS[e.tipo].vida*nivelVida(0)*Math.pow(1.35,e.nivel-1); e.max+=extra; e.vida+=extra; vestir(e,true); taparVias(e); for (const k of [pr.i,...vecinos(pr.i)]) pintarCelda(k,true); avisa(`🧱 Combinando: ${nombreDe(e)}`); }
  else crearEdificio(colocando, 0, pr.i, false, {x:pr.x, z:pr.z});
  sfx.martillo(); empleo(0);
  if (colocando!=='muralla') colocando=null; puntoObra=null;
}
const dedos=new Map(); let arrastre=null, marco=null, pellizco=0;
lienzo.addEventListener('pointerdown', ev => { despertarAudio(); lienzo.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId,[ev.offsetX,ev.offsetY]); pellizco=0;
  if (dedos.size===1) arrastre={x:ev.offsetX,y:ev.offsetY,movido:0,boton:ev.button,tactil:ev.pointerType==='touch'}; });
lienzo.addEventListener('pointermove', ev => {
  puntero = ev.pointerType==='touch' ? null : [ev.offsetX,ev.offsetY];
  const a=dedos.get(ev.pointerId); if (!a||!arrastre) return; dedos.set(ev.pointerId,[ev.offsetX,ev.offsetY]);
  if (dedos.size===2) { const [p,q]=[...dedos.values()], d=Math.hypot(p[0]-q[0],p[1]-q[1]); if (pellizco) vistaCam.dist=lim(vistaCam.dist*pellizco/d,6,70); pellizco=d; arrastre.movido=99; return; }
  const dx=ev.offsetX-a[0], dy=ev.offsetY-a[1]; arrastre.movido+=Math.abs(dx)+Math.abs(dy);
  if (!arrastre.tactil && arrastre.boton===0) { if (arrastre.movido>(arrastre.tactil?14:8)) marco={x0:arrastre.x,y0:arrastre.y,x1:ev.offsetX,y1:ev.offsetY}; }
  else if (arrastre.movido>(arrastre.tactil?14:8)) { const k=vistaCam.dist/H()*1.15, s=Math.sin(vistaCam.giro), c=Math.cos(vistaCam.giro); mover(-(dx*c+dy*s*1.35)*k, -(-dx*s+dy*c*1.35)*k); }
});
function soltarDedo(ev) {
  dedos.delete(ev.pointerId); const a=arrastre; if (!a || dedos.size) return; arrastre=null;
  if (!S || S.fin) return;
  if (marco) { const [x0,x1]=[marco.x0,marco.x1].sort((p,q)=>p-q), [y0,y1]=[marco.y0,marco.y1].sort((p,q)=>p-q); marco=null;
    let l=unidades.filter(u=>{ if (u.equipo!==0||u.vida<=0||u.dentro||u.recluta||u.tipo==='noble') return false; const [p,q]=enPantalla(u.x,0.4,u.z); return p>=x0&&p<=x1&&q>=y0&&q<=y1; });
    if (l.some(esSoldado)) l=l.filter(esSoldado); seleccionar(l); refrescar(); return; }
  if (a.movido>(a.tactil?14:8)) return;
  if (ev.button===2) { if (colocando||trazando) colocando=trazando=null; else ordenar(ev.offsetX,ev.offsetY); }
  else if (colocando||trazando) construirEn(ev.offsetX,ev.offsetY);
  else {
    const o=tocado(ev.offsetX,ev.offsetY);
    if (a.tactil && seleccion.length && seleccion[0].pueblo===undefined && !(o && o.equipo===0 && !(o.cuerpo && seleccion[0].tipo==='aldeano'))) ordenar(ev.offsetX,ev.offsetY);
    else seleccionar(o?[o]:[]);
  }
  refrescar();
}
lienzo.addEventListener('pointerup', soltarDedo); lienzo.addEventListener('pointercancel', ev=>{ dedos.delete(ev.pointerId); arrastre=marco=null; });
lienzo.addEventListener('contextmenu', ev=>ev.preventDefault());
lienzo.addEventListener('wheel', ev => { ev.preventDefault(); vistaCam.dist=lim(vistaCam.dist*(ev.deltaY>0?1.12:0.89),6,70); }, {passive:false});
function mover(dx,dz) { siguiendo=null; vistaCam.x=lim(vistaCam.x+dx,4,COLS*2-4); vistaCam.z=lim(vistaCam.z+dz,4,FILAS*1.73-2); miniSucio=true; }
const teclas = new Set();
addEventListener('keydown', ev => { const k=ev.key.toLowerCase(); teclas.add(k);
  if (k===' ') { pausa=!pausa; ev.preventDefault(); refrescar(); }
  if (k==='q') vistaCam.giro-=Math.PI/6; if (k==='e') vistaCam.giro+=Math.PI/6;
  if (k==='escape') { seleccionar([]); refrescar(); }
  if (k==='h') { const c=castilloDe(0); if (c) [vistaCam.x,vistaCam.z]=sitio(c); } });
addEventListener('keyup', ev => teclas.delete(ev.key.toLowerCase()));
function teclado(dt) {
  const v=vistaCam.dist*0.9*dt, s=Math.sin(vistaCam.giro), c=Math.cos(vistaCam.giro);
  const ax=(teclas.has('d')||teclas.has('arrowright')?1:0)-(teclas.has('a')||teclas.has('arrowleft')?1:0);
  const az=(teclas.has('s')||teclas.has('arrowdown')?1:0)-(teclas.has('w')||teclas.has('arrowup')?1:0);
  if (ax||az) mover((ax*c+az*s)*v, (-ax*s+az*c)*v);
}

// ============================ MINIMAPA ============================
const mini=$('mini'), mc=mini.getContext('2d'); let miniSucio=true;
const COLOR_MINI={pasto:'#6fa244',bosque:'#356b2e',monte:'#8d8578',agua:'#2f6f9f',puente:'#a0764a',colina:'#8c9446',piedra:'#c9c9c9',oro:'#ffd23f',hierro:'#c0603a'};
function dibujarMini() {
  const kx=mini.width/(COLS*2+1), kz=mini.height/(FILAS*1.732);
  mc.fillStyle='#0a0d12'; mc.fillRect(0,0,mini.width,mini.height);
  for (let i=0;i<TOTAL;i++) if (visto[i]) { const [x,z]=pos(i); mc.fillStyle=COLOR_MINI[tiles[i]]; mc.fillRect(x*kx,z*kz,2.2*kx,2*kz); }
  mc.globalAlpha=0.42; for (const [i,t] of territorio) if (t>=0 && visto[i]) { const [x,z]=pos(i); mc.fillStyle='#'+EQUIPOS[t].hex.toString(16).padStart(6,'0'); mc.fillRect(x*kx,z*kz,2.2*kx,2*kz); } mc.globalAlpha=1;
  for (const e of edificios) if (visto[e.i]) { const [x,z]=sitio(e); mc.fillStyle='#'+EQUIPOS[e.equipo].hex.toString(16).padStart(6,'0'); const t=e.tipo==='castillo'?7:4; mc.fillRect(x*kx-t/2,z*kz-t/2,t,t); }
  for (const u of unidades) if (u.vida>0 && (u.equipo===0||ve[u.celda])) { mc.fillStyle=u.equipo?'#ff5a40':'#ffffff'; mc.fillRect(u.x*kx-1,u.z*kz-1,2,2); }
  R.mini(mc,kx,kz);
  mc.strokeStyle='#fff'; mc.lineWidth=1.5; const w=vistaCam.dist*1.3*kx, h=vistaCam.dist*0.8*kz; mc.strokeRect(vistaCam.x*kx-w/2, vistaCam.z*kz-h/2, w, h);
}
mini.addEventListener('pointerdown', ev => { vistaCam.x=ev.offsetX/mini.clientWidth*(COLS*2+1); vistaCam.z=ev.offsetY/mini.clientHeight*FILAS*1.732; miniSucio=true; });

// ============================ CAPA 2D: vida, textos, selección ============================
// ---------- botones "+" sobre los edificios ----------
const flotantesUI=new Map();
const queDa = e => e.tipo==='castillo' ? 'aldeano' : EDIFICIOS[e.tipo].entrena?.[0];
function botonesMapa() {
  const cont=$('flot'), vivos=new Set();
  const ocultar = !S || S.fin || colocando || trazando || R.sala || vistaCam.dist>48 || $('menu').style.display!=='none';
  const estudio = ocultar ? [] : R.disponibles(), enCurso = ocultar ? null : R.estudiando();
  if (!ocultar) for (const e of edificios) {
    if (e.equipo!==0 || !e.listo) continue;
    const que=queDa(e); let modo=null, ico='', titulo='', num=0, barra=0, apagado=false;
    if (que) { const u=UNIDADES[que], q=e.cola[0]; modo='crear:'+e.id; ico=u.i; titulo=`${u.n} (${costeTexto(u.coste)})`; num=e.cola.filter(k=>k===que).length; barra=q?e.reloj/duracion(q)*100:0; apagado=!!falta(u.coste); }
    else if (e.tipo==='escuela' && (enCurso || estudio.length)) { modo='sala:ciencia'; ico='📚'; titulo=enCurso?'Estudiando':'Hay algo que estudiar'; num=enCurso?0:estudio.length; barra=enCurso?enCurso.t/enCurso.dur*100:0; }
    else if (e.tipo==='herreria' && !e.cola.length && Object.entries(MEJORAS).some(([k,m])=>m.en==='herreria'&&!eq(0).mejoras.includes(k)&&!falta(m.coste))) { modo='verEd:'+e.id; ico='⚒️'; titulo='Hay una mejora disponible'; }
    if (!modo) continue;
    const [x,z]=sitio(e), [a,b,ok]=enPantalla(x, e.tipo==='castillo'?((e.nivel||1)>1?3.9:2.7):2.25, z);
    if (!ok || a<30 || a>W()-30 || b<70 || b>H()-90) continue;
    vivos.add(e.id); let el=flotantesUI.get(e.id);
    if (!el) { el=document.createElement('button'); el.innerHTML='<i></i><b>+</b><u></u><s></s>'; cont.appendChild(el); flotantesUI.set(e.id,el); }
    el.dataset.a=modo; el.style.transform=`translate(${Math.round(a)}px,${Math.round(b)}px) translate(-50%,-50%)`;
    el.title=titulo; el.children[0].textContent=ico;
    el.children[2].textContent=num||''; el.children[2].style.display=num?'block':'none';
    el.children[3].style.width=Math.min(100,barra)+'%';
    el.classList.toggle('falta', apagado);
  }
  for (const [id,el] of flotantesUI) if (!vivos.has(id)) { el.remove(); flotantesUI.delete(id); }
}
function crearDesde(id) {
  const e=edificios.find(b=>b.id===id); if (!e) return;
  const que=queDa(e), m=encargar(e,que);
  if (m) avisa(m); else { sfx.martillo(); const [x,z]=sitio(e); flotantes.push({x, y:2.6, z, t:1.4, texto:'+1 '+UNIDADES[que].i}); }
}
function dibujarCapa(dt) {
  c2.clearRect(0,0,capa.width,capa.height);
  const vidaBarra=(x,y,z,f,ancho,equipo)=>{ const [a,b,ok]=enPantalla(x,y,z); if (!ok) return; c2.fillStyle='#000a'; c2.fillRect(a-ancho/2-1,b-1,ancho+2,6); c2.fillStyle=equipo?'#ff6a4a':f>0.5?'#7ddc5a':'#f2c032'; c2.fillRect(a-ancho/2,b,ancho*f,4); };
  for (const u of unidades) if (u.vida>0 && u.grupo.visible && (u.vida<u.max || u.marca.visible)) vidaBarra(u.x, u.tipo==='caballero'?1.45:1, u.z, u.vida/u.max, 24, u.equipo);
  c2.textAlign='center'; c2.font='600 12px system-ui'; c2.lineWidth=3; c2.strokeStyle='#000b';
  for (const e of edificios) { if (!visto[e.i]) continue; const [x,z]=sitio(e);
    if (!e.listo || e.vida<e.max || seleccion[0]===e) vidaBarra(x, e.tipo==='castillo'?4.8:2.3, z, e.listo?e.vida/e.max:e.avance, 46, e.equipo);
    const texto = !e.listo ? `Construyendo ${Math.round(e.avance*100)}%` : e.cola.length&&e.equipo===0 ? `${e.cola[0]==='era'?'✨':e.cola[0]==='nivel'?'⬆️':(UNIDADES[e.cola[0]]||MEJORAS[e.cola[0]]).i} ${Math.ceil(duracion(e.cola[0])-e.reloj)}s` : e.tipo==='castillo'&&e.equipo ? EQUIPOS[e.equipo].nombre : '';
    if (texto) { const [a,b,ok]=enPantalla(x, e.tipo==='castillo'?5.3:2.7, z); if (ok) { c2.strokeText(texto,a,b); c2.fillStyle='#fff'; c2.fillText(texto,a,b); } } }
  c2.font='600 11px system-ui';
  let globos=0;
  for (const u of unidades) { if (u.vida<=0 || !u.grupo.visible || (!u.dice && u.tipo!=='noble' && !u.heroe)) continue; const [a,b,ok]=enPantalla(u.x, u.rol==='lider'?1.3:1.1, u.z); if (!ok) continue;
    if (u.dice && globos<2) { globos++; const w=c2.measureText(u.dice.texto).width+14; c2.fillStyle='#fffbe8ee'; c2.beginPath(); c2.roundRect(a-w/2,b-30,w,19,8); c2.fill(); c2.fillStyle='#2a2016'; c2.fillText(u.dice.texto,a,b-17); }
    if (u.heroe) { c2.strokeText('★ '+u.heroe,a,b-4); c2.fillStyle='#ffd86b'; c2.fillText('★ '+u.heroe,a,b-4); }
    if (u.tipo==='noble' && (u.rol==='lider' ? vistaCam.dist<34 : vistaCam.dist<(MOVIL?16:20))) { const t=`${ROLES[u.rol].i} ${u.nombre}`; c2.strokeText(t,a,b); c2.fillStyle=u.rol==='lider'?'#ffd86b':'#fff'; c2.fillText(t,a,b); } }
  for (const e of edificios) { const n=e.equipo===0 ? unidades.filter(u=>u.dentro===e.id).length : 0; if (!n) continue; const [x,z]=sitio(e), [a,b,ok]=enPantalla(x,e.tipo==='castillo'?4.4:2,z); if (ok) { const t=(S.pueblo.alarma[0]?'🛡️ ':'💤 ')+n; c2.strokeText(t,a,b); c2.fillStyle='#cfe4ff'; c2.fillText(t,a,b); } }
  R.capa(c2, enPantalla);
  c2.font='700 14px system-ui'; c2.textAlign='center';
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
let antes=0, firmaCaminos='', rFront=1, rNiebla=0, rEmpleo=0, rIA=0, rUI=0, rMini=0, rGuardar=0;
function simular(dt) {
  S.tiempo+=dt;
  for (const e of [...edificios]) pensarEdificio(e,dt);
  for (const u of [...unidades]) pensarUnidad(u,dt);
  // Que no se encimen
  const rej=new Map();
  for (const u of unidades) if (u.vida>0 && !u.dentro) rescatar(u);
  for (const u of unidades) if (u.vida>0 && !u.dentro && !u.camino?.length && u.tipo!=='barco') { const k=((u.x*1.6)|0)+','+((u.z*1.6)|0); const l=rej.get(k); if (l) { for (const o of l) { const dx=u.x-o.x, dz=u.z-o.z, d=Math.hypot(dx,dz)||0.01; if (d<0.42) { const p=(0.42-d)*0.25; empujar(u, dx/d*p, dz/d*p); empujar(o, -dx/d*p, -dz/d*p); } } l.push(u); } else rej.set(k,[u]); }
  rEmpleo+=dt; if (rEmpleo>1) { rEmpleo=0; for (let t=0;t<4;t++) if (eq(t).vivo) empleo(t); }
  rIA+=dt; if (rIA>2) { rIA=0; for (let t=1;t<4;t++) pensarIA(t); }
  vidaPueblo(dt); AL.ajustar(dt); PU.tick(dt); CH.tick(dt); ET.tick(dt);
  S.apoyoRef=S.pueblo.apoyo; R.tick(dt); M.tick(dt); N.tick(dt); EM.tick(dt);
  efectos(dt);
}
function cuadro(ms) {
  const dt=Math.min((ms-antes)/1000, 0.1); antes=ms;
  if (S) {
    teclado(dt);
    if (siguiendo) { if (siguiendo.vida>0 && unidades.includes(siguiendo)) { vistaCam.x+=(siguiendo.x-vistaCam.x)*Math.min(1,dt*5); vistaCam.z+=(siguiendo.z-vistaCam.z)*Math.min(1,dt*5); } else siguiendo=null; }
    const corre = !pausa && !S.fin && (!R.sala || R.sala==='ciencia');
    const pasos = corre ? velocidad : 0;
    for (let k=0;k<pasos;k++) simular(Math.min(dt,0.05));
    for (const u of unidades) moverModelo(u, dt*pasos, ms/1000);
    R.animarPueblos(dt*pasos, S.tiempo);
    rNiebla+=dt; if (rNiebla>0.5) { rNiebla=0; actualizarNiebla(); if (Math.random()<0.15) sfx.pajaros(); }
    // Amanecer, día, atardecer y noche
    const h=hora(), dia=lim(Math.min((h-0.0)/0.08, (0.76-h)/0.1), 0, 1), ocaso=lim(1-Math.abs(h-0.69)/0.09,0,1);
    sol.intensity=0.45+dia*1.9; sol.color.setHSL(dia?0.11-ocaso*0.06:0.6, 0.5+ocaso*0.45, dia?0.82-ocaso*0.16:0.7); hemi.intensity=0.6+dia*0.95; hemi.color.setHSL(0.58, 0.6, 0.62+dia*0.3);
    escena.background.setHSL(0.6-dia*0.03-ocaso*0.5, 0.5, 0.11+dia*0.6); escena.fog.color.copy(escena.background);
    for (const e of edificios) { e.antorcha.visible = e.listo && dia<0.6; e.antorcha.flama.scale.setScalar(1+Math.sin(ms/80+e.id)*0.25); }
    luzPlaza.intensity = (1-dia)*14; const cp=castilloDe(0); if (cp) { const [a,b]=sitio(cp); luzPlaza.position.set(a,3,b+2); }
    volar(ms/1000);
    uTiempo.value=ms/1000; olas.offset.set((ms*0.000035)%1, (ms*0.000022)%1); if (olasMar) olasMar.offset.copy(olas.offset);
    if (alta && corre && Math.random()<0.5) { const l=unidades.filter(u=>u.camino?.length && !u.dentro && u.grupo.visible && u.tipo!=='barco'); if (l.length) { const u=uno(l); chispa(u.x-Math.sin(u.giro)*0.2, 0.05, u.z-Math.cos(u.giro)*0.2, 0xc9b98a, 0.35, 0.5, true); } }
    escena.fog.near=vistaCam.dist*2.2; escena.fog.far=vistaCam.dist*4.5+40;
    // edificios con movimiento (solo los que están a la vista)
    for (const e of edificios) { const v=e.vivo_; if (!v) continue; const [x,z]=sitio(e); v.g.visible=e.listo;
      if (!e.listo || !e.grupo.visible || Math.hypot(x-vistaCam.x, z-vistaCam.z) > vistaCam.dist*1.3+5) continue;
      v.paso(ms/1000, corre?dt:0, e.equipo===0?AL.nivelDe(e.tipo):0.6);
      if (corre && v.humos.length && v.humear(dt)) for (const [a,y,b] of v.humos) chispa(x+a, y, z+b, 0xb8b2a8, 0.5, 1.8, true); }
    for (const e of edificios) { const arde=e.listo && e.vida<e.max*0.55 && visto[e.i]; e.llamas.visible=arde; if (arde) e.llamas.children.forEach((f,k)=>f.scale.set(1, 0.7+Math.abs(Math.sin(ms/90+k*2+e.id))*(1.6-e.vida/e.max), 1)); if (e.aspas && corre && e.listo) e.aspas.rotation.z+=dt*0.8; if (e.aspas) e.aspas.visible=e.listo; }
    rFront+=dt; if (rFront>1) { rFront=0; calcularTerritorio(); const firma=edificios.length+':'+edificios.map(e=>e.i).join(); if (firma!==firmaCaminos) { firmaCaminos=firma; const antes=new Set(caminos); trazarCaminos(); new Set([...antes,...caminos]).forEach(i=>pintarCelda(i,true)); } }
    if (suelo3d) suelo3d.actualizar();
    N.animar(dt*pasos, ms/1000);
    M.musica(audio, sonido && !pausa, !!(S.pueblo.alarma[0] || S.civil));
    marcar(); ponerCamara(); camara.updateMatrixWorld();
    EM.animar(pausa?0:dt); PU.animar(ms/1000); CH.animar(ms/1000); ET.animar(ms/1000);
    // con el menú o una ventana encima no hace falta dibujar el mundo
    if ($('menu').style.display==='none' && !R.sala) { medirFluidez(ms); if (nCuadro++%(MOVIL?3:2)===0) render.shadowMap.needsUpdate=true; render.render(escena,camara); } dibujarCapa(dt*Math.max(1,pasos)); botonesMapa();
    rUI+=dt; if (rUI>0.25) { rUI=0; refrescar(); tarjeta(); R.pintar(); M.pintarGuia(); N.pintarCarta(); }
    rMini+=dt; if (rMini>0.5||miniSucio) { rMini=0; miniSucio=false; dibujarMini(); }
    rGuardar+=dt; if (rGuardar>15) { rGuardar=0; guardar(); }
  }
  requestAnimationFrame(cuadro);
}
addEventListener('pagehide', guardar);
cargar().then(()=>{ menu(); requestAnimationFrame(cuadro); window.__listo=true; }).catch(err=>{ $('menucuerpo').innerHTML='No se pudo cargar el mundo: '+err.message; console.error(err); });
// Acceso para pruebas
window.juego = {ET, PU, CH, AL, EM, botonesMapa, encargar_:crearDesde, refrescar, foto(){ botonesMapa(); for (const u of unidades) moverModelo(u, 0.02, performance.now()/1000); marcar(); ponerCamara(); camara.updateMatrixWorld(); if (suelo3d) suelo3d.actualizar(); render.shadowMap.needsUpdate=true; render.render(escena,camara); return lienzo.toDataURL('image/jpeg',0.9); }, persona, THREE, render, medir, tocarVia, get trazando(){return trazando;}, andar, ir, propuesta, construirAqui, partesDe, modulos, bonosDe, moverEdificio, set colocando(v){colocando=v;}, get colocando(){return colocando;}, vestir, sitio, radioDe, lugarDe, N, get estiloElegido(){return estiloElegido;}, set estiloElegido(v){estiloElegido=v;}, altura, get geo(){return geo;}, puestoDe, M, get territorio(){return territorio;}, calidad, transitable, buscarCamino, actividad, mas, menos, tareaDe, R, get tiles(){return tiles;}, convocar, abrirEleccion, asignar, decidir, hora, get S(){return S;}, get unidades(){return unidades;}, get edificios(){return edificios;}, nueva, simular, crearUnidad, crearEdificio, porQueNo, pos, BASES, vistaCam, seleccionar, anillo, empleo, encargar, castilloDe, guardar, continuar, leer, get pausa(){return pausa;}, set pausa(v){pausa=v;}, verTodo(){ visto.fill(1); nieblaSucia=true; actualizarNiebla(); }};
