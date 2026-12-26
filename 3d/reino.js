// ============================================================================
// REINO 3D — capa de gobierno: niveles y acciones de edificios, investigación,
// gobierno, influyentes, diplomacia, pueblos libres, religión, sucesos y barcos
// ============================================================================

const PREGUNTAS = false;   // sin sucesos ni peticiones emergentes por ahora

export const EDIFICIOS_EXTRA = {
  juzgado: {n:'Juzgado', i:'⚖️', modelo:'home_B', escala:1.25, vida:600, era:2, t:20, coste:{madera:120,piedra:80}, obreros:1, ayuda:'juicios y menos delitos'},
  puerto:  {n:'Puerto', i:'⚓', modelo:'market', vida:600, era:1, t:20, coste:{madera:140}, junta:true, junto:['agua'], entrena:['barco'], obreros:1, ayuda:'en la orilla · pide Navegación'}
};
export const UNIDADES_EXTRA = {
  explorador:{n:'Explorador', i:'🧭', vida:60, dano:4, alcance:1.1, vel:4.2, cad:1.2, t:8, vista:15, coste:{comida:50,oro:10}},
  barco:     {n:'Barco', i:'⛵', vida:200, dano:14, alcance:6, vel:2.6, cad:2, t:18, vista:12, coste:{madera:120,oro:20}}
};

export const RAMAS = [
  {n:'🌾 Economía', nodos:[
    ['riego','💧','Riego','+25% comida',{comida:.25}], ['sierras','🪚','Sierras','+30% madera',{madera:.3}], ['canteras','⛏️','Canteras','+30% piedra',{piedra:.3}],
    ['fundicion','🔥','Fundición','+30% hierro',{hierro:.3}], ['moneda','🪙','Moneda','+40% oro',{oro:.4}], ['abundancia','🌽','Abundancia','+20% de todo',{comida:.2,madera:.2,piedra:.2,hierro:.2,oro:.2}]]},
  {n:'⚔️ Guerra', nodos:[
    ['acero','🗡️','Acero templado','+15% daño',{ataque:.15}], ['escudos','🛡️','Escudos reforzados','-15% daño recibido',{defensa:.15}], ['instruccion','🥋','Instrucción','entrenan 35% más rápido',{recluta:.35}],
    ['arcos','🏹','Arcos largos','+alcance de arqueros y torres',{alcance:1.5}], ['herraduras','🐎','Herraduras','caballería 20% más veloz',{caballo:.2}], ['legiones','🦅','Legiones','+20% daño y +10 población',{ataque:.2,pob:10}]]},
  {n:'🤝 Sociedad', nodos:[
    ['medicina','🌿','Medicina','los heridos sanan solos',{cura:1.5}], ['leyes','📘','Leyes','+6 de ánimo',{animo:6}], ['escuelas','🏫','Escuelas','investigas 30% más rápido',{saber:.3}],
    ['hospitales','🏥','Hospitales','+12 de población',{pob:12}], ['festivales','🎪','Festivales','+6 de ánimo',{animo:6}], ['dorada','✨','Edad dorada','+10 ánimo y +10% producción',{animo:10,comida:.1,madera:.1,oro:.1}]]},
  {n:'🧭 Mundo', nodos:[
    ['cartografia','🗺️','Cartografía','ves más lejos',{vista:3}], ['navegacion','⛵','Navegación','permite puerto y barcos',{}], ['caminos','🛤️','Caminos','+15% velocidad',{marcha:.15}],
    ['embajadas','🕊️','Embajadas','regalos y pactos rinden más',{diplo:.5}], ['arquitectura','🏛️','Arquitectura','obras 35% más rápidas',{obra:.35}], ['astronomia','🔭','Astronomía','ves mucho más lejos',{vista:5}]]}
];
const NODOS = {}; RAMAS.forEach(r=>r.nodos.forEach((n,k)=>NODOS[n[0]]={id:n[0],i:n[1],n:n[2],ayuda:n[3],b:n[4],k,previo:k?r.nodos[k-1][0]:null}));

// Edificios que se abren estudiando en la Escuela: [id, ícono, nombre, ayuda, edificios, previo, era, coste]
export const DESBLOQUEOS = [
  {n:'⚔️ Defensa', nodos:[
    ['u_cuartel','⚔️','Milicia','abre el Cuartel',['cuartel'],null,1,{comida:100,madera:80}],
    ['u_torre','🗼','Vigilancia','abre Torre y Muralla',['torre','muralla'],'u_cuartel',1,{madera:80,piedra:80}],
    ['u_arqueria','🏹','Arquería','abre la Arquería',['arqueria'],'u_cuartel',2,{madera:180,comida:120}],
    ['u_herreria','⚒️','Forja','abre la Herrería',['herreria'],'u_cuartel',2,{madera:150,piedra:120}],
    ['u_establo','🐎','Caballería','abre el Establo',['establo'],'u_herreria',2,{comida:250,madera:150}],
    ['u_taller','🪨','Asedio','abre el Taller de asedio',['taller'],'u_establo',3,{madera:300,piedra:150}]]},
  {n:'🏘️ Vida del reino', nodos:[
    ['u_panaderia','🍞','Molienda','abre la Panadería',['panaderia'],null,1,{comida:100,madera:80}],
    ['u_taberna','🍺','Convivencia','abre la Taberna',['taberna'],null,1,{comida:80,madera:80}],
    ['u_mercado','🛒','Comercio','abre el Mercado',['mercado'],'u_panaderia',2,{madera:160,comida:80}],
    ['u_juzgado','⚖️','Justicia','abre el Juzgado',['juzgado'],'u_taberna',2,{madera:140,piedra:100}],
    ['u_iglesia','⛪','Fe','abre la Iglesia',['iglesia'],'u_juzgado',3,{piedra:200,oro:60}],
    ['u_maravilla','🏛️','Grandeza','abre la Maravilla',['maravilla'],'u_iglesia',3,{piedra:300,oro:150}]]},
  {n:'⛵ Agua', nodos:[
    ['u_puerto','⚓','Navegación','abre el Puerto',['puerto'],null,1,{comida:100,madera:150}]]}
];
const LLAVE = {};   // edificio -> avance que lo abre
DESBLOQUEOS.forEach(r=>r.nodos.forEach(n=>{ NODOS[n[0]]={id:n[0],i:n[1],n:n[2],ayuda:n[3],b:{},k:0,previo:n[5],era:n[6],coste:n[7],abre:n[4]}; n[4].forEach(t=>LLAVE[t]=n[0]); }));

export const GOBIERNOS = {
  'Monarquía':          {i:'👑', nota:'+10% daño · hereda el trono; el pueblo solo vota si se harta', b:{ataque:.1}, cada:6},
  'República':          {i:'🏛️', nota:'+20% oro y saber, -10% daño · elecciones cada 2 días', b:{oro:.2,saber:.2,ataque:-.1}, cada:2},
  'Consejo de ancianos':{i:'👥', nota:'+10 ánimo, -10% daño · juntas más seguidas', b:{animo:10,ataque:-.1}, cada:4},
  'Señorío militar':    {i:'🪖', nota:'+25% daño y entrena más rápido · -12 ánimo', b:{ataque:.25,recluta:.3,animo:-12}, cada:6},
  'Teocracia':          {i:'⛪', nota:'+8 ánimo y sanación, -15% saber · pide iglesia', b:{animo:8,cura:1,saber:-.15}, cada:4}
};
const IMPUESTOS = {Bajos:{i:'🕊️',oro:0.4,animo:8}, Normales:{i:'⚖️',oro:1,animo:0}, Altos:{i:'💸',oro:2,animo:-14}};
const RELIGIONES = {
  Sol:      {i:'☀️', nota:'+8% daño', b:{ataque:.08}},
  Bosque:   {i:'🌳', nota:'+10% comida y madera', b:{comida:.1,madera:.1}},
  Ancestros:{i:'🕯️', nota:'+8 de ánimo', b:{animo:8}}
};
const CULTURA_PUEBLO = ['Agricultores','Herreros','Navegantes','Mercaderes','Sabios','Guerreros'];
const POLITICAS = {Respetar:{i:'🤲', nota:'conservan su cultura: leales y tranquilos', meta:25, oro:1},
  Mezclar:{i:'🎎', nota:'se unen las familias: equilibrado, algo más de oro', meta:12, oro:1.1}, Imponer:{i:'📢', nota:'tus costumbres: más oro, más enojo', meta:-15, oro:1.5}};
export const INFLUYENTES = [
  {rol:'curandera', nombre:'Doña Remedios', n:'Curandera', i:'🌿', nota:'sana a tu gente y sube el ánimo', b:{animo:5,cura:.8}, pide:['hierbas y un techo nuevo',{madera:80}]},
  {rol:'mercader',  nombre:'Don Evaristo',  n:'Mercader mayor', i:'💰', nota:'+15% oro', b:{oro:.15}, pide:['que le bajes el peaje',{oro:70}]},
  {rol:'capitan',   nombre:'Capitán Rufo',  n:'Veterano de guerra', i:'🎖️', nota:'+10% daño', b:{ataque:.1}, pide:['mejores raciones para la tropa',{comida:140}]},
  {rol:'maestra',   nombre:'Maestra Yareli',n:'Maestra herrera', i:'⚒️', nota:'+20% hierro', b:{hierro:.2}, pide:['metal para su taller',{hierro:60}]}
];
const MISIONES = [
  ['Sube un edificio a nivel 2', (A)=>A.edificios.some(e=>e.equipo===0&&e.nivel>=2), {madera:120}],
  ['Investiga 3 avances', (A)=>A.S.tech.length>=3, {oro:100}],
  ['Comercia con un pueblo', (A)=>(A.S.cuenta.comercio||0)>0, {comida:150}],
  ['Suma 1 pueblo a tu reino', (A)=>A.S.pueblos.some(p=>p.dueno===0), {oro:120}],
  ['Construye un juzgado', (A)=>A.edificios.some(e=>e.equipo===0&&e.tipo==='juzgado'&&e.listo), {piedra:150}],
  ['Haz una alianza', (A)=>[1,2,3].some(t=>A.S.dip[t].estado==='alianza'), {oro:200}],
  ['Echa un barco al agua', (A)=>A.unidades.some(u=>u.equipo===0&&u.tipo==='barco'), {madera:200}],
  ['Gobierna 5 pueblos', (A)=>A.S.pueblos.filter(p=>p.dueno===0).length>=5, {oro:300,comida:300}],
  ['Gobierna 10 pueblos', (A)=>A.S.pueblos.filter(p=>p.dueno===0).length>=10, {oro:500,hierro:200}]
];
const NOMBRES_P = ['Robledal','Piedraverde','Valmora','Ribera Alta','Fuerteolmo','Las Palmas','Monteclaro','Almenar','Torrealba','Luzana','Belmonte','Salinas','Encinar','Arroyo Seco','Villa Cuervo','Puerto Sereno','Casa Grande','Dos Lagunas','Peña Blanca','El Mirador'];
const LIDERES = ['Aldo','Bruna','Ciro','Dalia','Elías','Frida','Gilda','Hugo','Iván','Jade','Lucio','Mara','Nilo','Olga','Teo','Vera','Zacarías','Noemí','Baltazar','Ofelia'];
// Sucesos: [texto, ¿es juicio?, [opción, costo/ganancia, ánimo], [opción, ...]]
const SUCESOS = [
  ['🔮 Acusan de brujería a una curandera.', true, ['Protegerla',{},-4,'curandera'], ['Juzgarla',{},4]],
  ['🗡️ Un asesino ronda de noche.', true, ['Pagar guardias',{oro:-40},8], ['Ignorarlo',{},-12]],
  ['💰 Atraparon a un ladrón en el mercado.', true, ['Multa',{oro:40},3], ['Perdón',{},6]],
  ['🕯️ Un profeta junta seguidores en la plaza.', false, ['Apoyarlo',{comida:-50},12], ['Vigilarlo',{},-4]],
  ['🐺 Los lobos atacan el ganado.', false, ['Organizar cacería',{comida:-30},8], ['Son rumores',{comida:-80},-6]],
  ['🪙 Hallaron oro en el río.', false, ['Para la corona',{oro:120},-8], ['Repartirlo',{oro:40},12]],
  ['🔥 Hubo un incendio en los graneros.', false, ['Reconstruir',{madera:-70},8], ['Que se arreglen',{comida:-60},-10]],
  ['🌧️ Vienen lluvias muy buenas.', false, ['Sembrar más',{comida:120},2], ['Celebrar',{comida:-30},10]]
];

import {PERSONALIDADES as PERS} from './mundo2.js?v=6';

export function crearReino(A) {
  const {THREE} = A;
  const S = () => A.S;
  let zonas = [], sala = '', rSeg = 0, ultimoSala = '';
  const tiene = id => S().tech.includes(id);
  const misPueblos = () => S().pueblos.filter(p=>p.dueno===0);

  // ---------- bonificaciones (investigación + gobierno + religión + influyentes) ----------
  function bono(equipo, k) {
    const s=S(); if (!s || !s.tech) return 0;
    if (equipo!==0) return 0;   // los bonos de cultura se suman aparte
    let v=0;
    for (const id of s.tech) v+=NODOS[id].b[k]||0;
    v+=GOBIERNOS[s.gob].b[k]||0;
    if (s.religion) v+=RELIGIONES[s.religion].b[k]||0;
    s.influ.forEach((f,n)=>{ if (f.leal>=70) v+=INFLUYENTES[n].b[k]||0; else if (f.leal<30 && k==='animo') v-=6; });
    if (k==='animo') v+=IMPUESTOS[s.imp].animo;
    return v;
  }
  const hostil = (a,b) => { if (a===b) return false; if (a!==0 && b!==0) return true; const d=S().dip[a||b]; return !d || d.estado==='guerra'; };

  // ---------- inicio ----------
  function estadoInicial(dif) {
    const tregua = {Tranquilo:2400, Normal:1500, Brutal:720}[dif];
    return {tech:[], inv:null, gob:'Monarquía', imp:'Normales', religion:null, cronica:[], cuenta:{}, misiones:0,
      influ:INFLUYENTES.map(()=>({leal:55})), pide:null, rPide:100, suceso:null, rSuceso:75, rFundar:150,
      dip:[null,...[1,2,3].map(()=>({rel:50, estado:'tregua', t:tregua, boda:false, cd:0}))], pueblos:[]};
  }
  function cronica(texto) { const s=S(); if (!s.cronica) return; s.cronica.unshift({d:A.diaActual(), texto}); s.cronica.length=Math.min(s.cronica.length,60); }

  // ---------- pueblos libres y sus zonas ----------
  function sitioPueblo() {
    const s=S();
    for (let k=0;k<600;k++) {
      const i=A.azar(A.TOTAL); if (A.tiles[i]!=='pasto' || A.ocupado.has(i) || A.reserva.has(i)) continue;
      const c=i%A.COLS, f=(i/A.COLS)|0; if (c<5||f<5||c>A.COLS-6||f>A.FILAS-6) continue;
      if (A.BASES.some(b=>A.dist(b,i)<17)) continue;
      if (s.pueblos.some(p=>A.dist(p.i,i)<(k<400?13:9))) continue;
      if (A.vecinos(i).filter(j=>A.tiles[j]==='pasto').length<5) continue;
      return i;
    }
    return -1;
  }
  function fundar(avisar) {
    const s=S(); if (s.pueblos.length>=18) return;
    const i=sitioPueblo(); if (i<0) return;
    const n=s.pueblos.length;
    const p={estilo:A.uno(['castellana','nordica','mexica','andalusi','oriental']), i, nombre:NOMBRES_P[n], lider:LIDERES[A.azar(LIDERES.length)], religion:A.uno(Object.keys(RELIGIONES)), cultura:A.uno(CULTURA_PUEBLO),
      nivel:1, def:40+A.azar(30), dueno:-1, rel:35+A.azar(25), leal:60, politica:null, reloj:0, cd:0};
    s.pueblos.push(p); dibujarPueblo(n);
    if (avisar) { A.pregonar(`Nace el pueblo de ${p.nombre}, lo guía ${p.lider}`); cronica(`🛖 Se fundó ${p.nombre} (${p.cultura}, fe ${p.religion}). Líder: ${p.lider}.`); }
  }
  const matNeutro = {};
  function colorZona(d) { return d<0 ? 0xf2ead8 : A.EQUIPOS[d].hex; }
  function dibujarPueblo(n) {
    const s=S(), p=s.pueblos[n]; let z=zonas[n];
    if (z) A.escena.remove(z.g);
    const [x,y]=A.pos(p.i), g=new THREE.Group(); g.position.set(x,0,y);
    const col=p.dueno<0?'yellow':A.EQUIPOS[p.dueno].color;
    const casa=(nombre,a,b,esc)=>{ const m=A.malla(nombre,esc); m.position.set(a,0,b); g.add(m); };
    casa(A.modelo(p.nivel>=3?'tavern':'home_A', col, p.estilo, p.nivel),0,0,p.nivel>=2?1.15:0.95);
    const anexos=A.vecinos(p.i).filter(j=>A.tiles[j]==='pasto'&&!A.ocupado.has(j));
    A.reserva.add(p.i);
    anexos.slice(0, p.nivel*2-1).forEach((j,k)=>{ const [a0,b0]=A.pos(j), a=a0+Math.sin(j*7.3)*0.45, b=b0+Math.cos(j*3.1)*0.45; A.reserva.add(j); casa(k===3?`well_${col}`:A.modelo(`home_${k%2?'B':'A'}`, col, p.estilo, p.nivel), a-x, b-y, 0.85); A.pintarCelda(j); });
    A.pintarCelda(p.i);
    const bandera=A.malla(`flag_${p.dueno<0?'yellow':A.EQUIPOS[p.dueno].color}`,1.8); bandera.position.set(0.9,0,0.8); g.add(bandera);
    const gente=[0,1].map(k=>{ const m=A.monigote('','aldeano', Math.max(0,p.dueno), n*2+k, p.estilo); m.o.position.set(k?-1.1:1.2, 0, k?0.9:1.2); m.a=k*3; g.add(m.o); m.acciones.Idle.play(); return m; });
    A.escena.add(g); zonas[n]={g, gente};
  }
  function dueno(n, equipo, como) {
    const s=S(), p=s.pueblos[n]; p.dueno=equipo; p.leal=equipo===0?(como==='paz'?70:45):60; p.def=40+p.nivel*20;
    p.politica = equipo===0 ? null : 'Respetar'; if (equipo===0 && como==='paz') p.politica='Respetar';
    p.rep = equipo===0 ? A.uno(LIDERES) : null;
    dibujarPueblo(n);
    const t = equipo===0 ? (como==='paz'?`🤝 ${p.nombre} se une a tu reino`:`🏴 Conquistaste ${p.nombre}`) : equipo<0 ? `🔥 ${p.nombre} se rebela y queda libre` : `⚑ ${A.EQUIPOS[equipo].nombre} toma ${p.nombre}`;
    cronica(t); if (equipo===0||como==='rebelion') A.pregonar(t); else A.avisa(t);
    if (equipo===0) A.festejar();
  }

  function crear() { zonas.forEach(z=>A.escena.remove(z.g)); zonas=[]; A.reserva.clear(); }
  function nuevaPartida() { crear(); for (let k=0;k<12;k++) fundar(false); influyentes(); cronica('📯 Comienza tu reinado. Hay pueblos libres esperando.'); }
  function cargarPartida() { crear(); S().pueblos.forEach((p,n)=>dibujarPueblo(n)); }
  function influyentes() {
    const c=A.castilloDe(0); if (!c) return; const [x,z]=A.sitio(c);
    INFLUYENTES.forEach((f,k)=>A.crearUnidad('noble',0, x-2+k*1.3, z-2.2, {rol:f.rol, nombre:f.nombre}));
  }

  // ---------- niveles y acciones de edificios ----------
  const costeNivel = e => { const d=A.EDIFICIOS[e.tipo], c={}; for (const [k,v] of Object.entries(d.coste)) c[k]=Math.round(v*0.9*e.nivel); c.piedra=(c.piedra||0)+30*e.nivel; return c; };
  function subirNivel(e) {
    e.nivel++; const antes=e.max; e.max*=1.35; e.vida+=e.max-antes; e.cupo=Math.min(maxObreros(e), e.cupo+1); A.vestir(e, true);
    if (e.equipo===0) { A.avisa(`${A.EDIFICIOS[e.tipo].n} subió a nivel ${e.nivel}`); A.sfx.listo(); }
  }
  const maxObreros = e => (A.EDIFICIOS[e.tipo].obreros||0) ? A.EDIFICIOS[e.tipo].obreros*A.modulos(e) + e.nivel-1 : 0;
  const ACCIONES = {
    castillo:  [['festival','🎪','Festival del reino',{comida:150,oro:50},180,'+12 de ánimo',()=>{ A.animo(12); A.festejar(); cronica('🎪 Hubo festival en la capital.'); }],
                ['explorar','🧭','Mandar exploradores',{},60,'destapa un pedazo del mapa',()=>A.revelar(A.azar(A.TOTAL),14)]],
    casa:      [['renta','🪙','Cobrar renta',{},60,'+oro, -3 ánimo',e=>{ S(); A.eq(0).res.oro+=25*e.nivel; A.animo(-3); }]],
    granja:    [['cosecha','🌾','Cosecha urgente',{},60,'+comida ya, -2 ánimo',e=>{ A.eq(0).res.comida+=50*e.nivel; A.animo(-2); }]],
    aserradero:[['turno','🪓','Turno doble (40 s)',{},90,'el doble de madera, -3 ánimo',e=>{ e.turbo=40; A.animo(-3); }]],
    mina:      [['turno','⛏️','Turno doble (40 s)',{},90,'el doble de material, -3 ánimo',e=>{ e.turbo=40; A.animo(-3); }]],
    cuartel:   [['maniobras','🥁','Maniobras',{comida:40},90,'tus tropas sanan y pegan más 60 s',()=>furia(60,true)]],
    arqueria:  [['maniobras','🎯','Práctica de tiro',{madera:40},90,'tus tropas pegan más 60 s',()=>furia(60)]],
    establo:   [['maniobras','🐎','Carrera de monturas',{comida:40},90,'tus tropas sanan y pegan más 60 s',()=>furia(60,true)]],
    herreria:  [['afilar','🗡️','Afilar armas',{hierro:30},120,'+daño 90 s',()=>furia(90)]],
    torre:     [['vigia','🔭','Vigilar el horizonte',{},60,'destapa lo que rodea la torre',e=>A.revelar(e.i,24)]],
    mercado:   [['vcomida','🌽','Vender 100 comida',{comida:100},5,'+55 oro',()=>A.eq(0).res.oro+=55], ['vmadera','🪵','Vender 100 madera',{madera:100},5,'+55 oro',()=>A.eq(0).res.oro+=55],
                ['chierro','⛓️','Comprar 50 hierro',{oro:60},5,'',()=>A.eq(0).res.hierro+=50], ['cpiedra','🪨','Comprar 80 piedra',{oro:50},5,'',()=>A.eq(0).res.piedra+=80]],
    iglesia:   [['bendecir','🙏','Bendecir al pueblo',{oro:40},90,'sana a todos, +4 ánimo',()=>{ A.unidades.filter(u=>u.equipo===0&&u.vida>0).forEach(u=>u.vida=u.max); A.animo(4); }]],
    taberna:   [['ronda','🍻','Ronda para todos',{comida:60},90,'+8 ánimo',()=>{ A.animo(8); A.festejar(); }]],
    taller:    [['reparar_maq','🔧','Revisar catapultas',{madera:60},60,'las deja como nuevas',()=>A.unidades.filter(u=>u.equipo===0&&u.tipo==='catapulta').forEach(u=>u.vida=u.max)]],
    juzgado:   [['audiencia','📜','Audiencia pública',{},90,'+5 ánimo y lealtad de pueblos',()=>{ A.animo(5); misPueblos().forEach(p=>p.leal=Math.min(100,p.leal+6)); }]],
    puerto:    [['pesca','🎣','Salir a pescar',{},45,'+60 comida',e=>A.eq(0).res.comida+=60*e.nivel]]
  };
  function furia(seg, sana) { S().furia=seg; if (sana) A.unidades.filter(u=>u.equipo===0&&A.esSoldado(u)).forEach(u=>u.vida=u.max); }
  const porReparar = e => ({madera:Math.max(5, Math.ceil((e.max-e.vida)/12))});

  function panelEdificio(e, parte) {
    let h='';
    if (parte==='editar') {
    h+=`<h3>Nivel ${e.nivel} de 5 ${'★'.repeat(e.nivel)}</h3>`;
    if (e.tipo!=='muralla' && e.nivel<5 && !e.cola.includes('nivel')) { const c=costeNivel(e); h+=A.boton('nivel','⬆️','Mejorar a nivel '+(e.nivel+1), A.costeTexto(c)+' · más resistencia, puestos y rendimiento', A.falta(c)?'Te falta '+A.falta(c): A.eq(0).era<Math.min(3,e.nivel)?'Requiere la era '+A.ERAS[Math.min(3,e.nivel)]:''); }
    if (e.vida<e.max-1) { const c=porReparar(e); h+=A.boton('reparar','🔧','Reparar',A.costeTexto(c), A.falta(c)?'Te falta '+A.falta(c):''); }
    } else {
    const l=ACCIONES[e.tipo]||[];
    if (l.length) h+='<h3>Acciones</h3>';
    for (const [id,i,n,coste,,nota] of l) { const esp=e.cds?.[id]||0; h+=A.boton('accion:'+id,i,n,(Object.keys(coste).length?A.costeTexto(coste)+' · ':'')+(esp>0?`listo en ${Math.ceil(esp)} s`:nota), esp>0?'Espera un momento':A.falta(coste)?'Te falta '+A.falta(coste):''); }
    }
    return h;
  }

  // ---------- investigación, gobierno, diplomacia ----------
  const hayEscuela = () => A.edificios.some(e=>e.equipo===0&&e.tipo==='escuela'&&e.listo);
  // qué avance falta para poder construir algo ('' si ya se puede)
  const falta_ = tipo => { if (S().libre || !LLAVE[tipo] || tiene(LLAVE[tipo])) return ''; return `Estúdialo en la Escuela: ${NODOS[LLAVE[tipo]].n}`; };
  const costeNodo = n => { if (n.coste) return n.coste; const k=n.k; const c={comida:60+k*70, oro:20+k*45}; if (k>=2) c.madera=50*k; if (k>=4) c.piedra=40*k; return c; };
  const porQueNodo = n => tiene(n.id)?'Ya lo tienes':!S().libre&&!hayEscuela()?'Primero construye la Escuela':S().inv?'Ya estás investigando algo':n.previo&&!tiene(n.previo)?'Primero: '+NODOS[n.previo].n:A.eq(0).era<(n.era||(n.k>=4?3:n.k>=2?2:1))?'Requiere la era '+A.ERAS[n.era||(n.k>=4?3:2)]+' (mejórala en el Ayuntamiento)':A.falta(costeNodo(n))?'Te falta '+A.falta(costeNodo(n)):'';
  const fuerza = t => A.unidades.filter(u=>u.equipo===t&&u.vida>0&&A.esSoldado(u)).length;
  function guerra(t, quien) { const d=S().dip[t]; if (d.estado==='guerra' || (quien && S().tiempo<(S().paz||0))) return; d.estado='guerra'; d.rel=Math.min(d.rel,20); const m=quien||`Declaraste la guerra a ${A.EQUIPOS[t].nombre}`; cronica('⚔️ '+m); A.pregonar(m); A.sfx.alarma(); }
  function diplomacia(acto, t) {
    const d=S().dip[t], R=A.eq(0).res, nom=A.EQUIPOS[t].nombre, mas=1+bono(0,'diplo');
    const paga=c=>{ if (A.falta(c)) { A.avisa('Te falta '+A.falta(c)); return false; } for (const k in c) R[k]-=c[k]; return true; };
    if (acto==='regalo' && paga({oro:80})) { d.rel=Math.min(100,d.rel+12*mas); cronica(`🎁 Enviaste un regalo a ${nom}.`); }
    if (acto==='tregua' && paga({comida:150})) { if (d.rel>=10||A.azar(2)) { d.estado='tregua'; d.t=420; d.rel=Math.min(100,d.rel+10); A.unidades.filter(u=>u.equipo===t||u.equipo===0).forEach(u=>{ u.obj=null; u.orden=null; u.camino=null; }); cronica(`🏳️ Tregua con ${nom}.`); A.avisa(`${nom} acepta la tregua`); } else A.avisa(`${nom} rechaza la tregua`); }
    if (acto==='alianza') { if (d.rel>=70 && d.estado!=='guerra') { d.estado='alianza'; cronica(`🤝 Alianza con ${nom}.`); A.pregonar(`Alianza con ${nom}`); } else A.avisa(`${nom} pide más confianza (70)`); }
    if (acto==='boda') { if (d.rel<60||d.estado==='guerra') A.avisa('Necesitan confianza de 60 y no estar en guerra'); else if (paga({oro:150,comida:200})) { d.boda=true; d.estado='alianza'; d.rel=95; S().heredero=A.uno(LIDERES); cronica(`💍 Boda con la casa de ${nom}: las familias se mezclan. Heredero: ${S().heredero}.`); A.pregonar(`¡Boda real con ${nom}!`); A.festejar(); } }
    if (acto==='tributo') { if (fuerza(0)>=Math.max(6,fuerza(t)*1.6)) { d.estado='tributario'; d.rel=30; cronica(`💰 ${nom} rinde tributo.`); A.pregonar(`${nom} te rinde tributo`); } else { d.rel=Math.max(0,d.rel-20); A.avisa(`${nom} se burla: necesitas un ejército mucho mayor`); } }
    if (acto==='guerra') guerra(t);
  }
  function ganar() {
    const vivos=[1,2,3].filter(t=>A.eq(t).vivo);
    if (vivos.length && vivos.every(t=>['alianza','tributario'].includes(S().dip[t].estado)) && misPueblos().length>=8) A.fin('🕊️ ¡Ganaste sin arrasar el mundo! Todos te siguen');
  }

  // ---------- botones ----------
  function boton(a, v, v2) {
    const s=S(), R=A.eq(0).res, sel=A.seleccion;
    const paga=c=>{ if (A.falta(c)) { A.avisa('Te falta '+A.falta(c)); return false; } for (const k in c) R[k]-=c[k]; return true; };
    if (a==='esc') { pestEscuela=v; pintar(true); return true; }
    if (a==='sala') { sala = sala===v?'':v; pintar(true); return true; }
    if (a==='nivel') { const e=sel[0], c=costeNivel(e); if (e.cola.length>=5) A.avisa('La fila está llena'); else if (paga(c)) e.cola.push('nivel'); return true; }
    if (a==='accion') { const e=sel[0], x=ACCIONES[e.tipo].find(x=>x[0]===v); if (paga(x[3])) { e.cds=e.cds||{}; e.cds[v]=x[4]; x[6](e); A.sfx.listo(); A.avisa(x[2]); } return true; }
    if (a==='reparar') { const e=sel[0]; if (paga(porReparar(e))) { e.vida=e.max; A.sfx.martillo(); } return true; }
    if (a==='inv') { const n=NODOS[v], no=porQueNodo(n); if (no) A.avisa(no); else if (paga(costeNodo(n))) { s.inv={id:v, t:0, dur:n.abre?20:25+n.k*15}; A.avisa('Investigando '+n.n); } pintar(true); return true; }
    if (a==='gob') { if (v===s.gob) return true; if (v==='Teocracia' && !A.edificios.some(e=>e.equipo===0&&e.tipo==='iglesia'&&e.listo)) A.avisa('Necesitas una iglesia'); else if (paga({oro:100})) { s.gob=v; A.animo(-6); misPueblos().forEach(p=>p.leal-=8); cronica(`🏛️ El reino ahora es ${v}, en la capital y en todos sus pueblos.`); A.pregonar('Nuevo gobierno: '+v); } pintar(true); return true; }
    if (a==='imp') { s.imp=v; cronica('💰 Impuestos: '+v); pintar(true); return true; }
    if (a==='fe') { if (!A.edificios.some(e=>e.equipo===0&&e.tipo==='iglesia'&&e.listo)) A.avisa('Construye una iglesia'); else if (paga({oro:60})) { s.religion=v; s.pueblos.forEach(p=>{ if (p.religion===v) p.rel=Math.min(100,p.rel+10); else if (p.dueno===0) p.leal-=8; }); cronica('🙏 La fe del reino: '+v); } pintar(true); return true; }
    if (a==='regalo_inf') { if (paga({oro:60})) { s.influ[+v].leal=Math.min(100,s.influ[+v].leal+14); cronica(`🎁 Regalo para ${INFLUYENTES[+v].nombre}.`); } pintar(true); return true; }
    if (a==='pide') { const k=s.pide?.k; if (k!==undefined) { const f=INFLUYENTES[k]; if (v==='si') { if (!paga(f.pide[1])) return true; s.influ[k].leal=Math.min(100,s.influ[k].leal+18); } else s.influ[k].leal=Math.max(0,s.influ[k].leal-18); s.pide=null; } return true; }
    if (a==='suceso') { const su=s.suceso; if (su) { const [txt,juicio,...ops]=SUCESOS[su.k], [n,res,an,extra]=ops[+v];
      if (Object.entries(res).some(([r,x])=>x<0&&R[r]<-x)) { A.avisa('No alcanza'); return true; }
      for (const [r,x] of Object.entries(res)) R[r]+=x;
      A.animo(an + (juicio&&hayJuzgado()?4:0)); if (extra==='curandera') s.influ[0].leal=Math.min(100,s.influ[0].leal+15);
      cronica(`${txt} → ${n}`); s.suceso=null; } return true; }
    if (a==='dip') { diplomacia(v, +v2); pintar(true); return true; }
    if (a==='ver') { const p=s.pueblos[+v]; sala=''; pintar(true); A.irA(p.i); A.seleccionar([{pueblo:+v}]); return true; }
    if (a==='pol') { const p=s.pueblos[sel[0].pueblo]; p.politica=v; cronica(`${POLITICAS[v].i} En ${p.nombre}: ${v.toLowerCase()} su cultura.`); return true; }
    if (a==='pueblo_acto') {
      const n=sel[0].pueblo, p=s.pueblos[n], mas=1+bono(0,'diplo');
      if (v==='comercio' && paga({comida:60})) { R.oro+=40+p.nivel*10; p.rel=Math.min(100,p.rel+6*mas); p.cd=30; s.cuenta.comercio=(s.cuenta.comercio||0)+1; cronica(`🛒 Comercio con ${p.nombre}.`); }
      if (v==='regalo' && paga({oro:60})) p.rel=Math.min(100,p.rel+15*mas);
      if (v==='unir') { if (p.rel>=80) dueno(n,0,'paz'); else A.avisa(`${p.lider} pide confianza de 80`); }
      if (v==='boda') { if (p.rel<55) A.avisa('Necesitan confianza de 55'); else if (paga({oro:120})) { cronica(`💍 Unión de familias con ${p.nombre}.`); dueno(n,0,'paz'); p.politica='Mezclar'; } }
      if (v==='tributo') { if (fuerza(0)>=4+p.nivel*3) { p.tributo=true; p.rel=Math.max(0,p.rel-15); cronica(`💰 ${p.nombre} paga tributo.`); A.avisa(`${p.nombre} acepta pagar tributo`); } else { p.rel=Math.max(0,p.rel-10); A.avisa('Tu ejército no los impresiona'); } }
      if (v==='conquistar') { const l=A.unidades.filter(u=>u.equipo===0&&u.vida>0&&A.esSoldado(u)); if (!l.length) A.avisa('No tienes soldados'); else { const [x,z]=A.pos(p.i); l.forEach(u=>{ u.orden={tipo:'atacar', x, z:z+2}; u.camino=null; u.guardia=null; u.patrulla=false; }); p.tributo=false; p.rel=0; A.avisa(`${l.length} soldados marchan a ${p.nombre}`); A.sfx.alarma(); } }
      return true;
    }
    return false;
  }
  const hayJuzgado = () => A.edificios.some(e=>e.equipo===0&&e.tipo==='juzgado'&&e.listo);

  // ---------- paneles ----------
  // tarjetas de los reinos rivales para el cajón de Diplomacia
  function diplomaciaDe(t) { const s=S(), d=s.dip[t], c='#'+A.EQUIPOS[t].hex.toString(16).padStart(6,'0'), v=A.eq(t).vivo;
    return `<div class="t carta" style="border-left-color:${c}"><div class="cab"><i>⚑</i><div><b>${A.EQUIPOS[t].nombre}</b><small>${!v?'derrotado':d.estado.toUpperCase()+' · confianza '+Math.round(d.rel)}</small></div></div><div class="barra"><b style="width:${d.rel}%"></b></div><small>Su ejército ${fuerza(t)} · el tuyo ${fuerza(0)}</small>`
      +(v?'<div class="seis">'+[['regalo','🎁','Regalo'],['tregua','🏳️','Tregua'],['alianza','🤝','Alianza'],['boda','💍','Boda'],['tributo','💰','Tributo'],['guerra','⚔️','Guerra']].map(([k,i,n])=>`<button data-a="dip:${k}:${t}">${i}<small>${n}</small></button>`).join('')+'</div>':'')+'</div>'; }
  function menuArriba() { const s=S(); return `<div class="fila">`+[['reino','👑','Reino'],['familia','👨‍👩‍👧','Familia'],['objetos','🎒','Objetos'],['gobierno','🏛️','Gobierno'],['ciencia','🏫','Escuela'],['mundo','🤝','Mundo'],['cronica','📜','Crónica']].map(([k,i,n])=>`<button data-a="sala:${k}">${i}<small>${n}</small></button>`).join('')+'</div>'+(s.inv?`<div class="t">🔬 ${NODOS[s.inv.id].n}<div class="barra"><b style="width:${s.inv.t/s.inv.dur*100}%"></b></div></div>`:''); }
  function panelPuebloLibre(n) {
    const p=S().pueblos[n]; if (!p) return '';
    let h=`<div class="t"><b>🛖 ${p.nombre}</b> · nivel ${p.nivel}<br>${p.dueno<0?'Pueblo libre':p.dueno===0?'Parte de tu reino':'De '+A.EQUIPOS[p.dueno].nombre}<br>👤 ${p.dueno===0?'Representante: '+p.rep:'Líder: '+p.lider}<br>🎭 ${p.cultura} · 🙏 ${p.religion}<br>`
      +(p.dueno===0?`Lealtad<div class="barra"><b style="width:${p.leal}%"></b></div>`:`Confianza ${Math.round(p.rel)}<div class="barra"><b style="width:${p.rel}%"></b></div>`)+`🛡️ Defensa ${Math.round(p.def)}${p.tributo?'<br>💰 Te paga tributo':''}</div>`;
    if (p.dueno===0) h+=`<div class="t">Gobierno: <b>${S().gob}</b>, impuestos ${S().imp} (las mismas leyes en todo el reino)</div><h3>Su cultura</h3>`+Object.entries(POLITICAS).map(([k,v])=>A.boton('pol:'+k,v.i,k,v.nota,'',p.politica===k)).join('');
    else { if (p.dueno<0) h+=A.boton('pueblo_acto:comercio','🛒','Comerciar','60 🌽 por oro, sube confianza', p.cd>0?`Vuelve en ${Math.ceil(p.cd)} s`:'')+A.boton('pueblo_acto:regalo','🎁','Enviar regalo','60 🪙')+A.boton('pueblo_acto:unir','🤝','Invitar a unirse','confianza 80')+A.boton('pueblo_acto:boda','💍','Unir familias','confianza 55 · 120 🪙')+A.boton('pueblo_acto:tributo','💰','Exigir tributo',`pide ${4+p.nivel*3} soldados`, p.tributo?'Ya paga':'');
      h+=A.boton('pueblo_acto:conquistar','⚔️','Conquistar','manda a tu ejército'); }
    return h+A.boton('soltar','↩️','Volver','');
  }
  const bt = (a,texto,activo,no) => `<button data-a="${a}" class="${activo?'on':''}${no?' no':''}" data-porque="${no||''}">${texto}</button>`;
  let pestEscuela='edificios';
  const sabido = n => tiene(n.id) || (S().libre && n.abre);
  const eraDe = n => n.era||(n.k>=4?3:n.k>=2?2:1);
  const todos = () => [...DESBLOQUEOS, ...RAMAS].flatMap(x=>x.nodos.map(n=>NODOS[n[0]]));
  // lo que ya se puede estudiar (sin contar el precio)
  const listos = () => todos().filter(n=>!sabido(n) && (!n.previo||tiene(n.previo)) && A.eq(0).era>=eraDe(n));
  const disponibles = () => (S().libre||hayEscuela()) ? listos().filter(n=>!A.falta(costeNodo(n))) : [];
  const AW=164, AH=86, GX=38, GY=12;
  // columnas = qué tan lejos está en la cadena; los hermanos se abren hacia abajo
  function arbol(grupos) {
    let h='';
    for (const g of grupos) {
      const nodos=g.nodos.map(n=>NODOS[n[0]]), hijos=id=>nodos.filter(n=>n.previo===id), sitio={}; let fila=0, ancho=1;
      const poner=(n,col)=>{ sitio[n.id]=[col,fila]; ancho=Math.max(ancho,col+1); hijos(n.id).forEach((x,k)=>{ if (k) fila++; poner(x,col+1); }); };
      nodos.filter(n=>!n.previo).forEach((n,k)=>{ if (k) fila++; poner(n,0); });
      const W=ancho*AW+(ancho-1)*GX, H=(fila+1)*AH+fila*GY;
      const lineas=nodos.filter(n=>n.previo).map(n=>{ const [c,f]=sitio[n.id], [pc,pf]=sitio[n.previo], x1=pc*(AW+GX)+AW, y1=pf*(AH+GY)+AH/2, x2=c*(AW+GX), y2=f*(AH+GY)+AH/2, m=x2-GX/2, v=sabido(NODOS[n.previo])?'viva':'';
        return `<path class="${v}" d="M${x1} ${y1}H${m}V${y2}H${x2-7}"/><path class="punta ${v}" d="M${x2-8} ${y2-5}L${x2} ${y2}L${x2-8} ${y2+5}Z"/>`; }).join('');
      const cajas=nodos.map(n=>{ const [c,f]=sitio[n.id], ok=sabido(n), curso=S().inv?.id===n.id, no=ok||curso?'':porQueNodo(n);
        const abierto=listos().includes(n), clase=ok?'hecho':curso?'curso':!abierto?'cerrado':no?'caro':'ya';
        const pie=ok?'✅ Aprendido':curso?'⏳ Estudiando…':!abierto?(n.previo&&!tiene(n.previo)?'🔒 pide '+NODOS[n.previo].n:'🔒 era '+A.ERAS[eraDe(n)]):A.costeTexto(costeNodo(n));
        return `<button class="nodo ${clase}" style="left:${c*(AW+GX)}px;top:${f*(AH+GY)}px" data-a="inv:${n.id}"${no?` data-porque="${no}"`:''}><b>${n.i} ${n.n}</b><small>${n.ayuda}</small><small class="pie">${pie}</small></button>`; }).join('');
      h+=`<h3>${g.n}</h3><div class="arbol"><div style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${lineas}</svg>${cajas}</div></div>`;
    }
    return h;
  }
  function escuela() {
    const s=S(), hay=s.libre||hayEscuela(), ya=hay&&!s.inv?listos():[], caro=n=>A.falta(costeNodo(n));
    let h=`<h2>🏫 Escuela del reino</h2>`;
    if (!hay) h+='<div class="t">Construye la <b>Escuela</b> (con 14 habitantes) para estudiar.</div>';
    else if (s.inv) { const n=NODOS[s.inv.id]; h+=`<div class="t ahora">⏳ Estudiando <b>${n.i} ${n.n}</b>: faltan ${Math.ceil(s.inv.dur-s.inv.t)} s (cierra la ventana para que avance)<div class="barra"><b style="width:${s.inv.t/s.inv.dur*100}%"></b></div></div>`; }
    else if (ya.length) h+=`<div class="ahora"><b>Puedes estudiar ahora</b><div class="chips">${ya.sort((a,b)=>(caro(a)?1:0)-(caro(b)?1:0)).map(n=>`<button class="chip ${caro(n)?'caro':'ya'}" data-a="inv:${n.id}"><b>${n.i} ${n.n}</b><small>${caro(n)?'te falta '+caro(n):n.ayuda}</small></button>`).join('')}</div></div>`;
    h+=`<div class="pestanas">${[['edificios','🏗️ Abrir edificios'],['mejoras','⭐ Mejoras']].map(([k,n])=>`<button data-a="esc:${k}" class="${pestEscuela===k?'on':''}">${n}</button>`).join('')}</div>`;
    return h+'<p class="pista">Se lee de izquierda a derecha: cada avance abre el siguiente ➜</p>'+arbol(pestEscuela==='edificios'?DESBLOQUEOS:RAMAS);
  }
  function contenido() {
    const s=S();
    if (sala==='reino') return A.contenidoReino();
    if (sala==='familia') return A.contenidoFamilia();
    if (sala==='objetos') return A.contenidoObjetos();
    if (sala==='ciencia') return escuela();
    if (sala==='gobierno') return `<h2>🏛️ Gobierno del reino</h2><h3>Forma de gobierno (cambiar: 100 🪙)</h3><div class="rejilla">`+Object.entries(GOBIERNOS).map(([k,v])=>bt('gob:'+k,`<b>${v.i} ${k}</b><small>${v.nota}</small>`,s.gob===k)).join('')+`</div>${s.heredero?`<p>👶 Heredero: <b>${s.heredero}</b></p>`:''}<h3>Impuestos</h3><div class="rejilla">`
      +Object.entries(IMPUESTOS).map(([k,v])=>bt('imp:'+k,`<b>${v.i} ${k}</b><small>oro x${v.oro} · ánimo ${v.animo>0?'+':''}${v.animo}</small>`,s.imp===k)).join('')+`</div><h3>Religión (60 🪙, pide iglesia)</h3><div class="rejilla">`
      +Object.entries(RELIGIONES).map(([k,v])=>bt('fe:'+k,`<b>${v.i} ${k}</b><small>${v.nota}</small>`,s.religion===k)).join('')+`</div><h3>Personas influyentes (regalo: 60 🪙)</h3><div class="rejilla">`
      +INFLUYENTES.map((f,k)=>{ const l=s.influ[k].leal; return bt('regalo_inf:'+k,`<b>${f.i} ${f.nombre}</b><small>${f.n}: ${f.nota}</small><small>Lealtad ${Math.round(l)} · ${l>=70?'te apoya':l<30?'conspira en tu contra':'observa'}</small><span class="barra"><b style="width:${l}%"></b></span>`); }).join('')+'</div>';
    if (sala==='mundo') return `<h2>🤝 Reinos y pueblos</h2><h3>Reinos rivales</h3>`+[1,2,3].map(t=>{ const d=s.dip[t], v=A.eq(t).vivo; return `<div class="t"><b style="color:#${A.EQUIPOS[t].hex.toString(16).padStart(6,'0')}">⚑ ${A.EQUIPOS[t].nombre}</b> · ${!v?'derrotado':d.estado.toUpperCase()+(d.estado==='tregua'?` (${Math.ceil(d.t)} s)`:'')}${d.boda?' · 💍':''}<br><small>${PERS[A.eq(t).perso]?PERS[A.eq(t).perso].i+' '+PERS[A.eq(t).perso].n+': '+PERS[A.eq(t).perso].nota+'<br>':''}Confianza ${Math.round(d.rel)} · ejército ${fuerza(t)} (el tuyo ${fuerza(0)}) · pueblos ${s.pueblos.filter(p=>p.dueno===t).length}</small>${v?'<div class="rejilla">'+[['regalo','🎁 Regalo (80 🪙)'],['tregua','🏳️ Tregua (150 🌽)'],['alianza','🤝 Alianza'],['boda','💍 Boda real'],['tributo','💰 Exigir tributo'],['guerra','⚔️ Guerra']].map(([k,n])=>bt(`dip:${k}:${t}`,n)).join('')+'</div>':''}</div>`; }).join('')
      +`<h3>Pueblos (${misPueblos().length} tuyos de ${s.pueblos.length})</h3><div class="rejilla">`+s.pueblos.map((p,n)=>bt('ver:'+n,`<b>${p.nombre}</b><small>${p.dueno<0?'libre · confianza '+Math.round(p.rel):p.dueno===0?'tuyo · lealtad '+Math.round(p.leal):A.EQUIPOS[p.dueno].nombre}</small><small>${p.cultura} · ${p.religion} · nivel ${p.nivel}</small>`)).join('')+'</div>';
    if (sala==='cronica') return `<h2>📜 Crónica del reino</h2><h3>Misiones</h3>`+MISIONES.map(([n,,pr],k)=>`<div class="t">${k<s.misiones?'✅':k===s.misiones?'👉':'🔒'} ${n}<br><small>Premio: ${A.costeTexto(pr)}</small></div>`).join('')+'<h3>Noticias</h3>'+s.cronica.map(c=>`<div class="t"><small>Día ${c.d}</small><br>${c.texto}</div>`).join('');
    return '';
  }
  function pintar(fuerzaPintar) {
    const el=document.getElementById('sala');
    if (!sala) { el.style.display='none'; ultimoSala=''; return; }
    const h=`<div class="caja"><button data-a="sala:${sala}" class="cerrar">✖ Cerrar y seguir</button>${contenido()}</div>`;
    if (h!==ultimoSala || fuerzaPintar) { const y=el.firstElementChild?.scrollTop||0, xs=[...el.querySelectorAll('.arbol')].map(a=>a.scrollLeft); el.innerHTML=ultimoSala=h; el.firstElementChild.scrollTop=y; el.querySelectorAll('.arbol').forEach((a,k)=>a.scrollLeft=xs[k]||0); }
    el.style.display='flex';
  }
  function tarjeta() {
    const s=S(); let h='';
    if (s.suceso) { const [txt,juicio,...ops]=SUCESOS[s.suceso.k]; h=`<b>${juicio&&hayJuzgado()?'⚖️ Juicio':'📯 Suceso'}</b> · ${Math.ceil(s.suceso.t)} s<br>${txt}`+ops.map(([n,res,an],k)=>A.boton('suceso:'+k,'▫️',n,Object.entries(res).map(([r,x])=>(x>0?'+':'')+x+' '+A.ICO[r]).join(' ')+` · ánimo ${an>0?'+':''}${an}`)).join(''); }
    else if (s.pide) { const f=INFLUYENTES[s.pide.k]; h=`<b>${f.i} ${f.nombre}</b> · ${Math.ceil(s.pide.t)} s<br>Pide ${f.pide[0]}.`+A.boton('pide:si','✅','Conceder',A.costeTexto(f.pide[1]))+A.boton('pide:no','❌','Negar','pierdes su lealtad'); }
    return h;
  }

  // ---------- el tiempo pasa ----------
  function tick(dt) {
    const s=S();
    if (s.furia>0) s.furia-=dt;
    for (const e of A.edificios) { if (e.turbo>0) e.turbo-=dt; if (e.cds) for (const k in e.cds) if (e.cds[k]>0) e.cds[k]-=dt; }
    if (s.inv) { s.inv.t+=dt*(1+bono(0,'saber')); if (s.inv.t>=s.inv.dur) { const n=NODOS[s.inv.id]; s.tech.push(s.inv.id); s.inv=null; cronica(`🔬 Se descubrió ${n.n}.`); A.avisa(`🔬 ${n.n}: ${n.ayuda}`); A.sfx.listo(); } }
    for (const p of s.pueblos) if (p.cd>0) p.cd-=dt;
    for (let t=1;t<4;t++) { const d=s.dip[t]; if (d.estado==='tregua') { d.t-=dt; if (d.t<=0) { d.estado='paz'; cronica(`⌛ Terminó la tregua con ${A.EQUIPOS[t].nombre}.`); A.avisa(`Terminó la tregua con ${A.EQUIPOS[t].nombre}`); } } }
    if (!PREGUNTAS) { s.suceso=null; s.pide=null; s.rSuceso=60; s.rPide=60; }
    s.rSuceso-=dt; if (s.rSuceso<=0 && !s.suceso) { s.rSuceso=(hayJuzgado()?110:80); s.suceso={k:A.azar(SUCESOS.length), t:40}; A.sfx.listo(); }
    if (s.suceso) { s.suceso.t-=dt; if (s.suceso.t<=0) { cronica(`${SUCESOS[s.suceso.k][0]} Nadie atendió.`); A.animo(-4); s.suceso=null; } }
    s.rPide-=dt; if (s.rPide<=0 && !s.pide) { s.rPide=120; s.pide={k:A.azar(INFLUYENTES.length), t:45}; }
    if (s.pide) { s.pide.t-=dt; if (s.pide.t<=0) { s.influ[s.pide.k].leal=Math.max(0,s.influ[s.pide.k].leal-10); s.pide=null; } }
    s.rFundar-=dt; if (s.rFundar<=0) { s.rFundar=170; fundar(true); }
    rSeg+=dt; if (rSeg<1) return; rSeg=0;
    // rivales: confianza, declaraciones de guerra, tributos
    for (let t=1;t<4;t++) { const d=s.dip[t]; if (!A.eq(t).vivo) continue;
      if (d.estado==='paz') { d.rel=Math.max(0,d.rel-0.04); if (d.rel<30 || Math.random()<0.0006) guerra(t, `${A.EQUIPOS[t].nombre} te declara la guerra`); }
      if (d.estado==='alianza') { d.rel=Math.min(100,d.rel+0.02); if (Math.random()<0.02) A.eq(0).res.oro+=10; }
      if (d.estado==='tributario') { A.eq(0).res.oro+=0.6; A.eq(0).res.comida+=1; if (fuerza(0)<fuerza(t)*0.7) guerra(t, `${A.EQUIPOS[t].nombre} se rebela y deja de pagar`); }
    }
    // impuestos de las casas
    A.eq(0).res.oro += A.edificios.filter(e=>e.equipo===0&&e.tipo==='casa'&&e.listo).reduce((n,e)=>n+e.nivel*A.modulos(e),0)*0.06*IMPUESTOS[s.imp].oro;
    s.pueblos.forEach((p,n)=>{
      const [x,z]=A.pos(p.i);
      // asedio: soldados dentro de la zona
      const cerca=A.unidades.filter(u=>u.vida>0&&!u.dentro&&A.esSoldado(u)&&Math.hypot(u.x-x,u.z-z)<5.5&&u.orden?.tipo!=='ir');
      const invasor=cerca.find(u=>u.equipo!==p.dueno && (p.dueno<0 ? (u.equipo!==0 || p.rel<=5) : A.hostilEq(u.equipo,p.dueno)));
      if (invasor) { const q=cerca.filter(u=>u.equipo===invasor.equipo); p.def-=q.length*0.9; A.golpearZona(p, q); if (p.def<=0) dueno(n, invasor.equipo, 'guerra'); }
      else p.def=Math.min(40+p.nivel*20, p.def+0.6);
      // crecimiento
      p.reloj++; if (p.reloj>260 && p.nivel<3) { p.reloj=0; p.nivel++; dibujarPueblo(n); cronica(`🏘️ ${p.nombre} creció a nivel ${p.nivel}.`); }
      if (p.dueno<0) { if (p.tributo) A.eq(0).res.oro+=p.nivel*0.25; if (p.religion===s.religion && p.rel<60) p.rel+=0.03; return; }
      if (p.dueno===0) {
        const pol=POLITICAS[p.politica||'Respetar'], law=IMPUESTOS[s.imp];
        A.eq(0).res.comida+=p.nivel*0.6; A.eq(0).res.madera+=p.nivel*0.4; A.eq(0).res.oro+=p.nivel*0.25*pol.oro*law.oro;
        const meta=30+s.apoyoRef*0.4+pol.meta+law.animo+(hayJuzgado()?8:0)+(p.religion===s.religion?8:0)+(cerca.some(u=>u.equipo===0)?10:0);
        p.leal+=Math.sign(meta-p.leal)*0.35;
        if (p.leal<18) { p.rel=15; dueno(n,-1,'rebelion'); }
      }
    });
    // los rivales también crecen en pueblos
    if (Math.random()<0.012) { const t=1+A.azar(3), c=A.castilloDe(t); if (c) { let m=-1,d=60; s.pueblos.forEach((p,n)=>{ const k=A.dist(p.i,c.i); if (p.dueno<0&&k<d) { d=k; m=n; } }); if (m>=0) dueno(m,t,'guerra'); } }
    // misiones
    const mi=MISIONES[s.misiones]; if (mi && mi[1](A)) { for (const [k,v] of Object.entries(mi[2])) A.eq(0).res[k]+=v; s.misiones++; cronica(`🏅 Misión cumplida: ${mi[0]}.`); A.avisa(`🏅 Misión cumplida: ${mi[0]}`); A.sfx.listo(); }
    ganar();
  }
  // gente de los pueblos: se mueve solo la que está a la vista
  function animarPueblos(dt, t) {
    zonas.forEach((z,n)=>{ const p=S().pueblos[n]; const [x,y]=A.pos(p.i), ver=A.visto(p.i); z.g.visible=!!ver;
      if (!ver || Math.hypot(x-A.vista.x,y-A.vista.z)>40) return;
      z.gente.forEach((m,k)=>{ const a=t*0.25+m.a+n, r=1.5+k*0.4, anda=(a%6.28)<4; m.o.visible=!A.esNoche(); if (anda) { m.o.position.set(Math.cos(a)*r,0,Math.sin(a)*r); m.o.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a)); }
        const q=anda?'Walking_A':'Idle'; if (m.q!==q) { m.acciones[m.q||'Idle'].fadeOut(0.2); m.acciones[q].reset().fadeIn(0.2).play(); m.q=q; } m.mixer.update(dt); }); });
  }
  function tocado(px,py) {
    const s=S();
    for (const alto of [0.8,0]) { const pt=A.enSuelo(px,py,alto); if (!pt) continue; const n=s.pueblos.findIndex(p=>{ const [x,z]=A.pos(p.i); return A.visto(p.i) && Math.hypot(pt[0]-x,pt[1]-z)<2.2; }); if (n>=0) return {pueblo:n}; }
    return null;
  }
  function capa(c2, proyectar) {
    c2.font='700 12px system-ui'; c2.lineWidth=3; c2.strokeStyle='#000b';
    S().pueblos.forEach(p=>{ if (!A.visto(p.i)) return; const [x,z]=A.pos(p.i), [a,b,ok]=proyectar(x,2.4,z); if (!ok) return; const t=`${p.nombre} ${'★'.repeat(p.nivel)}`; c2.strokeText(t,a,b); c2.fillStyle=p.dueno<0?'#fff':'#'+A.EQUIPOS[p.dueno].hex.toString(16).padStart(6,'0'); c2.fillText(t,a,b); });
    A.edificios.forEach(e=>{ if (e.nivel<2 || !A.visto(e.i)) return; const [x,z]=A.sitio(e), [a,b,ok]=proyectar(x,0.15,z+1); if (!ok) return; c2.strokeText('★'.repeat(e.nivel),a,b); c2.fillStyle='#ffd23f'; c2.fillText('★'.repeat(e.nivel),a,b); });
  }
  function mini(mc,kx,kz) { S().pueblos.forEach(p=>{ if (!A.visto(p.i)) return; const [x,z]=A.pos(p.i); mc.strokeStyle=p.dueno<0?'#fff':'#'+A.EQUIPOS[p.dueno].hex.toString(16).padStart(6,'0'); mc.lineWidth=2; mc.beginPath(); mc.arc(x*kx,z*kz,5,0,7); mc.stroke(); }); }

  function regalarAvance() { const n=Object.values(NODOS).find(n=>!n.abre&&!tiene(n.id) && (!n.previo||tiene(n.previo))); if (!n) return ''; S().tech.push(n.id); return n.n; }
  return {falta:falta_, regalarAvance, bono, hostil, estadoInicial, nuevaPartida, cargarPartida, crear, tick, boton, panelEdificio, panelPuebloLibre, menuArriba, tarjeta, pintar, capa, mini, tocado, animarPueblos,
    subirNivel, maxObreros, disponibles, estudiando:()=>S().inv, cronica, guerra, unir:n=>dueno(n,0,'paz'), diplomaciaDe:t=>diplomaciaDe(t), get sala(){return sala;}, cerrar(){ sala=''; pintar(); }, GOBIERNOS, tiene};
}
