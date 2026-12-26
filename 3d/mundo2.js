// ============================================================================
// REINO 3D — estaciones, guerra civil, caravanas y bandidos, carácter de los
// rivales, música, guía inicial y guardado en archivo
// ============================================================================

export const ESTACIONES = [
  {n:'Primavera', i:'🌸', comida:1.1, nieve:0, texto:'Llega la primavera: buenas siembras'},
  {n:'Verano',    i:'☀️', comida:1.0, nieve:0, texto:'Llega el verano'},
  {n:'Otoño',     i:'🍂', comida:1.25,nieve:0, texto:'Otoño de cosecha: guarda reservas para el invierno'},
  {n:'Invierno',  i:'❄️', comida:0.5, nieve:0.8, texto:'¡Invierno! Las granjas rinden la mitad y la gente gasta comida'}
];
export const PERSONALIDADES = {
  guerrero:    {n:'Guerrero',    i:'🪓', nota:'ataca seguido y con muchos soldados', cada:0.72, tropa:4},
  comerciante: {n:'Comerciante', i:'💰', nota:'rico, manda caravanas y prefiere la paz', cada:1.5, tropa:-1},
  traidor:     {n:'Traicionero', i:'🐍', nota:'rompe pactos cuando te ve débil', cada:1.0, tropa:0}
};
const DURA = 300;   // segundos que dura cada estación

export function crearMundo2(A) {
  const S = () => A.S;
  let rSeg=0, rIA=0;

  // ---------- estaciones ----------
  const estacion = () => Math.floor((S()?.tiempo||0)/DURA) % 4;
  const actual = () => ESTACIONES[estacion()];
  const multComida = () => S() ? actual().comida * (S().sequia>0 ? 0.6 : 1) : 1;
  function cambioEstacion(k) {
    const e=ESTACIONES[k], s=S();
    A.pregonar(`${e.i} ${e.texto}`); A.cronica(`${e.i} ${e.texto}`); A.nevar(e.nieve);
    if (k===1 && Math.random()<0.35) { s.sequia=150; A.pregonar('🔥 Sequía: los campos se secan'); A.cronica('🔥 Hubo sequía.'); }
    if ((k===2||k===3) && Math.random()<0.3) plaga();
  }
  function plaga() {
    const suave=A.tiene('medicina')?0.4:1;
    A.gente().forEach(u=>{ if (Math.random()<0.5) u.vida=Math.max(4, u.vida-u.max*0.55*suave); });
    A.animo(Math.round(-9*suave)); A.pregonar('🤒 Una plaga recorre el pueblo'); A.cronica('🤒 Plaga en el reino'+(suave<1?', contenida por la medicina.':'.'));
  }

  // ---------- guerra civil ----------
  const rebeldes = () => A.unidades.filter(u=>u.equipo===4 && u.rebelde && u.vida>0);
  function levantamiento() {
    const s=S(), c=A.castilloDe(0); if (!c || s.civil) return false;
    const peor = s.influ.map((f,k)=>({f,k})).sort((a,b)=>a.f.leal-b.f.leal)[0];
    const cabeza = A.INFLUYENTES[peor.k].nombre;
    const tropa = A.unidades.filter(u=>u.equipo===0&&u.vida>0&&A.esSoldado(u)&&u.tipo!=='catapulta');
    const desertan = tropa.slice(0, Math.floor(tropa.length*0.4));
    const gente = A.gente().slice(0, Math.min(6, Math.floor(A.gente().length*0.2)));
    const [cx,cz]=A.sitio(c), sitios=A.anillo(c.i,9).filter(i=>A.libre(i) && A.dist(i,c.i)>12);
    const base = sitios.length ? A.pos(sitios[A.azar(sitios.length)]) : [cx+10,cz];
    const tipos = [...desertan.map(u=>u.tipo), ...gente.map(()=>'milicia')];
    while (tipos.length<6) tipos.push('milicia');
    [...desertan, ...gente].forEach(A.quitar);
    tipos.forEach((t,k)=>{ const u=A.crearUnidad(t,4, base[0]+(k%4)*0.5-0.8, base[1]+((k/4)|0)*0.5, {rebelde:true}); u.orden={tipo:'atacar', x:cx, z:cz}; });
    s.civil={cabeza, k:peor.k, t:0};
    A.pregonar(`⚔️ ¡Guerra civil! ${cabeza} se levanta contra ti`); A.cronica(`⚔️ Guerra civil encabezada por ${cabeza}.`); A.alarma(); A.irA(c.i);
    return true;
  }
  function finCivil(como) {
    const s=S(), c=s.civil; if (!c) return; s.civil=null; s.esperaCivil=420;
    if (como==='pacto') { rebeldes().forEach(u=>{ const t=u.tipo, x=u.x, z=u.z; A.quitar(u); A.crearUnidad(t,0,x,z,{}); }); s.influ[c.k].leal=60; A.animo(18); A.pregonar(`Hay acuerdo con ${c.cabeza}: la gente vuelve a casa`); }
    else { s.influ[c.k].leal=20; A.animo(15); A.festejar(); A.pregonar(`Aplastaste la rebelión de ${c.cabeza}`); }
    A.cronica(como==='pacto'?`🕊️ Paz pactada con ${c.cabeza}.`:`🏆 Fin de la guerra civil.`);
  }

  // ---------- caravanas y bandidos ----------
  function destinos(mercado) {
    const l=[];
    (S().pueblos||[]).forEach(p=>{ if (p.dueno===0 || (p.dueno<0 && p.rel>=35)) l.push({i:p.i, n:p.nombre}); });
    [1,2,3].forEach(t=>{ const c=A.castilloDe(t); if (c && S().dip[t].estado==='alianza') l.push({i:c.i, n:A.EQUIPOS[t].nombre}); });
    return l.filter(d=>A.dist(d.i,mercado.i)>8);
  }
  function mandarCaravana(origen, destino, equipo) {
    const sale=A.vecinos(origen.i).find(j=>A.libre(j)); if (sale===undefined) return null;
    const [x,z]=A.pos(sale), [dx,dz]=A.sitio(destino);
    return A.crearUnidad('caravana', equipo, x, z, {ruta:{ox:x, oz:z, dx, dz, vuelta:false, origen:origen.id, n:destino.n, paga:Math.round(18+A.dist(origen.i,destino.i)*0.9)}});
  }
  function caravana(u, dt) {
    const r=u.ruta; if (!r) { A.quitar(u); return; }
    const tx = r.vuelta?r.ox:r.dx, tz = r.vuelta?r.oz:r.dz;
    if (Math.hypot(tx-u.x, tz-u.z)<2.3) {
      if (!r.vuelta) { r.vuelta=true; u.camino=null; }
      else { if (u.equipo===0) { A.res().oro+=r.paga; A.flota(u.x,1.6,u.z,`+${r.paga} 🪙`); } A.quitar(u); }
      return;
    }
    u.t-=dt; if (!u.camino?.length && u.t<=0) { u.t=2; A.ir(u,tx,tz); if (!u.camino?.length) { r.fallos=(r.fallos||0)+1; if (r.fallos>4) A.quitar(u); } }
    A.andar(u,dt);
  }
  function comercio() {
    for (const m of A.edificios.filter(e=>e.equipo===0&&e.tipo==='mercado'&&e.listo)) {
      if (A.unidades.some(u=>u.tipo==='caravana'&&u.equipo===0&&u.ruta?.origen===m.id)) continue;
      const l=destinos(m); if (l.length) mandarCaravana(m, l[A.azar(l.length)], 0);
    }
    const s=S();
    [1,2,3].forEach(t=>{ const c=A.castilloDe(t); if (!c || A.eq(t).perso!=='comerciante' || Math.random()>0.5) return;
      if (A.unidades.some(u=>u.tipo==='caravana'&&u.equipo===t)) return;
      const l=s.pueblos.filter(p=>p.dueno<0 && A.dist(p.i,c.i)>8); if (l.length) mandarCaravana(c, {i:l[A.azar(l.length)].i, n:'pueblo'}, t); });
  }
  function bandidos() {
    const mias=A.unidades.filter(u=>u.tipo==='caravana'&&u.equipo===0&&u.vida>0); if (!mias.length) return;
    const obj=mias[A.azar(mias.length)], i=A.celdaEn(obj.x,obj.z); if (i<0) return;
    const sitios=A.anillo(i,5).filter(j=>A.libre(j) && A.dist(j,i)>7); if (!sitios.length) return;
    const [x,z]=A.pos(sitios[A.azar(sitios.length)]);
    for (let k=0;k<3;k++) { const u=A.crearUnidad('milicia',4, x+k*0.4, z+(k%2)*0.4, {bandido:true}); u.vida=u.max=55; u.orden={tipo:'atacar', x:obj.x, z:obj.z}; }
    A.pregonar('🏴 Bandidos acechan tu caravana'); A.cronica('🏴 Bandidos en los caminos.');
  }

  // ---------- carácter de los rivales ----------
  function caracter() {
    const s=S();
    [1,2,3].forEach(t=>{ const E=A.eq(t), d=s.dip[t]; if (!E.vivo) return;
      const nom=A.EQUIPOS[t].nombre, mio=A.fuerza(0), suyo=A.fuerza(t);
      if (E.perso==='comerciante') { E.res.oro+=25; d.rel=Math.min(100,d.rel+2);
        if (d.estado==='guerra' && Math.random()<0.12) { d.estado='tregua'; d.t=300; A.pregonar(`${nom} pide una tregua`); }
        else if (d.estado!=='guerra' && Math.random()<0.06) { A.res().oro+=50; A.avisa(`💰 ${nom} te envía 50 de oro`); } }
      if (E.perso==='guerrero') d.rel=Math.max(0,d.rel-1.5);
      if (E.perso==='traidor' && d.estado!=='guerra' && d.estado!=='tributario' && suyo>=8 && mio<suyo*0.6 && Math.random()<0.1) A.guerra(t, `🐍 ${nom} rompe el pacto y te ataca a traición`);
      if (s.tiempo>900 && Math.random()<0.02) { const o=[1,2,3].find(o=>o!==t&&A.eq(o).vivo); if (o) { A.cronica(`⚔️ ${nom} y ${A.EQUIPOS[o].nombre} pelean en sus fronteras.`); A.avisa(`${nom} ataca a ${A.EQUIPOS[o].nombre}`);
        const c=A.castilloDe(o); if (c) { const [x,z]=A.sitio(c); A.unidades.filter(u=>u.equipo===t&&u.vida>0&&A.esSoldado(u)).slice(0,6).forEach(u=>{ u.orden={tipo:'atacar',x,z}; u.camino=null; }); } } }
    });
  }

  // ---------- reloj ----------
  function tick(dt) {
    const s=S(); if (!s) return;
    if (s.sequia>0) s.sequia-=dt;
    if (s.esperaCivil>0) s.esperaCivil-=dt;
    rSeg+=dt; if (rSeg<1) return; rSeg=0;
    const k=estacion(); if (s.ultEst===undefined) s.ultEst=k; else if (s.ultEst!==k) { s.ultEst=k; cambioEstacion(k); }
    // en invierno la gente se come las reservas
    if (k===3) { const R=A.res(); R.comida=Math.max(0, R.comida-A.gente().length*0.09); if (R.comida<=0) A.animo(-0.25); }
    // descontento sostenido = guerra civil
    if (!s.civil) { if (A.apoyo()<30 && s.tiempo>240 && !(s.esperaCivil>0)) { s.enojo=(s.enojo||0)+1; if (s.enojo===20) A.pregonar('El pueblo murmura contra ti… mejora su ánimo'); if (s.enojo>=75) { s.enojo=0; levantamiento(); } } else s.enojo=Math.max(0,(s.enojo||0)-2); }
    else { s.civil.t++; const l=rebeldes(), c=A.castilloDe(0); if (!l.length) finCivil('victoria'); else if (c) { const [x,z]=A.sitio(c); l.forEach(u=>{ if (!u.orden&&!u.obj) u.orden={tipo:'atacar',x,z}; }); } }
    rIA++; if (rIA%40===0) comercio(); if (rIA%20===0) caracter(); if (rIA%240===0 && s.tiempo>420) bandidos();
    if (s.guia>=0) revisarGuia();
    revisarMetas();
  }

  // ---------- guía inicial ----------
  const PASOS = [
    ['Toca 👥 (Gente) y reparte a tus aldeanos con ➕ y ➖.', ()=>A.viendoGente()],
    ['En Construir → 🏘️ Pueblo, levanta una 🏠 Casa.', ()=>A.hay('casa')],
    ['Pon otra 🏠 Casa pegada a la primera: el cuadro se pone amarillo y se combinan.', ()=>A.modulosMax()>1],
    ['En 🌾 Economía, pon una Granja.', ()=>A.hay('granja')],
    ['Pega una 🍞 Panadería a la granja: los vecinos se dan bonos.', ()=>A.vecindades()>0],
    ['En 🏘️ Pueblo toca 🛣️ Camino: un toque donde empieza y otro donde termina.', ()=>A.cuadrosVia()>=6],
    ['En ⚔️ Militar, construye un Cuartel.', ()=>A.hay('cuartel')],
    ['Selecciona el cuartel y entrena 3 soldados.', ()=>A.soldados()>=3],
    ['¡Listo! Sigue los 🎯 objetivos y guarda comida antes del invierno.', ()=>false]
  ];
  const METAS = [
    {n:'Aldea', premio:{madera:150,piedra:80}, l:[['Combina 2 casas u otro edificio',()=>A.modulosMax()>=2],['Traza 12 cuadros de camino',()=>A.cuadrosVia()>=12],['Llega a 14 habitantes',()=>A.habitantes()>=14]]},
    {n:'Villa', premio:{oro:150,hierro:80}, l:[['Ten 2 edificios con bono de vecindad',()=>A.vecindades()>=2],['Mejora un edificio a nivel 3',()=>A.nivelMax()>=3],['Reúne 8 soldados',()=>A.soldados()>=8]]},
    {n:'Reino', premio:{comida:400,oro:200}, l:[['Combina un edificio al máximo (×4)',()=>A.modulosMax()>=4],['Reúne 20 soldados',()=>A.soldados()>=20],['Levanta la 🏛️ Maravilla',()=>A.hay('maravilla')]]}
  ];
  let verMetas=false;
  function revisarMetas() {
    const s=S(); s.meta=s.meta||0; s.logros=s.logros||[]; const M=METAS[s.meta]; if (!M) return;
    M.l.forEach(([t,ok],k)=>{ if (!s.logros[k] && ok()) { s.logros[k]=true; A.avisa('🎯 Objetivo cumplido: '+t); } });
    if (M.l.every((x,k)=>s.logros[k])) { const R=A.res(); for (const [r,v] of Object.entries(M.premio)) R[r]+=v; A.pregonar(`¡Objetivos de ${M.n} completos!`); s.meta++; s.logros=[]; verMetas=false; }
  }
  let guiaDesde=0, htmlGuia='';
  function revisarGuia() {
    const s=S(); if (s.guia<PASOS.length-1) { if (PASOS[s.guia][1]()) { s.guia++; guiaDesde=s.tiempo; } }
    else if (!guiaDesde) guiaDesde=s.tiempo; else if (s.tiempo-guiaDesde>30) s.guia=-1;
  }
  function pintarGuia() {
    const s=S(), el=document.getElementById('guia'); if (!el) return;
    const tapada=(innerWidth<760 || document.body.classList.contains('movil')) && document.getElementById('tarjeta')?.offsetHeight>90;
    const h = !s || s.guia===undefined || s.guia<0 || A.sala() || tapada ? '' : `<b>📘 Guía ${s.guia+1}/${PASOS.length}</b> ${PASOS[s.guia][0]} <button data-a="sinGuia">Cerrar</button>`;
    const M = s && !h && !A.sala() && !tapada && (s.guia===undefined||s.guia<0) && METAS[s.meta||0];
    const metas = !M ? '' : `<div class="metas"><button data-a="objetivos">🎯 ${M.n} ${(s.logros||[]).filter(Boolean).length}/${M.l.length} ${verMetas?'▾':'▸'}</button>${verMetas?M.l.map(([t],k)=>`<br>${s.logros?.[k]?'✅':'⬜'} ${t}`).join(''):''}</div>`;
    const civil = s?.civil ? `<div class="civil">⚔️ Guerra civil de ${s.civil.cabeza}: quedan ${rebeldes().length} rebeldes <button data-a="pacto">🕊️ Pactar (150 🌽 150 🪙)</button></div>` : '';
    const todo=(h?`<div>${h}</div>`:'')+metas+civil; if (todo!==htmlGuia) el.innerHTML=htmlGuia=todo;
  }

  // ---------- música generada ----------
  let musicaEn=0, compas=0;
  const PAZ=[0,2,4,7,9,12,14], GUERRA=[0,1,3,5,7,8,10];
  function musica(audio, activa, enGuerra) {
    if (!activa || !audio || audio.state!=='running') return;
    const t=audio.currentTime; if (t<musicaEn-0.1) return;
    const dur=enGuerra?2.4:4.2, base=enGuerra?110:146.8, escala=enGuerra?GUERRA:PAZ, raiz=[0,-5,-3,-7][compas%4];
    const nota=(cuando,semi,largo,vol,tipo)=>{ const o=audio.createOscillator(), g=audio.createGain(), f=audio.createBiquadFilter(); o.type=tipo; o.frequency.value=base*Math.pow(2,semi/12); f.type='lowpass'; f.frequency.value=tipo==='sawtooth'?700:2200;
      g.gain.setValueAtTime(0.0001,cuando); g.gain.exponentialRampToValueAtTime(vol,cuando+Math.min(0.5,largo/3)); g.gain.exponentialRampToValueAtTime(0.0001,cuando+largo); o.connect(f).connect(g).connect(audio.destination); o.start(cuando); o.stop(cuando+largo+0.05); };
    [0,7,12].forEach(s=>nota(t, raiz+s-12, dur*1.15, 0.012, enGuerra?'sawtooth':'sine'));
    let p=(compas*3)%escala.length;
    for (let k=0;k<4;k++) { if (Math.random()<0.72) { p=(p+[1,2,escala.length-1,0][(Math.random()*4)|0])%escala.length; nota(t+k*dur/4, escala[p]+12, enGuerra?0.3:0.9, 0.016, 'triangle'); } }
    if (enGuerra) for (let k=0;k<4;k++) { const o=audio.createOscillator(), g=audio.createGain(), c=t+k*dur/4; o.frequency.setValueAtTime(120,c); o.frequency.exponentialRampToValueAtTime(40,c+0.18); g.gain.setValueAtTime(k%2?0.05:0.09,c); g.gain.exponentialRampToValueAtTime(0.0001,c+0.22); o.connect(g).connect(audio.destination); o.start(c); o.stop(c+0.25); }
    musicaEn=t+dur; compas++;
  }

  // ---------- botones ----------
  function boton(a) {
    const s=S();
    if (a==='sinGuia') { s.guia=-1; return true; }
    if (a==='objetivos') { verMetas=!verMetas; return true; }
    if (a==='pacto') { const R=A.res(); if (R.comida<150||R.oro<150) A.avisa('Te falta comida u oro para pactar'); else { R.comida-=150; R.oro-=150; finCivil('pacto'); } return true; }
    return false;
  }
  function nuevaPartida() {
    const s=S(), l=Object.keys(PERSONALIDADES).sort(()=>Math.random()-0.5);
    [1,2,3].forEach((t,k)=>A.eq(t).perso=l[k]); s.guia=0; s.meta=0; s.logros=[]; verMetas=false; s.ultEst=0; guiaDesde=0; rIA=0;
  }
  return {tick, boton, caravana, pintarGuia, musica, nuevaPartida, estacion:actual, multComida, levantamiento, mandarCaravana, comercio, rebeldes};
}
