// ============================================================================
// REINO 3D — sociedad: pan y armas, familias, dinastía, héroes, maravilla,
// campaña, mercado, espionaje, naturaleza, animales y crónica del reino
// ============================================================================
import {CULTURAS_ARQ} from './realista.js?v=10';

const APELLIDOS=['Robles','Salas','Montes','Vega','Lara','Ríos','Ortega','Cruz','Nájera','Ibarra','Duarte','Quiroga','Solís','Bravo','Arriaga','Ledezma'];
const PILA=['Alba','Bruno','Citlali','Darío','Elena','Fermín','Gala','Héctor','Itzel','Julián','Lucía','Mateo','Nayeli','Oriol','Paz','Ramiro','Sofía','Tadeo','Ximena','Yago'];
const RASGOS_REY=['constructor','guerrera','labrador','mercader','justa'];
const RECURSOS={comida:{i:'🌽',base:28}, madera:{i:'🪵',base:25}, piedra:{i:'🪨',base:32}, hierro:{i:'⛓️',base:48}};
const HEROE_XP=300;

export function crearSociedad(A) {
  const S = () => A.S, so = () => A.S.soc;
  const uno = l => l[A.azar(l.length)];
  let rSeg=0, rPrecio=0, rVida=0, animales=[], fuegos=[], htmlCarta='';

  const inicial = () => ({pan:20, armas:14, rey:null, herederos:[], disputa:null, precios:Object.fromEntries(Object.entries(RECURSOS).map(([k,v])=>[k,v.base])), embargo:{}, espia:0,
    pareja:null, hijos:[], objetos:[], equipados:[], pueblosVistos:0, bosque:{}, talado:{}, plantones:[], rotos:{}, maravilla:0, capitulo:0, reyes:[], cuenta:{muertes:0, nacidos:0, heroes:0, espias:0, caidos:0}, reloj:{nacer:40}});

  // ---------- familias ----------
  function censar(u, edad) { if (u.equipo===0 && u.tipo!=='noble' && u.tipo!=='caravana' && u.tipo!=='barco' && u.tipo!=='catapulta' && !u.fam) { u.fam=uno(APELLIDOS); u.edad=edad ?? 17+A.azar(30); u.nombre=u.nombre||uno(PILA); } }
  const mios = () => A.unidades.filter(u=>u.equipo===0 && u.vida>0 && u.fam);
  function nacimiento() {
    if (A.poblacion(0)>=A.tope(0) || A.res().comida<120) return;
    const c=A.castilloDe(0); if (!c) return; const padres=mios(); if (padres.length<2) return;
    const p=uno(padres), [x,z]=A.sitio(c), ang=Math.random()*6.28;
    const u=A.crearUnidad('aldeano',0, x+Math.cos(ang)*2.2, z+Math.sin(ang)*2.2, {fam:p.fam, edad:16, nombre:uno(PILA)});
    A.res().comida-=30; so().cuenta.nacidos++; u.dice={texto:`Soy de los ${u.fam}`, t:4};
    A.cronica(`👶 ${u.nombre} ${u.fam} se suma al pueblo.`);
  }
  function envejecer(dt) {
    for (const u of mios()) { u.edad+=dt/45; if (u.edad>62 && Math.random()<dt*0.004*(u.edad-61) && u.tipo==='aldeano') { A.cronica(`🕯️ Murió ${u.nombre} ${u.fam} a los ${Math.floor(u.edad)} años.`); so().cuenta.muertes++; A.quitar(u); } }
  }
  function caido(u) { if (u.equipo!==0 || !u.fam) return; so().cuenta.caidos++; const parientes=mios().filter(o=>o.fam===u.fam&&o!==u); if (parientes.length) { A.animo(-0.6); uno(parientes).dice={texto:`¡${u.nombre}! 😢`, t:4}; } if (u.heroe) { A.pregonar(`Cayó el héroe ${u.heroe}`); A.animo(-6); } }

  // ---------- dinastía ----------
  const lider = () => A.unidades.find(u=>u.tipo==='noble'&&u.equipo===0&&u.rol==='lider');
  function coronar(rey) {
    const s=so(); s.rey=rey; S().pueblo.lider.rasgo=rey.rasgo; const u=lider(); if (u) u.nombre=rey.nombre;
    s.reyes.push({nombre:rey.nombre, desde:A.dia()});
  }
  const herederoNuevo = () => ({nombre:uno(PILA)+' '+(so().rey?.casa||uno(APELLIDOS)), edad:17+A.azar(12), rasgo:uno(RASGOS_REY)});
  function muereRey() {
    const s=so(); A.pregonar(`Ha muerto ${s.rey.nombre}. ¡El trono está vacío!`); A.cronica(`⚱️ Murió ${s.rey.nombre} a los ${Math.floor(s.rey.edad)} años.`);
    const l=[herederoNuevo(), herederoNuevo()]; if (S().heredero) l[0]={nombre:S().heredero, edad:20, rasgo:uno(RASGOS_REY)}; S().heredero=null;
    s.disputa={l, t:0}; s.rey=null;   // el consejo decide solo, sin preguntar
  }
  function elegirHeredero(k, solo) {
    const s=so(); if (!s.disputa) return; const elegido=s.disputa.l[k], otro=s.disputa.l[1-k]; s.disputa=null;
    coronar({...elegido, casa:elegido.nombre.split(' ')[1]}); A.festejar(); A.pregonar(`¡Larga vida a ${elegido.nombre}!`); A.cronica(`👑 ${elegido.nombre} sube al trono${solo?' por decisión del consejo':''}.`);
    if (Math.random()<(S().pueblo.apoyo<55?0.55:0.2)) { A.pregonar(`${otro.nombre} no acepta perder el trono…`); A.levantamiento(); }
  }

  // ---------- héroes ----------
  function experiencia(u, dano) {
    if (u.equipo!==0 || u.heroe || !u.fam) return; u.xp=(u.xp||0)+dano;
    if (u.xp<HEROE_XP) return;
    u.heroe=`${u.nombre} ${u.fam}`; u.max*=1.7; u.vida=u.max; if (u.o) u.o.scale.setScalar(0.43); so().cuenta.heroes++;
    A.pregonar(`★ ${u.heroe} es ya un héroe de guerra`); A.cronica(`★ Nace un héroe: ${u.heroe}.`); A.festejar();
  }
  function traiciones() {
    if (S().pueblo.apoyo>=30) return;
    const l=mios().filter(u=>u.heroe); if (!l.length || Math.random()>0.04) return;
    const u=uno(l); A.pregonar(`¡${u.heroe} te traiciona!`); A.cronica(`🐍 El héroe ${u.heroe} se pasó al enemigo.`);
    const n=A.crearUnidad(u.tipo,4,u.x,u.z,{rebelde:true, heroe:u.heroe}); n.max=u.max; n.vida=u.vida; A.quitar(u);
    if (!S().civil) S().civil={cabeza:n.heroe, k:0, t:0};
  }

  // ---------- pan y armas ----------
  function produccion() {
    const s=so(), R=A.res();
    for (const e of A.edificios) if (e.equipo===0 && e.listo && (e.tipo==='panaderia'||e.tipo==='herreria')) {
      const n=A.enPuesto(e)*(1+0.25*(e.nivel-1))*(1+A.vecBono(e,e.tipo==='panaderia'?'pan':'armas')); if (!n) continue;
      if (e.tipo==='panaderia' && s.pan<150) { const v=Math.min(R.comida, 0.8*n); R.comida-=v; s.pan+=v; }
      if (e.tipo==='herreria' && s.armas<60 && R.hierro>=1 && R.madera>=1) { R.hierro-=0.6*n; R.madera-=0.4*n; s.armas+=0.09*n; }
    }
    const boca=A.poblacion(0)*0.012; if (s.pan>0) { s.pan=Math.max(0,s.pan-boca); A.animo(0.02); } else if (A.poblacion(0)>28) A.animo(-0.05);
  }

  // ---------- mercado, embargos y espionaje ----------
  const hayMercado = () => A.edificios.some(e=>e.equipo===0&&e.tipo==='mercado'&&e.listo);
  const precioVenta = k => Math.round(so().precios[k]*0.8);
  function fluctuar() { const s=so(); for (const [k,v] of Object.entries(RECURSOS)) { let p=s.precios[k]; p*=0.93+Math.random()*0.14; p+=(v.base-p)*0.06; if (k==='comida' && (S().sequia>0 || A.estacion()===3)) p*=1.04; s.precios[k]=Math.min(v.base*2.6, Math.max(v.base*0.4, p)); } }
  function espiar(tipo, t) {
    const s=so(), R=A.res(); if (R.oro<120) { A.avisa('Un espía cuesta 120 de oro'); return; }
    if (s.espia>0) { A.avisa(`Tus espías descansan ${Math.ceil(s.espia)} s`); return; }
    if (!A.eq(t).vivo) return; R.oro-=120; s.espia=90; s.cuenta.espias++;
    const nom=A.EQUIPOS[t].nombre, exito=Math.random()<(A.eq(t).perso==='traidor'?0.55:0.68);
    if (!exito) { const d=S().dip[t]; d.rel=Math.max(0,d.rel-25); A.pregonar(`Atraparon a tu espía en ${nom}`); A.cronica(`🕵️ Espía capturado en ${nom}.`); if (d.estado!=='guerra' && Math.random()<0.4) A.guerra(t, `${nom} te declara la guerra por espionaje`); return; }
    if (tipo==='robar') { const n=A.regalarAvance(); A.avisa(n?`🕵️ Tu espía robó: ${n}`:'🕵️ Trajo 160 de oro'); if (!n) R.oro+=160; }
    if (tipo==='sabotaje') { const E=A.eq(t); E.res.comida*=0.3; E.res.madera*=0.5; A.edificios.filter(e=>e.equipo===t).forEach(e=>{ if (e.cola.length) e.cola.length=0; e.vida*=0.8; }); A.avisa(`🔥 Graneros de ${nom} saboteados`); }
    if (tipo==='intriga') { const l=A.unidades.filter(u=>u.equipo===t&&u.vida>0&&A.esSoldado(u)); l.slice(0,Math.ceil(l.length*0.35)).forEach(A.quitar); A.avisa(`🗣️ Desertan soldados de ${nom}`); }
    A.cronica(`🕵️ Operación exitosa en ${nom}.`);
  }

  // ---------- naturaleza ----------
  function talar(i, n) {
    const s=so(); if (A.tiles[i]!=='bosque') return;
    s.bosque[i]=(s.bosque[i] ?? 110)-n; if (s.bosque[i]<=0) quitarBosque(i, true);
  }
  function quitarBosque(i, aviso) { const s=so(); A.tiles[i]='pasto'; s.talado[i]=1; delete s.bosque[i]; A.repintar(i); if (aviso && Math.random()<0.3) A.avisa('🪓 Se acaba el bosque: replanta desde el aserradero'); }
  function replantar(e) {
    const s=so(); if (A.res().comida<40) { A.avisa('Replantar cuesta 40 de comida'); return; }
    const l=Object.keys(s.talado).map(Number).filter(i=>A.dist(i,e.i)<14 && !A.ocupado.has(i)).slice(0,8);
    if (!l.length) { A.avisa('No hay bosque talado cerca'); return; }
    A.res().comida-=40; l.forEach(i=>{ s.plantones.push({i,t:90}); delete s.talado[i]; }); A.avisa(`🌱 Sembraste ${l.length} zonas; crecerán en 90 s`);
  }
  function incendio() {
    const c=A.castilloDe(0); if (!c) return;
    const l=A.anillo(c.i,12).filter(i=>A.tiles[i]==='bosque'); if (!l.length) return;
    const foco=uno(l), quemar=[foco,...A.vecinos(foco).filter(j=>A.tiles[j]==='bosque')].slice(0,6);
    quemar.forEach(i=>{ fuegos.push({i,t:14}); quitarBosque(i); }); A.pregonar('🔥 ¡Incendio en el bosque!'); A.cronica('🔥 Un incendio arrasó parte del bosque.');
  }
  function inundacion() {
    const l=A.edificios.filter(e=>e.listo&&e.equipo===0&&e.tipo!=='puerto'&&A.anillo(e.i,3).some(j=>A.tiles[j]==='agua')); if (!l.length) return;
    l.forEach(e=>e.vida=Math.max(30,e.vida-e.max*0.25)); A.res().comida*=0.85; A.pregonar('🌊 El río se desbordó'); A.cronica('🌊 Hubo una inundación.');
  }
  function puente(sel) {
    const s=so(), u=sel[0]; if (!u) return;
    const i=A.celdaEn(u.x,u.z), cerca=A.anillo(i,4).filter(j=>A.tiles[j]==='puente'||s.rotos[j]).sort((a,b)=>A.dist(a,i)-A.dist(b,i))[0];
    if (cerca===undefined) { A.avisa('No hay puente cerca de tus soldados'); return; }
    if (s.rotos[cerca]) { if (A.res().madera<80) { A.avisa('Reconstruir cuesta 80 de madera'); return; } A.res().madera-=80; delete s.rotos[cerca]; A.tiles[cerca]='puente'; A.avisa('🌉 Puente reconstruido'); }
    else { s.rotos[cerca]=1; A.tiles[cerca]='agua'; A.avisa('💥 Derribaste el puente'); A.chispas(cerca); }
    A.repintar(cerca);
  }
  // Al cargar una partida, el mapa recupera talas y puentes caídos
  function aplicarMapa() { const s=S().soc; if (!s) return; for (const i in s.talado) A.tiles[i]='pasto'; for (const p of s.plantones) A.tiles[p.i]='pasto'; for (const i in s.rotos) A.tiles[i]='agua'; }

  // ---------- animales ----------
  function sitioLibre(cerca) {
    for (let k=0;k<200;k++) { const i = cerca!==undefined ? uno(A.anillo(cerca,7)) : A.azar(A.TOTAL); if (A.tiles[i]==='pasto' && !A.ocupado.has(i)) return i; }
    return cerca ?? 0;
  }
  function poblarAnimales() {
    animales.forEach(a=>A.escena.remove(a.m)); animales=[];
    const grupo=(tipo,n,cerca)=>{ const base=sitioLibre(cerca), [x,z]=A.pos(base); for (let k=0;k<n;k++) { const m=A.malla(tipo, tipo==='lobo'?1:1.05); A.escena.add(m); animales.push({tipo,m,x:x+(Math.random()-0.5)*3,z:z+(Math.random()-0.5)*3,cx:x,cz:z,tx:x,tz:z,espera:Math.random()*4}); } };
    A.BASES.forEach(b=>{ grupo('oveja',4,b); grupo('vaca',3,b); });
    for (let k=0;k<10;k++) grupo('venado',3); for (let k=0;k<4;k++) grupo('lobo',3);
  }
  function mudar(a) { const i=sitioLibre(), [x,z]=A.pos(i); a.x=a.tx=a.cx=x; a.z=a.tz=a.cz=z; }
  function animar(dt, t) {
    for (const a of animales) {
      a.espera-=dt; const dx=a.tx-a.x, dz=a.tz-a.z, d=Math.hypot(dx,dz);
      if (d>0.1) { const v=(a.tipo==='venado'?0.9:a.tipo==='lobo'?0.8:0.35)*dt; a.x+=dx/d*v; a.z+=dz/d*v; a.m.rotation.y=Math.atan2(dx,dz); }
      else if (a.espera<=0) { a.espera=2+Math.random()*7; const x=a.cx+(Math.random()-0.5)*5, z=a.cz+(Math.random()-0.5)*5, i=A.celdaEn(x,z); if (i>=0 && ['pasto','colina'].includes(A.tiles[i]) && !A.ocupado.has(i)) { a.tx=x; a.tz=z; } }
      const i=A.celdaEn(a.x,a.z); a.m.visible = i>=0 && !!A.ve(i);
      if (a.m.visible) a.m.position.set(a.x, A.altura(a.x,a.z)+(d>0.1?Math.abs(Math.sin(t*9+a.cx))*0.03:0), a.z);
    }
  }
  function fauna() {
    for (const a of animales) {
      if (a.tipo!=='venado' && a.tipo!=='lobo') continue;
      for (const u of A.unidades) { if (u.equipo!==0 || u.vida<=0 || u.dentro) continue; const d=Math.hypot(u.x-a.x,u.z-a.z);
        if (a.tipo==='venado' && d<1.6 && (A.esSoldado(u)||u.tipo==='explorador')) { A.res().comida+=45; A.flota(a.x,1,a.z,'+45 🌽 caza'); if (Math.random()<0.06) hallar('Tus cazadores encontraron algo'); mudar(a); break; }
        if (a.tipo==='lobo' && d<2 && A.esSoldado(u)) { A.flota(a.x,1,a.z,'🐺 cazado'); mudar(a); break; }
        if (a.tipo==='lobo' && d<2.2 && u.tipo==='aldeano') { a.tx=u.x; a.tz=u.z; if (d<0.8) { u.vida=Math.max(1,u.vida-3); u.dice={texto:'¡Lobos!',t:2}; } break; } }
    }
  }

  // ---------- maravilla ----------
  function maravilla() {
    const s=so(), m=A.edificios.find(e=>e.equipo===0&&e.tipo==='maravilla'); if (!m) { s.maravilla=0; return; }
    if (!s.avisoMaravilla) { s.avisoMaravilla=1; A.pregonar('¡Comienza la gran maravilla! El mundo mira con envidia'); [1,2,3].forEach(t=>S().dip[t].rel=Math.max(0,S().dip[t].rel-30)); }
    if (!m.listo) return;
    s.maravilla++; if (s.maravilla===1) A.pregonar('La maravilla está en pie. ¡Defiéndela 10 minutos!');
    if (s.maravilla%90===30) [1,2,3].forEach(t=>{ if (!A.hostil(0,t)) return; const [x,z]=A.sitio(m); A.unidades.filter(u=>u.equipo===t&&u.vida>0&&A.esSoldado(u)).forEach(u=>{ u.orden={tipo:'atacar',x,z}; u.camino=null; }); });
    if (s.maravilla>=600) A.fin('🏛️ ¡Ganaste! Tu maravilla será recordada por siglos');
  }

  // ---------- campaña por capítulos ----------
  const n = tipo => A.edificios.filter(e=>e.equipo===0&&e.tipo===tipo&&e.listo).length;
  const CAPITULOS = [
    {n:'I · La aldea', metas:[['2 casas',()=>n('casa')>=2],['1 granja',()=>n('granja')>=1],['20 habitantes',()=>A.poblacion(0)>=20]], premio:{comida:200,madera:200}},
    {n:'II · Pan y acero', metas:[['Panadería',()=>n('panaderia')>=1],['Herrería',()=>n('herreria')>=1],['30 armas guardadas',()=>so().armas>=30]], premio:{hierro:150,oro:100}},
    {n:'III · La villa', metas:[['Era Villa',()=>A.eq(0).era>=2],['2 pueblos en tu reino',()=>S().pueblos.filter(p=>p.dueno===0).length>=2],['Un mercado',()=>n('mercado')>=1]], premio:{piedra:300,oro:150}},
    {n:'IV · El reino', metas:[['Era Reino',()=>A.eq(0).era>=3],['Un héroe',()=>so().cuenta.heroes>=1],['5 pueblos',()=>S().pueblos.filter(p=>p.dueno===0).length>=5]], premio:{oro:400,comida:400}},
    {n:'V · El legado', metas:[['10 pueblos',()=>S().pueblos.filter(p=>p.dueno===0).length>=10],['Construye la maravilla',()=>n('maravilla')>=1],['Vence o ata a un rival',()=>[1,2,3].some(t=>!A.eq(t).vivo||S().dip[t].estado==='tributario')]], premio:{oro:800}}
  ];
  function campana() {
    const s=so(), c=CAPITULOS[s.capitulo]; if (!c || !c.metas.every(m=>m[1]())) return;
    for (const [k,v] of Object.entries(c.premio)) A.res()[k]+=v; s.capitulo++; hallar('Premio del capítulo');
    A.pregonar(`📖 Capítulo ${c.n} completado`); A.cronica(`📖 Completaste el capítulo ${c.n}.`); A.festejar();
  }

  // ---------- reloj ----------
  function tick(dt) {
    const s=so(); if (!s) return;
    if (s.espia>0) s.espia-=dt;
    if (s.disputa) { s.disputa.t-=dt; if (s.disputa.t<=0) elegirHeredero(A.azar(2), true); }
    rSeg+=dt; if (rSeg<1) return; const paso=rSeg; rSeg=0;
    A.unidades.forEach(u=>censar(u));
    produccion(); envejecer(paso); vidaFamiliar(paso); fauna(); traiciones(); maravilla(); campana();
    s.reloj.nacer-=paso; if (s.reloj.nacer<=0) { s.reloj.nacer=35+A.azar(30); nacimiento(); }
    if (++rPrecio%5===0) fluctuar();
    if (s.rey) { s.rey.edad+=paso/45; if (s.rey.edad>56 && Math.random()<0.0009*(s.rey.edad-54)) muereRey(); }
    for (let k=s.plantones.length-1;k>=0;k--) { const p=s.plantones[k]; p.t-=paso; if (p.t<=0) { if (!A.ocupado.has(p.i)) { A.tiles[p.i]='bosque'; A.repintar(p.i); } s.plantones.splice(k,1); } }
    for (let k=fuegos.length-1;k>=0;k--) { const f=fuegos[k]; f.t-=paso; A.chispas(f.i); if (f.t<=0) fuegos.splice(k,1); }
    const est=A.estacion(); if (s.ultEst!==est) { s.ultEst=est; if (est===1 && Math.random()<0.4) incendio(); if (est===0 && S().tiempo>600 && Math.random()<0.3) inundacion(); }
  }

  // ---------- familia real ----------
  const casaReal = () => so().rey?.casa || so().reyes.at(-1)?.nombre.split(' ')[1] || uno(APELLIDOS);
  function hijos() {
    const s=so(); if (!s.pareja || s.hijos.length>=5) return;
    if (Math.random()<0.012) { const h={nombre:uno(PILA)+' '+casaReal(), edad:0, rasgo:uno(RASGOS_REY)}; s.hijos.push(h); A.pregonar(`👶 Nace ${h.nombre} en la casa real`); A.cronica(`👶 Nace ${h.nombre}, de sangre real.`); A.animo(4); A.festejar(); }
  }
  const boda = () => { A.animo(8); A.festejar(); };
  function casarse(quien) {
    const s=so(); if (s.pareja || !s.rey) return;
    if (quien==='pueblo') { const l=mios().filter(u=>u.edad>=18&&u.tipo==='aldeano'); if (!l.length) { A.avisa('No hay candidatos'); return; } const u=uno(l); s.pareja={nombre:`${u.nombre} ${u.fam}`, de:'tu pueblo', edad:u.edad}; A.animo(6); }
    else { const t=+quien, d=A.dip(t); if (A.hostil(0,t)) { A.avisa('Están en guerra contigo'); return; } if (A.res().oro<150) { A.avisa('La boda cuesta 150 de oro'); return; } A.res().oro-=150; s.pareja={nombre:`${uno(PILA)} de ${A.EQUIPOS[t].nombre}`, de:A.EQUIPOS[t].nombre, edad:18+A.azar(10)}; d.rel=Math.min(100,d.rel+40); }
    boda(); A.pregonar(`💍 ${s.rey.nombre} se casa con ${s.pareja.nombre}`); A.cronica(`💍 Boda real: ${s.rey.nombre} y ${s.pareja.nombre}.`);
  }
  function casarHijo(k, t) {
    const s=so(), h=s.hijos[k]; if (!h || h.edad<16 || h.casado) return;
    if (A.hostil(0,t)) { A.avisa('Están en guerra contigo'); return; }
    h.casado=A.EQUIPOS[t].nombre; A.dip(t).rel=Math.min(100,A.dip(t).rel+35); boda(); A.pregonar(`💍 ${h.nombre} une tu casa con ${h.casado}`); A.cronica(`💍 ${h.nombre} se casó en ${h.casado}.`);
  }
  function general(k) {
    const s=so(), h=s.hijos[k]; if (!h || h.edad<16 || h.general || h.casado) return; const c=A.castilloDe(0); if (!c) return; const [x,z]=A.sitio(c), [nombre,fam]=h.nombre.split(' ');
    const u=A.crearUnidad('espada',0,x+1.8,z+1.8,{nombre, fam, edad:Math.floor(h.edad), heroe:h.nombre}); u.max*=1.7; u.vida=u.max; h.general=true; A.avisa(`⚔️ ${h.nombre} dirige tus tropas`);
  }
  function favorecer(fam) {
    if (A.res().oro<80) { A.avisa('Favorecer cuesta 80 de oro'); return; } A.res().oro-=80;
    mios().filter(u=>u.fam===fam).forEach(u=>{ u.max*=1.08; u.vida=u.max; u.dice={texto:'¡Gracias!', t:3}; }); A.animo(3); A.avisa(`La familia ${fam} te lo agradece`);
  }
  function contenidoFamilia() {
    const s=so(); let h=`<h2>👨‍👩‍👧 Familia</h2><p>El juego está en pausa mientras ves esta ventana.</p><h3>👑 Casa real</h3><div class="t">${s.rey?`<b>${s.rey.nombre}</b>, ${Math.floor(s.rey.edad)} años`:'El trono está en disputa'}<br>${s.pareja?`💍 ${s.pareja.nombre} (de ${s.pareja.de})`:'Sin pareja'}</div>`;
    if (!s.pareja && s.rey) h+='<div class="rejilla">'+bt('boda:pueblo','<b>💍 Casarte en el pueblo</b><small>sube el ánimo</small>')+[1,2,3].filter(t=>A.eq(t).vivo).map(t=>bt('boda:'+t,`<b>💍 Casarte en ${A.EQUIPOS[t].nombre}</b><small>150 🪙 · mejora la relación</small>`,false,A.hostil(0,t))).join('')+'</div>';
    h+='<h3>Hijos</h3>'+(s.hijos.map((c,k)=>`<div class="t"><b>${c.nombre}</b>, ${Math.floor(c.edad)} años · ${A.rasgo(c.rasgo)}${c.casado?'<br>💍 En '+c.casado:''}${c.general?'<br>⚔️ General':''}<div class="rejilla">`+bt('heredar:'+k,'👑 Nombrar heredero',S().heredero===c.nombre)+(c.edad>=16&&!c.casado&&!c.general?bt('general:'+k,'⚔️ Hacer general')+[1,2,3].filter(t=>A.eq(t).vivo).map(t=>bt(`casarhijo:${k}:${t}`,`💍 Casar en ${A.EQUIPOS[t].nombre}`,false,A.hostil(0,t))).join(''):'')+'</div></div>').join('')||`<div class="t">${s.pareja?'Los hijos llegarán con el tiempo.':'Cásate para tener herederos.'}</div>`);
    const fams={}; mios().forEach(u=>(fams[u.fam]=fams[u.fam]||[]).push(u));
    h+='<h3>Familias del pueblo (favorecer: 80 🪙)</h3><div class="rejilla">'+Object.entries(fams).sort((a,b)=>b[1].length-a[1].length).map(([f,l])=>bt('favor:'+f,`<b>${f}</b><small>${l.length} ${l.length>1?"miembros":"miembro"} · ${l.slice(0,3).map(u=>u.nombre).join(', ')}</small>`)).join('')+'</div>';
    return h;
  }

  // ---------- objetos y reliquias ----------
  const OBJETOS={
    espada:{i:'🗡️', n:'Espada ancestral', nota:'+12% daño', b:{ataque:.12}, precio:350},
    escudo:{i:'🛡️', n:'Escudo del fundador', nota:'+10% defensa', b:{defensa:.1}, precio:300},
    cuerno:{i:'🌽', n:'Cuerno de la abundancia', nota:'+15% comida', b:{comida:.15}, precio:300},
    hacha:{i:'🪓', n:'Hacha de hierro fino', nota:'+15% madera', b:{madera:.15}, precio:250},
    pico:{i:'⛏️', n:'Pico del maestro', nota:'+15% piedra y hierro', b:{piedra:.15,hierro:.15}, precio:300},
    cofre:{i:'💰', n:'Sello mercantil', nota:'+20% oro', b:{oro:.2}, precio:400},
    libro:{i:'📖', n:'Libro de los sabios', nota:'+20% saber', b:{saber:.2}, precio:350},
    corona:{i:'👑', n:'Corona antigua', nota:'ánimo del pueblo sube solo', b:{}, precio:500}
  };
  const bono = k => (S()?.soc?.equipados||[]).reduce((v,id)=>v+(OBJETOS[id]?.b[k]||0),0);
  function hallar(motivo) {
    const s=so(), faltan=Object.keys(OBJETOS).filter(k=>!s.objetos.includes(k)); if (!faltan.length) return;
    const k=uno(faltan); s.objetos.push(k); A.pregonar(`🎒 ${motivo}: ${OBJETOS[k].n}`); A.cronica(`🎒 Se obtuvo ${OBJETOS[k].n}.`);
  }
  function equipar(k) { const s=so(), n=s.equipados.indexOf(k); if (n>=0) s.equipados.splice(n,1); else if (s.equipados.length>=3) A.avisa('Solo puedes usar 3 a la vez: quita uno'); else if (s.objetos.includes(k)) s.equipados.push(k); }
  function comprarObjeto(k) { const s=so(), o=OBJETOS[k]; if (s.objetos.includes(k)) return; if (!hayMercado()) { A.avisa('Construye un mercado'); return; } if (A.res().oro<o.precio) { A.avisa('Te falta oro'); return; } A.res().oro-=o.precio; s.objetos.push(k); }
  function contenidoObjetos() {
    const s=so(); const tarjeta=(k,a,pie,on,no)=>bt(`${a}:${k}`,`<b>${OBJETOS[k].i} ${OBJETOS[k].n}</b><small>${OBJETOS[k].nota}</small><small>${pie}</small>`,on,no);
    return `<h2>🎒 Objetos</h2><p>Puedes tener activos hasta 3 (${s.equipados.length}/3). El juego está en pausa.</p><h3>Tu tesoro</h3>`+(s.objetos.length?'<div class="rejilla">'+s.objetos.map(k=>tarjeta(k,'equipar',s.equipados.includes(k)?'✅ Activo (toca para quitar)':'Toca para activar',s.equipados.includes(k))).join('')+'</div>':'<div class="t">Aún no tienes objetos. Completa capítulos, caza, gana pueblos o compra en el mercado.</div>')
      +'<h3>En venta (pide mercado)</h3><div class="rejilla">'+Object.keys(OBJETOS).filter(k=>!s.objetos.includes(k)).map(k=>tarjeta(k,'obtener',OBJETOS[k].precio+' 🪙',false,!hayMercado()||A.res().oro<OBJETOS[k].precio)).join('')+'</div>';
  }
  function vidaFamiliar(paso) {
    const s=so(); s.hijos.forEach(h=>h.edad+=paso/20); hijos();
    if (s.equipados.includes('corona')) A.animo(0.03*paso);
    const n=S().pueblos.filter(p=>p.dueno===0).length; if (n>s.pueblosVistos) hallar('El pueblo te entrega una reliquia'); s.pueblosVistos=n;
  }

  // ---------- carta de sucesión ----------
  function pintarCarta() {
    const el=document.getElementById('sucesion'); if (!el) return;
    const d=S()?.soc?.disputa;
    const h=d ? `<b>👑 ¿Quién hereda el trono?</b> · ${Math.ceil(d.t)} s`+d.l.map((c,k)=>`<button data-a="heredero:${k}">${c.nombre}, ${c.edad} años<small>${A.rasgo(c.rasgo)}</small></button>`).join('') : '';
    if (h!==htmlCarta) { el.innerHTML=htmlCarta=h; el.style.display=h?'block':'none'; }
  }

  // ---------- pantalla "Reino" ----------
  const bt=(a,h,on,no)=>`<button data-a="${a}" class="${on?'on':''}${no?' no':''}">${h}</button>`;
  function contenido() {
    const s=so(), c=CAPITULOS[s.capitulo];
    const familias={}; mios().forEach(u=>familias[u.fam]=(familias[u.fam]||0)+1);
    let h=`<h2>👑 Tu reino</h2><p>El juego está en pausa mientras ves esta ventana.</p>`;
    h+=`<h3>📖 Campaña</h3>`+(c?`<div class="t"><b>${c.n}</b><br>${c.metas.map(m=>(m[1]()?'✅ ':'⬜ ')+m[0]).join('<br>')}<br><small>Premio: ${Object.entries(c.premio).map(([k,v])=>v+' '+k).join(', ')}</small></div>`:'<div class="t">✨ Completaste los cinco capítulos.</div>');
    h+=`<h3>👑 Dinastía</h3><div class="t">${s.rey?`Gobierna <b>${s.rey.nombre}</b>, ${Math.floor(s.rey.edad)} años · ${A.rasgo(s.rey.rasgo)}`:'El trono está en disputa'}${S().heredero?`<br>Heredero: ${S().heredero}`:''}</div>`;
    h+=`<h3>👨‍👩‍👧 Familias</h3><div class="t">${Object.entries(familias).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([f,n])=>`${f}: ${n}`).join(' · ')||'Sin familias todavía'}<br><small>Nacidos ${s.cuenta.nacidos} · muertos de viejos ${s.cuenta.muertes} · caídos en combate ${s.cuenta.caidos}</small></div>`;
    h+=`<h3>🍞 Suministros</h3><div class="t">Pan ${Math.floor(s.pan)} · Armas ${Math.floor(s.armas)}<br><small>Panadería: comida → pan (sube el ánimo). Herrería: hierro y madera → armas, necesarias para formar soldados.</small></div>`;
    h+=`<h3>⚖️ Mercado (precios que cambian · lotes de 50)</h3>`+(hayMercado()?'<div class="rejilla">'+Object.entries(RECURSOS).map(([k,v])=>bt('vende:'+k,`<b>Vender ${v.i}</b><small>+${precioVenta(k)} 🪙</small>`,false,A.res()[k]<50)+bt('compra:'+k,`<b>Comprar ${v.i}</b><small>-${Math.round(s.precios[k])} 🪙</small>`,false,A.res().oro<s.precios[k])).join('')+'</div>':'<div class="t">Construye un mercado.</div>');
    h+=`<h3>🕵️ Espionaje (120 🪙) y embargos</h3>${s.espia>0?`<p>Tus espías descansan ${Math.ceil(s.espia)} s</p>`:''}`+[1,2,3].filter(t=>A.eq(t).vivo).map(t=>`<div class="t"><b>${A.EQUIPOS[t].nombre}</b><div class="rejilla">${bt(`espia:robar:${t}`,'📜 Robar avance')}${bt(`espia:sabotaje:${t}`,'🔥 Sabotear')}${bt(`espia:intriga:${t}`,'🗣️ Sembrar intriga')}${bt(`embargo:${t}`,'⛔ '+(s.embargo[t]?'Quitar embargo':'Embargar'),s.embargo[t],!hayMercado())}</div></div>`).join('');
    h+=`<h3>🎭 Influencia cultural (cambiar: 250 🪙)</h3><div class="rejilla">`+Object.entries(CULTURAS_ARQ).map(([k,v])=>bt('adoptar:'+k,`<b>${v.i} ${v.n}</b><small>${v.nota}</small>`,S().estilo===k)).join('')+'</div>';
    h+=`<h3>📜 Historia</h3><div class="t">${s.reyes.map(r=>`Día ${r.desde}: reinado de ${r.nombre}`).join('<br>')}<br>★ Héroes ${s.cuenta.heroes} · 🕵️ misiones de espías ${s.cuenta.espias}</div>`;
    return h;
  }
  const resumen = () => { const s=S()?.soc; return s ? `${s.reyes.length} gobernantes · ${S().pueblos.filter(p=>p.dueno===0).length} pueblos · ${s.cuenta.heroes} héroes · ${s.cuenta.nacidos} nacidos · ${s.cuenta.caidos} caídos · capítulo ${s.capitulo}/5` : ''; };

  // ---------- botones ----------
  function boton(a, v, v2) {
    const s=so(); if (!s) return false;
    if (a==='heredero') { elegirHeredero(+v); return true; }
    if (a==='vende' && hayMercado()) { if (A.res()[v]>=50) { A.res()[v]-=50; A.res().oro+=precioVenta(v); s.precios[v]*=0.92; } return true; }
    if (a==='compra' && hayMercado()) { const p=Math.round(s.precios[v]); if (A.res().oro>=p) { A.res().oro-=p; A.res()[v]+=50; s.precios[v]*=1.09; } else A.avisa('Te falta oro'); return true; }
    if (a==='espia') { espiar(v, +v2); return true; }
    if (a==='embargo') { if (!hayMercado()) { A.avisa('Construye un mercado'); return true; } const t=+v; s.embargo[t]=!s.embargo[t]; if (s.embargo[t]) { S().dip[t].rel=Math.max(0,S().dip[t].rel-20); A.cronica(`⛔ Embargo contra ${A.EQUIPOS[t].nombre}.`); } return true; }
    if (a==='adoptar') { if (S().estilo===v) return true; if (A.res().oro<250) { A.avisa('Cambiar cuesta 250 de oro'); return true; } A.res().oro-=250; A.adoptar(v); return true; }
    if (a==='boda') { casarse(v); return true; }
    if (a==='casarhijo') { casarHijo(+v,+v2); return true; }
    if (a==='general') { general(+v); return true; }
    if (a==='heredar') { if (s.hijos[+v]) { S().heredero=s.hijos[+v].nombre; A.avisa(`👑 Heredero: ${S().heredero}`); } return true; }
    if (a==='favor') { favorecer(v); return true; }
    if (a==='equipar') { equipar(v); return true; }
    if (a==='obtener') { comprarObjeto(v); return true; }
    if (a==='replantar') { replantar(A.seleccion[0]); return true; }
    if (a==='puente') { puente(A.seleccion); return true; }
    return false;
  }

  function nuevaPartida() {
    S().soc=inicial(); fuegos=[]; rSeg=0;
    A.unidades.forEach(u=>censar(u));
    const casa=uno(APELLIDOS), u=lider(); coronar({nombre:(u?.nombre||uno(PILA)).split(' ')[0]+' '+casa, casa, edad:28+A.azar(10), rasgo:S().pueblo.lider.rasgo});
    poblarAnimales();
  }
  function cargarPartida() { if (!S().soc) { nuevaPartida(); return; } const d=inicial(); for (const k in d) if (S().soc[k]===undefined) S().soc[k]=d[k]; fuegos=[]; poblarAnimales(); }

  return {bono, hallar, contenidoFamilia, contenidoObjetos, tick, boton, animar, contenido, resumen, pintarCarta, nuevaPartida, cargarPartida, aplicarMapa, talar, caido, experiencia, censar, CAPITULOS,
    armas:()=>so()?.armas||0, gastarArma:()=>{ so().armas-=1; }, embargado:t=>!!so()?.embargo[t], coronar, muereRey, get animales(){return animales;}};
}
