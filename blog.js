// Blog From Both Sides : lit posts.json (rempli par l'app FBS Studio) et affiche les articles.
(async function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let posts = [];
  try { posts = await (await fetch('posts.json?t=' + Date.now())).json(); } catch (e) { posts = []; }
  posts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  let filter = '';

  const seriesLabel = p => p.series ? `${p.series}${p.number ? ' — #' + String(p.number).padStart(3, '0') : ''}` : (p.place || '');
  const split = cap => {
    const lines = String(cap || '').split('\n');
    const text = [], tags = [];
    for (const l of lines) {
      if (/^\s*(#[\p{L}\p{N}_]+\s*)+$/u.test(l)) tags.push(l.trim());
      else text.push(l);
    }
    // retire la ligne d'en-tête de série si elle répète le titre
    if (text.length && /series\s*#?\d*/i.test(text[0])) text.shift();
    return { text: text.join('\n').trim(), tags: tags.join(' ') };
  };
  const firstLine = p => split(p.caption).text.split('\n')[0];
  const date = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  function renderSeries() {
    const all = [...new Set(posts.map(p => p.series).filter(Boolean))];
    $('series').innerHTML = all.length > 1
      ? [['', 'All'], ...all.map(s => [s, s])].map(([v, l]) => `<button data-v="${esc(v)}" class="${v === filter ? 'on' : ''}">${esc(l)}</button>`).join('')
      : '';
    $('series').querySelectorAll('button').forEach(b => b.onclick = () => { filter = b.dataset.v; renderSeries(); renderGrid(); });
  }
  function renderGrid() {
    const list = posts.filter(p => !filter || p.series === filter);
    $('empty').hidden = list.length > 0;
    $('grid').innerHTML = list.map(p => `
      <a class="card" href="#p=${encodeURIComponent(p.id)}">
        <img src="${esc(p.image)}" alt="${esc(firstLine(p))}" loading="lazy">
        <span class="label"><span class="s">${esc(seriesLabel(p))}</span><span class="t">${esc(firstLine(p))}</span></span>
      </a>`).join('');
  }
  function renderPost(id) {
    const i = posts.findIndex(p => p.id === id);
    if (i < 0) { location.hash = ''; return; }
    const p = posts[i], { text, tags } = split(p.caption);
    const prev = posts[i + 1], next = posts[i - 1];
    $('post').innerHTML = `
      <a class="back" href="#">← All stories</a>
      <img class="post-img" src="${esc(p.image)}" alt="${esc(firstLine(p))}">
      <div class="post-meta"><span class="post-series">${esc(seriesLabel(p))}</span><span>${esc([p.place, date(p.date)].filter(Boolean).join(' · '))}</span></div>
      <p class="post-text">${esc(text)}</p>
      ${tags ? `<div class="tags">${esc(tags)}</div>` : ''}
      ${p.camera ? `<div class="cam">${esc(p.camera)}</div>` : ''}
      <nav class="nav"><span>${prev ? `<a href="#p=${encodeURIComponent(prev.id)}">← Previous</a>` : ''}</span><span>${next ? `<a href="#p=${encodeURIComponent(next.id)}">Next →</a>` : ''}</span></nav>`;
    document.title = `${seriesLabel(p) || 'Story'} · From Both Sides by K`;
  }
  function route() {
    const m = location.hash.match(/^#p=(.+)$/);
    $('home').hidden = !!m; $('post').hidden = !m;
    if (m) renderPost(decodeURIComponent(m[1]));
    else { document.title = 'From Both Sides by K'; renderSeries(); renderGrid(); }
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
})();
