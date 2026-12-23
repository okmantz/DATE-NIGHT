(function () {
  'use strict';
  var Store = window.Store, S = Store.state, Live = window.Live, VIBES = window.VIBES;
  var view = document.getElementById('view'), sheet = document.getElementById('sheet');
  var forecast = [], events = [], eventsUpdated = '', ticketed = [], liveItems = [], liveLabel = '', aiSources = [], match = null, eventErrors = [];
  var today = iso(new Date());
  var f = { budget: S.budget, vibes: [], q: '', date: today, energy: 0, setting: 'auto', season: false, shown: 24, radius: S.radius };
  var evFilter = { when: 'all', free: false };

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function niceDate(d) { return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : ''; }
  function niceTime(t) { if (!t) return ''; var p = t.split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' AM' : ' PM'); }
  function miles(i) { if (i.atHome || i.anywhere || i.lat == null) return 0; var r = Math.PI / 180, a = Math.sin((i.lat - S.home.lat) * r / 2), b = Math.sin((i.lon - S.home.lon) * r / 2);
    return 7918 * Math.asin(Math.sqrt(a * a + Math.cos(S.home.lat * r) * Math.cos(i.lat * r) * b * b)); }
  function priceText(i) { if (i.low == null) return 'Check price'; if (i.high === 0) return 'Free'; if (i.low === i.high) return '$' + i.low + ' for two'; return (i.low === 0 ? 'Free to $' : '$' + i.low + ' to $') + i.high; }
  function where(i) { var m = Math.round(miles(i)); return i.atHome ? 'At home' : i.anywhere ? 'Close to home' : (i.town || i.venue) + (m > 1 ? ', about ' + m + ' mi' : ''); }

  /* Generated cover art: always present, replaced by a photo when one loads. */
  var HUES = { romantic:[345,20], cozy:[22,38], adventure:[196,24], thrill:[8,268], foodie:[30,350], creative:[268,330], active:[160,200], nature:[125,170], culture:[220,265], nightlife:[255,310], playful:[35,190], calm:[185,230], nostalgic:[18,210], splurge:[42,345] };
  function art(i) {
    var h = HUES[(i.vibes || [])[0]] || [345, 30], n = 0, s = String(i.id);
    for (var k = 0; k < s.length; k++) n = (n * 31 + s.charCodeAt(k)) >>> 0;
    var rings = '', cx = 60 + n % 200, cy = 40 + (n >> 8) % 110;
    for (var r = 1; r < 8; r++) rings += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * 24 + '" fill="none" stroke="hsl(' + h[1] + ',55%,72%)" stroke-opacity="' + (0.34 - r * 0.035) + '"/>';
    return '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="hsl(' + h[0] + ',30%,24%)"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (26 + n % 22) + '" fill="hsl(' + h[1] + ',52%,66%)" fill-opacity=".75"/>' + rings +
      '<path d="M0 ' + (150 + n % 30) + ' Q ' + (80 + n % 90) + ' ' + (105 + (n >> 4) % 50) + ' 320 ' + (140 + (n >> 6) % 40) + ' V200 H0Z" fill="hsl(' + h[0] + ',34%,14%)" fill-opacity=".85"/></svg>';
  }
  function media(i, tag) {
    return '<div class="art">' + art(i) + '<img alt="" loading="lazy"' + (i.image && safeUrl(i.image) ? ' data-src="' + esc(i.image) + '"' : i.wiki ? ' data-wiki="' + esc(i.wiki) + '"' : '') + '>' + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + '</div>';
  }
  function loadImages(root) {
    $$('img[data-src],img[data-wiki]', root).forEach(function (img) {
      img.onload = function () { img.classList.add('on'); };
      img.onerror = function () { if (img.dataset.alt && img.src !== img.dataset.alt) img.src = img.dataset.alt; else img.remove(); };
      if (img.dataset.src) { img.src = img.dataset.src; return; }
      var t = img.dataset.wiki, c = S.imgCache[t];
      function use(u) { img.dataset.alt = u; img.src = u.replace(/\/\d+px-/, '/960px-'); }
      if (c !== undefined) { if (c) use(c); return; }
      fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t.replace(/ /g, '_'))).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
        var u = (j.thumbnail && j.thumbnail.source) || ''; S.imgCache[t] = u; Store.save(); if (u) use(u);
      }).catch(function () {});
    });
  }
  var registry = {};
  function reg(i) { registry[i.id] = i; return i; }
  function lookup(id) { return registry[id] || window.CATALOG.filter(function (i) { return i.id === id; })[0] || (S.saved[id]) || (S.history.filter(function (h) { return h.item.id === id; })[0] || {}).item; }
  function card(i) {
    reg(i);
    var t = i.date ? niceDate(i.date) + (i.time ? ', ' + niceTime(i.time) : '') : (i.rating ? i.rating.toFixed(1) + ' on Google' : '');
    return '<button class="card" data-open="' + esc(i.id) + '">' + media(i, t) + '<div class="body"><h3>' + esc(i.title) + '</h3><div class="meta">' + esc(where(i)) + '</div><div class="price' + (i.high === 0 ? ' free' : '') + '">' + priceText(i) + '</div></div></button>';
  }

  /* ---------- ranking ---------- */
  function dayWeather() { return forecast.filter(function (w) { return w.date === f.date; })[0]; }
  function fit(i, taste) {
    var s = 0; (i.vibes || []).forEach(function (v) { s += Math.max(-4, Math.min(6, taste[v] || 0)) * 0.25; if (f.vibes.indexOf(v) > -1) s += 5; });
    return s;
  }
  var SYN = { romantic:'romance anniversary intimate', adventure:'adventurous outdoors explore', thrill:'crazy wild adrenaline extreme', foodie:'food dinner eat restaurant drinks', creative:'art craft make class', active:'sporty exercise move', nature:'outside hike park', culture:'museum history learn show', nightlife:'night out music bar comedy', playful:'fun games silly competitive', calm:'relax quiet chill', cozy:'warm stay in snug', nostalgic:'retro throwback', splurge:'fancy upscale special' };
  function textScore(i, q) {
    if (!q) return 0;
    var words = q.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !/^(date|night|something|the|and|for|with|want)$/.test(w); });
    if (!words.length) return 0;
    words = words.map(function (w) { return w.length > 6 ? w.replace(/ing$/, '') : w; });
    var title = (i.title + ' ' + (i.wiki || '')).toLowerCase(), body = (i.venue + ' ' + i.desc + ' ' + i.town).toLowerCase();
    var vibe = (i.vibes || []).map(function (v) { return v + ' ' + (SYN[v] || ''); }).join(' ');
    var total = words.reduce(function (s, w) { return s + (title.indexOf(w) > -1 ? 30 : body.indexOf(w) > -1 ? 15 : vibe.indexOf(w) > -1 ? 6 : 0); }, 0);
    return total || -1;
  }
  function results() {
    var taste = Store.taste(), w = dayWeather(), month = +f.date.slice(5, 7), q = f.q.trim();
    var never = {}; S.history.forEach(function (h) { if (h.again === 'no') never[h.item.id] = true; });
    var pool = window.CATALOG.concat(events.filter(function (e) { return e.date === f.date; }), ticketed.filter(function (e) { return e.date === f.date; }));
    return pool.map(function (i) {
      if (never[i.id] || (i.low != null && i.low > f.budget) || miles(i) > f.radius) return null;
      if (!f.season && i.months && i.months.indexOf(month) < 0) return null;
      if (f.energy && i.energy !== f.energy) return null;
      if ((f.setting === 'in' && i.setting === 'out') || (f.setting === 'out' && i.setting === 'in')) return null;
      if (f.vibes.length && !f.vibes.some(function (v) { return i.vibes.indexOf(v) > -1; })) return null;
      var ts = textScore(i, q); if (ts < 0) return null;
      var s = fit(i, taste) + ts + (i.date ? 3 : 0) + (i.verified ? 1 : 0) - miles(i) / (ts ? 100 : 25) + (i.low == null ? -1 : 0);
      if (f.setting === 'auto' && w && w.bad && i.setting === 'out') s -= 8;
      var n = 0; for (var k = 0; k < i.id.length; k++) n = (n * 33 + i.id.charCodeAt(k) + +f.date.replace(/-/g, '')) % 9973;
      return { i: i, s: s + n / 3000 };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.i; });
  }
  function chips(list, on, attr) { return '<div class="chips">' + list.map(function (v) { return '<button class="chip" ' + attr + '="' + v + '" aria-pressed="' + (on.indexOf(v) > -1) + '">' + v + '</button>'; }).join('') + '</div>'; }

  /* ---------- views ---------- */
  var V = {};
  V.discover = function () {
    view.innerHTML = '<h1>What are we doing?</h1><p class="lede">Set a budget and a mood. Local events for your day are mixed in with ' + window.CATALOG.length + ' ideas.</p>' +
      '<div class="panel stack"><div class="row between"><span class="eyebrow">Budget for two</span><span class="budget" id="bv">$' + f.budget + '</span></div>' +
      '<div class="row" style="flex-wrap:nowrap"><input type="range" id="br" min="0" max="900" step="5" value="' + Math.min(f.budget, 900) + '" aria-label="Budget slider"><input type="number" id="bn" min="0" inputmode="numeric" value="' + f.budget + '" style="width:100px" aria-label="Budget amount"></div>' +
      '<label class="field"><span class="eyebrow">Type of date</span><input id="q" placeholder="skydiving, live music, cozy, sushi" value="' + esc(f.q) + '"></label>' +
      chips(VIBES, f.vibes, 'data-vibe') +
      '<div class="row"><label class="field"><span class="eyebrow">When</span><input type="date" id="fd" min="' + today + '" value="' + f.date + '"></label>' +
      '<label class="field"><span class="eyebrow">Energy</span><select id="fe"><option value="0">Any</option><option value="1">Low key</option><option value="2">Some movement</option><option value="3">Bring it on</option></select></label>' +
      '<label class="field"><span class="eyebrow">Setting</span><select id="fs"><option value="auto">Auto by weather</option><option value="both">Anything</option><option value="in">Indoors</option><option value="out">Outdoors</option></select></label>' +
      '<label class="field"><span class="eyebrow">Distance</span><select id="fr">' + [5, 15, 30, 75, 200].map(function (m) { return '<option value="' + m + '">' + m + ' miles</option>'; }).join('') + '</select></label></div>' +
      '<label class="row meta"><input type="checkbox" id="fo"' + (f.season ? ' checked' : '') + '> Include out-of-season ideas for planning ahead</label>' +
      '<div class="row"><button class="btn primary" id="go-swipe" style="flex:1">Swipe these together</button><button class="btn" id="surprise">Surprise us</button></div></div>' +
      '<div class="panel stack" style="margin-top:14px"><span class="eyebrow">Search live, right now</span><div class="row"><button class="btn small" data-live="google">Places with reviews</button><button class="btn small" data-live="osm">Nearby venues</button><button class="btn small" data-live="ai">AI web search</button></div><div id="live-msg" class="meta">Uses your type of date, budget and distance.</div></div>' +
      '<div id="live"></div><div class="row between day"><h2 id="count"></h2></div><div id="res"></div>';
    $('#fe').value = f.energy; $('#fs').value = f.setting; $('#fr').value = f.radius;
    function paint() {
      var r = results();
      $('#count').textContent = r.length + (r.length === 1 ? ' option' : ' options');
      $('#res').innerHTML = r.length ? '<div class="grid">' + r.slice(0, f.shown).map(card).join('') + '</div>' + (r.length > f.shown ? '<p style="text-align:center;margin-top:18px"><button class="btn" id="more">Show more</button></p>' : '') : '<div class="empty">Nothing fits all of that. Raise the budget or distance, or clear a filter.</div>';
      loadImages($('#res'));
      if ($('#more')) $('#more').onclick = function () { f.shown += 24; paint(); };
    }
    function paintLive() {
      var list = liveItems.filter(function (i) { return i.low == null || i.low <= f.budget; });
      $('#live').innerHTML = liveLabel ? '<div class="day"><h2>' + esc(liveLabel) + '</h2>' + (list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : '<div class="empty">No live results within that budget.</div>') +
        (aiSources.length ? '<details class="panel" style="margin-top:12px"><summary>Pages searched</summary>' + aiSources.filter(function (s) { return safeUrl(s.url); }).map(function (s) { return '<p class="meta"><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></p>'; }).join('') + '</details>' : '') +
        (list.length && list[0].source === 'google' ? '<p class="meta">Place data from Google.</p>' : list.length && list[0].source === 'osm' ? '<p class="meta">Data from OpenStreetMap contributors.</p>' : '') + '</div>' : '';
      loadImages($('#live'));
    }
    function budget(v) { f.budget = Math.max(0, +v || 0); S.budget = f.budget; Store.save(); $('#bv').textContent = '$' + f.budget; f.shown = 24; paint(); paintLive(); }
    $('#br').oninput = function () { $('#bn').value = this.value; budget(this.value); };
    $('#bn').oninput = function () { $('#br').value = this.value; budget(this.value); };
    $('#q').oninput = function () { f.q = this.value; f.shown = 24; paint(); };
    $('#fd').onchange = function () { f.date = this.value || today; weatherLine(); paint(); };
    $('#fe').onchange = function () { f.energy = +this.value; paint(); };
    $('#fs').onchange = function () { f.setting = this.value; paint(); };
    $('#fr').onchange = function () { f.radius = +this.value; S.radius = f.radius; Store.save(); paint(); };
    $('#fo').onchange = function () { f.season = this.checked; paint(); };
    $$('[data-vibe]').forEach(function (b) { b.onclick = function () { var v = b.dataset.vibe, i = f.vibes.indexOf(v); if (i > -1) f.vibes.splice(i, 1); else f.vibes.push(v); b.setAttribute('aria-pressed', i < 0); f.shown = 24; paint(); }; });
    $('#surprise').onclick = function () { var r = results().slice(0, 30); if (r.length) open(reg(r[Math.random() * r.length | 0])); else toast('Nothing matches yet'); };
    $('#go-swipe').onclick = function () {
      var pool = liveItems.filter(function (i) { return i.low == null || i.low <= f.budget; }).slice(0, 4).concat(results());
      if (pool.length < 2) return toast('Loosen a filter to build a deck');
      startMatch(pool.slice(0, 14).map(reg)); location.hash = '#/match';
    };
    $$('[data-live]').forEach(function (b) { b.onclick = function () {
      var kind = b.dataset.live, q = f.q.trim() || (f.vibes.length ? f.vibes.join(' ') + ' date ideas' : 'date night'), msg = $('#live-msg');
      msg.className = 'meta'; msg.textContent = kind === 'ai' ? 'Searching the web. This can take up to a minute.' : 'Searching.'; b.disabled = true;
      var p = kind === 'google' ? Live.google(q + ' near ' + S.home.name, S.home, f.radius) : kind === 'osm' ? Live.osm(S.home, f.radius) : Live.concierge({ home: S.home, radius: f.radius, budget: f.budget, date: f.date, query: q });
      p.then(function (res) { aiSources = res.sources || []; liveItems = (res.items || res).map(reg); liveLabel = kind === 'google' ? 'Live places' : kind === 'osm' ? 'Venues near you' : 'Found on the web';
        if (document.body.contains(msg)) { msg.textContent = liveItems.length + ' found.'; paintLive(); } })
        .catch(function (e) { msg.className = 'error'; msg.textContent = e.message; }).then(function () { b.disabled = false; });
    }; });
    paint(); paintLive();
  };

  V.events = function () {
    var all = events.concat(ticketed).filter(function (e) { return e.date >= today; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    var end = new Date(); end.setDate(end.getDate() + (7 - end.getDay()) % 7); var sunday = iso(end);
    var fri = new Date(end); fri.setDate(fri.getDate() - 2); var friday = iso(fri);
    var list = all.filter(function (e) { if (evFilter.free && e.high !== 0) return false; if (evFilter.when === 'today') return e.date === today; if (evFilter.when === 'weekend') return e.date >= friday && e.date <= sunday; return true; });
    var age = eventsUpdated ? Math.floor((Date.now() - new Date(eventsUpdated)) / 36e5) : null;
    var days = {}; list.slice(0, 120).forEach(function (e) { (days[e.date] = days[e.date] || []).push(e); });
    view.innerHTML = '<h1>Happening nearby</h1><p class="lede">' + (age == null ? 'Loading the local calendar.' : 'Local calendar updated ' + (age < 1 ? 'within the hour.' : age < 48 ? age + ' hours ago.' : Math.round(age / 24) + ' days ago.')) + '</p>' +
      (age > 48 ? '<p class="error">This is getting old. Check that the Update local events workflow is running in GitHub Actions.</p>' : '') + eventErrors.map(function (e) { return '<p class="error">' + esc(e) + '</p>'; }).join('') +
      '<div class="chips">' + [['all', 'All upcoming'], ['today', 'Today'], ['weekend', 'This weekend']].map(function (w) { return '<button class="chip" data-when="' + w[0] + '" aria-pressed="' + (evFilter.when === w[0]) + '">' + w[1] + '</button>'; }).join('') + '<button class="chip" id="free" aria-pressed="' + evFilter.free + '">Free only</button></div>' +
      (Live.key('ticketmasterKey') ? '' : '<p class="meta" style="margin-top:10px">Add a free Ticketmaster key on your profile to include concerts, sports and theatre.</p>') +
      (Object.keys(days).map(function (d) { return '<section class="day"><h2>' + (d === today ? 'Today' : niceDate(d)) + '</h2><div class="grid">' + days[d].map(card).join('') + '</div></section>'; }).join('') || '<div class="empty">No events match.</div>') +
      '<p class="meta day">More calendars: <a href="https://downtownbatavia.com/events/" target="_blank" rel="noopener">Batavia MainStreet</a>, <a href="https://bataviaparks.org/events/" target="_blank" rel="noopener">Park District</a>, <a href="https://www.bataviapubliclibrary.org/" target="_blank" rel="noopener">Library</a>, <a href="https://www.genevaparks.org/" target="_blank" rel="noopener">Geneva Parks</a>.</p>';
    $$('[data-when]').forEach(function (b) { b.onclick = function () { evFilter.when = b.dataset.when; V.events(); }; });
    $('#free').onclick = function () { evFilter.free = !evFilter.free; V.events(); };
    loadImages(view);
  };

  /* ---------- matching ---------- */
  function startMatch(deck, extra) { match = Object.assign({ deck: deck, turn: 0, at: 0, picks: [[], []], remote: false }, extra || {}); }
  function pack(i) { var o = window.CATALOG.indexOf(i) > -1 ? i.id : Store.slim(i); if (o.source === 'google') o = { id: i.id, title: i.title, url: i.url, source: 'google', vibes: i.vibes, low: i.low, high: i.high, energy: 1, setting: 'in', venue: '', town: '' }; return o; }
  function learn(i, liked) { var l = S.likes[i.id] || { v: i.vibes, n: 0 }; l.n = liked ? 1 : -0.35; S.likes[i.id] = l; Store.save(); }
  V.match = function () {
    var n = S.names;
    if (!match) {
      view.innerHTML = '<h1>Match</h1><p class="lede">You each swipe the same cards. Only the ones you both like survive, then one is picked.</p><div class="panel stack"><button class="btn primary" id="quick">Deal 12 cards</button><p class="meta">Uses your current budget of $' + f.budget + ' and filters from Discover. Pass one phone back and forth, or send a link so ' + esc(n[1]) + ' swipes on her own.</p></div>';
      $('#quick').onclick = function () { var r = results(); if (r.length < 2) return toast('Loosen your filters first'); startMatch(r.slice(0, 12).map(reg)); V.match(); };
      return;
    }
    if (match.done) return showMatches();
    if (match.handoff) {
      view.innerHTML = '<div class="winner"><h1>Pass to ' + esc(n[1]) + '</h1><p class="lede" style="margin:10px auto">' + esc(n[0]) + ' is done. No peeking.</p><div class="stack"><button class="btn primary" id="ready">I am ' + esc(n[1]) + ', start</button><button class="btn" id="send">Send ' + esc(n[1]) + ' a link instead</button></div></div>';
      $('#ready').onclick = function () { match.handoff = false; match.turn = 1; match.at = 0; V.match(); };
      $('#send').onclick = function () { share('#/m/' + Store.encode({ d: match.deck.map(pack), a: match.picks[0], n: n }), n[1] + ', swipe these and see what we match on'); };
      return;
    }
    var i = match.deck[match.at], nx = match.deck[match.at + 1];
    function sw(x, cls) { return '<div class="swipe ' + cls + '">' + (cls ? '' : '<span class="stamp yes">Yes</span><span class="stamp no">Pass</span>') + media(x, x.date ? niceDate(x.date) : '') + '<div class="body"><h2>' + esc(x.title) + '</h2><div class="meta">' + esc(where(x)) + '</div><div class="price">' + priceText(x) + '</div><p class="meta">' + esc(x.desc) + '</p></div></div>'; }
    view.innerHTML = '<div class="row between"><h2>' + esc(n[match.turn]) + '&rsquo;s turn</h2><span class="meta">' + (match.at + 1) + ' of ' + match.deck.length + '</span></div><div class="deck">' + (nx ? sw(nx, 'behind') : '') + sw(i, '') + '</div><div class="actions"><button class="btn" id="no">Pass</button><button class="btn ghost" id="info">Details</button><button class="btn primary" id="yes">Yes</button></div>';
    loadImages(view);
    var el = $('.swipe:not(.behind)'), x0 = null, y0, dx = 0, busy = false;
    function decide(yes) {
      if (busy) return; busy = true;
      el.style.transition = 'transform .25s, opacity .25s'; el.style.transform = 'translateX(' + (yes ? 120 : -120) + '%) rotate(' + (yes ? 12 : -12) + 'deg)'; el.style.opacity = 0;
      if (yes) match.picks[match.turn].push(i.id);
      if (!(match.remote && match.turn === 0)) learn(i, yes);
      setTimeout(function () {
        match.at++;
        if (match.at >= match.deck.length) { if (match.turn === 0) match.handoff = true; else match.done = true; }
        if (location.hash === '#/match') V.match();
      }, 220);
    }
    $('#yes').onclick = function () { decide(true); }; $('#no').onclick = function () { decide(false); }; $('#info').onclick = function () { open(i); };
    el.onpointerdown = function (e) { x0 = e.clientX; y0 = e.clientY; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; };
    el.onpointermove = function (e) { if (x0 == null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 22 + 'deg)'; $('.stamp.yes', el).style.opacity = Math.max(0, dx / 90); $('.stamp.no', el).style.opacity = Math.max(0, -dx / 90); };
    el.onpointerup = el.onpointercancel = function (e) { if (x0 == null) return; var moved = Math.abs(dx) + Math.abs(e.clientY - y0); x0 = null;
      if (e.type === 'pointerup' && Math.abs(dx) > 90) return decide(dx > 0);
      el.style.transition = 'transform .2s'; el.style.transform = ''; $$('.stamp', el).forEach(function (s) { s.style.opacity = 0; }); if (moved < 6 && e.type === 'pointerup') open(i); };
    el.ondragstart = function () { return false; };
  };
  function showMatches() {
    var both = match.deck.filter(function (i) { return match.picks[0].indexOf(i.id) > -1 && match.picks[1].indexOf(i.id) > -1; });
    var either = match.deck.filter(function (i) { return match.picks[0].indexOf(i.id) > -1 || match.picks[1].indexOf(i.id) > -1; });
    var pool = both.length ? both : either;
    if (pool.length && !match.winner) { var t = Store.taste(); match.winner = pool.slice().sort(function (a, b) { return fit(b, t) + Math.random() * 6 - (fit(a, t) + Math.random() * 6); })[0].id; }
    var w = pool.filter(function (i) { return i.id === match.winner; })[0];
    view.innerHTML = '<div class="winner"><span class="eyebrow">' + (both.length ? 'You both said yes' : pool.length ? 'No overlap, so here is a wildcard' : 'No picks this round') + '</span><h1>' + (w ? 'Your date' : 'Deal again') + '</h1>' + (w ? card(w) : '') +
      '<div class="stack">' + (pool.length > 1 ? '<button class="btn" id="again">Pick a different one</button>' : '') + (match.remote ? '<button class="btn primary" id="back">Send the result to ' + esc(S.names[0]) + '</button>' : '') + '<button class="btn ghost" id="new">New round</button></div></div>' +
      (both.length > 1 ? '<h2 class="day">All ' + both.length + ' matches</h2><div class="grid">' + both.map(card).join('') + '</div>' : '');
    loadImages(view);
    if ($('#again')) $('#again').onclick = function () { var o = pool.filter(function (i) { return i.id !== match.winner; }); match.winner = o[Math.random() * o.length | 0].id; showMatches(); };
    if ($('#back')) $('#back').onclick = function () { share('#/r/' + Store.encode({ d: match.deck.map(pack), a: match.picks[0], b: match.picks[1], w: match.winner, n: S.names }), 'We have a match'); };
    $('#new').onclick = function () { match = null; V.match(); };
  }
  function share(hash, text) {
    var url = location.origin + location.pathname + hash;
    function copy() { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied'); }, function () { prompt('Copy this link', url); }); }
    if (navigator.share) navigator.share({ title: 'Date Night', text: text, url: url }).catch(function (e) { if (e.name !== 'AbortError') copy(); }); else copy();
  }
  function fromLink(kind, data) {
    try {
      var o = Store.decode(data);
      var deck = o.d.map(function (x) {
        if (typeof x === 'string') return window.CATALOG.filter(function (i) { return i.id === x; })[0];
        x.vibes = Array.isArray(x.vibes) ? x.vibes.filter(function (v) { return VIBES.indexOf(v) > -1; }) : [];
        ['low', 'high', 'lat', 'lon', 'rating'].forEach(function (k) { if (x[k] != null) x[k] = +x[k] || 0; }); x.id = String(x.id); x.desc = x.desc || ''; if (!Array.isArray(x.hours)) delete x.hours; delete x.reviews; return x;
      }).filter(Boolean).map(reg);
      if (!deck.length) throw new Error();
      if (Array.isArray(o.n)) S.names = o.n.slice(0, 2).map(String);
      startMatch(deck, { remote: true, turn: 1, picks: [o.a || [], kind === 'r' ? o.b || [] : []], done: kind === 'r', winner: o.w });
    } catch (e) { toast('That link could not be read'); }
    history.replaceState(null, '', '#/match'); route();
  }

  /* ---------- saved + history ---------- */
  V.saved = function () {
    var saved = Object.keys(S.saved).map(function (k) { return S.saved[k]; });
    var hist = S.history.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var spent = hist.reduce(function (s, h) { return s + (+h.cost || 0); }, 0);
    view.innerHTML = '<h1>Our list</h1><p class="lede">What you want to do, and what you have done.</p><div class="stats"><div><b>' + saved.length + '</b><span class="meta">Saved</span></div><div><b>' + hist.length + '</b><span class="meta">Dates done</span></div><div><b>$' + Math.round(spent) + '</b><span class="meta">Logged spend</span></div></div>' +
      '<h2 class="day">Want to do</h2>' + (saved.length ? '<div class="grid">' + saved.map(card).join('') + '</div>' : '<div class="empty">Save an idea and it lands here.</div>') +
      '<h2 class="day">Done</h2>' + (hist.length ? '<div class="stack" style="margin-top:14px">' + hist.map(function (h) {
        var r = [h.r1 ? S.names[0] + ' ' + h.r1 + '/5' : '', h.r2 ? S.names[1] + ' ' + h.r2 + '/5' : '', h.again === 'yes' ? 'Would do again' : h.again === 'no' ? 'Once was enough' : h.again === 'maybe' ? 'Maybe again' : ''].filter(Boolean).join(', ');
        return '<button class="panel" style="text-align:left" data-log="' + esc(h.id) + '"><h3>' + esc(h.item.title) + '</h3><div class="meta">' + esc(niceDate(h.date)) + (r ? '. ' + esc(r) : '') + (h.cost ? '. $' + esc(h.cost) : '') + '</div>' + (h.notes ? '<p style="margin-top:6px">' + esc(h.notes) + '</p>' : '') + '</button>';
      }).join('') + '</div>' : '<div class="empty">Open any idea and choose "We did this".</div>');
    loadImages(view);
    $$('[data-log]').forEach(function (b) { b.onclick = function () { var h = S.history.filter(function (x) { return x.id === b.dataset.log; })[0]; logForm(h.item, h); }; });
  };
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';
  function logForm(item, h) {
    var d = Object.assign({ date: today, r1: 0, r2: 0, again: '', notes: '', cost: '' }, h || {});
    function stars(k, name) { return '<div class="row between"><span>' + esc(name) + '</span><span class="stars" data-k="' + k + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="' + (n <= d[k] ? 'on' : '') + '" data-n="' + n + '" aria-label="' + n + ' stars">' + STAR + '</button>'; }).join('') + '</span></div>'; }
    show('<div class="pad"><h2 style="padding-right:44px">' + esc(item.title) + '</h2>' + stars('r1', S.names[0]) + stars('r2', S.names[1]) +
      '<div><span class="eyebrow">Would we do it again?</span>' + chips(['yes', 'maybe', 'no'], [d.again], 'data-again') + '</div>' +
      '<div class="row"><label class="field"><span class="eyebrow">Date</span><input type="date" id="ld" value="' + esc(d.date) + '"></label><label class="field"><span class="eyebrow">What it cost</span><input type="number" id="lc" inputmode="decimal" value="' + esc(d.cost) + '"></label></div>' +
      '<label class="field"><span class="eyebrow">Notes</span><textarea id="ln" rows="3">' + esc(d.notes) + '</textarea></label><button class="btn primary" id="ls">Save</button>' + (h ? '<button class="btn ghost" id="lx">Delete this entry</button>' : '') + '</div>');
    $$('.stars', sheet).forEach(function (s) { $$('button', s).forEach(function (b) { b.onclick = function () { d[s.dataset.k] = +b.dataset.n; $$('button', s).forEach(function (x) { x.classList.toggle('on', +x.dataset.n <= +b.dataset.n); }); }; }); });
    $$('[data-again]', sheet).forEach(function (b) { b.onclick = function () { d.again = b.dataset.again; $$('[data-again]', sheet).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
    $('#ls').onclick = function () { d.date = $('#ld').value || today; d.cost = $('#lc').value; d.notes = $('#ln').value.trim(); d.item = h ? h.item : Store.slim(item); d.id = d.id || 'h' + Date.now();
      S.history = S.history.filter(function (x) { return x.id !== d.id; }).concat(d); delete S.saved[item.id]; Store.save(); sheet.close(); toast('Logged'); route(); };
    if ($('#lx')) $('#lx').onclick = function () { if (!confirm('Delete this entry?')) return; S.history = S.history.filter(function (x) { return x.id !== h.id; }); Store.save(); sheet.close(); route(); };
  }

  /* ---------- detail ---------- */
  function show(html) { sheet.innerHTML = '<button class="close" aria-label="Close">&times;</button>' + html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; $('.close', sheet).onclick = function () { sheet.close(); }; }
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  function open(i) {
    var q = encodeURIComponent((i.venue && !/your|local|around/i.test(i.venue) ? i.venue : i.title) + ' ' + (i.atHome || i.anywhere ? S.home.name : i.town));
    var site = safeUrl(i.url), saved = !!S.saved[i.id];
    var status = i.source === 'ai' ? (i.linkSeen ? 'Found by AI search. Confirm details at the link.' : 'Found by AI search. The link was not in the search results, so verify it.') : i.source === 'idea' ? (i.verified ? 'Venue and price checked December 2026. Confirm before you go.' : 'Idea with an estimated price.') : 'From a live listing. Confirm before you go.';
    show(media(i, '') + '<div class="pad"><h2>' + esc(i.title) + '</h2>' + (i.desc ? '<p>' + esc(i.desc) + '</p>' : '') + '<dl class="facts">' +
      '<dt>Cost</dt><dd>' + priceText(i) + (i.note ? '<div class="meta">' + esc(i.note) + '</div>' : '') + '</dd>' + (i.date ? '<dt>When</dt><dd>' + esc(niceDate(i.date) + (i.time ? ', ' + niceTime(i.time) : ', time on listing')) + '</dd>' : '') +
      '<dt>Where</dt><dd>' + esc([i.venue, i.atHome || i.anywhere ? '' : where(i)].filter(Boolean).join(', ')) + '</dd>' + (i.rating ? '<dt>Rating</dt><dd>' + i.rating.toFixed(1) + ' from ' + (+i.ratingCount || 0) + ' Google reviews</dd>' : '') +
      (i.openNow != null ? '<dt>Right now</dt><dd>' + (i.openNow ? 'Open' : 'Closed') + '</dd>' : '') + (i.hours ? '<dt>Hours</dt><dd>' + i.hours.map(esc).join('<br>') + '</dd>' : '') + '<dt>Vibe</dt><dd>' + esc((i.vibes || []).join(', ')) + '</dd></dl>' +
      (i.reviewNote ? '<p class="review">' + esc(i.reviewNote) + '</p>' : '') + (i.reviews || []).map(function (r) { return '<div class="review"><strong>' + esc(r.by) + '</strong> <span class="meta">' + (+r.stars) + '/5, ' + esc(r.when) + '</span><p>' + esc(r.text) + '</p></div>'; }).join('') +
      '<div class="row">' + (site ? '<a class="btn primary" href="' + esc(site) + '" target="_blank" rel="noopener">' + (i.date ? 'Event page' : 'Website') + '</a>' : !i.atHome ? '<a class="btn primary" href="https://www.google.com/search?q=' + q + '" target="_blank" rel="noopener">Search the web</a>' : '') +
      (!i.atHome ? '<a class="btn" href="https://www.google.com/maps/search/?api=1&query=' + q + '" target="_blank" rel="noopener">Map and reviews</a>' : '') + '</div>' +
      '<div class="row"><button class="btn" id="sv">' + (saved ? 'Remove from saved' : 'Save') + '</button><button class="btn" id="did">We did this</button><button class="btn ghost" id="sh">Share</button>' + (i.date ? '<button class="btn ghost" id="cal">Add to calendar</button>' : '') + '</div>' +
      '<p class="meta">' + status + (i.photoBy ? ' Photo: ' + esc(i.photoBy) + ', via Google.' : i.wiki ? ' Photo is representative, from Wikipedia.' : '') + '</p></div>');
    loadImages(sheet);
    $('#sv').onclick = function () { if (S.saved[i.id]) delete S.saved[i.id]; else S.saved[i.id] = Store.slim(i); Store.save(); toast(S.saved[i.id] ? 'Saved' : 'Removed'); sheet.close(); if (location.hash === '#/saved') V.saved(); };
    $('#did').onclick = function () { logForm(i); };
    $('#sh').onclick = function () { var t = i.title + (i.date ? ', ' + niceDate(i.date) : '') + '. ' + priceText(i) + '. ' + site; if (navigator.share) navigator.share({ title: i.title, text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Copied'); }); };
    if ($('#cal')) $('#cal').onclick = function () {
      var d = i.date.replace(/-/g, ''), when = i.time ? 'DTSTART:' + d + 'T' + i.time.replace(':', '') + '00' : 'DTSTART;VALUE=DATE:' + d;
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DateNight//EN', 'BEGIN:VEVENT', 'UID:' + i.id + '@datenight', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), when, 'SUMMARY:' + i.title.replace(/[,;]/g, ' '), 'LOCATION:' + String(i.venue || '').replace(/[,;]/g, ' '), 'URL:' + site, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'date-night.ics'; a.click();
    };
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-open]'); if (b) { var i = lookup(b.dataset.open); if (i) open(i); } });

  /* ---------- profile ---------- */
  V.profile = function () {
    var t = Store.taste(), top = VIBES.filter(function (v) { return t[v] > 0; }).sort(function (a, b) { return t[b] - t[a]; }), max = t[top[0]] || 1;
    var fav = S.history.filter(function (h) { return h.again === 'yes'; });
    function field(label, id, val, type, ph) { return '<label class="field"><span class="eyebrow">' + label + '</span><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '" placeholder="' + (ph || '') + '" autocomplete="off"></label>'; }
    view.innerHTML = '<h1>' + esc(S.names[0]) + ' &amp; ' + esc(S.names[1]) + '</h1><p class="lede">' + (top.length ? 'Lately you lean ' + esc(top.slice(0, 3).join(', ')) + '.' : 'Swipe, save and rate to build your taste profile.') + '</p>' +
      '<div class="panel stack"><span class="eyebrow">Taste profile</span>' + (top.length ? top.slice(0, 8).map(function (v) { return '<div class="bar"><span>' + v + '</span><div><i style="width:' + Math.round(t[v] / max * 100) + '%"></i></div></div>'; }).join('') : '<p class="meta">Nothing yet.</p>') + '</div>' +
      (fav.length ? '<h2 class="day">Worth repeating</h2><div class="grid">' + fav.map(function (h) { return card(h.item); }).join('') + '</div>' : '') +
      '<div class="panel stack day"><span class="eyebrow">About us</span><div class="row">' + field('Partner one', 'n0', S.names[0]) + field('Partner two', 'n1', S.names[1]) + '</div><div class="row">' + field('Home town', 'home', S.home.name) + '<label class="field"><span class="eyebrow">Theme</span><select id="th"><option value="dark">Evening</option><option value="light">Daylight</option></select></label></div><button class="btn primary" id="sp">Save</button></div>' +
      '<details class="panel day"><summary>Live data keys</summary><div class="stack"><p class="meta">All optional. Keys stay on this device and are left out of backups.</p>' +
      field('Ticketmaster (free)', 'k1', S.keys.ticketmasterKey || '', 'password') + '<p class="meta"><a href="https://developer.ticketmaster.com/" target="_blank" rel="noopener">Get a key</a>. Adds concerts, sports and theatre.</p>' +
      field('Google Places', 'k2', S.keys.googlePlacesKey || '', 'password') + '<p class="meta"><a href="https://console.cloud.google.com/google/maps-apis" target="_blank" rel="noopener">Get a key</a>. Adds ratings, reviews, photos and hours. Needs billing on; restrict it to this site and set a quota cap.</p>' +
      field('Anthropic (AI web search)', 'k3', S.keys.anthropic || '', 'password') + '<p class="meta"><a href="https://platform.claude.com/" target="_blank" rel="noopener">Get a key</a>. Paid per search: usually cents. Set a spend limit.</p><label class="field"><span class="eyebrow">AI model</span><select id="md"><option value="claude-haiku-5-5">Haiku 5.5 (cheaper)</option><option value="claude-sonnet-5-6">Sonnet 5.6 (more thorough)</option></select></label><button class="btn primary" id="sk">Save keys</button></div></details>' +
      '<div class="panel stack day"><span class="eyebrow">Backup and sync</span><p class="meta">Saved ideas and history live on this device. Export here and import on the other phone to copy them over.</p><div class="row"><button class="btn" id="ex">Export</button><label class="btn">Import<input type="file" id="im" accept="application/json" hidden></label></div></div>';
    $('#th').value = S.theme; $('#md').value = S.model; loadImages(view);
    $('#th').onchange = function () { S.theme = this.value; Store.save(); theme(); };
    $('#sp').onclick = function () {
      S.names = [$('#n0').value.trim() || 'Partner one', $('#n1').value.trim() || 'Partner two']; Store.save();
      var h = $('#home').value.trim();
      if (!h || h === S.home.name) { toast('Saved'); return V.profile(); }
      Live.geocode(h).then(function (x) { S.home = x; Store.save(); toast('Home set to ' + x.name); loadLive(); V.profile(); }).catch(function (e) { toast(e.message); });
    };
    $('#sk').onclick = function () { S.keys = { ticketmasterKey: $('#k1').value.trim(), googlePlacesKey: $('#k2').value.trim(), anthropic: $('#k3').value.trim() }; S.model = $('#md').value; Store.save(); toast('Keys saved'); loadLive(); };
    $('#ex').onclick = function () { var o = Object.assign({}, S); delete o.keys; delete o.imgCache; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'date-night-backup.json'; a.click(); };
    $('#im').onchange = function () {
      var file = this.files[0]; if (!file) return;
      file.text().then(function (txt) {
        var o = JSON.parse(txt); if (!Array.isArray(o.history) || typeof o.saved !== 'object') throw new Error();
        var ids = {}; S.history.forEach(function (h) { ids[h.id] = 1; });
        o.history = S.history.concat(o.history.filter(function (h) { return h && h.item && !ids[h.id]; })); o.saved = Object.assign({}, o.saved, S.saved); o.likes = Object.assign({}, o.likes, S.likes);
        delete o.keys; delete o.imgCache; Store.replace(o); theme(); toast('Imported'); V.profile();
      }).catch(function () { toast('That file is not a Date Night backup'); });
    };
  };

  /* ---------- shell ---------- */
  var TABS = [['discover','Discover','<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'], ['events','Events','<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
    ['match','Match','<path d="M12 20s-8-4.6-8-10.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15.400 12 20 12 20z"/>'], ['saved','Our list','<path d="M6 4h12v17l-6-4-6 4z"/>'], ['profile','Profile','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4.500-6 8-6s7 1.500 8 6"/>']];
  function theme() { document.documentElement.dataset.theme = S.theme; $('meta[name=theme-color]').content = S.theme === 'light' ? '#f7f2ec' : '#141013'; }
  function weatherLine() { var w = dayWeather(); $('#wx').textContent = S.home.name.split(',')[0] + (w ? ': ' + w.label + ', ' + w.hi + '\u00b0 / ' + w.lo + '\u00b0' : ''); }
  function current() { var h = location.hash.slice(2); return V[h] ? h : 'discover'; }
  function route() {
    var m = location.hash.match(/^#\/([mr])\/(.+)$/); if (m) return fromLink(m[1], m[2]);
    var v = current(); if (sheet.open) sheet.close();
    $('.tabs').innerHTML = TABS.map(function (t) { return '<a href="#/' + t[0] + '"' + (t[0] === v ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[2] + '</svg>' + t[1] + '</a>'; }).join('');
    V[v](); window.scrollTo(0, 0);
  }
  /* Redraw when fresh data arrives, without interrupting typing or swiping. */
  function refresh() { var v = current(), a = document.activeElement; if ((v === 'events' || v === 'discover') && !sheet.open && !(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) { var y = window.scrollY; V[v](); window.scrollTo(0, y); } }
  var loadedAt = 0;
  function loadLive() {
    loadedAt = Date.now(); eventErrors = [];
    weatherLine();
    Live.weather(S.home).then(function (w) { forecast = w; weatherLine(); refresh(); }).catch(function () {});
    Live.community().then(function (r) { events = r.items.filter(function (e) { return e.date >= today; }); eventsUpdated = r.updated; events.forEach(reg); refresh(); }).catch(function (e) { eventErrors.push(e.message); refresh(); });
    Live.ticketmaster(S.home, S.radius).then(function (r) { ticketed = r.map(reg); refresh(); }).catch(function (e) { eventErrors.push(e.message); refresh(); });
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - loadedAt > 9e5) { var old = today; today = iso(new Date()); if (f.date === old) f.date = today; loadLive(); } });
  theme(); route(); loadLive();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
