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

  /* Each OpenStreetMap kind becomes a date category. */
  var KINDS = {
    bowling_alley:['Bowling',['playful'],'funway-bowl',25,65,'in'], miniature_golf:['Mini golf',['playful'],'funway-golf',16,32,'out'],
    escape_game:['Escape room',['playful','thrill'],'escape',55,80,'in'], amusement_arcade:['Arcade',['playful','nostalgic'],'arcade',20,40,'in'],
    ice_rink:['Ice skating',['playful','romantic'],'n-icerink',20,40,'in'], museum:['Museum',['culture','calm'],'n-museum',0,40,'in'],
    gallery:['Gallery',['culture','creative'],'gallery',0,10,'in'], zoo:['Zoo',['nature','playful'],'n-zoo',0,60,'out'],
    viewpoint:['Scenic view',['romantic','nature'],'n-scenic',0,0,'out'], aquarium:['Aquarium',['nature','calm'],'n-aquarium',40,100,'in'],
    theatre:['Theatre',['culture','nightlife'],'n-theatre',24,120,'in'], cinema:['Cinema',['cozy'],'emagine',24,60,'in'],
    planetarium:['Planetarium',['culture','romantic'],'n-planetarium',20,50,'in'], winery:['Winery',['romantic','foodie'],'n-winery',40,100,'in'],
    brewery:['Brewery',['nightlife','foodie'],'brewery',20,45,'in'], distillery:['Distillery',['foodie','culture'],'n-distill',30,70,'in'],
    ice_cream:['Ice cream',['foodie','romantic'],'n-gelato',10,20,'in'], garden:['Garden',['nature','romantic','calm'],'n-botanic',0,15,'out'],
    nature_reserve:['Nature preserve',['nature','calm'],'nighthike',0,0,'out'], theme_park:['Amusement park',['thrill','playful'],'n-park',60,200,'out']
  };
  function around(loc, radius) {
    var cacheKey = loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2) + ',' + radius;
    try { var c = JSON.parse(localStorage.getItem('datenight.around') || 'null'); if (c && c.key === cacheKey && Date.now() - c.at < 864e5) return Promise.resolve(c.items); } catch (e) {}
    var at = '(around:' + Math.round(Math.min(radius, 25) * 1609) + ',' + loc.lat + ',' + loc.lon + ');';
    var q = '[out:json][timeout:25];(' +
      'nwr[leisure~"^(bowling_alley|miniature_golf|escape_game|amusement_arcade|ice_rink)$"][name]' + at + 'nwr[tourism~"^(museum|gallery|zoo|viewpoint|aquarium|theme_park)$"][name]' + at +
      'nwr[amenity~"^(theatre|cinema|planetarium)$"][name]' + at + 'nwr[craft~"^(winery|brewery|distillery)$"][name]' + at + ')->.a;.a out center 150;' +
      '(nwr[leisure~"^(garden|nature_reserve)$"][name][access!=private]' + at + 'nwr[amenity=ice_cream][name]' + at + ')->.b;.b out center 50;';
    function ask(host) { return getJSON(host, { method: 'POST', body: new URLSearchParams({ data: q }) }, 30000); }
    return ask('https://overpass-api.de/api/interpreter').catch(function () { return ask('https://overpass.kumi.systems/api/interpreter'); }).then(function (j) {
      var seen = {}, items = (j.elements || []).map(function (e) {
        var t = e.tags, k = KINDS[t.leisure] || KINDS[t.tourism] || KINDS[t.amenity] || KINDS[t.craft];
        if (!k || seen[t.name]) return null; seen[t.name] = 1;
        var lat = e.lat || e.center.lat, lon = e.lon || e.center.lon, free = k[4] === 0;
        return { id: 'osm-' + e.type + e.id, title: t.name, vibes: k[1], low: free ? 0 : k[3], high: k[4], energy: 1, setting: k[5], town: t['addr:city'] || '', venue: k[0], lat: lat, lon: lon,
          url: t.website || t['contact:website'] || '', desc: k[0] + ' near ' + loc.name + '.', hours: t.opening_hours ? [t.opening_hours] : null, like: k[2], kind: k[0],
          note: free ? '' : 'Typical price for this kind of place, not this venue\'s price list', source: 'osm', verified: false };
      }).filter(Boolean).sort(function (a, b) { return dist(loc, a) - dist(loc, b); });
      try { localStorage.setItem('datenight.around', JSON.stringify({ key: cacheKey, at: Date.now(), items: items })); } catch (e) {}
      return items;
    });
  }
  function landmarks(loc) {
    var url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=' + loc.lat + '%7C' + loc.lon +
      '&ggsradius=10000&ggslimit=50&prop=pageimages%7Cdescription%7Ccoordinates&piprop=thumbnail&pithumbsize=960&pilimit=50&colimit=50';
    return getJSON(url).then(function (j) {
      var good = /park|museum|garden|preserve|arboretum|theat(er|re)|zoo|aquarium|lake|falls|trail|lighthouse|landmark|monument|memorial|historic (house|site)|observatory|beach|bridge|windmill|conservatory|gallery|castle|mansion/i;
      var bad = /school|station|district|township|company|hospital|church|cemetery|village|city|county|highway|road|neighborhood|radio|television|airport|university|college/i;
      return Object.keys((j.query && j.query.pages) || {}).map(function (k) { return j.query.pages[k]; }).filter(function (p) {
        var d = (p.title + ' ' + (p.description || ''));
        return p.thumbnail && p.coordinates && good.test(d) && !bad.test(p.description || '');
      }).map(function (p) {
        return { id: 'wp-' + p.pageid, title: p.title, vibes: ['culture', 'nature'], low: null, high: null, energy: 2, setting: 'both', town: '', venue: p.description || 'Local landmark',
          lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, url: 'https://en.wikipedia.org/?curid=' + p.pageid, image: p.thumbnail.source, desc: p.description || '', source: 'wiki', verified: false };
      }).sort(function (a, b) { return dist(loc, a) - dist(loc, b); });
    });
  }
  window.Places = { gps: gps, search: search, around: around, landmarks: landmarks, dist: dist };
})();
