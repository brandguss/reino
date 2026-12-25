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
class Obra {
  constructor() { this.partes={}; }
  add(mat, geom, color, x=0, y=0, z=0, rx=0, ry=0, rz=0, escalaUV=1.6) {
    const g = geom.index ? geom.toNonIndexed() : geom;
    m4.compose(v1.set(x,y,z), qu.setFromEuler(eu.set(rx,ry,rz)), v2.set(1,1,1)); g.applyMatrix4(m4);
    proyectarUV(g, escalaUV); pintar(g, color);
    (this.partes[mat] = this.partes[mat] || []).push(g); return this;
  }
  // atajos: la y siempre es la base de la pieza
  caja(mat, color, w,h,d, x=0,y=0,z=0, ry=0, rx=0, rz=0) { return this.add(mat, new THREE.BoxGeometry(w,h,d), color, x, y+h/2, z, rx, ry, rz); }
  cil(mat, color, r1,r2,h, x=0,y=0,z=0, lados=10) { return this.add(mat, new THREE.CylinderGeometry(r1,r2,h,lados), color, x, y+h/2, z); }
  cono(mat, color, r,h, x=0,y=0,z=0, lados=10, ry=0) { return this.add(mat, new THREE.ConeGeometry(r,h,lados), color, x, y+h/2, z, 0, ry); }
  // techo a dos aguas (cumbrera a lo largo de x) con sus dos triángulos laterales
  techo(mat, color, w,h,d, x=0,y=0,z=0, ry=0, muro=null) {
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
    g.groups.forEach((gr,i)=>gr.materialIndex=usados[i][1]); g.computeBoundingSphere(); return g;
  }
}
// deforma vértices compartidos por igual, para rocas y copas de árbol
function rugoso(g, fuerza, al) {
  const p=g.attributes.position, mapa=new Map();
  for (let i=0;i<p.count;i++) { const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(); let f=mapa.get(k); if (f===undefined) mapa.set(k, f=1+(al()-0.5)*fuerza); p.setXYZ(i, p.getX(i)*f, p.getY(i)*f, p.getZ(i)*f); }
  g.computeVertexNormals(); return g;
}

// ============================ EDIFICIOS ============================
const PIEDRA=0xb3aa98, PIEDRA2=0x8f887a, MADERA=0x8a6440, VIGA=0x4a3522, YESO=0xe4d9c2, PAJA=0xc7a45c, TIERRA=0x8a7052, HIERRO=0x55575c;
const TELA = {blue:0x2f558c, red:0x93362b, green:0x3d6e43, yellow:0xb1872e};
const TEJA = {blue:0x4a5d78, red:0x95503a, green:0x56714f, yellow:0xa9793a};

function casaBase(o, al, w, d, h, techo, matTecho, x=0, z=0, pisos=1) {
  o.caja('piedra',PIEDRA2,w+0.06,0.1,d+0.06,x,0,z);
  o.caja('liso',YESO,w,h,d,x,0.1,z);
  for (const a of [-w/2,0,w/2]) for (const b of [-d/2,d/2]) o.caja('madera',VIGA,0.05,h,0.035,x+a,0.1,z+b);
  for (let p=1;p<=pisos;p++) o.caja('madera',VIGA,w+0.05,0.045,d+0.04,x,0.1+h*p/pisos-0.045,z);
  for (const a of [-w/2-0.005,w/2+0.005]) o.caja('madera',VIGA,0.03,Math.hypot(h,d*0.6),0.045,x+a,0.12,z,0,0.6).caja('madera',VIGA,0.03,0.05,d,x+a,0.1+h/2,z);
  o.techo(matTecho,techo,w+0.04,h*0.75+0.08,d+0.2,x,0.1+h,z,0,['liso',YESO]);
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
    o.caja('piedra',PIEDRA2,1.62,0.12,1.62);
    for (const [w,d,x,z] of [[1.3,0.14,0,-0.68],[0.14,1.3,-0.68,0],[0.14,1.3,0.68,0],[0.46,0.14,-0.44,0.68],[0.46,0.14,0.44,0.68]]) o.caja('piedra',PIEDRA,w,0.62,d,x,0.1,z);
    o.almenas(PIEDRA,1.46,1.46,0,0.72,0,0.19);
    for (const [x,z] of [[-0.7,-0.7],[0.7,-0.7],[-0.7,0.7],[0.7,0.7]]) torreRedonda(o,x,z,0.2,1.05,TEJA[c]);
    o.caja('piedra',PIEDRA,0.78,1.35,0.66,0,0.1,-0.16); o.caja('piedra',PIEDRA2,0.86,0.09,0.74,0,1.42,-0.16); o.almenas(PIEDRA,0.86,0.74,0,1.5,-0.16,0.2);
    o.techo('teja',TEJA[c],0.55,0.48,0.56,0,1.5,-0.16,0,['piedra',PIEDRA]);
    torreRedonda(o,0.36,-0.46,0.17,1.95,TEJA[c],10);
    for (const x of [-0.24,0,0.24]) { o.ventana(x,0.85,0.18); o.ventana(x,1.15,0.18); }
    o.caja('madera',0x4a2f1c,0.34,0.44,0.05,0,0.1,0.2); o.caja('piedra',PIEDRA2,0.42,0.1,0.16,0,0.62,0.68);
    o.caja('madera',0x5a3b22,0.3,0.035,0.34,0,0.08,0.86);
    for (const x of [-0.24,0.24]) o.caja('liso',TELA[c],0.13,0.34,0.02,x,0.3,0.762);
    estandarte(o,-0.2,1.9,-0.16,TELA[c],0.7);
  },
  home_A(o,c,al) { casaBase(o,al,0.82,0.62,0.48,PAJA,'paja'); o.caja('madera',MADERA,0.2,0.16,0.14,0.55,0,0.18,0.3); o.cil('madera',0x6d4a2a,0.07,0.07,0.17,0.52,0,-0.2,8); o.caja('liso',TELA[c],0.14,0.14,0.012,0.12,0.42,0.33); },
  home_B(o,c,al) { casaBase(o,al,0.98,0.72,0.74,TEJA[c],'teja',0,0,2); o.caja('madera',MADERA,0.36,0.04,0.2,-0.18,0.46,0.46); for (const x of [-0.33,-0.03]) o.caja('madera',VIGA,0.035,0.46,0.035,x,0,0.52); },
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
  tavern2(){}
};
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

export function crearGeometrias() {
  const geo={}, hacer=(n,f)=>{ const o=new Obra(); f(o); geo[n]=o.listo(); };
  let s=11;
  for (const color of Object.keys(TELA)) {
    for (const [n,f] of Object.entries(EDIF)) if (!['aspas','wall_straight','tavern2'].includes(n)) hacer(`${n}_${color}`, o=>f(o,color,dado(s++)));
    hacer(`flag_${color}`, o=>SUELTAS.flag(o,color)); hacer(`well_${color}`, o=>SUELTAS.well(o,color));
  }
  hacer('wall_straight', o=>EDIF.wall_straight(o)); hacer('aspas', o=>EDIF.aspas(o));
  for (const [n,f] of Object.entries(SUELTAS)) if (n!=='flag'&&n!=='well') hacer(n, o=>f(o,'blue',dado(s++)));
  for (const [n,f] of Object.entries(NATURA)) hacer(n, o=>f(o,dado(s++)));
  hacer('mountain_A_grass_trees', o=>monte(o,dado(31),2.1,false)); hacer('mountain_B_grass', o=>monte(o,dado(47),2.7,true)); hacer('mountain_C', o=>monte(o,dado(59),3.2,true));
  return geo;
}

// ============================ PERSONAS ============================
// Esqueleto sencillo: cadera, torso, cabeza, brazos y piernas con codo y rodilla.
// Cada persona es una sola malla articulada (un solo dibujo), por eso rinde bien.
const HUESOS = [['raiz',null,0,0,0], ['cadera','raiz',0,1.15,0], ['torso','cadera',0,0.06,0], ['cabeza','torso',0,0.68,0],
  ['brazoI','torso',-0.31,0.56,0], ['anteI','brazoI',0,-0.38,0], ['brazoD','torso',0.31,0.56,0], ['anteD','brazoD',0,-0.38,0],
  ['piernaI','cadera',-0.13,-0.03,0], ['espinI','piernaI',0,-0.55,0], ['piernaD','cadera',0.13,-0.03,0], ['espinD','piernaD',0,-0.55,0]];
const H = Object.fromEntries(HUESOS.map((h,i)=>[h[0],i]));
const mundoH = {}; for (const [n,p,x,y,z] of HUESOS) mundoH[n] = p ? [mundoH[p][0]+x, mundoH[p][1]+y, mundoH[p][2]+z] : [x,y,z];
const matPersona = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.8, metalness:0.05});
const PIEL=[0xe0b08a,0xc98f68,0xa9704c,0xeac3a0,0x8d5a3c], PELO=[0x2a1c12,0x4a3020,0x17120e,0x7a5a30,0x8d8a86];
const ROPA=[0x7a6248,0x6b7045,0x8a5a3e,0x5f6470,0x9a865e,0x6e4a3a,0x4f5d50,0x7d6a70];
const geoPersona = new Map();

function armar(estilo, v, equipo) {
  const clave=`${estilo}_${v}_${equipo}`; if (geoPersona.has(clave)) return geoPersona.get(clave);
  const tela=[TELA.blue,TELA.red,TELA.green,TELA.yellow,0x2b2b30][equipo] ?? 0x2b2b30;
  const piel=PIEL[v%PIEL.length], pelo=PELO[(v*3)%PELO.length], ropa=ROPA[v%ROPA.length], pantalon=[0x4a3a2a,0x38332e,0x55432e][v%3];
  const partes=[];
  const p=(hueso, geom, color, x=0,y=0,z=0, rx=0,ry=0,rz=0) => {
    const g=geom.index?geom.toNonIndexed():geom; m4.compose(v1.set(x,y,z), qu.setFromEuler(eu.set(rx,ry,rz)), v2.set(1,1,1)); g.applyMatrix4(m4);
    g.translate(...mundoH[hueso]); g.deleteAttribute('uv'); pintar(g,color);
    const n=g.attributes.position.count, si=new Uint16Array(n*4), sw=new Float32Array(n*4); for (let i=0;i<n;i++) { si[i*4]=H[hueso]; sw[i*4]=1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw,4)); partes.push(g);
  };
  const caja=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cil=(a,b,h,n=8)=>new THREE.CylinderGeometry(a,b,h,n), bola=(r,d=1)=>new THREE.IcosahedronGeometry(r,d), cono=(r,h,n=8)=>new THREE.ConeGeometry(r,h,n);
  const soldado=['espada','caballero','guardia'].includes(estilo), noble=estilo.startsWith('noble'), mujer = !soldado && v%3===1;
  const torsoColor = estilo==='espada'?0x8b9097 : estilo==='caballero'?0xaab0b8 : estilo==='arquero'?0x5a6238 : estilo==='milicia'?0x6b4a30 : estilo==='explorador'?0x4d5340 : noble ? (estilo==='noble_lider'?tela : [0x5b3a52,0x2f4a4a,0x6a4a2a,0x454a66][v%4]) : ropa;
  const manga = soldado ? 0x7d8289 : noble?torsoColor:ropa;
  // piernas y botas
  for (const L of ['I','D']) {
    p('pierna'+L, cil(0.11,0.085,0.58), estilo==='caballero'?0x8f959d:pantalon, 0,-0.28,0);
    p('espin'+L, cil(0.085,0.065,0.52), estilo==='caballero'?0xa2a8b0:pantalon, 0,-0.24,0);
    p('espin'+L, caja(0.14,0.2,0.16), 0x2f2318, 0,-0.44,0); p('espin'+L, caja(0.14,0.09,0.27), 0x2f2318, 0,-0.52,0.07);
  }
  // torso, cinturón y cuello
  p('torso', cil(0.25,0.19,0.62,9).scale(1,1,0.68), torsoColor, 0,0.3,0);
  p('torso', bola(0.245).scale(1.08,0.45,0.66), torsoColor, 0,0.57,0);
  p('cadera', cil(0.205,0.215,0.14,9).scale(1,1,0.72), 0x3a2a1a, 0,0.05,0);
  p('cadera', caja(0.07,0.07,0.04), 0xc9a94f, 0,0.06,0.15);
  p('torso', cil(0.075,0.085,0.12), piel, 0,0.66,0);
  if (mujer && !noble) p('cadera', cil(0.21,0.34,0.62,10).scale(1,1,0.75), ropa, 0,-0.28,0);
  else if (noble) p('cadera', cil(0.21,0.33,0.82,10).scale(1,1,0.75), torsoColor, 0,-0.37,0);
  else p('cadera', cil(0.215,0.26,0.24,9).scale(1,1,0.72), torsoColor, 0,-0.08,0);
  if (soldado || estilo==='milicia') { p('torso', caja(0.3,0.55,0.02), tela, 0,0.28,0.175); p('torso', caja(0.3,0.55,0.02), tela, 0,0.28,-0.175); p('cadera', caja(0.28,0.3,0.02), tela, 0,-0.12,0.18); p('torso', caja(0.06,0.3,0.025), 0xd9c27a, 0,0.34,0.182); }
  else if (!noble) p('torso', caja(0.09,0.62,0.02), tela, 0.02,0.32,0.172, 0,0,0.45);
  // brazos y manos
  for (const L of ['I','D']) {
    p('brazo'+L, bola(0.105), soldado?0x9aa0a8:manga, 0,0,0);
    p('brazo'+L, cil(0.082,0.068,0.4), manga, 0,-0.19,0);
    p('ante'+L, cil(0.068,0.05,0.34), estilo==='caballero'?0x9aa0a8:piel, 0,-0.17,0);
    p('ante'+L, bola(0.068), estilo==='caballero'?0x7d8289:piel, 0,-0.39,0);
  }
  // cabeza
  p('cabeza', bola(0.165,2).scale(0.92,1.08,0.96), piel, 0,0.16,0);
  p('cabeza', cono(0.028,0.07,5), piel, 0,0.14,0.16, PI/2);
  for (const x of [-0.055,0.055]) { p('cabeza', caja(0.028,0.02,0.01), 0x1a120c, x,0.19,0.152); p('cabeza', caja(0.055,0.012,0.012), pelo, x,0.225,0.15); }
  if (estilo==='espada') { p('cabeza', new THREE.SphereGeometry(0.185,12,6,0,PI*2,0,PI/2), 0x8b9097, 0,0.2,0); p('cabeza', cil(0.2,0.2,0.025,12), 0x74797f, 0,0.21,0); p('cabeza', caja(0.028,0.14,0.02), 0x74797f, 0,0.17,0.17); }
  else if (estilo==='caballero') { p('cabeza', cil(0.175,0.175,0.3,12), 0xaab0b8, 0,0.18,0); p('cabeza', new THREE.SphereGeometry(0.175,12,6,0,PI*2,0,PI/2), 0xaab0b8, 0,0.33,0); p('cabeza', caja(0.22,0.03,0.02), 0x15161a, 0,0.2,0.172); p('cabeza', caja(0.04,0.16,0.3), tela, 0,0.5,-0.04); }
  else if (estilo==='arquero'||estilo==='explorador') { p('cabeza', new THREE.SphereGeometry(0.2,12,8,0,PI*2,0,PI*0.6), estilo==='arquero'?0x46512e:0x3f4536, 0,0.18,-0.02, -0.25); p('cabeza', cono(0.12,0.24,8), estilo==='arquero'?0x46512e:0x3f4536, 0,0.24,-0.18, -2.0); }
  else {
    p('cabeza', new THREE.SphereGeometry(0.175,12,8,0,PI*2,0,PI*0.55), pelo, 0,0.19,-0.015, -0.35);
    if (mujer) { p('cabeza', caja(0.26,0.34,0.09), pelo, 0,0.06,-0.14); p('cabeza', bola(0.08), pelo, 0,0.14,-0.19); }
    else if (v%2===0) p('cabeza', bola(0.09).scale(1.05,0.8,0.7), pelo, 0,0.05,0.09);
    if (estilo==='aldeano' && v%4===0) { p('cabeza', cil(0.3,0.3,0.025,12), 0xc7a45c, 0,0.3,0); p('cabeza', cil(0.13,0.17,0.13,10), 0xc7a45c, 0,0.36,0); }
  }
  // capas, corona y equipo
  if (estilo==='noble_lider') { p('torso', caja(0.56,1.3,0.04), 0x7a1f24, 0,-0.08,-0.22, 0.1); p('torso', cil(0.2,0.25,0.11,10).scale(1.1,1,0.8), 0xe9e2d2, 0,0.6,0);
    p('cabeza', cil(0.15,0.14,0.09,10), 0xe8b93a, 0,0.34,0); for (let k=0;k<6;k++) p('cabeza', cono(0.03,0.09,4), 0xe8b93a, Math.cos(k*1.047)*0.135, 0.42, Math.sin(k*1.047)*0.135); }
  else if (noble) p('torso', caja(0.46,1.0,0.03), [0x41283a,0x243838,0x4a3420,0x303454][v%4], 0,0.02,-0.2, 0.08);
  if (estilo==='noble_heraldo') { p('anteD', cono(0.09,0.34,8), 0xd9b44a, 0,-0.42,0.14, -PI/2); p('cabeza', cil(0.17,0.19,0.08,10), tela, 0,0.33,0); }
  if (estilo==='espada'||estilo==='caballero'||estilo==='guardia') {
    p('anteD', caja(0.045,0.035,0.62), 0xc9ced6, 0,-0.4,0.38); p('anteD', caja(0.17,0.045,0.045), 0x8a6a2c, 0,-0.4,0.09); p('anteD', caja(0.04,0.04,0.12), 0x3a2a1a, 0,-0.4,0.02);
    p('anteI', cil(0.24,0.24,0.045,12), tela, -0.08,-0.24,0.05, 0,0,PI/2); p('anteI', bola(0.06), 0xc9a94f, -0.11,-0.24,0.05);
  }
  if (estilo==='milicia') { p('anteD', cil(0.022,0.022,0.56), 0x6d4a2a, 0,-0.4,0.24, PI/2); p('anteD', caja(0.03,0.2,0.13), 0x8b9097, 0,-0.33,0.47); }
  if (estilo==='arquero') { p('anteI', new THREE.TorusGeometry(0.36,0.022,5,14,PI*0.95), 0x6d4a2a, 0,-0.4,-0.24, 0,PI/2,-PI*0.475); p('anteI', caja(0.006,0.7,0.006), 0xe9e2d2, 0,-0.4,-0.19);
    p('torso', cil(0.08,0.065,0.5), 0x5a3b22, 0.1,0.34,-0.24, 0,0,0.45); for (let k=0;k<3;k++) p('torso', caja(0.018,0.16,0.018), 0xe9e2d2, -0.06+k*0.04,0.66,-0.24, 0,0,0.45); }
  if (estilo==='guardia') { p('torso', cil(0.022,0.022,1.5), 0x5a3b22, 0,0.72,-0.24); p('torso', caja(0.42,0.3,0.015), tela, 0.22,1.3,-0.24); p('torso', caja(0.42,0.04,0.02), 0xd9c27a, 0.22,1.42,-0.24); }
  if (estilo==='explorador') p('torso', caja(0.44,0.95,0.03), 0x3f4536, 0,0.05,-0.2, 0.12);
  if (estilo==='aldeano' && v%4===2) p('torso', caja(0.3,0.34,0.16), 0x8a6a40, 0,0.3,-0.25);
  const g=mergeGeometries(partes); g.computeBoundingSphere(); geoPersona.set(clave,g); return g;
}

// ---------- animaciones ----------
const q = (x=0,y=0,z=0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
function clip(nombre, dur, pasos, pose) {
  const t=[], datos={}, alto=[];
  for (const [n] of HUESOS) datos[n]=[];
  for (let k=0;k<=pasos;k++) { const f=k/pasos, p=pose(f); t.push(f*dur);
    for (const [n] of HUESOS) q(...(p[n]||[])).toArray(datos[n], datos[n].length);
    alto.push(0, 1.15+(p.sube||0), 0); }
  const pistas=HUESOS.map(([n])=>new THREE.QuaternionKeyframeTrack(n+'.quaternion', t, datos[n]));
  pistas.push(new THREE.VectorKeyframeTrack('cadera.position', t, alto));
  return new THREE.AnimationClip(nombre, dur, pistas);
}
const S = f => Math.sin(f*PI*2), C = f => Math.cos(f*PI*2), pos = v => Math.max(0,v);
const suave = (f, puntos) => { for (let i=1;i<puntos.length;i++) if (f<=puntos[i][0]) { const [a,x]=puntos[i-1], [b,y]=puntos[i], t=(f-a)/(b-a), s=t*t*(3-2*t); return x+(y-x)*s; } return puntos[puntos.length-1][1]; };
const andar = (amp, incl, rebote) => f => ({
  sube: Math.abs(C(f))*rebote - rebote*0.5, torso:[incl, S(f)*0.12, 0], cabeza:[-incl*0.6, -S(f)*0.08,0],
  piernaI:[-S(f)*amp,0,0], espinI:[pos(C(f))*amp*1.7+0.05,0,0], piernaD:[S(f)*amp,0,0], espinD:[pos(-C(f))*amp*1.7+0.05,0,0],
  brazoI:[S(f)*amp*0.85,0,-0.08], anteI:[-0.25-pos(-S(f))*amp,0,0], brazoD:[-S(f)*amp*0.85,0,0.08], anteD:[-0.25-pos(S(f))*amp,0,0]
});
const CLIPS = [
  clip('Idle', 3, 12, f=>({sube:S(f)*0.012, torso:[S(f)*0.02,0,0], cabeza:[0,S(f)*0.25*pos(S(f*2)),0], brazoI:[0.02,0,-0.09-S(f)*0.02], brazoD:[0.02,0,0.09+S(f)*0.02], anteI:[-0.14,0,0], anteD:[-0.14,0,0]})),
  clip('Walking_A', 1, 12, andar(0.5,0.05,0.05)),
  clip('Running_A', 0.66, 12, andar(0.85,0.22,0.12)),
  clip('1H_Melee_Attack_Chop', 1, 12, f=>{ const a=suave(f,[[0,-0.3],[0.45,-2.5],[0.62,-0.45],[1,-0.3]]), g=suave(f,[[0,0],[0.45,-0.25],[0.62,0.35],[1,0]]);
    return {sube:-0.06, torso:[g,0,0], cabeza:[-g*0.5,0,0], brazoD:[a,0,0.1], anteD:[suave(f,[[0,-0.7],[0.45,-1.3],[0.62,-0.2],[1,-0.7]]),0,0], brazoI:[a*0.6,0,-0.12], anteI:[-0.9,0,0], piernaI:[-0.35,0,0], espinI:[0.35,0,0], piernaD:[0.25,0,0], espinD:[0.15,0,0]}; }),
  clip('1H_Melee_Attack_Slice_Diagonal', 0.8, 12, f=>{ const y=suave(f,[[0,0],[0.3,-0.55],[0.55,0.6],[1,0]]);
    return {sube:-0.08, torso:[0.12,y,0], cabeza:[0,-y*0.6,0], brazoD:[suave(f,[[0,-0.6],[0.3,-2.2],[0.55,-0.7],[1,-0.6]]), 0, suave(f,[[0,0.2],[0.3,0.7],[0.55,-0.5],[1,0.2]])], anteD:[-0.55,0,0], brazoI:[-0.7,0,-0.25], anteI:[-1.1,0,0], piernaI:[-0.45,0,0], espinI:[0.4,0,0], piernaD:[0.35,0,0], espinD:[0.2,0,0]}; }),
  clip('2H_Ranged_Shoot', 1.4, 14, f=>{ const t=suave(f,[[0,0],[0.5,1],[0.68,1],[0.74,0.2],[1,0]]);
    return {torso:[0,-0.55,0], cabeza:[0,0.55,0], brazoI:[-1.55,0.5,0], anteI:[-0.05,0,0], brazoD:[-1.5,-0.1,-t*0.5], anteD:[-0.5-t*1.7,0,0], piernaI:[-0.3,0,0], piernaD:[0.25,0,0]}; }),
  clip('Interact', 1.6, 12, f=>({torso:[0.12,S(f)*0.15,0], cabeza:[0.15,0,0], brazoD:[-0.75-S(f*2)*0.2,0,0.1], anteD:[-0.8-S(f*2)*0.35,0,0], brazoI:[-0.6,0,-0.1], anteI:[-0.9,0,0]})),
  clip('PickUp', 1.6, 14, f=>{ const a=suave(f,[[0,0],[0.45,1],[0.6,1],[1,0]]);
    return {sube:-0.28*a, torso:[1.05*a,S(f)*0.1,0], cabeza:[-0.5*a,0,0], brazoD:[-0.9*a,0,0.1], brazoI:[-0.9*a,0,-0.1], anteD:[-0.3,0,0], anteI:[-0.3,0,0], piernaI:[-0.7*a,0,0], espinI:[1.0*a,0,0], piernaD:[-0.35*a,0,0], espinD:[0.85*a,0,0]}; }),
  clip('Cheer', 0.9, 10, f=>({sube:pos(S(f))*0.12, cabeza:[-0.2,0,0], brazoD:[-0.2,0,2.5+S(f*2)*0.25], brazoI:[-0.2,0,-2.5-S(f*2)*0.25], anteD:[-0.4,0,0], anteI:[-0.4,0,0], espinI:[pos(-S(f))*0.4,0,0], espinD:[pos(-S(f))*0.4,0,0], piernaI:[-pos(-S(f))*0.2,0,0], piernaD:[-pos(-S(f))*0.2,0,0]})),
  clip('Sit_Chair_Idle', 3, 8, f=>({sube:-0.32+S(f)*0.008, torso:[S(f)*0.02,0,0], cabeza:[0,S(f)*0.2,0], piernaI:[-1.4,0,-0.25], piernaD:[-1.4,0,0.25], espinI:[1.35,0,0], espinD:[1.35,0,0], brazoI:[-0.45,0,-0.1], brazoD:[-0.45,0,0.1], anteI:[-0.85,0,0], anteD:[-0.85,0,0]})),
  clip('Death_A', 1.1, 12, f=>{ const a=suave(f,[[0,0],[0.7,1],[1,1]]);
    return {sube:-0.95*a, raiz:[0,0,0], cadera:[-1.5*a,0,0.15*a], cabeza:[-0.3*a,0.4*a,0], brazoD:[-0.4*a,0,1.3*a], brazoI:[-0.4*a,0,-1.3*a], piernaI:[0.25*a,0,-0.2*a], espinD:[0.6*a,0,0]}; })
];

// Devuelve el mismo formato que usaba el juego: {o, mixer, acciones}
export function persona(estilo, variante, equipo) {
  const o=new THREE.Group(), huesos=HUESOS.map(([n,,x,y,z])=>{ const b=new THREE.Bone(); b.name=n; b.position.set(x,y,z); return b; });
  HUESOS.forEach(([,p],i)=>{ if (p) huesos[H[p]].add(huesos[i]); });
  const malla=new THREE.SkinnedMesh(armar(estilo, variante%12, equipo), matPersona); malla.castShadow=true; malla.frustumCulled=false;
  malla.add(huesos[0]); malla.updateMatrixWorld(true); malla.bind(new THREE.Skeleton(huesos));
  o.add(malla); o.scale.setScalar(0.34);
  const mixer=new THREE.AnimationMixer(o), acciones={};
  for (const c of CLIPS) acciones[c.name]=mixer.clipAction(c);
  return {o, mixer, acciones};
}

// ============================ TERRENO CONTINUO ============================
export function crearSuelo({tiles, celdaEn, ocupado, ruido, COLS, FILAS}) {
  const paso=0.56, x0=-2, z0=-2, nx=Math.ceil((COLS*2+4)/paso)+1, nz=Math.ceil((FILAS*1.7320508+4)/paso)+1, total=nx*nz;
  const pos=new Float32Array(total*3), colores=new Float32Array(total*3), base=new Float32Array(total*3), uv=new Float32Array(total*2);
  const celdas=new Int32Array(total*3), porCelda=Array.from({length:COLS*FILAS},()=>[]);
  const cerca=(x,z)=>{ let i=celdaEn(x,z); if (i<0) i=celdaEn(Math.min(Math.max(x,0.1),COLS*2-1.5), Math.min(Math.max(z,0),(FILAS-1)*1.732)); return i; };
  const hundida=t=>t==='agua'||t==='puente';
  const paleta={pasto:[0x5f7436,0x74843f,0x8a8a4a], bosque:[0x3f5029,0x4a5a2e,0x55592f], monte:[0x706a55,0x7d7660,0x6b6e4a], piedra:[0x8a836f,0x948d7a,0x7f7a60], oro:[0x93804f,0x9d8a55,0x84764a], hierro:[0x87614a,0x93705a,0x7a5c46]};
  const c1=new THREE.Color(), c2=new THREE.Color(), arena=new THREE.Color(0xb7a473), fondo=new THREE.Color(0x4d5a45), tierra=new THREE.Color(0x8c7350);
  const mojado=new Float32Array(total);
  for (let b=0;b<nz;b++) for (let a=0;a<nx;a++) {
    const k=b*nx+a, x=x0+a*paso, z=z0+b*paso;
    const wx=x+(ruido(x/1.7,z/1.7)-0.5)*1.5, wz=z+(ruido(x/1.7+40,z/1.7+17)-0.5)*1.5;
    // agua alrededor: define la altura y la franja de arena
    let m=0; const centro=cerca(wx,wz); if (hundida(tiles[centro])) m+=1;
    for (let j=0;j<6;j++) if (hundida(tiles[cerca(wx+Math.cos(j*PI/3)*0.75, wz+Math.sin(j*PI/3)*0.75)])) m+=1;
    m/=7; mojado[k]=m;
    const y = m>0.42 ? -0.2-(m-0.42)*0.9 : (ruido(x/0.9+3,z/0.9)-0.5)*0.035 - Math.max(0,m-0.15)*0.18;
    pos.set([x,y,z],k*3); uv[k*2]=x/3.1; uv[k*2+1]=z/3.1;
    const cs=[centro, cerca(x+0.8,z+0.45), cerca(x-0.8,z-0.45)]; celdas.set(cs,k*3);
    new Set(cs).forEach(c=>porCelda[c].push(k));
  }
  function colorBase(k) {
    const x=pos[k*3], z=pos[k*3+2], m=mojado[k], i=celdas[k*3], t=tiles[i]==='agua'||tiles[i]==='puente'?'pasto':tiles[i];
    const p=paleta[t]||paleta.pasto, n1=ruido(x/6.5,z/6.5), n2=ruido(x/1.1+9,z/1.1+2);
    c1.set(p[0]); c2.set(p[1]); c1.lerp(c2, Math.min(1,Math.max(0,(n1-0.35)*3))); c2.set(p[2]); c1.lerp(c2, Math.min(1,Math.max(0,(ruido(x/13+30,z/13)-0.52)*4)));
    c1.multiplyScalar(0.9+n2*0.22);
    // tierra pisada alrededor de las construcciones
    const e=ocupado().get(i); if (e && e.tipo!=='muralla') c1.lerp(tierra, 0.55+n2*0.35);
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
  return function dibujar(celdas, pos, celdaEn, visto) {
    const v=[], col=[];
    const quad=(a,b,cc,d,color,a1,a2)=>{ c.set(color); for (const [p,al] of [[a,a1],[b,a1],[cc,a2],[a,a1],[cc,a2],[d,a2]]) { v.push(...p); col.push(c.r,c.g,c.b,al); } };
    for (const [i,eq] of celdas) {
      if (!visto[i]) continue; const [x,z]=pos(i), color=colores[eq]??0xf2ead8, fuerte=eq<0?0.55:0.95;
      for (let k=0;k<6;k++) { const a=k*PI/3, j=celdaEn(x+Math.cos(a)*2, z+Math.sin(a)*2); if (celdas.get(j)===eq) continue;
        const p=(ang,r)=>[x+Math.cos(ang)*r, 0.075, z+Math.sin(ang)*r];
        const e1=a-PI/6, e2=a+PI/6, R=1.1547;
        // línea de frontera (dorada la tuya) y franja ancha del color del reino
        quad(p(e1,R), p(e2,R), p(e2,R-0.24), p(e1,R-0.24), eq===0?0xffd45a:color, fuerte, fuerte);
        if (eq>=0) quad(p(e1,R-0.24), p(e2,R-0.24), p(e2,R-1.05), p(e1,R-1.05), color, 0.7, 0.05);
      }
    }
    if (malla) { escena.remove(malla); malla.geometry.dispose(); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col,4));
    malla=new THREE.Mesh(g,mat); malla.frustumCulled=false; malla.renderOrder=2; escena.add(malla);
  };
}
