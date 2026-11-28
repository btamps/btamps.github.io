/* Company Perks: swap each perk <img data-perk="name"> for its animated inline SVG.
   Each icon plays once when it scrolls into view, then bounces and plays again on hover
   (it finishes its current move after the cursor leaves). If a file fails to load, the
   static image stays. Reduced-motion visitors keep the still artwork. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = new URL('../assets/perks/motion/', document.currentScript.src).href;
  const cache = {};
  const load = n => cache[n] || (cache[n] = fetch(base + n + '.svg').then(r => r.ok ? r.text() : Promise.reject(r.status)));

  const play = svg => {
    delete svg.dataset.leaving;
    svg.classList.remove('run');
    void svg.getBoundingClientRect(); // restart the CSS animations
    svg.classList.add('run');
  };
  const finish = svg => { if (svg.classList.contains('run')) svg.dataset.leaving = '1'; };
  const once = svg => { play(svg); svg.dataset.leaving = '1'; };

  const seen = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      setTimeout(() => once(e.target), Number(e.target.dataset.delay || 0));
    });
  }, { threshold: 0.4 }) : null;

  document.querySelectorAll('img[data-perk]').forEach((img, i) => {
    load(img.dataset.perk).then(text => {
      const tpl = document.createElement('template');
      tpl.innerHTML = text.trim();
      const svg = tpl.content.querySelector('svg');
      if (!svg) return;
      svg.classList.remove('run');            // start at rest
      svg.removeAttribute('width'); svg.removeAttribute('height');
      svg.setAttribute('aria-hidden', 'true');
      if (img.alt) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', img.alt); svg.removeAttribute('aria-hidden'); }
      else svg.removeAttribute('role');
      svg.style.setProperty('--d', '3.4s');
      img.replaceWith(svg);
      if (reduce) return;

      // After a cycle in which the cursor left (or a one-time play), come to rest.
      svg.addEventListener('animationiteration', e => {
        if (e.target.classList && e.target.classList.contains('bounce') && svg.dataset.leaving) {
          delete svg.dataset.leaving;
          svg.classList.remove('run');
        }
      });
      const host = svg.closest('li, .pk-float') || svg;
      host.addEventListener('mouseenter', () => play(svg));
      host.addEventListener('mouseleave', () => finish(svg));
      if (seen) { svg.dataset.delay = String((i % 3) * 180); seen.observe(svg); }
    }).catch(() => {});
  });
})();
