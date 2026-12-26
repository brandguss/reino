// Piezas que se mueven en cada edificio: humo, banderas, sierra, carrito, campana,
// gallinas, banderines y los costales que se juntan en los almacenes.
import * as THREE from 'three';

const mats = {};
const mate = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({color: c, roughness: 0.8, side: THREE.DoubleSide}));
const geos = {};
const caja = (x, y, z) => geos[`c${x},${y},${z}`] || (geos[`c${x},${y},${z}`] = new THREE.BoxGeometry(x, y, z));
const cil = (a, b, h, n = 10) => geos[`y${a},${b},${h},${n}`] || (geos[`y${a},${b},${h},${n}`] = new THREE.CylinderGeometry(a, b, h, n));
const bola = r => geos[`b${r}`] || (geos[`b${r}`] = new THREE.SphereGeometry(r, 8, 6));
function pon(g, geo, color, x, y, z) { const m = new THREE.Mesh(geo, mate(color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }

const HUMO = {casa: [-0.23, 1.0, -0.16], panaderia: [-0.3, 1.2, -0.2], taberna: [-0.3, 1.25, -0.2], herreria: [-0.45, 1.15, -0.3]};
const BANDERA = {cuartel: [[-0.85, 0.9, -0.55], [0.85, 0.9, -0.55]], arqueria: [[-0.85, 0.9, -0.5]], establo: [[0.8, 0.9, -0.5]],
  escuela: [[0.7, 1.0, -0.45]], torre: [[0, 2.3, 0]], mercado: [[-0.85, 0.9, -0.6]], taller: [[0.7, 1.1, -0.6]], castillo: [[-1, 1.75, 1], [1, 1.75, 1]]};
const TELA = [0x2f6fd0, 0xc0392b, 0x2e8b57, 0xd4a017];

// rumbo: giro del edificio; complejo: con módulos no se ponen piezas que dependan del modelo
export function crearAnimados(e, {rumbo = 0, complejo = false, equipo = 0, partes = [[0, 0]]} = {}) {
  const g = new THREE.Group(), pasos = [], fase = (e.id || 1) * 1.7;
  g.rotation.y = complejo ? 0 : rumbo;
  const nivel = e.nivel || 1, alto = 1 + 0.045 * (nivel - 1) + (nivel >= 3 ? 0.14 : 0);
  let humos = [];
  if (HUMO[e.tipo]) humos = complejo ? partes.map(([a, b]) => [a - 0.2, HUMO[e.tipo][1] + 0.15, b - 0.15]) : [HUMO[e.tipo].map((v, k) => k === 1 ? v * alto : v)];

  // banderas que ondean
  for (const [x, y, z] of (complejo ? [] : BANDERA[e.tipo] || [])) {
    pon(g, cil(0.018, 0.022, 0.7, 6), 0x4a3522, x, y - 0.3, z);
    const geo = new THREE.PlaneGeometry(0.42, 0.24, 8, 1); geo.translate(0.21, 0, 0);
    const tela = new THREE.Mesh(geo, mate(TELA[equipo] ?? 0x888888)); tela.position.set(x, y - 0.08, z); tela.castShadow = true; g.add(tela);
    const p = geo.attributes.position, base = Float32Array.from(p.array);
    pasos.push(t => { for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.array[i * 3 + 2] = Math.sin(t * 5 - bx * 11 + fase) * bx * 0.16; } p.needsUpdate = true; });
    g.userData.propias = (g.userData.propias || []).concat(geo);
  }
  if (e.tipo === 'aserradero' && !complejo) {                 // sierra circular y troncos que avanzan
    const disco = new THREE.Group(); disco.position.set(-0.05, 0.36, 0.07); g.add(disco);
    pon(disco, cil(0.16, 0.16, 0.02, 20), 0xc6cbd1, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, d = pon(disco, caja(0.05, 0.05, 0.022), 0x9aa0a8, Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0); d.rotation.z = a + 0.8; }
    const tronco = pon(g, cil(0.07, 0.07, 0.34, 9), 0x8b6038, 0, 0.33, 0.2); tronco.rotation.z = Math.PI / 2;
    pasos.push((t, dt) => { disco.rotation.z -= dt * 9; tronco.position.x = ((t * 0.25 + fase) % 1) * 0.9 - 0.45; });
  }
  if (e.tipo === 'mina' && !complejo) {                       // carrito que sale cargado
    const carro = new THREE.Group(); g.add(carro);
    pon(carro, caja(0.22, 0.13, 0.2), 0x6d5138, 0, 0.14, 0); pon(carro, bola(0.075), 0x8d8a85, -0.03, 0.22, 0); pon(carro, bola(0.06), 0xd9b44a, 0.06, 0.22, 0.04);
    for (const x of [-0.09, 0.09]) for (const z of [-0.08, 0.08]) pon(carro, cil(0.04, 0.04, 0.025, 8), 0x333333, x, 0.06, z).rotation.z = Math.PI / 2;
    pasos.push(t => { const k = (Math.sin(t * 0.8 + fase) + 1) / 2; carro.position.z = 0.34 + k * 0.62; });
  }
  if (e.tipo === 'iglesia' && !complejo) {                    // campana
    const eje = new THREE.Group(); eje.position.set(0, 1.55 * alto, 0.5); g.add(eje);
    pon(eje, cil(0.05, 0.11, 0.15, 10), 0xd9a52e, 0, -0.1, 0);
    pasos.push(t => { eje.rotation.z = Math.sin(t * 3) * 0.5 * Math.max(0, Math.sin(t * 0.25 + fase)); });
  }
  if ((e.tipo === 'granja' || e.tipo === 'granero') && !complejo) {   // gallinas picoteando
    for (let k = 0; k < 3; k++) {
      const a = new THREE.Group(); g.add(a);
      pon(a, bola(0.055), k ? 0xf2efe6 : 0xb5651d, 0, 0.07, 0); const cabeza = pon(a, bola(0.03), k ? 0xf2efe6 : 0xb5651d, 0, 0.13, 0.05);
      pon(a, caja(0.015, 0.015, 0.03), 0xe69b2e, 0, 0.125, 0.085); pon(a, caja(0.01, 0.025, 0.02), 0xc0392b, 0, 0.165, 0.05);
      pasos.push(t => { const q = t * 0.35 + k * 2.1 + fase; a.position.set(Math.cos(q) * (0.55 + k * 0.12), 0, 0.75 + Math.sin(q * 1.7) * 0.2);
        a.rotation.y = -q; const pico = Math.max(0, Math.sin(t * 6 + k * 3)); cabeza.position.y = 0.13 - pico * 0.06; });
    }
  }
  if ((e.tipo === 'mercado' || e.tipo === 'taberna') && !complejo) {  // banderines de colores
    const piezas = [];
    for (let k = 0; k <= 8; k++) piezas.push(pon(g, caja(0.09, 0.11, 0.008), [0xc0392b, 0xd4a017, 0x2f6fd0, 0x2e8b57][k % 4], -0.8 + k * 0.2, 0.9 - Math.sin(k / 8 * Math.PI) * 0.12, 0.92));
    for (const x of [-0.88, 0.88]) pon(g, cil(0.018, 0.02, 0.98, 6), 0x4a3522, x, 0.49, 0.92);
    pasos.push(t => piezas.forEach((m, k) => { m.rotation.x = Math.sin(t * 4 + k * 0.9) * 0.35; }));
  }
  if (e.tipo === 'granero' || e.tipo === 'bodega') {          // costales y cajas según lo lleno
    const pila = [], color = e.tipo === 'granero' ? 0xcfae6e : 0x8a5a30;
    for (let k = 0; k < 9; k++) {
      const x = -0.75 + (k % 3) * 0.2, z = 0.62 + ((k / 3) | 0) % 2 * 0.19, y = k < 6 ? 0.1 : 0.27;
      const m = e.tipo === 'granero' ? pon(g, bola(0.095), color, x, y, z) : pon(g, caja(0.17, 0.16, 0.17), color, x, y, z);
      if (e.tipo === 'granero') m.scale.y = 1.15; pila.push(m);
    }
    pasos.push((t, dt, lleno) => pila.forEach((m, k) => { m.visible = k < Math.ceil(lleno * 9); }));
  }
  let reloj = fase % 1;
  return {g,
    // humo: lista de puntos en coordenadas del edificio ya giradas
    humos: humos.map(([x, y, z]) => { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return [x * c + z * s, y, -x * s + z * c]; }),
    paso(t, dt, lleno = 0) { for (const f of pasos) f(t, dt, lleno); },
    humear(dt) { reloj += dt; if (reloj < 0.45) return false; reloj = 0; return true; },
    soltar() { (g.userData.propias || []).forEach(geo => geo.dispose()); }
  };
}
