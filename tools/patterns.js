/* PATTERN ENGINE: brand patterns as SVG strings, shared by the tools in tools/.
   No DOM and no dependencies: give it a canvas size, colours and settings, get back an SVG string
   plus the text space the layout leaves clear. Same settings + same seed = same pattern.
   Used by tools/brand-pattern-generator/ (and later Social Studio backgrounds). */
(function (root) {
  'use strict';

  /* ---------- small helpers ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const h2r = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const r2h = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => { const A = h2r(a), C = h2r(b); return r2h(A.map((v, i) => v + (C[i] - v) * t)); };
  const lum = h => h2r(h).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const A = lum(a), C = lum(b); return (Math.max(A, C) + .05) / (Math.min(A, C) + .05); };
  const cl = v => Math.max(0, Math.min(1, v));
  const f = n => +n.toFixed(3);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  /* ---------- unit shapes: drawn in a 1 × 1 box centred on 0,0 (the pill is 2 × 1) ---------- */
  const UNIT = {
    circle: '<circle r=".5"/>',
    arch: '<path d="M-.5 .5V0A.5 .5 0 0 1 .5 0V.5Z"/>',
    quarter: '<path d="M-.5-.5H.5A1 1 0 0 1-.5 .5Z"/>',
    drop: '<path d="M-.5-.5H0A.5 .5 0 0 1 .5 0A.5 .5 0 0 1 0 .5A.5 .5 0 0 1-.5 0Z"/>',
    square: '<rect x="-.5" y="-.5" width="1" height="1"/>',
    half: '<path d="M-.5 0A.5 .5 0 0 1 .5 0Z"/>',
    wedge: '<path d="M0 0V-.5A.5 .5 0 0 1 .5 0Z"/>',
    pill: '<rect x="-1" y="-.5" width="2" height="1" rx=".5"/>',
    kite: '<path d="M0-.5L.36-.06L0 .5L-.36-.06Z"/>'
  };
  /* Shapes people can switch on, in chip order. "split" is a circle cut into halves or quarters;
     "mark" is the brand's logo mark. */
  const SHAPES = ['circle', 'arch', 'quarter', 'drop', 'square', 'pill', 'split', 'mark'];
  const FILLS = ['solid', 'outline', 'stripes', 'rings', 'dots'];
  const ANCHOR = { quarter: [-.5, -.5] }; // rings radiate from the quarter round's corner

  /* Textures, drawn in unit space and clipped to the shape. k keeps line weight steady on big shapes. */
  function texture(kind, shape, col, span) {
    const [ax, ay] = ANCHOR[shape] || [0, 0], k = 1 / span; let s = '';
    if (kind === 'stripes') { for (let i = -1.6; i <= 1.6; i += .16 * k) s += `M${f(i)} -1.6V1.6`; return `<path transform="rotate(45)" d="${s}" stroke="${col}" stroke-width="${f(.055 * k)}" fill="none"/>`; }
    if (kind === 'rings') { for (let r = .07 * k; r < 1.5; r += .12 * k) s += `<circle cx="${ax}" cy="${ay}" r="${f(r)}"/>`; return `<g fill="none" stroke="${col}" stroke-width="${f(.045 * k)}">${s}</g>`; }
    const st = .145 * k; for (let y = -1.05; y <= 1.05; y += st) for (let x = -1.05; x <= 1.05; x += st) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(.048 * k)}"/>`;
    return `<g fill="${col}">${s}</g>`;
  }

  /* ---------- placement: how strongly each spot on the canvas wants a shape (0–1) ---------- */
  const PLACEMENTS = ['full', 'side', 'corner', 'bottom', 'open'];
  function weight(pl, flip, u, v, W, H, e) {
    const m = Math.min(W, H);
    switch (pl) {
      case 'side': { const s0 = H > W * 1.1 ? .52 : .44; return flip ? cl((1 - s0 - u) / e) : cl((u - s0) / e); }
      case 'bottom': return flip ? cl((.5 - v) / e) : cl((v - .5) / e);
      case 'corner': { const d = Math.hypot((flip ? u : 1 - u) * W, (1 - v) * H) / m; return cl((.9 - d) / e); }
      case 'open': { const d = Math.hypot((u - .5) * W, (v - .45) * H) / m; return cl((d - .34) / e); }
    }
    return 1;
  }
  /* The clear space each placement leaves for a headline, in px. */
  function textSpace(pl, flip, W, H) {
    const m = Math.min(W, H), px = Math.round(W * .07), py = Math.round(H * .09);
    if (pl === 'open') { const r = .3 * m, w = r * 1.5, h = r * .9; return { x: W / 2 - w / 2, y: H * .45 - h / 2, w, h, align: 'center' }; }
    const land = W / H > 1.4;
    if (pl === 'side') { const w = W * (land ? .36 : H > W * 1.1 ? .42 : .37); return { x: flip ? W - px - w : px, y: py, w, h: H * (land ? .38 : .3), align: flip ? 'right' : 'left' }; }
    if (pl === 'corner') { const w = W * (land ? .42 : .55); return { x: flip ? W - px - w : px, y: py, w, h: H * .3, align: flip ? 'right' : 'left' }; }
    if (pl === 'bottom') { const w = W * (land ? .5 : .62), h = H * (land ? .32 : .26); return { x: px, y: flip ? H - py - h : py, w, h, align: 'left' }; }
    return { x: px, y: py, w: W * (land ? .42 : .6), h: H * (land ? .38 : .28), align: 'left' };
  }
  const FADE_FOR = { full: 'top', side: 'side', corner: 'side', bottom: 'top', open: 'centre' };

  /* ---------- Simple Shapes ----------
     o: { W, H, seed, place, flip, cell (px), density (0–1), big (0–1), edge (0–1),
          shapes:[…SHAPES], fills:[…FILLS], bg, cols:[hex…], mark:{ kind:'kite' } | { kind:'image', href },
          overlap:{ on, fade:'top'|'side'|'bottom'|'centre'|'none', strength (0–1) }, id }
     returns { svg, text:{x,y,w,h,align} } */
  function simpleShapes(o) {
    const W = o.W, H = o.H, R = rng(o.seed || 1), id = o.id || 'p';
    const pick = a => a[Math.floor(R() * a.length)];
    const c = o.cell, inset = c * .06, e = .02 + .3 * (o.edge ?? .5);
    const overlap = o.overlap && o.overlap.on;
    const text = textSpace(o.place, o.flip, W, H);
    let shapes = (o.shapes || []).filter(s => SHAPES.includes(s)); if (!shapes.length) shapes = ['circle'];
    let fills = (o.fills || []).filter(s => FILLS.includes(s)); if (!fills.length) fills = ['solid'];
    const cols = o.cols && o.cols.length ? o.cols : ['#888888'];
    const plain = shapes.filter(s => s !== 'pill' && s !== 'mark');
    const singles = plain.length ? plain : ['circle'];
    const bigOK = singles.filter(s => s !== 'split' || R() < .5);

    // Grid, centred and one cell bigger than the canvas so shapes bleed off every edge.
    const nx = Math.ceil(W / c) + 1, ny = Math.ceil(H / c) + 1, ox = (W - nx * c) / 2, oy = (H - ny * c) / 2;
    const on = [], used = [];
    for (let y = 0; y < ny; y++) { on.push([]); used.push([]); for (let x = 0; x < nx; x++) {
      const u = (ox + (x + .5) * c) / W, v = (oy + (y + .5) * c) / H;
      const w = overlap ? 1 : weight(o.place, o.flip, u, v, W, H, e);
      on[y].push(R() < w * (o.density ?? .85)); used[y].push(false);
    } }
    const free = (x, y) => y >= 0 && y < ny && x >= 0 && x < nx && on[y][x] && !used[y][x];
    const order = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) order.push([x, y]);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }

    const items = [], colAt = {};
    const colour = (x, y) => { const nb = [colAt[(x - 1) + ',' + y], colAt[x + ',' + (y - 1)]]; const opts = cols.filter(k => !nb.includes(k)); const k = pick(opts.length ? opts : cols); colAt[x + ',' + y] = k; return k; };
    const rot = () => pick([0, 90, 180, 270]);
    // 1: big 2 × 2 shapes
    if (bigOK.length && (o.big ?? .25) > 0) for (const [x, y] of order) {
      if (R() < (o.big ?? .25) * .3 && free(x, y) && free(x + 1, y) && free(x, y + 1) && free(x + 1, y + 1)) {
        used[y][x] = used[y][x + 1] = used[y + 1][x] = used[y + 1][x + 1] = true;
        const k = colour(x, y); colAt[(x + 1) + ',' + y] = colAt[x + ',' + (y + 1)] = colAt[(x + 1) + ',' + (y + 1)] = k;
        items.push({ k: pick(bigOK), x: ox + (x + 1) * c, y: oy + (y + 1) * c, span: 2, r: rot(), col: k, fill: pick(fills) });
      }
    }
    // 2: pills across two cells
    if (shapes.includes('pill')) for (const [x, y] of order) {
      if (!free(x, y) || R() > (plain.length ? .22 : .9)) continue;
      const h = R() < .5; const x2 = h ? x + 1 : x, y2 = h ? y : y + 1;
      if (!free(x2, y2)) continue;
      used[y][x] = used[y2][x2] = true; const k = colour(x, y); colAt[x2 + ',' + y2] = k;
      items.push({ k: 'pill', x: ox + (x + (h ? 1 : .5)) * c, y: oy + (y + (h ? .5 : 1)) * c, span: 1, r: h ? 0 : 90, col: k, fill: pick(fills) });
    }
    // 3: everything else, one shape per cell (the logo mark now and then)
    const markOn = shapes.includes('mark') && o.mark;
    for (const [x, y] of order) {
      if (!free(x, y)) continue; used[y][x] = true;
      const k = colour(x, y), cx = ox + (x + .5) * c, cy = oy + (y + .5) * c;
      if (markOn && (R() < .07 || (!plain.length && !shapes.includes('pill')))) { items.push({ k: 'mark', x: cx, y: cy, span: 1, r: 0, col: k, fill: 'solid' }); continue; }
      if (!plain.length && shapes.includes('pill')) continue;
      items.push({ k: pick(singles), x: cx, y: cy, span: 1, r: rot(), col: k, fill: pick(fills) });
    }

    // Render
    const clips = new Set(); let body = '';
    const solidFills = fills.filter(x => x !== 'outline');
    const one = (k, col, fill, span, sw) => {
      if (fill === 'solid') return `<g fill="${col}">${UNIT[k]}</g>`;
      if (fill === 'outline') return `<g fill="none" stroke="${col}" stroke-width="${f(sw)}">${UNIT[k]}</g>`;
      clips.add(k); return `<g clip-path="url(#${id}-${k})">${texture(fill, k, col, span)}</g>`;
    };
    for (const it of items) {
      const size = it.span * c - inset, sw = (c * .045) / size;
      const tr = `translate(${f(it.x)} ${f(it.y)}) rotate(${it.r}) scale(${f(it.fill === 'outline' ? size - c * .045 : size)})`;
      if (it.k === 'mark') {
        const m = o.mark;
        body += m.kind === 'image'
          ? `<image href="${esc(m.href)}" x="${f(it.x - size * .38)}" y="${f(it.y - size * .38)}" width="${f(size * .76)}" height="${f(size * .76)}" preserveAspectRatio="xMidYMid meet"/>`
          : `<g transform="translate(${f(it.x)} ${f(it.y)}) scale(${f(size * .92)})" fill="${it.col}">${UNIT.kite}</g>`;
        continue;
      }
      if (it.k === 'split') {
        const parts = R() < .5 ? [['half', 0], ['half', 180]] : [['wedge', 0], ['wedge', 90], ['wedge', 180], ['wedge', 270]];
        const pal = [it.col, ...cols.filter(x => x !== it.col)];
        const sf = solidFills.length ? solidFills : ['solid'];
        body += `<g transform="${tr}">` + parts.map(([u, r], i) => `<g transform="rotate(${r})">${one(u, pal[i % pal.length], i % 2 ? pick(sf) : 'solid', it.span, sw)}</g>`).join('') + '</g>';
        continue;
      }
      body += `<g transform="${tr}">${one(it.k, it.col, it.fill, it.span, sw)}</g>`;
    }

    // Overlap: shapes run under the text and fade into the background there.
    let fade = '', grad = '';
    if (overlap && o.overlap.fade !== 'none') {
      const s = cl(o.overlap.strength ?? .8), bg = o.bg, kind = o.overlap.fade || FADE_FOR[o.place];
      const stops = a => a.map(([p, x]) => `<stop offset="${p}" stop-color="${bg}" stop-opacity="${f(x * s)}"/>`).join('');
      if (kind === 'centre') {
        const r = Math.max(text.w, text.h) * .95;
        grad = `<radialGradient id="${id}-fade" gradientUnits="userSpaceOnUse" cx="${f(text.x + text.w / 2)}" cy="${f(text.y + text.h / 2)}" r="${f(r)}">${stops([[0, 1], [.5, .94], [1, 0]])}</radialGradient>`;
      } else {
        const left = text.x + text.w / 2 < W / 2;
        const [x1, y1, x2, y2] = kind === 'side' ? (left ? [0, 0, 1, 0] : [1, 0, 0, 0]) : kind === 'bottom' ? [0, 1, 0, 0] : [0, 0, 0, 1];
        // how far in from the fade's edge the text space reaches (0–1)
        const reach = kind === 'side' ? (left ? text.x + text.w : W - text.x) / W : kind === 'bottom' ? (H - text.y) / H : (text.y + text.h) / H;
        grad = `<linearGradient id="${id}-fade" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops([[0, .97], [f(Math.min(.92, reach)), .92], [f(Math.min(1, reach * 1.45)), 0]])}</linearGradient>`;
      }
      fade = `<rect width="${W}" height="${H}" fill="url(#${id}-fade)"/>`;
    }
    const defs = [...clips].map(k => `<clipPath id="${id}-${k}">${UNIT[k]}</clipPath>`).join('') + grad;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs ? `<defs>${defs}</defs>` : ''}<rect width="${W}" height="${H}" fill="${o.bg}"/>${body}${fade}</svg>`;
    return { svg, text };
  }

  root.Patterns = { rng, mix, lum, contrast, UNIT, SHAPES, FILLS, PLACEMENTS, FADE_FOR, textSpace, simpleShapes };
})(typeof window !== 'undefined' ? window : globalThis);
