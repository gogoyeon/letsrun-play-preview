

window.WEEKLY_PROGRAM_DATA = [

  { contentId: "letsrun-tour",       days: [6, 0], period: { end: "2026-11-29" } },
  { contentId: "secret-way-tour",    days: [6, 0], period: { start: "2026-09-12", end: "2026-11-29" } },
  { contentId: "pony-forest-busan",  days: [6, 0], period: { end: "2026-12-06", offLabel: "휴장" } },
  { contentId: "pony-forest-jeju",   days: [6, 0] },
  { contentId: "nol-lounge",         days: [6, 0] },
  { contentId: "nol-lounge-plus",    days: [6, 0] },
  { contentId: "mall-friends-store", days: [6, 0] },
  { contentId: "riding-class",       days: [6, 0] },
  { contentId: "horse-island",       days: [6, 0] },
  { contentId: "derby-pass",         days: [6] },
  { contentId: "adventure-playground", days: [6, 0] },

  { contentId: "park-golf",          days: [4, 5, 6, 0] },

  { contentId: "horse-museum",       days: [3, 4, 5, 6, 0] },
  { contentId: "reckless-memorial",  days: [3, 4, 5, 6, 0] },
  { contentId: "pony-experience",    days: [3, 4, 5, 6, 0], period: { end: "2026-12-06" } },

  { contentId: "jeju-camellia-trail", days: [3, 4, 5, 6, 0] },

  { contentId: "slow-pony-cafe",     days: [5, 6, 0], period: { end: "2026-12-06" } },
  { contentId: "ranch-tractor-tour", days: [5, 6, 0], period: { start: "2026-04-01", end: "2026-11-30" } },
  { contentId: "ranch-olle-trail",   days: [5, 6, 0] },
  { contentId: "sled-hill",          days: [5, 6, 0] },
  { contentId: "forest-trail",       days: [5, 6, 0] },
  { contentId: "riding-class-busan", days: [5, 6, 0] },
  { contentId: "mongsaengi-class",   days: [5, 6, 0] },
  { contentId: "derby-land",         days: [5, 6, 0] },
  { contentId: "pony-land",          days: [5, 6, 0] },
  { contentId: "rookie-zone",        days: [5, 6, 0] }
];

window.resolveWeeklyPrograms = function () {
  var all = (typeof window.getSearchableContent === "function")
    ? window.getSearchableContent()
    : (window.CONTENT_DATA || []);
  return (window.WEEKLY_PROGRAM_DATA || []).map(function (w) {
    var entry = all.filter(function (c) {
      return c.contentId === w.contentId && c.published !== false;
    })[0];
    return entry ? { entry: entry, days: w.days, period: w.period || null, contentId: w.contentId } : null;
  }).filter(Boolean);
};

function weeklyToday(today) {
  return today || (typeof window.scheduleToday === "function" ? window.scheduleToday() : "");
}

window.weeklyInPeriod = function (w, dateStr) {
  if (!w.period) return true;
  return (!w.period.start || w.period.start <= dateStr) && (!w.period.end || dateStr <= w.period.end);
};

window.contentOffStatus = function (c, today) {
  if (!c || c.category === "행사") return "";
  today = weeklyToday(today);
  var id = c.contentId || c.id;
  var sch = (window.SCHEDULE_DATA || []).filter(function (i) { return i.id === id; })[0];
  if (sch && typeof window.scheduleIsEnded === "function" && window.scheduleIsEnded(sch, today)) return "종료";
  if (sch && typeof window.scheduleIsClosure === "function" && window.scheduleIsClosure(sch)) return window.scheduleDdayStatus(sch, today);
  var w = (window.WEEKLY_PROGRAM_DATA || []).filter(function (x) { return x.contentId === id; })[0];
  if (w && w.period && today) {
    if (w.period.end && today > w.period.end) return w.period.offLabel === "휴장" ? "휴장" : "종료";
    if (w.period.start && today < w.period.start) return "예정";
  }
  if (/휴장/.test(c.hoursSummary || "")) return "휴장";
  return "";
};

window.contentOffLabel = function (c, today) {
  var s = window.contentOffStatus(c, today);
  if (s !== "종료") return s;
  var id = c.contentId || c.id, w = (window.WEEKLY_PROGRAM_DATA || []).filter(function (x) { return x.contentId === id; })[0];
  if (w && w.period && w.period.offLabel) return w.period.offLabel;
  return /미운영/.test(c.hoursSummary || "") ? "미운영" : s;
};

window.weeklyOperatesOn = function (w, dateStr) {
  var dow = new Date(dateStr + "T00:00:00").getDay();
  return w.days.indexOf(dow) !== -1 && window.weeklyInPeriod(w, dateStr);
};

window.todayOpenPlaces = function (today) {
  today = weeklyToday(today);
  var sched = window.SCHEDULE_DATA || [], weekly = window.resolveWeeklyPrograms(), weeklyIds = {}, startOf = {}, list = [];
  sched.forEach(function (it) { startOf[it.id] = it.date || ""; });
  weekly.forEach(function (w) { weeklyIds[w.contentId] = true; });
  weekly.forEach(function (w) {
    if (!window.weeklyOperatesOn(w, today)) return;
    list.push({ id: w.contentId, region: w.entry.region, cat: w.entry.category || "", start: (w.period && w.period.start) || startOf[w.contentId] || "", weekly: w });
  });
  sched.forEach(function (it) {
    if (weeklyIds[it.id]) return;
    if (typeof window.scheduleIsEnded === "function" && window.scheduleIsEnded(it, today)) return;
    if (/종료|휴장/.test(window.contentOffStatus(it, today))) return;
    if (typeof window.scheduleCoversDate !== "function" || !window.scheduleCoversDate(it, today)) return;
    list.push({ id: it.id, region: it.region, cat: "행사", start: it.date || "", event: it });
  });
  var dated = list.filter(function (x) { return x.start; }).sort(function (a, b) { return a.start < b.start ? 1 : a.start > b.start ? -1 : 0; });
  var rest = list.filter(function (x) { return !x.start; });
  return dated.concat(rest.filter(function (x) { return x.cat === "체험"; }), rest.filter(function (x) { return x.cat !== "체험"; }));
};

window.TODAY_BOARD_MAX = 2;
window.todayOpenPick = function (places, regionLabel, inBanner, max) {
  inBanner = inBanner || {};
  var pool = regionLabel ? places.filter(function (x) { return x.region === regionLabel || x.region === "전국"; }) : places;
  var shown = pool.filter(function (x) { return !inBanner[x.id]; }).concat(pool.filter(function (x) { return inBanner[x.id]; })).slice(0, max || window.TODAY_BOARD_MAX);
  return { count: pool.length, shown: shown, more: pool.length - shown.length };
};

window.weeklyOperatesThisWeek = function (w, today) {
  today = weeklyToday(today);
  if (typeof window.scheduleWeekRange !== "function") return true;
  var r = window.scheduleWeekRange(today);
  var d = new Date(r.start + "T00:00:00");
  for (var i = 0; i < 7; i++) {
    var ds = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    if (window.weeklyOperatesOn(w, ds)) return true;
    d.setDate(d.getDate() + 1);
  }
  return false;
};
