/* Live sources. Each returns items in the catalog shape and throws a readable Error on failure. */
(function () {
  var S = window.Store.state, C = window.CONFIG;
  function key(n) { return (S.keys && S.keys[n]) || C[n] || ''; }
  function getJSON(url, opts, label) {
    return fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(label + ' returned ' + r.status + (j.error && j.error.message ? ': ' + j.error.message : ''));
        return j;
      });
    }, function () { throw new Error(label + ' could not be reached. Check your connection.'); });
  }
  function guessVibes(text) {
    var t = text.toLowerCase(), m = { nightlife:/comedy|trivia|live music|bar\b|brew|dj|karaoke|concert|open mic/, culture:/museum|art|history|theat|concert|music|library|exhibit|symphony/,
      playful:/comedy|trivia|game|euchre|chess|bingo|party/, creative:/workshop|craft|paint|pottery|class|make/, calm:/yoga|meditation|sound healing|garden|reiki/,
      nature:/hike|park|trail|nature|outdoor|garden/, active:/yoga|run|walk|gym|skate|dance|hike/, foodie:/market|tasting|food|dinner|brunch|wine|beer|brew/,
      romantic:/date|candle|wine|lights|valentine/, cozy:/holiday|fire|christmas|market|bluegrass/ };
    var v = Object.keys(m).filter(function (k) { return m[k].test(t); });
    return v.length ? v : ['culture'];
  }
  function weather(home) {
    return getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + home.lat + '&longitude=' + home.lon +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset&temperature_unit=fahrenheit&timezone=auto&forecast_days=16', {}, 'Weather').then(function (j) {
      var d = j.daily;
      return d.time.map(function (t, i) { var code = d.weather_code[i], hi = d.temperature_2m_max[i], p = d.precipitation_probability_max[i] || 0;
        var label = code === 0 ? 'Clear' : code <= 3 ? 'Partly cloudy' : code <= 48 ? 'Fog' : code <= 67 ? 'Rain' : code <= 77 ? 'Snow' : code <= 82 ? 'Showers' : code <= 86 ? 'Snow showers' : 'Storms';
        return { date: t, hi: Math.round(hi), lo: Math.round(d.temperature_2m_min[i]), rain: p, label: label, bad: p >= 55 || hi < 35 || hi > 93 || code >= 95 }; });
    });
  }
  function community() {
    return getJSON('data/events.json?t=' + Math.floor(Date.now() / 9e5), { cache: 'no-store' }, 'Local calendar').then(function (j) {
      return { updated: j.updated, items: j.events.map(function (e) {
        var priced = typeof e.low === 'number';
        return { id: e.id, title: e.title, vibes: guessVibes(e.title + ' ' + (e.desc || '') + ' ' + e.venue), low: priced ? e.low * 2 : null, high: priced ? e.high * 2 : null,
          energy: /yoga|hike|run|dance|skate|gym/i.test(e.title) ? 2 : 1, setting: /riverwalk|park\b|outdoor|trail/i.test(e.venue) ? 'out' : 'in', town: e.town || 'Batavia',
          lat: e.lat || 41.85, lon: e.lon || -88.31, venue: e.venue, url: e.url, desc: e.desc, note: e.priceText || (priced ? '' : 'Price not listed by the organizer'),
          date: e.date, time: e.time, image: e.image, source: e.source, verified: true };
      }) };
    });
  }
  function ticketmaster(home, radius) {
    var k = key('ticketmasterKey'); if (!k) return Promise.resolve([]);
    var u = 'https://app.ticketmaster.com/discovery/v2/events.json?apikey=' + encodeURIComponent(k) + '&latlong=' + home.lat + ',' + home.lon +
      '&radius=' + Math.round(radius) + '&unit=miles&sort=date,asc&size=150&startDateTime=' + new Date().toISOString().slice(0, 19) + 'Z';
    return getJSON(u, {}, 'Ticketmaster').then(function (j) {
      return ((j._embedded && j._embedded.events) || []).map(function (e) {
        var v = (e._embedded && e._embedded.venues && e._embedded.venues[0]) || {}, p = e.priceRanges && e.priceRanges[0];
        var img = (e.images || []).filter(function (i) { return i.ratio === '16_9' && i.width >= 600; })[0] || (e.images || [])[0];
        var seg = e.classifications && e.classifications[0] && e.classifications[0].segment && e.classifications[0].segment.name || '';
        var loc = v.location || {};
        return { id: 'tm-' + e.id, title: e.name, vibes: seg === 'Music' ? ['nightlife','culture'] : seg === 'Sports' ? ['thrill','playful'] : ['culture','nightlife'],
          low: p ? Math.round(p.min * 2) : null, high: p ? Math.round(p.max * 2) : null, energy: 1, setting: 'in', town: v.city ? v.city.name : '', venue: v.name || '',
          lat: +loc.latitude || home.lat, lon: +loc.longitude || home.lon, url: e.url, desc: (seg ? seg + ' event' : 'Ticketed event') + (v.name ? ' at ' + v.name : '') + '.',
          note: p ? 'Face value before fees' : 'See listing for price', date: e.dates.start.localDate, time: (e.dates.start.localTime || '').slice(0, 5), image: img && img.url, source: 'ticketmaster', verified: true };
      });
    });
  }
  function google(query, home, radius) {
    var k = key('googlePlacesKey'); if (!k) return Promise.reject(new Error('Add a Google Places key on the Profile page to see ratings, reviews and photos.'));
    return getJSON('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': k,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.websiteUri,places.googleMapsUri,places.editorialSummary,places.photos,places.reviews,places.regularOpeningHours.weekdayDescriptions,places.currentOpeningHours.openNow' },
      body: JSON.stringify({ textQuery: query, pageSize: 20, locationBias: { circle: { center: { latitude: home.lat, longitude: home.lon }, radius: Math.min(50000, radius * 1609) } } }) }, 'Google Places').then(function (j) {
      var price = { PRICE_LEVEL_FREE:[0,0], PRICE_LEVEL_INEXPENSIVE:[20,40], PRICE_LEVEL_MODERATE:[40,90], PRICE_LEVEL_EXPENSIVE:[90,180], PRICE_LEVEL_VERY_EXPENSIVE:[180,350] };
      return (j.places || []).map(function (p) {
        var pr = price[p.priceLevel], name = p.displayName ? p.displayName.text : 'Place';
        return { id: 'g-' + p.id, title: name, vibes: guessVibes(name + ' ' + query), low: pr ? pr[0] : null, high: pr ? pr[1] : null, energy: 1, setting: 'in',
          town: (p.formattedAddress || '').split(',').slice(-3, -2).join('').trim(), venue: p.formattedAddress || '', lat: p.location.latitude, lon: p.location.longitude,
          url: p.websiteUri || p.googleMapsUri, mapUrl: p.googleMapsUri, desc: p.editorialSummary ? p.editorialSummary.text : '', note: pr ? 'Estimate from Google price level' : 'Price not published',
          image: p.photos && p.photos[0] ? 'https://places.googleapis.com/v1/' + p.photos[0].name + '/media?maxWidthPx=900&key=' + encodeURIComponent(k) : '',
          photoBy: p.photos && p.photos[0] && p.photos[0].authorAttributions && p.photos[0].authorAttributions[0] ? p.photos[0].authorAttributions[0].displayName : '',
          rating: p.rating, ratingCount: p.userRatingCount, hours: p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions, openNow: p.currentOpeningHours && p.currentOpeningHours.openNow,
          reviews: (p.reviews || []).slice(0, 3).map(function (r) { return { by: r.authorAttribution && r.authorAttribution.displayName, stars: r.rating, text: r.text && r.text.text, when: r.relativePublishTimeDescription }; }),
          source: 'google', verified: true };
      });
    });
  }
  function osm(home, radius) {
    var m = Math.round(Math.min(radius, 20) * 1609), at = '(around:' + m + ',' + home.lat + ',' + home.lon + ')';
    var q = '[out:json][timeout:25];(nwr[leisure~"^(bowling_alley|miniature_golf|escape_game|amusement_arcade|ice_rink|water_park)$"][name]' + at + ';nwr[tourism~"^(museum|gallery|zoo|viewpoint|aquarium)$"][name]' + at +
      ';nwr[amenity~"^(theatre|cinema|arts_centre|planetarium)$"][name]' + at + ';nwr[craft~"^(winery|brewery|distillery)$"][name]' + at + ';);out center 120;';
    return getJSON('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) }, 'OpenStreetMap').then(function (j) {
      return (j.elements || []).map(function (e) {
        var t = e.tags, kind = (t.leisure || t.tourism || t.amenity || t.craft || '').replace(/_/g, ' ');
        return { id: 'osm-' + e.type + e.id, title: t.name, vibes: guessVibes(kind + ' ' + t.name), low: null, high: null, energy: 1, setting: t.tourism === 'viewpoint' ? 'out' : 'in',
          town: t['addr:city'] || '', venue: kind.charAt(0).toUpperCase() + kind.slice(1), lat: e.lat || e.center.lat, lon: e.lon || e.center.lon,
          url: t.website || t['contact:website'] || '', desc: '', hours: t.opening_hours ? [t.opening_hours] : null, note: 'Price not published', source: 'osm', verified: true };
      });
    });
  }
  function concierge(req) {
    var k = S.keys.anthropic; if (!k) return Promise.reject(new Error('Add an Anthropic API key on the Profile page to use AI web search.'));
    var prompt = 'Today is ' + new Date().toDateString() + '. Search the web for real date options for a couple near ' + req.home.name + ' within ' + req.radius + ' miles. Total budget for two: $' + req.budget +
      '. Date: ' + req.date + '. Type of date they want: "' + (req.query || 'surprise us') + '". Only include things you found in search results and that are happening or open on that date. ' +
      'Never invent prices, ratings or links; use null when unknown. Finish with a JSON array in a ```json code block of 6 to 10 objects: ' +
      '{"title","venue","town","date":"YYYY-MM-DD or null","time":"HH:MM or null","low":number or null (USD for two),"high":number or null,"priceNote","url","description":"one or two sentences in your own words","reviewNote":"short summary of public reviews with source, or null","vibes":[from ' + window.VIBES.join(',') + ']}';
    var messages = [{ role: 'user', content: prompt }], seen = {}, turns = 0;
    function call() {
      return getJSON('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: S.model, max_tokens: 5000, messages: messages,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', city: req.home.name.split(',')[0], country: 'US' } }] }) }, 'AI search').then(function (j) {
        (j.content || []).forEach(function (b) { if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.forEach(function (r) { seen[r.url] = r.title; }); });
        if (j.stop_reason === 'pause_turn' && ++turns < 4) { messages = [messages[0], { role: 'assistant', content: j.content }]; return call(); }
        var text = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
        var m = text.match(/```json\s*([\s\S]*?)```/) || text.match(/(\[[\s\S]*\])/), arr;
        try { arr = JSON.parse(m[1]); } catch (e) { throw new Error('AI search did not return a readable list. Try again.'); }
        var num = function (x) { return typeof x === 'number' && x >= 0 ? x : null; };
        return { sources: Object.keys(seen).map(function (u) { return { url: u, title: seen[u] }; }), items: arr.map(function (a, i) {
          return { id: 'ai-' + Date.now() + '-' + i, title: String(a.title || 'Idea'), venue: String(a.venue || ''), town: String(a.town || ''), date: a.date || '', time: a.time || '',
            low: num(a.low), high: num(a.high), url: String(a.url || ''), desc: String(a.description || ''), note: String(a.priceNote || ''), reviewNote: a.reviewNote ? String(a.reviewNote) : '',
            vibes: Array.isArray(a.vibes) ? a.vibes.filter(function (v) { return window.VIBES.indexOf(v) > -1; }) : [], energy: 1, setting: 'both', source: 'ai', verified: false, linkSeen: !!seen[a.url] };
        }) };
      });
    }
    return call();
  }
  function geocode(q) {
    return getJSON('https://geocoding-api.open-meteo.com/v1/search?count=5&countryCode=US&name=' + encodeURIComponent(q.split(',')[0].trim()), {}, 'Location search').then(function (j) {
      var want = (q.split(',')[1] || '').trim().toLowerCase(), r = j.results || [];
      var hit = r.filter(function (x) { return want && (x.admin1 || '').toLowerCase().indexOf(want === 'il' ? 'illinois' : want) === 0; })[0] || r[0];
      if (!hit) throw new Error('No town found by that name.');
      return { name: hit.name + ', ' + (hit.admin1 || ''), lat: hit.latitude, lon: hit.longitude };
    });
  }
  window.Live = { key: key, weather: weather, community: community, ticketmaster: ticketmaster, google: google, osm: osm, concierge: concierge, geocode: geocode };
})();
