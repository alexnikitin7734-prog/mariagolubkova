(async () => {
  const en = document.documentElement.lang === 'en';
  const d = await loadWorks();
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const all = [];
  $('author').firstChild.textContent = d.author;
  $('subtitle').textContent = d.subtitle;
  $('foot').textContent = d.author + ', ' + new Date().getFullYear();
  document.title = d.author + (en ? ' — Works' : ' — работы');

  const cap = w => {
    const meta = [w.tech, w.year].filter(Boolean).map(esc).join(', ');
    return (w.title ? '<b>' + esc(w.title) + '</b>' : '') + meta;
  };

  const full = new URLSearchParams(location.search).has('vse');
  const hiddenN = d.sections.reduce((n, s) => n + s.works.filter(w => w.hidden).length, 0);
  d.sections = d.sections.map(s => ({...s, works: s.works.filter(w => full || !w.hidden)})).filter(s => s.works.length);
  $('nav').innerHTML = d.sections.map(s => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('');
  $('main').innerHTML = d.sections.map(s => `
    <section id="${s.id}">
      <div class="sh"><h2>${esc(s.title)}<span>${s.works.length}</span></h2>${s.intro ? `<p>${esc(s.intro)}</p>` : ''}</div>
      <div class="grid${s.layout ? ' ' + s.layout : ''}">${s.works.map(w => {
        const i = all.push(w) - 1;
        return `<button class="w${w.hidden ? ' arc' : ''}${w.half ? ' half' : ''}" data-i="${i}"><div class="ph"><img src="/img/${w.img}_s.jpg${w.v ? '?v=' + w.v : ''}" width="${w.w}" height="${w.h}" loading="lazy" alt="${esc(w.title || s.title)}" onload="this.classList.add('ld')"></div><div class="cap">${cap(w)}</div></button>`;
      }).join('')}</div>
    </section>`).join('') + `
    <div class="more"><a href="${full ? './' : '?vse'}">${en ? (full ? 'Highlights only' : 'Explore ' + hiddenN + ' more works from the archive') : full ? 'Только главное' : 'Для любопытных: ещё ' + hiddenN + ' — упражнения, старое, архив фото'}</a></div>`;
  $('count').textContent = all.length + (en ? ' works' : ' работ');

  let cur = 0;
  const lb = $('lb'), lbi = $('lbi');
  const show = i => {
    cur = (i + all.length) % all.length;
    pi = -1;
    const w = all[cur];
    lbi.alt = w.title || w.tech;
    lbi.src = '/img/' + w.img + '.jpg' + (w.v ? '?v=' + w.v : '');
    $('lbc').innerHTML = cap(w);
    $('lbn').textContent = (cur + 1) + ' / ' + all.length;
    [-1, 1].forEach(k => { const p = all[(cur + k + all.length) % all.length]; new Image().src = '/img/' + p.img + '.jpg' + (p.v ? '?v=' + p.v : ''); });
  };
  const open = i => { show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; lbi.removeAttribute('src'); };

  $('main').addEventListener('click', e => { const b = e.target.closest('.w'); if (b) open(+b.dataset.i); });
  let pi = -1;
  const onEgg = e => {
    const w = all[cur]; if (!w.process) return false;
    if (pi >= 0 || !w.egg) return true;
    const r = lbi.getBoundingClientRect();
    return Math.hypot((e.clientX - r.left) / r.width - w.egg[0], (e.clientY - r.top) / r.width - w.egg[1] * r.height / r.width) < .04;
  };
  lbi.addEventListener('mousemove', e => { lbi.style.cursor = onEgg(e) ? 'pointer' : ''; });
  lbi.addEventListener('click', e => {
    if (!onEgg(e)) return;
    const w = all[cur];
    pi = pi + 1 < w.process.length ? pi + 1 : -1;
    lbi.alt = w.title || w.tech;
    lbi.src = '/img/' + (pi < 0 ? w.img : w.process[pi]) + '.jpg';
    $('lbn').textContent = pi < 0 ? (cur + 1) + ' / ' + all.length : (en ? 'process · ' : 'как делалось · ') + (pi + 1) + ' / ' + w.process.length;
  });
  $('lbx').onclick = close;
  $('lbp').onclick = () => show(cur - 1);
  $('lbnx').onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  let sx = null;
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, {passive: true});
  lb.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  });

  const links = [...document.querySelectorAll('.nav a')];
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(a => {
      const on = a.getAttribute('href') === '#' + en.target.id;
      a.classList.toggle('on', on);
      if (on) a.parentNode.parentNode.scrollTo({left: a.parentNode.offsetLeft - (a.parentNode.parentNode.clientWidth - a.offsetWidth) / 2, behavior: 'smooth'});
    });
  }), {rootMargin: '-40% 0px -55% 0px'});
  document.querySelectorAll('section').forEach(s => io.observe(s));
})();
