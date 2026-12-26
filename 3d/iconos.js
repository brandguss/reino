// Iconos propios (SVG) para la barra de recursos y el menú de abajo
const s = c => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${c}</svg>`;
const P = (d, f, st = '#2a1c0c') => `<path d="${d}" fill="${f}" stroke="${st}" stroke-width="1.2" stroke-linejoin="round"/>`;
export const ICONO = {
  comida: s(P('M12 3c3 3 3 7 0 10-3-3-3-7 0-10Z', '#f3c845') + P('M5 8c4 0 6 3 6 7-4 0-6-3-6-7ZM19 8c-4 0-6 3-6 7 4 0 6-3 6-7Z', '#d9a32e') + P('M11 13h2v9h-2Z', '#7f9a3c')),
  madera: s(P('M4 8h13v9H4Z', '#8b5a2e') + P('M17 8c3 0 3 9 0 9s-3-9 0-9Z', '#d8a868') + '<circle cx="17" cy="12.500" r="1.400" fill="#8b5a2e"/>' + P('M7 11h6M6 14h5', 'none', '#5a371a')),
  piedra: s(P('M3 17l3-8 6-4 6 3 3 9-4 3H7Z', '#a9a8a2') + P('M6 9l6 3 6-4M12 12v8', 'none', '#6d6c68')),
  oro:    s('<circle cx="12" cy="12" r="9" fill="#e9b93a" stroke="#7a5610" stroke-width="1.400"/><circle cx="12" cy="12" r="5.500" fill="none" stroke="#fbe08a" stroke-width="1.500"/>' + P('M12 8l1.2 2.800L16 12l-2.800 1.200L12 16l-1.200-2.800L8 12l2.800-1.200Z', '#fbe08a', '#9a7016')),
  hierro: s(P('M5 16l3-7h8l3 7Z', '#9fb0c0') + P('M8 9h8l-1.500 3.500h-5Z', '#d3dde6') + P('M3 16h18v3H3Z', '#667888')),
  pob:    s('<circle cx="9" cy="8" r="3.500" fill="#e0ac7e" stroke="#2a1c0c"/>' + P('M3 20c0-9 12-9 12 0Z', '#3f7ad0') + '<circle cx="17" cy="9" r="2.800" fill="#c98f62" stroke="#2a1c0c"/>' + P('M14 20c0-8 8-8 8 0Z', '#4f9a52')),
  armas:  s(P('M19 3h2v2L10 16l-2-2Z', '#cfd8e0') + P('M6 13l5 5-1.500 1.500-1.700-1.700L5 20.500 3.500 19l2.700-2.800L4.500 14.500Z', '#c9962f')),
  pan:    s(P('M3 15c0-8 18-8 18 0v3H3Z', '#cf8a3c') + P('M8 10l2 3M12 9l2 3M16 10l1 2', 'none', '#f4d9a0')),
  construir: s(P('M3 6l6-3 6 5-3 3Z', '#b9c2cc') + P('M11 9l2-2 8 11-3 3Z', '#9a6a38')),
  gente:  s('<circle cx="12" cy="7" r="4" fill="#e0ac7e" stroke="#2a1c0c"/>' + P('M4 22c0-12 16-12 16 0Z', '#3f7ad0') + P('M7 5c1-5 9-5 10 0Z', '#c9962f')),
  ejercito: s(P('M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5Z', '#8f2f22') + P('M12 5v14M7 10h10', 'none', '#f0d58a')),
  diplo:  s(P('M3 5h18v13H3Z', '#efe0b8') + P('M3 5l9 7 9-7', 'none') + '<circle cx="12" cy="15" r="3.200" fill="#b03a2a" stroke="#2a1c0c"/>'),
  reino:  s(P('M3 8l4.500 4L12 4l4.500 8L21 8l-2 11H5Z', '#e9b93a') + '<circle cx="12" cy="15" r="1.800" fill="#b03a2a"/>')
};
