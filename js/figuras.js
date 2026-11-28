/* Figuras SVG del simulador: tren del sistema (Desafío 1) y esquema de cuerpos de agua (Desafío 3). */
(function (G) {
  'use strict';
  const ICAT = (G.ICAT = G.ICAT || {});
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function envolver(texto, max) {
    const lineas = []; let l = '';
    for (const p of String(texto).split(/\s+/)) {
      if (l && (l + ' ' + p).length > max) { lineas.push(l); l = p; } else l = l ? l + ' ' + p : p;
    }
    if (l) lineas.push(l);
    return lineas;
  }

  function textoCaja(x, y, w, h, cod, texto, base) {
    let fs = base, max = Math.floor(w / (fs * 0.56));
    let lin = envolver(texto, max);
    while (lin.length > 4 && fs > 9) { fs -= 1; max = Math.floor(w / (fs * 0.56)); lin = envolver(texto, max); }
    const alto = (lin.length + 1) * (fs + 2.5);
    let y0 = y + (h - alto) / 2 + fs;
    let out = `<text x="${x + w / 2}" y="${y0}" class="cod" text-anchor="middle" font-size="${fs + 1}">${esc(cod)}</text>`;
    lin.forEach((t) => { y0 += fs + 2.5; out += `<text x="${x + w / 2}" y="${y0}" text-anchor="middle" font-size="${fs}">${esc(t)}</text>`; });
    return out;
  }

  // ---------- Tren del sistema ----------
  function tren(bloques, cols) {
    const main = bloques.filter((b) => !b.satelite);
    const sats = bloques.filter((b) => b.satelite);
    const COLS = cols || 5, BW = 160, BH = 84, HG = 34, LANE = 104, MX = 40, MY = 22, SW = 150, SH = 76;
    const filas = Math.ceil(main.length / COLS);
    const filaDe = (cod) => Math.floor(main.findIndex((b) => b.cod === cod) / COLS);
    // Alto del carril bajo cada fila: amplio si hay derivaciones, estrecho si no.
    const carril = [...Array(filas).keys()].map((r) => (sats.some((s) => filaDe(s.padre) === r) ? LANE : r < filas - 1 ? 46 : 0));
    const yFila = [MY]; for (let r = 1; r < filas; r++) yFila.push(yFila[r - 1] + BH + carril[r - 1]);
    const pos = (i) => {
      const r = Math.floor(i / COLS), c0 = i % COLS, c = r % 2 === 0 ? c0 : COLS - 1 - c0;
      return { x: MX + c * (BW + HG), y: yFila[r], r, c };
    };
    const W = MX * 2 + COLS * BW + (COLS - 1) * HG;
    const H = yFila[filas - 1] + BH + carril[filas - 1] + MY;
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="fig-tren" role="img" aria-label="Esquema del sistema propuesto">
      <defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#334"/></marker></defs>
      <style>.fig-tren text{font-family:'Liberation Sans',Arial,sans-serif;fill:#1d2433}.fig-tren .cod{font-weight:700;fill:#0b5394}</style>`;
    // Conectores del flujo principal.
    for (let i = 0; i < main.length - 1; i++) {
      const a = pos(i), b = pos(i + 1), ya = a.y + BH / 2, yb = b.y + BH / 2;
      if (a.r === b.r) {
        if (a.r % 2 === 0) svg += `<line x1="${a.x + BW}" y1="${ya}" x2="${b.x - 2}" y2="${yb}" stroke="#334" stroke-width="2" marker-end="url(#fl)"/>`;
        else svg += `<line x1="${a.x}" y1="${ya}" x2="${b.x + BW + 2}" y2="${yb}" stroke="#334" stroke-width="2" marker-end="url(#fl)"/>`;
      } else if (a.r % 2 === 0) {
        const xr = a.x + BW + 18;
        svg += `<path d="M${a.x + BW},${ya} H${xr} V${yb} H${b.x + BW + 2}" fill="none" stroke="#334" stroke-width="2" marker-end="url(#fl)"/>`;
      } else {
        const xl = a.x - 18;
        svg += `<path d="M${a.x},${ya} H${xl} V${yb} H${b.x - 2}" fill="none" stroke="#334" stroke-width="2" marker-end="url(#fl)"/>`;
      }
    }
    // Bloques principales.
    main.forEach((b, i) => {
      const p = pos(i);
      svg += `<rect x="${p.x}" y="${p.y}" width="${BW}" height="${BH}" rx="8" fill="#ffffff" stroke="#2b3a55" stroke-width="1.6"/>`;
      svg += textoCaja(p.x + 6, p.y, BW - 12, BH, b.cod, b.texto, 12.5);
    });
    // Derivaciones (lodos, bypass, recirculación).
    for (const s of sats) {
      const i = main.findIndex((b) => b.cod === s.padre), p = pos(i);
      const sx = p.x + (BW - SW) / 2, sy = p.y + BH + (LANE - SH) / 2;
      svg += `<line x1="${p.x + BW / 2}" y1="${p.y + BH}" x2="${p.x + BW / 2}" y2="${sy - 2}" stroke="#556" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#fl)"/>`;
      svg += `<rect x="${sx}" y="${sy}" width="${SW}" height="${SH}" rx="8" fill="#f1f3f7" stroke="#6b7280" stroke-width="1.3" stroke-dasharray="5 3"/>`;
      svg += textoCaja(sx + 5, sy, SW - 10, SH, s.cod, s.texto, 11.5);
    }
    return svg + '</svg>';
  }

  // ---------- Esquema de cuerpos de agua ----------
  function mapa(cuerpos) {
    const W = 980, H = 500;
    const P = (t) => [40 + 900 * t, 300 - 235 * t + 60 * Math.sin(Math.PI * t)];
    const T = (t) => { const dx = 900, dy = -235 + 60 * Math.PI * Math.cos(Math.PI * t), n = Math.hypot(dx, dy); return [dx / n, dy / n]; };
    const Nl = (t) => { const [tx, ty] = T(t); return [-ty, tx]; }; // normal hacia tierra
    const pt = (t, d = 0, s = 0) => { const [x, y] = P(t), [nx, ny] = Nl(t), [tx, ty] = T(t); return [x + nx * d + tx * s, y + ny * d + ty * s]; };
    const costa = []; for (let i = 0; i <= 100; i++) costa.push(P(-0.06 + i * 0.0112));
    const linea = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const banda = (t0, t1, d) => { const a = [], b = []; for (let i = 0; i <= 20; i++) { const t = t0 + (t1 - t0) * i / 20; a.push(pt(t, -2)); b.push(pt(t, d)); } return linea(a.concat(b.reverse())) + ' Z'; };
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="fig-mapa" role="img" aria-label="Esquema de cuerpos de agua del Distrito">
      <defs><pattern id="rayado" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#2f7d32" stroke-width="2" opacity=".45"/></pattern></defs>
      <style>.fig-mapa text{font-family:'Liberation Sans',Arial,sans-serif}</style>
      <rect width="${W}" height="${H}" fill="#f3efe2"/>
      <path d="${linea(costa)} L${W},0 L0,0 Z" fill="#d7ebf7"/>
      <path d="${linea(costa)}" fill="none" stroke="#4a7fa8" stroke-width="2"/>`;
    // Zonas de referencia.
    svg += `<path d="${banda(0.255, 0.415, 62)}" fill="#9aa3ad" opacity=".55"/>`;
    svg += `<path d="${banda(0.43, 0.535, 54)}" fill="url(#rayado)"/>`;
    const lab = (t, d, txt, o = '') => { const [x, y] = pt(t, d); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" ${o}>${txt}</text>`; };
    svg += lab(0.335, -34, 'Santa Marta', 'font-size="13" font-weight="700" fill="#374151"') + lab(0.335, -20, '(zona urbana sombreada)', 'font-size="10.5" fill="#4b5563"');
    svg += lab(0.48, -26, 'PNN Tayrona', 'font-size="12" font-weight="700" fill="#2f7d32"');
    svg += lab(0.135, -30, 'Ciénaga', 'font-size="12" fill="#374151" font-style="italic"');
    svg += lab(0.99, -26, 'La Guajira →', 'font-size="11.5" fill="#374151"');
    svg += `<text x="330" y="70" font-size="22" font-style="italic" fill="#3c6e91">Mar Caribe</text>`;
    // Sierra Nevada.
    for (let k = 0; k < 9; k++) {
      const x = 480 + k * 56, y = 474 - (k % 3) * 9, h = 34 + (k % 4) * 8;
      svg += `<path d="M${x - 26},${y} L${x},${y - h} L${x + 26},${y} Z" fill="#c9bfa4" stroke="#a89c7c"/>`;
    }
    svg += `<text x="720" y="492" text-anchor="middle" font-size="13" font-weight="700" fill="#6b5e3f">Sierra Nevada de Santa Marta</text>`;
    // Cuerpos de agua.
    const letras = [];
    for (const c of cuerpos) {
      const t = c.pos;
      if (c.tipo === 'Río') {
        const L = 150 + ((t * 1000) % 7) * 4;
        const [x0, y0] = pt(t, L, 6), [x1, y1] = pt(t, L * 0.66, -12), [x2, y2] = pt(t, L * 0.33, 10), [x3, y3] = pt(t, 0);
        svg += `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} Q${x1.toFixed(1)},${y1.toFixed(1)} ${((x1 + x2) / 2).toFixed(1)},${((y1 + y2) / 2).toFixed(1)} T${x3.toFixed(1)},${y3.toFixed(1)}" fill="none" stroke="#2f6fa3" stroke-width="3" stroke-linecap="round"/>`;
        letras.push([c._letra, ...pt(t, L * 0.62, t > 0.9 ? -22 : 20)]);
      } else {
        const grande = c.id === 'cgsm';
        const rx = grande ? 56 : 20, ry = grande ? 28 : 11, d = grande ? 44 : 22;
        const [x, y] = pt(t, d);
        const ang = Math.atan2(T(t)[1], T(t)[0]) * 180 / Math.PI;
        svg += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx}" ry="${ry}" transform="rotate(${ang.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#8cc4e8" stroke="#2f6fa3" stroke-width="1.5"/>`;
        letras.push([c._letra, ...pt(t, d + ry + 18, 0)]);
      }
    }
    for (const [l, x, y] of letras) svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="#fff" stroke="#b42318" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="#b42318">${esc(l)}</text>`;
    // Leyenda.
    svg += `<g transform="translate(12,12)"><rect width="196" height="96" rx="6" fill="#fff" opacity=".9" stroke="#cbd5e1"/>
      <line x1="12" y1="20" x2="40" y2="20" stroke="#2f6fa3" stroke-width="3"/><text x="48" y="24" font-size="11.5">Río</text>
      <ellipse cx="26" cy="40" rx="13" ry="7" fill="#8cc4e8" stroke="#2f6fa3"/><text x="48" y="44" font-size="11.5">Humedal o ciénaga</text>
      <rect x="13" y="54" width="26" height="12" fill="#9aa3ad" opacity=".6"/><text x="48" y="64" font-size="11.5">Zona urbana</text>
      <rect x="13" y="74" width="26" height="12" fill="url(#rayado)" stroke="#2f7d32" stroke-width=".5"/><text x="48" y="84" font-size="11.5">Parque Nacional Natural</text></g>`;
    svg += `<text x="14" y="126" font-size="10" fill="#4b5563">Esquema sin escala; posiciones aproximadas de suroeste a noreste.</text>`;
    return svg + '</svg>';
  }

  ICAT.figuras = { tren, mapa };
})(typeof window !== 'undefined' ? window : globalThis);
