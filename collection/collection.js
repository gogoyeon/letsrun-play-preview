
(function () {
  "use strict";

  var TOPICS = {
    taste: {
      title: "취향대로 둘러보기",
      desc: "원하는 분위기와 목적에 맞게 콘텐츠를 골라보세요",
      source: "content", category: null, filters: ["region", "theme"], tab: null, parent: "home", filtersBelowTitle: true
    },
    places: {
      title: "공간·시설",
      desc: "렛츠런파크와 목장의 공간과 시설",
      source: "content", category: "시설", filters: ["region", "facilityType", "open"], tab: "places", groupBy: "region"
    },
    experience: {
      title: "체험",
      desc: "렛츠런파크와 목장의 지역별 체험 프로그램",
      source: "content", category: "체험", filters: ["region", "open"], tab: "experience", groupBy: "region"
    },
    event: {
      title: "행사", listTitle: "행사 모아보기",
      desc: "진행 중인 행사와 지난 행사를 날짜순으로 탐색",
      source: "event", filters: ["region", "year"], tab: "event", regionControl: "dropdown"
    },
    story: {
      title: "SNS",
      desc: "현장 사진과 소식, 유튜브·인스타그램 글이 쌓이는 곳",
      source: "story", filters: ["channel"], tab: "story"
    },
    live: null,
    course: {
      title: "코스로 즐기기",
      desc: "지역별 추천 코스",
      source: "course", filters: [], tab: null
    },
    all: {
      title: "전체", listTitle: "전체",
      desc: "체험·행사·공간·시설·SNS를 한 번에",
      source: "content", category: null, filters: ["region", "open"], tab: "all", regionControl: "dropdown", groupBy: "category"
    }
  };
  TOPICS.live = TOPICS.story;
  var PAGE_SIZE = 12;
  var GROUP_ROWS = 2;
  var CARD_SEL = ".coll__grid > *, .coll__rows > *";

  function topicKey() {
    var m = /[?&]topic=([^&]+)/.exec(window.location.search);
    var key = m ? decodeURIComponent(m[1]) : "";

    return Object.prototype.hasOwnProperty.call(TOPICS, key) ? key : "experience";
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function mediaCardHTML(m) {

    var d = String(m.publishedDate || "");
    return window.snsCardHTML(m, { wide: true, metaIcon: "date", attrs: ' data-year="' + esc(d.slice(0, 4)) + '"', meta: d ? d.slice(0, 4) + "." + (+d.slice(5, 7)) + "." + (+d.slice(8, 10)) : "" });
  }

  function courseCardHTML(c) {
    return (
      '<a class="course coll__course" href="' + esc(c.detailUrl) + '"' +
        ' style="--c1:' + esc(c.c1) + ";--c2:" + esc(c.c2) + '">' +
        '<span class="course__title">' + esc(c.title) + "</span>" +
        '<span class="course__meta">' + esc(c.summary) + "</span>" +
      "</a>"
    );
  }

  function itemsFor(topic) {
    if (topic.source === "media") {
      return (window.MEDIA_DATA || []).filter(function (m) { return m.published; });
    }
    if (topic.source === "course") {
      return window.COURSE_DATA || [];
    }
    if (topic.source === "event") {

      return (window.SCHEDULE_DATA || []).filter(function (i) { return i.category === "행사"; });
    }
    if (topic.source === "story") {

      var posts = (window.STORY_DATA || []).filter(function (p) { return p.published !== false; })
        .map(function (p) { return { kind: "post", date: p.eventDate || p.publishedAt, post: p }; });
      var clips = (window.MEDIA_DATA || []).filter(function (m) { return m.published; })
        .map(function (m) { return { kind: "clip", date: m.publishedDate, media: m }; });
      return posts.concat(clips).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    }

    if (typeof window.getSearchableContent !== "function") {
      console.error("[LETSRUN PLAY] 콘텐츠 Registry를 불러오지 못했습니다 — common/content-data.js 로드를 확인하세요.");
      return [];
    }

    return window.getSearchableContent().filter(function (c) {
      return !topic.category || c.category === topic.category;
    });
  }

  function monthKey(ds) { return ds ? ds.slice(0, 7).replace("-", ".") : ""; }

  function categoryGroups(items) {
    var today = window.scheduleToday ? window.scheduleToday() : "";
    var g = [];
    function push(title, list, card, layout) { if (list.length) g.push({ title: title, sub: true, paged: "self", items: list, card: card, layout: layout }); }
    var ev = items.filter(function (c) { return c.category === "행사"; }).sort(function (a, b) {
      var ea = !!(window.scheduleIsEnded && window.scheduleIsEnded(a, today)), eb = !!(window.scheduleIsEnded && window.scheduleIsEnded(b, today));
      if (ea !== eb) return ea ? 1 : -1;
      if (!ea) return liveEventOrder(a, b, today);
      var ae = window.scheduleEndOf(a), be = window.scheduleEndOf(b);
      return ae < be ? 1 : ae > be ? -1 : 0;
    });
    push("행사", ev, window.contentCardHTML);
    push("체험", listOrder(items.filter(function (c) { return c.category === "체험"; }), true), window.contentCardHTML);
    push("공간 · 시설", listOrder(items.filter(function (c) { return c.category === "시설"; }), true), window.contentCardHTML);
    push("SNS", itemsFor(TOPICS.story), function (it) { return it.kind === "clip" ? mediaCardHTML(it.media) : storyCardHTML(it.post); });
    return g;
  }

  function listRank(c, today) {
    if (c.date && window.scheduleIsEnded && window.scheduleIsEnded(c, today)) return 3;
    var lab = window.contentOffLabel ? window.contentOffLabel(c, today) : ((window.contentOffStatus && window.contentOffStatus(c, today)) ? "종료" : "");
    if (lab === "종료") return 3;
    if (lab === "예정") return 1;
    if (lab) return 2;
    if (c.date && today && c.date > today) return 1;
    return 0;
  }
  function listOrder(items, newestFirst) {
    var today = window.scheduleToday ? window.scheduleToday() : "";
    return items.map(function (c, i) { return { c: c, i: i, r: listRank(c, today), d: c.date || "" }; })
      .sort(function (a, b) {
        if (a.r !== b.r) return a.r - b.r;
        if (a.r === 1 && a.d && b.d && a.d !== b.d) return a.d < b.d ? -1 : 1;
        if (newestFirst && a.r !== 1) {
          if (!!a.d !== !!b.d) return a.d ? -1 : 1;
          if (a.d !== b.d) return a.d < b.d ? 1 : -1;
        }
        return a.i - b.i;
      })
      .map(function (x) { return x.c; });
  }

  function liveEventOrder(a, b, today) {
    var as = a.date <= today, bs = b.date <= today;
    if (as !== bs) return as ? -1 : 1;
    if (a.date === b.date) return 0;
    return as ? (a.date < b.date ? 1 : -1) : (a.date < b.date ? -1 : 1);
  }
  function regionGroups(items, topic) {
    var g = [];
    var open = openTodayIds();

    var slots = { region: false, kind: topic.category === "체험" ? false : undefined };
    function card(c) { return window.contentCardHTML(c, slots, { status: open[c.contentId] ? "오늘 운영" : "", reserve: true }); }
    (window.activeRegions ? window.activeRegions() : []).forEach(function (r) {
      var list = listOrder(items.filter(function (c) { return c.region === r.label; }), true);
      if (list.length) g.push({ title: r.label, sub: true, items: list, card: card });
    });
    return g;
  }

  function openTodayIds() {
    var today = window.scheduleToday ? window.scheduleToday() : "", ids = {};
    if (!today) return ids;
    ((typeof window.resolveWeeklyPrograms === "function") ? window.resolveWeeklyPrograms() : []).forEach(function (w) {
      if (window.weeklyOperatesOn && window.weeklyOperatesOn(w, today)) ids[w.contentId] = true;
    });
    (window.SCHEDULE_DATA || []).forEach(function (i) {
      if (i.category === "행사" && window.scheduleCoversDate && window.scheduleCoversDate(i, today)) ids[i.id] = true;
    });
    return ids;
  }

  function sectionsFor(topic, items) {
    if (topic.groupBy === "category") return categoryGroups(items);
    if (topic.groupBy === "region") return regionGroups(items, topic);
    if (topic.source === "event") {

      var today = window.scheduleToday ? window.scheduleToday() : "";
      var live = [], past = [];
      items.forEach(function (i) { (window.scheduleIsEnded && window.scheduleIsEnded(i, today) ? past : live).push(i); });
      live.sort(function (a, b) { return liveEventOrder(a, b, today); });
      past.sort(function (a, b) { var ae = window.scheduleEndOf(a), be = window.scheduleEndOf(b); return ae < be ? 1 : ae > be ? -1 : 0; });
      var groups = [];
      if (live.length) groups.push({ title: "진행 · 예정", items: live, layout: "list", lead: true, card: eventRowHTML });
      var byMonth = {};
      past.forEach(function (i) {
        var k = monthKey(window.scheduleEndOf(i));
        if (!byMonth[k]) { byMonth[k] = []; groups.push({ title: k, part: "지난 행사", items: byMonth[k], paged: true, layout: "list", card: eventRowHTML }); }
        byMonth[k].push(i);
      });
      return groups;
    }

    if (topic.source === "story") {
      var byYear = {}, years = [];
      items.forEach(function (it) {
        var y = (it.date || "").slice(0, 4);
        if (!byYear[y]) { byYear[y] = []; years.push({ title: y, sub: true, foldInOrder: true, items: byYear[y], paged: true }); }
        byYear[y].push(it);
      });
      return years;
    }

    return [{ title: "", items: topic.source === "content" ? listOrder(items, false) : items, paged: false }];
  }

  function storyCardHTML(p) {
    var kind = (window.STORY_TYPE_LABEL || {})[p.type] || p.type || "";
    var d = p.eventDate || p.publishedAt || "";
    var dateLabel = d ? (parseInt(d.slice(5, 7), 10) + "." + parseInt(d.slice(8, 10), 10)) : "";
    var href = p.url || ("../story/story.html?id=" + encodeURIComponent(p.id));

    return window.cardHTML({
      size: "pick",
      cls: "card--story",
      href: esc(href),
      external: !!p.url,
      attrs: ' data-region="' + esc(p.region ? (window.regionIdOf ? window.regionIdOf(p.region) : p.region) : "") + '" data-year="' + esc(d.slice(0, 4)) + '"',
      image: p.heroImage ? esc(p.heroImage) : "",
      region: p.region ? esc(p.region) : "",
      title: esc(p.title),
      desc: p.summary ? esc(p.summary) : "",
      meta: [kind, dateLabel].filter(Boolean).join(" · "),
      slots: { kind: false }
    });
  }

  function cardHTMLFor(topic, item) {
    if (topic.source === "story") return item.kind === "clip" ? mediaCardHTML(item.media) : storyCardHTML(item.post);
    if (topic.source === "course") return courseCardHTML(item);
    if (topic.source === "event" && window.eventCardHTML) return window.eventCardHTML(item);
    return window.contentCardHTML ? window.contentCardHTML(item) : "";
  }

  function buildFilters(topic, list) {
    var wrap = document.getElementById("collFilters");
    if (!wrap || !topic.filters.length) return;
    wrap.hidden = false;
    wrap.className = "coll__filters filter-rows";
    wrap.innerHTML = "";

    var state = { region: "all", theme: "all", facilityType: "all", channel: "all", year: "all", open: false };

    if (topic.parent === "home") {
      if (window.homeRegionPref) state.region = window.homeRegionPref.current();
      if (window.homeTastePref) state.theme = window.homeTastePref.current() || "all";
    }

    function apply() {
      var any = false;
      Array.prototype.forEach.call(list.querySelectorAll(CARD_SEL), function (card) {
        var okRegion = state.region === "all" || card.getAttribute("data-region") === state.region;
        var okTheme = state.theme === "all" || (card.getAttribute("data-theme") || "").split(" ").indexOf(state.theme) > -1;
        var okType = state.facilityType === "all" || card.getAttribute("data-type") === state.facilityType;
        var okChannel = state.channel === "all" || card.getAttribute("data-channel") === state.channel;
        var okYear = state.year === "all" || card.getAttribute("data-year") === state.year;
        var okOpen = !state.open || card.getAttribute("data-open-today") === "1";
        var show = okRegion && okTheme && okType && okChannel && okYear && okOpen;
        card.hidden = !show;
        if (show && !card.hasAttribute("data-paged")) any = true;
      });

      var moreBtn = document.getElementById("collMore");
      if (moreBtn && moreBtn.hasAttribute("data-paging")) {
        if (!any) {
          Array.prototype.slice.call(list.querySelectorAll("[data-paged]:not([hidden])"), 0, PAGE_SIZE).forEach(function (c) { c.removeAttribute("data-paged"); any = true; });
        }
        moreBtn.hidden = !list.querySelector("[data-paged]:not([hidden])");
      }
      syncGroups(list);
      var empty = document.getElementById("collEmpty");
      if (empty) {
        empty.hidden = any;

        var et = empty.querySelector(".empty-note__title"), ed = empty.querySelector(".empty-note__desc");
        if (et && ed) {
          if (!et.getAttribute("data-default")) { et.setAttribute("data-default", et.textContent); ed.setAttribute("data-default", ed.textContent); }
          et.textContent = state.open ? "오늘 여는 곳이 없어요" : et.getAttribute("data-default");
          ed.textContent = state.open ? "'오늘 운영'을 끄면 전체 목록을 볼 수 있어요" : ed.getAttribute("data-default");
        }
      }
    }
    list.__applyFilters = apply;

    function applyByUser() { apply(); if (window.motionRefresh) window.motionRefresh(list); }

    function row(axis) {
      var r = document.createElement("div");
      r.className = "chips chips--sub";
      r.setAttribute("data-axis", axis);
      wrap.appendChild(r);
      return r;
    }

    function line(axis, label) {
      var l = document.createElement("div");

      l.className = topic.tab ? "filter-line filter-line--sub" : "filter-line";
      l.setAttribute("data-axis", axis);
      l.innerHTML = '<span class="filter-line__label">' + label + '</span><div class="filter-line__opts" role="group" aria-label="' + label + ' 선택"></div>';
      wrap.appendChild(l);
      return l.lastElementChild;
    }
    function withAll(items) { return [{ value: "all", label: "전체" }].concat(items); }

    function tail(axis) {
      var r = wrap.querySelector(".chips") || row(axis);
      if (r.childElementCount) r.insertAdjacentHTML("beforeend", '<span class="chips__divider" aria-hidden="true"></span>');
      return r;
    }

    function tabDropdown(key, attr, allLabel, ariaLabel, items, onSelect) {
      var host = document.getElementById("collTabTail");
      if (!host) return;
      var id = "coll" + key;
      host.insertAdjacentHTML("beforeend",
        '<div class="chip-dd" id="' + id + 'DD">' +
          '<button type="button" class="chip chip--slots" id="' + id + 'Btn" aria-haspopup="listbox" aria-expanded="false"><span id="' + id + 'Label">' + allLabel + '</span><i class="ico ico--chevron-down chip__caret" id="' + id + 'Caret" aria-hidden="true"></i></button>' +
          '<ul class="chip-dd__panel" id="' + id + 'Panel" role="listbox" aria-label="' + ariaLabel + '" hidden>' +
            '<li><button class="chip-dd__opt is-checked" data-' + attr + '="all" role="option" aria-selected="true"><span class="chip-dd__box">✓</span>' + allLabel + '</button></li>' +
          '</ul>' +
        '</div>');
      window.renderFilterOptions(id + "Panel", items, "id", attr);
      var btn = document.getElementById(id + "Btn");
      window.wireChipDropdown({
        ddId: id + "DD", btnId: id + "Btn", panelId: id + "Panel", labelId: id + "Label", caretId: id + "Caret",
        attr: "data-" + attr, onSelect: function (v) { btn.classList.toggle("is-on", v !== "all"); onSelect(v); }
      });
    }

    var hasRegion = topic.filters.indexOf("region") > -1;
    var hasTheme = topic.filters.indexOf("theme") > -1;
    var hasType = topic.filters.indexOf("facilityType") > -1;

    if (hasRegion) {
      window.renderFilterChips(line("region", "지역"),
        withAll(window.activeRegions().map(function (r) { return { value: r.regionId, label: r.label }; })),
        { attr: "data-region-chip", selected: state.region, itemClass: "filter-line__opt", onSelect: function (v) { state.region = v; applyByUser(); } });
    }

    if (hasTheme) {
      var themeIcons = window.THEME_ICONS || {};
      window.renderFilterChips(row("theme"),
        withAll(window.activeThemes().map(function (t) { return { value: t.themeId, label: t.pickLabel || t.label, icon: themeIcons[t.iconKey] || "" }; })),
        { attr: "data-theme-chip", selected: state.theme, onSelect: function (v) { state.theme = v; applyByUser(); } });
      if (state.theme !== "all") {
        var themeRow = wrap.querySelector('[data-axis="theme"]');
        requestAnimationFrame(function () {
          var on = themeRow && themeRow.querySelector(".is-selected");
          if (on && on.offsetLeft + on.offsetWidth > themeRow.scrollLeft + themeRow.clientWidth) themeRow.scrollLeft = on.offsetLeft - parseFloat(getComputedStyle(themeRow).paddingLeft || 0);
        });
      }
    }
    if (state.region !== "all" || state.theme !== "all") apply();

    if (hasType) {
      tabDropdown("Type", "type", "전체 유형", "유형 선택",
        window.activeFacilityTypes().map(function (t) { return { id: t.typeId, label: t.label }; }),
        function (v) { state.facilityType = v; applyByUser(); });
    }

    if (topic.filters.indexOf("channel") > -1) {
      var seenCh = {}, chItems = [{ value: "all", label: "전체" }];
      (window.MEDIA_DATA || []).forEach(function (m) {
        if (m.published && m.channel && !seenCh[m.channel]) {
          seenCh[m.channel] = true;
          chItems.push({ value: m.channel, label: m.channelLabel || m.channel });
        }
      });
      if (chItems.length > 2) {
        window.renderFilterChips(line("channel", "채널"), chItems, { attr: "data-channel-chip", selected: "all", itemClass: "filter-line__opt", onSelect: function (v) { state.channel = v; applyByUser(); } });
      }
    }

    if (topic.filters.indexOf("year") > -1) {
      var years = [];
      Array.prototype.forEach.call(list.querySelectorAll("[data-year]"), function (c) {
        var y = c.getAttribute("data-year");
        if (y && years.indexOf(y) === -1) years.push(y);
      });
      years.sort().reverse();
      if (years.length >= 2) {
        tabDropdown("Year", "year", "전체 연도", "연도 선택",
          years.map(function (y) { return { id: y, label: y }; }),
          function (v) { state.year = v; applyByUser(); });
      }
    }

    if (topic.filters.indexOf("open") > -1 && list.querySelector('[data-open-today="1"]')) {
      var firstLine = wrap.querySelector(".filter-line__opts");
      var openRow = firstLine || tail("open");
      if (firstLine) firstLine.insertAdjacentHTML("beforeend", '<span class="filter-line__divider" aria-hidden="true"></span>');
      var openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = firstLine ? "filter-line__opt" : "chip";
      openBtn.setAttribute("data-open-chip", "1");
      openBtn.setAttribute("aria-pressed", "false");
      openBtn.textContent = "오늘 운영";
      openRow.appendChild(openBtn);
      openBtn.addEventListener("click", function () {
        state.open = !state.open;
        openBtn.classList.toggle("is-selected", state.open);
        openBtn.setAttribute("aria-pressed", String(state.open));
        applyByUser();
      });
    }

    if (!wrap.childElementCount) { wrap.hidden = true; return; }

    if (window.dragScroll) Array.prototype.forEach.call(wrap.querySelectorAll(".chips, .filter-line__opts"), function (r) { window.dragScroll(r, window.NO_SNAP_DRAG); });
  }

  function syncGroups(list) {
    Array.prototype.forEach.call(list.querySelectorAll(".coll__group"), function (g) {
      var visible = g.querySelector(".coll__grid > :not([hidden]):not([data-paged]), .coll__rows > :not([hidden]):not([data-paged])");
      if (!visible) {
        var folded = g.querySelectorAll(".coll__grid > [data-paged]:not([hidden]), .coll__rows > [data-paged]:not([hidden])");

        if (folded.length && !g.hasAttribute("data-fold-in-order")) {
          Array.prototype.forEach.call(g.querySelectorAll("[data-paged]"), function (c) { c.removeAttribute("data-paged"); });
          var b = g.querySelector(".coll__group__more"); if (b) b.remove();
          visible = true;
        }
      }
      g.hidden = !visible;

      var cnt = g.querySelector(".section__head__count");
      if (cnt) cnt.textContent = g.querySelectorAll(".coll__grid > :not([hidden]), .coll__rows > :not([hidden])").length + "건";
    });

    Array.prototype.forEach.call(list.querySelectorAll(".coll__part"), function (p) { p.hidden = !p.querySelector(".coll__group:not([hidden])"); });

    var moreAll = document.getElementById("collMore");
    if (moreAll && moreAll.hasAttribute("data-paging") && !moreAll.hidden) moreAll.hidden = !list.querySelector("[data-paged]:not([hidden])");
  }

  function eventYearOf(it) {
    var end = (window.scheduleEndOf ? window.scheduleEndOf(it) : it.endDate) || it.date || "";
    var today = window.scheduleToday ? window.scheduleToday() : "";
    return (end.slice(0, 4) === "9999" ? today : end).slice(0, 4);
  }
  function eventRowHTML(it) {
    var today = window.scheduleToday ? window.scheduleToday() : "";
    var reg = (typeof window.getSearchableContent === "function") ? window.getSearchableContent() : [];
    var entry = reg.filter(function (c) { return c.contentId === it.id; })[0];
    var thumb = window.contentThumb ? window.contentThumb(it.id) : { src: (entry && entry.image) || it.desktopBannerImage || "", poster: false };
    var img = thumb.src;

    var date = it.dateLabelOverride || window.cardDateRange(it.date, it.endDate);
    var st = window.scheduleDisplayStatus ? window.scheduleDisplayStatus(it, today) : it.status;
    var regionId = window.regionIdOf ? window.regionIdOf(it.region) : it.region;

    return '<li data-region="' + esc(regionId) + '" data-year="' + esc(eventYearOf(it)) + '"><a class="coll__row" href="' + esc(it.url) + '" data-region="' + esc(regionId) + '" data-year="' + esc(eventYearOf(it)) + '">' +
      '<div class="card__media' + (thumb.poster ? " is-poster" : "") + '"' + (img ? ' style="--img:url(' + esc(img) + ')"' : "") + '></div>' +
      '<div class="coll__row__body"><p class="coll__row__t">' + esc(it.title) + '</p><p class="coll__row__m"><span>' + esc(date) + '</span><span>' + esc(it.region) + '</span>' + (window.statusBadgeHTML ? window.statusBadgeHTML(st) : "") + '</p></div></a></li>';
  }

  var key = topicKey();
  var topic = TOPICS[key];
  var list = document.getElementById("collList");
  var empty = document.getElementById("collEmpty");
  var more = document.getElementById("collMore");

  var listTitleEl = document.getElementById("collListTitle");
  if (listTitleEl) listTitleEl.textContent = topic.listTitle || topic.title;

  var listheadEl = document.querySelector(".coll__listhead");
  if (listheadEl) {
    listheadEl.classList.toggle("is-bare", topic.groupBy === "category");
    listheadEl.classList.toggle("is-tabbed", !!topic.tab);
  }

  if (topic.filtersBelowTitle && listheadEl) {
    var navEl = document.getElementById("collNav");
    if (navEl) { navEl.classList.add("coll__nav--below"); listheadEl.parentNode.insertBefore(navEl, listheadEl.nextSibling); }
  }

  if (topic.parent === "home") {
    var subnavEl = document.querySelector(".subnav");
    if (subnavEl) subnavEl.hidden = true;
    var headText = listheadEl && listheadEl.querySelector(".coll__listhead__text");
    if (headText) headText.insertAdjacentHTML("afterbegin", '<a class="coll__back" href="../home/index.html#tasteSection" aria-label="홈으로 돌아가기"><i class="ico ico--chevron-left" aria-hidden="true"></i></a>');
    Array.prototype.forEach.call(document.querySelectorAll(".tabbar__item, .gnb__menu [data-gnb-archive]"), function (a) {
      var on = a.classList.contains("tabbar__item") && /\/home\/index\.html$/.test(a.getAttribute("href") || "");
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  var tabs = document.getElementById("collTabs");
  Array.prototype.forEach.call(document.querySelectorAll("#collTabs [data-tab]"), function (a) {
    var on = a.getAttribute("data-tab") === topic.tab;
    a.classList.toggle("is-selected", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });

  if (tabs) {
    var syncTabsHint = function () {
      var sc = tabs.scrollWidth > tabs.clientWidth + 1;
      tabs.classList.toggle("is-scrollable", sc);
      tabs.classList.toggle("is-at-end", !sc || tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 1);
    };
    tabs.addEventListener("scroll", syncTabsHint, { passive: true });
    window.addEventListener("resize", syncTabsHint);
    syncTabsHint();
    var activeTab = tabs.querySelector(".is-selected");
    if (activeTab && activeTab.scrollIntoView) activeTab.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  document.title = "모아보기 · " + topic.title + " · 렛츠런 PLAY";

  var items = itemsFor(topic);
  var groups = sectionsFor(topic, items);

  var pagedCount = 0;

  function growList(change) { if (window.motionResize) window.motionResize(list, change); else change(); }
  if (list) {

    var html = "", part = "";
    groups.forEach(function (g) {
      var cards = g.items.map(function (it) { return g.card ? g.card(it) : cardHTMLFor(topic, it); }).join("");

      var subGroup = !!g.sub || topic.source === "event" || topic.source === "story";
      var p = g.part || "", h = p ? "h3" : "h2";
      if (p !== part) {
        if (part) html += '</section>';
        if (p) html += '<section class="coll__part"><header class="section__head section__head--sub"><div class="section__head__top"><h2>' + esc(p) + '</h2></div></header>';
        part = p;
      }
      html += '<section class="coll__group' + (subGroup ? ' coll__group--sub' : '') + (g.title ? ' coll__group--titled' : '') + '"' + (g.foldInOrder ? ' data-fold-in-order' : '') + (g.title ? "" : ' aria-label="목록"') + '>' +
        (g.title ? '<header class="section__head' + (subGroup ? ' section__head--sub' : '') + '"><div class="section__head__top"><' + h + '>' + esc(g.title) + (g.more ? "" : '<span class="section__head__count">' + g.items.length + '건</span>') + '</' + h + '>' +
          (g.more ? '<a class="section__more" href="' + esc(g.more.href) + '">' + esc(g.more.label) + '</a>' : "") + '</div></header>' : "") +
        (g.layout === "list" ? '<ol class="coll__rows' + (g.lead ? " coll__rows--lead" : "") + '">' + cards + '</ol>'
          : '<div class="coll__grid' + (topic.source === "course" ? " coll__grid--course" : "") + '">' + cards + '</div>') +
      '</section>';
    });
    if (part) html += '</section>';
    list.innerHTML = html;

    var flat = [];
    groups.forEach(function (g) { g.items.forEach(function (i) { flat.push(i); }); });
    var openIds = (topic.filters.indexOf("open") > -1) ? openTodayIds() : {};
    Array.prototype.forEach.call(list.querySelectorAll(CARD_SEL), function (c, i) {
      var it = flat[i];
      if (!it) return;
      if (topic.source === "event") c.setAttribute("data-year", eventYearOf(it));
      if (it.contentId && openIds[it.contentId]) c.setAttribute("data-open-today", "1");
    });

    var pagedCards = [];
    var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
    var cols = mq("(max-width:997px)") ? 2 : 3;
    Array.prototype.forEach.call(list.querySelectorAll(".coll__group"), function (sec, gi) {
      var g = groups[gi];
      if (!g || !g.paged) return;
      var cards = Array.prototype.slice.call(sec.querySelectorAll(CARD_SEL));
      if (g.paged !== "self") { cards.forEach(function (c) { pagedCards.push(c); }); return; }
      var keep = cols * GROUP_ROWS;
      var rest = cards.slice(keep);
      if (!rest.length) return;
      rest.forEach(function (c) { c.setAttribute("data-paged", "1"); });
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--outline coll__more coll__group__more";
      btn.innerHTML = rest.length + '건 더 보기<i class="ico ico--chevron-down" aria-hidden="true"></i>';
      sec.appendChild(btn);
      btn.addEventListener("click", function () {
        growList(function () {
          rest.forEach(function (c) { c.removeAttribute("data-paged"); });
          btn.remove();
          if (list.__applyFilters) list.__applyFilters(); else syncGroups(list);
        });
      });
    });
    pagedCards.slice(PAGE_SIZE).forEach(function (c) { c.setAttribute("data-paged", "1"); pagedCount++; });
    if (more) {
      more.hidden = pagedCount === 0;
      if (pagedCount) more.setAttribute("data-paging", "");
      more.addEventListener("click", function () {
        growList(function () {
          var pool = list.querySelectorAll("[data-paged]:not([hidden])");
          var next = Array.prototype.slice.call(pool.length ? pool : list.querySelectorAll("[data-paged]"), 0, PAGE_SIZE);
          next.forEach(function (c) { c.removeAttribute("data-paged"); });
          more.hidden = !list.querySelector("[data-paged]");
          if (list.__applyFilters) list.__applyFilters(); else syncGroups(list);
        });
      });
    }
    syncGroups(list);
  }
  if (empty) empty.hidden = items.length > 0;

  if (list) buildFilters(topic, list);

  if (typeof syncTabsHint === "function") syncTabsHint();
})();
