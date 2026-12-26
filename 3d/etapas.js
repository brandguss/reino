// Lo grande de la partida: rangos (Aldea → Reino), sitios por explorar, carretas de
// comercio, avisos y parte de batalla, el rival, la ayuda de los pueblos, victoria por
// alianzas y la crónica final.
import * as THREE from 'three';

const RANGOS = ['Aldea', 'Villa', 'Ciudad', 'Reino'];
const METAS = [null,
  [['18 habitantes', A => A.poblacion() >= 18], ['Escuela', A => A.hay('escuela')], ['Granero', A => A.hay('granero')], ['Cuartel', A => A.hay('cuartel')]],
  [['30 habitantes', A => A.poblacion() >= 30], ['Mercado', A => A.hay('mercado')], ['Herrería', A => A.hay('herreria')], ['Taberna', A => A.hay('taberna')], ['Bodega', A => A.hay('bodega')]],
  [['45 habitantes', A => A.poblacion() >= 45], ['Iglesia', A => A.hay('iglesia')], ['Un campeón', A => A.unidades.some(u => u.equipo === 0 && u.champ)], ['3 pueblos contigo', A => A.S.pueblos.filter(p => p.dueno === 0).length >= 3]]
];
const PREMIO = [null, {madera:250, piedra:120}, {madera:300, piedra:250, oro:150}, {comida:400, oro:400, hierro:150}];
const NOMBRES_RIVAL = ['Don Rodrigo el Cuervo','Doña Urraca de Hierro','el viejo Sancho Malaspina','Ximena la Fría','Fadrique el Cojo'];
const PULLAS = ['«Tus graneros se ven muy llenos… qué lástima»','«No olvido. Tampoco perdono»','«Cierra bien tus puertas esta noche»','«Vengo por lo que es mío»','«Saluda a tu consejo de mi parte»'];
const uno = l => l[Math.floor(Math.random() * l.length)];

export function crearEtapas(A) {
  let reloj = 0, batalla = null, parte = null, flecha = null, avisoT = 0, cargado = null;
  const figuras = new Map(), carretas = [], alertas = new WeakSet();
  const S = () => A.S;
  const est = () => S().et || (S().et = {rango:0, sitios:null, prox:200, socorro:0, ayudados:[], rival:null, flojo:{}, batallas:0, bajas:0, derribados:0});

  const mats = {}; const mate = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({color:c, roughness:0.85}));
  function caja(g, c, w, h, d, x, y, z, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mate(c)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; }
  function cil(g, c, r1, r2, h, x, y, z) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 9), mate(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }

  // ---------- exploración ----------
  const SITIOS = {
    ruina:  {n:'unas ruinas antiguas', hacer(g) { [[-0.5,0.9],[0,0.45],[0.5,0.65],[0.45,0.3]].forEach(([x, h], k) => { cil(g, 0xcfc8b5, 0.1, 0.12, h, x, h / 2, k === 3 ? 0.45 : -0.2); }); caja(g, 0xb8b09c, 0.8, 0.12, 0.18, -0.2, 0.06, 0.4, 0.5); caja(g, 0x9d9684, 1.4, 0.06, 1.2, 0, 0.03, 0); }},
    tesoro: {n:'un tesoro escondido', hacer(g) { caja(g, 0x7a4a22, 0.45, 0.24, 0.3, 0, 0.12, 0); caja(g, 0x8a5a2c, 0.47, 0.1, 0.32, 0, 0.29, 0); caja(g, 0xe9b93a, 0.06, 0.36, 0.33, 0, 0.17, 0); [[0.35,0.1],[0.3,-0.2],[-0.36,0.18]].forEach(([x, z]) => cil(g, 0xe9b93a, 0.07, 0.07, 0.03, x, 0.02, z)); }},
    campamento: {n:'un campamento de bandidos', hacer(g) { for (const [x, z] of [[-0.7,-0.4],[0.7,-0.3]]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 4), mate(0x7a6248)); t.position.set(x, 0.3, z); t.rotation.y = 0.8; t.castShadow = true; g.add(t); } cil(g, 0x444039, 0.22, 0.25, 0.08, 0, 0.04, 0.3); const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 7), new THREE.MeshBasicMaterial({color:0xff8a2a})); f.position.set(0, 0.26, 0.3); g.add(f); g.userData.fuego = f; }}
  };
  function sembrar() {
    const l = [], tipos = ['ruina','tesoro','campamento','ruina','tesoro','campamento','tesoro','ruina','campamento'];
    for (let n = 0; n < 4000 && l.length < tipos.length; n++) {
      const p = A.sitioAlAzar(); if (!p) continue;
      if (l.some(o => Math.hypot(o.x - p[0], o.z - p[1]) < 11)) continue;
      l.push({x:p[0], z:p[1], tipo:tipos[l.length], hecho:false});
    }
    return l;
  }
  const dar = premio => { for (const [k, v] of Object.entries(premio)) A.res()[k] += v; return Object.entries(premio).map(([k, v]) => `+${v} ${k}`).join(', '); };
  function explorar(e) {
    if (!e.sitios) e.sitios = sembrar();
    for (const s of e.sitios) {
      if (s.hecho) continue;
      const hay = A.unidades.some(u => u.equipo === 0 && u.vida > 0 && Math.hypot(u.x - s.x, u.z - s.z) < 2.6);
      if (s.tipo === 'campamento') {
        if (hay && !alertas.has(s)) { alertas.add(s); for (let k = 0; k < 4; k++) A.crearUnidad('milicia', 4, s.x - 0.8 + k * 0.5, s.z + 1, {bandido:true}); A.pregonar('🏕️ ¡Encontraste un campamento de bandidos!'); }
        if (alertas.has(s) && !A.unidades.some(u => u.equipo === 4 && u.vida > 0 && Math.hypot(u.x - s.x, u.z - s.z) < 7)) { s.hecho = true; A.pregonar('Campamento limpio: ' + dar({oro:120, comida:150, hierro:50})); A.cronica('🏕️ Limpiaste un campamento de bandidos.'); }
      } else if (hay) {
        s.hecho = true; const premio = s.tipo === 'ruina' ? {piedra:140, oro:50} : {oro:160};
        A.pregonar(`Encontraste ${SITIOS[s.tipo].n}: ${dar(premio)}`); A.cronica(`🧭 Tus exploradores hallaron ${SITIOS[s.tipo].n}.`);
        if (s.tipo === 'ruina' && Math.random() < 0.6) A.hallar('Entre las ruinas había una reliquia');
      }
    }
  }

  // ---------- carretas de comercio ----------
  function carreta() {
    const g = new THREE.Group();
    caja(g, 0x8a5a2c, 0.5, 0.12, 0.34, 0, 0.26, -0.1); caja(g, 0xe8dcc0, 0.42, 0.24, 0.3, 0, 0.44, -0.12); caja(g, 0x6b4a2e, 0.2, 0.24, 0.42, 0, 0.3, 0.5); caja(g, 0x6b4a2e, 0.13, 0.22, 0.16, 0, 0.5, 0.74);
    for (const x of [-0.07, 0.07]) for (const z of [0.36, 0.64]) caja(g, 0x4a3018, 0.05, 0.2, 0.05, x, 0.1, z);
    g.userData.ruedas = [-0.29, 0.29].map(x => { const r = cil(g, 0x4a3018, 0.16, 0.16, 0.05, x, 0.16, -0.1); r.rotation.z = Math.PI / 2; return r; });
    return g;
  }
  function comerciar() {
    const c = A.castilloDe(0); if (!c) return;
    const socios = S().pueblos.filter(p => p.dueno === 0 || (p.dueno < 0 && p.rel >= 60)).map(p => ({nombre:p.nombre, p:A.pos(p.i)}));
    for (let t = 1; t < 4; t++) if (A.eq(t).vivo && S().dip[t].estado === 'alianza') socios.push({nombre:A.nombreEquipo(t), p:A.pos(A.BASES[t])});
    if (!socios.length || carretas.length >= 3) return;
    const o = uno(socios), g = carreta(), [x, z] = A.sitio(c), d = Math.hypot(o.p[0] - x, o.p[1] - z) || 1, lejos = Math.min(d, 26);
    carretas.push({g, nombre:o.nombre, a:[x + (o.p[0] - x) / d * lejos, z + (o.p[1] - z) / d * lejos], b:[x, z + 2.6], f:0, dur:lejos / 0.9}); A.escena.add(g);
  }
  function moverCarretas(dt) {
    for (let k = carretas.length - 1; k >= 0; k--) {
      const c = carretas[k]; c.f += dt / c.dur;
      const x = c.a[0] + (c.b[0] - c.a[0]) * c.f, z = c.a[1] + (c.b[1] - c.a[1]) * c.f;
      c.g.position.set(x, Math.max(0, A.altura(x, z)), z); c.g.rotation.y = Math.atan2(c.b[0] - c.a[0], c.b[1] - c.a[1]); c.g.userData.ruedas.forEach(r => { r.rotation.x += dt * 5; });
      const asalto = A.unidades.some(u => u.vida > 0 && A.hostil(0, u.equipo) && A.esSoldado(u) && Math.hypot(u.x - x, u.z - z) < 2.5);
      if (asalto || c.f >= 1) {
        if (asalto) A.avisa(`🔥 Asaltaron la carreta de ${c.nombre}`); else { A.res().oro += 45; A.flota(x, 1.3, z, '+45 🪙 comercio'); }
        A.escena.remove(c.g); carretas.splice(k, 1);
      }
    }
  }

  // ---------- batallas ----------
  const rumbo = (dx, dz) => (dz < -Math.abs(dx) ? 'norte' : dz > Math.abs(dx) ? 'sur' : dx > 0 ? 'oriente' : 'poniente');
  function rival(e) {
    if (!e.rival || !A.eq(e.rival.team).vivo) { const l = [1, 2, 3].filter(t => A.eq(t).vivo); e.rival = l.length ? {team:uno(l), nombre:uno(NOMBRES_RIVAL)} : null; }
    return e.rival;
  }
  function amenaza() {
    const c = A.castilloDe(0); if (!c) return null; const [x, z] = A.sitio(c);
    const l = A.unidades.filter(u => u.vida > 0 && u.equipo > 0 && A.esSoldado(u) && A.hostil(0, u.equipo) && u.orden?.tipo === 'atacar' && Math.hypot(u.orden.x - x, u.orden.z - z) < 6 && Math.hypot(u.x - x, u.z - z) > 13);
    if (l.length < 3) return null;
    return {x:l.reduce((n, u) => n + u.x, 0) / l.length, z:l.reduce((n, u) => n + u.z, 0) / l.length, n:l.length, team:l[0].equipo, cx:x, cz:z};
  }
  const gente0 = () => A.unidades.filter(u => u.equipo === 0 && u.vida > 0).length;
  const casas0 = () => A.edificios.filter(e => e.equipo === 0).length;
  function batallas(e, paso) {
    const alarma = !!S().pueblo.alarma[0];
    if (alarma && !batalla) {
      batalla = {gente:gente0(), casas:casas0(), enemigos:new Set(), calma:0}; e.batallas++;
      if (e.ayudados.length && S().tiempo > e.socorro) {
        const quien = uno(e.ayudados), c = A.castilloDe(0); e.socorro = S().tiempo + 600;
        if (c) { const [x, z] = A.sitio(c); for (let k = 0; k < 3; k++) A.crearUnidad('milicia', 0, x - 1 + k, z + 3.4, {}); A.pregonar(`🛡️ ${quien} no olvidó tu ayuda: manda refuerzos`); A.cronica(`🛡️ ${quien} acudió en tu defensa.`); }
      }
    }
    if (!batalla) return;
    A.unidades.forEach(u => { if (u.equipo > 0 && A.hostil(0, u.equipo) && A.esSoldado(u)) { const c = A.castilloDe(0); if (c) { const [x, z] = A.sitio(c); if (Math.hypot(u.x - x, u.z - z) < 20) batalla.enemigos.add(u); } } });
    batalla.calma = alarma ? 0 : batalla.calma + paso;
    if (batalla.calma < 8) return;
    const caidos = [...batalla.enemigos].filter(u => u.vida <= 0 || !A.unidades.includes(u)).length;
    const mios = Math.max(0, batalla.gente - gente0()), casas = Math.max(0, batalla.casas - casas0());
    e.bajas += mios; e.derribados += caidos;
    if (batalla.enemigos.size) mostrarParte(`<b>${caidos >= mios ? '🏆 Defendiste el pueblo' : '🩸 Batalla dura'}</b><br>Enemigos caídos: ${caidos} de ${batalla.enemigos.size}<br>Perdiste: ${mios} personas y ${casas} edificios`);
    batalla = null;
  }
  function mostrarParte(html) {
    if (!parte) { parte = document.createElement('div'); parte.id = 'parte'; document.body.appendChild(parte); parte.addEventListener('click', () => { parte.style.display = 'none'; }); }
    parte.innerHTML = html + '<small>Toca para cerrar</small>'; parte.style.display = 'block'; clearTimeout(parte.reloj); parte.reloj = setTimeout(() => { parte.style.display = 'none'; }, 14000);
  }
  function flechaDeAtaque(e) {
    if (!flecha) { flecha = document.createElement('div'); flecha.id = 'flecha'; flecha.dataset.a = 'etflecha'; document.body.appendChild(flecha); }
    const a = amenaza();
    if (!a || A.ocultar()) { flecha.style.display = 'none'; return; }
    const dir = rumbo(a.x - a.cx, a.z - a.cz);
    flecha.style.display = 'flex'; flecha.dataset.x = a.x; flecha.dataset.z = a.z;
    flecha.innerHTML = `<i style="transform:rotate(${Math.atan2(a.x - a.cx, -(a.z - a.cz))}rad)">⬆</i><span>Atacan desde el ${dir} · ${a.n}</span>`;
    if (S().tiempo > avisoT) { avisoT = S().tiempo + 120; const r = rival(e); A.sfx.alarma(); A.pregonar(r && r.team === a.team ? `${r.nombre}: ${uno(PULLAS)}` : `¡Se acercan ${a.n} soldados por el ${dir}!`); }
  }

  // ---------- rangos ----------
  function revisarRango(e) {
    const m = METAS[e.rango + 1]; if (!m || !m.every(([, f]) => f(A))) return;
    e.rango++; const nom = RANGOS[e.rango], premio = dar(PREMIO[e.rango]), c = A.castilloDe(0);
    if (c && (c.nivel || 1) < e.rango + 1) { c.nivel = e.rango + 1; c.max *= 1.15; c.vida = c.max; A.vestir(c); }
    A.festejar(); A.pregonar(`👑 ¡Tu pueblo ya es ${nom}! ${premio}`); A.cronica(`👑 El pueblo ascendió a ${nom}.`);
    mostrarParte(`<b>👑 ¡Ahora eres ${nom}!</b><br>Tu Ayuntamiento creció<br>${premio}`);
  }
  function lista() {
    const e = est(), m = METAS[e.rango + 1];
    return `<h3>Rango: ${RANGOS[e.rango]}</h3>` + (m ? `<div class="t"><b>Para ser ${RANGOS[e.rango + 1]}:</b><br>${m.map(([n, f]) => `${f(A) ? '✅' : '⬜'} ${n}`).join('<br>')}</div>` : '<div class="t">Llegaste a lo más alto. Ahora gana el mundo.</div>');
  }

  function alianzas() {
    const vivos = [1, 2, 3].filter(t => A.eq(t).vivo);
    if (S().tiempo > 1500 && vivos.length && vivos.every(t => ['alianza', 'tributario'].includes(S().dip[t].estado))) A.fin('🤝 ¡Ganaste! Uniste el mundo sin destruirlo');
  }
  function flojos(e, paso) { for (const u of A.unidades) if (u.equipo === 0 && u.tipo === 'aldeano' && !u.oficio && !u.suelto && u.nombre) { const k = `${u.nombre} ${u.fam || ''}`.trim(); e.flojo[k] = (e.flojo[k] || 0) + paso; } }

  // lo que recuerdan los pueblos de tus respuestas
  function respondiste(p, si) {
    if (p.tipo !== 'ayuda') return; const e = est();
    if (si) { if (!e.ayudados.includes(p.nombre)) e.ayudados.push(p.nombre); A.cronica(`🌽 ${p.nombre} recordará que les diste de comer.`); }
    else { const r = rival(e); if (r) { A.eq(r.team).res.comida += 200; A.eq(r.team).res.oro += 100; A.cronica(`🥀 ${p.nombre}, sin tu ayuda, ahora trata con ${r.nombre}.`); } }
  }

  function tick(dt) {
    if (!S()) return; const e = est();
    moverCarretas(dt);
    reloj += dt; if (reloj < 1) return; const paso = reloj; reloj = 0;
    explorar(e); batallas(e, paso); revisarRango(e); flojos(e, paso); alianzas();
    e.prox -= paso; if (e.prox <= 0) { e.prox = 110; comerciar(); }
  }
  function animar(t) {
    if (!S()) return; const e = est();
    if (cargado !== S()) { cargado = S(); figuras.forEach(g => A.escena.remove(g)); figuras.clear(); }
    (e.sitios || []).forEach((s, k) => {
      let g = figuras.get(k);
      if (s.hecho) { if (g) { A.escena.remove(g); figuras.delete(k); } return; }
      if (!g) { g = new THREE.Group(); SITIOS[s.tipo].hacer(g); g.position.set(s.x, Math.max(0, A.altura(s.x, s.z)), s.z); A.escena.add(g); figuras.set(k, g); }
      g.visible = A.visto(s.x, s.z);
      if (g.userData.fuego) g.userData.fuego.scale.y = 1 + Math.sin(t * 11 + k) * 0.3;
    });
    flechaDeAtaque(e);
  }
  function cronicaFinal() {
    const s = S(), e = est(), reyes = (s.soc?.reyes || []).map(r => r.nombre), champs = A.unidades.filter(u => u.champ).map(u => `${u.heroe} «${u.champ.apodo}»`);
    const flojo = Object.entries(e.flojo).sort((a, b) => b[1] - a[1])[0];
    const hechos = (s.cronica || []).filter(c => !c.texto.startsWith('📯')).slice(0, 8).reverse();
    return `<div class="final"><b>📜 Crónica de tu reinado</b><br>Llegaste a ser ${RANGOS[e.rango]} en ${A.dia()} días.` +
      (reyes.length ? `<br>👑 Gobernaron: ${reyes.join(', ')}` : '') + `<br>⚔️ Batallas: ${e.batallas} · enemigos caídos: ${e.derribados} · tus bajas: ${e.bajas}` +
      (champs.length ? `<br>★ Campeones en pie: ${champs.join(', ')}` : '') + (s.mem ? `<br>🤝 Promesas cumplidas ${s.mem.cumplidas}, rotas ${s.mem.rotas}` : '') +
      (flojo ? `<br>😴 ${flojo[0]} fue quien menos quiso trabajar` : '') + (hechos.length ? '<br><br>' + hechos.map(c => `Día ${c.d}: ${c.texto}`).join('<br>') : '') + '</div>';
  }
  function boton(a) {
    if (a !== 'etflecha') return false;
    if (flecha) A.irA(+flecha.dataset.x, +flecha.dataset.z); return true;
  }
  function limpiar() { carretas.splice(0).forEach(c => A.escena.remove(c.g)); figuras.forEach(g => A.escena.remove(g)); figuras.clear(); batalla = null; avisoT = 0; if (parte) parte.style.display = 'none'; if (flecha) flecha.style.display = 'none'; }
  return {tick, animar, lista, respondiste, cronicaFinal, boton, limpiar, mostrarParte};
}
