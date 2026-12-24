(function () {
  var KEY = 'datenight.v1';
  var C = window.CONFIG;
  var defaults = { names: C.partners.slice(), home: C.home, budget: 60, radius: 30, theme: 'dark', keys: {}, model: 'claude-haiku-5-5',
    saved: {}, history: [], likes: {}, seenDaily: {} };
  // loc = where to search right now; follow = track the phone's location (undefined until first asked)
  var state;
  try { state = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { state = Object.assign({}, defaults); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function slim(i) {
    var o = {}; ['id','title','vibes','low','high','energy','setting','town','lat','lon','venue','url','wiki','desc','note','source','date','time','image','verified','atHome','anywhere','months','like','kind','unique','theme','how','own'].forEach(function (k) { if (i[k] !== undefined && i[k] !== '' && i[k] !== null) o[k] = i[k]; });
    if (o.source === 'google') { delete o.image; delete o.desc; }   // Google content is not stored
    return o;
  }
  function taste() {
    var s = {}; window.VIBES.forEach(function (v) { s[v] = 0; });
    function bump(vibes, w) { (vibes || []).forEach(function (v) { if (v in s) s[v] += w; }); }
    Object.keys(state.likes).forEach(function (k) { var l = state.likes[k]; bump(l.v, l.n); });
    Object.keys(state.saved).forEach(function (k) { bump(state.saved[k].vibes, 1.5); });
    state.history.forEach(function (h) { var avg = ((h.r1 || 0) + (h.r2 || 0)) / ((h.r1 ? 1 : 0) + (h.r2 ? 1 : 0) || 1);
      bump(h.item.vibes, (avg ? avg - 3 : 0) + (h.again === 'yes' ? 2 : h.again === 'no' ? -2 : 0.5)); });
    return s;
  }
  function b64(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function unb64(s) { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))); }
  window.Store = { state: state, save: save, slim: slim, taste: taste, encode: b64, decode: unb64,
    replace: function (o) { Object.keys(defaults).forEach(function (k) { if (o[k] !== undefined) state[k] = o[k]; }); save(); } };
})();
