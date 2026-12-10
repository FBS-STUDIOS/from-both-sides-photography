// From Both Sides Photography — photos et séries, sans notes.
// posts.json : une entrée par photo (remplie par l'app FBS Studio)
// series.json : le récit de chaque série { name, story, cover }
(async function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = s => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const src = p => p.image + (p.v ? '?v=' + p.v : '');
  const paras = t => String(t || '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
  const dims = p => p.width && p.height ? ` width="${p.width}" height="${p.height}"` : '';
  const load = async f => { try { return await (await fetch(f + '?t=' + Date.now())).json(); } catch (e) { return []; } };

  // Couleurs : mêmes clés que js/themes.js dans l'app FBS Studio
  const THEMES = {
    logo:     { ink: '#0d0d0b', paper: '#f3f0e9', line: '#ddd6c9', muted: '#6f6a62' },
    encre:    { ink: '#1c2b3f', paper: '#eef0f2', line: '#d9dee4', muted: '#5f6b78' },
    olive:    { ink: '#2e3a22', paper: '#f0efe4', line: '#dddcc9', muted: '#676b58' },
    bordeaux: { ink: '#4b1621', paper: '#f5eeea', line: '#e6d7d0', muted: '#7a6460' },
    terre:    { ink: '#3d2a1c', paper: '#f1e7d8', line: '#e1d2bc', muted: '#7a6a58' },
    ardoise:  { ink: '#2b2f33', paper: '#e9eaea', line: '#d5d7d8', muted: '#676c70' }
  };
  const [rawPosts, rawSeries, rawSite] = await Promise.all([load('posts.json'), load('series.json'), load('site.json')]);
  const site = rawSite && !Array.isArray(rawSite) ? rawSite : {};
  const theme = THEMES[site.theme];
  if (theme) {
    const st = document.documentElement.style;
    for (const k of ['ink', 'paper', 'line', 'muted']) st.setProperty('--' + k, theme[k]);
    document.querySelector('meta[name="theme-color"]').content = theme.paper;
  }
  if (site.tagline) $('tagline').innerHTML = esc(site.tagline).replace(/\n/g, '<br>');
  if (site.about) { $('about').innerHTML = paras(site.about); $('about').hidden = false; }
  const texts = (Array.isArray(site.texts) ? site.texts : []).filter(t => t && t.body).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const posts = rawPosts.filter(p => p && p.image).sort((a, b) => (b.date || '').localeCompare(a.date || '')); // récentes d'abord
  const info = Object.fromEntries((Array.isArray(rawSeries) ? rawSeries : []).map(s => [s.name, s]));

  // Séries : photos regroupées par nom, dans l'ordre de leur numéro
  const groups = {};
  for (const p of posts) if (p.series) (groups[p.series] ||= []).push(p);
  const series = Object.entries(groups).map(([name, shots]) => {
    shots.sort((a, b) => (+a.number || 0) - (+b.number || 0) || (a.date || '').localeCompare(b.date || ''));
    const meta = info[name] || {};
    return { name, id: slug(name), shots, story: meta.story || '', cover: shots.find(s => s.id === meta.cover) || shots[0], last: shots.reduce((m, s) => s.date > m ? s.date : m, '') };
  }).sort((a, b) => b.last.localeCompare(a.last));

  // ---------- Accueil ----------
  function renderHome() {
    $('empty').hidden = posts.length > 0 || texts.length > 0;
    $('words').hidden = $('menu-words').hidden = !texts.length;
    $('words-list').innerHTML = texts.map(t => {
      const first = t.body.split(/\n{2,}/)[0].trim(), more = t.body.length > first.length || first.length > 320;
      const shown = first.length > 320 ? first.slice(0, 300).replace(/\s+\S*$/, '') + '…' : first;
      return `<a class="word" href="#texte=${esc(t.id)}"><div class="w-date">${esc(day(t.date))}</div>${t.title ? `<div class="w-title">${esc(t.title)}</div>` : ''}<p>${esc(shown)}</p>${more ? '<span class="s-more">Read</span>' : ''}</a>`;
    }).join('');
    $('photos').hidden = !posts.length;
    $('series').hidden = !series.length;
    $('series-list').innerHTML = series.map(s => {
      const first = (s.story.split(/\n{2,}/)[0] || '').trim();
      return `<a class="serie" href="#serie=${s.id}">
        <div class="s-cover"><img src="${esc(src(s.cover))}" alt="" loading="lazy"></div>
        <div>
          <div class="s-count">${s.shots.length} photo${s.shots.length > 1 ? 's' : ''}</div>
          <div class="s-title">${esc(s.name)}</div>
          ${first ? `<p class="s-text">${esc(first.length > 260 ? first.slice(0, 250).replace(/\s+\S*$/, '') + '…' : first)}</p>` : ''}
          <span class="s-more">See the series</span>
        </div></a>`;
    }).join('');
    $('wall').innerHTML = posts.map((p, i) => `<button class="tile" data-i="${i}"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"${dims(p)}>${p.title ? `<span>${esc(p.title)}</span>` : ''}</button>`).join('');
    $('wall').querySelectorAll('.tile').forEach(t => t.onclick = () => openViewer(posts, +t.dataset.i));
  }

  // ---------- Une série : le récit, puis les photos une à une ----------
  function renderStory(id) {
    const i = series.findIndex(s => s.id === id);
    if (i < 0) { location.hash = ''; return; }
    const s = series[i], prev = series[i - 1], next = series[i + 1];
    $('story').innerHTML = `
      <a class="back" href="#series">← All series</a>
      <header class="st-head">
        <div class="s-count">${s.shots.length} photo${s.shots.length > 1 ? 's' : ''}</div>
        <h1>${esc(s.name)}</h1>
        ${s.story ? `<div class="st-text">${paras(s.story)}</div>` : ''}
      </header>
      ${s.shots.map((p, k) => `<figure class="frame">
        <button data-k="${k}" aria-label="View full screen"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"${dims(p)}></button>
        ${p.title || p.text || p.camera ? `<figcaption>${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}${p.camera ? `<div class="cam">${esc(p.camera)}</div>` : ''}</figcaption>` : ''}
      </figure>`).join('')}
      <nav class="nav"><span>${prev ? `<a href="#serie=${prev.id}">← ${esc(prev.name)}</a>` : ''}</span><span>${next ? `<a href="#serie=${next.id}">${esc(next.name)} →</a>` : ''}</span></nav>`;
    $('story').querySelectorAll('.frame button').forEach(b => b.onclick = () => openViewer(s.shots, +b.dataset.k));
    document.title = `${s.name} · From Both Sides Photography`;
  }

  // ---------- Un texte libre ----------
  function renderText(id) {
    const i = texts.findIndex(t => t.id === id);
    if (i < 0) { location.hash = ''; return; }
    const t = texts[i], newer = texts[i - 1], older = texts[i + 1];
    $('story').innerHTML = `
      <a class="back" href="#words">← All words</a>
      <header class="st-head">
        <div class="s-count">${esc(day(t.date))}</div>
        ${t.title ? `<h1>${esc(t.title)}</h1>` : ''}
        <div class="st-text long">${paras(t.body)}</div>
      </header>
      <nav class="nav"><span>${older ? `<a href="#texte=${esc(older.id)}">← ${esc(older.title || day(older.date))}</a>` : ''}</span><span>${newer ? `<a href="#texte=${esc(newer.id)}">${esc(newer.title || day(newer.date))} →</a>` : ''}</span></nav>`;
    document.title = `${t.title || 'Words'} · From Both Sides Photography`;
  }

  // ---------- Plein écran ----------
  let list = [], at = 0;
  const viewer = $('viewer');
  function show() {
    const p = list[at];
    $('v-img').src = src(p); $('v-img').alt = p.title || '';
    $('v-cap').textContent = [p.title, p.series && !location.hash.startsWith('#serie=') ? p.series : '', p.place].filter(Boolean).join(' · ');
    viewer.querySelector('.v-prev').hidden = at === 0;
    viewer.querySelector('.v-next').hidden = at === list.length - 1;
  }
  function openViewer(l, i) {
    list = l; at = i; show(); viewer.hidden = false; document.body.style.overflow = 'hidden';
    if (viewer.requestFullscreen && matchMedia('(pointer: fine)').matches) viewer.requestFullscreen().catch(() => {});
  }
  function closeViewer() {
    viewer.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  const go = d => { const n = at + d; if (n >= 0 && n < list.length) { at = n; show(); } };
  viewer.querySelector('.v-close').onclick = closeViewer;
  viewer.querySelector('.v-prev').onclick = () => go(-1);
  viewer.querySelector('.v-next').onclick = () => go(1);
  viewer.addEventListener('click', e => { if (e.target === viewer || e.target.tagName === 'FIGURE') closeViewer(); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !viewer.hidden && matchMedia('(pointer: fine)').matches) closeViewer(); });
  addEventListener('keydown', e => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
  });
  let x0 = null;
  viewer.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  // ---------- Navigation ----------
  function route() {
    const m = location.hash.match(/^#(serie|texte)=(.+)$/);
    if (!viewer.hidden) closeViewer();
    $('home').hidden = !!m; $('story').hidden = !m;
    if (m) { (m[1] === 'serie' ? renderStory : renderText)(decodeURIComponent(m[2])); window.scrollTo(0, 0); }
    else {
      document.title = 'From Both Sides Photography';
      const t = location.hash && document.querySelector(location.hash.replace(/[^#\w-]/g, ''));
      if (t) t.scrollIntoView();
    }
  }
  renderHome();
  addEventListener('hashchange', route);
  route();
})();
