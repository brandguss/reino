// El reino se acuerda: la gente pide según cómo vive (sin ventanas que interrumpan),
// recuerda si cumpliste, y el pueblo cambia a la vista cuando está contento o harto.
import * as THREE from 'three';

const NECESIDADES = {
  hambre:  {i:'🍞', t:'Se nos acaba la comida', pide:'Junten al menos 200 de comida', falla:A => A.res().comida < 80, ok:A => A.res().comida >= 200},
  frio:    {i:'🥶', t:'Es invierno y no hay leña', pide:'Junten al menos 200 de madera', falla:A => A.invierno() && A.res().madera < 120, ok:A => A.res().madera >= 200 || !A.invierno()},
  techo:   {i:'🏠', t:'Ya no cabemos en las casas', pide:'Construye o amplía una casa', falla:A => A.poblacion() >= A.tope(), ok:A => A.poblacion() < A.tope()},
  taberna: {i:'🍺', t:'No hay dónde distraerse', pide:'Construye una taberna', falla:A => A.poblacion() >= 14 && !A.hay('taberna'), ok:A => A.hay('taberna')},
  granero: {i:'🛖', t:'El grano se echa a perder', pide:'Construye un granero', falla:A => A.S.tiempo > 420 && !A.hay('granero'), ok:A => A.hay('granero')},
  miedo:   {i:'🛡️', t:'Nos da miedo otro ataque', pide:'Levanta una torre o una muralla', falla:A => A.S.mem.susto && !A.hay('torre') && !A.hay('muralla'), ok:A => A.hay('torre') || A.hay('muralla')}
};
const PLAZO_PROMESA = 300, ESPERA = 210;

export function crearPueblo(A) {
  let capa = null, carta = null, abierta = null, reloj = 0, decor = null, clima = '';
  const botones = new Map();
  const S = () => A.S;
  const mem = () => S().mem || (S().mem = {cumplidas:0, rotas:0, lista:[], sig:1, prox:80, enfria:{}, voces:{}, huida:0, impuesto:0, susto:false, consejero:''});
  const lealtad = () => S()?.mem ? S().mem.cumplidas - S().mem.rotas : 0;
  const nombre = u => u ? `${u.nombre || 'Un aldeano'} ${u.fam || ''}`.trim() : 'El pueblo';
  const aldeanos = () => A.unidades.filter(u => u.equipo === 0 && u.tipo === 'aldeano' && u.vida > 0);

  // ---------- peticiones ----------
  function nueva(datos) {
    const m = mem(), gente = aldeanos().filter(u => !m.lista.some(p => p.uid === u.id));
    const u = gente.length ? gente[Math.floor(Math.random() * gente.length)] : null;
    const p = {id: m.sig++, uid: u?.id, quien: nombre(u), edad: 0, prometida: false, ...datos};
    m.lista.push(p); if (u) A.decir(u, datos.i + ' ' + datos.t, 6);
    A.avisa(`${datos.i} ${p.quien}: «${datos.t}»`);
    return p;
  }
  function quitar(p) { const m = mem(); m.lista.splice(m.lista.indexOf(p), 1); if (abierta === p.id) cerrar(); }

  function cumplida(p) {
    const m = mem(); m.cumplidas++; A.animo(p.prometida ? 8 : 3); quitar(p); A.festejar();
    if (!p.prometida) return A.avisa(`${p.i} ${p.quien} te lo agradece`);
    const v = m.voces[p.quien] = (m.voces[p.quien] || 0) + 1;
    A.cronica(`🤝 Cumpliste la palabra dada a ${p.quien}.`);
    if (v >= 2 && !m.consejero) { m.consejero = p.quien; A.pregonar(`${p.quien}, que creyó en ti, ahora se sienta en tu consejo`); }
    else A.avisa(`🤝 ${p.quien} no lo va a olvidar`);
    if (lealtad() === 3) A.pregonar('El pueblo confía en ti: tus soldados pelean con más ganas');
  }
  function rota(p) {
    const m = mem(); m.rotas++; A.animo(-9); m.voces[p.quien] = -1; quitar(p);
    A.pregonar(`${p.quien}: «Prometiste y no cumpliste»`); A.cronica(`💔 Rompiste la palabra dada a ${p.quien}.`);
    const d = m.rotas - m.cumplidas;
    if (d >= 2) seVa(`${p.quien} convenció a alguien de irse del reino`);
    if (d >= 4 && A.levantar()) A.cronica(`🗡️ ${p.quien} encabeza a los descontentos.`);
  }
  function seVa(aviso) {
    const l = aldeanos().filter(u => !u.oficio); const u = l[0] || (aldeanos().length > 4 ? aldeanos().at(-1) : null);
    if (!u) return; A.quitar(u); A.avisa('🚶 ' + aviso);
  }

  // ---------- campeón que pide su lugar (lo usa campeones.js) ----------
  function ambicion(u) { nueva({tipo:'ambicion', champ:u.id, i:'🎖️', t:'He peleado por ti. Quiero un asiento en el consejo', pide:'Dale el asiento o niégaselo'}).quien = u.heroe; }

  function tick(dt) {
    const s = S(); if (!s) return; const m = mem();
    reloj += dt; if (reloj < 1) return; const paso = reloj; reloj = 0;
    if (s.pueblo.alarma[0]) m.susto = true;
    for (const p of [...m.lista]) {
      p.edad += paso;
      if (p.tipo === 'ambicion') { if (p.edad > ESPERA * 2) { quitar(p); A.resolverAmbicion(p.champ, false); } continue; }
      const n = NECESIDADES[p.tipo];
      if (p.edad > 5 && n.ok(A)) cumplida(p);
      else if (p.prometida && p.edad > PLAZO_PROMESA) rota(p);
      else if (!p.prometida && p.edad > ESPERA) { quitar(p); A.animo(-3); A.avisa(`${p.i} ${p.quien} se cansó de esperar respuesta`); }
    }
    m.prox -= paso;
    if (m.prox <= 0 && m.lista.length < 2) {
      const l = Object.entries(NECESIDADES).filter(([k, n]) => !(m.enfria[k] > s.tiempo) && !m.lista.some(p => p.tipo === k) && n.falla(A));
      if (l.length) { const [k, n] = l[0]; m.enfria[k] = s.tiempo + 480; nueva({tipo:k, i:n.i, t:n.t, pide:n.pide}); m.prox = 90; }
      else m.prox = 15;
    }
    // impuestos altos sostenidos: la gente se va
    m.impuesto = s.imp === 'Altos' ? m.impuesto + paso : 0;
    if (m.impuesto > 180) { m.impuesto = 0; seVa('Una familia se fue por los impuestos'); A.animo(-3); }
    if (m.consejero && s.pueblo.apoyo < 70) A.animo(0.04);
    const nuevo = s.pueblo.apoyo >= 72 ? 'fiesta' : s.pueblo.apoyo < 38 ? 'protesta' : '';
    if (nuevo !== clima) { clima = nuevo; adornar(nuevo); if (nuevo === 'fiesta') A.avisa('🎶 El pueblo está de fiesta'); if (nuevo === 'protesta') A.avisa('😠 Hay protestas frente al Ayuntamiento'); }
  }

  // ---------- el pueblo cambia a la vista ----------
  const mat = {}; const mate = c => mat[c] || (mat[c] = new THREE.MeshStandardMaterial({color:c, roughness:0.85}));
  const caja = new THREE.BoxGeometry(1, 1, 1);
  function bloque(g, c, w, h, d, x, y, z) { const b = new THREE.Mesh(caja, mate(c)); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; }
  function adornar(tipo) {
    if (decor) { A.escena.remove(decor); decor = null; }
    const c = A.castilloDe(0); if (!c || !tipo) return;
    const [x, z] = A.sitio(c); decor = new THREE.Group(); decor.position.set(x, 0, z); decor.userData = {tipo, mueven:[]};
    const col = [0xc0392b, 0xd4a017, 0x2f6fd0, 0x2e8b57];
    if (tipo === 'fiesta') {
      for (const px of [-1.9, 1.9]) for (const pz of [1.6, 3.2]) { bloque(decor, 0x4a3522, 0.06, 1.2, 0.06, px, 0.6, pz); bloque(decor, 0xffc85a, 0.14, 0.16, 0.14, px, 1.22, pz); }
      for (const pz of [1.6, 3.2]) for (let k = 0; k <= 14; k++) decor.userData.mueven.push(bloque(decor, col[k % 4], 0.12, 0.14, 0.015, -1.9 + k * 3.8 / 14, 1.12 - Math.sin(k / 14 * Math.PI) * 0.22, pz));
      decor.userData.ninos = [0, 1, 2].map(k => { const n = new THREE.Group(); decor.add(n); bloque(n, col[k], 0.14, 0.18, 0.1, 0, 0.19, 0); bloque(n, 0xe0ac7e, 0.11, 0.11, 0.11, 0, 0.35, 0); for (const q of [-0.04, 0.04]) bloque(n, 0x3b2a1c, 0.04, 0.1, 0.05, q, 0.05, 0); return n; });
    } else {
      for (let k = 0; k < 5; k++) { const h = new THREE.Group(); h.position.set(-1.2 + k * 0.6, 0, 2.1 + (k % 2) * 0.25); decor.add(h);
        bloque(h, 0x4a3522, 0.04, 0.75, 0.04, 0, 0.38, 0); bloque(h, 0xe8dcc0, 0.38, 0.26, 0.03, 0, 0.82, 0); bloque(h, 0x8a1f16, 0.26, 0.04, 0.035, 0, 0.86, 0); bloque(h, 0x8a1f16, 0.18, 0.04, 0.035, 0, 0.77, 0);
        decor.userData.mueven.push(h); }
    }
    A.escena.add(decor);
  }
  function animar(t) {
    if (decor) {
      const d = decor.userData;
      if (d.tipo === 'fiesta') { d.mueven.forEach((m, k) => { m.rotation.x = Math.sin(t * 4 + k * 0.7) * 0.4; });
        d.ninos.forEach((n, k) => { const a = t * 1.4 + k * 2.1; n.position.set(Math.cos(a) * 1.0, Math.abs(Math.sin(t * 7 + k)) * 0.07, 2.4 + Math.sin(a) * 0.6); n.rotation.y = -a; }); }
      else d.mueven.forEach((m, k) => { m.position.y = Math.max(0, Math.sin(t * 5 + k * 1.3)) * 0.09; m.rotation.z = Math.sin(t * 3 + k) * 0.12; });
    }
    burbujas();
  }

  // ---------- burbujas en el mapa y tarjeta ----------
  function burbujas() {
    const s = S(), m = s?.mem; if (!m) return;
    if (!capa) { capa = document.createElement('div'); capa.id = 'peticiones'; document.getElementById('flot').after(capa); }
    const vivos = new Set(), ocultar = A.ocultar();
    let fila = 0;
    for (const p of m.lista) {
      vivos.add(p.id); let el = botones.get(p.id);
      if (!el) { el = document.createElement('button'); el.dataset.a = 'pet:' + p.id; el.innerHTML = '<i></i><u></u>'; capa.appendChild(el); botones.set(p.id, el); }
      el.style.display = ocultar ? 'none' : '';
      el.children[0].textContent = p.i; el.classList.toggle('prometida', p.prometida);
      el.children[1].style.width = 100 - Math.min(100, p.edad / (p.prometida ? PLAZO_PROMESA : p.tipo === 'ambicion' ? ESPERA * 2 : ESPERA) * 100) + '%';
      // sobre quien la pide; si no está a la vista, en la orilla izquierda
      const u = A.unidades.find(q => q.id === (p.champ ?? p.uid) && q.vida > 0 && !q.dentro);
      let pos = null;
      if (u) { const [a, b, ok] = A.enPantalla(u.x, 1.5, u.z); if (ok && a > 40 && a < A.ancho() - 40 && b > 90 && b < A.alto() - 100) pos = [a, b]; }
      if (!pos) pos = [34, 130 + 58 * fila++];
      el.style.transform = `translate(${Math.round(pos[0])}px,${Math.round(pos[1])}px) translate(-50%,-100%)`;
    }
    for (const [id, el] of botones) if (!vivos.has(id)) { el.remove(); botones.delete(id); }
    if (abierta && ocultar) cerrar();
  }
  function cerrar() { abierta = null; if (carta) carta.style.display = 'none'; }
  function abrir(id) {
    const p = mem().lista.find(q => q.id === id); if (!p) return cerrar(); abierta = id;
    if (!carta) { carta = document.createElement('div'); carta.id = 'carta'; document.body.appendChild(carta); }
    const si = p.tipo === 'ambicion' ? 'Darle el asiento' : p.prometida ? '' : 'Te doy mi palabra', no = p.tipo === 'ambicion' ? 'Negárselo' : p.prometida ? '' : 'Que aguanten';
    carta.innerHTML = `<div class="q">${p.i} <b>${p.quien}</b></div><p>«${p.t}»</p><small>${p.pide}${p.prometida ? ` · quedan ${Math.ceil((PLAZO_PROMESA - p.edad) / 60)} min` : ''}</small>
      <div class="bs">${si ? `<button data-a="petsi:${p.id}">${si}</button><button data-a="petno:${p.id}" class="no">${no}</button>` : ''}<button data-a="pet:0" class="no">Cerrar</button></div>`;
    carta.style.display = 'block';
  }
  function boton(a, v) {
    if (a !== 'pet' && a !== 'petsi' && a !== 'petno') return false;
    const id = +v, p = mem().lista.find(q => q.id === id);
    if (a === 'pet') { if (!p || abierta === id) cerrar(); else abrir(id); return true; }
    if (!p) { cerrar(); return true; }
    if (p.tipo === 'ambicion') { quitar(p); A.resolverAmbicion(p.champ, a === 'petsi'); return true; }
    if (a === 'petsi') { p.prometida = true; p.edad = 0; A.avisa(`🤝 Diste tu palabra a ${p.quien}`); }
    else { quitar(p); A.animo(-4); A.avisa(`😤 ${p.quien} se fue refunfuñando`); }
    cerrar(); return true;
  }
  function limpiar() { cerrar(); botones.forEach(e => e.remove()); botones.clear(); if (decor) { A.escena.remove(decor); decor = null; } clima = ''; }
  return {tick, animar, boton, limpiar, ambicion, lealtad, nueva};
}
