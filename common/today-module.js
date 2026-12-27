
(function () {
  "use strict";
  var today = (typeof window.scheduleToday === "function") ? window.scheduleToday() : null;
  var DOW = "일월화수목금토";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(dateStr) { var x = new Date(dateStr + "T00:00:00"); return (x.getMonth() + 1) + "." + x.getDate() + "(" + DOW[x.getDay()] + ")"; }
  var all = (typeof window.getSearchableContent === "function") ? window.getSearchableContent() : (window.CONTENT_DATA || []);
  function entryOf(id) { for (var i = 0; i < all.length; i++) if (all[i].contentId === id) return all[i]; return null; }

  function thumbOf(id, fallback) { var t = window.contentThumb ? window.contentThumb(id) : null; if (t && t.src) return t; var e = entryOf(id); return { src: (e && e.image) || fallback || "", poster: false }; }
  function coverOf(id, fallback) { return thumbOf(id, fallback).src; }
  function posterCls(id) { return thumbOf(id).poster ? " is-poster" : ""; }

  var qs = new URLSearchParams(location.search);
  var qr = /^qr$/i.test(qs.get("utm_source") || "") || /^offline$/i.test(qs.get("utm_medium") || "");
  if (!qr) { try { qr = sessionStorage.getItem("lp.qr") === "1"; } catch (e) {} }
  else { try { sessionStorage.setItem("lp.qr", "1"); } catch (e) {} }
  if (qr) document.body.classList.add("qr-mode");

  var events = (window.SCHEDULE_DATA || []).filter(function (it) { return !(window.scheduleIsEnded && window.scheduleIsEnded(it, today)) && !(window.contentOffStatus && /종료|휴장/.test(window.contentOffStatus(it, today))); });
  var weekly = (typeof window.resolveWeeklyPrograms === "function") ? window.resolveWeeklyPrograms() : [];
  var weeklyIds = {}, weeklyById = {}; weekly.forEach(function (w) { weeklyIds[w.contentId || w.entry.contentId] = true; weeklyById[w.contentId || w.entry.contentId] = w; });

  var eventsToday = events.filter(function (it) { return !weeklyIds[it.id] && (window.scheduleCoversDate ? window.scheduleCoversDate(it, today) : false); });
  var weeklyToday = weekly.filter(function (w) { return window.weeklyOperatesOn ? window.weeklyOperatesOn(w, today) : false; });

  function dayStateHTML(dow) {
    return (dow === 1 || dow === 2) ? '<span class="today__state today__state--off">월·화 휴무일</span>'
      : (dow >= 5 || dow === 0) ? '<span class="today__state today__state--race">경마일</span>'
      : '<span class="today__state">비경마일</span>';
  }

  function flapDateHTML(d, state) {
    var dow = d.getDay();
    function flaps(str) { return str.split("").map(function (c) { return '<span class="today-board__flap" data-v="' + c + '">' + c + '</span>'; }).join(""); }
    return '<p class="today-board__date" aria-label="' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DOW[dow] + '요일"><span aria-hidden="true">' +
      flaps(String(d.getMonth() + 1)) + '<span class="today-board__unit">월</span>' + flaps(String(d.getDate())) + '<span class="today-board__unit">일</span>' +
      '<span class="today-board__flap" data-dow data-v="' + DOW[dow] + '">' + DOW[dow] + '</span></span>' + state + '</p>';
  }

  function flapIn(el, watch) {
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (still || !window.IntersectionObserver || !watch) return;
    function flip(f, from, to, ms) {
      f.style.setProperty("--flap-ms", (ms / 2) + "ms");
      f.innerHTML = to + '<span class="today-board__leaf today-board__leaf--keep">' + from + '</span>' +
        '<span class="today-board__leaf today-board__leaf--fall">' + from + '</span><span class="today-board__leaf today-board__leaf--land">' + to + '</span>';
    }
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      Array.prototype.forEach.call(el.querySelectorAll(".today-board__flap"), function (f, k) {
        var set = f.hasAttribute("data-dow") ? DOW : "0123456789", v = f.getAttribute("data-v"), at = set.indexOf(v);
        if (at < 0) return;
        var steps = 3 + (k % 2), n = 0, ms = 440, shown = v;
        setTimeout(function next() {
          n++;
          var to = set.charAt((at - (steps - n) + set.length * 2) % set.length);
          flip(f, shown, to, ms); shown = to;
          if (n < steps) setTimeout(next, ms + 70); else setTimeout(function () { f.textContent = v; }, ms + 60);
        }, k * 140);
      });
    }, { threshold: .6 });
    io.observe(watch);
  }

  function board(el, opts) {
    if (!el || !today) return null;
    opts = opts || {};
    var skip = opts.exclude || {}, max = qr ? 8 : (opts.max || window.TODAY_BOARD_MAX || 2);
    var d = new Date(today + "T00:00:00"), dow = d.getDay();
    var places = window.todayOpenPlaces(today);
    var regions = window.REGION_DATA ? window.REGION_DATA.slice().sort(function (a, b) { return a.order - b.order; }) : [];
    function labelOf(id) { for (var i = 0; i < regions.length; i++) if (regions[i].regionId === id) return regions[i].label; return ""; }
    function view(x) {
      if (x.weekly) { var e = x.weekly.entry; return { id: x.id, title: e.title, region: e.region, cat: e.category || "", meta: e.hoursSummary || "", url: e.detailUrl || "", img: coverOf(e.contentId, e.image), cls: posterCls(e.contentId) }; }
      var it = x.event, label = it.dateLabelOverride || (fmt(it.date) + (it.endDate && it.endDate !== it.date ? "~" + fmt(it.endDate) : ""));
      return { id: x.id, title: it.title, region: it.region, cat: "행사", meta: label, url: it.url, img: coverOf(it.id, it.desktopBannerImage), cls: posterCls(it.id) };
    }

    function tickLine(label, count) {
      if (!count) return '<b>오늘은 쉬어가는 날</b>' + esc(label);
      if (label) return '<b>오늘 여는 곳 ' + count + '곳</b>' + esc(label);
      var by = {}; places.forEach(function (x) { by[x.region] = (by[x.region] || 0) + 1; });
      return '<b>오늘 여는 곳 ' + count + '곳</b>' + esc(regions.filter(function (r) { return by[r.label]; }).map(function (r) { return r.label + " " + by[r.label]; }).join(" · "));
    }

    var state = dayStateHTML(dow);
    var lines = [tickLine("", places.length)];
    if (dow >= 5 || dow === 0) lines.push('<b>입장 2,000원</b>제주목장 무료');
    el.innerHTML =
      '<div class="today-board__head">' +
        flapDateHTML(d, state) +
        '<p class="today-board__tick">' + lines.map(function (l) { return '<span>' + l + '</span>'; }).join("") + '</p>' +
      '</div>' +
      '<div class="today-board__body">' +
        '<ol class="soon-list"></ol>' +
        '<a class="today__btn today__btn--primary today-board__all" href="../hub/play-now.html?view=all">PLAY NOW 전체 일정 보기<i class="ico ico--chevron-right" aria-hidden="true"></i></a>' +
      '</div>';
    if (qr) el.classList.add("today-board--qr");

    var list = el.querySelector(".soon-list");
    function render(regionId) {
      var regionLabel = regionId && regionId !== "all" ? labelOf(regionId) : "";
      var got = window.todayOpenPick(places, regionLabel, skip, max), show = got.shown.map(view);
      var first = el.querySelector(".today-board__tick span"); if (first) first.innerHTML = tickLine(regionLabel, got.count);
      list.innerHTML = show.map(function (x) {
        return '<li class="soon-list__item"><a class="soon-list__link" href="' + x.url + '" data-content-id="' + esc(x.id) + '">' +
          '<span class="soon-list__thumb' + (x.cls || "") + '"' + (x.img ? ' style="--img:url(' + x.img + ')"' : '') + '></span>' +
          '<span class="soon-list__body"><span class="soon-list__title">' + esc(x.title) + '</span>' +
          '<span class="soon-list__meta"><i class="today-board__dot" aria-hidden="true"></i>' + esc([x.cat, x.region, x.meta].filter(Boolean).join(" · ")) + '</span></span>' +
          '<i class="ico ico--chevron-right" aria-hidden="true"></i></a></li>';
      }).join("");
      list.hidden = !show.length;
      el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
    }

    var rows = el.querySelector(".today-board__tick").children, cur = 0;
    function turn(n) {
      var prev = rows[cur];
      Array.prototype.forEach.call(rows, function (r, k) { r.classList.toggle("is-out", k === cur && k !== n); r.classList.toggle("is-on", k === n); });
      if (prev && cur !== n) setTimeout(function () { prev.classList.remove("is-out"); }, 600);
      cur = n;
    }
    turn(0);
    if (rows.length > 1) setInterval(function () { if (!document.hidden && el.offsetParent) turn((cur + 1) % rows.length); }, 3200);

    flapIn(el, el.querySelector(".today-board__head"));
    return render;
  }

  function rowStatus(it) {
    var w = weeklyById[it.id];
    if (w && window.weeklyOperatesOn && !window.weeklyOperatesOn(w, today)) return "이번주";
    return window.scheduleDisplayStatus ? window.scheduleDisplayStatus(it, today) : it.status;
  }

  function soonRows() {

    return events.filter(function (it) {
      var w = weeklyById[it.id];
      if (!w) return true;
      var e = entryOf(it.id);
      if (e && e.detailUrl && String(it.url).split(/[?#]/)[0] !== String(e.detailUrl).split(/[?#]/)[0]) return false;
      return window.weeklyOperatesThisWeek ? window.weeklyOperatesThisWeek(w, today) : true;
    }).sort(function (a, b) {
      var ra = window.statusRank ? window.statusRank(rowStatus(a)) : 9;
      var rb = window.statusRank ? window.statusRank(rowStatus(b)) : 9;
      if (ra !== rb) return ra - rb;
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
  }
  function dateLabel(it) {
    if (it.dateLabelOverride) return it.dateLabelOverride;
    return fmt(it.date) + (it.endDate && it.endDate !== it.date ? "~" + fmt(it.endDate) : "");
  }
  function soon(el, n) {
    if (!el || !today) return 0;
    var rows = soonRows().slice(0, n || 6);
    el.innerHTML = rows.map(function (it) {
      var label = dateLabel(it);
      var st = rowStatus(it);
      var wd = (st === "이번주" && !weeklyById[it.id] && window.scheduleWeekdayLabel) ? window.scheduleWeekdayLabel(it, today) : null;
      var badge = (wd && wd !== "이번주") ? '<span class="badge badge--on">' + wd + '</span>' : (window.statusBadgeHTML ? window.statusBadgeHTML(st) : "");
      var img = coverOf(it.id, it.desktopBannerImage);
      return '<li class="soon-list__item"><a class="soon-list__link" href="' + it.url + '" data-content-id="' + esc(it.id) + '">' +
        '<span class="soon-list__thumb' + posterCls(it.id) + '"' + (img ? ' style="--img:url(' + img + ')"' : '') + '></span>' +
        '<span class="soon-list__body"><span class="soon-list__title">' + esc(it.title) + '</span>' +
        '<span class="soon-list__meta">' + esc(label) + (it.hideRegionInMeta ? '' : ' · ' + esc(it.region)) + '</span></span>' + badge + '</a></li>';
    }).join("");
    return rows.length;
  }

  function now(el, n) {
    if (!el || !today) return 0;
    var rows = eventsToday.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).map(function (it) {
      var label = fmt(it.date) + (it.endDate && it.endDate !== it.date ? "~" + fmt(it.endDate) : "");
      if (it.dateLabelOverride) label = it.dateLabelOverride;
      var st = window.scheduleDisplayStatus ? window.scheduleDisplayStatus(it, today) : it.status;
      return { id: it.id, url: it.url, title: it.title, meta: label + (it.hideRegionInMeta ? "" : " · " + it.region), img: coverOf(it.id, it.desktopBannerImage), cls: posterCls(it.id), badge: window.statusBadgeHTML ? window.statusBadgeHTML(st) : "" };
    }).concat(weeklyToday.map(function (w) {
      var e = w.entry;
      return { id: e.contentId, url: e.detailUrl || "", title: e.title, meta: (e.hoursSummary ? e.hoursSummary + " · " : "") + e.region, img: coverOf(e.contentId, e.image), cls: posterCls(e.contentId), badge: '<span class="badge badge--on">오늘 운영</span>' };
    })).slice(0, n || 2);
    el.innerHTML = rows.map(function (r) {
      return '<li class="soon-list__item"><a class="soon-list__link" href="' + r.url + '" data-content-id="' + esc(r.id) + '">' +
        '<span class="soon-list__thumb' + (r.cls || "") + '"' + (r.img ? ' style="--img:url(' + r.img + ')"' : '') + '></span>' +
        '<span class="soon-list__body"><span class="soon-list__title">' + esc(r.title) + '</span>' +
        '<span class="soon-list__meta">' + esc(r.meta) + '</span></span>' + r.badge + '</a></li>';
    }).join("");
    return rows.length;
  }

  function lazy() {
    var io = window.IntersectionObserver ? (lazy._io || (lazy._io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var t = e.target; t.style.setProperty("--img", t.getAttribute("data-lazy-img")); t.removeAttribute("data-lazy-img"); io.unobserve(t); } });
    }, { rootMargin: "600px 0px" }))) : null;
    var sel = ".card__media[style*='--img'], .soon-list__thumb[style*='--img'], .playnow__thumb[style*='--img'], .detail-gallery__item[style*='--img']";
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (t) {
      if (!io || t.hasAttribute("data-lazy-img")) return;
      var v = t.style.getPropertyValue("--img"); if (!v) return;
      t.setAttribute("data-lazy-img", v); t.style.removeProperty("--img");

      var r = t.getBoundingClientRect();
      if (r.bottom > -600 && r.top < (window.innerHeight || 800) + 600) { t.style.setProperty("--img", v); t.removeAttribute("data-lazy-img"); return; }
      io.observe(t);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".hero__slide img, .card__media img, .card__media--fit img, .detail-gallery__yt-bg, .detail-gallery__yt-thumb"), function (img, i) {
      if (img.closest(".hero__slide.is-active")) { img.setAttribute("fetchpriority", "high"); return; }
      if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
      img.setAttribute("decoding", "async");
    });
  }

  window.lpToday = { today: today, board: board, soon: soon, now: now, qr: qr, lazy: lazy, openCount: eventsToday.length + weeklyToday.length };

  if (document.body.classList.contains("detail-page") && today) {
    var main = document.querySelector("main");
    if (main) {
      var sec = document.createElement("section");
      sec.className = "section container detail-today"; sec.id = "detailToday";
      var band = document.createElement("div"); band.className = "section-divider container"; band.setAttribute("aria-hidden", "true");

      var visitSec = null; Array.prototype.forEach.call(main.querySelectorAll("section"), function (s) { if (s.querySelector(".visit") && !visitSec) visitSec = s; });
      if (visitSec) { main.insertBefore(band, visitSec); main.insertBefore(sec, visitSec); } else { main.appendChild(band); main.appendChild(sec); }
      var selfMedia = document.querySelector(".detail-hero__media[data-content-id]");
      var selfId = selfMedia ? selfMedia.getAttribute("data-content-id") : null;
      var pcMq = window.matchMedia("(min-width:998px)");
      var moreIcon = '<i class="ico ico--chevron-right" aria-hidden="true"></i>';
      var day = new Date(today + "T00:00:00");
      var headHTML = '<header class="section__head section__head--sub"><h2>오늘 · 이번 주 렛츠런파크</h2></header>';
      function fileOf(href) { return String(href || "").split(/[?#]/)[0].split("/").pop(); }

      function shownAbove() {
        var seen = {};
        Array.prototype.forEach.call(document.querySelectorAll("section[data-related]:not([hidden]) .card[href]"), function (a) { seen[fileOf(a.getAttribute("href"))] = true; });
        return seen;
      }
      function drawCards() {
        var seen = shownAbove();
        var rows = soonRows().filter(function (it) { return it.id !== selfId && !seen[fileOf(it.url)]; }).slice(0, 3);
        sec.innerHTML = headHTML +
          '<div class="rail rail--quad"><div class="rail__track">' +
          '<div class="today-board detail-today__tile"><div class="today-board__head">' + flapDateHTML(day, dayStateHTML(day.getDay())) + '</div>' +
          '<a class="today__btn today__btn--primary detail-today__go" href="../hub/play-now.html?view=all">전체 일정 보기' + moreIcon + '</a></div>' +
          rows.map(function (it) {
            var e = entryOf(it.id);
            return window.cardHTML({
              size: "pick",
              href: it.url,
              attrs: ' data-content-id="' + esc(it.id) + '"',
              image: coverOf(it.id, it.desktopBannerImage),
              poster: !!posterCls(it.id),
              region: it.region,
              kind: e && window.cardKind ? window.cardKind(e) : null,
              title: esc(it.title),
              desc: esc((e && e.shortDescription) || it.description || ""),
              meta: esc(dateLabel(it)),
              metaIcon: "date",
              status: rowStatus(it)
            });
          }).join("") + '</div></div>';
        flapIn(sec, sec.querySelector(".detail-today__tile"));
        return rows.length;
      }
      function drawList() {
        sec.innerHTML = headHTML +
          '<div class="today-board detail-today__board is-in"><div class="today-board__head">' + flapDateHTML(day, dayStateHTML(day.getDay())) + '</div>' +
          '<div class="today-board__body"><ol class="soon-list" id="detailSoonList"></ol>' +
          '<a class="today__btn today__btn--primary today-board__all" href="../hub/play-now.html?view=all">전체 일정 보기' + moreIcon + '</a></div></div>';
        soon(document.getElementById("detailSoonList"), 5);
        if (selfId) { var selfRow = sec.querySelector('[data-content-id="' + selfId + '"]'); if (selfRow) selfRow.parentNode.remove(); }
        var items = sec.querySelectorAll(".soon-list__item");
        for (var k = 4; k < items.length; k++) items[k].remove();
        flapIn(sec, sec.querySelector(".today-board__head"));
        return Math.min(items.length, 4);
      }
      function draw() {
        var n = (pcMq.matches && window.cardHTML) ? drawCards() : drawList();
        sec.hidden = !n; band.hidden = !n;
        lazy();
      }
      draw();

      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { if (pcMq.matches) draw(); });
      if (pcMq.addEventListener) pcMq.addEventListener("change", draw); else if (pcMq.addListener) pcMq.addListener(draw);
    }
  }
})();
