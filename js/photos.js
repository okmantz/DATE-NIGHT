/* One photo per card, never the same picture twice.
   Order: saved by the photo workflow, the listing's or venue's own picture,
   a saved example for that kind of place, then a live Wikimedia Commons search. */
(function () {
  var KEY = 'datenight.pics2';
  var saved = {}, pools = {}, queries = { ideas: {}, pools: {} }, mine = {}, used = {}, pending = {}, searches = {}, bad = {};
  try { mine = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var BAD = /\b(map|logo|diagram|chart|sign|plan|coat of arms|flag|drawing|engraving|poster|stamp|scan|document|screenshot|nude|naked|war|soldier|funeral|1[5-8]\d\d|19[0-7]\d)\b/i;

  function keep() { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var ready = Promise.all([
    json('data/photos.json').catch(function () { return {}; }),
    json('data/queries.json').catch(function () { return { ideas: {}, pools: {} }; })
  ]).then(function (r) {
    saved = r[0]; pools = saved._pools || {}; queries = r[1];
    Object.keys(saved).forEach(function (id) { if (saved[id].src) used[saved[id].src] = id; });
    Object.keys(mine).forEach(function (id) { if (saved[id]) delete mine[id]; else used[mine[id].src] = id; });
  });
  function free(src, id) { return src && !bad[src] && (!used[src] || used[src] === id); }
  function take(id, pic) { used[pic.src] = id; return pic; }

  /* At most four searches at a time, to stay polite to Wikimedia. */
  var queue = [], busy = 0;
  function next() {
    if (busy >= 4 || !queue.length) return;
    busy++; var job = queue.shift();
    job.run().then(job.ok, job.no).then(function () { busy--; next(); });
    next();
  }
  function later(run) { return new Promise(function (ok, no) { queue.push({ run: run, ok: ok, no: no }); next(); }); }

  function commons(query) {
    if (searches[query]) return searches[query];
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=960&gsrsearch=' + encodeURIComponent(query + ' filetype:bitmap');
    searches[query] = later(function () {
      return json(url).then(function (j) {
        var pages = (j.query && j.query.pages) || {};
        return Object.keys(pages).map(function (k) { return pages[k]; }).sort(function (a, b) { return a.index - b.index; }).filter(function (p) {
          var i = p.imageinfo && p.imageinfo[0];
          return i && i.width >= 1000 && i.width / i.height >= 1.05 && i.width / i.height <= 2.4 && !BAD.test(p.title);
        }).map(function (p) {
          var i = p.imageinfo[0], m = i.extmetadata || {};
          var by = String((m.Artist && m.Artist.value) || 'Wikimedia Commons').replace(/<[^>]+>/g, '').trim().slice(0, 60);
          return { src: i.thumburl, by: by + (m.LicenseShortName ? ', ' + m.LicenseShortName.value : ''), from: 'Wikimedia Commons', link: i.descriptionurl };
        });
      });
    });
    searches[query].catch(function () { delete searches[query]; });
    return searches[query];
  }
  function search(id, query) {
    function first(list) { return list.filter(function (p) { return free(p.src, id); })[0]; }
    return commons(query).then(function (list) {
      var hit = first(list), short = query.split(' ').slice(0, 2).join(' ');
      return hit || (short === query ? null : commons(short).then(first));
    });
  }

  /* The venue's own picture, from the tags its OpenStreetMap entry carries. */
  function own(o) {
    if (!o) return Promise.resolve(null);
    var file = function (name) { return { src: 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(name.replace(/^File:/i, '')) + '?width=960', by: 'Wikimedia Commons' }; };
    if (o.image && /^https:\/\/[^?]+\.(jpe?g|png|webp)$/i.test(o.image)) return Promise.resolve({ src: o.image });
    if (o.commons && /^File:/i.test(o.commons)) return Promise.resolve(file(o.commons));
    if (o.wikidata) return json('https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&property=P18&entity=' + encodeURIComponent(o.wikidata)).then(function (j) {
      var c = j.claims && j.claims.P18 && j.claims.P18[0]; return c ? file(c.mainsnak.datavalue.value) : own({ wikipedia: o.wikipedia });
    });
    if (o.wikipedia) {
      var p = o.wikipedia.split(':'), lang = p.length > 1 && /^[a-z-]{2,7}$/.test(p[0]) ? p.shift() : 'en';
      return json('https://' + lang + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(p.join(':').replace(/ /g, '_'))).then(function (j) {
        return j.thumbnail ? { src: j.thumbnail.source, by: 'Wikipedia' } : null;
      });
    }
    return Promise.resolve(null);
  }

  var EVENTS = [['ev-comedy', /comedy|stand-?up|improv/i], ['ev-sound', /sound|bowl|meditat|reiki/i], ['ev-yoga', /yoga|pilates|fitness|run\b/i], ['ev-market', /market|fair|bazaar/i],
    ['ev-game', /chess|trivia|bingo|euchre|game|puzzle/i], ['ev-art', /paint|craft|workshop|pottery|art\b|class/i], ['ev-music', /music|band|concert|jazz|bluegrass|dj|karaoke|open mic|sing/i], ['ev-food', /dinner|brunch|tasting|food|wine|beer/i]];
  function poolName(i) {
    if (i.kind) return i.kind;
    if (!i.date && i.source !== 'ai') return '';
    var text = i.title + ' ' + (i.venue || '');
    var hit = EVENTS.filter(function (e) { return e[1].test(text); })[0];
    return hit ? hit[0] : 'ev-other';
  }
  function example(i) {
    var name = poolName(i);
    if (!name || !queries.pools[name]) return Promise.resolve(null);
    var hit = (pools[name] || []).filter(function (p) { return free(p.src, i.id); })[0];
    return (hit ? Promise.resolve(hit) : search(i.id, queries.pools[name])).then(function (p) { return p ? Object.assign({ example: true }, p) : null; });
  }

  function find(i) {
    var id = i.like && saved[i.like] ? i.like : i.id;
    if (saved[id] && free(saved[id].src, id)) return Promise.resolve(saved[id]);
    if (mine[i.id] && free(mine[i.id].src, i.id)) return Promise.resolve(mine[i.id]);
    if (i.image && /^https?:\/\//i.test(i.image) && free(i.image, i.id)) return Promise.resolve({ src: i.image, by: i.photoBy || '' });
    return own(i.own).catch(function () { return null; }).then(function (p) {
      if (p && free(p.src, i.id)) return p;
      var q = queries.ideas[i.id];
      return q ? search(i.id, q) : example(i);
    });
  }
  function resolve(i) {
    if (pending[i.id]) return pending[i.id];
    pending[i.id] = ready.then(function () { return find(i); }).then(function (p) {
      if (!p) return null;
      take(i.id, p);
      if (!saved[i.id] && i.source !== 'google') { mine[i.id] = p; keep(); }
      return p;
    }).catch(function () { return null; }).then(function (p) { delete pending[i.id]; return p; });
    return pending[i.id];
  }
  function broken(id, src) { bad[src] = 1; delete used[src]; delete mine[id]; keep(); }
  function info(id) { return mine[id] || saved[id] || null; }
  window.Photos = { ready: ready, resolve: resolve, broken: broken, info: info };
})();
