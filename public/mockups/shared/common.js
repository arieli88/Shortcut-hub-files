// Shared helpers for the mockups: smooth scroll, escaping, copy, word split, scramble.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const H = (window.H = {
    reduce,
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    byCat: (cat) => HUB.ITEMS.filter((i) => i.cat === cat),
    count: (cat) => HUB.ITEMS.filter((i) => i.cat === cat).length,

    // Lenis + ScrollTrigger in one ticker. Returns null when the user prefers reduced motion.
    smooth(opts = {}) {
      gsap.registerPlugin(ScrollTrigger);
      if (reduce) return null;
      const lenis = new Lenis({ lerp: 0.09, ...opts });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      return lenis;
    },

    // Hebrew splits by words only (letters break ligatures/niqqud).
    splitWords(el) {
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map((w) => `<span class="w"><span class="wi">${H.esc(w)}</span></span>`).join(' ');
      return H.$$('.wi', el);
    },

    scramble(el, final = el.textContent, dur = 900) {
      const chars = '!<>-_\\/[]{}=+*^?#אבגדהוזחטיכלמנסעפצקרשת01';
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const n = Math.floor(final.length * p);
        el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (c === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0])).join('');
        if (p < 1) requestAnimationFrame(tick);
      };
      if (reduce) el.textContent = final; else requestAnimationFrame(tick);
    },

    copy(btn, text, done = '✓') {
      navigator.clipboard?.writeText(text);
      const old = btn.textContent;
      btn.textContent = done;
      setTimeout(() => (btn.textContent = old), 1200);
    },

    // Shared search over title/body/code/tags.
    match(i, q) {
      return !q || [i.title, i.body, i.code, i.url, (i.keys || []).join(' '), i.tags.join(' ')].join(' ').toLowerCase().includes(q);
    },

    // One "content" line per item, for compact views.
    gist(i) {
      if (i.keys) return i.keys.join(' + ');
      return i.code || i.url || i.body || '';
    },
  });

  // "Copy" buttons anywhere: data-copy holds the text.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) { e.preventDefault(); H.copy(b, b.dataset.copy, b.dataset.done || '✓'); }
  });
})();
