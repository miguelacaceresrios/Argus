// Renderers SVG puros. Cada módulo devuelve { h, body } con ancho fijo W; card() los apila.
const PAD = 20;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);

function title(text, t) {
  if (!text) return '';
  return `<text x="${PAD}" y="18" fill="${t.muted}" font-size="11" letter-spacing="2">${esc(text.toUpperCase())}</text>`;
}

export const modules = {
  // Cabecera: texto propio (title/subtitle) o, si no viene, nombre y bio de GitHub.
  header(data, t, W, o) {
    const name = o.title || data.info.name || data.info.login;
    const sub = o.subtitle ?? data.info.bio ?? '';
    // ancho aprox por carácter: 0.6em. Recorta con elipsis en vez de desbordar.
    const cut = (s, px) => { const max = Math.floor((W - PAD * 2) / (px * 0.6)); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
    return {
      h: 86,
      body: `<text x="${PAD}" y="42" fill="${t.fg}" font-size="24" font-weight="600">${esc(cut(name, 24))}</text>` +
            `<rect x="${PAD}" y="52" width="28" height="2" fill="${t.accent}"/>` +
            `<text x="${PAD}" y="72" fill="${t.muted}" font-size="12">${esc(cut(sub, 12))}</text>`,
    };
  },

  stats(data, t, W, o) {
    const cols = data.totals, cw = (W - PAD * 2) / cols.length;
    const cells = cols.map(([k, v], i) => {
      const x = PAD + i * cw;
      return `<text x="${x}" y="52" fill="${t.fg}" font-size="22" font-weight="600">${fmt(v)}</text>` +
             `<text x="${x}" y="70" fill="${t.muted}" font-size="11">${esc(k)}</text>`;
    }).join('');
    return { h: 86, body: title(o.labels ? 'Resumen' : '', t) + cells };
  },

  bars(data, t, W, o) {
    const rows = data.langs, bw = W - PAD * 2 - 150;
    const body = rows.map((l, i) => {
      const y = 40 + i * 22;
      return `<text x="${PAD}" y="${y + 9}" fill="${t.fg}" font-size="12">${esc(l.name)}</text>` +
             `<rect x="${PAD + 100}" y="${y}" width="${bw}" height="10" fill="${t.grid}"/>` +
             `<rect x="${PAD + 100}" y="${y}" width="${(bw * l.pct).toFixed(1)}" height="10" fill="${t.accent}"/>` +
             `<text x="${W - PAD}" y="${y + 9}" fill="${t.muted}" font-size="11" text-anchor="end">${(l.pct * 100).toFixed(1)}%</text>`;
    }).join('');
    return { h: 40 + rows.length * 22 + 8, body: title(o.labels ? 'Lenguajes' : '', t) + body };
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
      body: title(o.labels ? 'Radar' : '', t) + rings + spokes +
        `<polygon points="${shape}" fill="${t.accent}" fill-opacity="0.18" stroke="${t.accent}" stroke-width="1.5"/>` + labels,
    };
  },
};

// layout "card": apilado vertical. layout "banner": en fila; cada módulo recibe un ancho según su peso.
const WEIGHT = { header: 1.4, stats: 1.6, bars: 1.4, radar: 1.3 };

export function card(names, data, t, o = {}) {
  const mods = names.filter(n => modules[n]);
  const banner = o.layout === 'banner';
  const W = o.width || (banner ? 1000 : 420);
  let parts, H;

  if (banner) {
    const total = mods.reduce((a, n) => a + WEIGHT[n], 0);
    let x = 0;
    const rendered = mods.map(n => {
      const w = Math.round((W * WEIGHT[n]) / total);
      const m = modules[n](data, t, w, o);
      const r = { ...m, x, w }; x += w; return r;
    });
    H = o.height || Math.max(...rendered.map(m => m.h));
    parts = rendered.map((m, i) =>
      `<g transform="translate(${m.x} ${((H - m.h) / 2).toFixed(1)})"><svg width="${m.w}" height="${m.h}" overflow="hidden">${m.body}</svg></g>` +
      (i ? `<line x1="${m.x}" y1="${PAD}" x2="${m.x}" y2="${H - PAD}" stroke="${t.grid}"/>` : ''));
  } else {
    H = 0;
    parts = mods.map(n => {
      const m = modules[n](data, t, W, o);
      const g = `<g transform="translate(0 ${H})">${m.body}</g>`;
      H += m.h; return g;
    });
  }
  const y = H;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}" ` +
    `font-family="Segoe UI,Ubuntu,Helvetica,sans-serif">` +
    `<rect width="100%" height="100%" fill="${t.bg}" stroke="${t.grid}"/>${parts.join('')}</svg>`;
}

export function errorCard(msg, t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="50" font-family="sans-serif">` +
    `<rect width="100%" height="100%" fill="${t.bg}"/><text x="${PAD}" y="30" fill="${t.accent}" font-size="12">${esc(msg)}</text></svg>`;
}
