{
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const text = document.getElementById('f-text');
  const sel = { module: document.getElementById('f-module'), wave: document.getElementById('f-wave'), status: document.getElementById('f-status'), priority: document.getElementById('f-priority') };
  const count = document.getElementById('f-count');
  const links = [...nav.querySelectorAll('a.feat')];
  const sections = [...document.querySelectorAll('section.feature')];
  const heads = [...document.querySelectorAll('.modhead[data-module]')];
  const groups = [...nav.querySelectorAll('.grp[data-module]')];
  const byCode = Object.fromEntries(sections.map((s) => [s.id, s]));

  const apply = () => {
    const q = text.value.trim().toLowerCase();
    let shown = 0;
    for (const a of links) {
      const d = a.dataset;
      const sec = byCode[a.getAttribute('href').slice(1)];
      const ok = (!q || (sec ? (sec._t ||= sec.textContent.toLowerCase()) : a.textContent.toLowerCase()).includes(q)) && Object.entries(sel).every(([k, s]) => !s.value || d[k] === s.value);
      a.hidden = !ok;
      if (sec) sec.hidden = !ok;
      if (ok) shown++;
    }
    for (const g of groups) g.hidden = !links.some((a) => !a.hidden && a.dataset.module === g.dataset.module);
    for (const h of heads) h.hidden = !sections.some((s) => !s.hidden && s.dataset.module === h.dataset.module);
    count.textContent = `${shown} of ${links.length} features`;
  };
  text.addEventListener('input', apply);
  Object.values(sel).forEach((s) => s.addEventListener('change', apply));
  document.getElementById('f-clear').addEventListener('click', () => {
    text.value = ''; Object.values(sel).forEach((s) => { s.value = ''; }); apply();
  });

  // Following a link to a filtered-out feature clears the filter, so the link always lands.
  const reveal = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (!el) return;
    const sec = el.closest('section.feature, .modhead');
    if (sec && sec.hidden) { document.getElementById('f-clear').click(); el.scrollIntoView(); }
    nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false');
    const code = (el.closest('section.feature') || {}).id;
    nav.querySelectorAll('a.on').forEach((a) => a.classList.remove('on'));
    const cur = code && nav.querySelector(`a[href="#${code}"]`);
    if (cur) { cur.classList.add('on'); if (window.innerWidth >= 960) cur.scrollIntoView({ block: 'nearest' }); }
  };
  window.addEventListener('hashchange', reveal);

  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  // Highlight the feature in view.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) {
        nav.querySelectorAll('a.on').forEach((a) => a.classList.remove('on'));
        const a = nav.querySelector(`a[href="#${e.target.id}"]`);
        if (a) { a.classList.add('on'); if (window.innerWidth >= 960) a.scrollIntoView({ block: 'nearest' }); }
      }
    }, { rootMargin: '0px 0px -85% 0px' });
    sections.forEach((s) => io.observe(s));
  }
  reveal();

  // Proposed screens: a fixed 1200 px (or 390 px) viewport, scaled to the column; the frame scrolls inside.
  const VIEW = { desktop: [1200, 820], phone: [390, 760] };
  const fit = (box) => {
    const fr = box.querySelector('iframe');
    if (!fr || box.hidden) return;
    const [w, h] = VIEW[box.dataset.view];
    const k = Math.min(1, box.clientWidth / w);
    fr.style.width = w + 'px'; fr.style.height = h + 'px';
    fr.style.transform = `scale(${k})`;
    box.style.height = Math.ceil(h * k) + 'px';
  };
  const boxes = () => [...document.querySelectorAll('.mockframe')];
  document.querySelectorAll('.mockfig').forEach((fig) => {
    fig.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const desk = fig.querySelector('.mockframe[data-view="desktop"]');
      if (b.hasAttribute('data-open')) {
        const shown = fig.querySelector('.mockframe:not([hidden]) iframe') || fig.querySelector('iframe');
        const url = URL.createObjectURL(new Blob([shown.getAttribute('srcdoc')], { type: 'text/html' }));
        window.open(url, '_blank', 'noopener');
        return;
      }
      const view = b.dataset.show;
      const phone = fig.querySelector('.mockframe[data-view="phone"]');
      if (view === 'phone' && phone.hasAttribute('data-same') && !phone.querySelector('iframe')) {
        const src = desk.querySelector('iframe');
        const fr = document.createElement('iframe');
        fr.title = src.title + ' (390 px)'; fr.setAttribute('sandbox', 'allow-same-origin');
        fr.setAttribute('srcdoc', src.getAttribute('srcdoc'));
        phone.append(fr);
      }
      if (desk) desk.hidden = view !== 'desktop';
      if (phone) phone.hidden = view !== 'phone';
      fig.querySelectorAll('[data-show]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      fit(view === 'phone' ? phone : desk);
    });
  });
  boxes().forEach(fit);
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => boxes().forEach(fit), 100); });
}
