// ============================================================================
// REINO 3D — modelos realistas hechos por código: texturas, edificios,
// naturaleza, personas con esqueleto y terreno continuo
// ============================================================================
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
function dado(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s>>>15), 1|s); t = (t + Math.imul(t ^ (t>>>7), 61|t)) ^ t; return ((t ^ (t>>>14))>>>0)/4294967296; }; }

// ============================ TEXTURAS ============================
function lienzoTex(dibuja, n=128) {
  const c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'); dibuja(x,n,dado(7));
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
const gris = v => `rgb(${v|0},${v|0},${v|0})`;
function grano(x,n,al,cant,min,max,tam=2) { for (let i=0;i<cant;i++) { x.fillStyle=gris(min+al()*(max-min)); x.fillRect(al()*n, al()*n, tam, tam); } }
const TEX = {
  piedra: (x,n,al) => { x.fillStyle=gris(120); x.fillRect(0,0,n,n); for (let f=0;f<6;f++) for (let k=-1;k<5;k++) { const w=n/4, h=n/6, px=k*w+(f%2)*w/2; x.fillStyle=gris(175+al()*75); x.fillRect(px+1.5,f*h+1.5,w-3,h-3); } grano(x,n,al,900,140,235); },
  madera: (x,n,al) => { for (let k=0;k<8;k++) { x.fillStyle=gris(185+al()*55); x.fillRect(k*16,0,16,n); x.fillStyle=gris(95); x.fillRect(k*16,0,1.5,n); for (let j=0;j<14;j++) { x.fillStyle=gris(130+al()*70); x.fillRect(k*16+2+al()*12, al()*n, 1, 8+al()*30); } } },
  teja: (x,n,al) => { x.fillStyle=gris(110); x.fillRect(0,0,n,n); for (let f=0;f<8;f++) for (let k=-1;k<9;k++) { const px=k*16+(f%2)*8; x.fillStyle=gris(165+al()*85); x.beginPath(); x.moveTo(px+1,f*16); x.lineTo(px+15,f*16); x.lineTo(px+15,f*16+10); x.quadraticCurveTo(px+8,f*16+17,px+1,f*16+10); x.fill(); } },
  liso: (x,n,al) => { x.fillStyle=gris(232); x.fillRect(0,0,n,n); grano(x,n,al,1800,205,250); },
  paja: (x,n,al) => { x.fillStyle=gris(175); x.fillRect(0,0,n,n); for (let i=0;i<900;i++) { x.fillStyle=gris(140+al()*110); x.fillRect(al()*n, al()*n, 1.5, 7+al()*12); } for (let f=0;f<4;f++) { x.fillStyle='rgba(0,0,0,.18)'; x.fillRect(0,f*32+29,n,3); } },
  hoja: (x,n,al) => { x.fillStyle=gris(150); x.fillRect(0,0,n,n); for (let i=0;i<700;i++) { x.fillStyle=gris(120+al()*135); x.beginPath(); x.ellipse(al()*n, al()*n, 4, 2, al()*6, 0, 7); x.fill(); } },
  roca: (x,n,al) => { x.fillStyle=gris(195); x.fillRect(0,0,n,n); for (let i=0;i<120;i++) { x.strokeStyle=gris(110+al()*120); x.lineWidth=0.6+al()*1.6; const a=al()*n, b=al()*n; x.beginPath(); x.moveTo(a,b); x.lineTo(a+al()*26-13, b+al()*14-4); x.stroke(); } grano(x,n,al,1400,150,245); }
};
const MATS = ['piedra','madera','teja','liso','paja','hoja','roca'];
export const material = MATS.map(n => new THREE.MeshStandardMaterial({map:lienzoTex(TEX[n]), vertexColors:true, roughness: n==='teja'?0.7:0.92, metalness:0}));

// ============================ CONSTRUCTOR DE PIEZAS ============================
const col = new THREE.Color(), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), qu = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(1,1,1);
// UV proyectadas según la cara, para que la textura tenga el mismo tamaño en todo
function proyectarUV(g, escala) {
  const p=g.attributes.position, n=g.attributes.normal, uv=new Float32Array(p.count*2);
  for (let i=0;i<p.count;i++) { const ax=Math.abs(n.getX(i)), ay=Math.abs(n.getY(i)), az=Math.abs(n.getZ(i));
    const u = ay>ax && ay>az ? p.getX(i) : ax>az ? p.getZ(i) : p.getX(i), w = ay>ax && ay>az ? p.getZ(i) : p.getY(i);
    uv[i*2]=u*escala; uv[i*2+1]=w*escala; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
}
function pintar(g, color) {
  col.set(color); const n=g.attributes.position.count, a=new Float32Array(n*3);
  for (let i=0;i<n;i++) { a[i*3]=col.r; a[i*3+1]=col.g; a[i*3+2]=col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a,3));
}
export const CULTURAS_ARQ = {
  castellana:{n:'Castellana', i:'🏰', nota:'piedra y teja · +8% defensa', b:{defensa:.08}},
  nordica:   {n:'Nórdica',    i:'🪓', nota:'madera y techos empinados · +8% daño', b:{ataque:.08}},
  mexica:    {n:'Mexica',     i:'🌽', nota:'plataformas y pirámide · +12% comida', b:{comida:.12}},
  andalusi:  {n:'Andalusí',   i:'🕌', nota:'cal blanca y cúpulas · +20% oro', b:{oro:.2}},
  oriental:  {n:'Oriental',   i:'🏯', nota:'vigas rojas y pagodas · +12% madera y saber', b:{madera:.12,saber:.15}}
};
const ESTILOS = {
  castellana:{piedra:0xb3aa98, piedra2:0x8f887a, yeso:0xe4d9c2, viga:0x4a3522, muro:'liso', forma:'aguas', torre:'cono', adobe:false},
  nordica:   {piedra:0x8d8a84, piedra2:0x716e69, yeso:0x86603c, viga:0x33220f, muro:'madera', forma:'empinado', torre:'empinado', teja:0x5a4232, mat:'madera'},
  mexica:    {piedra:0xc9b595, piedra2:0xa89374, yeso:0xefe3cb, viga:0x8a2f22, muro:'liso', forma:'plano', torre:'plano', adobe:true},
  andalusi:  {piedra:0xd9c49c, piedra2:0xb89f78, yeso:0xf4efe2, viga:0x6a4526, muro:'liso', forma:'plano', torre:'cupula', cupula:true, adobe:true},
  oriental:  {piedra:0xa9a49a, piedra2:0x85817a, yeso:0xeadfc6, viga:0x8e2b1f, muro:'liso', forma:'pagoda', torre:'pagoda', teja:0x3d4652}
};
let E = ESTILOS.castellana, NIVEL = 2;
class Obra {
  constructor() { this.partes={}; }
  add(mat, geom, color, x=0, y=0, z=0, rx=0, ry=0, rz=0, escalaUV=1.6) {
    if (this.edificio && NIVEL===5 && mat==='teja') color=0xd8a62f;   // nivel 5: tejados dorados
    // nivel 1: construcciones humildes de madera o adobe, techo de paja
    if (this.edificio && NIVEL===1) { if (mat==='piedra') { mat=E.adobe?'liso':'madera'; color=E.adobe?0xb58c62:0x93714c; } else if (mat==='teja') { mat='paja'; color=0xb99752; } }
    const g = geom.index ? geom.toNonIndexed() : geom;
    m4.compose(v1.set(x,y,z), qu.setFromEuler(eu.set(rx,ry,rz)), v2.set(1,1,1)); g.applyMatrix4(m4);
    if (this.T) g.applyMatrix4(this.T);
    proyectarUV(g, escalaUV); pintar(g, color);
    (this.partes[mat] = this.partes[mat] || []).push(g); return this;
  }
  // todo lo que se arme dentro de fn queda girado y movido a (x,z)
  marco(x,z,ry,fn) { const antes=this.T, m=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z); this.T=antes?antes.clone().multiply(m):m; fn(); this.T=antes; return this; }
  // atajos: la y siempre es la base de la pieza
  caja(mat, color, w,h,d, x=0,y=0,z=0, ry=0, rx=0, rz=0) { return this.add(mat, new THREE.BoxGeometry(w,h,d), color, x, y+h/2, z, rx, ry, rz); }
  cil(mat, color, r1,r2,h, x=0,y=0,z=0, lados=10) { return this.add(mat, new THREE.CylinderGeometry(r1,r2,h,lados), color, x, y+h/2, z); }
  // techo de cuatro aguas
  cuatro(mat, color, w,h,d, x,y,z) { const g=new THREE.ConeGeometry(0.707,1,4,1,true).rotateY(PI/4).scale(w,h,d); return this.add(mat, g, color, x, y+h/2, z); }
  pagoda(mat, color, w,h,d, x,y,z) { this.cuatro(mat,color,w*1.3,h*0.62,d*1.3,x,y,z); this.caja('liso',E.viga,w*0.55,h*0.22,d*0.55,x,y+h*0.34,z); this.cuatro(mat,color,w*0.9,h*0.62,d*0.9,x,y+h*0.52,z);
    for (const a of [-1,1]) for (const b of [-1,1]) this.add(mat, new THREE.ConeGeometry(0.035,0.16,4), color, x+a*w*0.62, y+0.06, z+b*d*0.62, b*0.7, 0, -a*0.7); this.cono('liso',0xd9b44a,0.035,0.12,x,y+h*1.12,z,6); return this; }
  cupula(x,y,z,r,color) { this.cil('liso',E.yeso,r*0.95,r*0.95,r*0.35,x,y,z,14); this.add('liso', new THREE.SphereGeometry(r,14,8,0,PI*2,0,PI/2).scale(1,1.15,1), color, x,y+r*0.35,z); this.cil('liso',0xd9b44a,0.012,0.012,r*0.6,x,y+r*1.45,z,5); this.add('liso', new THREE.IcosahedronGeometry(0.035,0), 0xd9b44a, x,y+r*2.0,z); return this; }
  cono(mat, color, r,h, x=0,y=0,z=0, lados=10, ry=0) {
    if (this.edificio && NIVEL>1 && (mat==='teja'||mat==='paja') && r>0.14) {
      if (E.torre==='cupula') return this.cupula(x,y,z,r*0.85,color);
      if (E.torre==='pagoda') return this.pagoda('teja',E.teja,r*1.7,h*0.8,r*1.7,x,y,z);
      if (E.torre==='plano') { this.caja('liso',E.yeso,r*1.7,0.1,r*1.7,x,y,z); this.caja('liso',color,r*1.75,0.05,r*1.75,x,y+0.1,z); return this.almenas(E.piedra,r*1.7,r*1.7,x,y+0.15,z,0.16); }
      if (E.torre==='empinado') { mat='madera'; color=E.teja; h*=1.35; }
    }
    return this.add(mat, new THREE.ConeGeometry(r,h,lados), color, x, y+h/2, z, 0, ry); }
  // techo a dos aguas (cumbrera a lo largo de x) con sus dos triángulos laterales
  techo(mat, color, w,h,d, x=0,y=0,z=0, ry=0, muro=null) {
    if (this.edificio) {
      const ancho = ry ? d : w, fondo = ry ? w : d;
      if (E.forma==='plano') { this.caja('liso',E.yeso,ancho+0.08,0.09,fondo*0.92,x,y,z); this.caja('liso',color,ancho+0.11,0.035,fondo*0.95,x,y+0.09,z); this.almenas(E.piedra,ancho+0.06,fondo*0.9,x,y+0.12,z,0.18);
        if (E.cupula && NIVEL>1 && ancho>0.6) this.cupula(x,y+0.12,z,Math.min(ancho,fondo)*0.26,color); else if (ancho>0.6) this.cuatro('paja',0xc2a35c,ancho*0.55,h*0.7,fondo*0.55,x,y+0.12,z); return this; }
      if (E.forma==='pagoda' && NIVEL>1) return this.pagoda('teja',E.teja,ancho,h*1.15,fondo*0.95,x,y,z);
      if (E.forma==='empinado') { if (NIVEL>1) { mat='madera'; color=E.teja; } h*=1.6; for (const l of [-1,1]) for (const g of [-1,1]) { const px=ry?0:l*(w/2+0.06), pz=ry?l*(w/2+0.06):0; const b=new THREE.BoxGeometry(0.035,0.3,0.035); this.add('madera',b,E.viga, x+px+(ry?g*0.05:0), y+h+0.08, z+pz+(ry?0:g*0.05), ry?0:g*0.6, 0, ry?-g*0.6:0); } }
    }
    const largo=Math.hypot(d/2,h), ang=Math.atan2(h,d/2), g=new THREE.Group();
    const partes=[];
    for (const l of [-1,1]) { const f=new THREE.BoxGeometry(w+0.14, 0.055, largo+0.08); f.rotateX(l*ang); f.translate(0, h/2+0.025, l*d/4); partes.push([mat,f,color]); }
    partes.push(['madera', new THREE.BoxGeometry(w+0.16,0.06,0.07).translate(0,h+0.04,0), 0x4a3522]);
    if (muro) for (const l of [-1,1]) { const t=new THREE.BufferGeometry(); const a=[0,0,-d/2], b=[0,0,d/2], c=[0,h,0]; const v = l>0 ? [...b,...a,...c] : [...a,...b,...c]; t.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); t.computeVertexNormals(); t.translate(l*w/2,0,0); t.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6),2)); partes.push([muro[0], t, muro[1]]); }
    for (const [m,f,c] of partes) { f.rotateY(ry); this.add(m, f, c, x, y, z); }
    return this;
  }
  // almenas alrededor de un rectángulo
  almenas(color, w, d, x, y, z, paso=0.2) {
    for (let a=-w/2+0.06; a<=w/2; a+=paso) { this.caja('piedra',color,0.09,0.11,0.09, x+a,y,z-d/2+0.05); this.caja('piedra',color,0.09,0.11,0.09, x+a,y,z+d/2-0.05); }
    for (let b=-d/2+0.25; b<=d/2-0.2; b+=paso) { this.caja('piedra',color,0.09,0.11,0.09, x-w/2+0.05,y,z+b); this.caja('piedra',color,0.09,0.11,0.09, x+w/2-0.05,y,z+b); }
    return this;
  }
  ventana(x,y,z,ry=0) { this.caja('liso',0x1c1712,0.1,0.15,0.03,x,y,z,ry); this.caja('madera',0x3e2c1b,0.14,0.025,0.05,x,y-0.02,z,ry); return this; }
  puerta(x,z,ry=0,h=0.36,w=0.22) { this.caja('madera',0x5a3b22,w,h,0.04,x,0,z,ry); this.caja('madera',0x2e1f12,w+0.07,0.05,0.06,x,h,z,ry); return this; }
  listo() {
    const usados = MATS.map((n,k)=>[n,k]).filter(([n])=>this.partes[n]);
    const g = mergeGeometries(usados.map(([n])=>this.partes[n].length>1 ? mergeGeometries(this.partes[n]) : this.partes[n][0]), true);
    g.groups.forEach((gr,i)=>gr.materialIndex=usados[i][1]);
    const p=g.attributes.position, c=g.attributes.color; if (c) for (let i=0;i<p.count;i++) { const k=0.7+0.34*Math.min(1,Math.max(0,p.getY(i)/0.75)); c.setXYZ(i, c.getX(i)*k, c.getY(i)*k, c.getZ(i)*k); }
    g.computeBoundingSphere(); return g;
  }
}
// deforma vértices compartidos por igual, para rocas y copas de árbol
function rugoso(g, fuerza, al) {
  const p=g.attributes.position, mapa=new Map();
  for (let i=0;i<p.count;i++) { const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(); let f=mapa.get(k); if (f===undefined) mapa.set(k, f=1+(al()-0.5)*fuerza); p.setXYZ(i, p.getX(i)*f, p.getY(i)*f, p.getZ(i)*f); }
  g.computeVertexNormals(); return g;
}

// ============================ EDIFICIOS ============================
let PIEDRA=0xb3aa98, PIEDRA2=0x8f887a, VIGA=0x4a3522, YESO=0xe4d9c2;
const MADERA=0x8a6440, PAJA=0xc7a45c, TIERRA=0x8a7052, HIERRO=0x55575c;
const TELA = {blue:0x2f558c, red:0x93362b, green:0x3d6e43, yellow:0xb1872e};
const TEJA = {blue:0x4a5d78, red:0x95503a, green:0x56714f, yellow:0xa9793a};

function casaBase(o, al, w, d, h, techo, matTecho, x=0, z=0, pisos=1) {
  if (NIVEL>=3) { h*=1.3; pisos++; }
  if (NIVEL===1) { h*=0.85; w*=0.92; }
  o.caja('piedra',PIEDRA2,w+0.06,0.1,d+0.06,x,0,z);
  o.caja(NIVEL===1&&!E.adobe?'madera':E.muro, NIVEL===1&&!E.adobe?0x9a7750:YESO, w,h,d,x,0.1,z);
  for (const a of [-w/2,0,w/2]) for (const b of [-d/2,d/2]) o.caja('madera',VIGA,0.05,h,0.035,x+a,0.1,z+b);
  for (let p=1;p<=pisos;p++) o.caja('madera',VIGA,w+0.05,0.045,d+0.04,x,0.1+h*p/pisos-0.045,z);
  for (const a of [-w/2-0.005,w/2+0.005]) o.caja('madera',VIGA,0.03,Math.hypot(h,d*0.6),0.045,x+a,0.12,z,0,0.6).caja('madera',VIGA,0.03,0.05,d,x+a,0.1+h/2,z);
  o.techo(matTecho,techo,w+0.04,h*0.55+0.14,d+0.2,x,0.1+h,z,0,[E.muro,YESO]);
  o.puerta(x-w*0.18, z+d/2+0.02);
  o.ventana(x+w*0.22, 0.28, z+d/2+0.02); if (pisos>1) { o.ventana(x+w*0.22,0.1+h*0.64,z+d/2+0.02); o.ventana(x-w*0.22,0.1+h*0.64,z+d/2+0.02); }
  o.ventana(x+w/2+0.02, 0.28, z-d*0.15, PI/2).ventana(x-w/2-0.02, 0.28, z+d*0.15, PI/2);
  o.caja('piedra',PIEDRA,0.14,h+0.45,0.14,x-w*0.28,0.1,z-d*0.25);
}
function torreRedonda(o, x, z, r, h, color, lados=12) {
  o.cil('piedra',PIEDRA,r,r*1.12,h,x,0,z,lados); o.cil('piedra',PIEDRA2,r*1.14,r*1.14,0.08,x,h-0.02,z,lados);
  o.cono('teja',color,r*1.32,r*2.1,x,h+0.06,z,lados); o.cil('madera',VIGA,0.012,0.012,0.22,x,h+0.06+r*2.0,z,5);
  for (let k=0;k<3;k++) { const a=k*2.1+0.5; o.caja('liso',0x1c1712,0.05,0.14,0.04,x+Math.sin(a)*r*1.02,h*0.45+k*0.14,z+Math.cos(a)*r*1.02,a); }
}
function estandarte(o, x, y, z, color, alto=0.75) { o.cil('madera',VIGA,0.018,0.022,alto,x,y,z,6); o.caja('liso',color,0.3,0.2,0.012,x+0.16,y+alto-0.22,z); o.caja('liso',0xd9c27a,0.3,0.025,0.016,x+0.16,y+alto-0.13,z); o.cono('liso',0xd9c27a,0.03,0.07,x,y+alto,z,6); }

const EDIF = {
  castle(o,c) {
    if (NIVEL===1) return salonComunal(o,c);
    o.caja('piedra',PIEDRA2,2.34,0.12,2.34);
    // murallas con almenas y puerta al frente
    for (const [w,d,x,z] of [[1.9,0.16,0,-1.0],[0.16,1.9,-1.0,0],[0.16,1.9,1.0,0],[0.62,0.16,-0.68,1.0],[0.62,0.16,0.68,1.0]]) o.caja('piedra',PIEDRA,w,0.56,d,x,0.1,z);
    o.almenas(PIEDRA,2.12,2.12,0,0.66,0,0.2);
    for (const x of [-0.3,0.3]) { o.caja('piedra',PIEDRA2,0.22,0.86,0.26,x,0.1,1.02); o.almenas(PIEDRA,0.24,0.28,x,0.96,1.02,0.14); o.caja('liso',TELA[c],0.12,0.34,0.02,x,0.46,1.16); }
    o.caja('piedra',PIEDRA,0.4,0.24,0.2,0,0.62,1.02);
    o.caja('liso',0x1c1712,0.38,0.5,0.04,0,0.12,0.95); o.caja('madera',0x6a4526,0.32,0.4,0.04,0,0.12,0.98);
    for (const x of [-0.08,0.08]) o.caja('liso',HIERRO,0.015,0.4,0.015,x,0.12,1.01);
    for (let k=0;k<3;k++) o.caja('piedra',PIEDRA2,0.56-k*0.06,0.04,0.14,0,0.1-k*0.04,1.14+k*0.1);
    // cuatro torres en las esquinas
    for (const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) torreRedonda(o,x,z,0.25,NIVEL>=3?1.18:1.0,TEJA[c]);
    // torre del homenaje
    const alto=NIVEL>=3?1.55:1.3;
    o.caja('piedra',PIEDRA,1.0,alto,0.86,0,0.1,-0.2); o.caja('piedra',PIEDRA2,1.12,0.1,0.98,0,alto+0.08,-0.2); o.almenas(PIEDRA,1.12,0.98,0,alto+0.18,-0.2,0.2);
    for (const x of [-0.28,0,0.28]) { o.ventana(x,0.78,0.245); o.ventana(x,1.12,0.245); }
    for (const z of [-0.42,0.02]) { o.ventana(0.51,0.9,z,PI/2); o.ventana(-0.51,0.9,z,PI/2); }
    o.cono('teja',TEJA[c],0.62,0.66,0,alto+0.18,-0.2,4,PI/4);
    estandarte(o,0,alto+0.7,-0.2,TELA[c],0.75);
  },
  home_A(o,c,al) { casaBase(o,al,0.82,0.62,0.48,PAJA,'paja'); o.caja('madera',MADERA,0.2,0.16,0.14,0.55,0,0.18,0.3); o.cil('madera',0x6d4a2a,0.07,0.07,0.17,0.52,0,-0.2,8); o.caja('liso',TELA[c],0.14,0.14,0.012,0.12,0.42,0.33); },
  home_B(o,c,al) { casaBase(o,al,0.98,0.72,0.74,TEJA[c],'teja',0,0,2); o.caja('madera',MADERA,0.36,0.04,0.2,-0.18,0.46,0.46); for (const x of [-0.33,-0.03]) o.caja('madera',VIGA,0.035,0.46,0.035,x,0,0.52); },
  granero(o,c,al) { const alto=NIVEL>=3?0.72:0.58;
    o.caja('piedra',PIEDRA2,1.3,0.06,1.15); for (const x of [-0.36,0.36]) for (const z of [-0.36,0.2]) o.cil('piedra',PIEDRA,0.08,0.11,0.16,x,0.06,z,8);
    o.caja('madera',MADERA,0.98,0.07,0.82,0,0.22,-0.08); o.cil(E.adobe?'liso':'madera',E.adobe?YESO:0xa9743c,0.46,0.42,alto,0,0.29,-0.08,12);
    for (const y of [0.4,0.29+alto-0.12]) o.cil('madera',VIGA,0.475,0.475,0.045,0,y,-0.08,12);
    o.cono('paja',PAJA,0.62,0.56,0,0.29+alto,-0.08,12); o.cil('madera',VIGA,0.015,0.015,0.2,0,0.8+alto,-0.08,5);
    o.puerta(0,0.37,0.29); o.caja('madera',MADERA,0.3,0.035,0.4,0,0.13,0.52); for (const x of [-0.13,0.13]) o.caja('madera',VIGA,0.03,0.05,0.42,x,0.14,0.52);
    for (const [x,z] of [[0.62,0.3],[0.72,0.52],[0.52,0.6]]) { o.cil('paja',PAJA,0.09,0.11,0.2,x,0.06,z,8); o.cono('paja',PAJA,0.1,0.08,x,0.26,z,8); } },
  bodega(o,c,al) { casaBase(o,al,1.2,0.78,0.52,TEJA[c],'teja',0.08,-0.18);
    o.caja('piedra',PIEDRA,1.32,0.2,0.9,0.08,0,-0.18); o.caja('liso',0x1c1712,0.34,0.36,0.03,0.2,0.1,0.22); for (const x of [0.0,0.4]) o.caja('madera',VIGA,0.05,0.4,0.06,x,0.1,0.23);
    for (let k=0;k<3;k++) o.add('madera', new THREE.CylinderGeometry(0.065,0.065,0.6,9).rotateX(PI/2), 0x8b6038, 0.82,0.09+(k===2?0.11:0), 0.3+(k===1?0.14:0)+(k===2?0.07:0));
    for (const [x,z] of [[0.66,0.72],[0.82,0.66]]) { o.cil('madera',0x6d4a2a,0.09,0.09,0.2,x,0,z,10); o.cil('liso',HIERRO,0.095,0.095,0.02,x,0.14,z,10); }
    for (let k=0;k<4;k++) o.caja('piedra',k%2?PIEDRA:PIEDRA2,0.16,0.12,0.14,0.2+(k%2)*0.17,k>1?0.12:0,0.72); },
  school(o,c) { o.caja('piedra',PIEDRA2,1.56,0.14,1.12,0,0,-0.08); o.caja(E.muro,YESO,1.36,0.66,0.74,0,0.14,-0.2);
    for (const x of [-0.6,-0.3,0.3,0.6]) o.cil('piedra',0xe8e2d0,0.045,0.055,0.56,x,0.14,0.36,8); o.caja('piedra',0xe8e2d0,1.4,0.09,0.34,0,0.7,0.3);
    o.techo('teja',TEJA[c],1.42,0.36,1.0,0,0.8,-0.08,0,[E.muro,YESO]);
    o.puerta(0,0.18,0,0.44,0.28); for (const x of [-0.45,0.45]) { o.ventana(x,0.34,0.18); o.ventana(x,0.56,0.18); }
    o.caja('piedra',0xe8e2d0,0.36,0.34,0.36,0,1.1,-0.2); o.cil('liso',0xd9b44a,0.07,0.09,0.13,0,1.2,0.02,8); o.cono('teja',TEJA[c],0.3,0.42,0,1.44,-0.2,4,PI/4);
    for (let k=0;k<3;k++) o.caja('piedra',PIEDRA,0.6-k*0.08,0.045,0.13,0,0.09-k*0.045,0.52+k*0.11);
    o.caja('madera',MADERA,0.3,0.04,0.18,0.55,0.2,0.62); o.caja('liso',0xf2ead2,0.1,0.03,0.08,0.5,0.24,0.62,0.3); o.caja('liso',TELA[c],0.1,0.04,0.07,0.62,0.24,0.62,-0.2); estandarte(o,-0.7,0,0.55,TELA[c],0.9); },
  tavern(o,c,al) { casaBase(o,al,1.05,0.74,0.72,TEJA[c],'teja',0,-0.08,2); o.caja('madera',VIGA,0.3,0.025,0.03,0.52,0.6,0.36); o.caja('madera',MADERA,0.2,0.17,0.025,0.56,0.4,0.36); o.caja('liso',0xd8b04a,0.09,0.09,0.035,0.56,0.45,0.36);
    for (const [x,z] of [[0.58,0.52],[0.72,0.42],[-0.62,0.46]]) { o.cil('madera',0x7a5330,0.09,0.09,0.2,x,0,z,10); o.cil('liso',HIERRO,0.094,0.094,0.02,x,0.05,z,10); o.cil('liso',HIERRO,0.094,0.094,0.02,x,0.13,z,10); }
    o.caja('madera',MADERA,0.42,0.04,0.2,-0.1,0.16,0.66); o.caja('madera',VIGA,0.04,0.16,0.14,-0.27,0,0.66).caja('madera',VIGA,0.04,0.16,0.14,0.07,0,0.66); },
  windmill(o,c) { o.cil('piedra',PIEDRA,0.3,0.46,1.15,0,0,0,12); o.cil('madera',VIGA,0.33,0.33,0.08,0,1.13,0,12); o.cono('paja',PAJA,0.42,0.5,0,1.2,0,12); o.puerta(0,0.45); o.ventana(0,0.6,0.39); o.ventana(0.37,0.7,0,PI/2); o.cil('madera',VIGA,0.05,0.05,0.22,0,1.02,0.36,8); },
  aspas(o) { for (let k=0;k<4;k++) { const a=k*PI/2+PI/4; const br=new THREE.BoxGeometry(0.035,0.85,0.03).translate(0,0.42,0).rotateZ(a); o.add('madera',br,VIGA); const vela=new THREE.BoxGeometry(0.2,0.6,0.012).translate(0.11,0.5,0).rotateZ(a); o.add('liso',vela,0xe9e0c8); } o.add('madera', new THREE.CylinderGeometry(0.07,0.07,0.08,8).rotateX(PI/2), VIGA); },
  lumbermill(o,c) { for (const x of [-0.55,0.55]) for (const z of [-0.4,0.34]) o.caja('madera',VIGA,0.07,0.72,0.07,x,0,z); o.caja('madera',MADERA,1.14,0.56,0.05,0,0.06,-0.42); o.techo('madera',0x6f4e30,1.18,0.34,1.02,0,0.72,-0.03);
    o.caja('madera',MADERA,0.62,0.05,0.24,-0.05,0.22,0.02); for (const x of [-0.3,0.2]) o.caja('madera',VIGA,0.05,0.22,0.2,x,0,0.02); o.add('liso', new THREE.CylinderGeometry(0.13,0.13,0.015,16).rotateX(PI/2), 0xaeb2b8, 0,0.33,0.02);
    o.add('madera', new THREE.CylinderGeometry(0.07,0.07,0.7,9).rotateZ(PI/2), 0x8b6038, -0.05,0.34,0.02);
    for (const [y,z] of [[0.08,0.56],[0.08,0.72],[0.21,0.64]]) o.add('madera', new THREE.CylinderGeometry(0.075,0.075,0.95,9).rotateZ(PI/2), 0x7a5230, 0.1,y,z);
    o.caja('liso',TELA[c],0.2,0.12,0.012,-0.3,0.55,0.42); },
  mine(o,c,al) { for (const [r,x,y,z] of [[0.55,0,0.2,-0.3],[0.4,-0.42,0.1,-0.05],[0.38,0.45,0.1,-0.1],[0.3,0.05,0.62,-0.35]]) o.add('roca', rugoso(new THREE.IcosahedronGeometry(r,1),0.35,al), 0x8d857a, x,y,z);
    o.caja('liso',0x0d0a08,0.34,0.38,0.1,0,0,0.19); for (const x of [-0.21,0.21]) o.caja('madera',MADERA,0.08,0.44,0.1,x,0,0.25); o.caja('madera',MADERA,0.56,0.09,0.12,0,0.42,0.25);
    for (const x of [-0.08,0.08]) o.caja('liso',HIERRO,0.025,0.02,0.6,x,0,0.55); for (let k=0;k<4;k++) o.caja('madera',VIGA,0.26,0.015,0.045,0,0,0.32+k*0.15);
    o.caja('madera',0x6d4a2a,0.22,0.12,0.24,0,0.07,0.68); o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.11,0),0.4,al), 0x6f6a62, 0,0.21,0.68);
    for (const x of [-0.11,0.11]) for (const z of [0.6,0.76]) o.add('liso', new THREE.CylinderGeometry(0.045,0.045,0.025,8).rotateZ(PI/2), HIERRO, x,0.05,z); },
  barracks(o,c,al) { o.caja('piedra',PIEDRA2,1.34,0.1,0.82,0,0,-0.12); o.caja('piedra',PIEDRA,1.26,0.55,0.74,0,0.1,-0.12); o.techo('teja',TEJA[c],1.28,0.42,0.92,0,0.65,-0.12,0,['piedra',PIEDRA]);
    o.puerta(0,0.27,0,0.42,0.3); for (const x of [-0.45,-0.24,0.24,0.45]) o.ventana(x,0.34,0.26); for (const x of [-0.55,0.55]) { estandarte(o,x,0,0.46,TELA[c],0.95); }
    o.cil('madera',VIGA,0.025,0.025,0.42,0.34,0,0.62,6); o.caja('paja',PAJA,0.16,0.18,0.1,0.34,0.24,0.62); o.caja('madera',VIGA,0.34,0.035,0.035,0.34,0.36,0.62); },
  tower_A(o,c) { o.cil('piedra',PIEDRA2,0.46,0.5,0.14,0,0,0,12); o.cil('piedra',PIEDRA,0.34,0.42,1.55,0,0.1,0,12); o.cil('madera',MADERA,0.47,0.43,0.1,0,1.62,0,12);
    for (let k=0;k<8;k++) { const a=k*PI/4; o.caja('madera',VIGA,0.05,0.34,0.05,Math.sin(a)*0.42,1.72,Math.cos(a)*0.42); o.caja('madera',MADERA,0.24,0.14,0.035,Math.sin(a+PI/8)*0.4,1.72,Math.cos(a+PI/8)*0.4,a+PI/8); }
    o.cono('teja',TEJA[c],0.58,0.6,0,2.04,0,12); o.puerta(0,0.42); for (const y of [0.6,1.05]) o.ventana(0,y,0.39); estandarte(o,0,2.55,0,TELA[c],0.45); },
  archeryrange(o,c) { for (const x of [-0.55,0.55]) for (const z of [-0.55,-0.1]) o.caja('madera',VIGA,0.06,0.62,0.06,x,0,z); o.techo('paja',PAJA,1.14,0.3,0.66,0,0.62,-0.32);
    o.caja('madera',MADERA,1.1,0.3,0.04,0,0,-0.56); for (let k=0;k<4;k++) o.caja('madera',0x6d4a2a,0.015,0.34,0.03,-0.3+k*0.1,0.06,-0.5);
    for (const x of [-0.68,-0.34,0,0.34,0.68]) o.caja('madera',MADERA,0.045,0.22,0.045,x,0,0.3); o.caja('madera',MADERA,1.4,0.03,0.03,0,0.16,0.3); estandarte(o,-0.7,0,-0.3,TELA[c],0.95); },
  blacksmith(o,c) { o.caja('piedra',PIEDRA2,1.14,0.08,0.92); o.caja('piedra',PIEDRA,1.06,0.62,0.4,0,0.08,-0.24); for (const x of [-0.5,0.5]) o.caja('madera',VIGA,0.07,0.6,0.07,x,0.08,0.34); o.techo('teja',TEJA[c],1.1,0.36,0.98,0,0.68,0.02,0,['piedra',PIEDRA]);
    o.caja('piedra',PIEDRA2,0.3,1.35,0.3,-0.34,0.08,-0.22); o.caja('piedra',PIEDRA,0.36,0.08,0.36,-0.34,1.43,-0.22);
    o.caja('piedra',PIEDRA2,0.32,0.22,0.22,0.24,0.08,0.02); o.caja('liso',0xff8a2a,0.2,0.04,0.14,0.24,0.3,0.02);
    o.cil('madera',VIGA,0.07,0.08,0.14,0.05,0.08,0.34,8); o.caja('liso',HIERRO,0.22,0.07,0.09,0.05,0.22,0.34); o.cono('liso',HIERRO,0.04,0.09,0.2,0.22,0.34,6); },
  wall_straight(o) { o.caja('piedra',PIEDRA2,2.06,0.12,0.42); o.caja('piedra',PIEDRA,2.02,0.66,0.3,0,0.1,0); o.caja('piedra',PIEDRA2,2.06,0.07,0.4,0,0.74,0); for (let x=-0.88;x<=0.9;x+=0.3) { o.caja('piedra',PIEDRA,0.16,0.16,0.09,x,0.8,0.15); o.caja('piedra',PIEDRA,0.16,0.16,0.09,x,0.8,-0.15); } },
  market(o,c) { [[-0.42,-0.3,TELA[c]],[0.45,-0.2,0xb4562f],[-0.02,0.45,0xd5c9a4]].forEach(([x,z,t],k)=>{ for (const a of [-0.26,0.26]) for (const b of [-0.16,0.16]) o.caja('madera',VIGA,0.035,b<0?0.62:0.5,0.035,x+a,0,z+b);
      o.caja('liso',t,0.64,0.025,0.46,x,0.54,z,0,0.3); o.caja('madera',MADERA,0.52,0.07,0.28,x,0.2,z); o.caja('madera',0x6d4a2a,0.5,0.2,0.2,x,0,z-0.02);
      for (let j=0;j<6;j++) o.add('liso', new THREE.IcosahedronGeometry(0.045,0), [0xc0392b,0xe0a030,0x6fa03a,0xd9b56a][(j+k)%4], x-0.2+j*0.08, 0.31, z+0.05); });
    o.caja('madera',MADERA,0.16,0.15,0.16,0.55,0,0.4,0.4); o.add('paja', new THREE.IcosahedronGeometry(0.11,1), 0xb99a68, -0.6,0.08,0.3); },
  church(o,c) { o.caja('piedra',PIEDRA2,0.72,0.1,1.2,0.12,0,0); o.caja('piedra',0xcfc6b2,0.64,0.75,1.12,0.12,0.1,0); o.techo('teja',TEJA[c],1.14,0.5,0.82,0.12,0.85,0,PI/2,['piedra',0xcfc6b2]);
    for (const z of [-0.3,0,0.3]) for (const x of [-0.22,0.46]) o.caja('liso',0x2b3a55,0.03,0.3,0.1,x,0.34,z);
    o.caja('piedra',0xcfc6b2,0.42,1.55,0.42,-0.36,0,0.42); o.caja('piedra',PIEDRA2,0.5,0.07,0.5,-0.36,1.55,0.42); o.cono('teja',TEJA[c],0.36,0.85,-0.36,1.62,0.42,4,PI/4);
    o.caja('liso',0xd9c27a,0.025,0.2,0.025,-0.36,2.43,0.42).caja('liso',0xd9c27a,0.11,0.025,0.025,-0.36,2.55,0.42);
    o.caja('liso',0x1c1712,0.12,0.22,0.03,-0.36,1.2,0.64); o.puerta(0.12,0.58,0,0.44,0.26); o.add('liso', new THREE.CylinderGeometry(0.09,0.09,0.03,12).rotateX(PI/2), 0x39507a, 0.12,0.72,0.57); },
  tower_catapult(o,c) { casaBase(o,null,0.7,0.6,0.5,TEJA[c],'teja',-0.3,-0.25); o.caja('madera',MADERA,0.6,0.1,0.75,0.38,0.14,0.2); for (const x of [0.2,0.56]) o.caja('madera',VIGA,0.07,0.42,0.09,x,0.2,0.25); o.caja('madera',VIGA,0.44,0.06,0.06,0.38,0.58,0.25);
    o.caja('madera',MADERA,0.07,0.07,0.8,0.38,0.62,0.12,0,0.45); for (const x of [0.08,0.68]) for (const z of [-0.05,0.45]) o.add('madera', new THREE.CylinderGeometry(0.14,0.14,0.06,10).rotateZ(PI/2), VIGA, x,0.14,z);
    for (let k=0;k<4;k++) o.add('roca', new THREE.IcosahedronGeometry(0.09,0), 0x8d8a85, 0.62-k*0.13,0.08,0.66); },
  bakery(o,c,al) { casaBase(o,al,0.86,0.66,0.5,TEJA[c],'teja',-0.14,-0.16); o.add('piedra', new THREE.SphereGeometry(0.24,12,8,0,PI*2,0,PI/2), 0xb4704a, 0.48,0.14,0.28); o.caja('piedra',PIEDRA2,0.5,0.14,0.5,0.48,0,0.28); o.caja('liso',0xff8a2a,0.13,0.1,0.04,0.48,0.14,0.5); o.cil('piedra',PIEDRA2,0.05,0.06,0.45,0.48,0.3,0.18,7);
    o.caja('madera',MADERA,0.4,0.035,0.2,-0.2,0.24,0.5); for (const x of [-0.37,-0.03]) o.caja('madera',VIGA,0.035,0.24,0.16,x,0,0.5); for (let k=0;k<4;k++) o.add('paja', new THREE.CapsuleGeometry(0.028,0.05,3,6).rotateZ(PI/2), 0xc98d45, -0.34+k*0.095,0.3,0.5); }
};
function piramide(o, c) {
  [[1.66,0.3],[1.36,0.3],[1.06,0.3],[0.8,0.28]].reduce((y,[w,h],k)=>{ o.caja('piedra',k%2?PIEDRA2:PIEDRA,w,h,w*0.94,0,y,-0.05); o.caja('liso',k%2?0x9a3526:TELA[c],w+0.02,0.04,w*0.94+0.02,0,y+h-0.04,-0.05); return y+h; },0);
  for (let k=0;k<11;k++) o.caja('piedra',0xd8c6a4,0.44,0.11,0.11,0,k*0.107,0.82-k*0.042);
  for (const x of [-0.27,0.27]) o.caja('piedra',0x9a3526,0.07,0.08,0.7,x,0.55,0.55,0,0.9);
  o.caja('liso',YESO,0.56,0.4,0.4,0,1.18,-0.1); o.caja('liso',0x1c1712,0.2,0.28,0.03,0,1.18,0.11); o.caja('liso',0x9a3526,0.64,0.09,0.48,0,1.58,-0.1); o.cuatro('paja',0xc2a35c,0.66,0.48,0.52,0,1.67,-0.1);
  for (const x of [-0.6,0.6]) { o.cil('piedra',PIEDRA2,0.1,0.07,0.34,x,0,0.82,8); o.cono('liso',0xff8a2a,0.07,0.2,x,0.34,0.82,6); }
  for (const x of [-0.42,0.42]) estandarte(o,x,0.88,0.2,TELA[c],0.8);
  if (NIVEL>=3) { for (const x of [-0.62,0.62]) { o.caja('piedra',PIEDRA,0.34,0.75,0.34,x,0.3,-0.5); o.caja('liso',0x9a3526,0.4,0.07,0.4,x,1.05,-0.5); o.cuatro('paja',0xc2a35c,0.42,0.32,0.42,x,1.12,-0.5); } o.cono('liso',0xe8b93a,0.09,0.3,0,2.14,-0.1,6); }
}
// Utilería alrededor de cada edificio para que se reconozca de un vistazo
function utileria(o, nombre, c, al) {
  const cerca=(x,z,largo,giro=0)=>{ for (let k=0;k<=3;k++) { const t=(k/3-0.5)*largo; o.caja('madera',VIGA,0.035,0.18,0.035,x+Math.cos(giro)*t,0,z-Math.sin(giro)*t); } for (const y of [0.07,0.14]) o.caja('madera',MADERA,largo,0.022,0.018,x,y,z,giro); };
  const barril=(x,z)=>{ o.cil('madera',0x6d4a2a,0.07,0.07,0.17,x,0,z,9); o.cil('liso',HIERRO,0.074,0.074,0.018,x,0.12,z,9); };
  const mata=(x,z,flor)=>{ o.add('hoja', new THREE.IcosahedronGeometry(0.075,0), 0x4f7d3a, x,0.06,z); if (flor) o.add('liso', new THREE.IcosahedronGeometry(0.026,0), flor, x,0.13,z); };
  const losas=()=>{ for (let k=0;k<4;k++) o.caja('piedra',PIEDRA2,0.14,0.02,0.1,-0.16+(k%2)*0.05,0,0.62+k*0.14); };
  if (nombre==='home_A'||nombre==='home_B') { losas(); cerca(0.62,0.82,0.6); cerca(0.92,0.5,0.6,PI/2); [0xd9534f,0xf0c94a,0xe8e2d0].forEach((f,k)=>mata(0.42+k*0.17,0.68,f)); mata(-0.75,0.2); mata(-0.8,-0.1); }
  else if (nombre==='windmill') { for (const x of [-0.95,0.95]) cerca(x,0,1.6,PI/2); }
  else if (nombre==='lumbermill') { for (let k=0;k<3;k++) o.cil('madera',0x8b6038,0.09,0.11,0.09,-0.85+k*0.22,0,-0.72,9); barril(0.85,-0.6); }
  else if (nombre==='mine') { barril(-0.82,0.35); o.cil('madera',VIGA,0.02,0.02,0.5,0.55,0,0.4,6); o.add('liso', new THREE.IcosahedronGeometry(0.05,0), 0xffc85a, 0.55,0.53,0.4); }
  else if (nombre==='school') { losas(); mata(-0.82,0.45,0xf0c94a); mata(0.82,0.45,0xf0c94a); o.caja('madera',MADERA,0.34,0.035,0.11,-0.72,0.12,0.72); for (const x of [-0.84,-0.6]) o.caja('madera',VIGA,0.035,0.12,0.09,x,0,0.72); }
  else if (nombre==='tavern') { barril(0.78,0.45); barril(0.9,0.62); o.cil('madera',MADERA,0.15,0.15,0.035,-0.72,0.18,0.62,10); o.cil('madera',VIGA,0.03,0.04,0.18,-0.72,0,0.62,6); }
  else if (nombre==='bakery') { barril(-0.82,0.4); mata(0.8,0.5,0xe8e2d0); losas(); }
  else if (nombre==='barracks'||nombre==='archeryrange') { cerca(-0.95,0.1,1.4,PI/2); barril(0.9,-0.55); }
  else if (nombre==='market') { barril(0.88,-0.4); mata(-0.9,-0.4); }
}
function adornos(o, nombre, c) {
  if (nombre==='castle') { if (NIVEL>=4) for (const x of [-0.62,0.62]) torreRedonda(o,x,-1.06,0.14,1.5,TEJA[c],9);
    if (NIVEL>=5) for (const x of [-0.62,0.62]) { o.cil('piedra',PIEDRA2,0.08,0.06,0.22,x,0,1.3,8); o.cono('liso',0xff8a2a,0.06,0.16,x,0.22,1.3,6); } return; }
  // nivel 3: estandartes, faroles, remates dorados y una torrecilla anexa
  for (const x of [-0.82,0.82]) { o.cil('madera',VIGA,0.018,0.022,0.5,x,0,0.66,6); o.add('liso', new THREE.IcosahedronGeometry(0.05,0), 0xffc85a, x,0.53,0.66); }
  estandarte(o,0.84,0,0.4,TELA[c],0.9);
  o.cil('piedra',PIEDRA2,0.98,1.02,0.035,0,0,0,18);
  if (!['castle','wall_straight','tower_A','windmill','church'].includes(nombre)) torreRedonda(o,-0.68,-0.55,0.15,1.15,TEJA[c],9);
  if (nombre==='castle') { for (const [x,z] of [[-0.45,-0.72],[0.45,-0.72]]) torreRedonda(o,x,z,0.13,1.5,TEJA[c],9); o.cono('liso',0xe8b93a,0.07,0.3,0.36,2.55,-0.46,6); }
  // nivel 4: muralla baja propia y postes de esquina
  if (NIVEL>=4) { for (const [x,z,w,d] of [[0,-0.93,1.7,0.09],[-0.93,0,0.09,1.7],[0.93,0,0.09,1.7],[-0.62,0.93,0.55,0.09],[0.62,0.93,0.55,0.09]]) { o.caja('piedra',PIEDRA,w,0.2,d,x,0,z); }
    for (const x of [-0.93,0.93]) for (const z of [-0.93,0.93]) { o.caja('piedra',PIEDRA2,0.18,0.42,0.18,x,0,z); o.cono('teja',TEJA[c],0.15,0.2,x,0.42,z,4); }
    if (!['castle','wall_straight','tower_A','windmill','church'].includes(nombre)) torreRedonda(o,0.68,-0.6,0.13,1.35,TEJA[c],9); }
  // nivel 5: monumento, braseros y remates de oro
  if (NIVEL>=5) { o.caja('piedra',PIEDRA2,0.2,0.22,0.2,-0.52,0,0.78); o.caja('liso',0xe8b93a,0.09,0.24,0.07,-0.52,0.22,0.78); o.add('liso', new THREE.IcosahedronGeometry(0.06,1), 0xe8b93a, -0.52,0.52,0.78);
    for (const x of [-0.28,0.28]) { o.cil('piedra',PIEDRA2,0.07,0.05,0.2,x,0,0.93,8); o.cono('liso',0xff8a2a,0.055,0.15,x,0.2,0.93,6); }
    for (const x of [-0.93,0.93]) for (const z of [-0.93,0.93]) o.add('liso', new THREE.IcosahedronGeometry(0.055,0), 0xe8b93a, x,0.66,z); }
  if (nombre==='tower_A') { o.cil('piedra',PIEDRA2,0.52,0.56,0.35,0,0,0,12); }
}
// Ayuntamiento de aldea: gran salón, atalaya y empalizada
function salonComunal(o,c) {
  o.cil('liso',TIERRA,1.28,1.34,0.05,0,0,0,24);
  for (let k=0;k<40;k++) { const a=k/40*PI*2; if (Math.cos(a)>0.88) continue; const x=Math.sin(a)*1.22, z=Math.cos(a)*1.22; o.cil('madera',0x7a5330,0.055,0.065,0.34,x,0,z,6); o.cono('madera',0x9a7446,0.055,0.11,x,0.34,z,6); }
  const adobe=E.adobe, muro=adobe?E.muro:'madera', col=adobe?YESO:0x9a7750;
  o.caja('piedra',PIEDRA2,1.56,0.14,0.98,0,0,-0.12); o.caja(muro,col,1.46,0.56,0.88,0,0.14,-0.12);
  for (const x of [-0.73,-0.36,0.36,0.73]) o.caja('madera',VIGA,0.06,0.58,0.04,x,0.14,0.33);
  o.techo('paja',PAJA,1.54,0.62,1.14,0,0.7,-0.12,0,[muro,col]);
  o.puerta(0,0.34,0,0.42,0.32); for (const x of [-0.55,0.55]) o.ventana(x,0.38,0.33);
  for (const x of [-0.26,0.26]) o.caja('madera',VIGA,0.06,0.5,0.06,x,0.1,0.58); o.caja('paja',PAJA,0.7,0.06,0.34,0,0.6,0.47,0,0.22);
  for (const x of [-0.45,0.45]) o.caja('liso',TELA[c],0.14,0.34,0.02,x,0.3,0.345);
  for (const [x,z] of [[0.62,-0.82],[0.92,-0.82],[0.62,-0.56],[0.92,-0.56]]) o.caja('madera',VIGA,0.05,1.3,0.05,x,0,z);
  o.caja('madera',MADERA,0.44,0.06,0.4,0.77,1.0,-0.69); for (const z of [-0.87,-0.51]) o.caja('madera',MADERA,0.44,0.12,0.03,0.77,1.06,z);
  o.cono('paja',PAJA,0.36,0.34,0.77,1.32,-0.69,4,PI/4);
  estandarte(o,-0.88,0,0.62,TELA[c],1.1);
}

// ---------- edificios combinados: un solo edificio que ocupa todos los cuadros ----------
const L_ = 2.2;
function detalle(tipo) {
  if (['cuartel','arqueria'].includes(tipo)) return 'fuerte';
  if (['aserradero','mina','taller'].includes(tipo)) return 'taller';
  return ['granja','mercado','herreria','iglesia','establo','taberna'].includes(tipo) ? tipo : 'casona';
}
// una nave a lo largo del eje x, con el frente hacia +z
function nave(o, tipo, c, largo, fondo, k, ala) {
  const est=detalle(tipo), al=(ala?0.93:1)*k, x0=-largo/2, n=Math.max(2,Math.round(largo/0.5)), paso=largo/n;
  const muro=E.muro, yeso=YESO, madera=NIVEL===1&&!E.adobe, mm=madera?'madera':muro, mc=madera?0x9a7750:yeso;
  const columnas=(z,h,col=VIGA,mat='madera',g=0.06)=>{ for (let i=0;i<=n;i++) o.caja(mat,col,g,h,g,x0+i*paso,0.1,z); };
  const vanos=(y,z,salta)=>{ for (let i=0;i<n;i++) { const x=x0+(i+0.5)*paso; if (salta && Math.abs(x)<0.3) continue; o.ventana(x,y,z); o.ventana(x,y,-z); } };
  o.caja('piedra',PIEDRA2,largo+0.1,0.14,fondo+0.1);
  if (est==='fuerte') { const h=0.74*al;
    o.caja('piedra',PIEDRA,largo,h,fondo,0,0.1,0); o.caja('piedra',PIEDRA2,largo+0.08,0.08,fondo+0.08,0,h+0.1,0); o.almenas(PIEDRA,largo+0.08,fondo+0.08,0,h+0.18,0,0.2);
    vanos(0.46,fondo/2+0.01,true); if (!ala) { o.puerta(0,fondo/2+0.03,0,0.48,0.36); for (const x of [-0.34,0.34]) o.caja('liso',TELA[c],0.14,0.46,0.02,x,0.34,fondo/2+0.02); }
    for (const x of [x0,-x0]) torreRedonda(o,x,0,fondo*0.36,h+0.55,TEJA[c],10);
  } else if (est==='mercado') { const h=0.62*al;
    for (const z of [-fondo/2,fondo/2]) columnas(z,h,0xe4d9c2,'liso',0.09);
    o.caja('madera',VIGA,largo+0.14,0.07,fondo+0.1,0,h+0.1,0); o.techo('teja',TEJA[c],largo,0.4*al,fondo+0.28,0,h+0.17,0,0,[muro,yeso]);
    for (let i=0;i<n;i++) { const x=x0+(i+0.5)*paso, t=[TELA[c],0xb4562f,0xd5c9a4,0x3d6e43][i%4]; o.caja('madera',MADERA,paso*0.8,0.2,0.28,x,0.1,0.1); o.caja('liso',t,paso*0.86,0.025,0.32,x,0.5,fondo/2+0.12,0,0.45);
      for (let j=0;j<5;j++) o.add('liso', new THREE.IcosahedronGeometry(0.04,0), [0xc0392b,0xe0a030,0x6fa03a,0xd9b56a][(i+j)%4], x-paso*0.3+j*paso*0.15, 0.34, 0.14+(j%2)*0.07); }
  } else if (est==='taller') { const h=0.66*al;
    columnas(fondo/2,h); columnas(-fondo/2,h); o.caja('madera',MADERA,largo,h*0.8,0.06,0,0.1,-fondo/2);
    o.techo('madera',0x6f4e30,largo,0.42*al,fondo+0.3,0,h+0.1,0,0,['madera',MADERA]);
    for (let i=0;i<n;i++) { const x=x0+(i+0.5)*paso;
      if (tipo==='aserradero') { if (i%2) { o.caja('madera',MADERA,paso*0.8,0.05,0.22,x,0.3,0.05); o.caja('madera',VIGA,0.05,0.2,0.18,x,0.1,0.05); o.add('liso',new THREE.CylinderGeometry(0.12,0.12,0.015,16).rotateX(PI/2),0xb9bdc4,x,0.42,0.05); }
          else for (const [y,z] of [[0.18,0.0],[0.18,0.18],[0.31,0.09]]) o.add('madera',new THREE.CylinderGeometry(0.07,0.07,paso*0.92,9).rotateZ(PI/2),0x8b6038,x,y,z); }
      else if (tipo==='mina') { o.caja('madera',0x6d4a2a,0.24,0.14,0.2,x,0.2,0.2); o.add('roca',new THREE.IcosahedronGeometry(0.11,0),0x6f6a62,x,0.38,0.2); for (const d of [-0.08,0.08]) o.add('liso',new THREE.CylinderGeometry(0.05,0.05,0.025,8).rotateX(PI/2),HIERRO,x+d,0.17,0.31); o.add('roca',new THREE.IcosahedronGeometry(0.22,1),0x8d857a,x,0.2,-0.25); }
      else { o.caja('madera',MADERA,paso*0.7,0.1,0.3,x,0.18,0.1); o.add('madera',new THREE.CylinderGeometry(0.11,0.11,0.05,10).rotateX(PI/2),VIGA,x,0.17,0.28); o.add('roca',new THREE.IcosahedronGeometry(0.09,0),0x8d8a85,x,0.38,0.1); } }
    if (tipo==='mina') for (const z of [0.42,0.56]) o.caja('liso',HIERRO,largo+0.3,0.02,0.025,0,0.1,z);
  } else if (est==='granja') { const h=0.6*al, rojo=madera?0x8a5a3a:0x93452f;
    o.caja('madera',rojo,largo,h,fondo,0,0.1,0); for (let i=0;i<=n;i++) o.caja('madera',0xe4d9c2,0.035,h,0.02,x0+i*paso,0.1,fondo/2+0.01);
    o.techo('paja',PAJA,largo,0.56*al,fondo+0.26,0,h+0.1,0,0,['madera',rojo]);
    if (!ala) { o.puerta(0,fondo/2+0.03,0,0.44,0.46); o.caja('madera',0xe4d9c2,0.5,0.03,0.02,0,0.3,fondo/2+0.06,0,0,0.75); o.caja('madera',0xe4d9c2,0.5,0.03,0.02,0,0.3,fondo/2+0.062,0,0,-0.75); }
    for (const x of [-largo*0.3,largo*0.3]) { o.cil('paja',PAJA,0.12,0.12,0.14,x,0.1,fondo/2+0.22,10); o.cil('madera',VIGA,0.123,0.123,0.02,x,0.16,fondo/2+0.22,10); }
  } else if (est==='herreria') { const h=0.64*al;
    o.caja('piedra',PIEDRA,largo,h,fondo*0.7,0,0.1,-fondo*0.14); columnas(fondo/2,h);
    o.techo('teja',TEJA[c],largo,0.42*al,fondo+0.24,0,h+0.1,0,0,['piedra',PIEDRA]);
    for (let i=0;i<n;i+=2) { const x=x0+(i+0.5)*paso; o.caja('piedra',PIEDRA2,0.24,h+0.8,0.24,x,0.1,-fondo*0.3); o.caja('piedra',PIEDRA,0.3,0.08,0.3,x,h+0.9,-fondo*0.3);
      o.caja('liso',0xff8a2a,0.22,0.16,0.02,x,0.2,fondo*0.215); o.caja('liso',HIERRO,0.2,0.07,0.09,x+0.12,0.24,fondo*0.42); o.cil('madera',VIGA,0.06,0.07,0.14,x+0.12,0.1,fondo*0.42,8); }
  } else if (est==='iglesia') { const h=0.92*al;
    o.caja('piedra',0xcfc6b2,largo,h,fondo,0,0.1,0); o.techo('teja',TEJA[c],largo,0.62*al,fondo+0.18,0,h+0.1,0,0,['piedra',0xcfc6b2]);
    for (let i=0;i<n;i++) for (const z of [fondo/2+0.01,-fondo/2-0.01]) o.caja('liso',0x2b3a55,0.11,0.36,0.02,x0+(i+0.5)*paso,0.42,z);
    for (const x of ala?[-x0]:[x0,-x0]) { o.caja('piedra',0xcfc6b2,0.46,h+0.9,0.46,x,0.1,0); o.caja('piedra',PIEDRA2,0.54,0.07,0.54,x,h+1.0,0); o.cono('teja',TEJA[c],0.4,0.8,x,h+1.07,0,4,PI/4); o.caja('liso',0xd9c27a,0.025,0.22,0.025,x,h+1.86,0); o.caja('liso',0xd9c27a,0.11,0.025,0.025,x,h+1.99,0); }
    if (!ala) { o.puerta(0,fondo/2+0.04,0,0.52,0.34); o.add('liso',new THREE.CylinderGeometry(0.14,0.14,0.03,14).rotateX(PI/2),0x5a78b0,0,h-0.12,fondo/2+0.03); }
  } else if (est==='establo') { const h=0.56*al;
    o.caja('madera',MADERA,largo,h,fondo*0.8,0,0.1,-fondo*0.1); for (let i=0;i<n;i++) { const x=x0+(i+0.5)*paso; o.caja('liso',0x1c1712,paso*0.62,0.34,0.02,x,0.14,fondo*0.305); o.caja('madera',0x8b6540,paso*0.62,0.16,0.035,x,0.12,fondo*0.32); o.caja('madera',0x6a4526,0.08,0.13,0.14,x,0.3,fondo*0.36,0,0.5); }
    o.techo('paja',PAJA,largo,0.4*al,fondo+0.2,0,h+0.1,0,0,['madera',MADERA]);
    for (let i=0;i<=n;i++) o.caja('madera',VIGA,0.05,0.26,0.05,x0+i*paso,0,fondo/2+0.3); o.caja('madera',MADERA,largo,0.035,0.035,0,0.18,fondo/2+0.3);
  } else { // casona, palacete y taberna: dos pisos con corredor al frente
    const h=(est==='taberna'?0.86:0.8)*al;
    o.caja(mm,mc,largo,h,fondo,0,0.1,0);
    for (const z of [-fondo/2,fondo/2]) columnas(z,h,VIGA,'madera',0.05);
    for (const y of [h*0.5,h]) o.caja('madera',VIGA,largo+0.05,0.045,fondo+0.05,0,0.1+y-0.045,0);
    vanos(0.28,fondo/2+0.02,!ala); vanos(0.1+h*0.66,fondo/2+0.02,false);
    o.techo('teja',TEJA[c],largo,0.46*al,fondo+0.22,0,h+0.1,0,0,[mm,mc]);
    columnas(fondo/2+0.24,h*0.46); o.caja('madera',MADERA,largo+0.08,0.04,0.3,0,0.1+h*0.46,fondo/2+0.14); o.caja('madera',VIGA,largo+0.08,0.025,0.025,0,0.1+h*0.66,fondo/2+0.27);
    if (!ala) o.puerta(0,fondo/2+0.03,0,0.42,0.28);
    for (let i=0;i<n;i+=3) o.caja('piedra',PIEDRA,0.15,h*0.5+0.5,0.15,x0+(i+0.7)*paso,h*0.6,-fondo*0.22);
    if (est==='taberna') { for (let i=0;i<n;i+=2) { const x=x0+(i+0.5)*paso; o.cil('madera',0x7a5330,0.09,0.09,0.2,x,0.1,fondo/2+0.42,10); o.cil('liso',HIERRO,0.094,0.094,0.02,x,0.16,fondo/2+0.42,10); } o.caja('liso',0xd8b04a,0.16,0.14,0.03,largo*0.3,0.56,fondo/2+0.31); }
  }
  // remate central cuando ya son tres o más
  if (!ala && k>1.05 && est!=='iglesia' && est!=='mercado') { const h=1.35*al;
    if (est==='granja') { o.cil('madera',0xb9a27a,0.3,0.32,h+0.2,x0-0.02,0.1,-fondo*0.1,12); o.cono('teja',TEJA[c],0.38,0.4,x0-0.02,h+0.3,-fondo*0.1,12); }
    else { o.caja(est==='fuerte'||est==='herreria'?'piedra':mm, est==='fuerte'||est==='herreria'?PIEDRA2:mc,0.56,h,0.56,0,0.1,-fondo*0.25); o.cono('teja',TEJA[c],0.46,0.6,0,h+0.1,-fondo*0.25,4,PI/4); estandarte(o,0,h+0.6,-fondo*0.25,TELA[c],0.5); } }
}
function complejo(o, tipo, c, celdas) {
  const n=celdas.length, hay=(i,j)=>celdas.some(q=>q[0]===i&&q[1]===j), k=1+0.11*(n-2), fondo=1.3;
  const mi=Math.min(...celdas.map(q=>q[0])), mj=Math.min(...celdas.map(q=>q[1]));
  // barda baja alrededor de todo el conjunto, abierta al frente
  for (const [i,j] of celdas) for (const [di,dj] of [[1,0],[-1,0],[0,-1]]) if (!hay(i+di,j+dj)) {
    const x=i*L_+di*1.04, z=j*L_+dj*1.04; o.caja('piedra',PIEDRA2,di?0.09:2.14,0.16,di?2.14:0.09,x,0,z); }
  if (tipo==='torre') { // bastión: una torre por cuadro unidas con murallas
    for (const [i,j] of celdas) { torreRedonda(o,i*L_,j*L_,0.46,1.35*k,TEJA[c],14); estandarte(o,i*L_,1.35*k+1.0,j*L_,TELA[c],0.4);
      for (const [di,dj] of [[1,0],[0,1]]) if (hay(i+di,j+dj)) o.marco((i+di/2)*L_,(j+dj/2)*L_,dj?PI/2:0,()=>{ o.caja('piedra',PIEDRA,L_,0.74*k,0.42); o.almenas(PIEDRA,L_-0.7,0.44,0,0.74*k,0,0.2); }); }
    return;
  }
  if (n===4 && hay(mi,mj) && hay(mi+1,mj) && hay(mi,mj+1) && hay(mi+1,mj+1)) { // cuatro en cuadro: recinto con patio
    const cx=(mi+0.5)*L_, cz=(mj+0.5)*L_;
    o.marco(cx,cz-1.3,0,()=>nave(o,tipo,c,3.5,1.2,k,false));
    for (const l of [-1,1]) o.marco(cx+l*1.4,cz+0.45,-l*PI/2,()=>nave(o,tipo,c,2.5,0.95,1,true));
    o.cil('piedra',PIEDRA,0.4,0.44,0.16,cx,0,cz+0.45,16); o.cil('liso',0x2c5a78,0.32,0.32,0.02,cx,0.15,cz+0.45,16); o.cil('piedra',PIEDRA2,0.06,0.09,0.6,cx,0.1,cz+0.45,8); o.add('liso',new THREE.IcosahedronGeometry(0.1,1),0xd9b44a,cx,0.78,cz+0.45);
    for (const l of [-1,1]) estandarte(o,cx+l*1.5,0,cz+1.9,TELA[c],1.1);
    return;
  }
  // la línea recta más larga es la nave principal
  let mejor={l:0};
  for (const [i,j] of celdas) for (const [di,dj] of [[1,0],[0,1]]) { if (hay(i-di,j-dj)) continue; let l=1; while (hay(i+di*l,j+dj*l)) l++; if (l>mejor.l) mejor={l,i,j,di,dj}; }
  const {l,i,j,di,dj}=mejor, usadas=Array.from({length:l},(_,t)=>[i+di*t,j+dj*t]);
  o.marco((i+di*(l-1)/2)*L_, (j+dj*(l-1)/2)*L_, dj?PI/2:0, ()=>nave(o,tipo,c,(l-1)*L_+1.7,fondo,k,false));
  // los cuadros que sobran salen como alas
  let faltan=celdas.filter(q=>!usadas.some(u=>u[0]===q[0]&&u[1]===q[1]));
  while (faltan.length) { const t=faltan.findIndex(q=>usadas.some(u=>Math.abs(u[0]-q[0])+Math.abs(u[1]-q[1])===1)); if (t<0) break;
    const q=faltan.splice(t,1)[0], u=usadas.find(u=>Math.abs(u[0]-q[0])+Math.abs(u[1]-q[1])===1), dx=q[0]-u[0], dz=q[1]-u[1], largo=L_+0.3;
    o.marco((u[0]+dx*0.62)*L_, (u[1]+dz*0.62)*L_, dz?(dz>0?-PI/2:PI/2):(dx>0?0:PI), ()=>nave(o,tipo,c,largo,1.12,1,true)); usadas.push(q); }
}

// Gran maravilla de cada cultura
function maravilla(o, c) {
  [[1.85,0.18],[1.6,0.18]].reduce((y,[w,h])=>{ o.caja('piedra',PIEDRA2,w,h,w,0,y,0); return y+h; },0);
  for (let k=0;k<8;k++) { const a=k*PI/4, x=Math.sin(a)*0.66, z=Math.cos(a)*0.66; o.cil('piedra',YESO,0.055,0.065,0.8,x,0.36,z,8); o.cil('piedra',PIEDRA,0.085,0.085,0.06,x,1.16,z,8); }
  o.cil('piedra',PIEDRA,0.76,0.76,0.12,0,1.22,0,16); o.cil('piedra',YESO,0.42,0.48,1.1,0,1.34,0,12); o.cil('liso',0xe8b93a,0.5,0.5,0.07,0,2.42,0,12);
  o.cupula(0,2.49,0,0.46,0xe8b93a); o.cono('liso',0xe8b93a,0.06,0.55,0,3.4,0,6);
  for (const [x,z] of [[-0.75,-0.75],[0.75,-0.75],[-0.75,0.75],[0.75,0.75]]) { torreRedonda(o,x,z,0.13,1.5,TEJA[c],9); }
}

const SUELTAS = {
  well(o,c) { o.cil('piedra',PIEDRA,0.22,0.24,0.24,0,0,0,12); o.cil('liso',0x1c3a52,0.17,0.17,0.02,0,0.23,0,12); for (const x of [-0.2,0.2]) o.caja('madera',VIGA,0.035,0.55,0.035,x,0,0); o.techo('paja',PAJA,0.46,0.16,0.34,0,0.55,0); },
  flag(o,c) { estandarte(o,0,0,0,TELA[c],0.9); },
  tent(o) { o.cono('liso',0xcdbf9a,0.42,0.6,0,0,0,7); o.cil('madera',VIGA,0.012,0.012,0.18,0,0.55,0,5); o.caja('liso',0x2a2118,0.14,0.26,0.03,0,0,0.37,0,-0.55); },
  weaponrack(o) { for (const x of [-0.22,0.22]) o.caja('madera',VIGA,0.04,0.34,0.04,x,0,0); o.caja('madera',MADERA,0.5,0.035,0.035,0,0.28,0); for (let k=0;k<4;k++) { const x=-0.15+k*0.1; o.caja('madera',MADERA,0.018,0.42,0.018,x,0,0.05,0,-0.2); o.cono('liso',0x9aa0a8,0.025,0.09,x,0.4,-0.03,5); } },
  target(o) { for (const x of [-0.08,0.08]) o.caja('madera',VIGA,0.025,0.34,0.025,x,0,-0.03); [[0.17,0xc7a45c],[0.12,0xece3cc],[0.075,0xa83a2c],[0.03,0xece3cc]].forEach(([r,c],k)=>o.add('paja', new THREE.CylinderGeometry(r,r,0.05+k*0.006,14).rotateX(PI/2), c, 0,0.3,0)); },
  barrel(o) { o.cil('madera',0x7a5330,0.09,0.09,0.22,0,0,0,10); for (const y of [0.05,0.15]) o.cil('liso',HIERRO,0.095,0.095,0.02,0,y,0,10); },
  crate_A_big(o) { o.caja('madera',0x9a7446,0.24,0.22,0.24); for (const x of [-0.12,0.12]) o.caja('madera',VIGA,0.02,0.23,0.25,x,0,0); },
  fence_wood_straight(o) { for (const x of [-0.9,-0.3,0.3,0.9]) o.caja('madera',VIGA,0.07,0.5,0.07,x,0,0); for (const y of [0.18,0.36]) o.caja('madera',MADERA,1.9,0.055,0.035,0,y,0); },
  wheelbarrow(o) { o.caja('madera',MADERA,0.24,0.11,0.18,0,0.08,0); o.add('madera', new THREE.CylinderGeometry(0.07,0.07,0.04,10).rotateX(PI/2), VIGA, 0.15,0.07,0); for (const z of [-0.07,0.07]) o.caja('madera',VIGA,0.24,0.02,0.02,-0.2,0.13,z,0,0,0.25); },
  resource_lumber(o) { for (const [y,z] of [[0.05,-0.08],[0.05,0.05],[0.14,-0.015]]) o.add('madera', new THREE.CylinderGeometry(0.055,0.055,0.5,9).rotateZ(PI/2), 0x8b6038, 0,y,z); },
  resource_stone(o) { for (const [x,y,z] of [[-0.09,0.05,0],[0.09,0.05,0.02],[0,0.14,0]]) o.caja('piedra',PIEDRA,0.16,0.1,0.14,x,y-0.05,z); },
  sack(o) { o.add('paja', new THREE.IcosahedronGeometry(0.11,1).scale(1,1.15,1), 0xb99a68, 0,0.11,0); o.cil('paja',0x8a6a40,0.025,0.05,0.07,0,0.21,0,7); },
  building_grain(o,c,al) { o.cil('liso',TIERRA,0.5,0.52,0.04,0,0,0,10); for (let k=0;k<55;k++) { const a=al()*6.28, r=Math.sqrt(al())*0.46, x=Math.cos(a)*r, z=Math.sin(a)*r, h=0.2+al()*0.12; o.caja('paja',0x9a8a35,0.012,h,0.012,x,0.03,z,al()*3,(al()-0.5)*0.3); o.cono('paja',0xe0bd55,0.026,0.09,x,0.02+h,z,4); } },
  building_scaffolding(o) { for (const x of [-0.75,0.75]) for (const z of [-0.65,0.65]) o.caja('madera',MADERA,0.05,1.25,0.05,x,0,z); for (const y of [0.5,1.0]) { o.caja('madera',MADERA,1.55,0.035,0.16,0,y,0.65).caja('madera',MADERA,1.55,0.035,0.16,0,y,-0.65).caja('madera',MADERA,0.16,0.035,1.3,0.75,y,0); } o.caja('madera',VIGA,0.035,1.4,0.035,0,0,0.73,0,0,0.9); },
  building_dirt(o,c,al) { o.cil('liso',TIERRA,0.92,0.98,0.03,0,0,0,14); for (let k=0;k<10;k++) o.add('roca', new THREE.IcosahedronGeometry(0.04+al()*0.05,0), 0x8d857a, (al()-0.5)*1.4,0.05,(al()-0.5)*1.4); },
  building_destroyed(o,c,al) { o.cil('liso',0x3b332b,0.8,0.9,0.04,0,0,0,12); for (let k=0;k<22;k++) { const x=(al()-0.5)*1.2, z=(al()-0.5)*1.2; if (k%2) o.add('piedra', rugoso(new THREE.IcosahedronGeometry(0.08+al()*0.1,0),0.5,al), 0x7d766b, x,0.08,z); else o.caja('madera',0x2e2118,0.06,0.06,0.3+al()*0.4,x,al()*0.15,z,al()*3,al()-0.5); } o.caja('piedra',PIEDRA2,0.5,0.45,0.14,-0.2,0,-0.45).caja('piedra',PIEDRA2,0.14,0.3,0.4,0.5,0,-0.2); },
  projectile_catapult(o,c,al) { o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.11,1),0.3,al), 0x8d8a85); },
  oveja(o) { o.add('paja', new THREE.IcosahedronGeometry(0.14,1).scale(1,0.85,1.3), 0xe9e4d4, 0,0.19,0); o.caja('liso',0x2c2622,0.08,0.09,0.11,0,0.2,0.2); for (const x of [-0.07,0.07]) for (const z of [-0.09,0.09]) o.caja('liso',0x2c2622,0.028,0.11,0.028,x,0,z); },
  vaca(o) { o.add('liso', new THREE.CapsuleGeometry(0.14,0.26,4,8).rotateX(PI/2), 0x8a5638, 0,0.3,0); o.add('liso', new THREE.IcosahedronGeometry(0.08,0), 0xeadfcf, 0.09,0.34,-0.03); o.caja('liso',0x7a4a30,0.13,0.14,0.18,0,0.34,0.3); o.caja('liso',0xd9b8a0,0.1,0.07,0.05,0,0.34,0.4); for (const x of [-0.06,0.06]) o.cono('liso',0xe9e2d2,0.02,0.08,x,0.47,0.3,5); for (const x of [-0.08,0.08]) for (const z of [-0.14,0.14]) o.caja('liso',0x5a3724,0.045,0.19,0.045,x,0,z); },
  venado(o) { o.add('liso', new THREE.CapsuleGeometry(0.09,0.22,4,8).rotateX(PI/2), 0xa0743f, 0,0.33,0); o.caja('liso',0xa0743f,0.06,0.22,0.07,0,0.36,0.18,0,0.5); o.caja('liso',0x8d6434,0.08,0.08,0.14,0,0.55,0.29); for (const x of [-0.04,0.04]) { o.caja('madera',0xd8c6a0,0.012,0.16,0.012,x*1.6,0.62,0.25,0,0,x>0?-0.45:0.45); o.caja('madera',0xd8c6a0,0.012,0.08,0.012,x*2.8,0.7,0.27); } for (const x of [-0.055,0.055]) for (const z of [-0.12,0.12]) o.caja('liso',0x6e4c28,0.025,0.24,0.025,x,0,z); o.add('liso', new THREE.IcosahedronGeometry(0.035,0), 0xf0e8d8, 0,0.37,-0.21); },
  lobo(o) { o.add('liso', new THREE.CapsuleGeometry(0.075,0.22,4,8).rotateX(PI/2), 0x5d5d62, 0,0.22,0); o.caja('liso',0x55555a,0.09,0.09,0.11,0,0.23,0.21); o.caja('liso',0x3c3c40,0.05,0.045,0.08,0,0.22,0.3); for (const x of [-0.03,0.03]) o.cono('liso',0x3c3c40,0.022,0.06,x,0.31,0.2,4); o.caja('liso',0x4a4a50,0.045,0.045,0.22,0,0.24,-0.27,0,-0.5); for (const x of [-0.045,0.045]) for (const z of [-0.1,0.1]) o.caja('liso',0x45454a,0.028,0.16,0.028,x,0,z); },
  puente(o,c,al) { for (let k=0;k<13;k++) o.caja('madera',k%2?0x8b6540:0x7c5836,0.175,0.05,0.82,-1.08+k*0.18,-0.035,0); for (const z of [-0.4,0.4]) { o.caja('madera',VIGA,2.34,0.035,0.035,0,0.19,z); for (const x of [-1.08,-0.36,0.36,1.08]) o.caja('madera',VIGA,0.05,0.24,0.05,x,0,z); } for (const x of [-0.6,0.6]) o.caja('piedra',PIEDRA2,0.2,0.5,0.9,x,-0.55,0); }
};

// ============================ NATURALEZA ============================
function pino(o, al, x, z, h) {
  o.cil('madera',0x5a4029,h*0.03,h*0.055,h*0.35,x,0,z,5);
  const verde=[0x2f5134,0x3a5e38,0x28462f][(al()*3)|0];
  for (let k=0;k<4;k++) o.add('hoja', rugoso(new THREE.ConeGeometry(h*(0.25-k*0.045), h*0.3, 7, 1, true),0.22,al), verde, x, h*(0.34+k*0.18), z, 0, al()*6, 0, 2.6);
}
function encino(o, al, x, z, h) {
  o.cil('madera',0x6a4c30,h*0.045,h*0.075,h*0.5,x,0,z,6);
  const verde=[0x4d6b2e,0x5c7a34,0x3f5f2c,0x66782f][(al()*4)|0];
  for (const [a,b,c,r] of [[0,0.72,0,0.27],[-0.17,0.58,0.07,0.19],[0.17,0.6,-0.08,0.2],[0.04,0.56,0.17,0.17]]) o.add('hoja', rugoso(new THREE.IcosahedronGeometry(h*r,1),0.34,al), verde, x+a*h, b*h, z+c*h, 0,al()*6,0, 2.6);
}
const NATURA = {
  trees_A_large(o,al) { for (const [x,z,h] of [[0,0,1.45],[-0.55,0.35,1.1],[0.55,0.3,1.2],[0.3,-0.55,1.25],[-0.4,-0.45,0.95]]) pino(o,al,x+(al()-0.5)*0.15,z+(al()-0.5)*0.15,h); },
  trees_B_large(o,al) { for (const [x,z,h] of [[-0.35,-0.2,1.15],[0.42,0.05,1.0],[-0.05,0.55,0.85],[0.2,-0.6,0.8]]) encino(o,al,x,z,h); },
  trees_A_medium(o,al) { pino(o,al,-0.4,0.1,1.15); encino(o,al,0.35,-0.25,1.0); pino(o,al,0.25,0.5,0.85); },
  tree_single_A(o,al) { pino(o,al,0,0,1.05); },
  tree_single_B(o,al) { encino(o,al,0,0,1.0); },
  rock_single_A(o,al) { o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.22,1),0.5,al).scale(1,0.7,1), 0x9a948a, 0,0.1,0); },
  rock_single_B(o,al) { o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.17,1),0.6,al), 0x8c877e, 0,0.09,0); o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.09,0),0.5,al), 0x9a948a, 0.18,0.05,0.08); },
  rock_single_D(o,al) { o.add('roca', rugoso(new THREE.IcosahedronGeometry(0.2,1),0.45,al).scale(1.2,0.85,0.9), 0xa29b8f, 0,0.11,0); },
  waterlily_A(o,al) { for (let k=0;k<3;k++) o.cil('hoja',0x4f7a35,0.09,0.09,0.012,(al()-0.5)*0.4,0.05,(al()-0.5)*0.4,8); },
  waterplant_A(o,al) { for (let k=0;k<9;k++) { const x=(al()-0.5)*0.3, z=(al()-0.5)*0.3, h=0.35+al()*0.2; o.caja('paja',0x7d8a3c,0.014,h,0.014,x,-0.05,z,0,(al()-0.5)*0.3); o.cil('madera',0x6a4526,0.02,0.02,0.07,x,h-0.08,z,5); } }
};
function monte(o, al, alto, nieve) {
  const picos = [[0,0,1.35,alto],[-0.55,0.4,0.75,alto*0.55],[0.6,0.25,0.8,alto*0.62],[0.15,-0.6,0.7,alto*0.5]];
  for (const [x,z,r,h] of picos) {
    const g=new THREE.ConeGeometry(r,h,11,5,true); const p=g.attributes.position;
    const mapa=new Map(); for (let i=0;i<p.count;i++) { const y=p.getY(i); if (y>h/2-0.01) continue; const k=[p.getX(i),y,p.getZ(i)].map(v=>v.toFixed(3)).join(); let f=mapa.get(k); if (!f) mapa.set(k,f=[1+(al()-0.5)*0.45,(al()-0.5)*h*0.1]); p.setXYZ(i,p.getX(i)*f[0], y+(y<-h/2+0.01?0:f[1]), p.getZ(i)*f[0]); }
    g.computeVertexNormals(); const n=g.toNonIndexed(); n.translate(x,h/2-0.06,z); proyectarUV(n,1.2);
    const q=n.attributes.position, c=new Float32Array(q.count*3);
    for (let i=0;i<q.count;i+=3) { const ym=(q.getY(i)+q.getY(i+1)+q.getY(i+2))/3, t=ym/h; col.set(nieve && t>0.68 ? 0xeef2f5 : t>0.3 ? (al()<0.5?0x857d72:0x7a736a) : (al()<0.5?0x6b6e4a:0x757050)); for (let j=0;j<3;j++) { c[(i+j)*3]=col.r; c[(i+j)*3+1]=col.g; c[(i+j)*3+2]=col.b; } }
    n.setAttribute('color', new THREE.BufferAttribute(c,3)); (o.partes.roca=o.partes.roca||[]).push(n);
  }
  for (let k=0;k<4;k++) { const a=al()*6.28; pino(o,al,Math.cos(a)*1.05,Math.sin(a)*1.05,0.55+al()*0.3); }
}

const armarObra = (f, edificio) => { const o=new Obra(); o.edificio=edificio; f(o); return o.listo(); };
export function crearGeometrias() {
  const geo={}, hacer=(n,f)=>{ geo[n]=armarObra(f); };
  E=ESTILOS.castellana; NIVEL=2; let s=11;
  for (const color of Object.keys(TELA)) { hacer(`flag_${color}`, o=>SUELTAS.flag(o,color)); hacer(`well_${color}`, o=>SUELTAS.well(o,color)); }
  hacer('aspas', o=>EDIF.aspas(o));
  for (const [n,f] of Object.entries(SUELTAS)) if (n!=='flag'&&n!=='well') hacer(n, o=>f(o,'blue',dado(s++)));
  for (const [n,f] of Object.entries(NATURA)) hacer(n, o=>f(o,dado(s++)));
  hacer('mountain_A_grass_trees', o=>monte(o,dado(31),2.1,false)); hacer('mountain_B_grass', o=>monte(o,dado(47),2.7,true)); hacer('mountain_C', o=>monte(o,dado(59),3.2,true));
  return geo;
}
// Devuelve la clave del modelo de un edificio según cultura y nivel (lo crea la primera vez)
export function modeloEdificio(geo, nombre, color, cultura='castellana', nivel=2) {
  const clave=`${nombre}_${color}_${cultura}_${nivel}`; if (geo[clave]) return clave;
  E=ESTILOS[cultura]||ESTILOS.castellana; NIVEL=nivel; PIEDRA=E.piedra; PIEDRA2=E.piedra2; YESO=E.yeso; VIGA=E.viga;
  const al=dado(nombre.length*31+nivel);
  geo[clave]=armarObra(o=>{
    if (nombre==='wall_straight') EDIF.wall_straight(o);
    else if (nombre==='maravilla') maravilla(o,color);
    else if (nombre==='castle' && cultura==='mexica') piramide(o,color);
    else { (EDIF[nombre]||EDIF.home_A)(o,color,al); utileria(o,nombre,color,al); if (nivel>=3) adornos(o,nombre,color); }
  }, true);
  E=ESTILOS.castellana; NIVEL=2; PIEDRA=E.piedra; PIEDRA2=E.piedra2; YESO=E.yeso; VIGA=E.viga;
  return clave;
}

// Un solo modelo para varios cuadros del mismo edificio. celdas = [[i,j],...] en cuadros
export function modeloComplejo(geo, tipo, color, cultura, nivel, celdas) {
  const clave=`C_${tipo}_${color}_${cultura}_${nivel}_${celdas.map(q=>q.join('.')).join('_')}`; if (geo[clave]) return clave;
  E=ESTILOS[cultura]||ESTILOS.castellana; NIVEL=nivel; PIEDRA=E.piedra; PIEDRA2=E.piedra2; YESO=E.yeso; VIGA=E.viga;
  geo[clave]=armarObra(o=>complejo(o,tipo,color,celdas), true);
  E=ESTILOS.castellana; NIVEL=2; PIEDRA=E.piedra; PIEDRA2=E.piedra2; YESO=E.yeso; VIGA=E.viga;
  return clave;
}

// ============================ PERSONAS ============================
// Esqueleto sencillo: cadera, torso, cabeza, brazos y piernas con codo y rodilla.
// Cada persona es una sola malla articulada (un solo dibujo), por eso rinde bien.
// ============================ TERRENO CONTINUO ============================
export function crearSuelo({tiles, celdaEn, ocupado, ruido, COLS, FILAS, altura, pisado}) {
  const paso=0.48, x0=-2, z0=-2, nx=Math.ceil((COLS*2+4)/paso)+1, nz=Math.ceil((FILAS*1.7320508+4)/paso)+1, total=nx*nz;
  const pos=new Float32Array(total*3), colores=new Float32Array(total*3), base=new Float32Array(total*3), uv=new Float32Array(total*2);
  const celdas=new Int32Array(total*3), porCelda=Array.from({length:COLS*FILAS},()=>[]);
  const cerca=(x,z)=>{ let i=celdaEn(x,z); if (i<0) i=celdaEn(Math.min(Math.max(x,0.1),COLS*2-1.5), Math.min(Math.max(z,0),(FILAS-1)*1.732)); return i; };
  const hundida=t=>t==='agua'||t==='puente';
  const paleta={colina:[0x6d7a38,0x8a8a46,0x9a8a58], pasto:[0x5f7436,0x74843f,0x8a8a4a], bosque:[0x3f5029,0x4a5a2e,0x55592f], monte:[0x706a55,0x7d7660,0x6b6e4a], piedra:[0x8a836f,0x948d7a,0x7f7a60], oro:[0x93804f,0x9d8a55,0x84764a], hierro:[0x87614a,0x93705a,0x7a5c46]};
  const c1=new THREE.Color(), c2=new THREE.Color(), arena=new THREE.Color(0x968a64), fondo=new THREE.Color(0x4d5a45), tierra=new THREE.Color(0x8c7350);
  const mojado=new Float32Array(total);
  for (let b=0;b<nz;b++) for (let a=0;a<nx;a++) {
    const k=b*nx+a, x=x0+a*paso, z=z0+b*paso;
    const wx=x+(ruido(x/2.3,z/2.3)-0.5)*2.1+(ruido(x/0.8+5,z/0.8)-0.5)*0.6, wz=z+(ruido(x/2.3+40,z/2.3+17)-0.5)*2.1+(ruido(x/0.8,z/0.8+9)-0.5)*0.6;
    // agua alrededor: define la altura y la franja de arena
    let m=0; const centro=cerca(wx,wz); if (hundida(tiles[centro])) m+=1;
    for (let j=0;j<12;j++) if (hundida(tiles[cerca(wx+Math.cos(j*PI/6)*(j%2?1.15:0.6), wz+Math.sin(j*PI/6)*(j%2?1.15:0.6))])) m+=1;
    m/=13; mojado[k]=m;
    const y = m>0.42 ? -0.2-(m-0.42)*0.9 : altura(x,z) + (ruido(x/0.9+3,z/0.9)-0.5)*0.035 - Math.max(0,m-0.15)*0.18;
    pos.set([x,y,z],k*3); uv[k*2]=x/3.1; uv[k*2+1]=z/3.1;
    const cs=[centro, cerca(x+0.8,z+0.45), cerca(x-0.8,z-0.45)]; celdas.set(cs,k*3);
    new Set(cs).forEach(c=>porCelda[c].push(k));
  }
  function colorBase(k) {
    const x=pos[k*3], z=pos[k*3+2], m=mojado[k], i=celdas[k*3], t=tiles[i]==='agua'||tiles[i]==='puente'?'pasto':tiles[i];
    const p=paleta[t]||paleta.pasto, n1=ruido(x/6.5,z/6.5), n2=ruido(x/1.1+9,z/1.1+2);
    c1.set(p[0]); c2.set(p[1]); c1.lerp(c2, Math.min(1,Math.max(0,(n1-0.35)*3))); c2.set(p[2]); c1.lerp(c2, Math.min(1,Math.max(0,(ruido(x/13+30,z/13)-0.52)*4)));
    c1.multiplyScalar(0.9+n2*0.22);
    // tierra pisada y senderos, según la distancia real a cada edificio
    const pis=pisado(x,z); if (pis>0) c1.lerp(tierra, Math.min(1,pis*(0.75+n2*0.5)));
    if (t==='colina') c1.multiplyScalar(1+Math.min(0.22, pos[k*3+1]*0.3));
    if (m>0.1) c1.lerp(arena, Math.min(1,(m-0.1)*3.2));
    if (m>0.55) c1.lerp(fondo, Math.min(1,(m-0.55)*2.6));
    if (nieve>0 && m<0.42) { c2.set(0xe8ecef); c1.lerp(c2, nieve*(0.45+n2*0.5)); }
    base.set([c1.r,c1.g,c1.b],k*3);
  }
  let nieve=0;
  const idx=new Uint32Array((nx-1)*(nz-1)*6); let q=0;
  for (let b=0;b<nz-1;b++) for (let a=0;a<nx-1;a++) { const k=b*nx+a; idx.set([k,k+nx,k+1,k+1,k+nx,k+nx+1],q); q+=6; }
  const g=new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(idx,1));
  g.setAttribute('position', new THREE.BufferAttribute(pos,3)); g.setAttribute('color', new THREE.BufferAttribute(colores,3)); g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); g.computeVertexNormals();
  const detalle=lienzoTex((x,n,al)=>{ x.fillStyle=gris(225); x.fillRect(0,0,n,n); grano(x,n,al,9000,175,255,2); for (let i=0;i<700;i++) { x.strokeStyle=gris(160+al()*95); x.beginPath(); const a=al()*n,b=al()*n; x.moveTo(a,b); x.lineTo(a+al()*5-2.5,b-3-al()*5); x.stroke(); } }, 256);
  const malla=new THREE.Mesh(g, new THREE.MeshStandardMaterial({map:detalle, vertexColors:true, roughness:1})); malla.receiveShadow=true;
  const luz=new Float32Array(COLS*FILAS).fill(0.13), sucios=new Set();
  function aplicar(k) { const f=(luz[celdas[k*3]]*2+luz[celdas[k*3+1]]+luz[celdas[k*3+2]])/4, m=1.18*f; colores[k*3]=base[k*3]*m; colores[k*3+1]=base[k*3+1]*m; colores[k*3+2]=base[k*3+2]*m; }
  for (let k=0;k<total;k++) { colorBase(k); aplicar(k); }
  return {malla,
    pintar(i, brillo, rehacer) { const cambia=luz[i]!==brillo; luz[i]=brillo; if (cambia||rehacer) for (const k of porCelda[i]) sucios.add(k*2+(rehacer?1:0)); },
    actualizar() { if (!sucios.size) return; for (const v of sucios) { const k=v>>1; if (v&1) colorBase(k); aplicar(k); } sucios.clear(); g.attributes.color.needsUpdate=true; },
    nevar(v) { if (v===nieve) return; nieve=v; for (let k=0;k<total;k++) { colorBase(k); aplicar(k); } g.attributes.color.needsUpdate=true; }
  };
}

// ============================ FRONTERAS ============================
// celdas: Map(celda -> equipo). Dibuja una línea firme y una franja suave en cada borde.
export function crearFronteras(escena, colores) {
  let malla=null;
  const mat=new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide});
  const c=new THREE.Color();
  // fuentes: [x, z, radio, equipo]. Contorno suave (marching squares) de la zona de cada reino
  return function dibujar(fuentes, {ancho, largo, visible, altura, ruido}) {
    const P=0.7, nx=Math.ceil(ancho/P)+3, nz=Math.ceil(largo/P)+3, v=[], col=[];
    const equipos=[...new Set(fuentes.map(f=>f[3]))], notas=equipos.map(()=>new Float32Array(nx*nz).fill(9));
    for (const [fx,fz,r,eq] of fuentes) { const t=notas[equipos.indexOf(eq)];
      for (let b=Math.max(0,((fz-r*1.3)/P)|0); b<Math.min(nz,(fz+r*1.3)/P+2); b++) for (let a=Math.max(0,((fx-r*1.3)/P)|0); a<Math.min(nx,(fx+r*1.3)/P+2); a++) {
        const x=a*P-1, z=b*P-1, k=b*nx+a, n=Math.hypot(x-fx+(ruido(x/3,z/3)-0.5)*2.4, z-fz+(ruido(x/3+20,z/3+7)-0.5)*2.4)/r + (eq<0?0.25:0); if (n<t[k]) t[k]=n; } }
    equipos.forEach((eq,q)=>{
      const f=new Float32Array(nx*nz); for (let k=0;k<f.length;k++) { let otro=9; for (let o=0;o<equipos.length;o++) if (o!==q) otro=Math.min(otro,notas[o][k]); f[k]=Math.min(1-notas[q][k], (otro-notas[q][k])*0.5+0.004); }
      const color=eq===0?0xffd45a:(colores[eq]??0xf2ead8), banda=colores[eq];
      for (let b=0;b<nz-1;b++) for (let a=0;a<nx-1;a++) {
        const k=b*nx+a, e=[[a,b,f[k]],[a+1,b,f[k+1]],[a+1,b+1,f[k+nx+1]],[a,b+1,f[k+nx]]], cortes=[];
        for (let s=0;s<4;s++) { const p=e[s], o=e[(s+1)%4]; if ((p[2]>0)!==(o[2]>0)) { const t=p[2]/(p[2]-o[2]); cortes.push([(p[0]+(o[0]-p[0])*t)*P-1, (p[1]+(o[1]-p[1])*t)*P-1]); } }
        if (cortes.length<2) continue;
        const [[x1,z1],[x2,z2]]=cortes; if (!visible(x1,z1)) continue;
        // hacia adentro = hacia donde crece el campo
        let gx=(f[k+1]-f[k])+(f[k+nx+1]-f[k+nx]), gz=(f[k+nx]-f[k])+(f[k+nx+1]-f[k+1]); const g=Math.hypot(gx,gz)||1; gx/=g; gz/=g;
        const pt=(x,z,d)=>{ const X=x+gx*d, Z=z+gz*d; return [X, Math.max(0,altura(X,Z))+0.1, Z]; };
        const tira=(d1,d2,cl,a1,a2)=>{ c.set(cl); const q1=pt(x1,z1,d1), q2=pt(x2,z2,d1), q3=pt(x2,z2,d2), q4=pt(x1,z1,d2); for (const [p,al] of [[q1,a1],[q2,a1],[q3,a2],[q1,a1],[q3,a2],[q4,a2]]) { v.push(...p); col.push(c.r,c.g,c.b,al); } };
        tira(-0.04,0.16,color,eq<0?0.45:0.95,eq<0?0.45:0.95);
        if (eq>=0) tira(0.16,1.1,banda,0.55,0.02);
      }
    });
    if (malla) { escena.remove(malla); malla.geometry.dispose(); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col,4));
    malla=new THREE.Mesh(g,mat); malla.frustumCulled=false; malla.renderOrder=2; escena.add(malla);
  };
}
