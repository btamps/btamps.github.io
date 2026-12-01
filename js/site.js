/* Shared site behaviour: toast, theme, menu, scroll reveal, brush hero */
{
  /* ---------- Toast + "coming soon" links ---------- */
  const toast = document.getElementById('toast'); let tt;
  window.btToast = msg => { if (!toast) return; toast.textContent = msg; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2200); };
  document.addEventListener('click', e => { const c = e.target.closest('[data-soon]'); if (c) { e.preventDefault(); btToast('Case study coming soon'); } });

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  document.getElementById('theme')?.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = t; try { localStorage.setItem('bt-theme', t); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  const menu = document.getElementById('menu'), links = document.getElementById('links');
  menu?.addEventListener('click', () => { const o = links.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  links?.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });
}

/* ---------- Scroll reveal for project cards ---------- */
{
  const grids = [...document.querySelectorAll('.grid')];
  /* Scroll reveal: cards fade up and unmask as they enter; a row's 2nd card follows the 1st */
  for (const grid of grids) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal');
    const cards = [...grid.querySelectorAll('.card')];
    const revealer = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target, cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        el.style.setProperty('--d', (cards.indexOf(el) % cols) * 0.14 + 's');
        el.classList.add('in'); revealer.unobserve(el);
        // drop the delay after it lands so hover stays snappy
        setTimeout(() => el.style.removeProperty('--d'), 1600);
      }
    }, {threshold: 0.02, rootMargin: '0px 0px 40px 0px'});
    cards.forEach(c => revealer.observe(c));
  }
  }
}

/* ---------- Brush hero (any page with <canvas id="brush">) ---------- */
(() => {
  if (!document.getElementById('brush')) return;
  /* ---------- Brush hero ----------
     While the pointer is over the hero, a soft brush glides after it (eased) and leaves a
     constant-width trail that fades out. Nothing paints without a mouse.
     Colour: a warm-to-dusk family built around the site's orange accent, blended in OKLCH
     (equal lightness and chroma, shortest way round the hue wheel), so every in-between
     shade stays as bright and clean as the stops. Each new stroke glides to the next stop, walking up the list and back down (never jumping ends). */
  const cvs = document.getElementById('brush'), ctx = cvs.getContext('2d');
  const hero = document.getElementById('top'), stage = document.getElementById('stage');
  //            [lightness, chroma, hue], in order round the colour wheel
  const STOPS = [[0.80, 0.16, 72],    // amber
                 [0.72, 0.19, 42],    // orange (the accent)
                 [0.72, 0.19, 14],    // coral pink
                 [0.68, 0.19, 340],   // raspberry
                 [0.64, 0.19, 302],   // violet
                 [0.66, 0.16, 272],   // periwinkle
                 [0.68, 0.12, 215],   // ocean teal
                 [0.72, 0.125, 190],  // teal
                 [0.74, 0.15, 150]];  // green
  const LIFE = 1500;            // ms a dab stays on screen
  const FOLLOW = 5.5;           // higher = brush catches the cursor faster
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dabs = [], W = 0, H = 0, dpr = 1, raf = 0;
  let target = null, head = null, prevHead = null, lastPointer = 0, inside = false, prevT = 0;
  let si = 1, dir = 1, cur = STOPS[1].slice();
  // each new stroke steps to the neighbouring colour; at either end it turns round and walks back
  const nextStop = () => { if (!STOPS[si + dir]) dir = -dir; si += dir; };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cvs.getBoundingClientRect(); W = r.width; H = r.height;
    cvs.width = W * dpr; cvs.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const ro = new ResizeObserver(resize); ro.observe(cvs);
  const radius = () => Math.max(52, Math.min(W, 1600) * 0.075);
  const ease = a => a * a * (3 - 2 * a);      // smoothstep fade

  // OKLCH → sRGB string
  const oklch = ([L, C, h]) => {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    const g = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
    return `rgb(${lin.map(g).join(',')})`;
  };
  const hueStep = (from, to) => ((to - from + 540) % 360) - 180;   // shortest way round

  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = cvs.getBoundingClientRect(), now = performance.now();
    inside = e.clientY >= r.top && e.clientY <= r.bottom;          // only inside the hero band
    if (!inside) return;
    if (!head || now - lastPointer > 600) nextStop();   // new stroke → next colour
    lastPointer = now;
    target = {x: e.clientX - r.left, y: e.clientY - r.top};
  });
  const stop = () => { inside = false; target = null; head = null; };
  hero.addEventListener('pointerleave', stop);
  document.addEventListener('pointerleave', stop);

  const frame = now => {
    if (!W) { raf = requestAnimationFrame(frame); return; }   // wait for first layout
    const dt = Math.min(0.05, (now - (prevT || now)) / 1000); prevT = now;
    if (target && inside) {
      if (!head) { head = {...target}; prevHead = {...target}; }
      const f = 1 - Math.exp(-FOLLOW * dt);      // frame-rate independent easing
      head.x += (target.x - head.x) * f; head.y += (target.y - head.y) * f;
      // colour glides toward the stroke's stop in OKLCH
      const cf = 1 - Math.exp(-2.5 * dt), to = STOPS[si];
      cur[0] += (to[0] - cur[0]) * cf; cur[1] += (to[1] - cur[1]) * cf;
      cur[2] = (cur[2] + hueStep(cur[2], to[2]) * cf + 360) % 360;
      // fill the gap between the last and current head so the trail is continuous
      const d = Math.hypot(head.x - prevHead.x, head.y - prevHead.y);
      if (d > 0.3) {
        const n = Math.ceil(d / 6), c = oklch(cur), r = radius();
        for (let i = 1; i <= n; i++) dabs.push({x: prevHead.x + (head.x - prevHead.x) * i / n, y: prevHead.y + (head.y - prevHead.y) * i / n, t: now - (n - i) * dt * 1000 / n, r, c});
      }
      prevHead = {...head};
    }
    ctx.clearRect(0, 0, W, H);
    dabs = dabs.filter(d => now - d.t < LIFE);
    for (const d of dabs) {
      ctx.globalAlpha = ease(1 - (now - d.t) / LIFE);   // fades out; the size never changes
      ctx.fillStyle = d.c;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  if (!reduce) {                                 // reduced motion: no brush at all
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (!raf) { prevT = 0; raf = requestAnimationFrame(frame); } }
      else { cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(stage);
  }
})();
