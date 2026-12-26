// Figuras hechas por artistas (0 A.D. y Millennium A.D., CC BY-SA 3.0), convertidas a un formato ligero.
// Ver CREDITOS.md. Todas comparten el mismo esqueleto y las mismas animaciones.
import * as THREE from 'three';

const BASE = './assets/p/', ESCALA = 0.21;            // tamaño de la figura dentro del juego
const CULTURAS = ['castellana','nordica','mexica','andalusi','oriental'];
const ROLES = ['aldeano0','aldeano1','aldeano2','aldeana0','aldeana1','milicia','espada','arquero','elite','lider','consejero','mercader','explorador','jinete','caballo'];
const COLOR = [0x3b78d8, 0xd23f2e, 0x3f9a4c, 0xe0ab2c, 0x4a4a52];   // color de cada reino
const figuras = new Map(); let anims = null;

// nombres de animación que usa el juego  ->  animación del artista (primera que exista para la clase)
const NOMBRES = {
  Idle:['Idle'], Walking_A:['Walk'], Running_A:['Run','Walk'],
  '1H_Melee_Attack_Chop':['Atk','civ.Atk'], '1H_Melee_Attack_Slice_Diagonal':['Atk2','Atk','civ.Atk2'], '2H_Ranged_Shoot':['Shoot','Atk','civ.Atk'],
  Interact:['Build','civ.Build'], PickUp:['Farm','civ.Farm'], Cheer:['civ.Cheer'], Sit_Chair_Idle:['Idle'], Death_A:['Death','civ.Death']
};

function partir(buf) {
  const n=new DataView(buf).getUint32(0,true);
  return [JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))), buf.slice(4+n)];
}
async function textura(url, color) {
  const t=await new THREE.TextureLoader().loadAsync(url);
  t.flipY=false; t.anisotropy=8; if (color) t.colorSpace=THREE.SRGBColorSpace; return t;
}
async function cargarUna(nombre) {
  const [buf, mapa, mascara] = await Promise.all([fetch(BASE+nombre+'.bin').then(r=>{ if (!r.ok) throw new Error(nombre); return r.arrayBuffer(); }), textura(BASE+nombre+'.jpg', true), textura(BASE+nombre+'_m.jpg', false)]);
  const [c, d]=partir(buf); let p=0;
  const leer=(Tipo,n)=>{ const a=new Tipo(d,p,n); p+=n*Tipo.BYTES_PER_ELEMENT; p+=(4-p%4)%4; return a; };
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(leer(Float32Array,c.nv*3),3));
  g.setAttribute('normal', new THREE.BufferAttribute(leer(Int8Array,c.nv*3),3,true));
  g.setAttribute('uv', new THREE.BufferAttribute(leer(Uint16Array,c.nv*2),2,true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(leer(Uint16Array,c.nv*4),4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(leer(Uint8Array,c.nv*4),4,true));
  g.setIndex(new THREE.BufferAttribute(leer(Uint16Array,c.ni),1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,2), 5);
  const inversas=c.entradas.map(([,m])=>new THREE.Matrix4().set(...m));
  figuras.set(nombre, {...c, geo:g, inversas, mapa, mascara, materiales:[], clips:null});
}
export async function cargarFiguras(avance=()=>{}) {
  const [a, d]=partir(await fetch(BASE+'anims.bin').then(r=>r.arrayBuffer())); anims={a, d};
  const lista=CULTURAS.flatMap(c=>ROLES.map(r=>c+'_'+r)); let hechas=0, k=0;
  const obrero=async()=>{ while (k<lista.length) { const n=lista[k++]; await cargarUna(n); avance(++hechas, lista.length); } };
  await Promise.all(Array.from({length:8}, obrero));
}

// el color del reino solo tiñe las partes que el artista marcó; la segunda máscara recorta pelo y barbas
function material(f, equipo) {
  if (f.materiales[equipo]) return f.materiales[equipo];
  const m=new THREE.MeshStandardMaterial({map:f.mapa, roughness:0.82, metalness:0.04, side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{
    s.uniforms.mascara={value:f.mascara}; s.uniforms.reino={value:new THREE.Color(COLOR[equipo]??COLOR[4])};
    s.fragmentShader='uniform sampler2D mascara; uniform vec3 reino;\n'+s.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       vec4 mk = texture2D(mascara, vMapUv); if (mk.g < 0.45) discard;
       diffuseColor.rgb *= mix(vec3(1.0), reino*1.35, mk.r);`)
    // un poco de luz propia para que la ropa no se vea negra a contraluz
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*0.16;');
  };
  m.customProgramCacheKey=()=>'figura';
  return f.materiales[equipo]=m;
}
function clips(f) {
  if (f.clips) return f.clips;
  const propios=new Set(f.huesos.map(h=>h[0])), hechos={}; f.clips=[];
  for (const [nombre, opciones] of Object.entries(NOMBRES)) {
    const clave=opciones.map(o=>o.includes('.')?o:f.clase+'.'+o).find(k=>anims.a[k]) || f.clase+'.Idle';
    const a=anims.a[clave]; if (!a) continue;
    if (!hechos[clave]) {
      const t=Float32Array.from({length:a.n},(_,i)=>i*a.d/(a.n-1)), pistas=[];
      for (const [hueso, [q, p, fijo]] of Object.entries(a.h)) { if (!propios.has(hueso)) continue;
        pistas.push(new THREE.QuaternionKeyframeTrack(hueso+'.quaternion', t, Float32Array.from(new Int16Array(anims.d, q, a.n*4), v=>v/32767)));
        pistas.push(p===null ? new THREE.VectorKeyframeTrack(hueso+'.position', [0], fijo) : new THREE.VectorKeyframeTrack(hueso+'.position', t, new Float32Array(anims.d, p, a.n*3))); }
      hechos[clave]=pistas;
    }
    f.clips.push(new THREE.AnimationClip(nombre, a.d, hechos[clave]));
  }
  return f.clips;
}
// una figura suelta, en sus ejes originales (Z arriba)
function armar(nombre, equipo) {
  const f=figuras.get(nombre), raiz=new THREE.Group();
  const huesos=f.huesos.map(([n,,t,q,s])=>{ const b=new THREE.Bone(); b.name=n; b.position.fromArray(t); b.quaternion.fromArray(q); b.scale.fromArray(s); return b; });
  f.huesos.forEach(([,p],i)=>{ (p<0?raiz:huesos[p]).add(huesos[i]); });
  const malla=new THREE.SkinnedMesh(f.geo, material(f, equipo)); malla.castShadow=true; malla.receiveShadow=false; malla.boundingSphere=new THREE.Sphere(new THREE.Vector3(), 8);   // fija: así no se dibuja a quien está fuera de pantalla
  raiz.add(malla); malla.bind(new THREE.Skeleton(f.entradas.map(([h])=>huesos[h]), f.inversas), new THREE.Matrix4());
  const mixer=new THREE.AnimationMixer(raiz), acciones={};
  for (const c of clips(f)) acciones[c.name]=mixer.clipAction(c);
  return {f, raiz, huesos, mixer, acciones};
}
function envolver(raiz) {
  const o=new THREE.Group(), giro=new THREE.Group();
  giro.rotation.x=-Math.PI/2; giro.scale.setScalar(ESCALA/0.355); giro.add(raiz); o.add(giro); o.scale.setScalar(0.355); return o;
}
function rolDe(estilo, v) {
  if (estilo==='aldeano') return v%5<3 ? 'aldeano'+(v%5) : 'aldeana'+(v%5-3);
  if (estilo==='guardia') return 'elite';
  if (estilo.startsWith('noble')) { const r=estilo.slice(6); return r==='lider'?'lider' : r==='capitan'||r==='guerra'?'elite' : r==='mercader'||r==='tesoro'?'mercader' : r==='heraldo'?'explorador' : r==='voz'?'aldeana0' : 'consejero'; }
  return ROLES.includes(estilo) ? estilo : 'aldeano0';
}
// Mismo formato de siempre: {o, mixer, acciones}
export function persona(estilo, variante, equipo, cultura='castellana') {
  if (!CULTURAS.includes(cultura)) cultura='castellana';
  if (estilo!=='caballero') { const h=armar(cultura+'_'+rolDe(estilo, variante), equipo); h.mixer.update(Math.random()*2); return {o:envolver(h.raiz), mixer:h.mixer, acciones:h.acciones}; }
  // caballería: el caballo con su jinete sentado en la silla; los dos se animan juntos
  const caballo=armar(cultura+'_caballo', equipo), jinete=armar(cultura+'_jinete', equipo);
  caballo.huesos[caballo.f.silla].add(jinete.raiz);
  const acciones={};
  for (const n of Object.keys(NOMBRES)) {
    const par=[caballo.acciones[n] && (/Attack|Shoot|Interact|PickUp|Cheer|Sit/.test(n) ? caballo.acciones.Idle : caballo.acciones[n]), jinete.acciones[n]].filter(Boolean);
    const unicas=[...new Set(par)];
    acciones[n]={ set timeScale(v){ unicas.forEach(a=>a.timeScale=v); }, set enabled(v){ unicas.forEach(a=>a.enabled=v); }, set clampWhenFinished(v){ unicas.forEach(a=>a.clampWhenFinished=v); },
      setLoop(m){ unicas.forEach(a=>a.setLoop(m)); }, reset(){ unicas.forEach(a=>a.reset()); return this; }, fadeIn(t){ unicas.forEach(a=>a.fadeIn(t)); return this; }, fadeOut(t){ unicas.forEach(a=>a.fadeOut(t)); return this; }, play(){ unicas.forEach(a=>a.play()); return this; }, partes:unicas };
  }
  const mixer={ update(dt){ caballo.mixer.update(dt); jinete.mixer.update(dt); } };
  return {o:envolver(caballo.raiz), mixer, acciones, montado:true};
}
