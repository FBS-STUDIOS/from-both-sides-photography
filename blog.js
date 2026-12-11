// From Both Sides Photography — photos et séries, sans notes.
// posts.json : une entrée par photo (remplie par l'app FBS Studio)
// series.json : le récit de chaque série { name, story, cover }
function camFlash(target) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let f = document.getElementById('camflash');
  if (!f) { f = document.createElement('div'); f.id = 'camflash'; f.className = 'camflash'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); }
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  if (navigator.vibrate) navigator.vibrate(12);
  if (target) { target.classList.remove('develop'); void target.offsetWidth; target.classList.add('develop'); setTimeout(() => target.classList.remove('develop'), 1400); }
}

// ---------- Ouverture : le logo, un flash d'appareil photo, puis il s'envole à sa place ----------
(function intro() {
  const sp = document.getElementById('splash'); if (!sp) return;
  // couleurs de la dernière visite, pour que le fond soit juste dès la première image
  try { const c = JSON.parse(localStorage.getItem('fbs-colors') || 'null'); if (c) { document.documentElement.style.setProperty('--ink', c[0]); document.documentElement.style.setProperty('--paper', c[1]); } } catch (e) { /* rien */ }
  setTimeout(() => sp.classList.add('ready'), 1100); // au cas où le logo coloré tarde
  const logo = sp.querySelector('.splash-logo');
  const done = () => { sp.remove(); document.body.classList.remove('intro'); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTimeout(() => { sp.classList.add('gone'); setTimeout(done, 400); }, 900); return; }
  setTimeout(() => {
    sp.classList.add('ready', 'flash');
    setTimeout(() => {
      const mark = document.querySelector('.masthead .logo');
      if (mark.src) logo.src = mark.src; // logo aux couleurs du blog, caché par l'éclair
      const a = logo.getBoundingClientRect(), b = mark.getBoundingClientRect();
      logo.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${b.width / a.width})`;
      sp.classList.add('fly');
      setTimeout(done, 850);
    }, 220);
  }, 1500);
})();

(async function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slug = s => (s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const src = p => p.image + (p.v ? '?v=' + p.v : '');
  const paras = t => String(t || '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
  const dims = p => p.width && p.height ? ` width="${p.width}" height="${p.height}"` : '';
  const load = async f => { try { return await (await fetch(f + '?t=' + Date.now())).json(); } catch (e) { return []; } };

  // Couleurs et polices : mêmes listes que js/themes.js dans l'app FBS Studio
  const THEMES = {
    logo: ['#0d0d0b', '#f3f0e9'], encre: ['#1c2b3f', '#eef0f2'], olive: ['#2e3a22', '#f0efe4'], bordeaux: ['#4b1621', '#f5eeea'],
    terre: ['#3d2a1c', '#f1e7d8'], ardoise: ['#2b2f33', '#e9eaea'], foret: ['#1f3d2b', '#edf2ec'], ocean: ['#0f4c5c', '#ecf3f3'],
    ciel: ['#2b4c7e', '#eef3f9'], lavande: ['#4b3f72', '#f1eff7'], prune: ['#4a2545', '#f4eef3'], rose: ['#8c3b55', '#f9eef1'],
    rouille: ['#8a3b1d', '#f6eee6'], moutarde: ['#6e5300', '#f7f1de'], sauge: ['#465a4b', '#eef1ec'], corail: ['#a33b2f', '#fbefeb']
  };
  const FONTS = {
    georgia: ['Georgia', 'serif'], system: ['-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", Roboto', 'sans-serif'],
    playfair: ["'Playfair Display'", 'serif'], cormorant: ["'Cormorant Garamond'", 'serif'], dmserif: ["'DM Serif Display'", 'serif'],
    lora: ["'Lora'", 'serif'], ebgaramond: ["'EB Garamond'", 'serif'], baskerville: ["'Libre Baskerville'", 'serif'],
    inter: ["'Inter'", 'sans-serif'], montserrat: ["'Montserrat'", 'sans-serif'], spacegrotesk: ["'Space Grotesk'", 'sans-serif'], bebas: ["'Bebas Neue'", 'sans-serif']
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const [rawPosts, rawSeries, rawSite] = await Promise.all([load('posts.json'), load('series.json'), load('site.json')]);
  const site = rawSite && !Array.isArray(rawSite) ? rawSite : {};
  const custom = /^custom:(#[0-9a-f]{6})$/i.exec(site.theme || '');
  const pair = custom ? [custom[1], mix(custom[1], '#ffffff', 0.93)] : THEMES[site.theme];
  if (pair) {
    const [ink, paper] = pair, st = document.documentElement.style;
    try { localStorage.setItem('fbs-colors', JSON.stringify(pair)); } catch (e) { /* navigation privée */ }
    st.setProperty('--ink', ink); st.setProperty('--paper', paper);
    st.setProperty('--line', mix(paper, ink, 0.13)); st.setProperty('--muted', mix(ink, paper, 0.42));
    document.querySelector('meta[name="theme-color"]').content = paper;
    // le logo prend la couleur : le noir devient la couleur forte, le blanc le fond
    const recolor = img => {
      const go = () => {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height), p = d.data, A = hex(ink), B = hex(paper);
        for (let i = 0; i < p.length; i += 4) { const t = (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255; for (let k = 0; k < 3; k++) p[i + k] = A[k] + (B[k] - A[k]) * t; }
        x.putImageData(d, 0, 0); img.src = c.toDataURL('image/png');
        if (img.classList.contains('splash-logo')) document.getElementById('splash')?.classList.add('ready');
        else document.querySelectorAll('link[rel~="icon"]').forEach(l => (l.href = img.src)); // l'icône de l'onglet aussi
      };
      img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true });
    };
    document.querySelectorAll('img.logo, img.splash-logo').forEach(recolor);
  } else {
    try { localStorage.removeItem('fbs-colors'); } catch (e) { /* rien */ }
    document.getElementById('splash')?.classList.add('ready'); // couleurs d'origine : le logo est déjà juste
  }
  // ---------- Statistiques (GoatCounter, sans cookies) ----------
  // Le code GoatCounter est choisi dans l'app (site.json). « ?nostats » : ce navigateur n'est plus compté.
  if (/[?&]nostats\b/.test(location.search)) { try { localStorage.setItem('skipgc', 't'); } catch (e) {} }
  const gc = site.stats && /^[a-z0-9-]{2,50}$/.test(site.stats.goatcounter || '') ? site.stats.goatcounter : null;
  let gcReady = null;
  if (gc) {
    gcReady = new Promise(res => {
      const sc = document.createElement('script');
      sc.async = true; sc.src = 'https://gc.zgo.at/count.js';
      sc.dataset.goatcounter = `https://${gc}.goatcounter.com/count`;
      sc.dataset.goatcounterSettings = '{"no_onload": true}';
      sc.onload = () => res(window.goatcounter); sc.onerror = () => res(null);
      document.head.appendChild(sc);
    });
  }
  const track = opts => gcReady && gcReady.then(g => { if (g && g.count) g.count(opts); });
  // une page = l'accueil, une série ou un texte (pas les ancres #photos, #series…)
  const countView = () => track({ path: location.pathname + (/^#((serie|texte)=|(journal|words|photos|whoami)$)/.test(location.hash) ? location.hash : ''), title: document.title });
  // Partage du lien : menu Partager du téléphone, sinon copie du lien ; chaque partage est compté
  async function share(btn, title) {
    const url = location.href.replace(/[?&]nostats\b/, ''), label = btn.textContent;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; setTimeout(() => (btn.textContent = label), 1800); }
      track({ path: 'partage', title, event: true });
    } catch (e) { /* partage annulé */ }
  }
  // Onglets du menu : obturateur, flash, puis la partie choisie se « développe »
  document.querySelectorAll('.menu a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    const t = document.querySelector(a.getAttribute('href'));
    if (t && !t.hidden) camFlash(t); else camFlash();
  }));
  document.querySelector('.foot .share').onclick = e => share(e.currentTarget, 'From Both Sides Photography');

  const f = site.fonts || {};
  for (const role of ['title', 'sub', 'body']) {
    const k = f[role], font = FONTS[k];
    if (!font) continue;
    if (!['georgia', 'system'].includes(k) && !document.getElementById('font-' + k)) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'fonts/' + k + '.css'; l.id = 'font-' + k; document.head.appendChild(l);
    }
    document.documentElement.style.setProperty('--f-' + role, font.join(', '));
  }
  // photo d'en-tête : en fond, derrière le logo et le titre
  if (site.hero && site.hero.image) {
    document.querySelector('.masthead').style.setProperty('--hero', `url("${site.hero.image}?v=${site.hero.v || 0}")`);
    document.body.classList.add('has-hero');
    const hi = new Image();
    hi.onload = () => document.body.classList.toggle('hero-tall', hi.naturalHeight > hi.naturalWidth * 0.75);
    hi.src = `${site.hero.image}?v=${site.hero.v || 0}`;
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

  // Organisation choisie dans l'app : ordre des séries, des photos et des parties de l'accueil
  const lo = site.layout || {};
  const sOrder = Array.isArray(lo.seriesOrder) ? lo.seriesOrder : [];
  const rank = n => { const i = sOrder.indexOf(n); return i < 0 ? 1e9 : i; };
  series.sort((a, b) => rank(a.name) - rank(b.name)); // tri stable : les séries non classées gardent l'ordre récent
  let wallPosts = posts;
  if (lo.photoOrder === 'oldest') wallPosts = posts.slice().reverse();
  // ordre choisi à la main dans l'app ; les photos plus récentes que ce choix restent en tête
  const handRank = id => (Array.isArray(lo.photoIds) ? lo.photoIds.indexOf(id) : -1);
  if (lo.photoOrder === 'custom') wallPosts = posts.slice().sort((a, b) => handRank(a.id) - handRank(b.id));
  else if (lo.photoOrder === 'series') wallPosts = [...series.flatMap(x => x.shots), ...posts.filter(p => !p.series)];
  const shown = {};
  (Array.isArray(lo.sections) ? lo.sections : []).forEach(x => { shown[x.id] = x.show !== false; });
  const ALL = ['journal', 'series', 'words', 'photos', 'whoami'];
  const chosen = (lo.sections || []).map(x => x.id);
  if (!chosen.includes('journal')) chosen.unshift('journal'); // les récits arrivent en tête par défaut
  const ids = [...chosen, ...ALL].filter((v, i, a) => ALL.includes(v) && a.indexOf(v) === i);
  for (const id of ids) {
    $('home').insertBefore($(id), $('empty'));
    const link = document.querySelector(`.menu a[href="#${id}"]`); if (link) link.parentNode.insertBefore(link, document.querySelector('.menu a[href^="https"]'));
  }
  const on = id => shown[id] !== false;

  // ---------- Accueil ----------
  function renderHome() {
    $('empty').hidden = posts.length > 0 || texts.length > 0;
    $('words').hidden = $('menu-words').hidden = !texts.length || !on('words');
    $('words-list').innerHTML = texts.slice(0, wordsShown).map(t => {
      const first = t.body.split(/\n{2,}/)[0].trim(), more = t.body.length > first.length || first.length > 320;
      const shown = first.length > 320 ? first.slice(0, 300).replace(/\s+\S*$/, '') + '…' : first;
      return `<a class="word" href="#texte=${esc(t.id)}"><div class="w-date">${esc(day(t.date))}</div>${t.title ? `<div class="w-title">${esc(t.title)}</div>` : ''}<p>${esc(shown)}</p>${more ? '<span class="s-more">Read</span>' : ''}</a>`;
    }).join('');
    $('photos').hidden = !posts.length || !on('photos');
    $('series').hidden = !series.length || !on('series');
    $('journal').hidden = !chapters.length || !on('journal');
    renderWhoami();
    for (const id of ['journal', 'photos']) { const l = document.querySelector(`.menu a[href="#${id}"]`); if (l) l.hidden = $(id).hidden; }
    $('more-words').hidden = texts.length <= wordsShown;
    $('more-series').hidden = series.length <= seriesShown;
    $('series-list').innerHTML = series.slice(0, seriesShown).map(s => {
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
    renderChapters();
    renderWall();
  }
  // ---------- Who am I : des parties libres, texte et photo en alternance ----------
  function renderWhoami() {
    const W = (site.whoami && Array.isArray(site.whoami.sections) ? site.whoami.sections : []).filter(x => x.title || x.text || x.image);
    $('whoami').hidden = $('menu-whoami').hidden = !W.length;
    let flip = 0;
    $('whoami-list').innerHTML = W.map(x => {
      const p = x.image && posts.find(q => q.id === x.image);
      const txt = `<div class="wa-text">${x.title ? `<h3>${esc(x.title)}</h3>` : ''}${x.text ? paras(x.text) : ''}</div>`;
      if (!p) return `<div class="wa-sec solo">${txt}</div>`;
      return `<div class="wa-sec${flip++ % 2 ? ' r' : ''}"><figure class="wa-img"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"${dims(p)}></figure>${txt}</div>`;
    }).join('');
  }
  // ---------- Rangements : on n'affiche qu'une partie, le reste à la demande ----------
  let wordsShown = 4, seriesShown = 6, wallShown = 12, wallFilter = '';
  $('more-words').onclick = () => { wordsShown += 6; renderHome(); };
  $('more-series').onclick = () => { seriesShown += 6; renderHome(); };
  $('more-photos').onclick = () => { wallShown += 12; renderWall(); };
  function renderWall() {
    // filtres : toutes, chaque série, photos seules
    const names = series.map(s => s.name), single = posts.some(p => !p.series);
    $('wall-filter').hidden = !names.length;
    $('wall-filter').innerHTML = names.length ? [['', 'All'], ...names.map(n => [n, n]), ...(single ? [['-', 'Single frames']] : [])]
      .map(([k, l]) => `<button class="${k === wallFilter ? 'on' : ''}" data-k="${esc(k)}">${esc(l)}</button>`).join('') : '';
    $('wall-filter').querySelectorAll('button').forEach(b => b.onclick = () => { wallFilter = b.dataset.k; wallShown = 12; renderWall(); });
    const list = wallFilter === '' ? wallPosts : wallPosts.filter(p => wallFilter === '-' ? !p.series : p.series === wallFilter);
    $('wall').innerHTML = list.slice(0, wallShown).map((p, i) => `<button class="tile" data-i="${i}"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"${dims(p)}>${p.title ? `<span>${esc(p.title)}</span>` : ''}</button>`).join('');
    $('wall').querySelectorAll('.tile').forEach(t => t.onclick = () => openViewer(list, +t.dataset.i));
    const left = list.length - wallShown;
    $('more-photos').hidden = left <= 0;
    $('more-photos').textContent = `More photos (${left})`;
  }

  // ---------- Récits : les photos racontées par chapitres (un jour, ou une série ce jour-là) ----------
  const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const takenOf = p => (p.taken ? new Date(p.taken) : null);
  const PART = h => (h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'night');
  function chapterTitle(ch) {
    const p = ch.posts[0], n = ch.posts.length;
    if (p.series) return p.series;
    const t = ch.posts.find(x => x.title);
    if (n === 1 && t) return t.title;
    const places = [...new Set(ch.posts.map(x => x.place).filter(Boolean))];
    const tk = takenOf(p);
    const when = tk ? `A ${tk.toLocaleDateString('en-GB', { weekday: 'long' })} ${PART(tk.getHours())}` : '';
    if (places.length === 1) return when ? `${when} in ${places[0]}` : places[0];
    if (when) return when;
    const month = new Date(p.date).toLocaleDateString('en-GB', { month: 'long' });
    return n > 1 ? `${month}, in ${WORDS[n] || n} frames` : `One frame from ${month}`;
  }
  const chapters = [];
  for (const p of posts.filter(x => !x.series)) {
    const key = (p.series ? 's:' + p.series : 'd') + ':' + (p.date || '').slice(0, 10);
    let ch = chapters[chapters.length - 1];
    if (!ch || ch.key !== key) chapters.push(ch = { key, posts: [] });
    ch.posts.push(p);
  }
  // dans un chapitre, on raconte dans l'ordre : numéro, puis heure de prise de vue, puis publication
  for (const ch of chapters) ch.posts.sort((a, b) => (lo.photoOrder === 'custom' ? handRank(a.id) - handRank(b.id) : 0) || (+a.number || 0) - (+b.number || 0) || (a.taken || a.date || '').localeCompare(b.taken || b.date || ''));
  const portrait = p => p.width && p.height && p.height > p.width;
  function frameHtml(p, cls, i) {
    const meta = [p.place, p.camera].filter(Boolean).join(' · ');
    const cap = p.title || p.text || meta ? `<figcaption>${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}${meta ? `<div class="cam">${esc(meta)}</div>` : ''}</figcaption>` : '';
    return `<figure class="cf ${cls}"><button data-i="${i}" aria-label="View full screen"><img src="${esc(src(p))}" alt="${esc(p.title || p.text || '')}" loading="lazy"${dims(p)}></button>${cap}</figure>`;
  }
  let chShown = 3;
  function renderChapters() {
    const flat = chapters.flatMap(c => c.posts);
    $('chapters').innerHTML = chapters.slice(0, chShown).map(ch => {
      const ps = ch.posts, first = ps[0], s = first.series && series.find(x => x.name === first.series);
      const places = [...new Set(ps.map(x => x.place).filter(Boolean))].join(', ');
      const intro = s && s.story ? (s.story.split(/\n{2,}/)[0] || '').trim() : '';
      let html = '', k = 0, side = 0;
      while (k < ps.length) {
        const p = ps[k], i = flat.indexOf(p);
        if (k === 0) { html += frameHtml(p, 'lead', i); k++; continue; }
        const q = ps[k + 1];
        if (q && portrait(p) && portrait(q) && !p.text && !q.text) { // deux portraits : côte à côte, comme une double page
          html += `<div class="pair">${frameHtml(p, '', i)}${frameHtml(q, '', flat.indexOf(q))}</div>`; k += 2; continue;
        }
        html += frameHtml(p, 'side ' + (side++ % 2 ? 'r' : 'l'), i); k++;
      }
      return `<article class="chapter">
        <header class="ch-head">
          <div class="s-count">${esc(day(first.date))}${places && !chapterTitle(ch).includes(places) ? ' · ' + esc(places) : ''} · ${ps.length} frame${ps.length > 1 ? 's' : ''}</div>
          <h3 class="ch-title">${esc(chapterTitle(ch))}</h3>
          ${intro ? `<p class="ch-intro">${esc(intro.length > 280 ? intro.slice(0, 270).replace(/\s+\S*$/, '') + '…' : intro)}</p>` : ''}
        </header>
        ${html}
        ${s ? `<a class="s-more ch-link" href="#serie=${s.id}">The whole series: ${esc(s.name)} →</a>` : ''}
      </article>`;
    }).join('<span class="ch-sep" aria-hidden="true"></span>');
    $('chapters').querySelectorAll('.cf button').forEach(b => b.onclick = () => openViewer(flat, +b.dataset.i));
    $('more-stories').hidden = chShown >= chapters.length;
  }
  $('more-stories').onclick = () => { chShown += 3; renderChapters(); };

  // ---------- Une série : le récit, puis les photos une à une ----------
  function renderStory(id) {
    const i = series.findIndex(s => s.id === id);
    if (i < 0) { location.hash = ''; return; }
    const s = series[i], prev = series[i - 1], next = series[i + 1];
    $('story').innerHTML = `
      <a class="back" href="#">← All series</a>
      <header class="st-head">
        <div class="s-count">${s.shots.length} photo${s.shots.length > 1 ? 's' : ''}</div>
        <h1>${esc(s.name)}</h1>
        ${s.story ? `<div class="st-text">${paras(s.story)}</div>` : ''}
        <button class="share">Share this series</button>
      </header>
      ${s.shots.map((p, k) => `<figure class="frame">
        <button data-k="${k}" aria-label="View full screen"><img src="${esc(src(p))}" alt="${esc(p.title || '')}" loading="lazy"${dims(p)}></button>
        ${p.title || p.text || p.camera ? `<figcaption>${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}${p.camera ? `<div class="cam">${esc(p.camera)}</div>` : ''}</figcaption>` : ''}
      </figure>`).join('')}
      <nav class="nav"><span>${prev ? `<a href="#serie=${prev.id}">← ${esc(prev.name)}</a>` : ''}</span><span>${next ? `<a href="#serie=${next.id}">${esc(next.name)} →</a>` : ''}</span></nav>`;
    $('story').querySelectorAll('.frame button').forEach(b => b.onclick = () => openViewer(s.shots, +b.dataset.k));
    $('story').querySelector('.share').onclick = e => share(e.currentTarget, s.name);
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
        <button class="share">Share this text</button>
      </header>
      <nav class="nav"><span>${older ? `<a href="#texte=${esc(older.id)}">← ${esc(older.title || day(older.date))}</a>` : ''}</span><span>${newer ? `<a href="#texte=${esc(newer.id)}">${esc(newer.title || day(newer.date))} →</a>` : ''}</span></nav>`;
    document.title = `${t.title || 'Words'} · From Both Sides Photography`;
    $('story').querySelector('.share').onclick = e => share(e.currentTarget, t.title || 'Words');
  }

  // ---------- Plein écran ----------
  let list = [], at = 0;
  const viewer = $('viewer');
  function show() {
    const p = list[at];
    $('v-img').src = src(p); $('v-img').alt = p.title || '';
    $('v-cap').innerHTML = esc([p.title, p.series && !location.hash.startsWith('#serie=') ? p.series : '', p.place].filter(Boolean).join(' · ')) + (p.text ? `<span class="v-text">${esc(p.text)}</span>` : '');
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
  // L'accueil montre l'accroche et les séries ; chaque onglet ouvre sa propre page
  const PAGES = { journal: 'Stories', words: 'Words', photos: 'Photos', whoami: 'Who am I' };
  let firstRoute = true;
  function route() {
    const m = location.hash.match(/^#(serie|texte)=(.+)$/);
    if (!viewer.hidden) closeViewer();
    $('home').hidden = !!m; $('story').hidden = !m;
    if (m) { (m[1] === 'serie' ? renderStory : renderText)(decodeURIComponent(m[2])); window.scrollTo(0, 0); }
    else {
      const page = location.hash.slice(1);
      const cur = PAGES[page] && !$(page).hidden ? page : '';
      // sans série, l'accueil raconte les dernières photos
      const homeShows = series.length && on('series') ? ['series'] : ['journal'];
      [...$('home').children].forEach(el => el.classList.toggle('off', cur ? el.id !== cur : !(['tagline', 'about', 'empty'].includes(el.id) || homeShows.includes(el.id))));
      $('home').classList.toggle('paged', !!cur);
      document.querySelectorAll('.masthead .menu a, .qn-menu a').forEach(a => a.classList.toggle('here', !!cur && a.getAttribute('href') === '#' + cur));
      document.title = cur ? `${PAGES[cur]} · From Both Sides Photography` : 'From Both Sides Photography';
      if (cur) { const t = $(cur); if (firstRoute) setTimeout(() => t.scrollIntoView(), 0); else t.scrollIntoView(); }
      else if (!firstRoute) window.scrollTo(0, 0);
    }
    firstRoute = false;
  }
  document.querySelector('.masthead .brand').addEventListener('click', () => camFlash($('home')));
  renderHome();
  // ---------- Barre compacte qui reste en haut, et retour en haut ----------
  const qn = $('quicknav'), qnMenu = qn.querySelector('.qn-menu');
  const syncQuick = () => {
    qnMenu.innerHTML = '';
    document.querySelectorAll('.masthead .menu a').forEach(a => { if (!a.hidden) qnMenu.appendChild(a.cloneNode(true)); });
    qnMenu.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t && !t.hidden) camFlash(t); else camFlash();
    }));
  };
  syncQuick();
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const past = scrollY > document.querySelector('.masthead').offsetHeight;
      qn.classList.toggle('on', past); qn.setAttribute('aria-hidden', String(!past));
      if (past) { const l = document.querySelector('.masthead .logo'); if (qn.querySelector('img').src !== l.src) qn.querySelector('img').src = l.src; }
      $('totop').hidden = scrollY < innerHeight * 1.5;
    });
  }, { passive: true });
  $('totop').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  addEventListener('hashchange', () => { route(); countView(); });
  route();
  countView();
})();
