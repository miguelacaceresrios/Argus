// Renderers SVG puros. Cada módulo devuelve { h, body } para un ancho W; card() los acomoda según el layout.
const PAD = 20;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);
// ancho aprox por carácter: 0.6em. Recorta con elipsis en vez de desbordar.
const cut = (s, px, maxPx) => { s = String(s); const max = Math.max(1, Math.floor(maxPx / (px * 0.6))); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const textW = (s, px) => String(s).length * px * 0.6;
const pctTxt = p => (p * 100).toFixed(p < 0.1 ? 1 : 0) + '%';

// Colores oficiales de GitHub para los lenguajes más comunes (palette=github).
export const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Java: '#b07219', 'C#': '#178600',
  'C++': '#f34b7d', C: '#555555', Go: '#00ADD8', Rust: '#dea584', PHP: '#4F5D95', Ruby: '#701516',
  Kotlin: '#A97BFF', Swift: '#F05138', Dart: '#00B4AB', HTML: '#e34c26', CSS: '#563d7c', SCSS: '#c6538c',
  Shell: '#89e051', PowerShell: '#012456', GDScript: '#355570', Lua: '#000080', Vue: '#41b883',
  Svelte: '#ff3e00', 'Jupyter Notebook': '#DA5B0B', Elixir: '#6e4a7e', Haskell: '#5e5086',
  ShaderLab: '#222c37', HLSL: '#aace60', Dockerfile: '#384d54', 'Objective-C': '#438eff', R: '#198CE7',
};

// Color de cada lenguaje: acento en escalones de opacidad, o el color de GitHub si existe.
// Paletas vivas: arcoíris = vuelta completa al círculo de color; aurora = neón que se va moviendo.
const RAINBOW = ['#ff3b3b', '#ff8a00', '#ffd400', '#3ddc4a', '#00c2ff', '#3b6bff', '#a63bff', '#ff3bc8'];
const AURORA = ['#ff00e5', '#00fff0', '#fffb00', '#7b2dff', '#00ff66', '#ff6b00', '#ff2f6d', '#2de2ff'];
const VIVID = { rainbow: RAINBOW, aurora: AURORA };

function paint(t, o) {
  return (name, i) => {
    if (VIVID[o.palette]) return { fill: VIVID[o.palette][i % 8], op: 1 };
    if (o.palette === 'github' && LANG_COLORS[name]) return { fill: LANG_COLORS[name], op: 1 };
    return { fill: t.accent, op: Math.max(0.22, 1 - i * 0.14) };
  };
}
const fillAttr = c => `fill="${c.fill}"${c.op < 1 ? ` fill-opacity="${c.op.toFixed(2)}"` : ''}`;
const strokeAttr = c => `stroke="${c.fill}"${c.op < 1 ? ` stroke-opacity="${c.op.toFixed(2)}"` : ''}`;

// align=center centra títulos de sección y cabecera.
function title(text, t, W, o) {
  if (!text) return '';
  const mid = o?.align === 'center';
  return `<text x="${mid ? W / 2 : PAD}" y="18" fill="${t.muted}" font-size="11" letter-spacing="2"${mid ? ' text-anchor="middle"' : ''}>${esc(text.toUpperCase())}</text>`;
}
// y donde empieza el contenido: deja sitio al título solo si se muestra.
const top = o => (o.labels ? 36 : 18);
// porcentajes relativos a lo que se muestra (para gráficas de partes de un todo)
const shares = rows => { const s = rows.reduce((a, r) => a + r.value, 0) || 1; return rows.map(r => ({ ...r, share: r.value / s })); };

// Fila de "pastillas" que salta de línea cuando no cabe. items: [{ text, color, sub }]
function pills(items, t, W, y0) {
  let x = PAD, y = y0, body = '';
  for (const it of items) {
    const w = 22 + textW(it.text, 12) + (it.sub ? textW(it.sub, 11) + 6 : 0);
    if (x + w > W - PAD && x > PAD) { x = PAD; y += 32; }
    const c = it.color || { fill: t.accent, op: 1 };
    body += `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="24" rx="12" fill="${c.fill}" fill-opacity="${(0.14 * c.op).toFixed(2)}" ${strokeAttr(c)}/>` +
            `<text x="${x + 11}" y="${y + 16}" fill="${t.fg}" font-size="12">${esc(it.text)}` +
            (it.sub ? `<tspan fill="${t.muted}" font-size="11" dx="6">${esc(it.sub)}</tspan>` : '') + `</text>`;
    x += w + 8;
  }
  return { body, h: y + 24 + PAD - 4 };
}

export const modules = {
  // Cabecera: avatar opcional + nombre + línea + bio. Cada pieza se puede ocultar con hide=name,rule,bio.
  header(data, t, W, o) {
    const name = o.title || data.info.name || data.info.login;
    const sub = o.subtitle ?? data.info.bio ?? '';
    const av = o.avatar && data.avatar, AV = 56, mid = o.align === 'center';
    // centrado: avatar arriba y texto debajo. Izquierda: avatar al lado.
    const x = mid ? W / 2 : PAD + (av ? AV + 16 : 0), tw = mid ? W - PAD * 2 : W - x - PAD;
    const anchor = mid ? ' text-anchor="middle"' : '';
    let y = PAD + (av && mid ? AV + 4 : 0), body = '';
    if (!o.hide.has('name')) {
      // nombre largo en módulo angosto: primero reduce la letra (hasta 16px), solo después recorta
      const fs = Math.max(16, Math.min(24, Math.floor(tw / (String(name).length * 0.6))));
      y += 22; body += `<text x="${x}" y="${y}" fill="${t.title || t.fg}" font-size="${fs}" font-weight="700"${anchor}>${esc(cut(name, fs, tw))}</text>`; y += 10;
    }
    if (!o.hide.has('rule')) { body += `<rect x="${mid ? x - 14 : x}" y="${y}" width="28" height="2" fill="${t.accent}"/>`; y += 2; }
    if (!o.hide.has('bio') && sub) { y += 18; body += `<text x="${x}" y="${y}" fill="${t.muted}" font-size="12"${anchor}>${esc(cut(sub, 12, tw))}</text>`; }
    let h = y + 14;
    if (av) {
      const c = AV / 2, ax = mid ? W / 2 - c : PAD;
      let ay = PAD;
      if (!mid) { h = Math.max(h, AV + PAD * 2); ay = (h - AV) / 2; body = `<g transform="translate(0 ${((h - (y + 14)) / 2).toFixed(1)})">${body}</g>`; }
      body = `<defs><clipPath id="argus-av"><circle cx="${ax + c}" cy="${ay + c}" r="${c}"/></clipPath></defs>` +
        `<image href="${data.avatar}" x="${ax}" y="${ay}" width="${AV}" height="${AV}" clip-path="url(#argus-av)"/>` +
        `<circle cx="${ax + c}" cy="${ay + c}" r="${c}" fill="none" stroke="${t.border || t.grid}" stroke-width="2"/>` + body;
    }
    return { h, body };
  },

  stats(data, t, W, o) {
    const cols = data.totals;
    if (!cols.length) return { h: 0, body: '' };
    // si la fila es más alta (grid), los números se centran en vertical bajo el título
    const cw = (W - PAD * 2) / cols.length, base = top(o), y0 = base + Math.max(0, ((o.fitH || 0) - (base + 56)) / 2);
    const cells = cols.map(([k, v], i) => {
      const x = PAD + i * cw;
      return `<text x="${x}" y="${y0 + 24}" fill="${t.fg}" font-size="22" font-weight="600">${fmt(v)}</text>` +
             `<text x="${x}" y="${y0 + 42}" fill="${t.muted}" font-size="11">${esc(cut(k, 11, cw - 4))}</text>`;
    }).join('');
    return { h: Math.max(y0 + 56, o.fitH || 0), body: title(o.labels ? 'Resumen' : '', t, W, o) + cells };
  },

  // Barras horizontales, una por lenguaje.
  bars(data, t, W, o) {
    const rows = data.langs, c = paint(t, o), y0 = top(o), pct = !o.hide.has('pct');
    const bx = PAD + 100, bw = W - bx - PAD - (pct ? 50 : 0);
    const body = rows.map((l, i) => {
      const y = y0 + i * 22, col = c(l.name, i);
      return `<text x="${PAD}" y="${y + 9}" fill="${t.fg}" font-size="12">${esc(cut(l.name, 12, 92))}</text>` +
             `<rect x="${bx}" y="${y}" width="${bw}" height="10" rx="2" fill="${t.grid}"/>` +
             `<rect x="${bx}" y="${y}" width="${Math.max(bw * l.pct, 2).toFixed(1)}" height="10" rx="2" ${fillAttr(col)}/>` +
             (pct ? `<text x="${W - PAD}" y="${y + 9}" fill="${t.muted}" font-size="11" text-anchor="end">${pctTxt(l.pct)}</text>` : '');
    }).join('');
    return { h: y0 + rows.length * 22 + 8, body: title(o.labels ? 'Lenguajes' : '', t, W, o) + body };
  },

  // Una sola barra segmentada (estilo GitHub) con leyenda debajo.
  stack(data, t, W, o) {
    const rows = shares(data.langs), c = paint(t, o), y0 = top(o), bw = W - PAD * 2;
    let x = PAD;
    const segs = rows.map((l, i) => {
      const w = bw * l.share, s = `<rect x="${x.toFixed(1)}" y="${y0}" width="${Math.max(w - 2, 1).toFixed(1)}" height="8" ${fillAttr(c(l.name, i))}/>`;
      x += w; return s;
    }).join('');
    const clip = `<defs><clipPath id="argus-stack"><rect x="${PAD}" y="${y0}" width="${bw}" height="8" rx="4"/></clipPath></defs>`;
    let lx = PAD, ly = y0 + 32, legend = '';
    rows.forEach((l, i) => {
      const sub = o.hide.has('pct') ? '' : pctTxt(l.share);
      const w = 14 + textW(l.name, 12) + (sub ? textW(sub, 11) + 6 : 0) + 18;
      if (lx + w > W - PAD && lx > PAD) { lx = PAD; ly += 20; }
      legend += `<circle cx="${lx + 4}" cy="${ly - 4}" r="4" ${fillAttr(c(l.name, i))}/>` +
        `<text x="${lx + 14}" y="${ly}" fill="${t.fg}" font-size="12">${esc(l.name)}` +
        (sub ? `<tspan fill="${t.muted}" font-size="11" dx="6">${sub}</tspan>` : '') + `</text>`;
      lx += w;
    });
    return { h: ly + 16, body: title(o.labels ? 'Lenguajes' : '', t, W, o) + clip + `<g clip-path="url(#argus-stack)">${segs}</g>` + legend };
  },

  // Dona; la leyenda va a la derecha si hay espacio, si no debajo.
  donut(data, t, W, o) {
    const rows = shares(data.langs), c = paint(t, o), y0 = top(o), pct = !o.hide.has('pct');
    const side = W >= 330, R = side ? 50 : Math.min(60, (W - PAD * 2) / 2 - 10), SW = 16;
    const cx = side ? PAD + R + SW / 2 : W / 2, cy = y0 + R + SW / 2, C = 2 * Math.PI * R;
    let off = 0;
    const arcs = rows.map((l, i) => {
      const len = C * l.share, s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" ${strokeAttr(c(l.name, i))} stroke-width="${SW}" ` +
        `stroke-dasharray="${Math.max(len - 1.5, 0.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      off += len; return s;
    }).join('');
    const center = `<text x="${cx}" y="${cy + 2}" fill="${t.fg}" font-size="20" font-weight="600" text-anchor="middle">${rows.length}</text>` +
      `<text x="${cx}" y="${cy + 18}" fill="${t.muted}" font-size="10" text-anchor="middle">lenguajes</text>`;
    const lx0 = side ? cx + R + SW / 2 + 24 : PAD, ly0 = side ? Math.max(y0 + 12, cy - (rows.length * 20) / 2 + 12) : cy + R + SW / 2 + 26;
    const legend = rows.map((l, i) => {
      const ly = ly0 + i * 20;
      return `<circle cx="${lx0 + 4}" cy="${ly - 4}" r="4" ${fillAttr(c(l.name, i))}/>` +
        `<text x="${lx0 + 14}" y="${ly}" fill="${t.fg}" font-size="12">${esc(cut(l.name, 12, W - lx0 - PAD - 60))}</text>` +
        (pct ? `<text x="${W - PAD}" y="${ly}" fill="${t.muted}" font-size="11" text-anchor="end">${pctTxt(l.share)}</text>` : '');
    }).join('');
    const h = Math.max(cy + R + SW / 2 + 12, ly0 + rows.length * 20);
    return { h, body: title(o.labels ? 'Lenguajes' : '', t, W, o) + arcs + center + legend };
  },

  // Lenguajes como etiquetas; lo más simple para "solo los lenguajes".
  chips(data, t, W, o) {
    const c = paint(t, o), y0 = top(o);
    const p = pills(data.langs.map((l, i) => ({ text: l.name, color: c(l.name, i), sub: o.hide.has('pct') ? '' : pctTxt(l.pct) })), t, W, y0);
    return { h: p.h, body: title(o.labels ? 'Lenguajes' : '', t, W, o) + p.body };
  },

  radar(data, t, W, o) {
    const rows = data.langs;
    if (rows.length < 3) return modules.bars(data, t, W, o); // un radar con <3 ejes no tiene sentido
    // deja ~70px por lado para etiquetas, así no se recortan en módulos angostos
    const S = Math.min(300, W), cx = W / 2, cy = 30 + S / 2, R = Math.max(30, Math.min(S / 2 - 40, W / 2 - 75)), n = rows.length;
    const max = Math.max(...rows.map(r => r.value));
    const pt = (i, f) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
    };
    const poly = f => rows.map((_, i) => pt(i, f).map(v => v.toFixed(1)).join(',')).join(' ');
    const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${poly(f)}" fill="none" stroke="${t.grid}"/>`).join('');
    const spokes = rows.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${t.grid}"/>`; }).join('');
    const shape = rows.map((r, i) => pt(i, r.value / max).map(v => v.toFixed(1)).join(',')).join(' ');
    const labels = rows.map((r, i) => {
      const [x, y] = pt(i, 1.18);
      const anchor = Math.abs(x - cx) < 4 ? 'middle' : x > cx ? 'start' : 'end';
      return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" fill="${t.fg}" font-size="11" text-anchor="${anchor}">${esc(r.name)}</text>`;
    }).join('');
    return {
      h: S + 30,
      body: title(o.labels ? 'Radar' : '', t, W, o) + rings + spokes +
        `<polygon points="${shape}" fill="${t.accent}" fill-opacity="0.18" stroke="${t.accent}" stroke-width="1.5"/>` + labels,
    };
  },

  // Repos con más estrellas: nombre, descripción, lenguaje y estrellas.
  repos(data, t, W, o) {
    const rows = data.repos, c = paint(t, o), y0 = top(o), tw = W - PAD * 2 - 60;
    const body = rows.map((r, i) => {
      const y = y0 + i * 44;
      const li = data.langs.findIndex(l => l.name === r.lang);
      const col = r.lang ? c(r.lang, li < 0 ? 5 : li) : { fill: t.grid, op: 1 };
      return `<text x="${PAD}" y="${y + 13}" fill="${t.fg}" font-size="13" font-weight="600">${esc(cut(r.name, 13, tw))}</text>` +
        `<text x="${W - PAD}" y="${y + 13}" fill="${t.muted}" font-size="12" text-anchor="end">★ ${fmt(r.stars)}</text>` +
        `<circle cx="${PAD + 4}" cy="${y + 27}" r="4" ${fillAttr(col)}/>` +
        `<text x="${PAD + 14}" y="${y + 31}" fill="${t.muted}" font-size="11">${esc(cut([r.lang, r.desc].filter(Boolean).join(' · ') || '—', 11, W - PAD * 2 - 14))}</text>`;
    }).join('');
    return { h: y0 + rows.length * 44 + 4, body: title(o.labels ? 'Repos destacados' : '', t, W, o) + body };
  },

  // Repos creados por año: cuánto tiempo y qué tan constante ha sido la actividad.
  timeline(data, t, W, o) {
    const rows = data.timeline;
    if (!rows.length) return { h: 0, body: '' };
    const y0 = top(o) + 14, CH = Math.max(64, (o.fitH || 0) - y0 - 28), n = rows.length, cw = (W - PAD * 2) / n;
    const max = Math.max(...rows.map(r => r.count), 1), every = Math.ceil(36 / cw);
    const body = rows.map((r, i) => {
      const bh = r.count ? Math.max((r.count / max) * CH, 3) : 1, x = PAD + i * cw, bw = Math.max(cw * 0.62, 2), mx = x + cw / 2;
      return `<rect x="${(mx - bw / 2).toFixed(1)}" y="${(y0 + CH - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" ${r.count ? (VIVID[o.palette] ? fillAttr(paint(t, o)('', i)) : `fill="${t.accent}"`) : `fill="${t.grid}"`}/>` +
        (!o.hide.has('pct') && r.count && cw >= 18 ? `<text x="${mx.toFixed(1)}" y="${(y0 + CH - bh - 5).toFixed(1)}" fill="${t.muted}" font-size="10" text-anchor="middle">${r.count}</text>` : '') +
        ((i % every === 0 || i === n - 1) ? `<text x="${mx.toFixed(1)}" y="${y0 + CH + 16}" fill="${t.muted}" font-size="10" text-anchor="middle">${String(r.year).slice(cw < 30 ? 2 : 0)}</text>` : '');
    }).join('');
    return { h: y0 + CH + 28, body: title(o.labels ? 'Repos por año' : '', t, W, o) + `<line x1="${PAD}" y1="${y0 + CH}" x2="${W - PAD}" y2="${y0 + CH}" stroke="${t.grid}"/>` + body };
  },

  // Menciones: @organizaciones, web, ubicación, empresa del perfil + las que pases con mentions=...
  mentions(data, t, W, o) {
    const items = data.mentions.map(text => ({ text }));
    if (!items.length) return { h: 0, body: '' };
    const p = pills(items, t, W, top(o));
    return { h: p.h, body: title(o.labels ? 'Menciones' : '', t, W, o) + p.body };
  },
};

// Peso relativo de cada módulo en el layout banner (ancho que recibe).
const WEIGHT = { header: 1.4, stats: 1.6, bars: 1.4, stack: 1.6, donut: 1.3, chips: 1.4, radar: 1.3, repos: 1.8, timeline: 1.5, mentions: 1.4 };

// Fuentes: GitHub muestra el SVG como imagen, así que solo se ven fuentes instaladas en quien lo mira.
// Cada opción es una cadena de respaldo para que se vea parecido en Windows, macOS y Linux.
export const FONTS = {
  system: 'Segoe UI,Ubuntu,Helvetica,sans-serif',
  inter: 'Inter,Segoe UI Variable,Segoe UI,Helvetica Neue,Arial,sans-serif',
  mono: 'JetBrains Mono,Cascadia Code,SF Mono,Consolas,ui-monospace,monospace',
  serif: 'Georgia,Cambria,Times New Roman,serif',
  rounded: 'ui-rounded,SF Pro Rounded,Nunito,Segoe UI,sans-serif',
  condensed: 'Bahnschrift,Roboto Condensed,Arial Narrow,sans-serif',
};

const FIT = new Set(['timeline', 'stats']);

// layouts: card = vertical · banner = en fila · grid = rejilla de `cols` columnas
export function card(names, data, t, o = {}) {
  o = { hide: new Set(), ...o };
  const mods = names.filter(n => modules[n]);
  const layout = o.layout || 'card';
  const W = o.width || { banner: 1000, grid: 840 }[layout] || 420;
  // scale = zoom del contenido: el módulo se dibuja en w/scale y se amplía, así texto y espacios crecen juntos sin solaparse
  const sc = o.scale || 1;
  const draw = (n, w, oo = o) => {
    const m = modules[n](data, t, w / sc, { ...oo, fitH: oo.fitH ? oo.fitH / sc : undefined });
    return sc === 1 ? m : { h: m.h * sc, body: `<g transform="scale(${sc})">${m.body}</g>` };
  };
  const frame = (x, y, w, m) => `<g transform="translate(${x} ${y})"><svg width="${w}" height="${m.h}" overflow="hidden">${m.body}</svg></g>`;
  let parts = [], H = 0;

  if (layout === 'banner') {
    const total = mods.reduce((a, n) => a + WEIGHT[n], 0);
    let x = 0;
    const rendered = mods.map(n => {
      const w = Math.round((W * WEIGHT[n]) / total);
      const r = { ...draw(n, w), x, w }; x += w; return r;
    }).filter(m => m.h);
    H = o.height || Math.max(...rendered.map(m => m.h), 60);
    parts = rendered.map((m, i) => frame(m.x, ((H - m.h) / 2).toFixed(1), m.w, m) +
      (i ? `<line x1="${m.x}" y1="${PAD}" x2="${m.x}" y2="${H - PAD}" stroke="${t.grid}"/>` : ''));
  } else if (layout === 'grid') {
    const cols = Math.min(o.cols || 2, mods.length || 1), cw = Math.floor(W / cols);
    // el header ocupa la fila completa: queda como portada de la tarjeta
    const rows = [];
    for (const n of mods) {
      const last = rows[rows.length - 1];
      if (n === 'header') rows.push([n], []);
      else if (last && last.length < cols && !(last[0] === 'header')) last.push(n);
      else rows.push([n]);
    }
    for (const row of rows.filter(r => r.length)) {
      const full = row[0] === 'header', w = full ? W : cw;
      let rendered = row.map(n => draw(n, w));
      const rh = Math.max(...rendered.map(m => m.h));
      // los módulos elásticos (timeline) se re-dibujan para llenar el alto de la fila: sin huecos
      rendered = rendered.map((m, i) => (FIT.has(row[i]) && m.h && m.h < rh ? draw(row[i], w, { ...o, fitH: rh }) : m));
      if (!rh) continue;
      if (H) parts.push(`<line x1="${PAD}" y1="${H}" x2="${W - PAD}" y2="${H}" stroke="${t.grid}"/>`);
      rendered.forEach((m, i) => {
        if (!m.h) return;
        parts.push(frame(i * cw, H, w, m) + (i ? `<line x1="${i * cw}" y1="${H + PAD}" x2="${i * cw}" y2="${H + rh - PAD}" stroke="${t.grid}"/>` : ''));
      });
      H += rh;
    }
  } else {
    for (const n of mods) {
      const m = draw(n, W);
      if (!m.h) continue;
      parts.push(`<g transform="translate(0 ${H})">${m.body}</g>`);
      H += m.h;
    }
  }
  H = Math.max(H, 40);
  const r = o.radius || 0, stroke = o.hide.has('border') ? 'none' : (t.border || t.grid);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ` +
    `font-family="${esc(FONTS[o.font] || FONTS.system)}">` +
    gradients(t) +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${r}" fill="${t.bg}" stroke="${stroke}"/>${parts.join('')}</svg>`;
}

// Degradados que los temas usan como color (accent: url(#argus-rainbow)). aurora va animado:
// GitHub muestra SVG animados (SMIL) también dentro del README.
function gradients(t) {
  const used = Object.values(t).join(' ');
  let d = '';
  if (used.includes('argus-rainbow')) {
    d += `<linearGradient id="argus-rainbow" x1="0" y1="0" x2="1" y2="0">` +
      RAINBOW.map((c, i) => `<stop offset="${(i / 7).toFixed(3)}" stop-color="${c}"/>`).join('') + `</linearGradient>`;
  }
  if (used.includes('argus-aurora')) {
    const cyc = i => [...AURORA.slice(i), ...AURORA.slice(0, i), AURORA[i]].join(';');
    d += `<linearGradient id="argus-aurora" x1="0" y1="0" x2="1" y2="1">` +
      [0, 2, 4].map((k, j) => `<stop offset="${j / 2}" stop-color="${AURORA[k]}"><animate attributeName="stop-color" values="${cyc(k)}" dur="8s" repeatCount="indefinite"/></stop>`).join('') +
      `</linearGradient>`;
  }
  return d ? `<defs>${d}</defs>` : '';
}

export function errorCard(msg, t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="50" font-family="sans-serif">` +
    `<rect width="100%" height="100%" fill="${t.bg}"/><text x="${PAD}" y="30" fill="${t.accent}" font-size="12">${esc(msg)}</text></svg>`;
}
