// Emisarios: otros reinos y pueblos mandan a alguien con una propuesta. No interrumpe:
// camina hasta tu Ayuntamiento, espera, y contestas en Diplomacia cuando quieras.
export function crearEmisarios(A) {
  const figuras = new Map();               // id de la propuesta -> {o, mixer}
  const est = () => (A.S.emb = A.S.emb || {prox: 100, sig: 1, lista: []});
  const hex = t => '#' + A.EQUIPOS[t].hex.toString(16).padStart(6, '0');

  // ---------- qué puede pedir u ofrecer cada quien ----------
  function inventar() {
    const S = A.S, op = [];
    for (let t = 1; t < 4; t++) {
      if (!A.eq(t).vivo) continue;
      const d = S.dip[t], de = {team: t, nombre: A.EQUIPOS[t].nombre};
      if (d.estado === 'guerra') { op.push({...de, tipo: 'paz'}, {...de, tipo: 'paz'}); continue; }
      op.push({...de, tipo: 'comercio', ...A.uno([{doy: {madera: 120}, recibo: {oro: 70}}, {doy: {comida: 150}, recibo: {piedra: 100}}, {doy: {oro: 60}, recibo: {hierro: 80}}, {doy: {piedra: 80}, recibo: {comida: 160}}])});
      op.push({...de, tipo: 'regalo', recibo: A.uno([{comida: 120}, {madera: 100}, {oro: 40}])});
      if (d.estado !== 'alianza' && d.estado !== 'tributario' && S.tiempo > (S.paz || 0) * 0.5) op.push({...de, tipo: 'tributo', doy: {oro: 50, comida: 80}});
      if (d.estado !== 'alianza' && d.rel >= 55) op.push({...de, tipo: 'alianza'});
    }
    S.pueblos.forEach((p, n) => {
      if (p.dueno >= 0) return;
      const de = {pueblo: n, nombre: p.nombre};
      if (p.rel >= 60) op.push({...de, tipo: 'unirse', doy: {oro: 80}});
      else if (Math.random() < 0.35) op.push({...de, tipo: 'ayuda', doy: {comida: 100}});
    });
    return op.length ? A.uno(op) : null;
  }

  const texto = p => ({
    comercio: ['🛒', 'Propone un trueque', `Das ${A.costeTexto(p.doy || {})} y recibes ${A.costeTexto(p.recibo || {})}`],
    regalo:   ['🎁', 'Trae un presente', `Recibes ${A.costeTexto(p.recibo || {})}`],
    tributo:  ['💰', 'Exige tributo', `Pagas ${A.costeTexto(p.doy || {})} y hay 10 min de tregua. Si te niegas, se enoja`],
    paz:      ['🏳️', 'Quiere hacer la paz', 'Tregua de 10 minutos'],
    alianza:  ['🤝', 'Ofrece una alianza', 'Dejan de ser rivales'],
    ayuda:    ['🌽', 'Pide ayuda: hay hambre', `Das ${A.costeTexto(p.doy || {})} y gana confianza en ti`],
    unirse:   ['🏘️', 'Quiere unirse a tu reino', `Pagas ${A.costeTexto(p.doy || {})} por la ceremonia`]
  }[p.tipo]);

  function enviar(forzada) {
    const E = est(), p = forzada || inventar(), c = A.castilloDe(0);
    if (!p || !c || E.lista.length >= 3) return null;
    const [cx, cz] = A.sitio(c);
    const origen = p.pueblo !== undefined ? A.pos(A.S.pueblos[p.pueblo].i) : A.pos(A.BASES[p.team]);
    let dx = origen[0] - cx, dz = origen[1] - cz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    Object.assign(p, {id: E.sig++, dx, dz, lejos: Math.min(14, l), llego: false, queda: 300});
    E.lista.push(p);
    A.avisa(`📨 Viene un emisario de ${p.nombre}`);
    return p;
  }

  function quitarFigura(id) { const f = figuras.get(id); if (f) { A.escena.remove(f.o); figuras.delete(id); } }
  function sacar(p) { const E = est(); E.lista = E.lista.filter(q => q.id !== p.id); quitarFigura(p.id); }

  // carta flotante con el color de quien lo manda
  function carta(color) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = color; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill();
    x.font = '34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('📨', 32, 35);
    const s = new A.THREE.Sprite(new A.THREE.SpriteMaterial({map: new A.THREE.CanvasTexture(c), depthTest: false}));
    s.scale.set(0.55, 0.55, 1); s.position.y = 1.15; return s;
  }

  // posición en el mapa: camina en línea hacia el Ayuntamiento y se forma frente a él
  function dibujar(p, k, dt) {
    const c = A.castilloDe(0); if (!c) return;
    let f = figuras.get(p.id);
    if (!f) {
      const m = A.monigote('', 'explorador', p.team || 0, p.id), o = new A.THREE.Group();
      o.add(m.o, carta(p.team ? hex(p.team) : '#8a6a3a')); A.escena.add(o);
      figuras.set(p.id, f = {o, mixer: m.mixer, acciones: m.acciones, anim: ''});
    }
    const [cx, cz] = A.sitio(c), fin = [cx - 1.2 + k * 1.2, cz + 2.4];
    const t = p.llego ? 0 : Math.max(0, (p.lejos - 3) / 11);
    const x = fin[0] + p.dx * t * 11, z = fin[1] + p.dz * t * 11;
    f.o.position.set(x, A.altura(x, z), z);
    f.o.children[0].rotation.y = p.llego ? Math.PI : Math.atan2(-p.dx, -p.dz);
    const anim = p.llego ? 'Idle' : 'Walking_A';
    if (anim !== f.anim && f.acciones[anim]) { f.acciones[f.anim]?.fadeOut(0.2); f.acciones[anim].reset().fadeIn(0.2).play(); f.anim = anim; }
    f.mixer.update(dt);
  }

  function tick(dt) {
    const E = est();
    E.prox -= dt; if (E.prox <= 0) { E.prox = 200 + Math.random() * 140; enviar(); }
    for (const p of [...E.lista]) {
      if (!p.llego) { p.lejos -= dt * 0.8; if (p.lejos <= 3) { p.llego = true; A.avisa(`📨 ${p.nombre}: ${texto(p)[1].toLowerCase()}. Contesta en Diplomacia`); A.sfx.listo(); } }
      else { p.queda -= dt; if (p.queda <= 0) { if (p.team) A.S.dip[p.team].rel = Math.max(0, A.S.dip[p.team].rel - 3); A.avisa(`El emisario de ${p.nombre} se cansó de esperar`); sacar(p); } }
    }
  }
  // se llama en cada cuadro dibujado (la lógica va en tick)
  function animar(dt) {
    if (!A.S) return;
    const E = est();
    for (const id of [...figuras.keys()]) if (!E.lista.some(p => p.id === id)) quitarFigura(id);
    E.lista.forEach((p, k) => dibujar(p, k, dt));
  }

  function responder(id, si) {
    const E = est(), p = E.lista.find(q => q.id === id); if (!p) return;
    const S = A.S, R = A.eq(0).res, d = p.team ? S.dip[p.team] : null, pueblo = p.pueblo !== undefined ? S.pueblos[p.pueblo] : null;
    const rel = n => { if (d) d.rel = Math.max(0, Math.min(100, d.rel + n)); else if (pueblo) pueblo.rel = Math.max(0, Math.min(100, pueblo.rel + n)); };
    if (si) {
      if (p.doy && A.falta(p.doy)) { A.avisa('Te falta ' + A.falta(p.doy)); return; }
      for (const k in p.doy || {}) R[k] -= p.doy[k];
      for (const k in p.recibo || {}) R[k] += p.recibo[k];
      if (p.tipo === 'comercio') rel(8);
      if (p.tipo === 'regalo') rel(6);
      if (p.tipo === 'tributo' || p.tipo === 'paz') { d.estado = 'tregua'; d.t = 600; rel(10); A.calmar(p.team); }
      if (p.tipo === 'alianza') { d.estado = 'alianza'; rel(10); }
      if (p.tipo === 'ayuda') rel(25);
      if (p.tipo === 'unirse' && pueblo.dueno < 0) A.unir(p.pueblo);
      A.cronica(`${texto(p)[0]} Aceptaste la propuesta de ${p.nombre}.`);
    } else {
      if (p.tipo === 'tributo') rel(-18); else if (p.tipo === 'alianza') rel(-10); else if (p.tipo === 'ayuda' || p.tipo === 'unirse') rel(-10); else if (p.tipo !== 'regalo') rel(-2);
      A.cronica(`✋ Rechazaste la propuesta de ${p.nombre}.`);
    }
    A.respondiste?.(p, si);
    sacar(p);
  }

  const esperando = () => (A.S?.emb?.lista || []).filter(p => p.llego).length;
  function tarjetas() {
    const E = est();
    if (!E.lista.length) return '<div class="t vacio">📭 Sin emisarios por ahora. Cuando otro reino o pueblo quiera algo, mandará a alguien.</div>';
    return E.lista.map(p => {
      const [i, titulo, detalle] = texto(p), color = p.team ? hex(p.team) : '#b08a4a';
      return `<div class="t carta" style="border-left-color:${color}"><div class="cab"><i>${i}</i><div><b>${p.nombre}</b><small>${titulo}</small></div></div><p>${detalle}</p>`
        + (p.llego ? `<div class="par"><button data-a="emb:si:${p.id}" class="si">✔ Aceptar</button><button data-a="emb:no:${p.id}" class="nop">✖ Rechazar</button></div><small>Espera ${Math.ceil(p.queda / 60)} min</small>`
                   : '<small>🚶 Viene en camino…</small>') + '</div>';
    }).join('');
  }
  const limpiar = () => [...figuras.keys()].forEach(quitarFigura);
  return {tick, animar, responder, tarjetas, enviar, esperando, limpiar};
}
