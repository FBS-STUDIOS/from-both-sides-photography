// From Both Sides Photography — journal de progression.
// Lit posts.json (rempli par l'app FBS Studio) : une entrée par photo publiée.
(async function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fr = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
  const CRIT = { exposition: 'Exposition', contraste: 'Contraste', couleur: 'Couleur', nettete: 'Netteté', lignes: 'Lignes', composition: 'Composition' };
  const day = d => (d || '').slice(0, 10);
  const dateFr = d => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const src = p => p.image + (p.v ? '?v=' + p.v : '');
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;

  let posts = [];
  try { posts = await (await fetch('posts.json?t=' + Date.now())).json(); } catch (e) { posts = []; }
  posts = posts.filter(p => p && p.image).sort((a, b) => (a.date || '').localeCompare(b.date || '')); // chronologique

  // Sorties = photos du même jour et du même lieu
  const outings = [];
  for (const p of posts) {
    const key = day(p.date) + '|' + (p.place || '').toLowerCase();
    let o = outings.find(x => x.key === key);
    if (!o) { o = { key, id: day(p.date) + (p.place ? '-' + p.place.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-') : ''), date: p.date, place: p.place, shots: [] }; outings.push(o); }
    o.shots.push(p);
  }
  outings.forEach((o, i) => {
    o.n = i + 1;
    o.title = o.shots.find(s => s.outingTitle)?.outingTitle || o.shots[0].title || (o.place ? 'Sortie à ' + o.place : 'Sortie');
    o.score = avg(o.shots.map(s => s.global || 0));
  });

  // ---------- Accueil ----------
  function renderHome() {
    const empty = !posts.length;
    $('empty').hidden = !empty;
    for (const id of ['progression', 'sorties', 'lecons']) $(id).hidden = empty;
    if (empty) return;
    renderTiles(); renderChart(); renderCriteria(); renderOutings(); renderLessons();
  }

  function halves() {
    const k = Math.max(1, Math.min(5, Math.floor(posts.length / 2)));
    return { first: posts.slice(0, k), last: posts.slice(-k), k };
  }
  function renderTiles() {
    const { first, last, k } = halves();
    const enough = posts.length >= 4;
    let best = null;
    if (enough) {
      for (const c in CRIT) {
        const d = avg(last.map(p => p.scores?.[c] ?? 0)) - avg(first.map(p => p.scores?.[c] ?? 0));
        if (!best || d > best.d) best = { c, d };
      }
    }
    const tiles = [
      ['Sorties', outings.length, ''],
      ['Photos publiées', posts.length, ''],
      [enough ? `Note des ${k} dernières` : 'Note moyenne', fr(avg((enough ? last : posts).map(p => p.global || 0))), enough ? `contre ${fr(avg(first.map(p => p.global || 0)))} sur les ${k} premières` : 'sur 10'],
      ['Plus gros progrès', best && best.d > 0.05 ? CRIT[best.c] : '—', best && best.d > 0.05 ? `+${fr(best.d)} point` + (best.d >= 2 ? 's' : '') : 'à partir de 4 photos']
    ];
    $('tiles').innerHTML = tiles.map(([k2, v, s]) => `<div class="tile"><div class="k">${esc(k2)}</div><div class="v">${esc(v)}</div>${s ? `<div class="s">${esc(s)}</div>` : ''}</div>`).join('');
  }

  function renderChart() {
    const W = Math.max(300, Math.round($('chart').clientWidth || 800)), narrow = W < 560;
    const H = narrow ? 220 : 260, m = { l: 30, r: narrow ? 12 : 160, t: 14, b: 30 };
    const n = posts.length;
    const vals = posts.map(p => p.global || 0);
    const lo = Math.max(0, Math.min(4, Math.floor(Math.min(...vals) - 1)));
    const x = i => m.l + (n === 1 ? (W - m.l - m.r) / 2 : i * (W - m.l - m.r) / (n - 1));
    const y = v => m.t + (10 - v) / (10 - lo) * (H - m.t - m.b);
    const ma = vals.map((_, i) => avg(vals.slice(Math.max(0, i - 4), i + 1)));
    const ticks = [];
    for (let v = lo; v <= 10; v += (10 - lo) > 6 ? 2 : 1) ticks.push(v);
    const path = arr => arr.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    // étiquettes de date : début, fin, et quelques-unes au milieu
    const step = Math.max(1, Math.ceil(n / (narrow ? 3 : 5)));
    const dl = posts.map((p, i) => (i === 0 || i === n - 1 || i % step === 0) ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(new Date(p.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</text>` : '').join('');
    const lastY = y(vals[n - 1]), lastMa = y(ma[n - 1]);
    const sep = Math.abs(lastY - lastMa) < 16 ? (lastY < lastMa ? -8 : 8) : 0;
    $('chart').innerHTML = (narrow && n > 2 ? `<div class="legend"><span><i class="k-line"></i>note de la photo</span><span><i class="k-avg"></i>moyenne des 5 dernières</span></div>` : '') + `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Note technique de chaque photo publiée, de ${fr(vals[0])} à ${fr(vals[n - 1])} sur 10">
        <g class="grid">${ticks.map(v => `<line x1="${m.l}" x2="${W - m.r + 10}" y1="${y(v)}" y2="${y(v)}"/>`).join('')}</g>
        <g class="axis">${ticks.map(v => `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${dl}</g>
        <line class="cross" id="cross" y1="${m.t}" y2="${H - m.b}" x1="-10" x2="-10"/>
        ${n > 2 ? `<path class="avg" d="${path(ma)}"/>` : ''}
        <path class="line" d="${path(vals)}"/>
        ${vals.map((v, i) => `<circle class="dot" data-i="${i}" cx="${x(i)}" cy="${y(v)}" r="5"/>`).join('')}
        ${narrow ? '' : `<text class="lbl" x="${x(n - 1) + 12}" y="${lastY + 4 + sep}">note de la photo</text>
        ${n > 2 ? `<text class="lbl" x="${x(n - 1) + 12}" y="${lastMa + 4 - sep}">moyenne des 5 dernières</text>` : ''}`}
        ${vals.map((v, i) => `<rect class="hit" data-i="${i}" x="${x(i) - Math.max(10, (W - m.l - m.r) / Math.max(1, n - 1) / 2)}" y="${m.t}" width="${Math.max(20, (W - m.l - m.r) / Math.max(1, n - 1))}" height="${H - m.t - m.b}"/>`).join('')}
      </svg>`;
    const tip = $('tip'), wrap = document.querySelector('.chart-wrap'), svg = $('chart').querySelector('svg');
    const show = i => {
      const p = posts[i];
      svg.querySelectorAll('.dot').forEach(d => d.classList.toggle('on', +d.dataset.i === i));
      const cr = svg.querySelector('#cross'); cr.setAttribute('x1', x(i)); cr.setAttribute('x2', x(i));
      tip.innerHTML = `<b>${esc(p.title || 'Photo')}</b><br>${esc(dateFr(p.date))}${p.place ? ' · ' + esc(p.place) : ''}<br>Note : <b>${fr(p.global || 0)}</b> / 10${n > 2 ? ` · moyenne ${fr(ma[i])}` : ''}`;
      tip.hidden = false;
      const r = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const px = r.left - wr.left + x(i) / W * r.width, py = r.top - wr.top + y(vals[i]) / H * r.height;
      tip.style.left = Math.min(wr.width - 230, Math.max(8, px + 12)) + 'px';
      tip.style.top = Math.max(8, py - 70) + 'px';
    };
    const hide = () => { tip.hidden = true; svg.querySelectorAll('.dot').forEach(d => d.classList.remove('on')); const cr = svg.querySelector('#cross'); cr.setAttribute('x1', -10); cr.setAttribute('x2', -10); };
    svg.querySelectorAll('.hit').forEach(h => {
      h.addEventListener('mouseenter', () => show(+h.dataset.i));
      h.addEventListener('click', () => show(+h.dataset.i));
    });
    svg.addEventListener('mouseleave', hide);
    $('chart-table').innerHTML = `<table><tr><th>Date</th><th>Photo</th><th>Note</th></tr>${posts.map(p => `<tr><td>${esc(dateFr(p.date))}</td><td>${esc(p.title || '')}</td><td>${fr(p.global || 0)}</td></tr>`).join('')}</table>`;
  }

  function renderCriteria() {
    const { first, last } = halves();
    const enough = posts.length >= 4;
    $('criteria').innerHTML = Object.entries(CRIT).map(([c, l]) => {
      const now = avg((enough ? last : posts).map(p => p.scores?.[c] ?? 0));
      const d = enough ? now - avg(first.map(p => p.scores?.[c] ?? 0)) : 0;
      const cls = d > 0.05 ? 'up' : d < -0.05 ? 'down' : '';
      const txt = enough ? (Math.abs(d) <= 0.05 ? '=' : (d > 0 ? '+' : '−') + fr(Math.abs(d))) : '';
      return `<div class="crit"><span>${l}</span><span><b>${fr(now)}</b> <span class="d ${cls}">${txt}</span></span></div>`;
    }).join('');
  }

  function renderOutings() {
    $('outings').innerHTML = outings.slice().reverse().map(o => {
      const lesson = o.shots.map(s => s.lesson).find(Boolean);
      return `<a class="out" href="#s=${encodeURIComponent(o.id)}">
        <img src="${esc(src(o.shots[0]))}" alt="" loading="lazy">
        <div class="out-body">
          <div class="out-date">Sortie n°${o.n} · ${esc(dateFr(o.date))}</div>
          <div class="out-title">${esc(o.title)}</div>
          <div class="out-meta">${o.shots.length} photo${o.shots.length > 1 ? 's' : ''}${o.place ? ' · ' + esc(o.place) : ''} · note moyenne ${fr(o.score)}</div>
          ${lesson ? `<p class="out-lesson">« ${esc(lesson)} »</p>` : ''}
        </div></a>`;
    }).join('');
  }

  function renderLessons() {
    const list = posts.filter(p => p.lesson).map(p => ({ p, o: outings.find(o => o.shots.includes(p)) }));
    $('lecons').hidden = !list.length;
    $('lessons').innerHTML = list.map(({ p, o }) => `<li><a href="#s=${encodeURIComponent(o.id)}">${esc(p.lesson)}<span class="when">${esc(dateFr(p.date))}${p.place ? ' · ' + esc(p.place) : ''}</span></a></li>`).join('');
  }

  // ---------- Page d'une sortie ----------
  function renderOuting(id) {
    const i = outings.findIndex(o => o.id === id);
    if (i < 0) { location.hash = ''; return; }
    const o = outings[i], prev = outings[i - 1], next = outings[i + 1];
    $('outing').innerHTML = `
      <a class="back" href="#sorties">← Toutes les sorties</a>
      <header class="o-head">
        <div class="out-date">Sortie n°${o.n} · ${esc(dateFr(o.date))}${o.place ? ' · ' + esc(o.place) : ''}</div>
        <h1>${esc(o.title)}</h1>
        <div class="out-meta">${o.shots.length} photo${o.shots.length > 1 ? 's' : ''} · note moyenne ${fr(o.score)} / 10</div>
      </header>
      ${o.shots.map(shot).join('')}
      <nav class="nav"><span>${prev ? `<a href="#s=${encodeURIComponent(prev.id)}">← Sortie précédente</a>` : ''}</span><span>${next ? `<a href="#s=${encodeURIComponent(next.id)}">Sortie suivante →</a>` : ''}</span></nav>`;
    $('outing').querySelectorAll('.compare').forEach(c => {
      const b = c.querySelector('.before'), r = c.querySelector('input'), h = c.querySelector('.handle');
      const set = v => { b.style.clipPath = `inset(0 ${100 - v}% 0 0)`; h.style.left = v + '%'; };
      r.addEventListener('input', () => set(r.value)); set(r.value);
    });
    document.title = `${o.title} · From Both Sides Photography`;
  }

  function shot(p) {
    const series = p.series ? `${p.series}${p.number ? ' — #' + String(p.number).padStart(3, '0') : ''}` : '';
    const img = p.before
      ? `<div class="compare"><img src="${esc(src(p))}" alt="Après retouche"><div class="before"><img src="${esc(p.before)}" alt="Avant retouche"></div>
           <span class="handle"></span><span class="tag l">Avant</span><span class="tag r">Après</span>
           <input type="range" min="0" max="100" value="50" aria-label="Glisser pour comparer avant et après"></div>`
      : `<div class="single"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"></div>`;
    const scores = p.scores ? Object.entries(CRIT).map(([c, l]) => `<div class="sc"><span>${l}</span><b>${fr(p.scores[c] ?? 0)}</b><span class="bar"><i style="width:${(p.scores[c] ?? 0) * 10}%"></i></span></div>`).join('') : '';
    const li = arr => (arr || []).map(x => `<li>${esc(x)}</li>`).join('');
    return `<section class="shot">
      ${img}
      ${series ? `<div class="series">${esc(series)}</div>` : ''}
      <h3>${esc(p.title || 'Sans titre')}</h3>
      ${p.intention ? `<div class="label">Ce que je voulais faire</div><p class="intent">${esc(p.intention)}</p>` : ''}
      ${p.lesson ? `<p class="lesson">${esc(p.lesson)}</p>` : ''}
      <div class="cols">
        <div>
          <div class="label">Analyse technique · ${fr(p.global || 0)} / 10</div>
          <div class="scores">${scores}</div>
          ${p.forts && p.forts.length ? `<div class="label">Ce qui marchait</div><ul class="mini">${li(p.forts)}</ul>` : ''}
          ${p.ameliorer && p.ameliorer.length ? `<div class="label">À améliorer</div><ul class="mini">${li(p.ameliorer)}</ul>` : ''}
        </div>
        <div>
          ${p.recipe && p.recipe.length ? `<div class="label">Retouche Snapseed</div><ol class="recipe">${p.recipe.map(s => `<li>${esc(s.outil)} <span>· ${esc(s.reglage)}</span></li>`).join('')}</ol>` : ''}
          ${p.camera ? `<div class="cam">${esc(p.camera)}</div>` : ''}
          ${p.ai ? `<div class="ai"><b>Avis de Claude · ${fr(p.ai.note)} / 10</b><br>${esc(p.ai.verdict)}</div>` : ''}
        </div>
      </div>
    </section>`;
  }

  function route() {
    const m = location.hash.match(/^#s=(.+)$/);
    $('home').hidden = !!m; $('outing').hidden = !m;
    if (m) { renderOuting(decodeURIComponent(m[1])); window.scrollTo(0, 0); }
    else { document.title = 'From Both Sides Photography — Journal de progression'; }
  }
  renderHome();
  let rw = 0; addEventListener('resize', () => { const w = $('chart').clientWidth; if (posts.length && Math.abs(w - rw) > 40) { rw = w; renderChart(); } });
  addEventListener('hashchange', route);
  route();
  if (location.hash && !location.hash.startsWith('#s=')) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
})();
