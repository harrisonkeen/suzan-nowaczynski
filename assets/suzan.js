/* Shared behaviour for Suzan's three package pages (p1/p2/p3.html): reel with chapters, clip player, photo lightbox,
   balanced credit columns, dark-footer overscroll colour. Each page styles these itself. */
(() => {
  const root = document.documentElement;

  // ---------- Player: [data-player] holds one <video>, a .play button and [role=tab] pickers.
  // Each tab carries src + poster (tagged by the client editor; older pages: data-src/data-poster) and data-ratio ("9 / 16");
  // the stage morphs to that shape, then to the video's real shape once its metadata loads (an editor-swapped clip). ----------
  document.querySelectorAll('[data-player]').forEach(sec => {
    const video = sec.querySelector('video');
    const tabs = [...sec.querySelectorAll('[role="tab"]')];
    const now = sec.querySelector('[data-now]');
    const setRatio = tab => { const [w, h] = (tab.dataset.ratio || '16/9').split('/'); sec.style.setProperty('--rw', w); sec.style.setProperty('--rh', h); };
    const srcOf = tab => tab.getAttribute('src') || tab.dataset.src, posterOf = tab => tab.getAttribute('poster') || tab.dataset.poster;
    video.addEventListener('loadedmetadata', () => { if (video.videoWidth && video.videoHeight) { sec.style.setProperty('--rw', video.videoWidth); sec.style.setProperty('--rh', video.videoHeight); } });
    const start = () => { sec.classList.add('played'); video.controls = true; video.play().catch(() => {}); };
    sec.querySelector('.play')?.addEventListener('click', start);
    video.addEventListener('playing', () => sec.classList.add('playing'));
    ['pause', 'ended', 'emptied'].forEach(e => video.addEventListener(e, () => sec.classList.remove('playing')));
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !video.paused) video.pause(); }).observe(video);
    const pick = (tab, autoplay) => {
      tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
      setRatio(tab);
      sec.dataset.shape = tab.dataset.shape || '';
      if (now) now.textContent = tab.dataset.title || '';
      if (video.getAttribute('src') !== srcOf(tab)) {
        video.pause(); video.poster = posterOf(tab); video.src = srcOf(tab);
      }
      if (autoplay) start();
    };
    tabs.forEach(tab => tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') === 'true') return start();
      pick(tab, true);
    }));
    const first = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
    if (first) { setRatio(first); sec.dataset.shape = first.dataset.shape || ''; if (now) now.textContent = first.dataset.title || ''; }
  });

  // ---------- Reel with chapters (round 2): [data-reel] holds one <video> and an optional .play button.
  // Any [data-seek="<seconds>"] on the page plays the reel from that second (scrolling to it first when it sits outside
  // the section). Inside [data-chapters], the chapter now playing gets aria-current and its --p progress (0–1). ----------
  const reel = document.querySelector('[data-reel]');
  if (reel) {
    const v = reel.querySelector('video');
    const chapters = [...reel.querySelectorAll('[data-chapters] [data-seek]')];
    const go = t => {
      reel.classList.add('played'); v.controls = true;
      const run = () => { v.currentTime = t; v.play().catch(() => {}); };
      if (v.readyState >= 1) run();
      else { v.preload = 'auto'; v.addEventListener('loadedmetadata', run, { once: true }); v.load(); }
    };
    document.querySelectorAll('[data-seek]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      if (!reel.contains(b)) reel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      go(+b.dataset.seek);
    }));
    reel.querySelector('.play')?.addEventListener('click', () => go(v.currentTime || 0));
    v.addEventListener('playing', () => reel.classList.add('playing'));
    ['pause', 'ended'].forEach(e => v.addEventListener(e, () => reel.classList.remove('playing')));
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused) v.pause(); }).observe(v);
    if (chapters.length) v.addEventListener('timeupdate', () => {
      const t = v.currentTime;
      chapters.forEach((c, i) => {
        const a = +c.dataset.seek, b = chapters[i + 1] ? +chapters[i + 1].dataset.seek : (v.duration || a + 1);
        const on = t >= a - .05 && t < b - .05;
        c.toggleAttribute('aria-current', on);
        c.style.setProperty('--p', on ? Math.min(1, (t - a) / (b - a)).toFixed(3) : (t >= b ? 1 : 0));
      });
    });
  }

  // ---------- Lightbox: every button inside [data-gallery]; the full-size file is the img's largest srcset entry (an
  // editor-replaced photo), else data-full, else src ----------
  const frames = [...document.querySelectorAll('[data-gallery] button')];
  if (frames.length) {
    const box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<img alt=""><button class="lb-prev" aria-label="Previous photo">&lsaquo;</button><button class="lb-next" aria-label="Next photo">&rsaquo;</button><button class="lb-close" aria-label="Close">&times;</button>';
    document.body.append(box);
    const big = box.querySelector('img');
    let at = 0;
    const largest = img => { let best = null, bw = 0; (img.getAttribute('srcset') || '').split(',').forEach(c => { const [u, w] = c.trim().split(/\s+/); if (u && parseInt(w) > bw) { bw = parseInt(w); best = u; } }); return best; };
    const show = n => { at = (n + frames.length) % frames.length; const img = frames[at].querySelector('img'); big.src = largest(img) || img.dataset.full || img.currentSrc || img.src; big.alt = img.alt; };
    frames.forEach((f, n) => f.addEventListener('click', () => { show(n); box.showModal(); document.body.classList.add('locked'); }));
    box.addEventListener('close', () => document.body.classList.remove('locked'));
    box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    box.querySelector('.lb-close').addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    let sx = null, sy = 0;
    box.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
    box.addEventListener('touchend', e => { if (sx === null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  // ---------- Credits: .credits[data-balance] → balanced columns that end on the same line ----------
  document.querySelectorAll('.credits[data-balance]').forEach(credits => {
    const rows = [...credits.children];
    const want = () => credits.parentElement.clientWidth > +(credits.dataset.balance || 620) ? 2 : 1;
    let last = 0;
    const layout = (force) => {
      const n = want();
      if (n === last && !force) return;
      last = n;
      credits.style.setProperty('--cols', n);
      const cols = Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = 'credit-col'; return d; });
      cols[0].append(...rows);
      credits.replaceChildren(...cols);
      if (n === 1) return;
      const h = rows.map(r => r.offsetHeight);
      const sum = (a, b) => h.slice(a, b).reduce((x, y) => x + y, 0);
      let best = null;
      for (let a = 1; a < rows.length; a++) {
        const score = Math.max(sum(0, a), sum(a, rows.length)) + (rows[a].classList.contains('credit-keep') ? 0 : 40);
        if (!best || score <= best.score) best = { score, a };
      }
      cols[0].replaceChildren(...rows.slice(0, best.a));
      cols[1].replaceChildren(...rows.slice(best.a));
    };
    layout(true);
    addEventListener('resize', () => layout());
    document.fonts.ready.then(() => layout(true));
  });

  // ---------- Depth (round 2) ----------
  // [data-depth="k"]: parallax. Sets the CSS `translate` property (so an element's own transform/rotation survives) to
  //   k × (element centre − viewport centre) px, on the Y axis, or X with data-axis="x". Small k (±.05–.2) = layers.
  // [data-hscroll]: a tall section whose sticky .hs-pin holds a .hs-track that slides sideways as you scroll down.
  //   Under 760px (or reduced motion) it falls back to a native swipe row; the page styles .hs-native.
  // [data-reveal]: gets .in once it is 15% on screen (shutters opening, ribbons drawing). Stays in.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layers = [...document.querySelectorAll('[data-depth]')];
  const tracks = [...document.querySelectorAll('[data-hscroll]')];
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  if (still) reveals.forEach(r => r.classList.add('in'));
  else if (reveals.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    reveals.forEach(r => io.observe(r));
  }
  const narrow = () => innerWidth < 760;
  const sizeTracks = () => tracks.forEach(sec => {
    const track = sec.querySelector('.hs-track');
    const off = still || narrow();
    sec.classList.toggle('hs-native', off);
    if (off) { if (sec.dataset.extra) { sec.removeAttribute('style'); track.removeAttribute('style'); delete sec.dataset.extra; } return; }
    const extra = Math.max(0, track.scrollWidth - innerWidth);
    sec.style.height = (innerHeight + extra) + 'px';
    sec.dataset.extra = extra;
  });
  let queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight, mid = vh / 2;
    // all reads first, then all writes: reading a rect after another layer's write forced a fresh layout each time
    if (!still) { const nw = narrow() ? .5 : 1;
      layers.map(el => [el, el.getBoundingClientRect()]).forEach(([el, r]) => {
        if (r.bottom < -400 || r.top > vh + 400) return;
        // data-depth-from="top": measured from where it sits on load, so a layer at the very top (the hero photo) starts
        // flush instead of shifted (on phones the shorter photo began 5px down, a green strip above it)
        const d = el.dataset.depthFrom === 'top' ? -scrollY * +el.dataset.depth * nw : ((r.top + r.height / 2) - mid) * +el.dataset.depth * nw;
        el.style.translate = el.dataset.axis === 'x' ? `${d.toFixed(1)}px 0` : `0 ${d.toFixed(1)}px`;
      }); }
    tracks.forEach(sec => {
      if (sec.classList.contains('hs-native')) return;
      const r = sec.getBoundingClientRect(), extra = +sec.dataset.extra || 0;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
      sec.querySelector('.hs-track').style.translate = `${(-p * extra).toFixed(1)}px 0`;
      sec.style.setProperty('--hp', p.toFixed(3));
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  if (layers.length || tracks.length) {
    sizeTracks(); frame();
    addEventListener('scroll', queue, { passive: true });
    let w = innerWidth;
    addEventListener('resize', () => { if (tracks.length && (innerWidth !== w || !matchMedia('(pointer: coarse)').matches)) { w = innerWidth; sizeTracks(); } queue(); });
    addEventListener('load', () => { sizeTracks(); queue(); });
    tracks.forEach(sec => sec.querySelectorAll('img').forEach(im => im.addEventListener('load', () => { sizeTracks(); queue(); })));
  }

  // ---------- Dark footer: past halfway, colour the page behind it so the overscroll strip matches ----------
  const atEnd = () => root.classList.toggle('at-end', scrollY > (root.scrollHeight - innerHeight) / 2);
  addEventListener('scroll', atEnd, { passive: true }); atEnd();
})();
