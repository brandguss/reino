// Campeones: los héroes de guerra se ganan apodo, capa y estandarte, tienen una
// habilidad, suben de nivel, retan a duelo, se ponen ambiciosos y pueden morir.
import * as THREE from 'three';

const APODOS = ['el Valiente','Lanza Rota','el Zorro','Mano de Hierro','el Tuerto','la Sombra','el Toro','Sin Miedo','el Lobo','Pie Firme','el Necio','la Muralla'];
export const HABILIDAD = {
  espada:['Guardián','pega mucho más fuerte cerca de tu pueblo'], milicia:['Guardián','pega mucho más fuerte cerca de tu pueblo'],
  arquero:['Ojo de halcón','dispara bastante más lejos'], caballero:['Carga','golpes devastadores'], catapulta:['Maestro de asedio','derriba edificios más rápido']
};
const COL = [0x2f6fd0, 0xc0392b, 0x2e8b57, 0xd4a017];

export function crearCampeones(A) {
  let reloj = 0;
  const marcas = new Map(), lapidas = [];
  const S = () => A.S;
  const campeones = () => A.unidades.filter(u => u.equipo === 0 && u.heroe && u.vida > 0);
  const titulo = u => `${u.heroe} «${u.champ?.apodo || 'el Nuevo'}»`;

  const mat = c => new THREE.MeshStandardMaterial({color:c, roughness:0.8, side:THREE.DoubleSide});
  const oro = mat(0xe0b64a), asta = mat(0x4a3522), telas = COL.map(mat);
  function vestirlo(u) {
    const g = new THREE.Group(), c = telas[u.equipo] || telas[0];
    const capa = new THREE.PlaneGeometry(0.34, 0.5, 1, 6); capa.translate(0, -0.25, 0);
    const m = new THREE.Mesh(capa, c); m.position.set(0, 0.72, -0.13); m.castShadow = true; g.add(m);
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.35, 6), asta); palo.position.set(-0.24, 0.68, -0.1); g.add(palo);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22, 6, 1).translate(-0.15, 0, 0), c); band.position.set(-0.24, 1.22, -0.1); g.add(band);
    const punta = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 6), oro); punta.position.set(-0.24, 1.41, -0.1); g.add(punta);
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 24).rotateX(-Math.PI / 2), oro); aro.position.y = 0.04; g.add(aro);
    g.userData = {capa:m, band, base:Float32Array.from(capa.attributes.position.array)};
    u.grupo.add(g); marcas.set(u, g);
  }
  function animar(t) {
    for (const [u, g] of marcas) {
      if (!A.unidades.includes(u) || u.vida <= 0) { u.grupo.remove(g); marcas.delete(u); continue; }
      const {capa, band, base} = g.userData, p = capa.geometry.attributes.position, corre = u.camino?.length ? 1 : 0.25;
      for (let i = 0; i < p.count; i++) { const y = -base[i * 3 + 1]; p.array[i * 3 + 2] = -y * corre * 0.55 + Math.sin(t * 7 - y * 9) * y * 0.1; }
      p.needsUpdate = true; band.rotation.y = Math.sin(t * 3 + u.id) * 0.35;
      if (u.o && u.o.scale.x < 0.46) u.o.scale.setScalar(0.47);
    }
  }

  function nombrar(u) {
    const usados = new Set(campeones().map(o => o.champ?.apodo));
    const libres = APODOS.filter(a => !usados.has(a));
    u.champ = {apodo:(libres.length ? libres : APODOS)[Math.floor(Math.random() * (libres.length || APODOS.length))], nivel:1, base:u.xp || 0, paz:0, duelo:0, asiento:false, negado:false};
    const [h, d] = HABILIDAD[u.tipo] || ['Veterano', 'más duro que los demás'];
    A.pregonar(`★ Nace un campeón: ${titulo(u)}. ${h}: ${d}`); A.cronica(`★ ${titulo(u)} se convierte en campeón.`);
  }

  function duelo(u, rival) {
    u.champ.duelo = S().tiempo + 240;
    const gana = Math.random() < Math.min(0.85, 0.55 + 0.07 * u.champ.nivel);
    A.chispas(u.x, u.z); A.chispas(rival.x, rival.z);
    if (gana) { A.pregonar(`⚔️ ${titulo(u)} venció en duelo. ¡Tus tropas rugen!`); A.cronica(`⚔️ ${titulo(u)} ganó un duelo.`); A.dano(rival, 9999); S().furia = Math.max(S().furia || 0, 30); u.xp += 200; A.animo(3); }
    else { A.pregonar(`⚔️ ${titulo(u)} perdió el duelo y quedó mal herido`); u.vida = Math.max(5, u.vida * 0.4); A.animo(-3); }
  }

  function tick(dt) {
    reloj += dt; if (reloj < 1) return; const paso = reloj; reloj = 0;
    for (const u of campeones()) {
      if (!u.champ) nombrar(u);
      if (!marcas.has(u)) vestirlo(u);
      const c = u.champ, nivel = Math.min(5, 1 + Math.floor(Math.max(0, (u.xp || 0) - c.base) / 500));
      if (nivel > c.nivel) { c.nivel = nivel; u.max *= 1.12; u.vida = u.max; A.avisa(`⬆️ ${titulo(u)} sube a nivel ${nivel}`); }
      const rival = A.unidades.find(o => o.vida > 0 && A.hostil(0, o.equipo) && A.esSoldado(o) && Math.hypot(o.x - u.x, o.z - u.z) < 8);
      if (rival && S().tiempo > c.duelo) duelo(u, rival);
      // demasiado tiempo sin gloria: quiere poder
      c.paz = rival || u.obj ? 0 : c.paz + paso;
      if (c.paz > 420 && !c.asiento && !c.negado) { c.paz = 0; c.asiento = true; A.ambicion(u); }
    }
  }
  function resolverAmbicion(id, acepta) {
    const u = A.unidades.find(o => o.id === id && o.vida > 0); if (!u || !u.champ) return;
    if (acepta) { u.champ.asiento = true; u.champ.nivel = Math.min(5, u.champ.nivel + 1); u.max *= 1.12; u.vida = u.max; A.pregonar(`${titulo(u)} ya tiene asiento en el consejo`); A.cronica(`🎖️ ${titulo(u)} entra al consejo.`); A.animo(2); return; }
    u.champ.negado = true; u.champ.asiento = false;
    if (Math.random() < 0.4) { A.pregonar(`🐍 ${titulo(u)} se fue con los rebeldes`); A.cronica(`🐍 ${titulo(u)} te traicionó.`); A.desertar(u); }
    else { A.avisa(`${titulo(u)} acepta… de mala gana`); A.animo(-2); }
  }

  function caido(u) {
    if (u.equipo !== 0 || !u.champ) return;
    A.pregonar(`🕯️ Cayó ${titulo(u)}. El reino guarda luto`); A.cronica(`🕯️ Funeral de ${titulo(u)}, campeón de nivel ${u.champ.nivel}.`); A.animo(-4);
    const g = new THREE.Group(), piedra = mat(0x9a958a);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.1), piedra); l.position.y = 0.21; l.castShadow = true; g.add(l);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), piedra); c.position.y = 0.42; g.add(c);
    [-0.22, 0.22].forEach(x => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({color:0xffc85a})); v.position.set(x, 0.08, 0.14); g.add(v); });
    g.position.set(u.x, 0, u.z); A.escena.add(g); lapidas.push(g);
  }

  // multiplicador de daño y alcance extra según su habilidad
  function fuerza(u, o) {
    if (!u.champ) return 1;
    let n = 1 + 0.1 * (u.champ.nivel - 1);
    if (u.tipo === 'espada' || u.tipo === 'milicia') { const c = A.castilloDe(0); if (c) { const [x, z] = A.sitio(c); if (Math.hypot(u.x - x, u.z - z) < 16) n *= 1.5; } }
    if (u.tipo === 'caballero') n *= 1.4;
    if (u.tipo === 'catapulta' && o.cuerpo) n *= 1.5;
    return n;
  }
  const alcance = u => u.champ && u.tipo === 'arquero' ? 2.5 : 0;
  function lista() {
    const l = campeones().filter(u => u.champ);
    if (!l.length) return '<h3>★ Campeones</h3><div class="t vacio">Surgen de los soldados que sobreviven varias batallas.</div>';
    return '<h3>★ Campeones</h3>' + l.map(u => `<button data-a="ver:${u.id}" class="persona"><i>★</i><b>${titulo(u)}</b><small>${(HABILIDAD[u.tipo] || ['Veterano'])[0]} · nivel ${u.champ.nivel}${u.champ.asiento ? ' · consejo' : ''}</small></button>`).join('');
  }
  function limpiar() { for (const [u, g] of marcas) u.grupo.remove(g); marcas.clear(); lapidas.splice(0).forEach(g => A.escena.remove(g)); }
  return {tick, animar, caido, fuerza, alcance, resolverAmbicion, lista, limpiar};
}
