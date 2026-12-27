
(function () {
  "use strict";
  function has(fn) { return typeof window[fn] === "function"; }
  var GA_ID = "";
  var PROD = /(^|\.)kra\.co\.kr$/.test(window.location.hostname);
  if (!PROD) window["ga-disable-" + GA_ID] = true;
  function track(name, params) {
    var p = params || {};
    p.page_type = PAGE_TYPE;
    if (!PROD) { (window.lpTrackLog = window.lpTrackLog || []).push([name, p]); return; }
    if (!has("gtag")) return;
    try { window.gtag("event", name, p); } catch (e) {  }
  }
  window.lpTrack = track;

  function safeTerm(q, known) {
    var s = String(q == null ? "" : q).replace(/\s+/g, " ").trim();
    if (!s || !known) return s ? "(기타)" : "";
    return s.slice(0, 20);
  }

  window.lpSearchLog = function (q, count, known) {
    var n = count > 0 ? count : 0;
    track("search", { search_term: safeTerm(q, known === true), result_count: n, has_result: n > 0 ? 1 : 0 });
  };

  var path = window.location.pathname;
  var PAGE_TYPE = /\/detail\//.test(path) ? "detail" : /\/hub\//.test(path) ? "hub" : /\/collection\//.test(path) ? "collection" : /\/course\//.test(path) ? "course" : "home";
  var SELF_ID = (function () {
    var m = document.querySelector(".detail-hero__media[data-content-id]");
    return m ? m.getAttribute("data-content-id") : "";
  })();

  function idFromHref(href) {
    var m = /detail-([a-z0-9-]+)\.html/i.exec(href || "");
    return m ? m[1] : "";
  }
  function text(el, sel) {
    var t = sel ? el.querySelector(sel) : el;
    return t ? t.textContent.trim().slice(0, 80) : "";
  }

  function headName(h) {
    var c = h.cloneNode(true), n = c.querySelector(".section__head__count");
    if (n) n.parentNode.removeChild(n);
    return c.textContent.trim();
  }
  function sectionOf(el) {
    if (el.closest("#searchModal")) return el.closest(".search-open") ? "검색 제안" : "검색 결과";
    var part = el.closest(".coll__part");
    var sec = part || el.closest("section, aside");
    var h = sec ? sec.querySelector("h2, h1, h3") : null;
    if (!h) return PAGE_TYPE;
    return headName(h).slice(0, 40);
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    if (e.isTrusted === false) return;
    var el;

    if ((el = t.closest(".gnb__corp, .firstvisit, .promo-band--first"))) { track("race_guide_click", { link_label: el.getAttribute("aria-label") || text(el) }); return; }

    if ((el = t.closest(".fab--ticket"))) { track("free_pass_click", { position: "fab" }); return; }

    if ((el = t.closest("[data-promo]"))) { track("promo_click", { content_id: el.getAttribute("data-promo"), position: el.classList.contains("fab") ? "fab" : (el.getAttribute("data-promo-pos") || "band") }); return; }

    if ((el = t.closest(".today__toggle"))) { track("today_click", { ui_action: el.getAttribute("aria-expanded") === "false" ? "toggle_open" : "toggle_close" }); return; }
    if ((el = t.closest(".today-board .soon-list__link"))) { track("today_click", { ui_action: "item", content_id: el.getAttribute("data-content-id") || "" }); return; }
    if ((el = t.closest(".today__btn, .promo-band--visit"))) { track("today_click", { ui_action: el.classList.contains("today__btn--primary") ? "schedule" : "visit" }); return; }

    if ((el = t.closest("#wsonCalAll"))) { track("playnow_date_click", { ui_action: "all" }); return; }
    if ((el = t.closest("#wsonDayAll"))) { track("playnow_date_click", { ui_action: "all_list" }); return; }
    if ((el = t.closest(".wson-more"))) {
      if (el.textContent.indexOf("더 보기") > -1) track("nav_click", { nav_area: "list_more", nav_label: "PLAY NOW 더 보기", nav_target: window.location.pathname.split("/").slice(-2).join("/").slice(0, 80) });
      return;
    }
    if ((el = t.closest("#wsonCalToday"))) { track("playnow_date_click", { ui_action: "today" }); return; }
    if ((el = t.closest("#wsonCalFold"))) { track("playnow_date_click", { ui_action: el.getAttribute("aria-expanded") === "true" ? "cal_close" : "cal_open" }); return; }
    if ((el = t.closest(".wson-strip__day"))) { track("playnow_date_click", { ui_action: "day" }); return; }
    if ((el = t.closest("#wsonCalGrid .cal-day"))) { track("playnow_date_click", { ui_action: "cal_day" }); return; }

    if ((el = t.closest(".gnb__menu a[href*='play-now'], .playnow__more-btn, .playnow__more"))) { track("play_now_click", { content_id: "", content_title: "PLAY NOW", position: "gnb" }); return; }
    if ((el = t.closest(".hero__slide, .hero-cards__card"))) {

      if (el.classList.contains("hero-cards__card") && document.documentElement.getAttribute("data-hero-cards") === "center" && /^-?1$/.test(el.getAttribute("data-p") || "")) return;
      track("play_now_click", { content_id: idFromHref(el.getAttribute("href")) || el.getAttribute("data-content-id") || "", content_title: el.getAttribute("aria-label") || "", position: "hero" }); return;
    }
    if ((el = t.closest(".playnow__item a, .playnow__item"))) { var li = el.closest(".playnow__item"); track("play_now_click", { content_id: idFromHref((li.querySelector("a") || {}).getAttribute ? li.querySelector("a").getAttribute("href") : ""), content_title: text(li, ".playnow__name"), position: "list" }); return; }

    if ((el = t.closest(".soon-list__reserve"))) { track("reservation_click", { content_id: el.getAttribute("data-reserve-id") || "", position: "home_reserve" }); return; }
    if ((el = t.closest(".wson-row__reserve"))) { track("reservation_click", { content_id: el.getAttribute("data-reserve-id") || "", position: "play_now_list" }); return; }

    if (t.closest("[data-apply-jump]")) return;
    if ((el = t.closest("[data-reserve-link], [data-run-link]"))) { track("reservation_click", { content_id: SELF_ID, position: "detail_program" }); return; }
    if ((el = t.closest(".detail-hero__cta .btn--accent"))) { if (!/^https?:/.test(el.getAttribute("href") || "")) return; track("reservation_click", { content_id: SELF_ID, position: "detail_cta" }); return; }
    if ((el = t.closest("[data-blog-link]"))) { track("blog_click", { content_id: SELF_ID }); return; }
    if ((el = t.closest("[data-share-open], [data-share-track]"))) { track("share_click", { content_id: SELF_ID, channel: "open" }); return; }
    if ((el = t.closest("[data-share]"))) { track("share_click", { content_id: SELF_ID, channel: el.getAttribute("data-share") }); return; }
    if ((el = t.closest("[data-like]"))) { track("like_click", { content_id: el.getAttribute("data-content-id") || SELF_ID }); return; }
    if ((el = t.closest("[data-add-calendar]"))) { track("calendar_add", { content_id: SELF_ID }); return; }
    if ((el = t.closest(".detail-meta__map"))) { track("route_click", { region: ((el.getAttribute("aria-label") || "").split(" ")[0] || "").slice(0, 20), position: "detail_info" }); return; }
    if ((el = t.closest(".visit__route, .visit__regions a, .footer__cols__region"))) { track("route_click", { region: (el.getAttribute("aria-label") || text(el)).slice(0, 20) }); return; }

    if ((el = t.closest(".gnb__icon--search, [data-search-entry]"))) { track("search_open", { source: el.hasAttribute("data-search-entry") ? "home_bar" : "gnb" }); return; }

    if ((el = t.closest(".coll__more, .coll__group__more"))) {
      var grp = el.closest(".coll__group");
      var first = !grp && document.querySelector(".coll__rows [data-paged], .coll__grid [data-paged]");
      var gh = grp || (first && first.closest(".coll__part"));
      var gth = gh && gh.querySelector("h2, h3");
      track("nav_click", { nav_area: "list_more", nav_label: ((gth ? headName(gth) : "목록") + " 더 보기").slice(0, 40), nav_target: (window.location.pathname.split("/").slice(-2).join("/") + window.location.search).slice(0, 80) });
      return;
    }

    if ((el = t.closest(".gnb__menu a, .tabbar__item, .quickmenu a, .subnav a, .coll__tabs a, .section__more, .section__more-btn"))) {
      var area = el.closest(".tabbar") ? "tabbar" : el.closest(".quickmenu") ? "quickmenu" : el.closest(".subnav, .coll__tabs") ? "subnav" : el.closest(".gnb") ? "gnb" : el.classList.contains("section__more-btn") ? "section_more_btn" : "section_more";
      var tgt = (el.getAttribute("href") || "").replace(/^(\.\.\/)+/, "").slice(0, 80);
      track("nav_click", { nav_area: area, nav_label: (el.getAttribute("aria-label") || text(el)).slice(0, 40), nav_target: tgt });
      return;
    }

    if ((el = t.closest(".chip, .chip-dd__opt, .day-pill, .filter-line__opt"))) {
      var group = (el.closest("[id]") || {}).id || "";
      var value = el.getAttribute("data-theme") || el.getAttribute("data-region") || el.getAttribute("data-region-chip") || el.getAttribute("data-cat") || el.getAttribute("data-value") || el.getAttribute("data-type") || el.getAttribute("data-year") || text(el);
      track("filter_click", { filter_group: group, filter_value: String(value).slice(0, 40) });
      return;
    }

    if ((el = t.closest("a[href*='youtube.com'], a[href*='youtu.be'], a[href*='instagram.com']")) && el.closest(".rail, .media-grid, .feed, .sns-grid")) {
      track("sns_click", { media_title: el.getAttribute("aria-label") || text(el), channel: /instagram/.test(el.href) ? "instagram" : "youtube" });
      return;
    }

    if ((el = t.closest("a[href*='/detail/'], a[href^='detail-'], a[href*='detail-']"))) {
      var cid = idFromHref(el.getAttribute("href"));
      if (!cid) return;
      track("content_click", { content_id: cid, content_title: text(el, ".card__title, h3") || el.getAttribute("aria-label") || text(el), section: sectionOf(el), region: el.getAttribute("data-region") || text(el, ".card-region-badge") });
    }
  }, true);
})();
