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

const TELA = [0x2f6fd0, 0xc0392b, 0x2e8b57, 0xd4a017];

// anclas: puntos que marca el diseño de cada edificio para sus piezas móviles
export function crearAnimados(e, {rumbo = 0, equipo = 0, anclas = [], escala = 1} = {}) {
  const g = new THREE.Group(), pasos = [], fase = (e.id || 1) * 1.7, humos = [];
  g.rotation.y = rumbo; g.scale.setScalar(escala);
  const grupo = (a, giro = 0) => { const n = new THREE.Group(); n.position.set(...a.p); n.rotation.y = a.ry + giro; g.add(n); return n; };
  anclas.forEach((a, n) => {
    const [x, y, z] = a.p;
    if (a.k === 'humo') humos.push(a.p);
    else if (a.k === 'bandera') {
      pon(g, cil(0.018, 0.022, 0.6, 6), 0x4a3522, x, y - 0.24, z);
      const geo = new THREE.PlaneGeometry(0.4, 0.23, 8, 1); geo.translate(0.2, 0, 0);
      const tela = new THREE.Mesh(geo, mate(TELA[equipo] ?? 0x888888)); tela.position.set(x, y - 0.06, z); tela.castShadow = true; g.add(tela);
      const p = geo.attributes.position, base = Float32Array.from(p.array);
      pasos.push(t => { for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.array[i * 3 + 2] = Math.sin(t * 5 - bx * 11 + fase + n) * bx * 0.16; } p.needsUpdate = true; });
      g.userData.propias = (g.userData.propias || []).concat(geo);
    } else if (a.k === 'sierra') {
      const base = grupo(a), disco = new THREE.Group(); base.add(disco);
      pon(disco, cil(0.15, 0.15, 0.02, 20), 0xc6cbd1, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let k = 0; k < 10; k++) { const q = k * Math.PI / 5, d = pon(disco, caja(0.048, 0.048, 0.022), 0x9aa0a8, Math.cos(q) * 0.155, Math.sin(q) * 0.155, 0); d.rotation.z = q + 0.8; }
      const tronco = pon(base, cil(0.065, 0.065, 0.3, 9), 0x8b6038, 0, -0.02, 0.1); tronco.rotation.z = Math.PI / 2;
      pasos.push((t, dt) => { disco.rotation.z -= dt * 9; tronco.position.x = ((t * 0.25 + fase) % 1) * 0.8 - 0.4; });
    } else if (a.k === 'rueda') {                      // de agua o de la torre de la mina
      const rueda = new THREE.Group(); grupo(a).add(rueda);
      for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4; const rayo = pon(rueda, caja(0.035, 0.5, 0.035), 0x6d4c2e, 0, 0, 0); rayo.rotation.z = q; pon(rueda, caja(0.13, 0.05, 0.14), 0x8a6440, Math.sin(q) * 0.26, Math.cos(q) * 0.26, 0).rotation.z = -q; }
      pasos.push((t, dt) => { rueda.rotation.z += dt * 1.6; });
    } else if (a.k === 'carro') {
      const carro = new THREE.Group(); grupo(a).add(carro);
      pon(carro, caja(0.22, 0.13, 0.2), 0x6d5138, 0, 0.14, 0); pon(carro, bola(0.075), 0x8d8a85, -0.03, 0.22, 0); pon(carro, bola(0.06), 0xd9b44a, 0.06, 0.22, 0.04);
      for (const wx of [-0.09, 0.09]) for (const wz of [-0.08, 0.08]) pon(carro, cil(0.04, 0.04, 0.025, 8), 0x333333, wx, 0.06, wz).rotation.z = Math.PI / 2;
      pasos.push(t => { carro.position.z = (Math.sin(t * 0.8 + fase) + 1) / 2 * 0.62; });
    } else if (a.k === 'campana') {
      const eje = grupo(a), badajo = new THREE.Group(); eje.add(badajo);
      pon(badajo, cil(0.05, 0.11, 0.15, 10), 0xd9a52e, 0, -0.1, 0);
      pasos.push(t => { badajo.rotation.z = Math.sin(t * 3) * 0.5 * Math.max(0, Math.sin(t * 0.25 + fase)); });
    } else if (a.k === 'gallinas') {
      for (let k = 0; k < 3; k++) {
        const ave = new THREE.Group(); g.add(ave);
        pon(ave, bola(0.055), k ? 0xf2efe6 : 0xb5651d, 0, 0.07, 0); const cabeza = pon(ave, bola(0.03), k ? 0xf2efe6 : 0xb5651d, 0, 0.13, 0.05);
        pon(ave, caja(0.015, 0.015, 0.03), 0xe69b2e, 0, 0.125, 0.085); pon(ave, caja(0.01, 0.025, 0.02), 0xc0392b, 0, 0.165, 0.05);
        const mueve = t => { const q = t * 0.35 + k * 2.1 + fase; ave.position.set(x + Math.cos(q) * (0.25 + k * 0.1), 0, z + Math.sin(q * 1.7) * 0.18); ave.rotation.y = -q; cabeza.position.y = 0.13 - Math.max(0, Math.sin(t * 6 + k * 3)) * 0.06; };
        mueve(0); pasos.push(mueve);
      }
    } else if (a.k === 'banderines') {
      const base = grupo(a), largo = a.largo || 1.6, piezas = [];
      for (let k = 0; k <= 8; k++) piezas.push(pon(base, caja(0.09, 0.11, 0.008), [0xc0392b, 0xd4a017, 0x2f6fd0, 0x2e8b57][k % 4], -largo / 2 + k * largo / 8, -Math.sin(k / 8 * Math.PI) * 0.12, 0));
      for (const bx of [-largo / 2 - 0.06, largo / 2 + 0.06]) pon(base, cil(0.018, 0.02, y + 0.1, 6), 0x4a3522, bx, -y / 2 + 0.05, 0);
      pasos.push(t => piezas.forEach((m, k) => { m.rotation.x = Math.sin(t * 4 + k * 0.9) * 0.35; }));
    } else if (a.k === 'costales') {                   // se llena según lo guardado
      const base = grupo(a), pila = [], cajas = a.largo === 1;
      for (let k = 0; k < 9; k++) {
        const px = -0.2 + (k % 3) * 0.2, pz = ((k / 3) | 0) % 2 * 0.19, py = k < 6 ? 0.09 : 0.26;
        const m = cajas ? pon(base, caja(0.17, 0.16, 0.17), 0x8a5a30, px, py, pz) : pon(base, bola(0.095), 0xcfae6e, px, py, pz);
        if (!cajas) m.scale.y = 1.15; pila.push(m);
      }
      pasos.push((t, dt, lleno) => pila.forEach((m, k) => { m.visible = k < Math.ceil(lleno * 9); }));
    }
  });
  let reloj = fase % 1;
  return {g,
    // humo: puntos ya girados y escalados, relativos al centro del edificio
    humos: humos.map(([x, y, z]) => { const c = Math.cos(rumbo), s = Math.sin(rumbo); return [(x * c + z * s) * escala, y * escala, (-x * s + z * c) * escala]; }),
    paso(t, dt, lleno = 0) { for (const f of pasos) f(t, dt, lleno); },
    humear(dt) { reloj += dt; if (reloj < 0.45) return false; reloj = 0; return true; },
    soltar() { (g.userData.propias || []).forEach(geo => geo.dispose()); }
  };
}
