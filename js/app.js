(function () {
  'use strict';
  var Store = window.Store, S = Store.state, Live = window.Live, Places = window.Places, VIBES = window.VIBES;
  var view = document.getElementById('view'), sheet = document.getElementById('sheet');
  if (!S.loc) S.loc = S.home;
  if (!S.seenDaily) S.seenDaily = {};
  var forecast = [], events = [], eventsUpdated = '', ticketed = [], nearby = [], marks = [], liveItems = [], liveLabel = '', aiSources = [], match = null, eventErrors = [], nearState = 'loading';
  var today = iso(new Date());
  var f = { budget: S.budget, type: '', vibe: '', q: '', date: today, energy: 0, setting: 'auto', season: false, shown: 18, radius: S.radius, sort: 'best' };
  var evFilter = { when: 'all', free: false }, nearKind = '', nearFree = false, top5 = [], top5Seen = {}, plan = null;
  /* Listings with a known last day, so finished shows never get recommended. */
  var UNTIL = { 'winter-wonder': '2027-01-01', rocknlights: '2027-01-02', 'aurora-lights': '2026-12-27', illumination: '2027-01-02', christkindl: '2026-12-24' };

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function niceDate(d) { return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : ''; }
  function niceTime(t) { if (!t) return ''; var p = t.split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' AM' : ' PM'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function miles(i) { if (i.atHome || i.anywhere || i.lat == null) return 0; return Places.dist(S.loc, i); }
  function priceText(i) { if (i.low == null) return 'Check price'; if (i.high === 0) return 'Free'; if (i.low === i.high) return '$' + i.low + ' for two'; return (i.low === 0 ? 'Free to $' : '$' + i.low + ' to $') + i.high; }
  function where(i) { var m = Math.round(miles(i)); return i.atHome ? 'At home' : i.anywhere ? 'Near ' + S.loc.name.split(',')[0] : (i.town || i.venue) + (m > 1 ? ' · ' + m + ' mi' : ''); }
  function hash(s) { var n = 2166136261; for (var k = 0; k < s.length; k++) n = Math.imul(n ^ s.charCodeAt(k), 16777619); return n >>> 0; }

  /* ---------- pictures: saved photo, then Wikipedia, then drawn artwork underneath ---------- */
  var HUES = { romantic:[345,20], cozy:[22,38], adventure:[196,24], thrill:[268,8], foodie:[16,42], creative:[290,330], active:[165,200], nature:[135,85], culture:[220,265], nightlife:[255,315], playful:[35,190], calm:[195,230], nostalgic:[25,210], splurge:[42,345] };
  var ICONS = { romantic:'<path d="M12 20s-8-4.6-8-10.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15.4 12 20 12 20z"/>', cozy:'<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"/>',
    adventure:'<path d="M3 19l6-11 4 7 3-4 5 8z"/>', thrill:'<path d="M13 3L5 14h6l-1 7 9-12h-6z"/>', foodie:'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
    creative:'<path d="M14 4l6 6L9 21H3v-6zM12 6l6 6"/>', active:'<circle cx="14" cy="5" r="2"/><path d="M6 12l4-4 4 3-3 4 3 6M14 11l4 2M11 15l-5 5"/>', nature:'<path d="M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4"/>',
    culture:'<path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>', nightlife:'<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    playful:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 15h.01M12 12h.01"/>', calm:'<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
    nostalgic:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>', splurge:'<path d="M6 4h12l3 5-9 11L3 9zM3 9h18"/>' };
  function art(i) {
    var v = (i.vibes || [])[0] || 'romantic', h = HUES[v] || HUES.romantic, n = hash(String(i.id)), g = 'g' + n;
    return '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h[0] + ',42%,34%)"/><stop offset="1" stop-color="hsl(' + h[1] + ',45%,16%)"/></linearGradient></defs>' +
      '<rect width="320" height="200" fill="url(#' + g + ')"/><circle cx="' + (40 + n % 240) + '" cy="' + (20 + (n >> 8) % 60) + '" r="' + (60 + n % 50) + '" fill="hsl(' + h[1] + ',70%,70%)" fill-opacity=".14"/><circle cx="' + (30 + (n >> 5) % 260) + '" cy="' + (140 + (n >> 11) % 60) + '" r="' + (50 + (n >> 3) % 60) + '" fill="#fff" fill-opacity=".05"/>' +
      '<g transform="translate(118 56) scale(3.5)" fill="none" stroke="hsl(' + h[1] + ',70%,86%)" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[v] || ICONS.romantic) + '</g></svg>';
  }
  function media(i, tag, extra) {
    return '<div class="art ' + (extra || '') + '">' + art(i) + '<img alt="" decoding="async" referrerpolicy="no-referrer" data-pid="' + esc(i.id) + '">' + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + '</div>';
  }
  function fill(img) {
    var i = lookup(img.dataset.pid); if (!i) return;
    var tries = 0;
    (function load() {
      window.Photos.resolve(i).then(function (p) {
        if (!p) return img.remove();
        img.onload = function () {
          img.classList.add('on');
          var box = img.parentNode;
          if (p.example && box && !box.classList.contains('thumb') && !box.querySelector('.eg')) box.insertAdjacentHTML('beforeend', '<span class="eg">Example photo</span>');
          var credit = sheet.querySelector('[data-credit="' + i.id + '"]');
          if (credit && p.by) credit.textContent = ' Photo: ' + p.by + (p.from ? ', via ' + p.from : '') + (p.example ? '. An example, not this venue.' : '.');
        };
        img.onerror = function () { window.Photos.broken(i.id, p.src); if (tries++ < 2) load(); else img.remove(); };
        img.src = p.src;
      });
    })();
  }
  var seer = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seer.unobserve(e.target); fill(e.target); } }); }, { rootMargin: '300px' }) : null;
  function loadImages(root) { $$('img[data-pid]', root).forEach(function (img) { if (seer) seer.observe(img); else fill(img); }); }

  var registry = {};
  function reg(i) { registry[i.id] = i; return i; }
  function lookup(id) { return registry[id] || window.CATALOG.filter(function (i) { return i.id === id; })[0] || (S.saved[id]) || (S.history.filter(function (h) { return h.item.id === id; })[0] || {}).item; }
  function heart(i) { return '<span class="heart' + (S.saved[i.id] ? ' on' : '') + '" role="button" tabindex="0" data-heart="' + esc(i.id) + '" aria-label="Save"><svg viewBox="0 0 24 24">' + ICONS.romantic + '</svg></span>'; }
  function badge(i) { return i.theme ? 'Theme night' : i.date ? niceDate(i.date) + (i.time ? ', ' + niceTime(i.time) : '') : (i.rating ? i.rating.toFixed(1) + ' on Google' : ''); }
  function card(i) {
    reg(i);
    return '<div class="card" data-open="' + esc(i.id) + '" role="button" tabindex="0">' + media(i, badge(i)) + heart(i) + '<div class="body"><h3>' + esc(i.title) + '</h3><div class="meta">' + esc(where(i)) + '</div><div class="price' + (i.high === 0 ? ' free' : '') + '">' + priceText(i) + '</div></div></div>';
  }
  function rowCard(i, n, label) {
    reg(i);
    return '<div class="line" data-open="' + esc(i.id) + '" role="button" tabindex="0">' + media(i, '', 'thumb') + '<div class="grow">' + (label ? '<span class="eyebrow">' + label + '</span>' : '') + '<h3>' + (n ? '<i>' + n + '</i>' : '') + esc(i.title) + '</h3><div class="meta">' + esc(where(i)) + ' · <b class="' + (i.high === 0 ? 'free' : '') + '">' + priceText(i) + '</b></div></div>' + heart(i) + '</div>';
  }

  /* ---------- ranking ---------- */
  function dayWeather() { return forecast.filter(function (w) { return w.date === f.date; })[0]; }
  function fit(i, taste) {
    var s = 0; (i.vibes || []).forEach(function (v) { s += Math.max(-4, Math.min(6, taste[v] || 0)) * 0.25; });
    return s;
  }
  var SYN = { romantic:'romance anniversary intimate', adventure:'adventurous outdoors explore', thrill:'crazy wild adrenaline extreme', foodie:'food dinner eat restaurant drinks', creative:'art craft make class', active:'sporty exercise move', nature:'outside hike park', culture:'museum history learn show', nightlife:'night out music bar comedy', playful:'fun games silly competitive', calm:'relax quiet chill', cozy:'warm stay in snug', nostalgic:'retro throwback', splurge:'fancy upscale special' };
  function textScore(i, q) {
    if (!q) return 0;
    var words = q.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !/^(date|night|something|the|and|for|with|want)$/.test(w); });
    if (!words.length) return 0;
    words = words.map(function (w) { return w.length > 6 ? w.replace(/ing$/, '') : w; });
    var title = (i.title + ' ' + (i.wiki || '')).toLowerCase(), body = (i.venue + ' ' + i.desc + ' ' + i.town + (i.theme ? ' theme themed dress up costume' : '') + (i.unique ? ' unique different unusual' : '') + (i.high === 0 ? ' free' : '') + (i.atHome ? ' at home' : '')).toLowerCase();
    var vibe = (i.vibes || []).map(function (v) { return v + ' ' + (SYN[v] || ''); }).join(' ');
    var total = words.reduce(function (s, w) { return s + (title.indexOf(w) > -1 ? 30 : body.indexOf(w) > -1 ? 15 : vibe.indexOf(w) > -1 ? 6 : 0); }, 0);
    return total || -1;
  }
  function pool() { return window.CATALOG.concat(events.filter(function (e) { return e.date === f.date; }), ticketed.filter(function (e) { return e.date === f.date; }), nearby); }
  function allowed(i, o) {
    var month = +o.date.slice(5, 7);
    if (i.low != null && i.low > o.budget) return false;
    if (o.budget === 0 && i.high !== 0) return false;
    if (miles(i) > o.radius) return false;
    if (!o.season && i.months && i.months.indexOf(month) < 0) return false;
    if (UNTIL[i.id] && o.date > UNTIL[i.id]) return false;
    return !S.history.some(function (h) { return h.item.id === i.id && h.again === 'no'; });
  }
  function results() {
    var taste = Store.taste(), w = dayWeather(), q = f.q.trim();
    var list = pool().map(function (i) {
      if (!allowed(i, f)) return null;
      if (f.vibe && (i.vibes || []).indexOf(f.vibe) < 0) return null;
      if (f.energy && i.energy !== f.energy) return null;
      if ((f.type === 'theme' && !i.theme) || (f.type === 'unique' && !i.unique) || (f.type === 'free' && i.high !== 0)) return null;
      if ((f.setting === 'in' && i.setting === 'out') || (f.setting === 'out' && i.setting === 'in')) return null;
      var ts = textScore(i, q); if (ts < 0) return null;
      var s = fit(i, taste) + ts + (i.date ? 3 : 0) + (i.verified ? 1.5 : 0) + (i.unique ? 1.5 : 0) - miles(i) / (ts ? 100 : 25) + (i.low == null ? -1 : 0) + (f.vibe && i.vibes[0] === f.vibe ? 3 : 0);
      if (f.setting === 'auto' && w && w.bad && i.setting === 'out') s -= 8;
      return { i: i, s: s + (hash(i.id + f.date) % 1000) / 250 };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.i; });
    if (f.sort === 'price') list.sort(function (a, b) { return (a.high == null ? 1e9 : a.high) - (b.high == null ? 1e9 : b.high); });
    if (f.sort === 'near') list.sort(function (a, b) { return miles(a) - miles(b); });
    return list;
  }
  /* Five ideas drawn at random from the best matches; each shuffle avoids ones already shown. */
  function shuffle5() {
    var best = results().slice(0, 40), fresh = best.filter(function (i) { return !top5Seen[i.id]; });
    if (fresh.length < 5) { top5Seen = {}; fresh = best; }
    var mixed = fresh.map(function (i) { return [Math.random(), i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    var odd = mixed.filter(function (i) { return i.unique; }).slice(0, 2);
    top5 = odd.concat(mixed.filter(function (i) { return odd.indexOf(i) < 0; })).slice(0, 5);
    top5.forEach(function (i) { top5Seen[i.id] = 1; });
  }
  /* The same pick all day for a given town; a new one tomorrow. */
  function daily() {
    var key = today + '|' + S.loc.name + '|' + S.budget, c = S.seenDaily[key];
    if (c) { var hit = lookup(c); if (hit) return hit; }
    var w = forecast.filter(function (x) { return x.date === today; })[0];
    var recent = Object.keys(S.seenDaily).map(function (k) { return S.seenDaily[k]; }).slice(-30);
    var list = window.CATALOG.filter(function (i) { return allowed(i, { date: today, budget: S.budget, radius: S.radius, season: false }) && !(w && w.bad && i.setting === 'out') && recent.indexOf(i.id) < 0; });
    if (!list.length) list = window.CATALOG;
    var odd = list.filter(function (i) { return i.unique; });
    if (odd.length && hash(key) % 3) list = odd;
    var pick = list.slice().sort(function (a, b) { return hash(a.id + key) - hash(b.id + key); })[0];
    if (w) { S.seenDaily[key] = pick.id; var keys = Object.keys(S.seenDaily); if (keys.length > 45) delete S.seenDaily[keys[0]]; Store.save(); }
    return pick;
  }
  /* Dinner, something to do, something sweet, inside one budget. */
  var SWEET = /dessert|ice cream|gelato|custard|cocoa|donut|bakery|affogato|chocolate|churro|s'more|fondue/i;
  function buildNight() {
    var o = { date: today, budget: S.budget, radius: S.radius, season: false };
    var all = window.CATALOG.filter(function (i) { return allowed(i, o) && i.low != null && !i.date; });
    var out = Math.random() < 0.7;
    all = all.filter(function (i) { return out ? !i.atHome : (i.atHome || i.anywhere); });
    function draw(test, left) { var l = all.filter(function (i) { return test(i) && i.low <= left; }); return l[Math.random() * l.length | 0]; }
    var sweet = function (i) { return SWEET.test(i.title); }, food = function (i) { return i.vibes[0] === 'foodie' && !sweet(i); }, act = function (i) { return i.vibes[0] !== 'foodie' && !sweet(i) && i.high <= S.budget && !/overnight|weekend|getaway|staycation|sleep/i.test(i.title); };
    var a = draw(act, S.budget * 0.6), left = S.budget - (a ? a.low : 0), b = draw(food, left * 0.8); left -= b ? b.low : 0; var c = draw(sweet, left);
    plan = [['Do', a], ['Eat', b], ['Finish', c]].filter(function (x) { return x[1]; });
  }

  /* ---------- shared pieces ---------- */
  function select(id, label, opts, val) {
    return '<label class="pill"><span class="sr">' + label + '</span><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
  }
  function dateOpts() {
    var out = [];
    for (var k = 0; k < 14; k++) { var d = new Date(); d.setDate(d.getDate() + k); out.push([iso(d), k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : niceDate(iso(d))]); }
    return out;
  }
  function budgetOpts() {
    var base = [0, 20, 40, 60, 100, 150, 250, 400, 1000]; if (base.indexOf(f.budget) < 0) base.push(f.budget);
    return base.sort(function (a, b) { return a - b; }).map(function (b) { return [b, b === 0 ? 'Free only' : b >= 1000 ? 'Any budget' : 'Up to $' + b]; });
  }
  function filters(full) {
    var h = (full ? select('s-t', 'Type', [['', 'All ideas'], ['free', 'Free'], ['theme', 'Theme nights'], ['unique', 'Something different']], f.type) : '') + select('s-v', 'Mood', [['', 'Any mood']].concat(VIBES.map(function (v) { return [v, cap(v)]; })), f.vibe) +
      select('s-b', 'Budget', budgetOpts(), f.budget) + select('s-d', 'When', dateOpts(), f.date);
    if (full) h += select('s-s', 'Setting', [['auto', 'Weather smart'], ['both', 'In or out'], ['in', 'Indoors'], ['out', 'Outdoors']], f.setting) +
      select('s-e', 'Energy', [[0, 'Any energy'], [1, 'Low key'], [2, 'Some movement'], [3, 'Bring it on']], f.energy) +
      select('s-r', 'Distance', [5, 15, 30, 75, 200].map(function (m) { return [m, 'Within ' + m + ' mi']; }), f.radius) +
      select('s-o', 'Sort', [['best', 'Best match'], ['price', 'Cheapest'], ['near', 'Closest']], f.sort) +
      select('s-y', 'Season', [[0, 'In season'], [1, 'All year']], +f.season);
    return '<div class="rail filters">' + h + '</div>';
  }
  function bind(after) {
    var map = { 's-t': function (v) { f.type = v; }, 's-v': function (v) { f.vibe = v; }, 's-b': function (v) { f.budget = +v; S.budget = f.budget; }, 's-d': function (v) { f.date = v; weatherLine(); }, 's-s': function (v) { f.setting = v; },
      's-e': function (v) { f.energy = +v; }, 's-r': function (v) { f.radius = +v; S.radius = f.radius; loadAround(); }, 's-o': function (v) { f.sort = v; }, 's-y': function (v) { f.season = !!+v; } };
    Object.keys(map).forEach(function (id) { var el = $('#' + id); if (el) el.onchange = function () { map[id](this.value); Store.save(); f.shown = 18; top5 = []; top5Seen = {}; after(); }; });
  }

  /* A sideways shelf of ideas, reshuffled once a day. */
  function shelf(title, type, test) {
    var list = window.CATALOG.filter(function (i) { return test(i) && allowed(i, { date: today, budget: S.budget, radius: S.radius, season: false }); })
      .sort(function (a, b) { return hash(a.id + today) - hash(b.id + today); }).slice(0, 10);
    return list.length ? '<div class="head"><h2>' + title + '</h2><a class="btn small" href="#/explore" data-preset="' + type + '">See all</a></div><div class="rail cards">' + list.map(card).join('') + '</div>' : '';
  }

  /* ---------- views ---------- */
  var V = {};
  V.home = function () {
    var d = reg(daily()), w = forecast.filter(function (x) { return x.date === today; })[0];
    var hr = new Date().getHours();
    view.innerHTML = '<h1>' + (hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening') + '</h1><p class="lede">' + (w ? esc(w.label) + ', ' + w.hi + '° today in ' : 'Ideas for ') + esc(S.loc.name) + '</p>' +
      '<div class="hero" data-open="' + esc(d.id) + '" role="button" tabindex="0">' + media(d, '') + heart(d) + '<div class="over"><span class="eyebrow">Today\'s date</span><h2>' + esc(d.title) + '</h2><p>' + esc(where(d)) + ' · ' + priceText(d) + '</p></div></div>' +
      '<div class="quick"><a href="#/explore" data-preset="free">Free tonight</a><a href="#/explore" data-preset="theme">Theme nights</a><a href="#/nearby">Near me</a><a href="#/match">Swipe together</a></div>' +
      shelf('Dress up for it', 'theme', function (i) { return i.theme; }) + shelf('Free and different', 'free', function (i) { return i.unique && i.high === 0; }) +
      '<div class="head"><h2>Top 5 for you</h2><button class="btn small primary" id="shuf">Shuffle</button></div>' + filters(false) + '<div id="top5" class="list"></div>' +
      '<div class="head"><h2>Plan a whole night</h2><button class="btn small" id="mk">' + (plan ? 'Another' : 'Build one') + '</button></div><div id="plan" class="list"></div>';
    function paint5() {
      if (!top5.length) shuffle5();
      $('#top5').innerHTML = top5.length ? top5.map(function (i, n) { return rowCard(i, n + 1); }).join('') : '<div class="empty">Nothing fits. Try a bigger budget or another mood.</div>';
      loadImages($('#top5'));
    }
    function paintPlan() {
      var total = (plan || []).reduce(function (s, x) { return [s[0] + x[1].low, s[1] + x[1].high]; }, [0, 0]);
      $('#plan').innerHTML = plan ? plan.map(function (x) { return rowCard(x[1], 0, x[0]); }).join('') + '<p class="meta total">Estimated total: $' + total[0] + ' to $' + total[1] + ' for two</p>' : '<p class="meta">One activity, one meal and something sweet, aimed at your budget.</p>';
      loadImages($('#plan'));
    }
    $('#shuf').onclick = function () { shuffle5(); paint5(); };
    $('#mk').onclick = function () { buildNight(); this.textContent = 'Another'; paintPlan(); };
    $$('[data-preset]').forEach(function (b) { b.onclick = function () { f.q = ''; f.vibe = ''; f.setting = 'auto'; f.date = today; f.shown = 18; f.type = b.dataset.preset; f.budget = S.budget; }; });
    bind(V.home); paint5(); paintPlan(); loadImages(view);
  };

  V.explore = function () {
    view.innerHTML = '<h1>Explore</h1><input id="q" type="search" placeholder="Try sushi, skydiving, live music" value="' + esc(f.q) + '" aria-label="Search ideas">' + filters(true) +
      '<div class="head"><h2 id="count"></h2><button class="btn small" id="surprise">Surprise us</button></div><div id="res"></div>' +
      '<details class="panel"><summary>Search the live web</summary><div class="stack"><div class="rail"><button class="btn small" data-live="ai">AI web search</button><button class="btn small" data-live="google">Google places and reviews</button></div><div id="live-msg" class="meta">Uses your search words, budget and location. Needs a key from the Us tab.</div></div></details><div id="live"></div>';
    function paint() {
      var r = results();
      $('#count').textContent = r.length + (r.length === 1 ? ' idea' : ' ideas');
      $('#res').innerHTML = r.length ? '<div class="grid">' + r.slice(0, f.shown).map(card).join('') + '</div>' + (r.length > f.shown ? '<p class="center"><button class="btn" id="more">Show more</button></p>' : '') : '<div class="empty">Nothing fits all of that. Raise the budget or distance.</div>';
      loadImages($('#res'));
      if ($('#more')) $('#more').onclick = function () { f.shown += 18; paint(); };
    }
    function paintLive() {
      var list = liveItems.filter(function (i) { return i.low == null || i.low <= f.budget; });
      $('#live').innerHTML = liveLabel ? '<div class="head"><h2>' + esc(liveLabel) + '</h2></div>' + (list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : '<div class="empty">No live results within that budget.</div>') +
        (aiSources.length ? '<details class="panel"><summary>Pages searched</summary>' + aiSources.filter(function (s) { return safeUrl(s.url); }).map(function (s) { return '<p class="meta"><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></p>'; }).join('') + '</details>' : '') +
        (list.length && list[0].source === 'google' ? '<p class="meta">Place data from Google.</p>' : '') : '';
      loadImages($('#live'));
    }
    $('#q').oninput = function () { f.q = this.value; f.shown = 18; top5 = []; paint(); };
    $('#surprise').onclick = function () { var r = results().slice(0, 40); if (r.length) open(reg(r[Math.random() * r.length | 0])); else toast('Nothing matches yet'); };
    $$('[data-live]').forEach(function (b) { b.onclick = function () {
      var kind = b.dataset.live, q = f.q.trim() || (f.vibe ? f.vibe + ' date ideas' : 'date night'), msg = $('#live-msg');
      msg.className = 'meta'; msg.textContent = kind === 'ai' ? 'Searching the web. This can take up to a minute.' : 'Searching.'; b.disabled = true;
      var p = kind === 'google' ? Live.google(q + ' near ' + S.loc.name, S.loc, f.radius) : Live.concierge({ home: S.loc, radius: f.radius, budget: f.budget, date: f.date, query: q });
      p.then(function (res) { aiSources = res.sources || []; liveItems = (res.items || res).map(reg); liveLabel = kind === 'google' ? 'Live places' : 'Found on the web';
        if (document.body.contains(msg)) { msg.textContent = liveItems.length + ' found.'; paintLive(); } })
        .catch(function (e) { msg.className = 'error'; msg.textContent = e.message; }).then(function () { b.disabled = false; });
    }; });
    bind(V.explore); paint(); paintLive();
  };

  V.nearby = function () {
    var ev = events.concat(ticketed).filter(function (e) { return e.date >= today && miles(e) <= S.radius; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    var end = new Date(); end.setDate(end.getDate() + (7 - end.getDay()) % 7); var sunday = iso(end);
    var fri = new Date(end); fri.setDate(fri.getDate() - 2); var friday = iso(fri);
    var list = ev.filter(function (e) { if (evFilter.free && e.high !== 0) return false; if (evFilter.when === 'today') return e.date === today; if (evFilter.when === 'weekend') return e.date >= friday && e.date <= sunday; return true; });
    var kinds = nearby.map(function (i) { return i.kind; }).filter(function (k, n, a) { return a.indexOf(k) === n; }).sort();
    if (nearKind && kinds.indexOf(nearKind) < 0) nearKind = '';
    var places = nearby.filter(function (i) { return (!nearKind || i.kind === nearKind) && (!nearFree || i.high === 0) && miles(i) <= S.radius; });
    /* Mix the kinds, nearest of each first, so the row is not thirty parks. */
    var turn = {}; places = places.map(function (i) { turn[i.kind] = (turn[i.kind] || 0) + 1; return [turn[i.kind], i]; }).sort(function (a, b) { return a[0] - b[0] || miles(a[1]) - miles(b[1]); }).map(function (x) { return x[1]; });
    var town = S.loc.name.split(',')[0], st = (S.loc.name.split(',')[1] || '').trim();
    function look(label, text) { return '<a class="btn small" target="_blank" rel="noopener" href="https://www.google.com/search?q=' + encodeURIComponent(text + ' ' + S.loc.name) + '">' + label + '</a>'; }
    var q = encodeURIComponent('date ideas near ' + S.loc.name);
    view.innerHTML = '<h1>Near ' + esc(S.loc.name.split(',')[0]) + '</h1><p class="lede">Real places and events around you. <button class="link" data-where>Change location</button></p>' +
      '<div class="head"><h2>Places to go</h2></div>' + (kinds.length ? '<div class="rail filters">' + select('nk', 'Kind of place', [['', 'All kinds']].concat(kinds.map(function (k) { return [k, k]; })), nearKind) + select('nf', 'Cost', [[0, 'Any cost'], [1, 'Free only']], +nearFree) + '</div>' : '') +
      (places.length ? '<div class="rail cards">' + places.slice(0, 40).map(card).join('') + '</div><p class="meta">Swipe sideways. Map data from OpenStreetMap contributors.</p>' : '<div class="empty">' + (nearState === 'loading' ? 'Looking around you.' : nearState === 'error' ? 'The map service is busy. <button class="link" id="retry">Try again</button>' : 'No mapped date spots in this radius.') + '</div>') +
      (marks.length ? '<div class="head"><h2>Worth seeing</h2></div><div class="rail cards">' + marks.slice(0, 20).map(card).join('') + '</div><p class="meta">From Wikipedia. Check access and hours before you go.</p>' : '') +
      '<div class="head"><h2>Free and offbeat around ' + esc(town) + '</h2></div><div class="rail">' + look('Free this week', 'free things to do this week') + look('Library events', 'public library events calendar') + look('Park district', 'park district free programs') + look('Hidden gems', 'weird unique hidden gems in') + look('Free concerts', 'free live music tonight') + look('Festivals', 'festivals this month') +
      '<a class="btn small" target="_blank" rel="noopener" href="https://www.atlasobscura.com/search?q=' + encodeURIComponent(town + ' ' + st) + '">Atlas Obscura</a></div>' +
      '<div class="head"><h2>Events</h2></div><div class="rail filters">' + select('ew', 'Which days', [['all', 'All upcoming'], ['today', 'Today'], ['weekend', 'This weekend']], evFilter.when) + select('ef', 'Price', [[0, 'Any price'], [1, 'Free only']], +evFilter.free) + '</div>' +
      eventErrors.map(function (e) { return '<p class="error">' + esc(e) + '</p>'; }).join('') +
      (list.length ? '<div class="list">' + list.slice(0, 40).map(function (e) { return rowCard(e, 0, niceDate(e.date) + (e.time ? ', ' + niceTime(e.time) : '')); }).join('') + '</div>' : '<div class="empty">No calendar events here for that choice.' + (Live.key('ticketmasterKey') ? '' : ' Add a free Ticketmaster key on the Us tab to get concerts, sports and shows in any city.') + '</div>') +
      '<div class="head"><h2>Keep looking</h2></div><div class="rail"><a class="btn small" target="_blank" rel="noopener" href="https://www.google.com/search?q=' + q + '">Google</a><a class="btn small" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + q + '">Maps</a><a class="btn small" target="_blank" rel="noopener" href="https://www.eventbrite.com/d/online/all-events/?q=' + encodeURIComponent(S.loc.name) + '">Eventbrite</a><a class="btn small" target="_blank" rel="noopener" href="https://www.google.com/search?q=' + encodeURIComponent('things to do this weekend ' + S.loc.name) + '">This weekend</a></div>';
    if ($('#nk')) $('#nk').onchange = function () { nearKind = this.value; V.nearby(); };
    if ($('#nf')) $('#nf').onchange = function () { nearFree = !!+this.value; V.nearby(); };
    $('#ew').onchange = function () { evFilter.when = this.value; V.nearby(); };
    $('#ef').onchange = function () { evFilter.free = !!+this.value; V.nearby(); };
    if ($('#retry')) $('#retry').onclick = function () { loadAround(); V.nearby(); };
    loadImages(view);
  };

  /* ---------- location ---------- */
  function setLoc(x) {
    S.loc = x; Store.save(); nearby = []; marks = []; liveItems = []; liveLabel = ''; top5 = []; top5Seen = {}; plan = null;
    loadLive(); route(); toast('Showing ideas near ' + x.name);
  }
  function locationSheet() {
    show('<div class="pad"><h2>Where are you?</h2><button class="btn primary" id="gps">Use my current location</button><form id="lf" class="row nowrap"><input id="lq" placeholder="City, State or ZIP" autocomplete="off" aria-label="City or ZIP"><button class="btn">Go</button></form>' +
      (S.loc.name !== S.home.name ? '<button class="btn ghost" id="lh">Back home to ' + esc(S.home.name) + '</button>' : '') + '<p class="meta" id="lm">Your location stays in this browser. It is sent only to the free map and weather services that answer the search.</p></div>');
    var msg = $('#lm');
    function fail(e) { msg.className = 'error'; msg.textContent = e.message; }
    $('#gps').onclick = function () { msg.className = 'meta'; msg.textContent = 'Finding you.'; Places.gps().then(function (x) { S.follow = true; sheet.close(); setLoc(x); }, fail); };
    $('#lf').onsubmit = function (e) { e.preventDefault(); if (!$('#lq').value.trim()) return; Places.search($('#lq').value).then(function (x) { S.follow = false; sheet.close(); setLoc(x); }, fail); };
    if ($('#lh')) $('#lh').onclick = function () { S.follow = false; sheet.close(); setLoc(S.home); };
  }
  /* ---------- matching ---------- */
  function startMatch(deck, extra) { match = Object.assign({ deck: deck, turn: 0, at: 0, picks: [[], []], remote: false }, extra || {}); }
  function pack(i) { var o = window.CATALOG.indexOf(i) > -1 ? i.id : Store.slim(i); if (o.source === 'google') o = { id: i.id, title: i.title, url: i.url, source: 'google', vibes: i.vibes, low: i.low, high: i.high, energy: 1, setting: 'in', venue: '', town: '' }; return o; }
  function learn(i, liked) { var l = S.likes[i.id] || { v: i.vibes, n: 0 }; l.n = liked ? 1 : -0.35; S.likes[i.id] = l; Store.save(); }
  V.match = function () {
    var n = S.names;
    if (!match) {
      view.innerHTML = '<h1>Match</h1><p class="lede">You each swipe the same cards. Only the ones you both like survive, then one is picked.</p><div class="panel stack"><button class="btn primary" id="quick">Deal 12 cards</button><p class="meta">Uses your budget of $' + f.budget + ' and your Explore filters. Pass one phone back and forth, or send a link so ' + esc(n[1]) + ' swipes on her own.</p></div>';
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
  function ourList() {
    var saved = Object.keys(S.saved).map(function (k) { return S.saved[k]; });
    var hist = S.history.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var spent = hist.reduce(function (s, h) { return s + (+h.cost || 0); }, 0);
    return '<div class="stats"><div><b>' + saved.length + '</b><span class="meta">Saved</span></div><div><b>' + hist.length + '</b><span class="meta">Dates done</span></div><div><b>$' + Math.round(spent) + '</b><span class="meta">Logged spend</span></div></div>' +
      '<h2 class="day">Want to do</h2>' + (saved.length ? '<div class="grid">' + saved.map(card).join('') + '</div>' : '<div class="empty">Save an idea and it lands here.</div>') +
      '<h2 class="day">Done</h2>' + (hist.length ? '<div class="stack" style="margin-top:14px">' + hist.map(function (h) {
        var r = [h.r1 ? S.names[0] + ' ' + h.r1 + '/5' : '', h.r2 ? S.names[1] + ' ' + h.r2 + '/5' : '', h.again === 'yes' ? 'Would do again' : h.again === 'no' ? 'Once was enough' : h.again === 'maybe' ? 'Maybe again' : ''].filter(Boolean).join(', ');
        return '<button class="panel" style="text-align:left" data-log="' + esc(h.id) + '"><h3>' + esc(h.item.title) + '</h3><div class="meta">' + esc(niceDate(h.date)) + (r ? '. ' + esc(r) : '') + (h.cost ? '. $' + esc(h.cost) : '') + '</div>' + (h.notes ? '<p style="margin-top:6px">' + esc(h.notes) + '</p>' : '') + '</button>';
      }).join('') + '</div>' : '<div class="empty">Open any idea and choose "We did this".</div>');
  }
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
    var q = encodeURIComponent(i.source === 'idea' && i.anywhere ? i.venue + ' near ' + S.loc.name : (i.source === 'osm' || i.source === 'wiki' ? i.title + ' ' + (i.town || S.loc.name) : (i.venue || i.title) + ' ' + (i.town || S.loc.name)));
    var site = safeUrl(i.url), saved = !!S.saved[i.id];
    var status = i.source === 'osm' ? 'Listed on OpenStreetMap. Check hours and price with the venue.' : i.source === 'wiki' ? 'Landmark from Wikipedia. Check access and hours.' : i.source === 'ai' ? (i.linkSeen ? 'Found by AI search. Confirm details at the link.' : 'Found by AI search. The link was not in the search results, so verify it.') : i.source === 'idea' ? (i.verified ? 'Venue and price checked December 2026. Confirm before you go.' : 'The price is an estimate.') : 'From a live listing. Confirm before you go.';
    show(media(i, '') + '<div class="pad"><h2>' + esc(i.title) + '</h2>' + (i.desc ? '<p>' + esc(i.desc) + '</p>' : '') + '<dl class="facts">' +
      '<dt>Cost</dt><dd>' + priceText(i) + (i.note ? '<div class="meta">' + esc(i.note) + '</div>' : '') + '</dd>' + (i.date ? '<dt>When</dt><dd>' + esc(niceDate(i.date) + (i.time ? ', ' + niceTime(i.time) : ', time on listing')) + '</dd>' : '') +
      '<dt>Where</dt><dd>' + esc([i.venue, i.atHome || i.anywhere ? '' : where(i)].filter(Boolean).join(', ')) + '</dd>' + (i.rating ? '<dt>Rating</dt><dd>' + i.rating.toFixed(1) + ' from ' + (+i.ratingCount || 0) + ' Google reviews</dd>' : '') +
      (i.openNow != null ? '<dt>Right now</dt><dd>' + (i.openNow ? 'Open' : 'Closed') + '</dd>' : '') + (i.hours ? '<dt>Hours</dt><dd>' + i.hours.map(esc).join('<br>') + '</dd>' : '') + '<dt>Vibe</dt><dd>' + esc((i.vibes || []).join(', ')) + '</dd></dl>' +
      (i.how ? '<dl class="facts how"><dt>Wear</dt><dd>' + esc(i.how.dress) + '</dd><dt>Eat</dt><dd>' + esc(i.how.eat) + '</dd><dt>Play</dt><dd>' + esc(i.how.listen) + '</dd></dl><div><span class="eyebrow">The plan</span><ol class="steps">' + (i.how.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' : '') +
      (i.reviewNote ? '<p class="review">' + esc(i.reviewNote) + '</p>' : '') + (i.reviews || []).map(function (r) { return '<div class="review"><strong>' + esc(r.by) + '</strong> <span class="meta">' + (+r.stars) + '/5, ' + esc(r.when) + '</span><p>' + esc(r.text) + '</p></div>'; }).join('') +
      '<div class="row">' + (site ? '<a class="btn primary" href="' + esc(site) + '" target="_blank" rel="noopener">' + (i.date ? 'Event page' : 'Website') + '</a>' : !i.atHome ? '<a class="btn primary" href="https://www.google.com/search?q=' + q + '" target="_blank" rel="noopener">Search the web</a>' : '') +
      (!i.atHome ? '<a class="btn" href="https://www.google.com/maps/search/?api=1&query=' + q + '" target="_blank" rel="noopener">' + (i.anywhere ? 'Find near me' : 'Map and reviews') + '</a><a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=' + q + '" target="_blank" rel="noopener">Directions</a>' : '') + '</div>' +
      '<div class="row"><button class="btn" id="sv">' + (saved ? 'Remove from saved' : 'Save') + '</button><button class="btn" id="did">We did this</button><button class="btn ghost" id="sh">Share</button>' + '<button class="btn ghost" id="cal">Add to calendar</button>' + '</div>' +
      '<p class="meta">' + status + '<span data-credit="' + esc(i.id) + '"></span></p></div>');
    loadImages(sheet);
    $('#sv').onclick = function () { if (S.saved[i.id]) delete S.saved[i.id]; else S.saved[i.id] = Store.slim(i); Store.save(); toast(S.saved[i.id] ? 'Saved' : 'Removed'); sheet.close(); route(); };
    $('#did').onclick = function () { logForm(i); };
    $('#sh').onclick = function () { var t = i.title + (i.date ? ', ' + niceDate(i.date) : '') + '. ' + priceText(i) + '. ' + site; if (navigator.share) navigator.share({ title: i.title, text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Copied'); }); };
    if ($('#cal')) $('#cal').onclick = function () {
      var d = (i.date || f.date).replace(/-/g, ''), when = i.time ? 'DTSTART:' + d + 'T' + i.time.replace(':', '') + '00' : 'DTSTART;VALUE=DATE:' + d;
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DateNight//EN', 'BEGIN:VEVENT', 'UID:' + i.id + '@datenight', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), when, 'SUMMARY:' + i.title.replace(/[,;]/g, ' '), 'LOCATION:' + String(i.venue || '').replace(/[,;]/g, ' '), 'URL:' + site, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'date-night.ics'; a.click();
    };
  }
  function tap(e) {
    if (e.target.closest('[data-where]')) return locationSheet();
    var h = e.target.closest('[data-heart]');
    if (h) { var x = lookup(h.dataset.heart); if (!x) return; if (S.saved[x.id]) delete S.saved[x.id]; else S.saved[x.id] = Store.slim(x); Store.save(); $$('[data-heart="' + x.id + '"]').forEach(function (n) { n.classList.toggle('on', !!S.saved[x.id]); }); return toast(S.saved[x.id] ? 'Saved' : 'Removed'); }
    var b = e.target.closest('[data-open]'); if (b) { var i = lookup(b.dataset.open); if (i) open(i); }
  }
  document.addEventListener('click', tap);
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open],[data-heart]')) { e.preventDefault(); tap(e); } });

  /* ---------- profile ---------- */
  V.us = function () {
    var t = Store.taste(), top = VIBES.filter(function (v) { return t[v] > 0; }).sort(function (a, b) { return t[b] - t[a]; }), max = t[top[0]] || 1;
    var fav = S.history.filter(function (h) { return h.again === 'yes'; });
    function field(label, id, val, type, ph) { return '<label class="field"><span class="eyebrow">' + label + '</span><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '" placeholder="' + (ph || '') + '" autocomplete="off"></label>'; }
    view.innerHTML = '<h1>' + esc(S.names[0]) + ' &amp; ' + esc(S.names[1]) + '</h1><p class="lede">' + (top.length ? 'Lately you lean ' + esc(top.slice(0, 3).join(', ')) + '.' : 'Swipe, save and rate to build your taste profile.') + '</p>' +
      ourList() + '<details class="panel day"><summary>Taste profile</summary><div class="stack">' + (top.length ? top.slice(0, 8).map(function (v) { return '<div class="bar"><span>' + v + '</span><div><i style="width:' + Math.round(t[v] / max * 100) + '%"></i></div></div>'; }).join('') : '<p class="meta">Nothing yet.</p>') + '</div></details>' +
      (fav.length ? '<h2 class="day">Worth repeating</h2><div class="grid">' + fav.map(function (h) { return card(h.item); }).join('') + '</div>' : '') +
      '<details class="panel day"><summary>Names, home and theme</summary><div class="stack"><div class="row">' + field('Partner one', 'n0', S.names[0]) + field('Partner two', 'n1', S.names[1]) + '</div><div class="row">' + field('Home town', 'home', S.home.name) + '<label class="field"><span class="eyebrow">Theme</span><select id="th"><option value="dark">Evening</option><option value="light">Daylight</option></select></label></div><button class="btn primary" id="sp">Save</button></div></details>' +
      '<details class="panel day"><summary>Live data keys</summary><div class="stack"><p class="meta">All optional. Keys stay on this device and are left out of backups.</p>' +
      field('Ticketmaster (free)', 'k1', S.keys.ticketmasterKey || '', 'password') + '<p class="meta"><a href="https://developer.ticketmaster.com/" target="_blank" rel="noopener">Get a key</a>. Adds concerts, sports and theatre.</p>' +
      field('Google Places', 'k2', S.keys.googlePlacesKey || '', 'password') + '<p class="meta"><a href="https://console.cloud.google.com/google/maps-apis" target="_blank" rel="noopener">Get a key</a>. Adds ratings, reviews, photos and hours. Needs billing on; restrict it to this site and set a quota cap.</p>' +
      field('Anthropic (AI web search)', 'k3', S.keys.anthropic || '', 'password') + '<p class="meta"><a href="https://platform.claude.com/" target="_blank" rel="noopener">Get a key</a>. Paid per search: usually cents. Set a spend limit.</p><label class="field"><span class="eyebrow">AI model</span><select id="md"><option value="claude-haiku-5-5">Haiku 5.5 (cheaper)</option><option value="claude-sonnet-5-6">Sonnet 5.6 (more thorough)</option></select></label><button class="btn primary" id="sk">Save keys</button></div></details>' +
      '<details class="panel day"><summary>Backup and sync</summary><div class="stack"><p class="meta">Saved ideas and history live on this device. Export here and import on the other phone to copy them over.</p><div class="row"><button class="btn" id="ex">Export</button><label class="btn">Import<input type="file" id="im" accept="application/json" hidden></label></div></div></details>';
    $$('[data-log]').forEach(function (b) { b.onclick = function () { var h = S.history.filter(function (x) { return x.id === b.dataset.log; })[0]; logForm(h.item, h); }; });
    $('#th').value = S.theme; $('#md').value = S.model; loadImages(view);
    $('#th').onchange = function () { S.theme = this.value; Store.save(); theme(); };
    $('#sp').onclick = function () {
      S.names = [$('#n0').value.trim() || 'Partner one', $('#n1').value.trim() || 'Partner two']; Store.save();
      var h = $('#home').value.trim();
      if (!h || h === S.home.name) { toast('Saved'); return V.us(); }
      Places.search(h).then(function (x) { S.home = x; Store.save(); setLoc(x); }).catch(function (e) { toast(e.message); });
    };
    $('#sk').onclick = function () { S.keys = { ticketmasterKey: $('#k1').value.trim(), googlePlacesKey: $('#k2').value.trim(), anthropic: $('#k3').value.trim() }; S.model = $('#md').value; Store.save(); toast('Keys saved'); loadLive(); };
    $('#ex').onclick = function () { var o = Object.assign({}, S); delete o.keys; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'date-night-backup.json'; a.click(); };
    $('#im').onchange = function () {
      var file = this.files[0]; if (!file) return;
      file.text().then(function (txt) {
        var o = JSON.parse(txt); if (!Array.isArray(o.history) || typeof o.saved !== 'object') throw new Error();
        var ids = {}; S.history.forEach(function (h) { ids[h.id] = 1; });
        o.history = S.history.concat(o.history.filter(function (h) { return h && h.item && !ids[h.id]; })); o.saved = Object.assign({}, o.saved, S.saved); o.likes = Object.assign({}, o.likes, S.likes);
        delete o.keys; Store.replace(o); theme(); toast('Imported'); V.us();
      }).catch(function () { toast('That file is not a Date Night backup'); });
    };
  };

  /* ---------- shell ---------- */
  var TABS = [['home','Home','<path d="M4 11l8-7 8 7M6 10v10h12V10"/>'], ['explore','Explore','<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'], ['nearby','Nearby','<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'],
    ['match','Match',ICONS.romantic], ['us','Us','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4.500-6 8-6s7 1.500 8 6"/>']];
  var OLD = { discover: 'explore', events: 'nearby', saved: 'us', profile: 'us' };
  function theme() { document.documentElement.dataset.theme = S.theme; $('meta[name=theme-color]').content = S.theme === 'light' ? '#f7f2ec' : '#141013'; }
  function weatherLine() { var w = dayWeather(); $('#wx').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + TABS[2][2] + '</svg><span>' + esc(S.loc.name) + (w ? ' · ' + w.hi + '°' : '') + '</span>'; }
  function current() { var h = location.hash.slice(2); h = OLD[h] || h; return V[h] ? h : 'home'; }
  function route() {
    var m = location.hash.match(/^#\/([mr])\/(.+)$/); if (m) return fromLink(m[1], m[2]);
    var v = current(); if (sheet.open) sheet.close();
    $('.tabs').innerHTML = TABS.map(function (t) { return '<a href="#/' + t[0] + '"' + (t[0] === v ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[2] + '</svg>' + t[1] + '</a>'; }).join('');
    V[v](); window.scrollTo(0, 0);
  }
  /* Redraw when fresh data arrives, without interrupting typing or swiping. */
  function refresh() { var v = current(), a = document.activeElement; if (v !== 'match' && v !== 'us' && !sheet.open && !(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) { var y = window.scrollY; V[v](); window.scrollTo(0, y); } }
  var loadedAt = 0, run = 0;
  function loadAround() {
    var mine = ++run, loc = S.loc; nearState = 'loading';
    Places.around(loc, S.radius).then(function (r) { if (mine !== run) return; nearby = r.map(reg); nearState = 'ok'; refresh(); }).catch(function () { if (mine !== run) return; nearState = 'error'; refresh(); });
    Places.landmarks(loc, S.radius).then(function (r) { if (mine !== run) return; marks = r.map(reg); refresh(); }).catch(function () {});
  }
  function loadLive() {
    loadedAt = Date.now(); eventErrors = []; forecast = []; ticketed = [];
    var loc = S.loc;
    weatherLine(); loadAround();
    Live.weather(loc).then(function (w) { if (loc !== S.loc) return; forecast = w; weatherLine(); refresh(); }).catch(function () {});
    Live.community().then(function (r) { events = r.items.filter(function (e) { return e.date >= today; }); eventsUpdated = r.updated; events.forEach(reg); refresh(); }).catch(function (e) { eventErrors.push(e.message); refresh(); });
    Live.ticketmaster(loc, S.radius).then(function (r) { if (loc !== S.loc) return; ticketed = r.map(reg); refresh(); }).catch(function (e) { eventErrors.push(e.message); refresh(); });
  }
  /* Follow the phone when the couple has allowed location and has moved. */
  function locate(first) {
    if (S.follow === false || (!first && !S.follow)) return;
    Places.gps().then(function (x) { S.follow = true; if (Places.dist(S.loc, x) > 4) setLoc(x); else Store.save(); }, function () { if (first) { S.follow = false; Store.save(); } });
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - loadedAt > 9e5) { var old = today; today = iso(new Date()); if (f.date === old) f.date = today; if (old !== today) { top5 = []; plan = null; } loadLive(); locate(); refresh(); } });
  $('#wx').onclick = locationSheet;
  theme();
  route(); loadLive(); locate(S.follow === undefined);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
