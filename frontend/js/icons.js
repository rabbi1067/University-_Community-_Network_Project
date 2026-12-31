// Crisp SVG Line Icons & Campus/Division Cover Illustrations (XSS-safe createElementNS)
const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  home: ['M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  calendar: ['M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M16 3v4', 'M8 3v4', 'M3 10h18'],
  heart: ['M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z'],
  drop: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'],
  briefcase: ['M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M3 12h18'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  bell: ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
  compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z'],
  moon: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  sun: ['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 1v2', 'M12 21v2', 'M4.22 4.22l1.42 1.42', 'M18.36 18.36l1.42 1.42', 'M1 12h2', 'M21 12h2', 'M4.22 19.78l1.42-1.42', 'M18.36 5.64l1.42-1.42'],
  award: ['M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M8.21 13.89L7 23l5-3 5 3-1.21-9.12'],
  check: ['M20 6L9 17l-5-5'],
  flag: ['M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', 'M4 22v-7'],
  pin: ['M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z', 'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  eyeOff: ['M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94', 'M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19', 'M14.12 14.12a3 3 0 1 1-4.24-4.24', 'M1 1l22 22'],
  thumbsUp: ['M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z', 'M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3'],
  thumbsDown: ['M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3z', 'M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17'],
  trash: ['M3 6h18', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
  edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'],
  pause: ['M6 4h4v16H6z', 'M14 4h4v16h-4z'],
  play: ['M6 4l14 8-14 8z'],
  ban: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M4.93 4.93l14.14 14.14'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
};

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const child of children) if (child) node.append(child);
  return node;
}

export function icon(name) {
  const svg = svgEl('svg', { class: 'ico', viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  for (const d of (ICON_PATHS[name] || ICON_PATHS.heart)) {
    svg.append(svgEl('path', { d }));
  }
  return svg;
}

export function divisionCover(index = 0) {
  const palettes = [
    ['#d7ebe1', '#e8c27d', '#90b89e', '#4c866d', '#c3dcd0', '#f1ede0'],
    ['#ebe6d5', '#e4a972', '#b3bfa0', '#6d8c6a', '#d7dcc9', '#c47b59'],
    ['#dce8f0', '#ebc88a', '#97b4c9', '#4c7999', '#c5d7e4', '#e8e4da'],
    ['#e7e2f2', '#e8bc84', '#a89fc4', '#6d6296', '#d1cae4', '#efe9f7'],
  ];
  const [sky, sun, hillA, hillB, mist, hall] = palettes[index % palettes.length];
  const svg = svgEl('svg', { viewBox: '0 0 420 140', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 140, fill: sky }),
    svgEl('circle', { cx: 330, cy: 36, r: 22, fill: sun }),
    svgEl('path', { d: 'M0 104Q90 36 190 92T420 68V140H0Z', fill: hillA }),
    svgEl('path', { d: 'M0 118Q120 76 235 112T420 88V140H0Z', fill: hillB }),
    svgEl('rect', { x: 152, y: 50, width: 116, height: 62, rx: 3, fill: hall }),
    svgEl('path', { d: 'M140 52L210 24L280 52Z', fill: index % 2 ? '#9b5c42' : '#2d5c4d' }),
    svgEl('path', { d: 'M172 60v52 M194 60v52 M226 60v52 M248 60v52', stroke: mist, 'stroke-width': 7 }),
    svgEl('path', { d: 'M0 132Q160 106 420 128V140H0Z', fill: mist })
  );
  return svg;
}

export function heroIllustration() {
  const svg = svgEl('svg', { viewBox: '0 0 520 340', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 520, height: 340, fill: '#1d5646' }),
    svgEl('circle', { cx: 380, cy: 76, r: 52, fill: '#e8c17a', opacity: '0.92' }),
    svgEl('path', { d: 'M0 240Q145 96 290 212T520 156V340H0Z', fill: '#2f6f57' }),
    svgEl('path', { d: 'M0 286Q190 178 520 252V340H0Z', fill: '#6ea286' }),
    svgEl('path', { d: 'M62 252V114H310V252Z', fill: '#e8efe2' }),
    svgEl('path', { d: 'M46 116L186 48L326 116Z', fill: '#d3e2cd' }),
    svgEl('path', { d: 'M102 128v112 M148 128v112 M224 128v112 M270 128v112', stroke: '#9ab39d', 'stroke-width': 16 }),
    svgEl('rect', { x: 166, y: 170, width: 40, height: 82, rx: 4, fill: '#2d5c4b' }),
    svgEl('rect', { x: 332, y: 204, width: 56, height: 74, rx: 18, fill: '#e8c17a' }),
    svgEl('rect', { x: 402, y: 204, width: 56, height: 74, rx: 18, fill: '#d9ece2' }),
    svgEl('circle', { cx: 360, cy: 184, r: 19, fill: '#a97050' }),
    svgEl('circle', { cx: 430, cy: 184, r: 19, fill: '#bc8461' }),
    svgEl('path', { d: 'M342 180q18-28 36 0 M412 180q18-28 36 0', stroke: '#203a32', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' })
  );
  return svg;
}

export function eventCover(index = 0, customTag = null, showBadge = true) {
  const styles = [
    ['#1c5f4c', '#e6b86a', '#2e7d65', '#f3efe2', 'CULTURAL'],
    ['#2b4c7e', '#8ab4f8', '#426aa6', '#e6eefb', 'WELFARE'],
    ['#6c4a82', '#d7b4f3', '#8b64a6', '#f2e8fb', 'CAREER'],
  ];
  const [bg, orb, wave, pill, tag] = styles[index % styles.length];
  const svg = svgEl('svg', { viewBox: '0 0 420 160', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 160, fill: bg }),
    svgEl('circle', { cx: 340, cy: 42, r: 44, fill: orb, opacity: '0.28' }),
    svgEl('circle', { cx: 88, cy: 124, r: 58, fill: wave, opacity: '0.45' }),
    svgEl('path', { d: 'M0 116Q130 66 260 110T420 78V160H0Z', fill: wave, opacity: '0.65' })
  );
  if (showBadge) {
    svg.append(svgEl('rect', { x: 26, y: 20, width: 96, height: 26, rx: 13, fill: pill, opacity: '0.94' }));
    const label = svgEl('text', { x: 74, y: 37, 'text-anchor': 'middle', fill: bg, 'font-size': '10', 'font-weight': '800', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.08em' });
    label.textContent = customTag || tag;
    svg.append(label);
  }
  return svg;
}
export function campaignCover(index = 0, customTag = null, showBadge = true) {
  const styles = [
    ['#1b4d3e', '#7fd4b3', '#2d7660', 'RELIEF'],
    ['#8d3232', '#f5a5a5', '#b04848', 'BLOOD'],
    ['#8c6222', '#f4d38c', '#b38132', 'EDUCATION'],
  ];
  const [bg, glow, hill, tag] = styles[index % styles.length];
  const svg = svgEl('svg', { viewBox: '0 0 420 165', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 165, fill: bg }),
    svgEl('circle', { cx: 315, cy: 40, r: 52, fill: glow, opacity: '0.26' }),
    svgEl('path', { d: 'M0 116Q110 62 235 110T420 78V165H0Z', fill: hill, opacity: '0.72' })
  );
  if (showBadge) {
    svg.append(svgEl('rect', { x: 26, y: 20, width: 102, height: 26, rx: 13, fill: '#ffffff', opacity: '0.94' }));
    const label = svgEl('text', { x: 77, y: 37, 'text-anchor': 'middle', fill: bg, 'font-size': '10', 'font-weight': '800', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.08em' });
    label.textContent = customTag || tag;
    svg.append(label);
  }
  return svg;
}

export function lostItemCover(category = 'Other', kind = 'LOST', title = '') {
  const key = `${category} ${title}`.toLowerCase();
  let palette = ['#334155', '#94a3b8', '#475569', 'ITEM'];
  let shape = 'box';

  if (/book|notebook|diary|copy/.test(key)) {
    palette = ['#1e4e5f', '#7dd3fc', '#0e7490', 'BOOK'];
    shape = 'book';
  } else if (/id card|card|student id|identity/.test(key)) {
    palette = ['#14532d', '#86efac', '#166534', 'ID CARD'];
    shape = 'id';
  } else if (/charger|laptop|phone|mobile|earbud|headphone|usb|electronic/.test(key)) {
    palette = ['#312e81', '#a5b4fc', '#4338ca', 'TECH'];
    shape = 'tech';
  } else if (/pen|pencil|stationery|marker|calculator/.test(key)) {
    palette = ['#78350f', '#fcd34d', '#b45309', 'PEN'];
    shape = 'pen';
  } else if (/key|wallet|bag|watch|glass|accessor/.test(key)) {
    palette = ['#701a75', '#f0abfc', '#86198f', /key/.test(key) ? 'KEYS' : 'ITEM'];
    shape = 'key';
  }

  const [bg, accent, mid, tag] = palette;
  const svg = svgEl('svg', { viewBox: '0 0 420 150', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 150, fill: bg }),
    svgEl('circle', { cx: 340, cy: 40, r: 58, fill: accent, opacity: '0.18' }),
    svgEl('circle', { cx: 70, cy: 132, r: 64, fill: mid, opacity: '0.45' })
  );

  // Crisp recognizable vector illustration per category
  const art = svgEl('g', { transform: 'translate(220, 28)' });
  if (shape === 'book') {
    art.append(
      svgEl('rect', { x: 18, y: 8, width: 78, height: 92, rx: 8, fill: '#f8fafc', opacity: '0.96' }),
      svgEl('rect', { x: 10, y: 8, width: 16, height: 92, rx: 4, fill: accent }),
      svgEl('rect', { x: 38, y: 26, width: 44, height: 6, rx: 3, fill: bg, opacity: '0.6' }),
      svgEl('rect', { x: 38, y: 40, width: 34, height: 5, rx: 2.5, fill: '#94a3b8' }),
      svgEl('rect', { x: 38, y: 52, width: 40, height: 5, rx: 2.5, fill: '#cbd5e1' })
    );
  } else if (shape === 'id') {
    art.append(
      svgEl('rect', { x: 0, y: 16, width: 118, height: 76, rx: 10, fill: '#f8fafc', opacity: '0.96' }),
      svgEl('rect', { x: 0, y: 16, width: 118, height: 18, rx: 10, fill: accent }),
      svgEl('rect', { x: 14, y: 44, width: 28, height: 32, rx: 6, fill: mid, opacity: '0.65' }),
      svgEl('rect', { x: 52, y: 46, width: 52, height: 6, rx: 3, fill: bg, opacity: '0.7' }),
      svgEl('rect', { x: 52, y: 58, width: 38, height: 5, rx: 2.5, fill: '#94a3b8' }),
      svgEl('rect', { x: 52, y: 69, width: 44, height: 5, rx: 2.5, fill: '#cbd5e1' })
    );
  } else if (shape === 'tech') {
    art.append(
      svgEl('rect', { x: 14, y: 18, width: 92, height: 60, rx: 8, fill: '#f8fafc', opacity: '0.95' }),
      svgEl('rect', { x: 22, y: 26, width: 76, height: 42, rx: 4, fill: mid }),
      svgEl('rect', { x: 4, y: 80, width: 112, height: 8, rx: 4, fill: accent })
    );
  } else if (shape === 'pen') {
    art.append(
      svgEl('path', { d: 'M24 84 L92 16 L108 32 L40 100 L18 106 Z', fill: '#f8fafc', opacity: '0.96' }),
      svgEl('path', { d: 'M84 24 L92 16 L108 32 L100 40 Z', fill: accent }),
      svgEl('path', { d: 'M18 106 L24 84 L40 100 Z', fill: '#fbbf24' }),
      svgEl('rect', { x: 50, y: 96, width: 64, height: 4, rx: 2, fill: accent, opacity: '0.7' })
    );
  } else if (shape === 'key') {
    art.append(
      svgEl('circle', { cx: 36, cy: 52, r: 22, fill: 'none', stroke: '#f8fafc', 'stroke-width': 11 }),
      svgEl('rect', { x: 56, y: 47, width: 58, height: 10, rx: 5, fill: '#f8fafc' }),
      svgEl('rect', { x: 92, y: 56, width: 9, height: 16, rx: 3, fill: accent }),
      svgEl('rect', { x: 105, y: 56, width: 8, height: 12, rx: 3, fill: accent })
    );
  } else {
    art.append(
      svgEl('rect', { x: 22, y: 20, width: 78, height: 68, rx: 14, fill: '#f8fafc', opacity: '0.95' }),
      svgEl('rect', { x: 42, y: 38, width: 38, height: 32, rx: 8, fill: accent, opacity: '0.75' })
    );
  }
  svg.append(art);

  // Top-left HTML overlay badges handle text cleanly (zero SVG clipping!)
  return svg;
}

export function housingCover(type = 'MESS', index = 0) {
  const styles = {
    MESS:   ['#14532d', '#86efac', '#166534'],
    HOSTEL: ['#1e3a8a', '#93c5fd', '#1d4ed8'],
    SUBLET: ['#581c87', '#d8b4fe', '#6b21a8'],
    SEAT:   ['#7c2d12', '#fdba74', '#9a3412'],
  };
  const [bg, accent, mid] = styles[type] || styles.MESS;
  const svg = svgEl('svg', { viewBox: '0 0 420 170', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 170, fill: bg }),
    svgEl('circle', { cx: 360, cy: 36, r: 64, fill: accent, opacity: '0.2' }),
    svgEl('circle', { cx: 64, cy: 148, r: 68, fill: accent, opacity: '0.1' }),
    svgEl('path', { d: 'M0 132 Q120 96 260 128 T420 108 V170 H0 Z', fill: mid, opacity: '0.58' }),
    // Apartment skyline silhouette centered-right (clean architectural look)
    svgEl('g', { transform: `translate(${196 + (index % 2) * 14}, 28)` },
      svgEl('rect', { x: -54, y: 42, width: 46, height: 96, rx: 6, fill: mid, opacity: '0.75' }),
      svgEl('rect', { x: -44, y: 56, width: 10, height: 10, rx: 2, fill: accent, opacity: '0.65' }),
      svgEl('rect', { x: -28, y: 56, width: 10, height: 10, rx: 2, fill: accent, opacity: '0.45' }),
      svgEl('rect', { x: -44, y: 76, width: 10, height: 10, rx: 2, fill: accent, opacity: '0.45' }),
      svgEl('rect', { x: -28, y: 76, width: 10, height: 10, rx: 2, fill: accent, opacity: '0.65' }),
      svgEl('rect', { x: 0, y: 18, width: 112, height: 120, rx: 10, fill: '#f8fafc', opacity: '0.96' }),
      svgEl('polygon', { points: '-8,22 56,-6 120,22', fill: accent }),
      svgEl('rect', { x: 18, y: 38, width: 22, height: 18, rx: 3, fill: bg, opacity: '0.78' }),
      svgEl('rect', { x: 72, y: 38, width: 22, height: 18, rx: 3, fill: bg, opacity: '0.78' }),
      svgEl('rect', { x: 18, y: 68, width: 22, height: 18, rx: 3, fill: bg, opacity: '0.78' }),
      svgEl('rect', { x: 72, y: 68, width: 22, height: 18, rx: 3, fill: bg, opacity: '0.78' }),
      svgEl('rect', { x: 44, y: 96, width: 24, height: 42, rx: 4, fill: mid })
    ),
    svgEl('g', { transform: 'translate(24, 92)' },
      svgEl('rect', { x: 0, y: 0, width: 102, height: 8, rx: 4, fill: accent, opacity: '0.7' }),
      svgEl('rect', { x: 0, y: 16, width: 72, height: 6, rx: 3, fill: '#ffffff', opacity: '0.45' }),
      svgEl('rect', { x: 0, y: 30, width: 88, height: 6, rx: 3, fill: '#ffffff', opacity: '0.28' })
    )
  );
  return svg;
}

export function researchCover(domain = 'AI', title = '') {
  const txt = `${domain} ${title}`.toLowerCase();
  let bg = '#0f172a';
  let bg2 = '#1e3a8a';
  let accent = '#38bdf8';
  let variant = 'ai';

  if (/\b(iot|sensor|mqtt|esp|energy|hardware|embedded)\b/.test(txt)) {
    bg = '#062c22'; bg2 = '#0f766e'; accent = '#5eead4'; variant = 'iot';
  } else if (/\b(data|transit|route|stat|statistics|gis|analytics|sql)\b/.test(txt)) {
    bg = '#172554'; bg2 = '#1d4ed8'; accent = '#93c5fd'; variant = 'data';
  } else if (/\b(web|se|software|app|portal|qr|fullstack)\b/.test(txt)) {
    bg = '#2e1065'; bg2 = '#5b21b6'; accent = '#c4b5fd'; variant = 'web';
  } else {
    bg = '#0c1f35'; bg2 = '#0e7490'; accent = '#67e8f9'; variant = 'ai';
  }

  const svg = svgEl('svg', { viewBox: '0 0 420 170', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 170, fill: bg }),
    svgEl('polygon', { points: '0,170 210,0 420,0 420,170', fill: bg2, opacity: '0.46' }),
    svgEl('circle', { cx: 365, cy: 35, r: 72, fill: accent, opacity: '0.14' }),
    svgEl('circle', { cx: 52, cy: 150, r: 58, fill: accent, opacity: '0.1' })
  );

  for (let i = 0; i < 4; i += 1) {
    svg.append(svgEl('line', { x1: 0, y1: 32 + i * 36, x2: 420, y2: 32 + i * 36, stroke: '#ffffff', 'stroke-opacity': '0.05', 'stroke-width': 1 }));
  }

  if (variant === 'ai') {
    // Neural network nodes + connections
    const edges = [[236,44,296,84],[236,120,296,84],[296,84,358,52],[296,84,358,118],[236,44,296,36],[296,36,358,52],[236,120,296,132],[296,132,358,118]];
    edges.forEach(([x1,y1,x2,y2]) => svg.append(svgEl('line', { x1, y1, x2, y2, stroke: accent, 'stroke-opacity': '0.55', 'stroke-width': 2.2 })));
    [[236,44],[236,120],[296,36],[296,84],[296,132],[358,52],[358,118]].forEach(([cx,cy], i) => {
      svg.append(svgEl('circle', { cx, cy, r: i === 3 ? 13 : 9, fill: i === 3 ? '#f8fafc' : accent, opacity: i === 3 ? '0.96' : '0.88' }));
    });
    const t = svgEl('text', { x: 26, y: 108, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'ui-monospace, Consolas, monospace' });
    t.textContent = 'AI / NLP';
    svg.append(t);
    const s = svgEl('text', { x: 26, y: 130, fill: accent, 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.07em' });
    s.textContent = 'TRANSFORMERS · BENCHMARK';
    svg.append(s);
  } else if (variant === 'iot') {
    // Microchip + signal rings
    svg.append(
      svgEl('rect', { x: 258, y: 48, width: 76, height: 74, rx: 12, fill: '#f8fafc', opacity: '0.95' }),
      svgEl('rect', { x: 274, y: 64, width: 44, height: 42, rx: 6, fill: bg2 }),
      svgEl('circle', { cx: 296, cy: 85, r: 9, fill: accent }),
      svgEl('path', { d: 'M234 62 H258 M234 85 H258 M234 108 H258 M334 62 H358 M334 85 H358 M334 108 H358 M276 28 V48 M296 28 V48 M316 28 V48 M276 122 V142 M296 122 V142 M316 122 V142', stroke: accent, 'stroke-width': 4, 'stroke-linecap': 'round' })
    );
    const t = svgEl('text', { x: 26, y: 108, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'ui-monospace, Consolas, monospace' });
    t.textContent = 'IoT LAB';
    svg.append(t);
    const s = svgEl('text', { x: 26, y: 130, fill: accent, 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.07em' });
    s.textContent = 'SENSORS · MQTT · ESP32';
    svg.append(s);
  } else if (variant === 'data') {
    // Bars + upward trend line
    svg.append(
      svgEl('rect', { x: 238, y: 96, width: 22, height: 42, rx: 5, fill: accent, opacity: '0.52' }),
      svgEl('rect', { x: 270, y: 74, width: 22, height: 64, rx: 5, fill: accent, opacity: '0.72' }),
      svgEl('rect', { x: 302, y: 50, width: 22, height: 88, rx: 5, fill: '#f8fafc', opacity: '0.92' }),
      svgEl('rect', { x: 334, y: 34, width: 22, height: 104, rx: 5, fill: accent }),
      svgEl('path', { d: 'M234 90 L282 64 L314 58 L368 24', fill: 'none', stroke: '#f8fafc', 'stroke-width': 3.5, 'stroke-linecap': 'round' })
    );
    const t = svgEl('text', { x: 26, y: 108, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'system-ui, sans-serif' });
    t.textContent = 'Data Lab';
    svg.append(t);
    const s = svgEl('text', { x: 26, y: 130, fill: accent, 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.07em' });
    s.textContent = 'ANALYTICS · OPTIMIZATION';
    svg.append(s);
  } else {
    // Clean browser / API window
    svg.append(
      svgEl('rect', { x: 226, y: 34, width: 164, height: 104, rx: 12, fill: '#f8fafc', opacity: '0.95' }),
      svgEl('rect', { x: 226, y: 34, width: 164, height: 22, rx: 12, fill: accent }),
      svgEl('rect', { x: 242, y: 70, width: 52, height: 52, rx: 8, fill: bg2, opacity: '0.2' }),
      svgEl('rect', { x: 306, y: 70, width: 68, height: 20, rx: 5, fill: bg2, opacity: '0.82' }),
      svgEl('rect', { x: 306, y: 100, width: 68, height: 20, rx: 5, fill: accent, opacity: '0.72' })
    );
    const t = svgEl('text', { x: 26, y: 108, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'ui-monospace, Consolas, monospace' });
    t.textContent = '< Web / >';
    svg.append(t);
    const s = svgEl('text', { x: 26, y: 130, fill: accent, 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.07em' });
    s.textContent = 'SYSTEMS · RESEARCH';
    svg.append(s);
  }
  return svg;
}

export function mentorshipCover(topics = '', index = 0) {
  const txt = topics.toLowerCase();
  let bg = '#124a3c';
  let bg2 = '#1d7a62';
  let accent = '#6ee7b7';
  let tag = 'MENTOR';
  if (/\b(spring|java|system|backend)\b/.test(txt)) {
    bg = '#0c2734'; bg2 = '#155e75'; accent = '#67e8f9'; tag = 'BACKEND';
  } else if (/\b(ielts|study|studies|sop|scholarship)\b/.test(txt)) {
    bg = '#3b1d5e'; bg2 = '#6d28d9'; accent = '#d8b4fe'; tag = 'ABROAD';
  } else if (/\b(frontend|ui|css|js|javascript|web)\b/.test(txt)) {
    bg = '#1e1b4b'; bg2 = '#4338ca'; accent = '#a5b4fc'; tag = 'FRONTEND';
  }
  const svg = svgEl('svg', { viewBox: '0 0 420 170', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 170, fill: bg }),
    svgEl('polygon', { points: '0,170 190,0 420,0 420,170', fill: bg2, opacity: '0.5' }),
    svgEl('circle', { cx: 356, cy: 40, r: 66, fill: accent, opacity: '0.18' }),
    svgEl('g', { transform: 'translate(268, 36)' },
      svgEl('rect', { x: 0, y: 0, width: 118, height: 96, rx: 14, fill: '#f8fafc', opacity: '0.94' }),
      svgEl('circle', { cx: 59, cy: 48, r: 22, fill: bg2 }),
      svgEl('polygon', { points: '53,36 74,48 53,60', fill: '#f8fafc' })
    )
  );
  const title = svgEl('text', { x: 26, y: 108, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'system-ui, sans-serif' });
  title.textContent = tag;
  svg.append(title);
  const sub = svgEl('text', { x: 26, y: 130, fill: accent, 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.07em' });
  sub.textContent = 'CURATED COURSE TRACK';
  svg.append(sub);
  return svg;
}

export function careerCover(listingType = 'JOB', title = '', employer = '') {
  const txt = `${title} ${employer} ${listingType}`.toLowerCase();
  let bg = '#0f2922';
  let bg2 = '#176b56';
  let accent = '#6ee7b7';
  let badge = 'CAREER';
  let variant = 'java';

  if (/\b(java|spring|backend|api|sql|docker|cloud)\b/.test(txt)) {
    bg = '#0c1f2e';
    bg2 = '#144552';
    accent = '#38bdf8';
    badge = /\bjava\b/.test(txt) ? 'JAVA · SPRING' : 'BACKEND';
    variant = 'java';
  } else if (/\b(frontend|react|ui|ux|web|css|design|html|javascript)\b/.test(txt)) {
    bg = '#1e1b4b';
    bg2 = '#3730a3';
    accent = '#c4b5fd';
    badge = 'FRONTEND · UI';
    variant = 'frontend';
  } else if (/data|ai|ml|python|analytics|research|fellowship/.test(txt)) {
    bg = '#16302b';
    bg2 = '#0f766e';
    accent = '#5eead4';
    badge = /fellow/.test(txt) ? 'FELLOWSHIP' : 'DATA · AI';
    variant = 'data';
  }

  const svg = svgEl('svg', { viewBox: '0 0 420 156', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  svg.append(
    svgEl('rect', { width: 420, height: 156, fill: bg }),
    svgEl('polygon', { points: '0,156 180,0 420,0 420,156', fill: bg2, opacity: '0.52' }),
    svgEl('circle', { cx: 360, cy: 36, r: 62, fill: accent, opacity: '0.16' }),
    svgEl('circle', { cx: 52, cy: 138, r: 54, fill: accent, opacity: '0.12' })
  );

  // Subtle circuit / grid lines for executive tech aesthetic
  for (let i = 0; i < 4; i += 1) {
    svg.append(svgEl('line', { x1: 0, y1: 30 + i * 34, x2: 420, y2: 30 + i * 34, stroke: '#ffffff', 'stroke-opacity': '0.05', 'stroke-width': 1 }));
  }

  if (variant === 'java') {
    // Sleek Java / Spring Boot IDE code card + stylized coffee emblem
    svg.append(
      svgEl('g', { transform: 'translate(212, 22)' },
        svgEl('rect', { x: 0, y: 0, width: 184, height: 112, rx: 12, fill: '#07131d', opacity: '0.88', stroke: accent, 'stroke-opacity': '0.35' }),
        svgEl('circle', { cx: 16, cy: 15, r: 4, fill: '#f87171' }),
        svgEl('circle', { cx: 30, cy: 15, r: 4, fill: '#fbbf24' }),
        svgEl('circle', { cx: 44, cy: 15, r: 4, fill: '#34d399' }),
        svgEl('rect', { x: 16, y: 34, width: 58, height: 6, rx: 3, fill: '#38bdf8' }),
        svgEl('rect', { x: 80, y: 34, width: 72, height: 6, rx: 3, fill: '#94a3b8', opacity: '0.8' }),
        svgEl('rect', { x: 26, y: 50, width: 42, height: 6, rx: 3, fill: '#34d399' }),
        svgEl('rect', { x: 74, y: 50, width: 88, height: 6, rx: 3, fill: '#e2e8f0', opacity: '0.75' }),
        svgEl('rect', { x: 26, y: 66, width: 96, height: 6, rx: 3, fill: '#fbbf24', opacity: '0.85' }),
        svgEl('rect', { x: 16, y: 82, width: 64, height: 6, rx: 3, fill: '#c4b5fd', opacity: '0.8' }),
        svgEl('rect', { x: 86, y: 82, width: 46, height: 6, rx: 3, fill: '#38bdf8', opacity: '0.7' })
      )
    );
    const jBadge = svgEl('text', { x: 24, y: 98, fill: '#f8fafc', 'font-size': '28', 'font-weight': '800', 'font-family': 'ui-monospace, Consolas, monospace', opacity: '0.94' });
    jBadge.textContent = '{ Java }';
    svg.append(jBadge);
    const sub = svgEl('text', { x: 26, y: 120, fill: accent, 'font-size': '11.5', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.06em' });
    sub.textContent = 'SPRING BOOT · REST API';
    svg.append(sub);
  } else if (variant === 'frontend') {
    svg.append(
      svgEl('g', { transform: 'translate(222, 24)' },
        svgEl('rect', { x: 0, y: 0, width: 174, height: 108, rx: 12, fill: '#f8fafc', opacity: '0.94' }),
        svgEl('rect', { x: 0, y: 0, width: 174, height: 22, rx: 12, fill: accent }),
        svgEl('rect', { x: 14, y: 34, width: 62, height: 60, rx: 8, fill: bg2, opacity: '0.2' }),
        svgEl('rect', { x: 86, y: 34, width: 74, height: 26, rx: 6, fill: bg2, opacity: '0.8' }),
        svgEl('rect', { x: 86, y: 68, width: 74, height: 26, rx: 6, fill: accent, opacity: '0.65' })
      )
    );
    const fTxt = svgEl('text', { x: 24, y: 98, fill: '#f8fafc', 'font-size': '26', 'font-weight': '800', 'font-family': 'ui-monospace, Consolas, monospace' });
    fTxt.textContent = '< UI / >';
    svg.append(fTxt);
    const sub = svgEl('text', { x: 26, y: 120, fill: accent, 'font-size': '11.5', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.06em' });
    sub.textContent = 'HTML · CSS · JAVASCRIPT';
    svg.append(sub);
  } else {
    svg.append(
      svgEl('g', { transform: 'translate(228, 30)' },
        svgEl('rect', { x: 0, y: 54, width: 24, height: 42, rx: 5, fill: accent, opacity: '0.6' }),
        svgEl('rect', { x: 34, y: 36, width: 24, height: 60, rx: 5, fill: accent, opacity: '0.78' }),
        svgEl('rect', { x: 68, y: 18, width: 24, height: 78, rx: 5, fill: '#f8fafc', opacity: '0.92' }),
        svgEl('rect', { x: 102, y: 4, width: 24, height: 92, rx: 5, fill: accent })
      )
    );
    const dTxt = svgEl('text', { x: 24, y: 98, fill: '#f8fafc', 'font-size': '25', 'font-weight': '800', 'font-family': 'system-ui, sans-serif' });
    dTxt.textContent = 'Analytics';
    svg.append(dTxt);
    const sub = svgEl('text', { x: 26, y: 120, fill: accent, 'font-size': '11.5', 'font-weight': '700', 'font-family': 'system-ui, sans-serif', 'letter-spacing': '0.06em' });
    sub.textContent = 'DATA · INSIGHTS · GROWTH';
    svg.append(sub);
  }

  return svg;
}

export function brandContactIcon(kind) {
  const svg = svgEl('svg', { viewBox: '0 0 24 24', width: 14, height: 14, fill: 'currentColor', 'aria-hidden': 'true' });
  if (kind === 'whatsapp') {
    svg.append(svgEl('path', { d: 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1 .2-3.4-.8-2.9-1.2-4.7-4.1-4.8-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6-.2.3-.4.5-.6.8-.2.2-.3.4-.1.7.2.4.9 1.4 1.9 2.3 1.3 1.1 2.4 1.5 2.7 1.6.3.2.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.5-.3.8-.2l2.1 1c.3.2.5.3.6.4.1.2.1.7-.1 1.3z' }));
  } else if (kind === 'call') {
    svg.append(svgEl('path', { d: 'M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z' }));
  } else if (kind === 'facebook') {
    svg.append(svgEl('path', { d: 'M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z' }));
  } else if (kind === 'linkedin') {
    svg.append(svgEl('path', { d: 'M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5A1.97 1.97 0 1 0 5.25 7.44A1.97 1.97 0 1 0 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.08 8.22C14.3 8.22 13.38 9.2 12.92 9.93V8.5H9.55C9.6 9.48 9.55 19.5 9.55 19.5H12.92V13.36C12.92 13.02 12.95 12.69 13.05 12.45C13.32 11.78 13.94 11.09 14.98 11.09C16.34 11.09 17.07 12.12 17.07 13.63V19.5H20.44V13.02Z' }));
  } else {
    svg.append(svgEl('path', { d: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z' }));
  }
  return svg;
}
