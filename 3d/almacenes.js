// Almacenes: sin dónde guardar, lo que sobra se pierde. El granero sube el tope de
// comida y la bodega el de materiales. Si te queman uno, se pierde parte de lo guardado.
export const EDIF_ALMACEN = {
  granero: {n:'Granero', i:'🛖', modelo:'granero', vida:450, era:1, t:12, coste:{madera:70}, ayuda:'+600 de comida guardada'},
  bodega:  {n:'Bodega', i:'📦', modelo:'bodega', vida:600, era:1, t:14, coste:{madera:90}, ayuda:'+madera, piedra, hierro y oro'}
};
const BASE  = {comida:500, madera:500, piedra:400, hierro:200, oro:300};
const SUMA  = {granero:{comida:600}, bodega:{madera:500, piedra:400, hierro:250, oro:250}};

export function crearAlmacenes(A) {
  let topes = {...BASE}, lleno = {}, avisado = 0;
  const mios = () => A.edificios.filter(e => e.equipo === 0 && e.listo);
  function calcular() {
    const t = {...BASE};
    for (const e of mios()) {
      if (SUMA[e.tipo]) for (const [k, v] of Object.entries(SUMA[e.tipo])) t[k] += Math.round(v * A.modulos(e) * (1 + 0.35 * ((e.nivel || 1) - 1)));
      if (e.tipo === 'castillo') for (const k in t) t[k] += 150 * ((e.nivel || 1) - 1);
    }
    return topes = t;
  }
  // lo que ya tenías no se borra; solo deja de crecer por encima del tope
  function ajustar(dt) {
    const S = A.S, res = A.eq(0).res; calcular();
    const antes = S.antes || (S.antes = {...res});
    lleno = {};
    for (const k in topes) {
      if (res[k] > topes[k]) res[k] = Math.max(topes[k], Math.min(res[k], antes[k] ?? res[k]));
      antes[k] = res[k]; if (res[k] >= topes[k] - 0.5) lleno[k] = true;
    }
    avisado -= dt;
    const l = Object.keys(lleno);
    if (l.length && avisado <= 0) { avisado = 150; A.avisa(`📦 Ya no cabe ${l.join(', ')}. Construye ${l.includes('comida') ? 'un Granero' : 'una Bodega'}`); }
  }
  // saqueo: al perder un almacén se va su parte proporcional
  function perdido(e) {
    if (!SUMA[e.tipo] || e.equipo !== 0) return;
    const antesT = calcular(), res = A.eq(0).res;
    for (const [k, v] of Object.entries(SUMA[e.tipo])) {
      const parte = Math.min(0.5, v * A.modulos(e) / (antesT[k] + v * A.modulos(e)));
      res[k] = Math.floor(res[k] * (1 - parte));
    }
    if (A.S.antes) Object.assign(A.S.antes, res);
    A.avisa('🔥 Saquearon tu almacén: se perdió parte de lo guardado');
  }
  // producir cerca de su almacén rinde más
  function cercania(e) {
    const t = e.produce === 'comida' ? 'granero' : 'bodega', [x, z] = A.sitio(e);
    return mios().some(o => o.tipo === t && Math.hypot(A.sitio(o)[0] - x, A.sitio(o)[1] - z) < 7) ? 1.2 : 1;
  }
  // qué tan lleno está (para que se vean los costales)
  const nivelDe = tipo => { const k = tipo === 'granero' ? 'comida' : 'madera'; return Math.min(1, A.eq(0).res[k] / topes[k]); };
  return {ajustar, perdido, cercania, nivelDe, calcular, tope: k => topes[k], lleno: k => !!lleno[k]};
}
