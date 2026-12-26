
window.TASTE_FEATURED_DATA = {
  "outing":     ["pony-experience", "horse-museum", "pony-forest-busan", "adventure-playground", "sled-hill", "magic-pony"],
  "date":       ["nol-lounge", "slow-pony-cafe", "forest-trail", "park-golf", "secret-way-tour", "nol-lounge-plus"],
  "horse-bond": ["secret-way-tour", "mall-friends-store", "horse-island", "ranch-tractor-tour", "letsrun-tour", "pony-forest-jeju"],
  "racing":     ["riding-class", "riding-class-busan", "mongsaengi-class", "reckless-memorial", "horse-museum", "nol-lounge"]
};

window.resolveTasteCards = function (themeId, regionId, limit, avoid) {
  var all = typeof window.getSearchableContent === "function" ? window.getSearchableContent() : (window.CONTENT_DATA || []);
  var byId = {};
  all.forEach(function (c) { if (c.published !== false) byId[c.contentId] = c; });
  var picked = [], seen = {};
  function push(c) {
    if (!c || seen[c.contentId]) return;
    if (regionId && regionId !== "all" && window.regionIdOf && window.regionIdOf(c.region) !== regionId) return;
    seen[c.contentId] = true;
    picked.push(c);
  }
  ((window.TASTE_FEATURED_DATA || {})[themeId] || []).forEach(function (id) { push(byId[id]); });
  all.forEach(function (c) {
    if (c.published === false) return;
    if ((c.theme || []).indexOf(themeId) > -1) push(c);
  });
  var n = limit || 4, skip = {};
  (avoid || []).forEach(function (id) { skip[id] = true; });
  var fresh = picked.filter(function (c) { return !skip[c.contentId]; });
  var dup = picked.filter(function (c) { return skip[c.contentId]; });

  var list = fresh.concat(dup), off = function (c) { return window.contentOffStatus && window.contentOffStatus(c) ? 1 : 0; };
  return list.filter(function (c) { return !off(c); }).concat(list.filter(off)).slice(0, n);
};

window.resolveTasteGroups = function (themeIds, regionId, limit, avoid) {
  var n = limit || 4, used = {}, groups = {}, featured = window.TASTE_FEATURED_DATA || {};
  function ended(c) { return !!(c.date && window.scheduleIsEnded && window.scheduleIsEnded(c)); }
  function off(c) { return !!(window.contentOffStatus && window.contentOffStatus(c)); }
  function take(id, list) {
    list.forEach(function (c) { if (groups[id].length < n && !used[c.contentId]) { used[c.contentId] = true; groups[id].push(c); } });
  }
  var pools = {};
  themeIds.forEach(function (id) {
    var all = window.resolveTasteCards(id, regionId, 99, avoid), live = all.filter(function (c) { return !ended(c); });
    pools[id] = live.length ? live : all;
    groups[id] = [];
  });

  themeIds.forEach(function (id) {
    take(id, pools[id].filter(function (c) {
      return !off(c) && ((featured[id] || []).indexOf(c.contentId) > -1 || !themeIds.some(function (t) { return t !== id && (featured[t] || []).indexOf(c.contentId) > -1; }));
    }));
  });
  themeIds.forEach(function (id) { take(id, pools[id].filter(function (c) { return !off(c); })); });
  themeIds.forEach(function (id) { take(id, pools[id]); if (!groups[id].length) groups[id] = pools[id].slice(0, n); });
  return groups;
};
