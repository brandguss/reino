// Diseños propios de cada edificio. Cada tipo tiene su silueta, cambia con la era
// (1 Aldea · 2 Villa · 3 Ciudad · 4 Reino) y, combinado, forma un conjunto distinto.
// Las piezas móviles se marcan con o.ancla() para que animados.js las ponga ahí.
import * as THREE from 'three';

const PI = Math.PI, L = 2.2;
const MADERA = 0x8a6440, MADERA2 = 0x6d4c2e, PAJA = 0xc7a45c, TIERRA = 0x8a7052, HIERRO = 0x55575c, ORO = 0xe8b93a, FUEGO = 0xff8a2a, AGUA = 0x2c5a78;
const TELA = {blue:0x2f6fd0, red:0xb03a2a, green:0x2e8b57, yellow:0xd4a017};
const TEJA = {blue:0x3566c4, red:0xb8412c, green:0x2f9460, yellow:0xd09a22};

// ---------- materiales según la era ----------
function kit(o, t, c, E) {
  const madera = E.adobe ? 0xb58c62 : 0x93714c;
  const K = {t, c, E, tela:TELA[c], teja:TEJA[c], viga:E.viga,
    muro:  t === 1 ? [E.adobe ? 'liso' : 'madera', madera] : t === 2 ? [E.muro, E.yeso] : t === 3 ? ['piedra', E.piedra] : [E.adobe ? 'liso' : 'piedra', E.adobe ? 0xf3ead6 : 0xdcd2bb],
    base:  t === 1 ? ['madera', MADERA2] : ['piedra', E.piedra2],
    techo: t === 1 ? ['paja', 0xb99752] : t === 2 ? ['teja', 0xa4573a] : t === 3 ? ['teja', 0x555d6c] : ['teja', TEJA[c]]};
  const m = (x, y, z, w, h, d, col) => o.caja(K.muro[0], col ?? K.muro[1], w, h, d, x, y, z);
  K.m = m;
  // casa completa: zócalo, muros, entramado o esquinas y techo a dos aguas
  K.cuerpo = (x, z, w, d, h, {giro = 0, techo = 0, puerta = true, vent = true, chimenea = false} = {}) => {
    o.marco(x, z, giro, () => {
      o.caja(K.base[0], K.base[1], w + 0.08, 0.1, d + 0.08);
      m(0, 0.1, 0, w, h, d);
      if (t === 2) { for (const a of [-w / 2, 0, w / 2]) for (const b of [-d / 2, d / 2]) o.caja('madera', K.viga, 0.045, h, 0.03, a, 0.1, b); o.caja('madera', K.viga, w + 0.04, 0.04, d + 0.04, 0, 0.1 + h * 0.52, 0); }
      if (t >= 3) for (const a of [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) o.caja('piedra', E.piedra2, 0.1, h + 0.02, 0.1, a, 0.1, b);
      if (t === 4) o.caja('liso', ORO, w + 0.05, 0.028, d + 0.05, 0, 0.1 + h - 0.05, 0);
      const alto = techo || h * 0.55 + (t === 1 ? 0.2 : 0.14);
      o.techo(K.techo[0], K.techo[1], w + 0.05, alto, d + 0.2, 0, 0.1 + h, 0, 0, [K.muro[0], K.muro[1]]);
      if (puerta) o.puerta(w > 0.7 ? -w * 0.18 : 0, d / 2 + 0.02, 0, Math.min(0.36, h * 0.75), 0.2);
      if (vent && t > 1) { if (w > 0.5) o.ventana(w * 0.26, 0.26, d / 2 + 0.02); if (h > 0.6) for (const a of [-w * 0.24, w * 0.24]) o.ventana(a, 0.1 + h * 0.66, d / 2 + 0.02); o.ventana(w / 2 + 0.02, 0.26, 0, PI / 2).ventana(-w / 2 - 0.02, 0.26, 0, PI / 2); }
      if (chimenea) { const y = h + alto * 0.5; o.caja('piedra', E.piedra, 0.13, y + 0.22, 0.13, -w * 0.3, 0.1, -d * 0.22); o.ancla('humo', -w * 0.3, y + 0.38, -d * 0.22); }
    });
  };
  // torre: de postes en la aldea, de piedra con remate después
  K.torre = (x, z, r, h, {bandera = false} = {}) => {
    let tope;
    if (t === 1) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja('madera', K.viga, 0.06, h, 0.06, x + a * r * 0.7, 0, z + b * r * 0.7);
      o.caja('madera', MADERA, r * 2, 0.06, r * 2, x, h * 0.72, z); for (const b of [-1, 1]) { o.caja('madera', MADERA, r * 2, 0.12, 0.03, x, h * 0.72 + 0.06, z + b * r); o.caja('madera', MADERA, 0.03, 0.12, r * 2, x + b * r, h * 0.72 + 0.06, z); }
      o.cono('paja', 0xb99752, r * 1.6, r * 1.4, x, h, z, 4, PI / 4); tope = h + r * 1.4;
    } else {
      o.cil('piedra', t === 2 ? E.piedra : K.muro[1], r, r * 1.14, h, x, 0, z, t === 2 ? 8 : 14); o.cil('piedra', E.piedra2, r * 1.18, r * 1.18, 0.08, x, h - 0.03, z, t === 2 ? 8 : 14);
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; o.caja('liso', 0x1c1712, 0.05, 0.13, 0.04, x + Math.sin(a) * r * 1.03, h * 0.42 + k * 0.13, z + Math.cos(a) * r * 1.03, a); }
      if (t === 3) { o.almenas(E.piedra, r * 2.3, r * 2.3, x, h + 0.04, z, r * 0.62); tope = h + 0.15; }
      else { const ht = r * (t === 4 ? 2.9 : 1.9); o.cono(K.techo[0], K.techo[1], r * 1.34, ht, x, h + 0.05, z, 12); tope = h + ht; if (t === 4) o.cono('liso', ORO, 0.035, 0.18, x, tope, z, 6); }
    }
    if (bandera) o.ancla('bandera', x, tope + 0.42, z);
  };
  K.cerca = (x, z, largo, giro = 0) => { const n = Math.max(2, Math.round(largo / 0.3));
    for (let k = 0; k <= n; k++) { const s = (k / n - 0.5) * largo; o.caja(t >= 3 ? 'piedra' : 'madera', t >= 3 ? E.piedra2 : K.viga, t >= 3 ? 0.07 : 0.035, 0.2, t >= 3 ? 0.07 : 0.035, x + Math.cos(giro) * s, 0, z - Math.sin(giro) * s); }
    for (const y of [0.08, 0.15]) o.caja(t >= 3 ? 'piedra' : 'madera', t >= 3 ? E.piedra : MADERA, largo, 0.025, 0.022, x, y, z, giro); };
  K.muralla = (x, z, largo, giro = 0, h = 0.42) => o.marco(x, z, giro, () => {
    if (t === 1) { for (let a = -largo / 2 + 0.05; a < largo / 2; a += 0.11) { o.cil('madera', MADERA2, 0.05, 0.055, h, a, 0, 0, 6); o.cono('madera', 0x9a7750, 0.05, 0.1, a, h, 0, 6); } }
    else { o.caja('piedra', t === 2 ? E.piedra2 : E.piedra, largo, h, 0.14); o.almenas(E.piedra, largo, 0.16, 0, h, 0, 0.22); } });
  K.arbol = (x, z, h = 0.6) => { o.cil('madera', 0x6a4c30, 0.035, 0.05, h * 0.55, x, 0, z, 6); o.add('hoja', new THREE.IcosahedronGeometry(h * 0.36, 1), 0x55762f, x, h * 0.78, z); };
  K.barril = (x, z) => { o.cil('madera', 0x6d4a2a, 0.075, 0.075, 0.18, x, 0, z, 9); o.cil('liso', HIERRO, 0.079, 0.079, 0.018, x, 0.12, z, 9); };
  K.cajon = (x, y, z, s = 0.18) => { o.caja('madera', 0x9a7446, s, s, s, x, y, z, 0.3); o.caja('madera', K.viga, s + 0.01, 0.025, s + 0.01, x, y + s * 0.45, z, 0.3); };
  K.costal = (x, z) => { o.add('paja', new THREE.IcosahedronGeometry(0.085, 1).scale(1, 1.15, 1), 0xcfae6e, x, 0.09, z); o.cil('paja', 0x8a6a40, 0.018, 0.04, 0.05, x, 0.17, z, 6); };
  K.troncos = (x, z, n = 3, largo = 0.55, giro = 0) => o.marco(x, z, giro, () => { for (let k = 0; k < n * (n + 1) / 2; k++) { let f = 0, r = k; while (r >= n - f) { r -= n - f; f++; } o.add('madera', new THREE.CylinderGeometry(0.058, 0.058, largo, 9).rotateZ(PI / 2), 0x8b6038, 0, 0.06 + f * 0.1, (r + f / 2 - (n - 1) / 2) * 0.12); } });
  K.arco = (x, z, ancho, giro = 0, alto = 0.55) => o.marco(x, z, giro, () => { for (const a of [-ancho / 2, ancho / 2]) o.caja(t === 1 ? 'madera' : 'piedra', t === 1 ? K.viga : E.piedra, 0.11, alto, 0.11, a, 0, 0); o.caja(t === 1 ? 'madera' : 'piedra', t === 1 ? MADERA : E.piedra2, ancho + 0.2, 0.09, 0.15, 0, alto, 0); if (t >= 3) o.techo('teja', K.techo[1], ancho + 0.16, 0.14, 0.26, 0, alto + 0.09, 0); });
  K.toldo = (x, z, w, color, giro = 0) => o.marco(x, z, giro, () => { for (const a of [-w / 2, w / 2]) for (const b of [-0.16, 0.16]) o.caja('madera', K.viga, 0.03, b > 0 ? 0.36 : 0.46, 0.03, a, 0, b);
    for (let k = 0; k < 4; k++) o.caja('liso', k % 2 ? 0xede4cc : color, w / 4 + 0.012, 0.018, 0.46, -w / 2 + w / 8 + k * w / 4, 0.41, 0, 0, 0.3); o.caja('madera', MADERA, w, 0.14, 0.2, 0, 0.03, 0.05);
    for (let k = 0; k < 5; k++) o.add('paja', new THREE.IcosahedronGeometry(0.04, 0), [0xc0392b, 0xd4a017, 0x4f7a35, 0xcfae6e][k % 4], -w * 0.36 + k * w * 0.18, 0.2, 0.06); });
  K.yunque = (x, z) => { o.cil('madera', MADERA2, 0.08, 0.09, 0.14, x, 0, z, 8); o.caja('liso', HIERRO, 0.2, 0.07, 0.09, x, 0.14, z); };
  K.blanco = (x, z, giro = 0) => o.marco(x, z, giro, () => { for (const a of [-0.07, 0.07]) o.caja('madera', K.viga, 0.022, 0.32, 0.022, a, 0, -0.03); [[0.15, 0xc7a45c], [0.11, 0xece3cc], [0.07, 0xa83a2c], [0.028, 0xece3cc]].forEach(([r, col], k) => o.add('paja', new THREE.CylinderGeometry(r, r, 0.045 + k * 0.006, 14).rotateX(PI / 2), col, 0, 0.34, 0)); });
  K.muneco = (x, z) => { o.caja('madera', K.viga, 0.035, 0.4, 0.035, x, 0, z); o.caja('madera', K.viga, 0.3, 0.03, 0.03, x, 0.27, z); o.add('paja', new THREE.IcosahedronGeometry(0.08, 0), 0xb99a68, x, 0.46, z); o.caja('paja', 0xa9874a, 0.13, 0.16, 0.08, x, 0.2, z); };
  K.tienda = (x, z, r = 0.3, color = 0xcdbf9a) => { o.cono('liso', color, r, r * 1.35, x, 0, z, 7); o.caja('liso', 0x2a2118, r * 0.34, r * 0.6, 0.02, x, 0, z + r * 0.84, 0, -0.45); };
  K.surcos = (x, z, w, d, tipo = 0) => { o.caja('liso', TIERRA, w, 0.035, d, x, 0, z); for (let a = -w / 2 + 0.1; a < w / 2; a += 0.17) for (let b = -d / 2 + 0.09; b < d / 2; b += 0.13) {
    if (tipo === 0) o.caja('paja', 0xd6b44e, 0.045, 0.17 + ((a * 7 + b * 13) % 0.06), 0.045, x + a, 0.03, z + b);
    else if (tipo === 1) o.add('hoja', new THREE.IcosahedronGeometry(0.052, 0), 0x5b8f3c, x + a, 0.07, z + b);
    else o.add('hoja', new THREE.IcosahedronGeometry(0.035, 0), 0xc8622f, x + a, 0.06, z + b); } };
  K.pozo = (x, z) => { o.cil('piedra', E.piedra, 0.17, 0.19, 0.2, x, 0, z, 12); o.cil('liso', AGUA, 0.13, 0.13, 0.02, x, 0.19, z, 12); for (const a of [-0.15, 0.15]) o.caja('madera', K.viga, 0.03, 0.45, 0.03, x + a, 0, z); o.techo(K.techo[0], K.techo[1], 0.34, 0.12, 0.26, x, 0.45, z); };
  K.grua = (x, z, h = 0.9, giro = 0) => o.marco(x, z, giro, () => { o.caja('madera', K.viga, 0.08, h, 0.08, 0, 0, 0); o.caja('madera', MADERA, 0.62, 0.055, 0.055, 0.22, h - 0.05, 0); o.caja('madera', K.viga, 0.035, 0.42, 0.035, 0.14, h - 0.36, 0, 0, 0, -0.75); o.caja('liso', 0x3b2a1c, 0.008, 0.34, 0.008, 0.48, h - 0.38, 0); K.cajon(0.48, h - 0.54, 0, 0.16); });
  K.cupula = (x, y, z, r, color = ORO) => o.cupula(x, y, z, r, color);
  return K;
}

// ============================ CADA EDIFICIO ============================
// solo: un cuadro (±1.05; el frente +z queda libre para los trabajadores)
// hito / ala / union: las piezas del conjunto cuando se combinan
const D = {
  casa: {
    solo(o, K) { const t = K.t;
      if (t === 1) { o.cil(K.muro[0], K.muro[1], 0.44, 0.47, 0.4, -0.12, 0, -0.22, 12); o.cono('paja', 0xb99752, 0.66, 0.62, -0.12, 0.4, -0.22, 12); o.puerta(-0.12, 0.25, 0, 0.3, 0.2); o.ancla('humo', -0.12, 1.1, -0.22); K.cuerpo(0.6, -0.35, 0.36, 0.34, 0.24, {vent:false, puerta:false}); K.barril(0.5, 0.2); }
      else if (t === 2) { K.cuerpo(-0.08, -0.25, 0.9, 0.62, 0.42, {chimenea:true, techo:0.01}); o.caja('madera', K.viga, 1.06, 0.06, 0.74, -0.08, 0.5, -0.19); o.marco(-0.08, -0.19, 0, () => { K.m(0, 0.54, 0, 1.0, 0.36, 0.68); for (const a of [-0.5, -0.17, 0.17, 0.5]) o.caja('madera', K.viga, 0.04, 0.36, 0.03, a, 0.54, 0.345); o.techo(K.techo[0], K.techo[1], 1.05, 0.46, 0.9, 0, 0.9, 0, 0, K.muro); o.ventana(-0.25, 0.66, 0.35).ventana(0.25, 0.66, 0.35); }); K.cerca(0.72, 0.55, 0.55); }
      else if (t === 3) { for (const [x, h, col] of [[-0.45, 0.86, 0], [0.36, 1.08, 1]]) o.marco(x, -0.25, 0, () => { o.caja('piedra', K.E.piedra2, 0.82, 0.1, 0.72); K.m(0, 0.1, 0, 0.72, h, 0.64, col ? K.E.piedra : 0xb7a488); for (let p = 0; p < 4; p++) o.caja('piedra', K.E.piedra2, 0.62 - p * 0.15, 0.11, 0.08, 0, 0.1 + h + p * 0.11, 0.3); o.techo('teja', col ? K.techo[1] : 0x6b4038, 0.62, 0.44, 0.72, 0, 0.1 + h, -0.02, PI / 2); o.puerta(-0.12, 0.34); for (let y = 0.3; y < h; y += 0.3) o.ventana(0.17, y, 0.34); o.ventana(0, h + 0.2, 0.35); }); o.caja('piedra', K.E.piedra, 0.14, 0.5, 0.14, 0.55, 1.2, -0.45); o.ancla('humo', 0.55, 1.85, -0.45); }
      else { K.cuerpo(-0.22, -0.35, 1.0, 0.62, 0.72, {chimenea:true}); K.cuerpo(0.46, 0, 0.5, 0.56, 0.56, {giro:PI / 2, puerta:false}); K.torre(-0.72, 0.02, 0.23, 1.15, {bandera:true}); o.caja('piedra', K.muro[1], 0.6, 0.05, 0.28, -0.2, 0.42, 0.08); for (const x of [-0.45, 0.05]) o.cil('piedra', K.muro[1], 0.028, 0.032, 0.42, x, 0, 0.18, 8); K.arbol(0.82, 0.55, 0.5); } },
    hito(o, K) { K.pozo(0, 0.3); K.arbol(-0.62, 0.45, 0.85); o.cil('piedra', K.E.piedra2, 0.75, 0.75, 0.02, 0, 0, 0.3, 18); K.cuerpo(0.1, -0.6, 1.3, 0.56, K.t > 2 ? 0.72 : 0.5, {chimenea:true}); if (K.t >= 3) K.torre(0.78, -0.45, 0.2, 1.3, {bandera:true}); K.cerca(0.6, 0.85, 0.6); },
    ala(o, K, k) { const h = 0.34 + K.t * 0.07;
      if (k % 3 === 0) { K.cuerpo(-0.38, -0.35, 0.7, 0.55, h + 0.18, {chimenea:true}); K.cuerpo(0.52, 0.1, 0.55, 0.5, h - 0.06, {giro:-PI / 2}); K.surcos(-0.4, 0.55, 0.6, 0.4, 1); }
      else if (k % 3 === 1) { K.cuerpo(0, -0.45, 1.5, 0.52, h, {chimenea:true}); o.puerta(0.45, -0.17); for (const x of [-0.55, -0.1]) o.caja('liso', [0xede4cc, K.tela][x < -0.2 ? 0 : 1], 0.22, 0.2, 0.01, x, 0.3, 0.45); o.caja('madera', K.viga, 0.9, 0.01, 0.01, -0.32, 0.5, 0.45); for (const x of [-0.77, 0.13]) o.caja('madera', K.viga, 0.03, 0.52, 0.03, x, 0, 0.45); K.arbol(0.7, 0.45, 0.6); }
      else { K.cuerpo(0.15, -0.3, 0.6, 0.6, h + 0.42, {chimenea:true}); K.cuerpo(-0.6, 0.15, 0.5, 0.48, h - 0.1, {giro:PI / 2}); K.barril(0.65, 0.3); K.barril(0.78, 0.15); K.cerca(0.3, 0.8, 0.9); } },
    union(o, K) { o.caja('piedra', K.E.piedra2, 0.75, 0.015, 0.34, 0, 0, 0.3); K.arco(0, 0.3, 0.42, PI / 2, 0.5); }
  },
  granja: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.55, 0.2]) for (const z of [-0.75, -0.2]) o.caja('madera', K.viga, 0.06, 0.55, 0.06, x, 0, z); o.techo('paja', 0xb99752, 0.82, 0.34, 0.75, -0.17, 0.55, -0.47); o.cono('paja', PAJA, 0.24, 0.42, -0.3, 0, -0.45, 9); o.cono('paja', 0xd6b44e, 0.2, 0.34, 0.6, 0, -0.55, 9); K.surcos(0, 0.45, 1.6, 0.6, 0); }
      else { const h = t === 2 ? 0.85 : t === 3 ? 1.15 : 1.35, r = t === 2 ? 0.27 : 0.34;
        if (t === 2) { for (const a of [-1, 1]) o.caja('madera', K.viga, 0.07, 0.62, 0.07, -0.3 + a * 0.2, 0, -0.4, 0, 0, a * 0.3); K.m(-0.3, 0.45, -0.4, 0.46, 0.5, 0.42, MADERA); o.techo('paja', PAJA, 0.5, 0.24, 0.52, -0.3, 0.95, -0.4, PI / 2); }
        else { o.cil('piedra', K.muro[1], r * 0.82, r * 1.2, h, -0.3, 0, -0.4, 12); o.cono(K.techo[0], K.techo[1], r * 1.05, 0.42, -0.3, h, -0.4, 12); o.puerta(-0.3, -0.02); o.ventana(-0.3, h * 0.6, -0.11); }
        if (t === 4) { o.cil('madera', MADERA, 0.55, 0.55, 0.05, -0.3, 0.55, -0.4, 14); for (let k = 0; k < 10; k++) { const a = k * PI / 5; o.caja('madera', K.viga, 0.025, 0.18, 0.025, -0.3 + Math.sin(a) * 0.52, 0.6, -0.4 + Math.cos(a) * 0.52); } }
        o.ancla('aspas', -0.3, t === 2 ? 0.9 : h - 0.05, t === 2 ? -0.13 : -0.4 + r * 1.05);
        if (t >= 3) { o.cil(K.muro[0], K.muro[1], 0.28, 0.28, 0.8, 0.55, 0, -0.55, 12); o.cono(K.techo[0], K.techo[1], 0.34, 0.3, 0.55, 0.8, -0.55, 12); } else K.cuerpo(0.55, -0.55, 0.55, 0.44, 0.3, {vent:false});
        K.surcos(-0.45, 0.6, 0.75, 0.55, 0); K.surcos(0.45, 0.6, 0.75, 0.55, t > 2 ? 1 : 0); }
      o.ancla('gallinas', 0.45, 0, 0.15); },
    hito(o, K) { const h = 0.55 + K.t * 0.06, col = K.t === 1 ? 0x9a7750 : K.t === 2 ? 0xa23c2c : K.t === 3 ? K.E.piedra : 0xb03a2a, mat = K.t === 3 ? 'piedra' : 'madera';
      o.caja(K.base[0], K.base[1], 1.5, 0.08, 1.05, 0, 0, -0.35); o.caja(mat, col, 1.4, h, 0.95, 0, 0.08, -0.35);
      for (const l of [-1, 1]) o.caja(K.techo[0], K.techo[1], 1.55, 0.06, 0.42, 0, h + 0.2, -0.35 + l * 0.36, 0, l * 0.95);
      for (const l of [-1, 1]) o.caja(K.techo[0], K.techo[1], 1.55, 0.06, 0.34, 0, h + 0.43, -0.35 + l * 0.13, 0, l * 0.42);
      o.caja('madera', 0x4a2f18, 0.5, h * 0.82, 0.03, 0, 0.08, 0.135); for (const r of [-1, 1]) o.caja('liso', 0xede4cc, 0.035, h * 0.95, 0.012, 0, 0.06, 0.155, 0, 0, r * 0.62); o.ventana(0, h + 0.22, 0.13);
      o.cil(K.muro[0], K.muro[1], 0.2, 0.2, h + 0.55, -0.83, 0, -0.45, 12); o.cupula(-0.83, h + 0.55, -0.45, 0.2, K.teja); o.ancla('gallinas', 0.3, 0, 0.3); if (K.t >= 3) o.ancla('bandera', 0.6, h + 1.0, -0.35); K.cerca(-0.5, 0.85, 0.8); },
    ala(o, K, k) { const tipo = k % 3;
      if (tipo === 0) { K.surcos(0, -0.45, 1.75, 0.8, 0); K.surcos(0, 0.45, 1.75, 0.8, 0); o.caja('madera', K.viga, 0.03, 0.55, 0.03, 0, 0, 0); o.caja('madera', K.viga, 0.32, 0.025, 0.025, 0, 0.4, 0); o.add('paja', new THREE.IcosahedronGeometry(0.08, 0), 0xb99a68, 0, 0.6, 0); o.cono('paja', 0x6a4a2a, 0.13, 0.1, 0, 0.66, 0, 8); }
      else if (tipo === 1) { K.surcos(-0.48, 0, 0.8, 1.7, 1); K.surcos(0.48, 0, 0.8, 1.7, 2); o.caja('liso', AGUA, 0.1, 0.045, 1.75, 0, 0, 0); }
      else { for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.4]) { K.arbol(x, z, 0.75); for (const [a, b] of [[0.14, 0.12], [-0.13, 0.1], [0.02, -0.16]]) o.add('liso', new THREE.IcosahedronGeometry(0.035, 0), 0xc0392b, x + a, 0.6 + b * 0.3, z + b); } K.cajon(0, 0, 0.1); K.cajon(0.2, 0, 0.18, 0.14); } },
    union(o, K) { o.caja('liso', AGUA, 0.6, 0.03, 0.14, 0, 0.005, 0); for (const z of [-0.11, 0.11]) o.caja(K.base[0], K.base[1], 0.6, 0.07, 0.06, 0, 0, z); o.caja('madera', MADERA, 0.22, 0.04, 0.34, 0, 0.07, 0); }
  },
  aserradero: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.6, 0.4]) o.caja('madera', K.viga, 0.07, 0.62, 0.07, x, 0, -0.7); for (const x of [-0.6, 0.4]) o.caja('madera', K.viga, 0.07, 0.45, 0.07, x, 0, -0.1); o.caja('paja', 0xb99752, 1.2, 0.07, 0.85, -0.1, 0.55, -0.4, 0, 0.28); }
      else { for (const x of [-0.62, 0.42]) for (const z of [-0.75, -0.05]) o.caja(t > 2 ? 'piedra' : 'madera', t > 2 ? K.E.piedra : K.viga, 0.09, 0.66, 0.09, x, 0, z); K.m(-0.1, 0.02, -0.77, 1.1, 0.6, 0.06); o.techo(K.techo[0], K.techo[1], 1.16, t === 4 ? 0.2 : 0.36, 0.95, -0.1, 0.66, -0.4, 0, K.muro); }
      o.caja('madera', MADERA, 0.72, 0.05, 0.26, -0.1, 0.22, -0.35); for (const x of [-0.36, 0.16]) o.caja('madera', K.viga, 0.05, 0.22, 0.2, x, 0, -0.35); o.ancla('sierra', -0.1, 0.34, -0.3);
      if (t >= 3) { o.caja('liso', AGUA, 0.3, 0.03, 1.5, 0.82, 0, -0.2); o.ancla('rueda', 0.64, 0.4, -0.4, PI / 2); }
      if (t === 4) { K.cuerpo(-0.1, -0.55, 0.72, 0.42, 0.3, {puerta:false}); K.grua(-0.82, -0.2, 1.15, -0.4); o.ancla('humo', -0.3, 1.4, -0.6); }
      K.troncos(-0.55, 0.55, 3); K.troncos(0.5, 0.6, 2, 0.45, 0.5); },
    hito(o, K) { const h = 0.5 + K.t * 0.08; K.cuerpo(-0.15, -0.45, 1.3, 0.75, h, {vent:K.t > 1}); o.caja('liso', 0x1c1712, 0.7, h * 0.7, 0.02, -0.15, 0.1, -0.06); o.caja('liso', AGUA, 0.34, 0.035, 1.9, 0.82, 0, 0); o.ancla('rueda', 0.62, 0.52, -0.35, PI / 2);
      o.caja('madera', MADERA, 0.8, 0.05, 0.3, -0.2, 0.2, 0.25); for (const x of [-0.5, 0.1]) o.caja('madera', K.viga, 0.06, 0.2, 0.26, x, 0, 0.25); o.ancla('sierra', -0.2, 0.33, 0.3); if (K.t >= 3) K.torre(-0.85, -0.55, 0.2, 1.25, {bandera:true}); K.troncos(-0.45, 0.8, 2, 0.6); },
    ala(o, K, k) { if (k % 2 === 0) { K.troncos(-0.35, -0.45, 4, 0.8); K.troncos(-0.35, 0.3, 3, 0.8); K.grua(0.55, 0.1, 1.0 + K.t * 0.08, PI * 0.85); }
      else { for (const z of [-0.55, 0, 0.55]) { for (let p = 0; p < 5; p++) o.caja('madera', p % 2 ? 0xc99a62 : 0xb58650, 0.8, 0.035, 0.3, -0.3, 0.04 + p * 0.06, z); } K.toldo(0.55, 0, 0.55, 0x8a6a40, PI / 2); o.cil('madera', 0x8b6038, 0.11, 0.13, 0.1, 0.55, 0, 0.6, 9); o.caja('liso', HIERRO, 0.03, 0.2, 0.09, 0.55, 0.1, 0.6, 0, 0, 0.4); } },
    union(o, K) { for (const z of [-0.09, 0.09]) o.caja('liso', HIERRO, 1.0, 0.02, 0.025, 0, 0.02, z); for (let x = -0.45; x <= 0.45; x += 0.18) o.caja('madera', K.viga, 0.06, 0.02, 0.26, x, 0, 0); K.troncos(0, 0, 2, 0.45, PI / 2); }
  },
  mina: {
    solo(o, K, al) { const t = K.t;
      for (const [r, x, y, z] of [[0.5, -0.05, 0.18, -0.55], [0.36, -0.5, 0.08, -0.3], [0.34, 0.42, 0.08, -0.35], [0.27, 0, 0.55, -0.6]]) o.add('roca', rocaG(r, al), 0x8d857a, x, y, z);
      o.caja('liso', 0x0d0a08, 0.32, 0.36, 0.1, 0, 0, -0.06);
      if (t < 4) { for (const x of [-0.2, 0.2]) o.caja(t === 3 ? 'piedra' : 'madera', t === 3 ? K.E.piedra : MADERA, 0.08, 0.42, 0.11, x, 0, 0); o.caja('madera', MADERA, 0.54, 0.09, 0.13, 0, 0.4, 0); }
      else { K.arco(0, 0.03, 0.46, 0, 0.46); o.caja('liso', ORO, 0.16, 0.08, 0.02, 0, 0.5, 0.12); }
      if (t >= 2) { const h = 0.45 + t * 0.14; for (const a of [-1, 1]) o.caja('madera', K.viga, 0.06, h, 0.06, 0.66 + a * 0.17, 0, -0.1, 0, 0, a * 0.14); o.caja('madera', MADERA, 0.3, 0.07, 0.09, 0.66, h - 0.04, -0.1); o.ancla('rueda', 0.66, h + 0.06, -0.04); }
      if (t >= 3) { K.cuerpo(-0.68, -0.05, 0.4, 0.42, 0.34, {chimenea:true, giro:PI / 2}); }
      for (const x of [-0.08, 0.08]) o.caja('liso', HIERRO, 0.025, 0.02, 0.85, x, 0, 0.45); for (let k = 0; k < 6; k++) o.caja('madera', K.viga, 0.26, 0.012, 0.045, 0, 0, 0.1 + k * 0.15);
      o.ancla('carro', 0, 0, 0.15); K.barril(-0.6, 0.55); K.cajon(0.6, 0, 0.55); },
    hito(o, K, al) { for (const [r, x, y, z] of [[0.66, 0, 0.3, -0.55], [0.46, -0.62, 0.1, -0.3], [0.46, 0.62, 0.1, -0.3], [0.38, 0.08, 0.85, -0.6], [0.24, -0.1, 1.2, -0.62]]) o.add('roca', rocaG(r, al), 0x827a70, x, y, z);
      o.caja('liso', 0x0d0a08, 0.44, 0.46, 0.14, 0, 0, 0.06); K.arco(0, 0.16, 0.56, 0, 0.55); const h = 0.7 + K.t * 0.15; for (const a of [-1, 1]) o.caja('madera', K.viga, 0.07, h, 0.07, -0.72 + a * 0.2, 0, 0.2, 0, 0, a * 0.14); o.caja('madera', MADERA, 0.34, 0.08, 0.1, -0.72, h - 0.04, 0.2); o.ancla('rueda', -0.72, h + 0.06, 0.27); if (K.t >= 3) o.ancla('bandera', 0.1, 1.75, -0.62);
      for (const x of [-0.08, 0.08]) o.caja('liso', HIERRO, 0.025, 0.02, 0.75, x, 0, 0.6); o.ancla('carro', 0, 0, 0.3); },
    ala(o, K, k, al) { if (k % 2 === 0) { K.cuerpo(-0.35, -0.45, 0.8, 0.6, 0.42 + K.t * 0.05, {puerta:false}); o.cil('piedra', K.E.piedra2, 0.17, 0.24, 1.15 + K.t * 0.15, 0.45, 0, -0.5, 8); o.ancla('humo', 0.45, 1.35 + K.t * 0.15, -0.5); o.caja('liso', FUEGO, 0.2, 0.16, 0.02, -0.35, 0.16, -0.13); for (let x = -0.55; x <= 0.35; x += 0.18) o.caja('liso', x > 0 ? ORO : 0x9fb0c0, 0.14, 0.07, 0.08, x, 0, 0.45); }
      else { for (const [x, col] of [[-0.5, 0x8d8a85], [0.1, 0x5f6673], [0.65, 0xd9b44a]]) { o.cono('roca', col, 0.3, 0.36, x, 0, -0.3, 7); o.add('roca', rocaG(0.11, al), col, x + 0.18, 0.08, 0.05); } K.toldo(-0.35, 0.55, 0.6, 0x7a6a50); K.cajon(0.45, 0, 0.55); K.cajon(0.66, 0, 0.45, 0.15); } },
    union(o, K, al) { for (const z of [-0.09, 0.09]) o.caja('liso', HIERRO, 1.0, 0.022, 0.025, 0, 0.02, z + 0.55); for (let x = -0.45; x <= 0.45; x += 0.15) o.caja('madera', K.viga, 0.05, 0.02, 0.27, x, 0, 0.55); o.add('roca', rocaG(0.24, al), 0x8d857a, 0, 0.08, -0.55); }
  },
  granero: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.3, 0.3]) for (const z of [-0.65, -0.1]) o.cil('piedra', K.E.piedra, 0.07, 0.1, 0.2, x, 0, z, 8); o.caja('madera', MADERA, 0.85, 0.07, 0.75, 0, 0.2, -0.38); o.cil('paja', 0xb99a68, 0.36, 0.32, 0.45, 0, 0.27, -0.38, 10); o.cono('paja', 0xb99752, 0.52, 0.55, 0, 0.72, -0.38, 10); }
      else if (t === 2) { o.cil('piedra', K.E.piedra2, 0.52, 0.54, 0.12, 0, 0, -0.4, 14); o.cil('madera', 0xa9743c, 0.46, 0.46, 0.8, 0, 0.12, -0.4, 14); for (const y of [0.25, 0.55, 0.82]) o.cil('liso', HIERRO, 0.47, 0.47, 0.035, 0, y, -0.4, 14); o.cono(K.techo[0], K.techo[1], 0.56, 0.45, 0, 0.92, -0.4, 14); o.puerta(0, 0.07, 0, 0.34, 0.24); }
      else if (t === 3) { for (const x of [-0.55, -0.18, 0.18, 0.55]) for (const z of [-0.65, -0.15]) o.cil('piedra', K.E.piedra2, 0.06, 0.1, 0.24, x, 0, z, 8); o.caja('piedra', K.E.piedra2, 1.4, 0.07, 0.75, 0, 0.24, -0.4); K.m(0, 0.31, -0.4, 1.3, 0.55, 0.64); for (let x = -0.5; x <= 0.5; x += 0.2) o.caja('liso', 0x2a2018, 0.04, 0.34, 0.02, x, 0.42, -0.07); o.techo(K.techo[0], K.techo[1], 1.36, 0.36, 0.84, 0, 0.86, -0.4, 0, K.muro); o.caja('piedra', K.E.piedra, 0.035, 0.2, 0.035, -0.65, 1.22, -0.4); o.caja('piedra', K.E.piedra, 0.13, 0.035, 0.035, -0.65, 1.34, -0.4); }
      else { for (const x of [-0.45, 0.45]) { o.cil(K.muro[0], K.muro[1], 0.34, 0.38, 1.05, x, 0, -0.45, 14); o.cil('liso', ORO, 0.36, 0.36, 0.04, x, 1.03, -0.45, 14); o.cupula(x, 1.07, -0.45, 0.33, K.teja); o.ventana(x, 0.6, -0.08); } o.caja('madera', MADERA, 0.34, 0.14, 0.18, 0, 0.82, -0.45); o.puerta(-0.45, -0.07, 0, 0.32, 0.2); }
      o.ancla('costales', 0, 0, 0.55); o.ancla('gallinas', 0.5, 0, 0.5); K.cerca(-0.85, 0.2, 0.7, PI / 2); },
    hito(o, K) { const h = 1.25 + K.t * 0.18; o.cil('piedra', K.E.piedra2, 0.62, 0.66, 0.16, 0, 0, -0.35, 16); o.cil(K.muro[0], K.muro[1], 0.5, 0.55, h, 0, 0.16, -0.35, 16); for (let y = 0.45; y < h; y += 0.36) o.cil('madera', K.viga, 0.555, 0.555, 0.045, 0, y, -0.35, 16); o.cono(K.techo[0], K.techo[1], 0.68, 0.6, 0, h + 0.16, -0.35, 16); o.puerta(0, 0.2, 0, 0.42, 0.3); if (K.t >= 3) o.ancla('bandera', 0, h + 1.25, -0.35); o.ancla('costales', 0.1, 0, 0.55); K.costal(0.65, 0.4); K.costal(0.78, 0.2); },
    ala(o, K, k) { if (k % 2 === 0) { for (const [x, z, h] of [[-0.45, -0.45, 0.95], [0.4, -0.4, 0.75], [-0.05, 0.4, 0.55]]) { o.cil(K.muro[0], K.muro[1], 0.3, 0.32, h, x, 0, z, 12); o.cil('madera', K.viga, 0.325, 0.325, 0.04, x, h * 0.55, z, 12); if (K.t >= 3) o.cupula(x, h, z, 0.3, K.teja); else o.cono(K.techo[0], K.techo[1], 0.39, 0.34, x, h, z, 12); } }
      else { K.cuerpo(0, -0.45, 1.45, 0.6, 0.4, {puerta:false}); o.caja('liso', 0x1c1712, 0.5, 0.32, 0.02, 0, 0.1, -0.13); for (let x = -0.65; x <= 0.65; x += 0.22) K.costal(x, 0.25 + (x % 0.44 ? 0.16 : 0)); K.toldo(0.5, 0.65, 0.5, K.tela); } },
    union(o, K) { for (const x of [-0.3, 0.3]) o.caja('madera', K.viga, 0.05, 0.75, 0.05, x, 0, -0.4); o.caja('madera', MADERA, 1.05, 0.09, 0.18, 0, 0.75, -0.4); o.techo(K.techo[0], K.techo[1], 1.0, 0.11, 0.24, 0, 0.84, -0.4); }
  },
  bodega: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.65, 0.65]) for (const z of [-0.7, -0.1]) o.caja('madera', K.viga, 0.07, 0.55, 0.07, x, 0, z); o.techo('paja', 0xb99752, 1.4, 0.3, 0.8, 0, 0.55, -0.4); for (const x of [-0.4, -0.15, 0.12]) K.cajon(x, 0, -0.45, 0.22); K.barril(0.45, -0.45); }
      else { const h = t === 2 ? 0.5 : t === 3 ? 0.66 : 1.0; K.cuerpo(0, -0.42, 1.4, 0.72, h, {puerta:false, vent:false}); o.caja('liso', 0x1c1712, 0.4, 0.38, 0.03, 0, 0.1, -0.05); o.caja('madera', 0x6d4a2a, 0.2, 0.38, 0.04, -0.31, 0.1, -0.03, -0.5);
        if (t >= 3) { for (const x of [-0.45, 0.45]) o.ventana(x, h * 0.75, -0.05); o.caja('madera', K.viga, 0.07, 0.07, 0.42, 0, h + 0.22, 0.02); o.caja('liso', 0x3b2a1c, 0.01, 0.3, 0.01, 0, h - 0.07, 0.2); K.cajon(0, h - 0.24, 0.2, 0.15); }
        if (t === 4) { for (const x of [-0.45, 0, 0.45]) o.ventana(x, 0.55, -0.05); o.ancla('bandera', 0.72, h + 0.95, -0.42); K.grua(-0.85, 0.05, 1.1, 0.3); } }
      o.ancla('costales', 0, 0, 0.55, 1); K.troncos(0.65, 0.5, 2, 0.4, 0.3); K.barril(-0.75, 0.55); },
    hito(o, K) { const h = 0.75 + K.t * 0.1; K.cuerpo(-0.1, -0.45, 1.5, 0.85, h, {puerta:false}); o.caja('liso', 0x1c1712, 0.6, 0.5, 0.03, -0.1, 0.1, 0.0); K.arco(-0.1, 0.03, 0.62, 0, 0.52); K.grua(0.78, 0.15, 1.25 + K.t * 0.1, -PI * 0.55); o.ancla('costales', -0.1, 0, 0.6, 1); if (K.t >= 3) K.torre(-0.88, -0.55, 0.19, 1.35, {bandera:true}); },
    ala(o, K, k) { if (k % 2 === 0) { for (let x = -0.65; x <= 0.3; x += 0.2) for (let p = 0; p < 2; p++) o.add('madera', new THREE.CylinderGeometry(0.09, 0.09, 0.26, 10).rotateX(PI / 2), 0x7a5330, x + p * 0.1, 0.09 + p * 0.16, -0.5 + p * 0.02); for (const [x, y, z] of [[0.6, 0, -0.45], [0.6, 0.22, -0.45], [0.62, 0, -0.15], [-0.5, 0, 0.35], [-0.25, 0, 0.42]]) K.cajon(x, y, z, 0.22); o.techo(K.techo[0], K.techo[1], 1.7, 0.26, 0.75, -0.05, 0.62, -0.45); for (const x of [-0.85, 0.78]) o.caja('madera', K.viga, 0.06, 0.62, 0.06, x, 0, -0.15); K.troncos(0.4, 0.55, 3, 0.55); }
      else { for (const [x, col] of [[-0.5, 0x8d8a85], [0.5, 0x8b6038]]) { K.cerca(x, -0.75, 0.75); K.cerca(x, -0.05, 0.75); if (col === 0x8d8a85) for (let p = 0; p < 6; p++) o.caja('piedra', K.E.piedra, 0.19, 0.12, 0.17, x - 0.2 + (p % 3) * 0.2, p > 2 ? 0.12 : 0, -0.4); else K.troncos(x, -0.4, 3, 0.6); } K.toldo(0, 0.55, 0.9, K.tela); } },
    union(o, K) { o.caja('madera', MADERA, 1.0, 0.04, 0.34, 0, 0, -0.2); for (const x of [-0.3, 0.3]) for (const z of [-0.36, -0.04]) o.caja('madera', K.viga, 0.045, 0.45, 0.045, x, 0, z); o.techo(K.techo[0], K.techo[1], 0.75, 0.16, 0.5, 0, 0.45, -0.2); }
  },
  escuela: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (let k = 0; k < 6; k++) { const a = k * PI / 3; o.caja('madera', K.viga, 0.06, 0.55, 0.06, Math.sin(a) * 0.62, 0, -0.3 + Math.cos(a) * 0.55); } o.cono('paja', 0xb99752, 0.85, 0.42, 0, 0.55, -0.3, 6); for (const z of [-0.5, -0.2]) o.caja('madera', MADERA, 0.6, 0.09, 0.1, 0, 0, z); o.caja('piedra', K.E.piedra2, 0.3, 0.32, 0.05, 0, 0, -0.72); }
      else { if (t === 2) { K.cuerpo(0, -0.42, 1.25, 0.66, 0.55); o.caja('madera', K.viga, 0.24, 0.26, 0.24, 0, 0.98, -0.42); o.cono(K.techo[0], K.techo[1], 0.2, 0.26, 0, 1.24, -0.42, 4, PI / 4); o.add('liso', new THREE.IcosahedronGeometry(0.06, 0), ORO, 0, 1.12, -0.28); }
        else { o.caja('piedra', K.E.piedra2, 1.7, 0.12, 1.1, 0, 0, -0.35); K.m(0, 0.12, -0.55, 1.5, 0.62, 0.55); for (let x = -0.66; x <= 0.67; x += 0.22) o.cil('piedra', 0xe8e2d0, 0.032, 0.04, 0.44, x, 0.12, -0.08, 8); o.caja('piedra', 0xe8e2d0, 1.5, 0.08, 0.3, 0, 0.56, -0.15); o.techo(K.techo[0], K.techo[1], 1.55, 0.34, 0.75, 0, 0.74, -0.55, 0, K.muro);
          if (t === 4) { o.cil(K.muro[0], K.muro[1], 0.3, 0.32, 1.35, -0.55, 0, -0.55, 12); o.cupula(-0.55, 1.35, -0.55, 0.3, K.teja); o.cil('liso', 0xc9962f, 0.04, 0.055, 0.45, -0.42, 1.5, -0.42, 8); o.ancla('bandera', 0.72, 1.6, -0.55); } }
        for (const x of [-0.4, 0.4]) o.ventana(x, 0.36, t === 2 ? -0.08 : -0.27); }
      o.caja('madera', MADERA, 0.34, 0.035, 0.11, -0.7, 0.12, 0.5); for (const x of [-0.82, -0.58]) o.caja('madera', K.viga, 0.035, 0.12, 0.09, x, 0, 0.5); K.arbol(0.75, 0.45, 0.6); },
    hito(o, K) { const h = 1.1 + K.t * 0.22; o.caja('piedra', K.E.piedra2, 1.2, 0.12, 1.2, 0, 0, -0.3); o.cil(K.muro[0], K.muro[1], 0.42, 0.48, h, 0, 0.12, -0.35, 10); for (let y = 0.4; y < h; y += 0.4) o.ventana(0, y, 0.09); o.cil('piedra', K.E.piedra2, 0.52, 0.52, 0.08, 0, h + 0.1, -0.35, 14); o.cupula(0, h + 0.18, -0.35, 0.4, K.t >= 3 ? ORO : K.teja); o.cil('liso', 0xc9962f, 0.05, 0.07, 0.55, 0.18, h + 0.32, -0.2, 8);
      for (const l of [-1, 1]) K.cuerpo(l * 0.72, -0.4, 0.5, 0.55, 0.45, {puerta:false}); o.puerta(0, 0.12, 0, 0.42, 0.28); o.ancla('bandera', 0.55, 1.2, 0.3); },
    ala(o, K, k) { if (k % 2 === 0) { K.cuerpo(0, -0.55, 1.6, 0.55, 0.55 + K.t * 0.05, {puerta:false}); for (let x = -0.62; x <= 0.63; x += 0.25) o.caja('piedra', 0xe8e2d0, 0.05, 0.48, 0.05, x, 0.1, -0.22); o.puerta(0, -0.25); for (const x of [-0.45, 0.45]) { o.caja('madera', MADERA, 0.34, 0.14, 0.2, x, 0, 0.4); o.caja('liso', 0xede4cc, 0.14, 0.02, 0.11, x, 0.14, 0.4, 0.3); } }
      else { for (const [x, z, giro] of [[0, -0.75, 0], [-0.75, 0, PI / 2], [0.75, 0, PI / 2]]) o.marco(x, z, giro, () => { for (let a = -0.55; a <= 0.56; a += 0.27) o.cil('piedra', 0xe8e2d0, 0.03, 0.035, 0.4, a, 0, 0, 8); o.caja('piedra', K.E.piedra, 1.3, 0.07, 0.14, 0, 0.4, 0); o.techo(K.techo[0], K.techo[1], 1.3, 0.12, 0.24, 0, 0.47, 0); }); o.cil('hoja', 0x55762f, 0.45, 0.45, 0.02, 0, 0, 0.05, 14); o.cil('piedra', K.E.piedra, 0.05, 0.08, 0.3, 0, 0, 0.05, 8); o.cil('liso', 0xc9962f, 0.13, 0.13, 0.02, 0, 0.3, 0.05, 12); } },
    union(o, K) { for (const x of [-0.28, 0.28]) for (const z of [-0.5, -0.2]) o.cil('piedra', 0xe8e2d0, 0.032, 0.04, 0.48, x, 0, z, 8); o.techo(K.techo[0], K.techo[1], 0.8, 0.16, 0.5, 0, 0.48, -0.35); }
  },
  taberna: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.6, 0.45]) for (const z of [-0.7, -0.15]) o.caja('madera', K.viga, 0.055, 0.6, 0.055, x, 0, z); o.caja('liso', 0xcdbf9a, 1.2, 0.04, 0.75, -0.08, 0.6, -0.42, 0, 0.16); o.caja('madera', MADERA, 0.75, 0.2, 0.18, -0.08, 0, -0.42); o.cil('piedra', K.E.piedra2, 0.17, 0.19, 0.07, 0.6, 0, 0.3, 10); o.cono('liso', FUEGO, 0.09, 0.22, 0.6, 0.05, 0.3, 7); o.ancla('humo', 0.6, 0.45, 0.3); }
      else { K.cuerpo(-0.12, -0.42, 1.2, 0.68, t === 2 ? 0.52 : 0.82, {chimenea:true}); if (t >= 3) { o.caja('madera', MADERA, 1.26, 0.05, 0.24, -0.12, 0.52, -0.02); for (let x = -0.7; x <= 0.47; x += 0.19) o.caja('madera', K.viga, 0.025, 0.16, 0.025, x, 0.57, 0.08); o.caja('madera', K.viga, 1.26, 0.025, 0.03, -0.12, 0.73, 0.08); }
        o.caja('madera', K.viga, 0.035, 0.66, 0.035, 0.66, 0, 0.02); o.caja('madera', K.viga, 0.24, 0.03, 0.03, 0.78, 0.62, 0.02); o.caja('madera', 0xd8b04a, 0.18, 0.15, 0.025, 0.8, 0.43, 0.02);
        if (t === 4) { K.torre(-0.78, -0.55, 0.2, 1.25, {bandera:true}); o.ancla('banderines', 0, 0.85, 0.35, 1.5); } }
      o.cil('madera', MADERA, 0.16, 0.16, 0.035, -0.62, 0.18, 0.5, 10); o.cil('madera', K.viga, 0.03, 0.04, 0.18, -0.62, 0, 0.5, 6); K.barril(0.82, 0.45); K.barril(0.72, 0.62); },
    hito(o, K) { const h = 0.62 + K.t * 0.1; K.cuerpo(0, -0.5, 1.4, 0.72, h, {chimenea:true}); K.cuerpo(-0.66, 0.05, 0.62, 0.5, h - 0.14, {giro:PI / 2, puerta:false}); o.ancla('banderines', 0.1, 0.82, 0.3, 1.6); o.caja('madera', 0xd8b04a, 0.34, 0.2, 0.03, 0.42, h * 0.72, -0.11); K.barril(0.75, 0.1); K.barril(0.6, 0.22); if (K.t >= 3) o.ancla('bandera', 0.62, h + 0.95, -0.5); },
    ala(o, K, k) { if (k % 2 === 0) { for (const [x, z] of [[-0.45, -0.35], [0.45, -0.15], [-0.2, 0.45], [0.55, 0.6]]) { o.cil('madera', MADERA, 0.2, 0.2, 0.03, x, 0.2, z, 12); o.cil('madera', K.viga, 0.03, 0.05, 0.2, x, 0, z, 6); for (const a of [-0.28, 0.28]) o.cil('madera', 0x7a5330, 0.065, 0.065, 0.11, x + a, 0, z, 8); o.cil('liso', ORO, 0.025, 0.025, 0.06, x + 0.05, 0.23, z, 7); } K.arbol(0.55, -0.62, 0.9); K.cerca(-0.1, -0.85, 1.6); }
      else { K.cuerpo(-0.2, -0.5, 1.0, 0.62, 0.42, {vent:true}); for (let x = 0.45; x <= 0.8; x += 0.18) for (let p = 0; p < 2; p++) o.add('madera', new THREE.CylinderGeometry(0.085, 0.085, 0.4, 10).rotateX(PI / 2), 0x7a5330, x, 0.09 + p * 0.16, -0.45); o.cil('piedra', K.E.piedra2, 0.2, 0.22, 0.08, 0, 0, 0.45, 10); o.cono('liso', FUEGO, 0.11, 0.26, 0, 0.06, 0.45, 7); for (const a of [-0.38, 0.38]) o.caja('madera', MADERA, 0.12, 0.1, 0.45, a, 0, 0.45); o.ancla('humo', 0, 0.5, 0.45); } },
    union(o, K) { for (const x of [-0.45, 0.45]) o.caja('madera', K.viga, 0.035, 0.7, 0.035, x, 0, 0); o.caja('madera', K.viga, 0.9, 0.012, 0.012, 0, 0.66, 0); for (let x = -0.3; x <= 0.3; x += 0.2) o.add('liso', new THREE.IcosahedronGeometry(0.035, 0), 0xffc85a, x, 0.6, 0); }
  },
  panaderia: {
    solo(o, K) { const t = K.t, barro = 0xb4704a;
      const horno = (x, z, r) => { o.cil('piedra', K.E.piedra2, r * 1.1, r * 1.15, 0.14, x, 0, z, 12); o.add(t >= 3 ? 'piedra' : 'liso', new THREE.SphereGeometry(r, 12, 8, 0, PI * 2, 0, PI / 2), t >= 3 ? K.E.piedra : barro, x, 0.14, z); o.caja('liso', 0x1c1712, r * 0.7, r * 0.55, 0.04, x, 0.14, z + r * 0.93); o.caja('liso', FUEGO, r * 0.45, r * 0.22, 0.02, x, 0.15, z + r * 0.97); o.cil('piedra', K.E.piedra2, 0.05, 0.06, 0.2, x, 0.14 + r * 0.9, z - r * 0.3, 7); o.ancla('humo', x, 0.5 + r, z - r * 0.3); };
      if (t === 1) { horno(-0.1, -0.35, 0.42); for (const x of [0.4, 0.75]) for (const z of [-0.6, -0.1]) o.caja('madera', K.viga, 0.04, 0.45, 0.04, x, 0, z); o.techo('paja', 0xb99752, 0.45, 0.18, 0.6, 0.57, 0.45, -0.35); o.caja('madera', MADERA, 0.3, 0.16, 0.4, 0.57, 0, -0.35); }
      else { K.cuerpo(-0.28, -0.45, 0.85, 0.62, t === 2 ? 0.46 : t === 3 ? 0.62 : 0.82, {}); horno(0.5, -0.3, 0.32); if (t >= 3) horno(-0.75, 0.1, 0.22); if (t === 4) { K.toldo(-0.28, 0.0, 0.75, K.tela); o.ancla('bandera', -0.7, 1.75, -0.45); } }
      o.caja('madera', MADERA, 0.42, 0.035, 0.2, 0.1, 0.24, 0.45); for (const x of [-0.08, 0.28]) o.caja('madera', K.viga, 0.035, 0.24, 0.16, x, 0, 0.45); for (let k = 0; k < 4; k++) o.add('paja', new THREE.CapsuleGeometry(0.035, 0.07, 3, 7).rotateZ(PI / 2).rotateY(1.2), 0xcf8a3c, -0.04 + k * 0.1, 0.3, 0.45); K.costal(0.65, 0.4); K.costal(0.8, 0.25); },
    hito(o, K) { const r = 0.62; o.cil('piedra', K.E.piedra2, 0.72, 0.76, 0.18, 0, 0, -0.3, 16); o.add(K.t >= 3 ? 'piedra' : 'liso', new THREE.SphereGeometry(r, 16, 10, 0, PI * 2, 0, PI / 2), K.t >= 3 ? K.E.piedra : 0xb4704a, 0, 0.18, -0.3); o.caja('liso', 0x1c1712, 0.34, 0.3, 0.06, 0, 0.18, 0.28); o.caja('liso', FUEGO, 0.24, 0.14, 0.03, 0, 0.2, 0.31); K.arco(0, 0.32, 0.4, 0, 0.45);
      o.cil('piedra', K.E.piedra, 0.13, 0.17, 0.7 + K.t * 0.1, 0, 0.6, -0.55, 8); o.ancla('humo', 0, 1.5 + K.t * 0.1, -0.55); o.ancla('humo', 0.1, 1.45 + K.t * 0.1, -0.5); K.troncos(-0.75, 0.45, 3, 0.45, 0.3); K.costal(0.65, 0.5); K.costal(0.8, 0.3); if (K.t >= 3) o.ancla('bandera', -0.75, 1.4, -0.4); },
    ala(o, K, k) { if (k % 2 === 0) { K.cuerpo(0, -0.5, 1.35, 0.6, 0.48 + K.t * 0.06, {chimenea:true}); K.toldo(-0.45, 0.05, 0.55, K.tela); K.toldo(0.4, 0.05, 0.55, 0xc98a3c); }
      else { for (let x = -0.6; x <= 0.2; x += 0.2) for (let z = -0.6; z <= -0.2; z += 0.2) K.costal(x, z); o.cil('piedra', K.E.piedra, 0.22, 0.24, 0.14, 0.55, 0, -0.35, 12); o.cil('piedra', K.E.piedra2, 0.2, 0.2, 0.08, 0.55, 0.14, -0.35, 12); o.caja('madera', K.viga, 0.45, 0.03, 0.03, 0.72, 0.24, -0.35); o.caja('madera', MADERA, 0.9, 0.05, 0.3, -0.1, 0.24, 0.45); for (const x of [-0.48, 0.28]) o.caja('madera', K.viga, 0.05, 0.24, 0.26, x, 0, 0.45); for (let n = 0; n < 7; n++) o.add('paja', new THREE.IcosahedronGeometry(0.055, 1).scale(1, 0.7, 1), 0xd99a4a, -0.45 + n * 0.12, 0.32, 0.45); } },
    union(o, K) { K.toldo(0, -0.2, 0.7, K.tela, 0); }
  },
  cuartel: {
    solo(o, K) { const t = K.t;
      if (t === 1) { K.tienda(-0.45, -0.45, 0.42); K.tienda(0.45, -0.55, 0.34, 0xb9a67e); K.muralla(0, -0.95, 1.8, 0, 0.32); o.ancla('bandera', 0, 1.15, -0.6); }
      else if (t === 2) { K.cuerpo(0, -0.5, 1.45, 0.62, 0.44, {vent:false}); K.muralla(-0.92, -0.15, 1.3, PI / 2, 0.3); K.muralla(0.92, -0.15, 1.3, PI / 2, 0.3); K.torre(0.7, -0.55, 0.2, 1.0, {bandera:true}); for (const x of [-0.45, 0.45]) o.cil('liso', K.tela, 0.11, 0.11, 0.025, x, 0.35, -0.17, 10); }
      else if (t === 3) { o.caja('piedra', K.E.piedra2, 1.7, 0.1, 0.9, 0, 0, -0.5); K.m(0, 0.1, -0.5, 1.6, 0.66, 0.74); o.almenas(K.E.piedra, 1.66, 0.8, 0, 0.76, -0.5, 0.21); o.puerta(0, -0.12, 0, 0.44, 0.34); for (const x of [-0.55, -0.3, 0.3, 0.55]) o.caja('liso', 0x1c1712, 0.05, 0.22, 0.02, x, 0.38, -0.12); for (const x of [-0.6, 0.6]) o.ancla('bandera', x, 1.35, -0.5); }
      else { K.m(0, 0, -0.55, 1.05, 0.9, 0.62); o.almenas(K.E.piedra, 1.1, 0.68, 0, 0.9, -0.55, 0.2); o.puerta(0, -0.23, 0, 0.5, 0.34); for (const x of [-0.7, 0.7]) K.torre(x, -0.52, 0.3, 1.25, {bandera:true}); o.caja('liso', K.tela, 0.24, 0.44, 0.02, 0, 0.55, -0.22); o.caja('liso', ORO, 0.28, 0.035, 0.03, 0, 0.98, -0.22); }
      K.muneco(-0.6, 0.5); for (const x of [0.5, 0.62, 0.74]) { o.caja('madera', MADERA, 0.018, 0.42, 0.018, x, 0, 0.5, 0, -0.18); o.cono('liso', 0xaeb4bc, 0.03, 0.09, x, 0.42, 0.42, 4); } o.caja('madera', K.viga, 0.36, 0.03, 0.03, 0.62, 0.26, 0.45); },
    hito(o, K) { const h = 0.8 + K.t * 0.22; if (K.t === 1) { K.tienda(0, -0.3, 0.7, 0xb03a2a); o.ancla('bandera', 0, 1.55, -0.3); }
      else { o.caja('piedra', K.E.piedra2, 1.35, 0.14, 1.2, 0, 0, -0.3); K.m(0, 0.14, -0.3, 1.15, h, 1.0); o.almenas(K.E.piedra, 1.22, 1.06, 0, h + 0.14, -0.3, 0.2); o.puerta(0, 0.21, 0, 0.5, 0.34); for (const x of [-0.3, 0.3]) o.ventana(x, h * 0.72, 0.21);
        for (const [x, z] of [[-0.6, 0.18], [0.6, 0.18], [-0.6, -0.8], [0.6, -0.8]]) K.torre(x, z, 0.17, h + 0.3, {bandera:K.t === 4 && z > 0}); if (K.t >= 3) { o.cono(K.techo[0], K.techo[1], 0.55, 0.55, 0, h + 0.22, -0.3, 4, PI / 4); o.ancla('bandera', 0, h + 1.2, -0.3); } else o.ancla('bandera', 0, h + 0.8, -0.3); }
      K.muneco(0.6, 0.7); },
    ala(o, K, k) { if (k % 2 === 0) { o.cil('liso', 0xb59a70, 0.85, 0.85, 0.02, 0, 0, 0.05, 18); for (const [x, z] of [[-0.4, -0.2], [0.3, -0.35], [0.05, 0.35]]) K.muneco(x, z); K.blanco(-0.6, 0.45, 0.5); K.tienda(0.55, 0.45, 0.28); }
      else { K.cuerpo(0, -0.45, 1.5, 0.55, 0.36 + K.t * 0.07, {vent:false}); for (const x of [-0.5, 0, 0.5]) o.cil('liso', K.tela, 0.1, 0.1, 0.025, x, 0.3, -0.15, 10); for (let x = -0.6; x <= 0.6; x += 0.15) { o.caja('madera', MADERA, 0.016, 0.45, 0.016, x, 0, 0.3, 0, -0.15); o.cono('liso', 0xaeb4bc, 0.025, 0.08, x, 0.44, 0.23, 4); } o.caja('madera', K.viga, 1.35, 0.03, 0.03, 0, 0.3, 0.26); } },
    union(o, K) { o.caja('liso', 0xb59a70, 0.7, 0.018, 0.55, 0, 0, 0.1); },
    borde(o, K, i) { K.muralla(1.02, 0, 2.04, PI / 2, 0.3 + K.t * 0.05); }, esquina(o, K, x, z) { K.torre(x, z, 0.16, 0.62 + K.t * 0.12); }
  },
  arqueria: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const x of [-0.6, 0.1]) for (const z of [-0.7, -0.2]) o.caja('madera', K.viga, 0.045, 0.5, 0.045, x, 0, z); o.caja('paja', 0xb99752, 0.85, 0.06, 0.65, -0.25, 0.5, -0.45, 0, 0.22); }
      else { for (let x = -0.85; x <= 0.45; x += 0.325) o.caja(t > 2 ? 'piedra' : 'madera', t > 2 ? K.E.piedra : K.viga, 0.06, 0.52, 0.06, x, 0, -0.35); K.m(-0.2, 0, -0.72, 1.35, 0.55, 0.12); o.techo(K.techo[0], K.techo[1], 1.38, 0.24, 0.66, -0.2, 0.54, -0.5, 0, K.muro);
        if (t >= 3) K.torre(0.7, -0.6, 0.23, t === 3 ? 1.3 : 1.5, {bandera:true}); if (t === 4) { K.torre(-0.88, -0.65, 0.17, 1.15, {bandera:true}); o.caja('liso', ORO, 1.36, 0.035, 0.05, -0.2, 0.52, -0.18); } }
      for (const x of [-0.6, -0.3]) { o.cil('madera', 0x7a5330, 0.05, 0.05, 0.16, x, 0, -0.5, 8); for (let k = 0; k < 4; k++) o.caja('madera', 0xede4cc, 0.008, 0.16, 0.008, x + (k - 1.5) * 0.02, 0.14, -0.5); }
      K.blanco(0.88, 0.75, -0.65); K.blanco(0.45, 0.95, -0.3); if (t >= 2) K.blanco(0.92, 0.3, -1.1); },
    hito(o, K) { const h = 1.1 + K.t * 0.2; K.torre(0, -0.45, 0.42, h, {bandera:true}); for (const l of [-1, 1]) { for (const x of [0.5, 0.92]) o.caja('madera', K.viga, 0.05, 0.45, 0.05, l * x, 0, -0.35); o.techo(K.techo[0], K.techo[1], 0.52, 0.18, 0.5, l * 0.7, 0.45, -0.45); } o.caja('madera', MADERA, 0.55, 0.05, 0.3, 0, h * 0.55, -0.05); K.blanco(0.75, 0.7, -0.5); K.blanco(-0.75, 0.7, 0.5); },
    ala(o, K, k) { if (k % 2 === 0) { for (const x of [-0.55, 0, 0.55]) { K.blanco(x, -0.75); o.caja('liso', 0xb59a70, 0.3, 0.018, 1.4, x, 0, 0); o.caja('madera', MADERA, 0.32, 0.03, 0.04, x, 0.02, 0.7); } o.caja('paja', 0xc7a45c, 1.75, 0.34, 0.12, 0, 0, -0.93); }
      else { for (let x = -0.75; x <= 0.76; x += 0.5) o.caja('madera', K.viga, 0.05, 0.5, 0.05, x, 0, -0.2); K.m(0, 0, -0.65, 1.6, 0.55, 0.14); o.techo(K.techo[0], K.techo[1], 1.65, 0.24, 0.65, 0, 0.52, -0.42, 0, K.muro); for (const x of [-0.5, 0, 0.5]) { o.caja('madera', MADERA, 0.035, 0.34, 0.035, x, 0, -0.45); o.add('madera', new THREE.TorusGeometry(0.11, 0.012, 5, 10, PI), 0x6a4526, x, 0.34, -0.45, 0, 0, -PI / 2); } K.costal(-0.6, 0.5); K.blanco(0.5, 0.5, -0.2); } },
    union(o, K) { K.cerca(0, 0.6, 0.6); K.cerca(0, -0.85, 0.6); }
  },
  herreria: {
    solo(o, K) { const t = K.t;
      const chimenea = (x, z, h, r = 0.15) => { o.cil('piedra', K.E.piedra2, r * 0.8, r, h, x, 0, z, 8); o.cil('piedra', K.E.piedra, r, r, 0.07, x, h, z, 8); o.ancla('humo', x, h + 0.2, z); };
      if (t === 1) { for (const x of [-0.55, 0.4]) for (const z of [-0.65, -0.05]) o.caja('madera', K.viga, 0.055, 0.55, 0.055, x, 0, z); o.techo('paja', 0xb99752, 1.05, 0.26, 0.75, -0.07, 0.55, -0.35); chimenea(-0.45, -0.55, 0.85, 0.14); }
      else { K.m(-0.1, 0, -0.62, 1.3, 0.62, 0.42); for (const x of [-0.75, 0.55]) o.caja('piedra', K.E.piedra, 0.11, 0.62, 0.11, x, 0, -0.02); o.techo(K.techo[0], K.techo[1], 1.36, 0.34, 0.95, -0.1, 0.62, -0.38, 0, K.muro);
        chimenea(-0.6, -0.65, t === 2 ? 1.25 : 1.55); if (t >= 3) chimenea(0.3, -0.68, 1.35, 0.13); if (t === 4) { chimenea(0.74, -0.45, 1.6, 0.2); o.caja('liso', FUEGO, 0.02, 0.18, 0.16, 0.92, 0.25, -0.4); o.ancla('bandera', -0.8, 1.7, -0.1); } }
      o.caja('piedra', K.E.piedra2, 0.46, 0.2, 0.34, -0.38, 0, -0.34); o.caja('liso', FUEGO, 0.32, 0.03, 0.2, -0.38, 0.2, -0.34); o.ancla('fuego', -0.2, 0.5, -0.05);
      K.yunque(0.12, 0.0); o.cil('madera', 0x6d4a2a, 0.11, 0.11, 0.16, 0.45, 0, -0.2, 10); o.cil('liso', AGUA, 0.09, 0.09, 0.01, 0.45, 0.16, -0.2, 10);
      o.caja('madera', MADERA, 0.04, 0.34, 0.46, -0.85, 0, 0.3); for (let k = 0; k < 3; k++) o.caja('liso', 0xaeb4bc, 0.02, 0.3, 0.025, -0.8, 0.1, 0.16 + k * 0.14, 0, 0, -0.15); K.cajon(0.72, 0, 0.5); },
    hito(o, K) { const h = 1.55 + K.t * 0.25; o.caja('piedra', K.E.piedra2, 0.95, 0.7, 0.85, 0, 0, -0.45); o.cil('piedra', K.E.piedra, 0.24, 0.44, h - 0.7, 0, 0.7, -0.45, 8); o.cil('liso', HIERRO, 0.3, 0.3, 0.08, 0, h - 0.04, -0.45, 8); o.cono('liso', FUEGO, 0.17, 0.3, 0, h, -0.45, 7); o.ancla('humo', 0, h + 0.4, -0.45); o.ancla('humo', 0.1, h + 0.3, -0.4);
      o.caja('liso', 0x1c1712, 0.4, 0.38, 0.03, 0, 0.08, -0.01); o.caja('liso', FUEGO, 0.3, 0.2, 0.02, 0, 0.1, 0.01); o.ancla('fuego', 0, 0.5, 0.4); K.arco(0, 0.04, 0.46, 0, 0.5); K.yunque(-0.55, 0.45); K.yunque(0.5, 0.55); o.add('madera', new THREE.CylinderGeometry(0.14, 0.14, 0.5, 8).rotateZ(PI / 2), 0x6d4a2a, -0.72, 0.16, -0.4); if (K.t >= 3) o.ancla('bandera', 0.8, 1.35, -0.6); },
    ala(o, K, k) { if (k % 2 === 0) { K.cuerpo(0, -0.55, 1.4, 0.5, 0.45 + K.t * 0.05, {chimenea:true, puerta:false}); o.caja('liso', 0x1c1712, 0.8, 0.36, 0.02, 0, 0.1, -0.29); K.yunque(-0.3, 0.1); K.yunque(0.35, 0.1); K.barril(0.7, 0.2); o.ancla('fuego', 0, 0.45, -0.1); }
      else { for (const z of [-0.45, 0.25]) { o.caja('madera', MADERA, 1.2, 0.045, 0.045, 0, 0.36, z); for (const x of [-0.6, 0.6]) o.caja('madera', K.viga, 0.05, 0.4, 0.05, x, 0, z); for (let x = -0.45; x <= 0.46; x += 0.3) { if (z < 0) o.cil('liso', K.tela, 0.12, 0.12, 0.03, x, 0.14, z + 0.04, 10); else { o.caja('liso', 0xcfd8e0, 0.03, 0.34, 0.015, x, 0.05, z + 0.04); o.caja('liso', ORO, 0.11, 0.028, 0.03, x, 0.34, z + 0.04); } } } for (let p = 0; p < 6; p++) o.caja('liso', 0x9fb0c0, 0.18, 0.06, 0.09, -0.6 + (p % 3) * 0.21, p > 2 ? 0.06 : 0, 0.68); o.cono('roca', 0x26262a, 0.28, 0.28, 0.55, 0, 0.6, 7); } },
    union(o, K) { o.caja('madera', MADERA, 1.0, 0.05, 0.16, 0, 0.42, -0.45, 0, 0, 0.12); for (const x of [-0.35, 0.35]) o.caja('madera', K.viga, 0.045, 0.44, 0.045, x, 0, -0.45); o.cono('roca', 0x26262a, 0.22, 0.2, 0, 0, -0.45, 7); }
  },
  establo: {
    solo(o, K) { const t = K.t, h = t === 1 ? 0.42 : t === 2 ? 0.52 : t === 3 ? 0.6 : 0.72;
      if (t === 1) { for (const x of [-0.75, 0.05]) for (const z of [-0.8, -0.35]) o.caja('madera', K.viga, 0.05, h, 0.05, x, 0, z); o.caja('paja', 0xb99752, 0.95, 0.07, 0.65, -0.35, h, -0.57, 0, 0.2); }
      else { K.m(0.05, 0, -0.66, 1.5, h, 0.46); for (const x of [-0.45, 0.05, 0.55]) { o.caja('liso', 0x1c1712, 0.32, 0.36, 0.02, x, 0.02, -0.42); o.caja('madera', 0x8b6540, 0.32, 0.17, 0.035, x, 0.02, -0.4); if (t >= 3) o.caja('piedra', K.E.piedra2, 0.38, 0.06, 0.05, x, 0.38, -0.41); }
        o.techo(t === 2 ? 'paja' : K.techo[0], t === 2 ? PAJA : K.techo[1], 1.56, 0.34, 0.68, 0.05, h, -0.64, 0, K.muro);
        if (t === 4) { o.caja(K.muro[0], K.muro[1], 0.34, 0.45, 0.34, 0.05, h + 0.18, -0.64); o.add('liso', new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14).rotateX(PI / 2), 0xf4efe0, 0.05, h + 0.45, -0.46); o.cupula(0.05, h + 0.63, -0.64, 0.2, K.teja); o.ancla('bandera', 0.75, h + 0.95, -0.64); } }
      K.cerca(-0.55, 0.95, 0.85); K.cerca(0.55, 0.95, 0.85); K.cerca(-0.98, 0.3, 1.25, PI / 2); K.cerca(0.98, 0.3, 1.25, PI / 2);
      o.ancla('caballo', -0.55, 0, 0.2); o.cono('paja', PAJA, 0.19, 0.26, 0.7, 0, -0.1, 8); o.caja('madera', MADERA, 0.4, 0.09, 0.16, 0.5, 0, 0.5); o.caja('liso', AGUA, 0.36, 0.01, 0.12, 0.5, 0.09, 0.5); K.costal(0.8, 0.2); },
    hito(o, K) { const h = 0.6 + K.t * 0.1; K.cuerpo(-0.55, -0.45, 0.62, 0.9, h, {puerta:false, vent:false}); K.cuerpo(0.55, -0.45, 0.62, 0.9, h, {puerta:false, vent:false}); K.m(0, 0.1, -0.7, 0.5, h + 0.42, 0.45); K.arco(0, -0.46, 0.36, 0, h); o.add('liso', new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14).rotateX(PI / 2), 0xf4efe0, 0, h + 0.34, -0.46); if (K.t >= 3) o.cupula(0, h + 0.52, -0.7, 0.26, K.teja); else o.cono(K.techo[0], K.techo[1], 0.4, 0.42, 0, h + 0.52, -0.7, 4, PI / 4); o.ancla('bandera', 0, h + 1.45, -0.7);
      for (const x of [-0.55, 0.55]) { o.caja('liso', 0x1c1712, 0.34, 0.36, 0.02, x, 0.1, 0.01); o.caja('madera', 0x8b6540, 0.34, 0.17, 0.035, x, 0.1, 0.03); } o.ancla('caballo', 0.45, 0, 0.55); },
    ala(o, K, k) { K.cerca(0, -0.85, 1.7); K.cerca(0, 0.85, 1.7); if (k % 2 === 0) { o.ancla('caballo', -0.3, 0, -0.2); o.ancla('caballo', 0.4, 0, 0.3); o.cono('paja', PAJA, 0.26, 0.36, 0.55, 0, -0.5, 8); o.caja('madera', MADERA, 0.55, 0.1, 0.18, -0.45, 0, 0.55); o.caja('liso', AGUA, 0.5, 0.01, 0.14, -0.45, 0.1, 0.55); }
      else { o.cil('liso', 0xb59a70, 0.72, 0.72, 0.02, 0, 0, 0, 18); for (let n = 0; n < 12; n++) { const a = n * PI / 6; o.caja('madera', K.viga, 0.035, 0.2, 0.035, Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72); } for (const [x, a] of [[-0.3, 0.2], [0.3, -0.2]]) { o.caja('madera', 0xede4cc, 0.4, 0.035, 0.035, x, 0.16, a); for (const s of [-0.18, 0.18]) o.caja('madera', K.tela, 0.04, 0.22, 0.04, x + s, 0, a); } o.ancla('caballo', 0, 0, -0.4); } },
    union(o, K) { o.caja('liso', TIERRA, 0.65, 0.015, 0.7, 0, 0, 0); }
  },
  mercado: {
    solo(o, K) { const t = K.t;
      if (t === 1) { for (const [x, z, col] of [[-0.45, -0.45, 0xb99a68], [0.45, -0.35, K.tela]]) { o.caja('liso', col, 0.6, 0.015, 0.5, x, 0, z); for (let k = 0; k < 6; k++) o.add('paja', new THREE.IcosahedronGeometry(0.06, 0), [0xc0392b, 0xd4a017, 0x4f7a35][k % 3], x - 0.18 + (k % 3) * 0.18, 0.05, z - 0.08 + (k > 2 ? 0.16 : 0)); } K.cajon(0, 0, -0.75, 0.22); }
      else if (t === 2) { K.toldo(-0.5, -0.45, 0.68, K.tela); K.toldo(0.42, -0.55, 0.68, 0xd4a017); K.toldo(-0.05, -0.05, 0.55, 0x4f7a35); o.ancla('banderines', 0, 0.85, 0.3, 1.6); }
      else { for (const x of [-0.7, -0.23, 0.23, 0.7]) for (const z of [-0.75, -0.15]) o.cil('piedra', t === 4 ? 0xe8e2d0 : K.E.piedra, 0.045, 0.055, 0.6, x, 0, z, 8); o.caja('piedra', K.E.piedra2, 1.55, 0.09, 0.75, 0, 0.6, -0.45); o.techo(K.techo[0], K.techo[1], 1.55, 0.4, 0.92, 0, 0.69, -0.45, 0, K.muro); K.toldo(-0.4, -0.3, 0.55, K.tela); K.toldo(0.4, -0.3, 0.55, 0xd4a017);
        if (t === 4) { o.cil(K.muro[0], K.muro[1], 0.22, 0.22, 0.35, 0, 0.95, -0.45, 12); o.cupula(0, 1.3, -0.45, 0.24, ORO); o.ancla('bandera', 0.75, 1.55, -0.45); } o.ancla('banderines', 0, 0.85, 0.25, 1.6); }
      K.barril(0.85, 0.3); K.costal(-0.85, 0.25); },
    hito(o, K) { o.cil('piedra', K.E.piedra2, 0.92, 0.92, 0.05, 0, 0, -0.1, 18); if (K.t === 1) { K.tienda(0, -0.3, 0.62, K.tela); }
      else { const h = 0.6 + K.t * 0.07; for (let n = 0; n < 8; n++) { const a = n * PI / 4; o.cil('piedra', 0xe8e2d0, 0.045, 0.055, h, Math.sin(a) * 0.62, 0, -0.25 + Math.cos(a) * 0.62, 8); } o.cil('piedra', K.E.piedra, 0.72, 0.72, 0.09, 0, h, -0.25, 8); if (K.t >= 3) { o.cil(K.muro[0], K.muro[1], 0.45, 0.45, 0.22, 0, h + 0.09, -0.25, 8); o.cupula(0, h + 0.31, -0.25, 0.48, K.t === 4 ? ORO : K.teja); o.ancla('bandera', 0, h + 1.55, -0.25); } else o.cono(K.techo[0], K.techo[1], 0.85, 0.55, 0, h + 0.09, -0.25, 8); }
      o.cil('piedra', K.E.piedra, 0.22, 0.25, 0.16, 0, 0, -0.25, 12); o.cil('liso', 0x3f86a8, 0.18, 0.18, 0.02, 0, 0.15, -0.25, 12); o.cil('piedra', K.E.piedra2, 0.035, 0.05, 0.3, 0, 0.15, -0.25, 8); o.ancla('banderines', 0, 0.85, 0.65, 1.6); },
    ala(o, K, k) { if (k % 2 === 0) { for (const [x, z, col] of [[-0.45, -0.5, K.tela], [0.45, -0.5, 0xd4a017], [-0.45, 0.4, 0x4f7a35], [0.45, 0.4, 0x8a4a9a]]) K.toldo(x, z, 0.62, col); }
      else { o.caja('madera', MADERA, 0.6, 0.2, 0.34, -0.4, 0.14, -0.4); for (const x of [-0.65, -0.15]) for (const z of [-0.6, -0.2]) o.add('madera', new THREE.CylinderGeometry(0.11, 0.11, 0.035, 10).rotateX(PI / 2), 0x4a3018, x, 0.11, z); o.add('liso', new THREE.CylinderGeometry(0.17, 0.17, 0.55, 8, 1, false, 0, PI).rotateZ(PI / 2), 0xede4cc, -0.4, 0.34, -0.4); K.cajon(0.4, 0, -0.45, 0.24); K.cajon(0.65, 0, -0.35, 0.2); K.cajon(0.45, 0.24, -0.45, 0.17); K.barril(0.3, 0.1); K.toldo(0, 0.55, 0.85, K.tela); } },
    union(o, K) { K.arco(0, 0.45, 0.45, 0, 0.62); o.caja('liso', K.tela, 0.2, 0.16, 0.02, 0, 0.45, 0.45); }
  },
  iglesia: {
    solo(o, K) { const t = K.t, cruz = (x, y, z) => { o.caja('liso', ORO, 0.028, 0.22, 0.028, x, y, z); o.caja('liso', ORO, 0.12, 0.028, 0.028, x, y + 0.12, z); };
      if (t === 1) { K.cuerpo(0, -0.4, 0.6, 0.75, 0.4, {vent:false}); cruz(0, 1.02, -0.05); K.cerca(-0.75, -0.3, 0.8, PI / 2); }
      else if (t === 2) { K.cuerpo(0.1, -0.45, 1.0, 0.65, 0.6, {giro:PI / 2, puerta:false}); o.puerta(0.1, 0.06, 0, 0.42, 0.24); o.caja(K.muro[0], K.muro[1], 0.32, 1.05, 0.32, -0.55, 0, -0.2); o.cono(K.techo[0], K.techo[1], 0.28, 0.42, -0.55, 1.05, -0.2, 4, PI / 4); cruz(-0.55, 1.45, -0.2); o.ancla('campana', -0.55, 0.95, -0.02); }
      else { K.cuerpo(0.15, -0.42, 1.05, 0.72, t === 3 ? 0.72 : 0.92, {giro:PI / 2, puerta:false}); o.puerta(0.15, 0.13, 0, 0.46, 0.28); o.add('liso', new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14).rotateX(PI / 2), 0x5a78b0, 0.15, t === 3 ? 0.68 : 0.82, 0.13);
        for (const x of t === 4 ? [-0.55, 0.85] : [-0.55]) { o.caja(K.muro[0], K.muro[1], 0.36, 1.5, 0.36, x, 0, -0.05); o.caja('piedra', K.E.piedra2, 0.44, 0.07, 0.44, x, 1.5, -0.05); o.cono(K.techo[0], K.techo[1], 0.32, 0.75, x, 1.57, -0.05, 4, PI / 4); cruz(x, 2.28, -0.05); o.caja('liso', 0x1c1712, 0.11, 0.22, 0.02, x, 1.15, 0.135); }
        o.ancla('campana', -0.55, 1.38, 0.18); if (t === 4) { o.cil(K.muro[0], K.muro[1], 0.3, 0.3, 0.3, 0.15, 1.2, -0.6, 10); o.cupula(0.15, 1.5, -0.6, 0.32, ORO); } }
      for (const x of [0.7, 0.85]) o.caja('piedra', K.E.piedra, 0.09, 0.15, 0.035, x, 0, 0.5); K.arbol(-0.8, 0.55, 0.55); },
    hito(o, K) { const h = 0.8 + K.t * 0.16; K.cuerpo(0, -0.45, 1.05, 0.95, h, {giro:PI / 2, puerta:false}); for (const l of [-1, 1]) { const x = l * 0.68; o.caja(K.muro[0], K.muro[1], 0.34, h + 0.85, 0.34, x, 0, 0.05); o.caja('piedra', K.E.piedra2, 0.42, 0.07, 0.42, x, h + 0.85, 0.05); if (K.t === 4) o.cupula(x, h + 0.92, 0.05, 0.2, ORO); else o.cono(K.techo[0], K.techo[1], 0.3, 0.65, x, h + 0.92, 0.05, 4, PI / 4); o.caja('liso', ORO, 0.026, 0.2, 0.026, x, h + 1.5, 0.05); o.caja('liso', ORO, 0.11, 0.026, 0.026, x, h + 1.61, 0.05); }
      o.puerta(0, 0.09, 0, 0.52, 0.32); o.add('liso', new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16).rotateX(PI / 2), 0x5a78b0, 0, h * 0.85, 0.09); if (K.t >= 3) { o.cil(K.muro[0], K.muro[1], 0.34, 0.36, 0.4, 0, h + 0.3, -0.55, 12); o.cupula(0, h + 0.7, -0.55, 0.36, K.t === 4 ? ORO : K.teja); } o.ancla('campana', 0.68, h + 0.68, 0.25); for (let k = 0; k < 3; k++) o.caja('piedra', K.E.piedra, 0.7 - k * 0.1, 0.035, 0.12, 0, 0.1 - k * 0.035, 0.25 + k * 0.1); },
    ala(o, K, k) { if (k % 2 === 0) { K.cerca(0, -0.85, 1.7); K.cerca(-0.85, 0, 1.7, PI / 2); K.cerca(0.85, 0, 1.7, PI / 2); for (const x of [-0.5, 0, 0.5]) for (const z of [-0.45, 0.2]) { o.caja('piedra', K.E.piedra, 0.14, 0.22, 0.05, x, 0, z); o.caja('piedra', K.E.piedra2, 0.16, 0.03, 0.26, x, 0, z + 0.16); } K.arbol(-0.6, 0.62, 0.9); }
      else { K.cuerpo(0, -0.4, 1.6, 0.6, 0.5 + K.t * 0.07, {puerta:false, vent:false}); for (const x of [-0.55, -0.18, 0.18, 0.55]) o.caja('liso', 0x5a78b0, 0.11, 0.3, 0.02, x, 0.28, -0.09); for (const x of [-0.75, -0.37, 0, 0.37, 0.75]) o.caja('piedra', K.E.piedra2, 0.08, 0.4, 0.12, x, 0, -0.06); K.surcos(0, 0.5, 1.3, 0.5, 1); } },
    union(o, K) { K.arco(0, -0.4, 0.4, 0, 0.5); K.arco(0, 0.1, 0.4, 0, 0.5); }
  },
  taller: {
    solo(o, K) { const t = K.t;
      if (t > 1) { K.cuerpo(-0.4, -0.55, 0.9, 0.55, 0.36 + t * 0.09, {chimenea:t > 2}); }
      else { K.tienda(-0.45, -0.5, 0.4); }
      catapulta(o, K, 0.4, 0.0, 1); if (t >= 3) K.grua(-0.85, 0.15, 0.95, 0.2); if (t === 4) { catapulta(o, K, -0.45, 0.45, 0.7); K.torre(0.72, -0.65, 0.2, 1.25, {bandera:true}); }
      for (let k = 0; k < 4; k++) o.add('roca', new THREE.IcosahedronGeometry(0.085, 0), 0x8d8a85, 0.85 - k * 0.13, 0.07, 0.78); K.troncos(-0.6, 0.8, 2, 0.45); },
    hito(o, K) { const h = 0.6 + K.t * 0.1; for (const x of [-0.75, 0, 0.75]) for (const z of [-0.85, 0.05]) o.caja(K.t > 2 ? 'piedra' : 'madera', K.t > 2 ? K.E.piedra : K.viga, 0.1, h, 0.1, x, 0, z); K.m(0, 0, -0.88, 1.55, h, 0.07); o.techo(K.techo[0], K.techo[1], 1.7, 0.45, 1.1, 0, h, -0.4, 0, K.muro); catapulta(o, K, 0.05, -0.35, 0.85); K.grua(0.9, 0.45, 1.2, PI); if (K.t >= 3) o.ancla('bandera', -0.7, h + 0.95, -0.4); K.troncos(-0.55, 0.6, 3, 0.6); },
    ala(o, K, k) { if (k % 2 === 0) { catapulta(o, K, -0.25, -0.2, 1.15); o.cono('roca', 0x8d8a85, 0.28, 0.3, 0.6, 0, -0.45, 7); K.cerca(0, 0.85, 1.6); }
      else { for (const x of [-0.14, 0.14]) for (const z of [-0.35, 0.15]) o.caja('madera', K.viga, 0.06, 1.0 + K.t * 0.1, 0.06, x, 0, z, 0, -z * 0.4, 0); o.add('madera', new THREE.BoxGeometry(0.07, 0.07, 1.35), MADERA, 0, 1.0 + K.t * 0.08, -0.1, -0.55); o.caja('piedra', K.E.piedra2, 0.24, 0.24, 0.2, 0, 0.45, 0.45); K.troncos(-0.65, -0.3, 3, 0.6, PI / 2); K.cajon(0.6, 0, 0.3, 0.24); K.cajon(0.62, 0, -0.05, 0.2); } },
    union(o, K) { for (const z of [-0.1, 0.1]) o.caja('madera', MADERA, 1.0, 0.035, 0.05, 0, 0, z); }
  },
  torre: {
    solo(o, K) { const t = K.t;
      if (t === 1) K.torre(0, -0.05, 0.4, 1.3, {bandera:true});
      else if (t === 2) { K.torre(0, -0.05, 0.36, 1.35, {bandera:true}); o.caja('madera', MADERA, 0.9, 0.07, 0.9, 0, 1.0, -0.05); for (const a of [-0.42, 0.42]) { o.caja('madera', K.viga, 0.9, 0.035, 0.035, 0, 1.18, -0.05 + a); o.caja('madera', K.viga, 0.035, 0.035, 0.9, a, 1.18, -0.05); } }
      else if (t === 3) { o.caja('piedra', K.E.piedra2, 0.95, 0.2, 0.95, 0, 0, -0.05); K.m(0, 0.2, -0.05, 0.68, 1.45, 0.68); o.caja('piedra', K.E.piedra2, 0.9, 0.12, 0.9, 0, 1.65, -0.05); o.almenas(K.E.piedra, 0.92, 0.92, 0, 1.77, -0.05, 0.22); for (let y = 0.5; y < 1.5; y += 0.4) o.ventana(0, y, 0.3); o.ancla('bandera', 0, 2.55, -0.05); }
      else { K.torre(0, -0.05, 0.38, 1.7, {bandera:true}); o.cil('piedra', K.E.piedra, 0.55, 0.45, 0.16, 0, 1.3, -0.05, 14); for (let n = 0; n < 10; n++) { const a = n * PI / 5; o.caja('piedra', K.E.piedra2, 0.06, 0.14, 0.06, Math.sin(a) * 0.52, 1.46, -0.05 + Math.cos(a) * 0.52); } K.torre(0.42, 0.25, 0.14, 1.0); }
      o.puerta(0, t === 3 ? 0.3 : 0.38, 0, 0.3, 0.18); K.barril(-0.6, 0.45); }
  },
  juzgado: {
    solo(o, K) { const t = K.t;
      if (t <= 1) { o.cil('piedra', K.E.piedra2, 0.75, 0.75, 0.06, 0, 0, -0.25, 14); for (let n = 0; n < 7; n++) { const a = PI * 0.5 + n * PI / 6; o.caja('piedra', K.E.piedra, 0.16, 0.34, 0.12, Math.cos(a) * 0.68, 0.05, -0.25 - Math.sin(a) * 0.62, a); } o.caja('madera', MADERA, 0.4, 0.3, 0.22, 0, 0.06, -0.5); }
      else { o.caja('piedra', K.E.piedra2, 1.6, 0.14, 1.0, 0, 0, -0.4); K.m(0, 0.14, -0.55, 1.3, 0.56 + t * 0.04, 0.62); for (const x of [-0.55, -0.2, 0.2, 0.55]) o.cil('piedra', 0xe8e2d0, 0.05, 0.062, 0.56, x, 0.14, -0.08, 8); o.caja('piedra', 0xe8e2d0, 1.4, 0.09, 0.3, 0, 0.7, -0.14); o.techo(K.techo[0], K.techo[1], 1.4, 0.34, 0.95, 0, 0.79, -0.4, 0, K.muro); o.puerta(0, -0.23, 0, 0.42, 0.24);
        if (t >= 3) o.ancla('bandera', 0.72, 1.55, -0.4); if (t === 4) { o.cil(K.muro[0], K.muro[1], 0.24, 0.24, 0.3, 0, 1.0, -0.55, 12); o.cupula(0, 1.3, -0.55, 0.28, ORO); } }
      o.caja('madera', K.viga, 0.05, 0.4, 0.05, 0.7, 0, 0.5); o.caja('liso', ORO, 0.26, 0.025, 0.025, 0.7, 0.4, 0.5); for (const a of [-0.12, 0.12]) o.cil('liso', ORO, 0.055, 0.04, 0.025, 0.7 + a, 0.3, 0.5, 9); },
    hito(o, K) { D.juzgado.solo(o, K); },
    ala(o, K, k) { if (k % 2 === 0) { K.cuerpo(0, -0.45, 1.5, 0.65, 0.55 + K.t * 0.05); } else { K.cerca(0, -0.8, 1.6); K.arbol(-0.5, -0.3, 0.8); K.arbol(0.5, -0.3, 0.8); o.cil('piedra', K.E.piedra, 0.14, 0.17, 0.35, 0, 0, 0.2, 10); o.caja('liso', ORO, 0.08, 0.34, 0.06, 0, 0.35, 0.2); } },
    union(o, K) { K.arco(0, -0.3, 0.4, 0, 0.55); }
  },
  puerto: {
    solo(o, K) { const t = K.t;
      o.caja('madera', MADERA, 1.6, 0.07, 1.0, 0, 0.03, 0.2); for (let x = -0.7; x <= 0.71; x += 0.35) for (const z of [-0.25, 0.65]) o.cil('madera', K.viga, 0.045, 0.05, 0.16, x, 0, z, 7);
      if (t === 1) K.tienda(-0.4, -0.55, 0.35); else K.cuerpo(-0.35, -0.5, 0.9, 0.55, 0.34 + t * 0.09, {chimenea:t > 2});
      if (t >= 3) K.torre(0.68, -0.6, 0.2, 1.35, {bandera:true}); else o.ancla('bandera', 0.7, 1.0, -0.5);
      K.grua(0.55, 0.2, 0.8, -0.6); K.barril(-0.65, 0.35); K.barril(-0.5, 0.5); K.cajon(0.2, 0.1, 0.5); }
  }
};

function rocaG(r, al) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); let f = m.get(k); if (f === undefined) m.set(k, f = 1 + (al() - 0.5) * 0.36); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
  g.computeVertexNormals(); return g; }
function catapulta(o, K, x, z, s) {
  o.caja('madera', MADERA, 0.55 * s, 0.09 * s, 0.7 * s, x, 0.12 * s, z); for (const a of [-0.2, 0.2]) o.caja('madera', K.viga, 0.06 * s, 0.4 * s, 0.08 * s, x + a * s, 0.2 * s, z);
  o.caja('madera', MADERA, 0.065 * s, 0.065 * s, 0.75 * s, x, 0.56 * s, z - 0.06 * s, 0, 0.45);
  for (const a of [-0.3, 0.3]) for (const b of [-0.25, 0.25]) o.add('madera', new THREE.CylinderGeometry(0.13 * s, 0.13 * s, 0.055, 10).rotateZ(PI / 2), 0x4a3018, x + a * s, 0.13 * s, z + b * s);
}

export const tieneDiseno = tipo => !!D[tipo];

// un edificio suelto
export function disenoSolo(o, tipo, color, era, nivel, E, al) {
  const K = kit(o, era, color, E);
  D[tipo].solo(o, K, al);
  if (era === 4 && tipo !== 'puerto') realeza(o, K, [[0, 0]]);
  nivelado(o, K, nivel, [[0, 0]]);
}

// varios cuadros del mismo edificio: hito, alas distintas, uniones y remates
export function disenoCombinado(o, tipo, celdas, color, era, nivel, E, al) {
  const K = kit(o, era, color, E), d = D[tipo], hay = (i, j) => celdas.some(q => q[0] === i && q[1] === j);
  if (!d.hito) { celdas.forEach(([i, j]) => o.marco(i * L, j * L, 0, () => d.solo(o, K, al)));
    if (tipo === 'torre') celdas.forEach(([i, j]) => { for (const [di, dj] of [[1, 0], [0, 1]]) if (hay(i + di, j + dj)) K.muralla((i + di / 2) * L, (j + dj / 2) * L, L - 0.7, dj ? PI / 2 : 0, 0.75); });
    return nivelado(o, K, nivel, celdas); }
  // el hito va en el cuadro más céntrico
  const cx = celdas.reduce((n, q) => n + q[0], 0) / celdas.length, cz = celdas.reduce((n, q) => n + q[1], 0) / celdas.length;
  const orden = [...celdas].sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz) || a[0] - b[0] || a[1] - b[1]);
  orden.forEach(([i, j], n) => o.marco(i * L, j * L, 0, () => { if (!n) d.hito(o, K, al); else d.ala(o, K, n - 1, al); }));
  for (const [i, j] of celdas) {
    for (const [di, dj] of [[1, 0], [0, 1]]) if (hay(i + di, j + dj) && d.union) o.marco((i + di / 2) * L, (j + dj / 2) * L, dj ? -PI / 2 : 0, () => d.union(o, K, al));
    if (d.borde) for (const [di, dj, g] of [[1, 0, 0], [-1, 0, PI], [0, -1, PI / 2]]) if (!hay(i + di, j + dj)) o.marco(i * L, j * L, g, () => d.borde(o, K));
    if (d.esquina) for (const u of [-1, 1]) for (const v of [-1, 1]) if (!hay(i + u, j) && !hay(i, j + v)) d.esquina(o, K, i * L + u * 1.02, j * L + v * 1.02);
  }
  if (era === 4) realeza(o, K, celdas);
  nivelado(o, K, nivel, celdas);
}

// en la era Reino: estandartes con punta dorada y esquinas de cantera
function realeza(o, K, celdas) {
  for (const [i, j] of celdas) o.marco(i * L, j * L, 0, () => {
    const x = -0.96, z = 0.72;
    o.caja('piedra', 0xe8e2d0, 0.16, 0.14, 0.16, x, 0, z); o.cil('madera', K.viga, 0.018, 0.022, 1.05, x, 0, z, 6); o.add('liso', new THREE.IcosahedronGeometry(0.05, 0), ORO, x, 1.08, z);
    o.caja('madera', K.viga, 0.28, 0.025, 0.025, x + 0.13, 0.98, z); o.caja('liso', K.tela, 0.2, 0.42, 0.015, x + 0.15, 0.56, z); o.caja('liso', ORO, 0.2, 0.04, 0.02, x + 0.15, 0.56, z); o.caja('liso', ORO, 0.07, 0.07, 0.022, x + 0.15, 0.76, z, 0, 0, PI / 4);
    for (const a of [-1, 1]) { o.caja('piedra', 0xe8e2d0, 0.12, 0.2, 0.12, a * 0.98, 0, -0.98); o.add('liso', new THREE.IcosahedronGeometry(0.055, 0), ORO, a * 0.98, 0.26, -0.98); }
  });
}

// los niveles se notan con detalles, sin tapar la silueta
function nivelado(o, K, nivel, celdas) {
  if (nivel < 3) return;
  for (const [i, j] of celdas) o.marco(i * L, j * L, 0, () => {
    for (const x of [-0.95, 0.95]) { o.cil('madera', K.viga, 0.018, 0.022, 0.46, x, 0, 0.98, 6); o.add('liso', new THREE.IcosahedronGeometry(0.048, 0), 0xffc85a, x, 0.49, 0.98); }
    if (nivel >= 4) for (const x of [-0.98, 0.98]) { o.caja('piedra', K.E.piedra2, 0.12, 0.3, 0.12, x, 0, -0.98); o.add('liso', new THREE.IcosahedronGeometry(0.06, 0), ORO, x, 0.36, -0.98); }
  });
}
