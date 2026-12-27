
(function () {
  "use strict";

  var targets = document.querySelectorAll(".detail-hero__media[data-content-id]");
  if (!targets.length) return;

  var REGISTRY_READY = typeof window.getSearchableContent === "function";
  var CONTENT = REGISTRY_READY ? window.getSearchableContent() : [];

  Array.prototype.forEach.call(targets, function (media) {

    if (media.style.getPropertyValue("--img")) return;

    var id = media.getAttribute("data-content-id");
    if (!REGISTRY_READY) {

      console.error("[LETSRUN PLAY] 상세 Hero 이미지를 불러오지 못했습니다 — common/content-data.js가 detail.js보다 먼저 로드되는지 확인하세요.");
      return;
    }
    var content = CONTENT.filter(function (c) { return c.contentId === id; })[0];
    if (!content) {

      console.error('[LETSRUN PLAY] 상세 Hero — contentId "' + id + '"를 common/content-data.js에서 찾지 못했습니다.');
      return;
    }

    if (!content.image) return;
    media.style.setProperty("--img", "url(" + content.image + ")");
  });
})();

(function () {
  "use strict";

  var modal = document.getElementById("shareModal");
  if (!modal) return;

  var feedback = document.getElementById("shareFeedback");
  var feedbackTimer = null;

  var SHELL = window.wireCommonModal || null;
  var lastTrigger = null;

  function openShare(trigger) {
    lastTrigger = trigger || null;
    if (SHELL) { SHELL.trapAndOpen(modal, lastTrigger); return; }
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeShare() {
    if (feedback) feedback.hidden = true;
    if (SHELL) { SHELL.closeModal(modal); return; }
    modal.hidden = true;
    document.body.style.overflow = "";
  }
  modal._close = closeShare;

  function showFeedback(msg) {
    if (typeof window.showToast === "function") { window.showToast(msg); return; }
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.hidden = false;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(function () { feedback.hidden = true; }, 2500);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-share-open]"), function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      openShare(btn._opener || btn);
    });
  });

  modal.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-close") || e.target.closest("[data-close]")) closeShare();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeShare();
  });

  var KAKAO_JS_KEY = "d9438b0f105904a724326b87e0826b09";
  var KAKAO_SDK_SRC = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js";

  function loadKakaoSdk(cb) {
    if (window.Kakao) { cb(); return; }
    var el = document.createElement("script");
    el.src = KAKAO_SDK_SRC;
    el.async = true;
    el.onload = function () { cb(); };
    el.onerror = function () { cb(new Error("sdk-load")); };
    document.head.appendChild(el);
  }
  function metaContent(sel) {
    var m = document.querySelector(sel);
    return m ? (m.getAttribute("content") || "") : "";
  }
  function shareKakao() {
    if (!KAKAO_JS_KEY) { showFeedback("카카오톡 공유 기능은 추후 지원할 예정이에요"); return; }
    loadKakaoSdk(function (err) {
      if (err || !window.Kakao) { showFeedback("카카오톡 공유를 불러오지 못했어요. 잠시 후 다시 시도해 주세요"); return; }
      try {
        if (!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY);
        var h1 = document.querySelector(".detail-hero__title");
        var title = (h1 && h1.textContent.trim()) || metaContent('meta[property="og:title"]') || document.title;
        var desc = metaContent('meta[property="og:description"]') || metaContent('meta[name="description"]');
        var img = metaContent('meta[property="og:image"]');
        var url = window.location.origin + window.location.pathname;
        window.Kakao.Share.sendDefault({
          objectType: "feed",
          content: {
            title: title,
            description: desc,
            imageUrl: img,
            link: { mobileWebUrl: url, webUrl: url }
          },
          buttons: [{ title: "자세히 보기", link: { mobileWebUrl: url, webUrl: url } }]
        });
      } catch (e) {
        showFeedback("카카오톡 공유를 열지 못했어요. 잠시 후 다시 시도해 주세요");
      }
    });
  }

  Array.prototype.forEach.call(modal.querySelectorAll("[data-share]"), function (btn) {
    btn.addEventListener("click", function () {
      var type = btn.getAttribute("data-share");

      if (type === "copy") {

        var url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(
            function () { showFeedback("링크를 복사했어요"); },
            function () { showFeedback("복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요"); }
          );
        } else {
          showFeedback("이 브라우저는 자동 복사를 지원하지 않아요. 주소창의 링크를 복사해 주세요");
        }
        return;
      }

      if (type === "kakao") shareKakao();
    });
  });
})();

var LP_ARROW_PREV = '<i class="ico ico--chevron-left" aria-hidden="true"></i>';
var LP_ARROW_NEXT = '<i class="ico ico--chevron-right" aria-hidden="true"></i>';

function ensureGalleryModal() {
  if (document.getElementById("galleryModal")) return;
  var m = document.createElement("div");
  m.className = "modal lightbox-modal"; m.id = "galleryModal"; m.hidden = true;
  m.innerHTML = '<div class="modal__dim" data-close></div><div class="lightbox-modal__box" role="dialog" aria-modal="true" aria-label="사진 확대 보기">' +
    '<button class="modal__close lightbox-modal__close" data-close aria-label="닫기"><i class="ico ico--close ico-svg" aria-hidden="true"></i></button>' +
    '<button class="lightbox-modal__nav lightbox-modal__nav--prev" data-gallery-prev aria-label="이전 사진">' + LP_ARROW_PREV + '</button>' +
    '<img class="lightbox-modal__img" id="galleryModalImg" alt="">' +
    '<button class="lightbox-modal__nav lightbox-modal__nav--next" data-gallery-next aria-label="다음 사진">' + LP_ARROW_NEXT + '</button>' +
    '<p class="lightbox-modal__count" id="galleryModalCount"></p></div>';
  document.body.appendChild(m);
}

(function () {
  "use strict";
  if (document.querySelector(".detail-gallery")) return;
  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  if (!id || typeof window.getSearchableContent !== "function") return;

  function galleryOf(list, key) { var r = (list || []).filter(function (x) { return x && x[key] === id; })[0]; return r && r.gallery && r.gallery.length ? r.gallery : null; }
  var imgs = galleryOf(window.getSearchableContent(), "contentId") || galleryOf(window.CONTENT_DATA, "contentId") || galleryOf(window.SCHEDULE_DATA, "id");
  if (!imgs) return;
  var intro = document.querySelector(".detail-section");
  if (!intro) return;
  var sec = document.createElement("section");
  sec.className = "detail-section";
  sec.innerHTML = '<header class="section__head section__head--sub"><div class="section__head__top"><h2>갤러리</h2></div></header>' +
    '<div class="detail-gallery rail rail--arrows" data-rail><div class="rail__track">' +
    imgs.map(function (src, i) { return '<button type="button" class="detail-gallery__item" data-gallery-open data-img="' + src + '" style="--img:url(' + src + ')" aria-label="사진 ' + (i + 1) + ' 크게 보기"></button>'; }).join("") +
    '</div><button class="rail__arrow rail__arrow--prev is-hidden" data-arrow="prev" aria-label="이전">' + LP_ARROW_PREV + '</button>' +
    '<button class="rail__arrow rail__arrow--next" data-arrow="next" aria-label="다음">' + LP_ARROW_NEXT + '</button></div>';
  intro.parentNode.insertBefore(sec, intro.nextSibling);
  if (window.wireRailArrows) window.wireRailArrows(sec.querySelector("[data-rail]"));
  ensureGalleryModal();
})();

function setupLightbox() {
  "use strict";
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-gallery-open]"));
  if (!items.length) return;
  ensureGalleryModal();
  var modal = document.getElementById("galleryModal");
  var img = document.getElementById("galleryModalImg");
  var countEl = document.getElementById("galleryModalCount");
  var st = modal._lb || (modal._lb = { current: 0, items: [] });
  st.items = items;

  function show(index) {
    st.current = (index + st.items.length) % st.items.length;
    var item = st.items[st.current];
    img.src = item.getAttribute("data-img");
    img.alt = item.getAttribute("aria-label") || item.textContent.trim() || ("사진 " + (st.current + 1));
    if (countEl) countEl.textContent = (st.current + 1) + " / " + st.items.length;

    [1, -1].forEach(function (d) {
      var near = st.items[(st.current + d + st.items.length) % st.items.length];
      if (near !== item) new Image().src = near.getAttribute("data-img");
    });
  }

  var SHELL = window.wireCommonModal || null;

  function open(index, trigger) {
    show(index);
    if (SHELL) { SHELL.trapAndOpen(modal, trigger || null); return; }
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function close() {
    if (SHELL) SHELL.closeModal(modal);
    else { modal.hidden = true; document.body.style.overflow = ""; }

    setTimeout(function () { if (modal.hidden) img.removeAttribute("src"); }, 300);
  }
  modal._close = close;

  items.forEach(function (item, i) {
    if (item._lbWired) return;
    item._lbWired = true;
    item.addEventListener("click", function () { open(Array.prototype.indexOf.call(st.items, item), item); });
  });

  var prevBtn = modal.querySelector("[data-gallery-prev]");
  var nextBtn = modal.querySelector("[data-gallery-next]");

  if (prevBtn) prevBtn.hidden = items.length < 2;
  if (nextBtn) nextBtn.hidden = items.length < 2;
  if (modal._lbShellWired) return;
  modal._lbShellWired = true;
  modal.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-close") || e.target.closest("[data-close]")) close();
  });
  if (prevBtn) prevBtn.addEventListener("click", function () { show(st.current - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { show(st.current + 1); });

  var box = modal.querySelector(".lightbox-modal__box"), x0 = null, y0 = 0;
  box.addEventListener("touchstart", function (e) {
    x0 = e.touches.length === 1 ? e.touches[0].clientX : null;
    if (x0 !== null) y0 = e.touches[0].clientY;
  }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (x0 === null || st.items.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(st.current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(st.current - 1);
    else if (e.key === "ArrowRight") show(st.current + 1);
  });
}
window.setupLightbox = setupLightbox;
setupLightbox();

function refitInfoCard() { if (window.detailFitInfoSpan) window.detailFitInfoSpan(); }

(function () {
  "use strict";
  var galleries = Array.prototype.slice.call(document.querySelectorAll(".detail-gallery"));
  if (!galleries.length) return;
  function hideGallery(g) {
    var sec = g.closest(".detail-section");
    (sec || g).hidden = true;
    refitInfoCard();
  }
  function renumber(track) {
    var left = track.querySelectorAll("[data-gallery-open]");
    Array.prototype.forEach.call(left, function (el, i) {
      var label = el.getAttribute("aria-label") || "";
      if (/\d+\s*\/\s*\d+$/.test(label)) el.setAttribute("aria-label", label.replace(/\d+\s*\/\s*\d+$/, (i + 1) + " / " + left.length));
    });
  }
  function check(g) {
    var track = g.querySelector(".rail__track");
    if (!track) return;
    if (!track.children.length) { hideGallery(g); return; }
    Array.prototype.forEach.call(track.querySelectorAll("[data-gallery-open][data-img]"), function (item) {
      var probe = new Image();
      probe.onerror = function () {
        if (item.parentNode) item.parentNode.removeChild(item);
        if (!track.children.length) hideGallery(g);
        else { renumber(track); if (g._updateArrows) g._updateArrows(); }
        setupLightbox();
      };
      probe.src = item.getAttribute("data-img");
    });
  }
  if (!window.IntersectionObserver) { galleries.forEach(check); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); check(e.target); } });
  }, { rootMargin: "600px 0px" });
  galleries.forEach(function (g) { io.observe(g); });
})();

(function () {
  "use strict";
  var main = document.querySelector("main");
  if (!main) return;
  var MEDIA = "img,video,iframe,svg,canvas,[data-img],[style*='url(']";
  var HEAD = "h2,h3,.section__head__icon,.section__more,.ico,[hidden]";
  function each(sel, fn) { Array.prototype.forEach.call(main.querySelectorAll(sel), fn); }
  function blank(el) { return !el || (!el.textContent.trim() && !el.querySelector(MEDIA)); }

  function sweep(sec) {
    if (!sec || sec.querySelector(".rail")) return;
    var copy = sec.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll(HEAD), function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    if (blank(copy)) { sec.hidden = true; refitInfoCard(); }
  }
  each(".detail-meta__row", function (row) { if (blank(row.querySelector(".detail-meta__value"))) row.hidden = true; });
  each(".detail-meta", function (list) { if (!list.querySelector(".detail-meta__row:not([hidden])")) list.hidden = true; });
  each(".visit__item", function (item) { if (blank(item.querySelector(".visit__value"))) item.hidden = true; });
  each(".detail-hero__desc,.detail-prose,.detail-steps__item,.detail-timeline__row,.detail-info-card", function (el) { if (blank(el)) el.hidden = true; });
  each(".detail-hero__cta a,.detail-section a.btn,.detail-info-card", function (a) {
    if (a.tagName !== "A") return;

    if (a.hasAttribute("data-calendar-link") && a.getAttribute("data-title") && a.getAttribute("data-ranges")) return;
    var href = (a.getAttribute("href") || "").trim();
    if (!href || href === "#") a.hidden = true;
  });
  each(".detail-section img", function (img) {
    function drop() {
      var sec = img.closest(".detail-section");
      if (img.parentNode) img.parentNode.removeChild(img);
      sweep(sec);
    }
    if (img.complete) { if (!img.naturalWidth) drop(); }
    else img.addEventListener("error", drop);
  });
  each(".detail-section", sweep);
})();

(function () {

  var LAUNCH_MODE_HIDE_THEME_RAIL = true;

  var relHost = document.querySelector("section[data-related]");
  var themeHost = document.querySelector("section[data-theme-related]");
  if (!relHost && !themeHost) return;
  if (typeof window.getSearchableContent !== "function" || !window.contentCardHTML) return;

  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var selfId = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  var all = window.getSearchableContent().filter(function (c) { return c && c.detailUrl; });
  var self = selfId ? all.filter(function (c) { return c.contentId === selfId; })[0] : null;
  if (!self) return;

  var pool = all.filter(function (c) { return c.contentId !== selfId; });
  var used = {};
  used[selfId] = true;

  function pick(tests) {
    var out = [];
    tests.forEach(function (test) {
      pool.forEach(function (c) {
        if (out.length >= 3 || used[c.contentId] || !test(c)) return;
        used[c.contentId] = true; out.push(c);
      });
    });
    return out;
  }

  function fill(host, cards) {
    if (!host || !cards.length) return;
    var track = host.querySelector(".rail__track");
    if (!track) return;
    track.innerHTML = cards.map(window.contentCardHTML).join("");
    host.hidden = false;
    var rail = host.querySelector("[data-rail]");

    if (rail && rail._updateArrows) rail._updateArrows();
  }

  var isEvent = self.category === "행사";
  var todayStr = (typeof window.scheduleToday === "function") ? window.scheduleToday() : null;
  function eventThisWeek(c) {
    var row = (window.SCHEDULE_DATA || []).filter(function (s) { return s.id === c.contentId; })[0];
    if (!row || typeof window.scheduleInThisWeek !== "function") return false;
    return !window.scheduleIsEnded(row, todayStr) && window.scheduleInThisWeek(row, todayStr);
  }
  var relCards = isEvent ? pick([
    function (c) { return c.region === self.region && c.category === "행사" && eventThisWeek(c); },
    function (c) { return c.region === self.region && c.category !== "행사"; },
    function (c) { return c.region === self.region; },
    function (c) { return c.category === self.category; }
  ]) : pick([
    function (c) { return c.region === self.region && c.category === self.category; },
    function (c) { return c.region === self.region; },
    function (c) { return c.category === self.category; }
  ]);
  if (isEvent && relHost && relCards.length && relCards.every(function (c) { return c.region === self.region; })) {
    var h2 = relHost.querySelector(".section__head h2");
    if (h2) h2.textContent = "같은 공원에서 함께 즐기기";
  }
  fill(relHost, relCards);

  if (LAUNCH_MODE_HIDE_THEME_RAIL) return;
  var myThemes = self.theme || [];
  if (!themeHost || !myThemes.length) return;
  function shares(c) {
    return (c.theme || []).some(function (t) { return myThemes.indexOf(t) > -1; });
  }
  var themeCards = pick([
    function (c) { return shares(c) && c.region !== self.region; },
    shares
  ]);
  fill(themeHost, themeCards);

})();

(function () {
  "use strict";
  var tags = document.querySelector(".detail-hero__tags");
  if (!tags || typeof window.statusBadgeHTML !== "function") return;

  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  if (!id) return;

  var slot = tags.querySelector("[data-status-badge]");
  if (!slot) {
    var list = typeof window.getSearchableContent === "function" ? window.getSearchableContent() : window.CONTENT_DATA;
    var item = (list || []).filter(function (c) { return c && c.contentId === id; })[0];
    if (!item || typeof window.contentOffStatus !== "function" || window.contentOffStatus(item) !== "종료") return;
    var box = document.createElement("div");
    box.innerHTML = window.statusBadgeHTML(window.contentOffLabel ? window.contentOffLabel(item) : "종료");
    if (!box.firstChild) return;
    box.firstChild.setAttribute("data-status-badge", "");
    tags.appendChild(box.firstChild);
    return;
  }

  var row = (window.SCHEDULE_DATA || []).filter(function (s) { return s.id === id; })[0];
  if (!row || !row.status) return;

  var status = (typeof window.scheduleDisplayStatus === "function") ? window.scheduleDisplayStatus(row) : row.status;
  var html = window.statusBadgeHTML(status);
  if (!html) return;
  var tmp = document.createElement("div");
  tmp.innerHTML = html;
  var next = tmp.firstChild;
  next.setAttribute("data-status-badge", "");
  slot.parentNode.replaceChild(next, slot);
})();

(function () {
  "use strict";
  var TEL = /(1[5-8]\d{2}-\d{4}|0\d{1,2}-\d{3,4}-\d{4})/g;
  Array.prototype.forEach.call(document.querySelectorAll(".detail-meta__value"), function (val) {
    if (val.querySelector("a")) return;
    if (!TEL.test(val.textContent)) return;
    TEL.lastIndex = 0;
    Array.prototype.slice.call(val.childNodes).forEach(function (node) {
      if (node.nodeType !== 3 || !TEL.test(node.nodeValue)) return;
      TEL.lastIndex = 0;
      var frag = document.createDocumentFragment(), text = node.nodeValue, last = 0, m;
      while ((m = TEL.exec(text))) {
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var a = document.createElement("a");
        a.className = "detail-tel"; a.href = "tel:" + m[1].replace(/-/g, ""); a.textContent = m[1];
        a.setAttribute("aria-label", m[1] + " 전화 걸기");
        frag.appendChild(a);
        last = m.index + m[1].length;
      }
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  });
})();

(function () {
  "use strict";
  var KEEP = 4, MIN = 6;
  Array.prototype.forEach.call(document.querySelectorAll(".detail-hero .detail-meta"), function (list) {
    var rows = Array.prototype.slice.call(list.querySelectorAll(".detail-meta__row"));
    if (rows.length < MIN) return;
    var hidden = rows.slice(KEEP);
    hidden.forEach(function (r) { r.hidden = true; r.classList.add("detail-meta__row--more"); });
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "detail-meta__toggle"; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<span>상세 안내 더 보기 (' + hidden.length + ')</span><i class="ico ico--chevron-down" aria-hidden="true"></i>';

    var label = btn.querySelector("span"), open = false;
    btn.addEventListener("click", function () {
      open = !open;
      function change() {
        hidden.forEach(function (r) { r.hidden = !open; });
        if (typeof window.detailFitInfoSpan === "function") window.detailFitInfoSpan();
      }

      if (window.motionResize) window.motionResize(list, change); else change();
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("is-open", open);
      label.textContent = open ? "상세 안내 접기" : "상세 안내 더 보기 (" + hidden.length + ")";
    });
    list.parentNode.insertBefore(btn, list.nextSibling);
  });
})();

(function () {
  "use strict";
  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  var info = document.querySelector(".detail-hero__info");
  if (info) info.classList.add("is-cal-ready");
  if (!id || !info) return;
  var row = (window.SCHEDULE_DATA || []).filter(function (s) { return s.id === id; })[0];
  if (!row || !row.date) return;
  var meta = info.querySelector(".detail-meta");
  if (!meta) return;

  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  var dates = [];
  var weekly = (window.WEEKLY_PROGRAM_DATA || []).filter(function (w) { return w.contentId === id; })[0];

  if (row.openEnded || (window.scheduleIsClosure && window.scheduleIsClosure(row)) || (weekly && weekly.period && weekly.period.offLabel)) return;
  if (row.statusOverride && !row.endDate && !weekly && !(row.operatingDates && row.operatingDates.length)) return;
  if (row.operatingDates && row.operatingDates.length) dates = row.operatingDates.slice().sort();
  else if (weekly && weekly.days) {

    var wd = new Date(row.date + "T00:00:00"), wEnd = row.endDate || (weekly.period && weekly.period.end);
    while (wEnd && iso(wd) <= wEnd && dates.length < 200) { if (weekly.days.indexOf(wd.getDay()) !== -1) dates.push(iso(wd)); wd.setDate(wd.getDate() + 1); }
  } else {
    var d = new Date(row.date + "T00:00:00"), end = row.endDate || row.date;
    while (iso(d) <= end && dates.length < 62) { dates.push(iso(d)); d.setDate(d.getDate() + 1); }
  }
  if (!dates.length) return;
  var today = (typeof window.scheduleToday === "function") ? window.scheduleToday() : iso(new Date());
  var ended = (typeof window.scheduleIsEnded === "function") ? window.scheduleIsEnded(row, today) : false;
  var set = {}; dates.forEach(function (x) { set[x] = true; });

  var months = [];
  dates.forEach(function (x) { var k = x.slice(0, 7); if (months.indexOf(k) === -1) months.push(k); });
  var cur = 0;
  for (var mi = 0; mi < months.length; mi++) { if (dates.some(function (x) { return x.slice(0, 7) === months[mi] && x >= today; })) { cur = mi; break; } if (mi === months.length - 1) cur = mi; }
  function monthHTML(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var first = new Date(y, m - 1, 1), lead = first.getDay(), days = new Date(y, m, 0).getDate();
    var cells = "";
    for (var i = 0; i < lead; i++) cells += '<span class="detail-cal__cell detail-cal__cell--empty"></span>';
    for (var dd = 1; dd <= days; dd++) {
      var k = ym + "-" + pad(dd), on = !!set[k], past = k < today;
      cells += '<span class="detail-cal__cell' + (on ? " is-on" : "") + (past ? " is-past" : "") + (k === today ? " is-today" : "") + '"' + (on ? ' aria-label="' + m + "월 " + dd + '일 운영"' : "") + '>' + dd + '</span>';
    }
    var cnt = dates.filter(function (x) { return x.slice(0, 7) === ym; }).length;
    return '<div class="detail-cal__month" data-ym="' + ym + '"' + (ym === months[cur] ? "" : " hidden") + '><p class="detail-cal__title">' + y + "년 " + m + "월<span class=\"detail-cal__count\">운영 " + cnt + "일</span></p>" +
      '<div class="detail-cal__grid" role="img" aria-label="' + m + "월 운영일 " + dates.filter(function (x) { return x.slice(0, 7) === ym; }).map(function (x) { return +x.slice(8); }).join("·") + '일">' +
      '<span class="detail-cal__dow">일</span><span class="detail-cal__dow">월</span><span class="detail-cal__dow">화</span><span class="detail-cal__dow">수</span><span class="detail-cal__dow">목</span><span class="detail-cal__dow">금</span><span class="detail-cal__dow">토</span>' +
      cells + "</div></div>";
  }

  var wrap = document.createElement("div");
  wrap.className = "detail-cal";
  wrap.innerHTML = '<div class="detail-cal__head"><p class="detail-cal__label">운영일</p>' +

    ((ended || document.querySelector("[data-calendar-link]")) ? "" : '<button type="button" class="detail-cal__add" data-add-calendar><i class="ico ico--calendar-add" aria-hidden="true"></i>캘린더에 추가</button>') +
    '</div>' +
    (months.length > 1 ? '<div class="detail-cal__nav"><button type="button" class="detail-cal__arrow" data-cal-prev aria-label="이전 달"><i class="ico ico--chevron-left" aria-hidden="true"></i></button><span class="detail-cal__pos" aria-live="polite"></span><button type="button" class="detail-cal__arrow" data-cal-next aria-label="다음 달"><i class="ico ico--chevron-right" aria-hidden="true"></i></button></div>' : "") +
    '<div class="detail-cal__months">' + months.map(monthHTML).join("") + "</div>";

  (function () {
    var prev = wrap.querySelector("[data-cal-prev]"), next = wrap.querySelector("[data-cal-next]"), pos = wrap.querySelector(".detail-cal__pos");
    if (!prev) return;
    function show(i) {
      cur = i;
      Array.prototype.forEach.call(wrap.querySelectorAll(".detail-cal__month"), function (el, j) { el.hidden = j !== i; });
      prev.disabled = i === 0; next.disabled = i === months.length - 1;
      pos.textContent = months.map(function (ym, j) { return (j === i ? "●" : "○"); }).join(" ");
    }
    prev.addEventListener("click", function () { if (cur > 0) show(cur - 1); });
    next.addEventListener("click", function () { if (cur < months.length - 1) show(cur + 1); });
    show(cur);
  })();
  var anchor = meta.nextSibling;
  while (anchor && anchor.nodeType === 1 && anchor.classList.contains("detail-meta__toggle")) anchor = anchor.nextSibling;
  meta.parentNode.insertBefore(wrap, anchor);

  var calLink = document.querySelector("[data-calendar-link]");
  if (ended) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-calendar-link],[data-reserve-link],[data-run-link],[data-apply-jump]"), function (el) {
      el.parentNode.removeChild(el);
    });
  } else if (calLink) {
    calLink.className = "detail-cal__add";
    wrap.querySelector(".detail-cal__head").appendChild(calLink);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-apply-jump]"), function (a) {
    a.addEventListener("click", function (e) {
      var target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  function icsDate(x) { return x.replace(/-/g, ""); }
  function nextDay(x) { var d = new Date(x + "T00:00:00"); d.setDate(d.getDate() + 1); return icsDate(iso(d)); }
  function esc(t) { return String(t || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function buildICS() {
    var stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    var url = (document.querySelector('link[rel="canonical"]') || {}).href || window.location.href;
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LETSRUN PLAY//KO", "CALSCALE:GREGORIAN"];
    dates.forEach(function (x, i) {
      lines.push("BEGIN:VEVENT", "UID:" + id + "-" + x + "@letsrunplay", "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + icsDate(x), "DTEND;VALUE=DATE:" + nextDay(x),
        "SUMMARY:" + esc(row.title) + (row.time && row.time !== "00:00" ? esc(" " + row.time) : ""),
        "LOCATION:" + esc("렛츠런파크 " + row.region), "DESCRIPTION:" + esc((row.description || "") + "\n" + url), "URL:" + url, "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }
  var add = wrap.querySelector("[data-add-calendar]");
  if (add) add.addEventListener("click", function () {
    var blob = new Blob([buildICS()], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = id + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    if (typeof window.showToast === "function") window.showToast("캘린더 파일을 내려받았어요. 열면 일정이 저장돼요");
  });
})();

(function () {
  "use strict";
  var MAP = {
    "서울": "https://map.naver.com/p/entry/place/11882754?placePath=%2Fhome",
    "부산경남": "https://map.naver.com/p/entry/place/12218567?placePath=%2Fhome",
    "제주": "https://map.naver.com/p/entry/place/11816108?placePath=%2Fhome",
    "영천": "https://map.naver.com/p/entry/place/2026652466?placePath=%2Fhome"
  };
  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  if (!id || typeof window.getSearchableContent !== "function") return;
  var self = window.getSearchableContent().filter(function (c) { return c.contentId === id; })[0];
  if (!self || !MAP[self.region]) return;
  Array.prototype.forEach.call(document.querySelectorAll("main .visit__item"), function (item) {
    var label = item.querySelector(".visit__label");
    if (!label || label.textContent.indexOf("오시는 길") === -1) return;
    if (item.querySelector("a")) return;
    var a = document.createElement("a");
    a.className = "visit__route"; a.href = MAP[self.region]; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "렛츠런파크 " + self.region + " 길찾기, 네이버 지도 새 창 열림");
    a.innerHTML = '<i class="ico ico--pin" aria-hidden="true"></i>길찾기';
    item.appendChild(a);
  });
})();

(function () {
  "use strict";
  var back = document.querySelector(".detail-back");
  if (!back || !document.referrer) return;
  var ref;
  try { ref = new URL(document.referrer); } catch (e) { return; }
  if (ref.origin !== window.location.origin) return;
  var m = /\/(hub|collection)\/([a-z-]+)\.html/.exec(ref.pathname);
  if (!m) return;
  var label = "목록으로";
  if (m[1] === "hub") label = { "play-now": "PLAY NOW로", "experience": "체험으로", "places": "공원 탐색으로", "live": "SNS로" }[m[2]] || "목록으로";
  else { var t = ref.searchParams.get("topic"); label = { event: "행사 목록으로", experience: "체험 목록으로", places: "공간·시설로", taste: "취향대로 둘러보기로", live: "SNS로", course: "코스로" }[t] || "목록으로"; }
  back.href = ref.href;
  var txt = Array.prototype.filter.call(back.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0];
  if (txt) txt.nodeValue = " " + label; else back.appendChild(document.createTextNode(" " + label));
})();

(function () {
  "use strict";
  var cta = document.querySelector(".detail-hero__cta");
  if (!cta) return;
  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : null;
  if (!id) return;

  function rowOf(list, key) { return (list || []).filter(function (x) { return x && x[key] === id; })[0] || null; }
  var sch = rowOf(window.SCHEDULE_DATA, "id");
  var item = rowOf(typeof window.getSearchableContent === "function" ? window.getSearchableContent() : window.CONTENT_DATA, "contentId");
  var over = !!(sch && typeof window.scheduleIsEnded === "function" && window.scheduleIsEnded(sch)) ||
    !!(item && typeof window.contentOffStatus === "function" && window.contentOffStatus(item) === "종료");
  if (over) {
    Array.prototype.forEach.call(cta.querySelectorAll(".btn--accent"), function (el) { el.parentNode.removeChild(el); });
    return;
  }
  if (cta.querySelector(".btn--accent")) return;
  function urlOf(list, key) { var r = (list || []).filter(function (x) { return x && x[key] === id; })[0]; return r && r.reservationUrl ? r.reservationUrl : null; }
  var url = urlOf(typeof window.getSearchableContent === "function" ? window.getSearchableContent() : null, "contentId") || urlOf(window.CONTENT_DATA, "contentId") || urlOf(window.SCHEDULE_DATA, "id");
  if (!url) return;
  var title = (document.querySelector(".detail-hero__title") || {}).textContent || "";
  var a = document.createElement("a");
  a.className = "btn btn--pill btn--accent btn--lg"; a.href = url; a.target = "_blank"; a.rel = "noopener";
  a.setAttribute("aria-label", title.trim() + " 예약하기, 새 창 열림");
  a.textContent = "예약하기";
  cta.insertBefore(a, cta.firstChild);
})();

(function () {
  "use strict";
  var I = { cal: "calendar", clock: "clock", pin: "pin", ticket: "ticket", user: "user", info: "info" };
  function pick(t) {
    if (/기간|일정|개최|접수|운영일|기념|경마시행|결과/.test(t)) return "cal";
    if (/시간|운영/.test(t)) return "clock";
    if (/장소|위치|지역|집결/.test(t)) return "pin";
    if (/문의|전화/.test(t)) return "phone";
    if (/요금|참가비|관람료|가격|시상|이용요금/.test(t)) return "ticket";
    if (/대상|정원|인원|연령/.test(t)) return "user";
    return null;
  }
  var META_ICONS = false;
  Array.prototype.forEach.call(META_ICONS ? document.querySelectorAll(".detail-meta__label") : [], function (el) {
    var k = pick(el.textContent.trim());
    if (!k || !I[k] || el.querySelector(".ico")) return;
    el.insertAdjacentHTML("afterbegin", '<i class="ico ico--' + I[k] + '" aria-hidden="true"></i>');
  });
})();

(function () {
  "use strict";
  var bar = document.querySelector(".detail-hero__cta");
  if (!bar) return;
  var CTA_SHORT = 6;
  var busy = false;
  function label(b) { return (b.textContent || "").replace(/\s+/g, " ").trim(); }
  function auxOf() {
    return Array.prototype.filter.call(bar.children, function (b) {
      return b.classList.contains("btn") && !b.hidden && !b.classList.contains("btn--accent") && !b.classList.contains("btn-like") &&
        !b.hasAttribute("data-share-open") && !b.hasAttribute("data-calendar-link") && !b.hasAttribute("data-more-jump");
    });
  }
  function listOf() {
    var sec = document.getElementById("related-links");
    if (!sec) {
      sec = document.createElement("section");
      sec.className = "detail-section"; sec.id = "related-links";
      sec.innerHTML = '<header class="section__head section__head--sub"><div class="section__head__top"><h2>관련 링크</h2></div></header><ul class="detail-list"></ul>';
      var secs = document.querySelectorAll("main .detail-section");
      var after = secs.length ? secs[secs.length - 1] : document.querySelector(".detail-hero");
      if (!after || !after.parentNode) return null;
      after.parentNode.insertBefore(sec, after.nextSibling);
    }
    return sec.querySelector(".detail-list");
  }
  function fold(aux) {
    var list = listOf();
    if (!list) return;
    var more = bar.querySelector("[data-more-jump]");
    if (!more) {
      more = document.createElement("a");
      more.className = "btn btn--pill btn--outline btn--lg"; more.href = "#related-links"; more.setAttribute("data-more-jump", "");
      more.addEventListener("click", function (e) {
        var target = document.getElementById("related-links");
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      bar.insertBefore(more, aux[0]);
    }
    aux.forEach(function (b) {
      var li = document.createElement("li"), h = document.createElement("h4");
      h.textContent = label(b);
      if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", h.textContent);
      b.className = "btn btn--outline";
      b.innerHTML = '<i class="ico ico--arrow-up-right ico-svg" aria-hidden="true"></i>바로가기';
      li.appendChild(h); li.appendChild(b); list.appendChild(li);
    });
    more.textContent = "관련 링크 " + list.children.length;
  }
  function fit() {
    bar.classList.remove("is-tight");
    if (bar.scrollWidth > bar.clientWidth + 1) bar.classList.add("is-tight");
  }
  function layout() {
    if (busy) return;
    busy = true;
    var aux = auxOf();
    var folded = !!bar.querySelector("[data-more-jump]");
    var isLong = aux.some(function (b) { return label(b).length > CTA_SHORT; });
    if (aux.length && (folded || (aux.length >= 2 && (isLong || aux.length > 2)))) { fold(aux); aux = auxOf(); }
    var main = bar.querySelector(".btn--accent:not([hidden])");
    var more = bar.querySelector("[data-more-jump]");
    bar.setAttribute("data-slots", String(aux.length + (more ? 1 : 0) + (main ? 1 : 0)));
    bar.classList.toggle("is-even", !!main && !more && aux.length === 1 && label(aux[0]).length > CTA_SHORT);
    fit();
    busy = false;
  }
  layout();
  window.addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(fit);
  if (typeof MutationObserver === "function") new MutationObserver(layout).observe(bar, { childList: true });
})();

(function () {
  "use strict";
  if (!document.body.classList.contains("detail-page")) return;
  var inner = document.querySelector(".gnb__inner");
  if (!inner) return;
  var back = document.querySelector(".detail-back");
  var mediaEl = document.querySelector(".detail-hero__media[data-content-id]");
  var id = mediaEl ? mediaEl.getAttribute("data-content-id") : "";
  var titleEl = document.querySelector(".detail-hero__title");
  var title = titleEl ? titleEl.textContent.trim() : document.title.split(" · ")[0];
  var backA = document.createElement("a");
  backA.className = "dh-btn dh-back"; backA.href = back ? back.getAttribute("href") : "../home/index.html";
  backA.setAttribute("aria-label", back ? back.textContent.trim().replace(/로$/, "") + "로 돌아가기" : "홈으로");
  backA.innerHTML = '<i class="ico ico--chevron-left" aria-hidden="true"></i>';

  var homeA = document.createElement("a"); homeA.className = "dh-btn dh-home"; homeA.href = "../home/index.html"; homeA.setAttribute("aria-label", "홈으로");
  homeA.innerHTML = '<i class="ico ico--home" aria-hidden="true"></i>';
  var ttl = document.createElement("span"); ttl.className = "dh-title"; ttl.textContent = title; ttl.setAttribute("aria-hidden", "true");
  var actions = document.createElement("div"); actions.className = "dh-group dh-actions";
  var lead = document.createElement("div"); lead.className = "dh-group dh-lead";

  var like = document.createElement("button"); like.type = "button"; like.className = "dh-btn dh-like"; like.setAttribute("aria-label", "좋아요"); like.setAttribute("aria-pressed", "false");
  like.setAttribute("data-like", ""); if (id) like.setAttribute("data-content-id", id);
  like.innerHTML = '<i class="ico ico--heart" aria-hidden="true"></i>';
  if (id) actions.appendChild(like);
  document.addEventListener("click", function (e) {
    var hit = e.target.closest ? e.target.closest("[data-like]") : null;
    if (!hit) return;
    setTimeout(function () {
      var v = hit.getAttribute("aria-pressed");
      Array.prototype.forEach.call(document.querySelectorAll("[data-like]"), function (x) { x.setAttribute("aria-pressed", v); });
    }, 0);
  });
  var shareSrc = document.querySelector(".detail-hero__cta [data-share-open]");
  if (shareSrc) {
    var share = document.createElement("button"); share.type = "button"; share.className = "dh-btn"; share.setAttribute("aria-label", "공유"); share.setAttribute("data-share-track", "");
    share.innerHTML = '<i class="ico ico--share" aria-hidden="true"></i>';
    share.addEventListener("click", function () { shareSrc._opener = share; shareSrc.click(); shareSrc._opener = null; });
    actions.appendChild(share);
  } else {

    var share2 = document.createElement("button"); share2.type = "button"; share2.className = "dh-btn"; share2.setAttribute("aria-label", "공유"); share2.setAttribute("data-share-track", "");
    share2.innerHTML = '<i class="ico ico--share" aria-hidden="true"></i>';
    share2.addEventListener("click", function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { if (window.showToast) window.showToast("링크를 복사했어요"); });
    });
    actions.appendChild(share2);
  }
  lead.appendChild(backA);
  lead.appendChild(homeA);
  inner.insertBefore(lead, inner.firstChild);
  inner.insertBefore(ttl, lead.nextSibling);
  inner.appendChild(actions);

  Array.prototype.some.call(document.querySelectorAll(".detail-hero .detail-meta__row"), function (row) {
    var label = row.querySelector(".detail-meta__label"), value = row.querySelector(".detail-meta__value");
    if (!label || !value || !/^(위치|장소|지역)$/.test(label.textContent.trim())) return false;
    var text = value.textContent;
    var park = /제주\s*목장/.test(text) ? "제주목장" : (/렛츠런파크\s*(서울|부산경남|제주|영천)/.exec(text) || [])[1];
    var src = Array.prototype.filter.call(document.querySelectorAll("#visitInfoPanel a"), function (a) { return a.textContent.trim() === park; })[0];
    if (!src) return true;
    var has = value.querySelector(".detail-meta__map");
    if (has) { has.href = src.href; return true; }
    var map = document.createElement("a"); map.className = "detail-meta__map"; map.href = src.href; map.target = "_blank"; map.rel = "noopener noreferrer";
    map.setAttribute("aria-label", park + " 위치 지도 보기, 새 창 열림");
    map.innerHTML = '지도 보기<i class="ico ico--arrow-up-right" aria-hidden="true"></i>';
    value.appendChild(map);
    return true;
  });

  var gnb = document.querySelector(".gnb"), mq = window.matchMedia("(max-width:767px)");
  var ticking = false;
  function sync() {
    ticking = false;
    if (!mq.matches) { gnb.classList.remove("is-solid", "is-titled"); return; }
    var edge = Math.round(gnb.getBoundingClientRect().top) + 56;
    var mediaBottom = mediaEl ? mediaEl.getBoundingClientRect().bottom : 0;
    gnb.classList.toggle("is-solid", !mediaEl || mediaBottom <= edge);
    var titleBottom = titleEl ? titleEl.getBoundingClientRect().bottom : 0;
    gnb.classList.toggle("is-titled", titleBottom <= edge);
  }
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(sync); }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  sync();

  var bar = document.querySelector(".detail-hero__cta");
  function syncBar() {
    if (!bar) return;
    var hasPrimary = false;
    if (mq.matches) {
      Array.prototype.forEach.call(bar.querySelectorAll(".btn"), function (b) {
        if (b.hasAttribute("data-share-open")) return;
        if (getComputedStyle(b).display !== "none") hasPrimary = true;
      });
    } else hasPrimary = true;
    document.body.classList.toggle("no-cta-bar", !hasPrimary);

    var fixed = window.matchMedia("(max-width:997px)").matches && !(mq.matches && !hasPrimary);
    document.body.style.setProperty("--cta-bar-h", (fixed ? bar.offsetHeight : 0) + "px");
  }
  syncBar();
  window.addEventListener("resize", syncBar);
  if (mq.addEventListener) mq.addEventListener("change", syncBar); else if (mq.addListener) mq.addListener(syncBar);

  if (bar && typeof MutationObserver === "function") new MutationObserver(syncBar).observe(bar, { childList: true });
})();

(function () {
  var buttons = document.querySelectorAll("[data-calendar-link]");
  if (!buttons.length) return;

  var pageUrl = location.href.split("#")[0].split("?")[0];
  var backUrl = pageUrl + "?utm_source=google_calendar&utm_medium=calendar&utm_campaign=add_to_calendar";
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parse(s) { return new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)); }
  function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function md(d) { return (d.getMonth() + 1) + "." + d.getDate() + "(" + DOW[d.getDay()] + ")"; }

  function parseRanges(raw) {
    return String(raw || "").split(",").map(function (part) {
      var p = part.trim().split("-");
      if (p.length !== 2 || p[0].length !== 8 || p[1].length !== 8) return null;
      var a = parse(p[0]), b = parse(p[1]);
      if (isNaN(a.getTime()) || isNaN(b.getTime()) || b < a) return null;
      return { start: a, last: b, endExclusive: new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1) };
    }).filter(Boolean);
  }
  function rangeLabel(r) {
    return r.start.getTime() === r.last.getTime() ? md(r.start) : md(r.start) + "~" + md(r.last);
  }
  function linkFor(d, r) {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(d.title)
      + "&dates=" + ymd(r.start) + "/" + ymd(r.endExclusive)
      + "&ctz=Asia/Seoul"
      + "&location=" + encodeURIComponent(d.location || "")
      + "&details=" + encodeURIComponent((d.details ? d.details + "\n" : "") + backUrl);
  }

  var cssInjected = false;
  function injectCss() {
    if (cssInjected) return;
    cssInjected = true;
    var st = document.createElement("style");
    st.id = "calMenuCss";
    st.textContent =
      "@media (min-width:998px){.detail-hero__cta.has-cal-menu{position:relative}}" +
      ".cal-menu{position:absolute;z-index:70;margin:0;padding:8px;list-style:none;display:flex;flex-direction:column;gap:4px;" +
        "background:var(--white,#fff);border:1px solid var(--line,#e5e5e5);border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.14)}" +
      ".cal-menu[hidden]{display:none}" +

      ".detail-hero__info.cal-open-host{z-index:40}" +
      ".cal-menu__title{padding:6px 12px 4px;font-size:13px;font-weight:600;color:var(--grey,#767676)}" +
      ".cal-menu a{display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 16px;border-radius:12px;" +
        "font-size:15px;font-weight:700;color:var(--ink,#111);text-decoration:none;white-space:nowrap}" +
      ".cal-menu a:hover,.cal-menu a:focus-visible{background:var(--grey-100,#f3f3f3)}" +
      "@media (min-width:998px){.cal-menu{left:0;right:0;top:calc(100% + 8px)}.cal-menu.is-up{top:auto;bottom:calc(100% + 8px)}}" +

      "@media (max-width:997px){.cal-menu{left:16px;right:96px;bottom:calc(100% + 8px)}}" +

      ".detail-cal__head.has-cal-menu{position:relative}" +
      ".detail-cal__head>.cal-menu{left:auto;right:0;top:calc(100% + 8px);bottom:auto;min-width:240px;max-width:100%}" +
      ".detail-cal__head>.cal-menu.is-up{top:auto;bottom:calc(100% + 8px)}";
    document.head.appendChild(st);
  }

  Array.prototype.forEach.call(buttons, function (btn) {
    var d = btn.dataset;
    var ranges = parseRanges(d.ranges);
    if (!d.title || !ranges.length) return;

    if (ranges.length === 1) {
      btn.href = linkFor(d, ranges[0]);
      btn.target = "_blank";
      btn.rel = "noopener";
      return;
    }

    injectCss();
    var cta = btn.closest(".detail-hero__cta") || btn.parentNode;
    cta.classList.add("has-cal-menu");
    var menu = document.createElement("ul");
    menu.className = "cal-menu";
    menu.id = "calMenu" + Math.random().toString(36).slice(2, 7);
    menu.hidden = true;
    var title = document.createElement("li");
    title.className = "cal-menu__title";
    title.textContent = "추가할 일정을 선택하세요";
    menu.appendChild(title);
    ranges.forEach(function (r) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = linkFor(d, r);
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = rangeLabel(r);
      a.addEventListener("click", function () { setOpen(false); });
      li.appendChild(a);
      menu.appendChild(li);
    });
    cta.appendChild(menu);

    btn.setAttribute("role", "button");
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-controls", menu.id);
    btn.setAttribute("aria-label", "내 캘린더에 표시, 날짜 선택");

    function setOpen(open) {
      menu.hidden = !open;

      var host = btn.closest(".detail-hero__info");
      if (host) host.classList.toggle("cal-open-host", open && window.innerWidth >= 998);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) return;

      if (window.innerWidth < 998 && !menu.parentNode.classList.contains("detail-cal__head")) return;
      var fab = document.querySelector(".fab-stack");
      function place(up) { menu.classList.toggle("is-up", up); }
      function fits() { var r = menu.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }
      function hitsFab() {
        if (!fab) return false;
        var a = menu.getBoundingClientRect(), b = fab.getBoundingClientRect();
        return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      }

      var order = [false, true], pick = null, fallback = null;
      for (var i = 0; i < order.length; i++) {
        place(order[i]);
        if (fits() && !hitsFab()) { pick = order[i]; break; }
        if (fallback === null && fits()) fallback = order[i];
      }
      place(pick !== null ? pick : (fallback !== null ? fallback : false));
    }
    setOpen(false);
    var openY = 0;
    btn.addEventListener("click", function (e) { e.preventDefault(); openY = window.pageYOffset; setOpen(menu.hidden); });
    window.addEventListener("scroll", function () {
      if (!menu.hidden && Math.abs(window.pageYOffset - openY) > 40) setOpen(false);
    }, { passive: true });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setOpen(false); btn.focus(); }
    });
  });
})();

if (window.lpToday && window.lpToday.lazy) { try { window.lpToday.lazy(); } catch (e) {} }
