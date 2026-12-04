/* Client-review switch between two packages. A (Package 1) = IMDb + Instagram as big gold buttons in the hero under
   "Watch her work". B (Package 2) = their own "Follow along" section above the reel, plus a brighter emerald, a Featured
   work section (posters) between Portraits and On set, and the portrait cameos mirrored about the centre line. Sets html[data-social] (the page's head script reads ?social=
   and localStorage first). ?nooptions hides the panel. On lock: delete the unchosen markup + CSS, this file, its script
   tag and the data-social head script. */
(() => {
  if (/[?&]nooptions/.test(location.search)) return;
  const OPTS = [
    ['a', 'Package 1', 'IMDb + Instagram buttons under "Watch her work"'],
    ['b', 'Package 2', 'Brighter emerald · "Follow along" cards · Featured work · mirrored portraits'],
  ];
  const root = document.documentElement;
  const css = document.createElement('style');
  css.textContent = `
  .pk{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9999;width:270px;background:#fff;color:#16171a;border-radius:12px;
      box-shadow:0 18px 50px rgba(0,0,0,.35);font:500 13px/1.3 system-ui,-apple-system,sans-serif;overflow:hidden}
  .pk h6{margin:0;padding:11px 14px;font:700 11px system-ui;letter-spacing:.12em;text-transform:uppercase;display:flex;justify-content:space-between;align-items:center;background:#16171a;color:#fff;cursor:pointer}
  .pk button{display:block;width:100%;text-align:left;padding:10px 14px;border:0;border-top:1px solid #eee;background:none;color:inherit;font:inherit;cursor:pointer}
  .pk button b{display:block;font-size:14px}.pk button span{color:#777;font-size:12px}
  .pk button.on{background:#f6efe6;box-shadow:inset 3px 0 #a4804c}.pk button:hover{background:#f6f6f6}
  .pk.min button{display:none}
  @media (max-width:700px){.pk{width:auto;left:12px;right:12px}}`;
  document.head.append(css);
  const el = document.createElement('div'); el.className = 'pk';
  el.innerHTML = `<h6>Packages <span>&#9662;</span></h6>` + OPTS.map(([k, t, s]) => `<button type="button" data-k="${k}"><b>${t}</b><span>${s}</span></button>`).join('');
  const mark = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === root.dataset.social));
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    root.dataset.social = b.dataset.k; mark();
    try { localStorage.setItem('suzan-social-v1', b.dataset.k); } catch (e) {}
    const u = new URL(location.href); u.searchParams.set('social', b.dataset.k); history.replaceState(null, '', u);
    dispatchEvent(new Event('socialchange'));
    dispatchEvent(new Event('resize'));
    scrollTo({ top: 0, behavior: 'smooth' });
  }));
  mark();
  if (innerWidth < 700) el.classList.add('min');
  el.querySelector('h6').addEventListener('click', () => el.classList.toggle('min'));
  document.body.append(el);
})();
