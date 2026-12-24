/* Location (GPS or typed) and "what is around here" from free, keyless sources. */
(function () {
  var S = window.Store.state;
  function getJSON(url, opts, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms || 20000);
    return fetch(url, Object.assign({ signal: c.signal }, opts || {})).then(function (r) { if (!r.ok) throw new Error('Request failed (' + r.status + ')'); return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function dist(a, b) { var r = Math.PI / 180, x = Math.sin((a.lat - b.lat) * r / 2), y = Math.sin((a.lon - b.lon) * r / 2);
    return 7918 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y)); }

  function reverse(lat, lon) {
    return getJSON('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=en', {}, 8000).then(function (j) {
      var town = j.city || j.locality || 'Current location', st = (j.principalSubdivisionCode || '').split('-')[1] || j.principalSubdivision || '';
      return st ? town + ', ' + st : town;
    }).catch(function () { return 'Current location'; });
  }
  function gps() {
    return new Promise(function (ok, no) {
      if (!navigator.geolocation) return no(new Error('This browser cannot share location. Type a city or ZIP instead.'));
      navigator.geolocation.getCurrentPosition(function (p) {
        var lat = +p.coords.latitude.toFixed(3), lon = +p.coords.longitude.toFixed(3);
        reverse(lat, lon).then(function (name) { ok({ name: name, lat: lat, lon: lon, gps: true }); });
      }, function (e) { no(new Error(e.code === 1 ? 'Location is blocked. Allow it in your browser settings, or type a city or ZIP.' : 'Could not find you. Type a city or ZIP instead.')); },
      { timeout: 12000, maximumAge: 600000 });
    });
  }
  function search(q) {
    q = q.trim();
    if (/^\d{5}$/.test(q)) return getJSON('https://api.zippopotam.us/us/' + q).then(function (j) {
      var p = j.places[0]; return { name: p['place name'] + ', ' + p['state abbreviation'], lat: +p.latitude, lon: +p.longitude };
    }).catch(function () { throw new Error('No place found for that ZIP.'); });
    return window.Live.geocode(q);
  }

  /* Each OpenStreetMap kind becomes a date category: label, vibes, low, high, setting. */
  var KINDS = {
    bowling_alley:['Bowling',['playful'],25,65,'in'], miniature_golf:['Mini golf',['playful'],16,32,'out'],
    escape_game:['Escape room',['playful','thrill'],55,80,'in'], amusement_arcade:['Arcade',['playful','nostalgic'],20,40,'in'],
    ice_rink:['Ice skating',['playful','romantic'],0,40,'in'], museum:['Museum',['culture','calm'],0,40,'in'],
    gallery:['Gallery',['culture','creative'],0,10,'in'], zoo:['Zoo',['nature','playful'],0,60,'out'],
    viewpoint:['Scenic view',['romantic','nature'],0,0,'out'], aquarium:['Aquarium',['nature','calm'],40,100,'in'],
    theatre:['Theatre',['culture','nightlife'],24,120,'in'], arts_centre:['Gallery',['culture','creative'],0,30,'in'], cinema:['Cinema',['cozy'],24,60,'in'],
    planetarium:['Planetarium',['culture','romantic'],20,50,'in'], winery:['Winery',['romantic','foodie'],40,100,'in'],
    brewery:['Brewery',['nightlife','foodie'],20,45,'in'], distillery:['Distillery',['foodie','culture'],30,70,'in'],
    ice_cream:['Ice cream',['foodie','romantic'],10,20,'in'], garden:['Garden',['nature','romantic','calm'],0,0,'out'],
    nature_reserve:['Nature preserve',['nature','calm'],0,0,'out'], theme_park:['Amusement park',['thrill','playful'],60,200,'out'],
    park:['Park',['nature','calm','romantic'],0,0,'out'], library:['Library',['culture','calm','cozy'],0,0,'in'],
    artwork:['Public art',['culture','creative'],0,0,'out'], beach:['Beach',['nature','playful'],0,0,'out'],
    waterfall:['Waterfall',['nature','adventure'],0,0,'out'], attraction:['Attraction',['adventure','playful'],0,30,'out'],
    memorial:['Historic site',['culture','calm'],0,0,'out'], castle:['Historic site',['culture','romantic'],0,20,'out'], ruins:['Historic site',['culture','adventure'],0,0,'out'],
    manor:['Historic site',['culture','nostalgic'],0,20,'out'], marketplace:['Market',['foodie','culture'],0,30,'out'],
    disc_golf_course:['Disc golf',['active','playful'],0,0,'out'], books:['Bookshop',['creative','calm','cozy'],0,30,'in'],
    music:['Record shop',['nostalgic','culture'],0,30,'in'], antiques:['Antiques',['nostalgic','culture'],0,30,'in'],
    second_hand:['Thrift',['playful','nostalgic','creative'],0,20,'in'], charity:['Thrift',['playful','nostalgic','creative'],0,20,'in']
  };
  function kindOf(t) {
    var keys = ['leisure', 'tourism', 'amenity', 'craft', 'historic', 'natural', 'waterway', 'shop'];
    for (var n = 0; n < keys.length; n++) if (KINDS[t[keys[n]]]) return KINDS[t[keys[n]]];
    return null;
  }
  var HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  function around(loc, radius) {
    var cacheKey = 'v3,' + loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2) + ',' + radius;
    try { var c = JSON.parse(localStorage.getItem('datenight.around') || 'null'); if (c && c.key === cacheKey && Date.now() - c.at < 864e5) return Promise.resolve(c.items); } catch (e) {}
    var at = '(around:' + Math.round(Math.min(radius, 25) * 1609) + ',' + loc.lat + ',' + loc.lon + ');';
    var near = '(around:' + Math.round(Math.min(radius, 12) * 1609) + ',' + loc.lat + ',' + loc.lon + ');';
    /* Separate result limits, so hundreds of parks never crowd out everything else. */
    var groups = [
      ['nwr[leisure~"^(bowling_alley|miniature_golf|escape_game|amusement_arcade|ice_rink|disc_golf_course)$"][name]' + at + 'nwr[amenity~"^(theatre|cinema|planetarium|arts_centre)$"][name]' + at + 'nwr[craft~"^(winery|brewery|distillery)$"][name]' + at, 150],
      ['nwr[tourism~"^(museum|gallery|zoo|viewpoint|aquarium|theme_park|attraction)$"][name]' + at, 120],
      ['nwr[leisure~"^(garden|nature_reserve)$"][name][access!=private]' + at + 'nwr[natural=beach][name]' + at + 'nwr[waterway=waterfall][name]' + at + 'nwr[natural=waterfall][name]' + at, 80],
      ['nwr[leisure=park][name][access!=private]' + near, 60],
      ['nwr[historic~"^(memorial|castle|ruins|manor)$"][name]' + near + 'nwr[tourism=artwork][name]' + near, 60],
      ['nwr[amenity~"^(library|marketplace|ice_cream)$"][name]' + near + 'nwr[shop~"^(books|music|antiques|second_hand|charity)$"][name]' + near, 80]
    ];
    var q = '[out:json][timeout:40];' + groups.map(function (g, n) { return '(' + g[0] + ')->.g' + n + ';.g' + n + ' out center ' + g[1] + ';'; }).join('');
    function ask(n) { return getJSON(HOSTS[n], { method: 'POST', body: new URLSearchParams({ data: q }) }, 45000).catch(function (e) { if (HOSTS[n + 1]) return ask(n + 1); throw e; }); }
    return ask(0).then(function (j) {
      var seen = {}, count = {}, items = (j.elements || []).map(function (e) {
        var t = e.tags || {}, k = kindOf(t);
        if (!k || !t.name || seen[t.name]) return null; seen[t.name] = 1;
        var lat = e.lat || (e.center && e.center.lat), lon = e.lon || (e.center && e.center.lon), free = k[3] === 0;
        if (lat == null) return null;
        return { id: 'osm-' + e.type + e.id, title: t.name, vibes: k[1], low: k[2], high: k[3], energy: 1, setting: k[4], town: t['addr:city'] || '', venue: k[0], lat: lat, lon: lon,
          url: t.website || t['contact:website'] || '', desc: k[0] + ' near ' + loc.name + '.', hours: t.opening_hours ? [t.opening_hours] : null, kind: k[0],
          own: t.image || t.wikimedia_commons || t.wikidata || t.wikipedia ? { image: t.image, commons: t.wikimedia_commons, wikidata: t.wikidata, wikipedia: t.wikipedia } : null,
          note: free ? 'Usually free to visit' : k[2] === 0 ? 'Free or cheap to browse; typical for this kind of place' : 'Typical price for this kind of place, not this venue\'s price list', source: 'osm', verified: false };
      }).filter(Boolean).sort(function (a, b) { return dist(loc, a) - dist(loc, b); })
        .filter(function (i) { count[i.kind] = (count[i.kind] || 0) + 1; return count[i.kind] <= 25; });
      try { localStorage.setItem('datenight.around', JSON.stringify({ key: cacheKey, at: Date.now(), items: items })); } catch (e) {}
      return items;
    });
  }
  /* Wikipedia only searches 10 km at a time, so look from several points when the radius is wider. */
  function landmarks(loc, radius) {
    var points = [[0, 0]];
    if (radius >= 15) points = points.concat([[0.13, 0], [-0.13, 0], [0, 0.17], [0, -0.17]]);
    var good = /park|museum|garden|preserve|arboretum|theat(er|re)|zoo|aquarium|lake|falls|trail|lighthouse|landmark|monument|memorial|historic|observatory|beach|bridge|windmill|conservatory|gallery|castle|mansion|sculpture|fountain|tower|forest|canyon|cave|farm|house/i;
    var bad = /school|station|district|township|company|hospital|church|cemetery|village|city in|county|highway|road|neighborhood|radio|television|airport|university|college|shooting|disaster|crash|prison/i;
    return Promise.all(points.map(function (p) {
      return getJSON('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=' + (loc.lat + p[0]) + '%7C' + (loc.lon + p[1]) +
        '&ggsradius=10000&ggslimit=50&prop=pageimages%7Cdescription%7Ccoordinates&piprop=thumbnail&pithumbsize=960&pilimit=50&colimit=50').catch(function () { return {}; });
    })).then(function (all) {
      var seen = {};
      all.forEach(function (j) { var pages = (j.query && j.query.pages) || {}; Object.keys(pages).forEach(function (k) { seen[k] = pages[k]; }); });
      return Object.keys(seen).map(function (k) { return seen[k]; }).filter(function (p) {
        return p.thumbnail && p.coordinates && good.test(p.title + ' ' + (p.description || '')) && !bad.test(p.description || '');
      }).map(function (p) {
        return { id: 'wp-' + p.pageid, title: p.title, vibes: ['culture', 'nature'], low: null, high: null, energy: 2, setting: 'both', town: '', venue: p.description || 'Local landmark',
          lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, url: 'https://en.wikipedia.org/?curid=' + p.pageid, image: p.thumbnail.source, desc: p.description || '', source: 'wiki', verified: false };
      }).sort(function (a, b) { return dist(loc, a) - dist(loc, b); });
    });
  }
  window.Places = { gps: gps, search: search, around: around, landmarks: landmarks, dist: dist };
})();
