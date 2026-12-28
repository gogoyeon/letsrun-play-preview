

(function () {
  "use strict";
  function ready() { document.documentElement.classList.add("is-ready"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();

(function () {
  "use strict";
  var fns = [], ticking = false;
  function run() { ticking = false; for (var i = 0; i < fns.length; i++) fns[i](); }
  window.onScrollFrame = function (fn) {
    if (!fns.length) window.addEventListener("scroll", function () { if (ticking) return; ticking = true; requestAnimationFrame(run); }, { passive: true });
    fns.push(fn);
  };
})();

(function () {
  "use strict";
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(mq && mq.matches); }
  function settle(el) { clearTimeout(el._motionTimer); el.classList.remove("is-resizing"); el.style.height = ""; }
  window.motionRefresh = function (el) {
    if (!el || reduced()) return;
    el.classList.remove("is-refresh");
    void el.offsetWidth;
    el.classList.add("is-refresh");
  };
  window.motionResize = function (el, change) {
    if (!el || reduced()) { change(); return; }
    settle(el);
    var from = el.offsetHeight;
    change();
    var to = el.offsetHeight;
    if (from === to) return;
    el.style.height = from + "px";
    el.classList.add("is-resizing");
    void el.offsetHeight;
    el.style.height = to + "px";
    el._motionTimer = setTimeout(function () { settle(el); }, 400);
  };
  document.addEventListener("transitionend", function (e) {
    if (e.propertyName === "height" && e.target.classList && e.target.classList.contains("is-resizing")) settle(e.target);
  });
  window.addEventListener("resize", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".is-resizing"), settle);
  });
  document.addEventListener("animationend", function (e) {
    if (e.animationName === "like-pop") { var b = e.target.closest ? e.target.closest("[data-like]") : null; if (b) b.classList.remove("is-pop"); }
    else if (e.animationName === "region-refresh" && e.target.classList) e.target.classList.remove("is-refresh");
  });

  document.addEventListener("touchstart", function () {}, { passive: true });
})();

(function () {
  "use strict";
  function byKeyboard(t) { try { return t.matches(":focus-visible"); } catch (e) { return true; } }
  window.holdAutoplay = function (el, onHover, onFocus) {
    var on = [
      ["pointerenter", function (e) { if (e.pointerType === "mouse") onHover(true); }],
      ["pointerleave", function (e) { if (e.pointerType === "mouse") onHover(false); }],
      ["focusin", function (e) { if (byKeyboard(e.target)) onFocus(true); }],
      ["focusout", function () { onFocus(false); }]
    ];
    on.forEach(function (p) { el.addEventListener(p[0], p[1]); });
    return function () { on.forEach(function (p) { el.removeEventListener(p[0], p[1]); }); };
  };
})();

(function () {
  "use strict";

  function extAttrs(url) {
    return /^https?:\/\//i.test(url || "") ? ' target="_blank" rel="noopener"' : "";
  }

  function swapIco(el, name) { if (el) el.className = el.className.replace(/\bico--[a-z0-9-]+/, "ico--" + name); }

  var openChipDropdowns = [];

  window.homeTastePref = {
    set: function (v) { try { window.sessionStorage.setItem("lp.home.taste", v); } catch (e) {  } },
    current: function () {
      var v = ""; try { v = window.sessionStorage.getItem("lp.home.taste") || ""; } catch (e) { v = ""; }
      return (window.activeThemes ? window.activeThemes() : []).some(function (t) { return t.themeId === v; }) ? v : "";
    }
  };

  var REGION_PREF_KEY = "lp.home.region";
  var regionPrefListeners = [];
  window.homeRegionPref = {
    get: function () { try { return window.localStorage.getItem(REGION_PREF_KEY) || "all"; } catch (e) { return "all"; } },
    set: function (v) { try { if (v === "all") window.localStorage.removeItem(REGION_PREF_KEY); else window.localStorage.setItem(REGION_PREF_KEY, v); } catch (e) {  } },
    current: function () {
      var v = this.get();
      var ok = v === "all" || (window.activeRegions ? window.activeRegions() : []).some(function (r) { return r.regionId === v; });
      return ok ? v : "all";
    },
    onChange: function (fn) { regionPrefListeners.push(fn); },
    emit: function (v) { regionPrefListeners.forEach(function (fn) { fn(v); }); }
  };

  function wireChipDropdown(opts) {
    var dd = document.getElementById(opts.ddId), btn = document.getElementById(opts.btnId),
        panel = document.getElementById(opts.panelId),
        label = opts.labelId ? document.getElementById(opts.labelId) : null,
        caret = opts.caretId ? document.getElementById(opts.caretId) : null;
    if (!dd || !btn || !panel) return null;

    function close() {
      if (panel.hidden) return;
      var hadFocus = panel.contains(document.activeElement);
      panel.hidden = true;
      panel.style.top = ""; panel.style.left = ""; panel.style.right = "";
      btn.setAttribute("aria-expanded", "false");
      if (caret) caret.classList.remove("is-up");
      var idx = openChipDropdowns.indexOf(close);
      if (idx > -1) openChipDropdowns.splice(idx, 1);
      if (opts.onClose) opts.onClose();
      if (hadFocus) btn.focus();
    }
    function open() {

      openChipDropdowns.slice().forEach(function (otherClose) { otherClose(); });
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      if (caret) caret.classList.add("is-up");

      var r = btn.getBoundingClientRect();
      panel.style.top = (r.bottom + 8) + "px";
      panel.style.left = r.left + "px";
      panel.style.right = "auto";
      var pr = panel.getBoundingClientRect();
      if (pr.right > document.documentElement.clientWidth - 8) {
        panel.style.left = "auto";
        panel.style.right = (document.documentElement.clientWidth - r.right) + "px";
      }
      openChipDropdowns.push(close);
      if (opts.onOpen) opts.onOpen();
      var cur = panel.querySelector(".is-checked") || panel.querySelector("[" + opts.attr + "]");
      if (cur) cur.focus();
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel.hidden) open(); else close();
    });
    Array.prototype.forEach.call(panel.querySelectorAll("[" + opts.attr + "]"), function (opt) {
      opt.addEventListener("click", function () {
        opts.onSelect(opt.getAttribute(opts.attr));
        if (label) label.textContent = opt.textContent.replace(/^✓/, "").trim();
        Array.prototype.forEach.call(panel.querySelectorAll("[" + opts.attr + "]"), function (o) {
          var on = o === opt;
          o.classList.toggle("is-checked", on);
          o.setAttribute("aria-selected", String(on));
        });
        close();
      });
    });
    document.addEventListener("click", function (e) { if (!panel.hidden && !e.target.closest("#" + opts.ddId)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

    window.addEventListener("scroll", function () { if (!panel.hidden) close(); }, true);
    window.addEventListener("resize", function () { if (!panel.hidden) close(); });
    return { open: open, close: close };
  }
  window.wireChipDropdown = wireChipDropdown;

  function renderFilterChips(container, items, opts) {
    if (!container) return;
    opts = opts || {};
    var attr = opts.attr || "data-value";
    var cls = opts.itemClass || "chip";
    var current = opts.selected != null ? opts.selected : (items[0] && items[0].value);
    container.innerHTML = items.map(function (it) {
      var on = it.value === current;
      return '<button type="button" class="' + cls + (on ? ' is-selected' : '') + '" ' + attr + '="' + it.value + '" aria-pressed="' + on + '">' + (it.icon || "") + it.label + '</button>';
    }).join("");

    container._filterChipsAttr = attr;
    container._filterChipsOnSelect = opts.onSelect;
    if (!container._filterChipsWired) {
      container._filterChipsWired = true;
      container.addEventListener("click", function (e) {
        var a = container._filterChipsAttr;
        var btn = e.target.closest ? e.target.closest("[" + a + "]") : null;
        if (!btn || !container.contains(btn)) return;
        var value = btn.getAttribute(a);
        Array.prototype.forEach.call(container.querySelectorAll("[" + a + "]"), function (c) {
          var on = c === btn;
          c.classList.toggle("is-selected", on);
          c.setAttribute("aria-pressed", String(on));
        });
        if (container._filterChipsOnSelect) container._filterChipsOnSelect(value);
      });
    }
  }
  window.renderFilterChips = renderFilterChips;

  var toastEl = null, toastTimer = 0;
  window.showToast = function (msg, ms) {
    if (!msg) return;
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    clearTimeout(toastTimer);

    toastEl.classList.remove("is-on");
    void toastEl.offsetWidth;
    toastEl.classList.add("is-on");
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, ms || 2200);
  };

  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-like]") : null;
    if (!btn) return;
    setTimeout(function () {
      var on = btn.getAttribute("aria-pressed") === "true";
      if (on) btn.classList.add("is-pop");
      window.showToast(on ? "좋아요를 눌렀어요" : "좋아요를 취소했어요");
    }, 0);
  });

  window.cardMediaHTML = function (s) {
    var on = function (k) { return !s.slots || s.slots[k] !== false; };
    var badges =
      (on("region") && s.region ? '<span class="card-region-badge">' + s.region + '</span>' : "") +
      (on("kind") && s.kind && s.kind.label ? '<span class="tag ' + (s.kind.cls || "tag--cat") + '">' + s.kind.label + '</span>' : "");
    return (
      '<div class="card__media' + (s.mediaCls ? " " + s.mediaCls : "") + (s.poster ? " is-poster" : "") + '" data-dim' + (s.image ? ' style="--img:url(' + s.image + ')"' : "") + '>' +
        (s.mediaInner || "") +
        (badges ? '<span class="card__media-badges">' + badges + '</span>' : "") +
      '</div>'
    );
  };

  var META_ICONS = { date: "calendar-bold", place: "pin-bold" };
  window.metaIconHTML = function (kind) {
    return META_ICONS[kind] ? '<i class="ico ico--' + META_ICONS[kind] + ' meta-ico" aria-hidden="true"></i>' : "";
  };
  window.cardHTML = function (s) {
    var on = function (k) { return !s.slots || s.slots[k] !== false; };

    var statusHTML = on("status") && s.status && window.statusBadgeHTML ? window.statusBadgeHTML(s.status) : "";
    var foot = s.reserve ? '<p class="card__foot">' + statusHTML + '<span class="card__reserve">예약 가능</span></p>' : statusHTML;
    var text =
      '<h3 class="card__title">' + s.title + '</h3>' +
      (on("desc") && s.desc ? '<p class="card__sub">' + s.desc + '</p>' : "") +
      (on("meta") && s.meta ? '<p class="card__meta' + (s.metaIcon ? " card__meta--info" : "") + '">' + (s.metaIcon ? window.metaIconHTML(s.metaIcon) : "") + s.meta + '</p>' : "") +
      foot +
      (on("action") && s.action && s.action.label ? '<span class="btn ' + (s.action.cls || "btn--outline") + ' card__action">' + s.action.label + '</span>' : "");
    return (
      '<a class="card card--' + (s.size || "pick") + (s.cls ? " " + s.cls : "") + '" href="' + s.href + '"' +
        (s.external ? ' target="_blank" rel="noopener noreferrer"' : "") + (s.attrs || "") + '>' +
        window.cardMediaHTML(s) +
        (s.body ? '<div class="card__body">' + text + '</div>' : text) +
      '</a>'
    );
  };

  window.cardKind = function (c) {
    if (c.facilityType) return { label: c.facilityType, cls: "tag--type" };
    if (c.category) return { label: c.category, cls: "tag--cat " + (window.categoryBadgeClass ? window.categoryBadgeClass(c.category) : "") };
    return null;
  };

  window.cardDateLabel = function (iso) {
    var d = new Date(iso + "T00:00:00");
    return (d.getMonth() + 1) + "." + d.getDate() + "(" + "일월화수목금토"[d.getDay()] + ")";
  };

  window.cardDateRange = function (startIso, endIso) {
    if (!startIso) return "";
    return window.cardDateLabel(startIso) + (endIso && endIso !== startIso ? "~" + window.cardDateLabel(endIso) : "");
  };

  window.contentCardHTML = function (c, slots, extra) {
    var thumb = (extra && extra.photo) || !window.contentThumb ? { src: c.image, poster: false } : window.contentThumb(c.contentId);
    var regionId = window.regionIdOf ? window.regionIdOf(c.region) : c.region;
    var off = (c.date && window.scheduleIsEnded && window.scheduleIsEnded(c)) ? "종료" : (window.contentOffLabel ? window.contentOffLabel(c) : "");
    return window.cardHTML({
      size: (extra && extra.size) || "pick",
      cls: off ? "is-off" : "",
      href: c.detailUrl,
      attrs: ' data-region="' + regionId + '"' +
        (c.facilityType ? ' data-type="' + c.facilityType + '"' : "") +
        (c.theme && c.theme.length ? ' data-theme="' + c.theme.join(" ") + '"' : ""),
      image: thumb.src || c.image,
      poster: thumb.poster,
      region: c.region,
      kind: window.cardKind(c),
      title: c.title,
      desc: c.shortDescription,
      meta: c.dateLabelOverride || (c.date ? window.cardDateRange(c.date, c.endDate) : (c.hoursSummary || "")),
      metaIcon: c.metaKind || "date",
      status: off || (extra && extra.status) || "",
      reserve: !off && !!(extra && extra.reserve && c.reservationUrl),
      slots: slots
    });
  };

  function wireGnbDropdown(ddId, btnId, panelId, caretId) {
    var dd = document.getElementById(ddId), btn = document.getElementById(btnId), panel = document.getElementById(panelId),
        caret = caretId ? document.getElementById(caretId) : null;
    if (!dd || !btn || !panel) return;

    function close() {
      if (panel.hidden) return;
      var hadFocus = panel.contains(document.activeElement);
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (caret) caret.classList.remove("is-up");
      var idx = openChipDropdowns.indexOf(close);
      if (idx > -1) openChipDropdowns.splice(idx, 1);
      if (hadFocus) btn.focus();
    }
    function open() {

      var r = btn.getBoundingClientRect();
      if (!r.width && !r.height) return;
      openChipDropdowns.slice().forEach(function (otherClose) { otherClose(); });
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      if (caret) caret.classList.add("is-up");
      panel.style.top = (r.bottom + 8) + "px";
      panel.style.left = r.left + "px";
      panel.style.right = "auto";
      var pr = panel.getBoundingClientRect();
      if (pr.right > document.documentElement.clientWidth - 8) {
        panel.style.left = "auto";
        panel.style.right = (document.documentElement.clientWidth - r.right) + "px";
      }
      openChipDropdowns.push(close);
      var first = panel.querySelector("a");
      if (first) first.focus();
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel.hidden) open(); else close();
    });

    Array.prototype.forEach.call(panel.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () { close(); });
    });
    document.addEventListener("click", function (e) { if (!panel.hidden && !e.target.closest("#" + ddId) && !e.target.closest("#" + panelId)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    window.addEventListener("resize", function () { if (!panel.hidden) close(); });
  }
  wireGnbDropdown("visitInfoDD", "visitInfoBtn", "visitInfoPanel", "visitInfoCaret");

  function endAnim(el) {
    if (el._anim) cancelAnimationFrame(el._anim);
    el._anim = null;
    el.classList.remove("is-animating");
  }

  function bezierEase(x1, y1, x2, y2) {
    return function (p) {
      var t = p, i, x, d;
      for (i = 0; i < 6; i++) {
        x = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t - p;
        d = 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
        if (Math.abs(d) < 1e-6) break;
        t -= x / d;
      }
      return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    };
  }
  function animateScroll(el, target, ms, ease, done) {
    endAnim(el);
    var max = el.scrollWidth - el.clientWidth;
    target = Math.max(0, Math.min(target, max));
    var start = el.scrollLeft, t0 = null;

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 0;
    ms = ms || 300;
    if (ms === 0) { el.scrollLeft = target; el._anim = null; el.dispatchEvent(new Event("scroll")); if (done) done(); return; }

    el.classList.add("is-animating");

    var primed = !(ease || done);
    function frame(t) {
      if (!primed) { primed = true; el._anim = requestAnimationFrame(frame); return; }
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / ms);
      var e = ease ? ease(p) : 1 - Math.pow(1 - p, 3);
      el.scrollLeft = start + (target - start) * e;
      if (p < 1) { el._anim = requestAnimationFrame(frame); }
      else { el._anim = null; el.classList.remove("is-animating"); el.dispatchEvent(new Event("scroll")); if (done) done(); }
    }
    el._anim = requestAnimationFrame(frame);
  }

  var carouselResyncGraceUntil = 0;

  function createLoopCarousel(track, opts) {
    if (!track) return null;
    opts = opts || {};
    var real = Array.prototype.slice.call(track.children);
    var n = real.length;
    if (n < 2) return null;

    function fitWidth() {
      if (!opts.intWidth || !track.parentElement) return;
      track.style.width = "";

      var w = track.getBoundingClientRect().width, s = real[0].getBoundingClientRect().width;

      if (w && Math.abs(w - s) < 1 && w !== Math.floor(w)) track.style.width = Math.ceil(w) + "px";
    }
    fitWidth();

    function coverCount() {
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var need = track.clientWidth || 0;
      var total = 0, i;
      for (i = 0; i < n; i++) total += real[i].getBoundingClientRect().width + gap;

      if (!total || total < need * 2) return n;
      var sum = 0, k = 0;
      while (k < n && sum < need) { sum += real[k].getBoundingClientRect().width + gap; k++; }
      return Math.min(n, Math.max(1, k + 1));
    }
    function markClone(el) {
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("tabindex", "-1");
      el.classList.remove("is-active");
    }
    var C = coverCount();
    for (var ci = 0; ci < C; ci++) {
      var lead = real[n - 1 - ci].cloneNode(true); markClone(lead);
      track.insertBefore(lead, track.firstChild);
      var trail = real[ci].cloneNode(true); markClone(trail);
      track.appendChild(trail);
    }
    track.setAttribute("data-carousel-loop", "true");

    var extPos = 0, realIndex = 0, resetTimer = null;

    var touching = false;

    var liveOn = false, liveTimer = null;
    function onTouchStart() { touching = true; liveOn = true; clearTimeout(liveTimer); endAnim(track); }
    function onTouchEnd() {
      touching = false;
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function () { liveOn = false; }, 1500);
      if (opts.onUserScroll) opts.onUserScroll();

      clearTimeout(scrollSyncTimer);
      scrollSyncTimer = setTimeout(function () {
        if (touching || track._anim) return;
        if (extPos < C || extPos >= C + n) settle(extPos, false);
      }, 250);
    }
    track.addEventListener("touchstart", onTouchStart, { passive: true });
    track.addEventListener("touchend", onTouchEnd, { passive: true });
    track.addEventListener("touchcancel", onTouchEnd, { passive: true });

    function extIndex(r) { return r + C; }
    function realFromExt(ext) { return ((ext - C) % n + n) % n; }
    function targetOf(ext) {
      var el = track.children[ext];
      if (!el) return 0;

      var er = el.getBoundingClientRect(), tr = track.getBoundingClientRect();
      var left = er.left - tr.left + track.scrollLeft;
      var raw;
      if (opts.align === "center") raw = left - (track.clientWidth - er.width) / 2;
      else {
        var pl = parseFloat(getComputedStyle(track).paddingLeft) || 0;
        raw = left - pl;
      }

      var max = track.scrollWidth - track.clientWidth;
      return Math.max(0, Math.min(raw, max));
    }
    function nearestExt() {
      var best = 0, bestDist = Infinity;
      Array.prototype.forEach.call(track.children, function (kid, idx) {
        var d = Math.abs(targetOf(idx) - track.scrollLeft);
        if (d < bestDist) { bestDist = d; best = idx; }
      });
      return best;
    }

    function settle(ext, animated, soft, quiet) {
      clearTimeout(resetTimer);
      extPos = ext;
      realIndex = realFromExt(ext);
      if (opts.onChange && !quiet) opts.onChange(realIndex, n);
      var isClone = ext < C || ext >= C + n;

      function rewind() {
        if (touching) return;
        endAnim(track);
        var corrected = ext < C ? ext + n : ext - n;
        extPos = corrected;
        track.scrollLeft = targetOf(corrected);
      }
      if (opts.live) {

        if (animated) animateScroll(track, targetOf(ext), soft && opts.moveMs ? opts.moveMs : 400, soft ? opts.moveEase : null, isClone ? rewind : null);
        else { track.scrollLeft = targetOf(ext); if (isClone) resetTimer = setTimeout(rewind, 0); }
        return;
      }
      if (animated) animateScroll(track, targetOf(ext), 400);
      else track.scrollLeft = targetOf(ext);
      if (isClone) resetTimer = setTimeout(rewind, animated ? 420 : 0);
    }

    var scrollSyncTimer = null;
    var createdAt = Date.now();
    function onTrackScroll() {

      if (Date.now() - createdAt < 600) return;
      if (track.classList.contains("is-dragging") || track._anim) return;

      if (opts.live && liveOn && Date.now() >= carouselResyncGraceUntil) {
        var liveReal = realFromExt(nearestExt());
        if (liveReal !== realIndex) { realIndex = liveReal; if (opts.onChange) opts.onChange(realIndex, n); }
      }

      if (opts.onPeek && liveOn && Date.now() >= carouselResyncGraceUntil) opts.onPeek(realFromExt(nearestExt()));
      clearTimeout(scrollSyncTimer);
      scrollSyncTimer = setTimeout(function () {
        if (Date.now() < carouselResyncGraceUntil) return;
        var nearest = nearestExt();
        if (nearest !== extPos) settle(nearest, false, false, !!opts.live && realFromExt(nearest) === realIndex);
      }, 150);
    }
    track.addEventListener("scroll", onTrackScroll, { passive: true });

    settle(extIndex(opts.initialReal || 0), false);

    var api = {
      goTo: function (r) {
        var target = ((r % n) + n) % n;

        if (n > 1 && target === (realIndex + 1) % n) { this.step(1); return; }
        if (n > 1 && target === (realIndex - 1 + n) % n) { this.step(-1); return; }
        settle(extIndex(target), true, true);
      },
      step: function (dir) { if (touching) return; settle(extPos + dir, true, true); },
      dragRelease: function () { settle(nearestExt(), true); },

      resync: function () {
        endAnim(track);
        clearTimeout(resetTimer);
        fitWidth();
        track.scrollLeft = targetOf(extPos);
      },

      destroy: function () {
        track.removeEventListener("scroll", onTrackScroll);
        track.removeEventListener("touchstart", onTouchStart);
        track.removeEventListener("touchend", onTouchEnd);
        track.removeEventListener("touchcancel", onTouchEnd);
        clearTimeout(scrollSyncTimer);
        clearTimeout(resetTimer);
        clearTimeout(liveTimer);
      },
      get realIndex() { return realIndex; },
      get total() { return n; }
    };

    if (opts.intWidth) {
      var fitTimer = null, refit = function () { clearTimeout(fitTimer); fitTimer = setTimeout(api.resync, 120); };
      window.addEventListener("resize", refit);

      if (window.ResizeObserver && track.parentElement) new ResizeObserver(refit).observe(track.parentElement);
    }
    return api;
  }

  function formatHeroDate(iso) {
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  function resolveHeroContent(contentId) {
    var data = window.SCHEDULE_DATA || [];
    for (var i = 0; i < data.length; i++) {
      if (data[i].id === contentId) return data[i];
    }
    return null;
  }

  function isWithinHeroWindow(cfg) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (cfg.heroStart) {
      var s = new Date(cfg.heroStart + "T00:00:00");
      if (today < s) return false;
    }
    if (cfg.heroEnd) {
      var e = new Date(cfg.heroEnd + "T23:59:59");
      if (today > e) return false;
    }
    return true;
  }

  function selectHomeFeatured() {
    if (!window.HERO_DATA) return [];
    return window.HERO_DATA
      .filter(function (cfg) { return cfg.homeFeatured && isWithinHeroWindow(cfg); })
      .map(function (cfg) {
        var content = resolveHeroContent(cfg.contentId) || cfg.content;
        if (!content) return null;

        if (!cfg.heroPhoto && !cfg.heroPhotoPC && !(content.desktopBannerImage && content.mobileBannerImage)) return null;

        var keptEnded = !!(content.keepAfterEnd && window.scheduleIsEnded && window.scheduleIsEnded(content));
        if (!keptEnded && window.scheduleIsEnded && window.scheduleIsEnded(content)) return null;

        var contentEntry = (window.CONTENT_DATA || []).filter(function (c) { return c.contentId === cfg.contentId; })[0];
        return {
          keptEnded: keptEnded,
          title: content.title, contentId: cfg.contentId, bannerOnly: !!cfg.content, region: content.region || "", category: content.category, date: content.date, endDate: content.endDate, status: content.status, url: content.url,
          desktopBannerImage: content.desktopBannerImage, mobileBannerImage: content.mobileBannerImage,
          image: contentEntry ? contentEntry.image : (cfg.content ? cfg.heroPhoto : ""),
          heroCopy: cfg.heroCopy || "", heroName: cfg.heroName || "",
          heroPhoto: cfg.heroPhoto || "",
          heroPhotoPC: cfg.heroPhotoPC || "", heroPhotoPCPosition: cfg.heroPhotoPCPosition || "", heroPhotoPosition: cfg.heroPhotoPosition || "", bannerPCPosition: cfg.bannerPCPosition || "",
          heroMotion: cfg.heroMotion || "", heroMotionPC: cfg.heroMotionPC || "",
          accessibilityText: cfg.accessibilityText, heroStart: cfg.heroStart, homeRank: cfg.homeRank,
          dateLabelOverride: content.dateLabelOverride,

          statusOverride: content.statusOverride,

          hideRegionInMeta: content.hideRegionInMeta
        };
      })
      .filter(Boolean)
      .sort(function (a, b) { return window.scheduleHomeOrder(a, b); });
  }
  var HOME_FEATURED = selectHomeFeatured();

  var HERO_TYPE = document.documentElement.getAttribute("data-hero-bg");
  if (HERO_TYPE !== "white" && HERO_TYPE !== "photo") HERO_TYPE = "blur";
  var HERO_PHOTO = HERO_TYPE === "photo";
  var HERO_PC = !HERO_PHOTO;

  function formatHeroCapDate(item) {
    function f(iso) { var d = new Date(iso + "T00:00:00"); return isNaN(d.getTime()) ? "" : (d.getMonth() + 1) + "." + d.getDate() + "(" + "일월화수목금토"[d.getDay()] + ")"; }
    var a = item.date ? f(item.date) : "", b = (item.endDate && item.endDate !== item.date) ? f(item.endDate) : "";
    return a + (a && b ? " ~ " + b : "");
  }

  function renderHeroSlides(featured) {
    var track = document.getElementById("heroTrack");
    if (!track) return;
    var todayStr = (typeof window.scheduleToday === "function") ? window.scheduleToday() : null;
    track.innerHTML = featured.map(function (item, i) {
      var photo = item.heroPhoto || item.image || "";
      var plain = photo || item.heroPhotoPC || "";
      var bakedImg = item.desktopBannerImage || item.mobileBannerImage || "";
      var deskImg = item.heroPhotoPC || photo || bakedImg;
      var baked = !HERO_PHOTO && !plain && !!bakedImg;
      var mobileImg = photo || item.mobileBannerImage || item.desktopBannerImage || item.heroPhotoPC || "";
      var label = item.accessibilityText || (item.region + ", " + item.title + ", " + formatHeroDate(item.date) + ", 상세 보기");

      var computedStatus = (item.date && typeof window.scheduleDisplayStatus === "function") ? window.scheduleDisplayStatus(item, todayStr) : "";

      var statusBadgeHTML = computedStatus ? '<span class="card-region-badge">' + (window.statusLabelOf ? window.statusLabelOf(computedStatus) : computedStatus) + '</span>' : "";
      var badgesHTML =
        '<div class="hero__badges">' +
          (item.region ? '<span class="card-region-badge">' + item.region + '</span>' : "") +
          statusBadgeHTML +
        '</div>';
      var overlayHTML = badgesHTML;
      if (HERO_PHOTO || plain) {
        var capDate = item.dateLabelOverride || formatHeroCapDate(item);
        var capTitle = (item.heroCopy || item.title).split("\n").join("<br>");
        var capInfo = item.heroCopy ? (item.heroName || item.title) + (capDate ? " · " + capDate : "") : capDate;
        var capText = plain ? '<p class="hero__cap-title">' + capTitle + '</p>' + (capInfo ? '<p class="hero__cap-info">' + capInfo + '</p>' : "") : "";

        overlayHTML = HERO_PHOTO ? '<div class="hero__cap">' + badgesHTML + capText + '</div>' : badgesHTML + '<div class="hero__cap">' + capText + '</div>';
      }
      return (
        '<a href="' + item.url + '"' + extAttrs(item.url) + ' class="hero__slide' + (plain ? " hero__slide--text" : "") + (baked ? " hero__slide--baked" : "") + (i === 0 ? " is-active" : "") + '"' +
          ' aria-label="' + label + '" data-content-id="' + item.contentId + '" data-mobile-img="' + mobileImg + '" data-hero-i="' + i + '"' +
          (item.heroMotion && mobileImg === photo ? ' data-motion="' + item.heroMotion + '"' : "") + (item.heroMotionPC && deskImg === item.heroPhotoPC ? ' data-motion-pc="' + item.heroMotionPC + '"' : "") + '>' +
          '<picture class="hero__media">' +
            '<source media="(max-width:997px)" srcset="' + mobileImg + '">' +
            '<img src="' + deskImg + '" alt="" decoding="async" fetchpriority="' + (i === 0 ? "high" : "low") + '"' + (HERO_PHOTO && (item.heroPhotoPCPosition || item.heroPhotoPosition) ? ' style="' + (item.heroPhotoPCPosition ? '--hero-pos-pc:' + item.heroPhotoPCPosition + ';' : '') + (item.heroPhotoPosition ? '--hero-pos-m:' + item.heroPhotoPosition : '') + '"' : baked && item.bannerPCPosition ? ' style="--banner-pc-pos:' + item.bannerPCPosition + '"' : "") + '>' +
          '</picture>' +
          overlayHTML +
        '</a>'
      );
    }).join("");
  }
  renderHeroSlides(HOME_FEATURED);

  function renderPlaynowList(featured) {
    var list = document.getElementById("playnowList");
    if (!list) return;

    list.innerHTML = featured.map(function (item, i) {
      var d = new Date(item.date + "T00:00:00");
      var dateLabel = (d.getMonth() + 1) + "." + d.getDate() + "(" + "일월화수목금토"[d.getDay()] + ")";

      if (item.endDate && item.endDate !== item.date) {
        var e = new Date(item.endDate + "T00:00:00");
        dateLabel += "~" + (e.getMonth() + 1) + "." + e.getDate() + "(" + "일월화수목금토"[e.getDay()] + ")";
      }

      if (item.dateLabelOverride) dateLabel = item.dateLabelOverride;
      else if (!item.date) dateLabel = "";
      var thumb = HERO_PC ? (item.heroPhoto || item.image) : ((window.contentThumb && window.contentThumb(item.contentId).src) || item.image);
      var thumbStyle = thumb ? ' style="--img:url(' + thumb + ')"' : "";

      return (
        '<li class="playnow__item' + (i === 0 ? " is-active" : "") + '" data-slide="' + i + '">' +
          '<a class="playnow__link" href="' + item.url + '"' + extAttrs(item.url) + '>' +
            '<span class="playnow__thumb"' + thumbStyle + '></span>' +
            '<div class="playnow__info">' +
              '<p class="playnow__name">' + item.title + '</p>' +
              '<p class="playnow__meta">' + dateLabel + (item.hideRegionInMeta || !item.region ? '' : ' · ' + item.region) + '</p>' +
            '</div>' +
          '</a>' +
        '</li>'
      );
    }).join("");
  }
  renderPlaynowList(HOME_FEATURED);

  var CHANNEL_TAG = { instagram: "인스타그램", youtube: "유튜브", blog: "블로그" };

  var CHANNEL_ICON = {
    instagram: '<i class="ico ico--instagram" aria-hidden="true"></i>',
    youtube: '<i class="ico ico--youtube" aria-hidden="true"></i>',
    blog: '<i class="ico ico--blog" aria-hidden="true"></i>'
  };
  window.CHANNEL_ICON_SVG = CHANNEL_ICON;

  window.emptyNoteHTML = function (title, desc) {
    return '<img class="empty-note__malma" src="../assets/img/malma/malma-smile.png" alt="" width="641" height="700">' +
      '<strong class="empty-note__title">' + title + '</strong>' + (desc ? '<span class="empty-note__desc">' + desc + '</span>' : '');
  };
  window.snsCardHTML = function (item, extra) {
    extra = extra || {};
    var chIcon = (CHANNEL_ICON && CHANNEL_ICON[item.channel]) || "";

    var wide = !!extra.wide;
    return window.cardHTML({
      size: "pick",
      cls: "card--sns" + (wide ? " card--sns--wide" : ""),
      href: item.url,
      external: true,
      attrs: ' data-channel="' + item.channel + '"' + (extra.attrs || "") + ' aria-label="' + item.title + ' — ' + item.channelLabel + ', 새 창에서 열림"',
      mediaCls: wide ? "card__media--cover" : "card__media--fit",
      metaIcon: extra.metaIcon || "",
      mediaInner: (wide ? '<img class="card__media-img" src="' + item.thumbnail + '" alt="">' : '<img class="card__media-bg" src="' + item.thumbnail + '" alt="" aria-hidden="true"><img class="card__media-fg" src="' + item.thumbnail + '" alt="">') + '<span class="sns-ch" aria-hidden="true">' + chIcon + '</span>',
      title: item.title,
      meta: extra.meta || "",
      slots: { region: false, kind: false }
    });
  };
  function mediaFeedCardHTML(item) { return window.snsCardHTML(item); }

  function renderMediaFeed(railId, opts) {
    opts = opts || {};
    var rail = document.getElementById(railId);
    if (!rail || !window.MEDIA_DATA) return;
    var items = window.MEDIA_DATA.filter(function (m) { return m.published; });
    if (opts.onlyHomeFeatured) items = items.filter(function (m) { return m.homeFeatured; });
    if (opts.channel && opts.channel !== "all") items = items.filter(function (m) { return m.channel === opts.channel; });
    items = items.slice().sort(function (a, b) {
      return opts.onlyHomeFeatured ? (a.homeOrder || 0) - (b.homeOrder || 0) : (a.publishedDate < b.publishedDate ? 1 : -1);
    });
    if (opts.limit) items = items.slice(0, opts.limit);

    rail.innerHTML = items.map(function (m) { return opts.card ? window.snsCardHTML(m, opts.card(m)) : mediaFeedCardHTML(m); }).join("");
    if (opts.emptyId) document.getElementById(opts.emptyId).hidden = items.length > 0;
  }
  window.renderMediaFeed = renderMediaFeed;

  renderMediaFeed("snsHomeGrid", { onlyHomeFeatured: true, limit: 4, card: function (m) {
    var d = String(m.publishedDate || "");
    return { wide: true, metaIcon: "date", meta: d ? (+d.slice(5, 7)) + "." + (+d.slice(8, 10)) : "" };
  } });

  var slides = Array.prototype.slice.call(document.querySelectorAll(".hero__slide"));
  var REAL_N = slides.length;
  var items = Array.prototype.slice.call(document.querySelectorAll(".playnow__item[data-slide]"));
  var heroTrack = document.getElementById("heroTrack");
  var heroBanner = document.getElementById("heroBanner");
  var playnowList = items.length ? items[0].parentElement : null;
  var playnowEl = playnowList ? playnowList.closest(".playnow") : null;
  var mq = window.matchMedia("(max-width: 997px)");
  var idxEl = document.getElementById("heroIndex");
  var totEl = document.getElementById("heroTotal");
  var heroTimer = null, HERO_MS = 4000;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function heroNum(n) { return HERO_PHOTO && n < 10 ? "0" + n : String(n); }
  if (totEl) totEl.textContent = heroNum(REAL_N);

  function centerPlaynowItem(real) {
    var li = items[real];
    if (!li || !playnowList) return;
    if (mq.matches) {
      var pl = parseFloat(getComputedStyle(playnowList).paddingLeft) || 0;
      animateScroll(playnowList, li.offsetLeft - pl, 400);
    } else {
      var top = li.offsetTop, bottom = top + li.offsetHeight;
      var viewTop = playnowList.scrollTop, viewBottom = viewTop + playnowList.clientHeight;
      if (top < viewTop) playnowList.scrollTop = top;
      else if (bottom > viewBottom) playnowList.scrollTop = bottom - playnowList.clientHeight;
    }
  }

  function ensureTrailingSpace() {
    if (!playnowList || !items.length) return;

    if (getComputedStyle(playnowList).flexDirection === "column" || (HERO_PHOTO && !mq.matches)) { playnowList.style.paddingRight = ""; return; }
    playnowList.style.paddingRight = "0px";
    var pl = parseFloat(getComputedStyle(playnowList).paddingLeft) || 0;
    var last = items[items.length - 1];
    var pad = Math.max(0, playnowList.clientWidth - pl - last.offsetWidth);
    playnowList.style.paddingRight = pad + "px";
  }

  var playnowLoop = null;

  var heroCounterEl = document.querySelector(".hero__counter");
  var heroCounterTimer = null;

  function syncPlaynowHeight() {
    if (!playnowEl || !heroBanner) return;
    if (HERO_PHOTO || mq.matches) playnowEl.style.removeProperty("height");
    else playnowEl.style.height = heroBanner.getBoundingClientRect().height + "px";
  }
  function positionHeroCounter() {
    if (!heroCounterEl || !heroBanner) return;
    var active = heroTrack && heroTrack.querySelector(".hero__slide.is-active");
    if (!active) return;
    var bannerRect = heroBanner.getBoundingClientRect();
    var slideRect = active.getBoundingClientRect();

    if (HERO_PHOTO) {
      var insetP = mq.matches ? 16 : 20;
      heroCounterEl.style.right = Math.max(insetP, (bannerRect.width - slideRect.width) / 2 + insetP) + "px";
      heroCounterEl.style.bottom = Math.max(insetP, bannerRect.bottom - slideRect.bottom + insetP) + "px";
      return;
    }

    if (!mq.matches) {
      heroCounterEl.style.left = "auto";
      heroCounterEl.style.right = (Math.max(0, (bannerRect.width - slideRect.width) / 2) + slideRect.width * 64 / 1288) + "px";
      heroCounterEl.style.bottom = (bannerRect.bottom - slideRect.bottom + slideRect.width * 60 / 1288 + 4) + "px";
      return;
    }

    var inset = slideRect.width * 56 / 840;
    var side = Math.max(0, (bannerRect.width - slideRect.width) / 2) + inset;
    heroCounterEl.style.left = side + "px";
    heroCounterEl.style.right = side + "px";
    heroCounterEl.style.bottom = (bannerRect.bottom - slideRect.bottom + inset) + "px";
  }

  function paintActiveUI(real) {
    if (HERO_PHOTO) {

      Array.prototype.forEach.call(heroTrack ? heroTrack.children : slides, function (s) {
        s.classList.toggle("is-active", Number(s.getAttribute("data-hero-i")) === real);
      });
    } else {
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === real); });
    }
    items.forEach(function (li) {
      li.classList.toggle("is-active", Number(li.getAttribute("data-slide")) === real);
    });
    if (idxEl) idxEl.textContent = heroNum(real + 1);

    if (heroBanner) { heroBanner.style.setProperty("--hero-from", real / REAL_N); heroBanner.style.setProperty("--hero-to", (real + 1) / REAL_N); }
    if (heroDots) Array.prototype.forEach.call(heroDots.children, function (d, k) { d.classList.toggle("is-active", k === real); });
    paintTopArea(slides[real]);

    positionHeroCounter();
    clearTimeout(heroCounterTimer);
    heroCounterTimer = setTimeout(positionHeroCounter, HERO_PHOTO ? 650 : 430);
    if (playnowLoop) { if (playnowLoop.realIndex !== real) playnowLoop.goTo(real); }
    else centerPlaynowItem(real);

    updateAutoplay();
    syncHeroMotion();
    clearTimeout(heroMotionTimer);
    heroMotionTimer = setTimeout(syncHeroMotion, 700);
  }

  var heroMotionWide = window.matchMedia ? window.matchMedia("(min-width:998px)") : null;
  var heroMotionTimer = null;
  var heroMotionOff = !heroMotionWide || window.matchMedia("(prefers-reduced-motion:reduce)").matches || !!(navigator.connection && navigator.connection.saveData);
  function syncHeroMotion() {
    if (heroMotionOff || !heroTrack) return;
    var live = heroSeen && !document.hidden;
    var box = (heroBanner || heroTrack).getBoundingClientRect();
    Array.prototype.forEach.call(heroTrack.children, function (s) {
      var src = s.getAttribute(heroMotionWide.matches ? "data-motion-pc" : "data-motion");
      var v = s.querySelector(".hero__motion");
      var r = src && live && s.classList.contains("is-active") ? s.getBoundingClientRect() : null;
      if (r && !(r.right > box.left + 1 && r.left < box.right - 1)) { if (v) v.pause(); return; }
      if (!r) {
        if (v) { v.pause(); if (!src || !s.classList.contains("is-active")) v.classList.remove("is-on"); }
        return;
      }
      if (!v) {
        var media = s.querySelector(".hero__media"), img = media && media.querySelector("img");
        if (!media) return;
        v = document.createElement("video");
        v.className = "hero__motion";
        v.muted = true; v.loop = true; v.playsInline = true;
        v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
        if (img && img.style.objectPosition) v.style.objectPosition = img.style.objectPosition;
        v.addEventListener("playing", function () { v.classList.add("is-on"); });
        s.insertBefore(v, media.nextSibling);
      }
      if (v.getAttribute("src") !== src) { v.classList.remove("is-on"); v.setAttribute("src", src); }
      else if (!v.classList.contains("is-on")) { try { v.currentTime = 0; } catch (e) {} }
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
  }
  if (heroMotionWide && heroMotionWide.addEventListener) heroMotionWide.addEventListener("change", syncHeroMotion);

  var heroPlain = HERO_TYPE === "white";

  var headerOverHero = true;

  var heroLoopOpts = { align: "center", intWidth: true, onChange: paintActiveUI,
    onUserScroll: function () { updateAutoplay(); } };
  if (HERO_TYPE === "blur") heroLoopOpts.onPeek = function (real) { if (mq.matches && slides[real]) setHeroBg(slides[real].getAttribute("data-mobile-img")); };
  if (HERO_PHOTO) {

    heroLoopOpts.live = true; heroLoopOpts.moveMs = 600; heroLoopOpts.moveEase = bezierEase(.4, 0, .2, 1);
  }
  var heroLoop = createLoopCarousel(heroTrack, heroLoopOpts);

  HERO_MS = slides.length > 8 ? 5000 : 4000;
  var heroTicks = 0, HERO_MAX_TICKS = slides.length * 2;

  var heroDots = null;
  var HERO_DOTS = false;
  if (HERO_DOTS && heroBanner && slides.length > 1) {
    heroDots = document.createElement("div");
    heroDots.className = "hero__dots";
    heroDots.setAttribute("aria-hidden", "true");
    heroDots.innerHTML = slides.map(function (_, k) { return '<button type="button" class="hero__dot' + (k === 0 ? " is-active" : "") + '" data-dot="' + k + '" tabindex="-1"></button>'; }).join("");
    heroBanner.appendChild(heroDots);
    heroDots.addEventListener("click", function (e) { var b = e.target.closest("[data-dot]"); if (b) goHero(Number(b.getAttribute("data-dot"))); });
    var cnt = document.getElementById("heroIndex");
    if (cnt && cnt.parentNode) {
      var wrap = document.createElement("span"); wrap.className = "hero__count";
      var parent = cnt.parentNode, nodes = [], n = cnt;
      while (n) { nodes.push(n); if (n.id === "heroTotal") break; n = n.nextSibling; }
      parent.insertBefore(wrap, cnt);
      nodes.forEach(function (x) { wrap.appendChild(x); });
    }
  }

  function pinHeroPosition() {
    if (heroLoop) heroLoop.resync();
    if (playnowLoop) playnowLoop.resync();
  }
  window.addEventListener("load", function () { pinHeroPosition(); setTimeout(pinHeroPosition, 300); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { pinHeroPosition(); setTimeout(pinHeroPosition, 300); } });

  function goHero(real) { if (heroLoop) heroLoop.goTo(real); }

  window.homeRegionPref.onChange(function (v) {
    if (v === "all" || !window.regionIdOf) return;
    for (var i = 0; i < HOME_FEATURED.length; i++) {
      if (window.regionIdOf(HOME_FEATURED[i].region) === v) { goHero(i); return; }
    }
  });
  function stepHero(dir) { if (heroLoop) heroLoop.step(dir); }

  if (HERO_PC && playnowEl) {
    var pickTimer = null;
    function pickHero(e) {
      var li = e.target.closest && e.target.closest(".playnow__item[data-slide]");
      if (!li || mq.matches) return;
      clearTimeout(pickTimer);
      pickTimer = setTimeout(function () { if (!li.classList.contains("is-active")) goHero(Number(li.getAttribute("data-slide"))); }, 120);
    }
    playnowEl.addEventListener("mouseover", pickHero);
    playnowEl.addEventListener("focusin", pickHero);
    window.holdAutoplay(playnowEl,
      function (v) { if (!v) clearTimeout(pickTimer); hoverPaused = v; updateAutoplay(); },
      function (v) { focusPaused = v; updateAutoplay(); });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-hero-step]"), function (b) {
    b.addEventListener("click", function () { stepHero(Number(b.getAttribute("data-hero-step"))); updateAutoplay(); });
  });

  var heroPlaying = !reduceMotion, hoverPaused = false, focusPaused = false;
  var heroSeen = true;
  function shouldAutoplay() { return heroPlaying && heroSeen && !document.hidden && !hoverPaused && !focusPaused; }

  var heroProgress = heroBanner ? heroBanner.querySelector(".hero__progress i") : null;
  if (heroProgress) heroBanner.style.setProperty("--hero-ms", HERO_MS + "ms");
  function restartProgress() {
    if (!heroProgress) return;
    heroBanner.classList.remove("is-autoplay");
    void heroProgress.offsetWidth;
    heroBanner.classList.add("is-autoplay");
  }
  function playHero() {
    stopHero();
    restartProgress();
    heroTimer = setInterval(function () {
      stepHero(1);
      restartProgress();

      if (++heroTicks >= HERO_MAX_TICKS && heroPauseBtn && heroPlaying) heroPauseBtn.click();
    }, HERO_MS);
  }
  function stopHero() { if (heroTimer) clearInterval(heroTimer); heroTimer = null; if (heroProgress) heroBanner.classList.remove("is-autoplay"); }
  function updateAutoplay() { if (shouldAutoplay()) playHero(); else stopHero(); }

  var heroPauseBtn = document.getElementById("heroPause");
  function paintHeroPause() {
    if (!heroPauseBtn) return;
    swapIco(heroPauseBtn.querySelector(".ico-svg"), heroPlaying ? "pause" : "play");
    heroPauseBtn.setAttribute("aria-label", heroPlaying ? "자동 재생 일시정지" : "자동 재생");
  }
  if (heroPauseBtn) heroPauseBtn.addEventListener("click", function () {
    heroPlaying = !heroPlaying;
    if (heroPlaying) heroTicks = 0;
    paintHeroPause();
    updateAutoplay();
  });
  paintHeroPause();

  if (heroBanner) {
    window.holdAutoplay(heroBanner,
      function (v) { hoverPaused = v; updateAutoplay(); },
      function (v) { focusPaused = v; updateAutoplay(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      var v = es[es.length - 1].isIntersecting;
      if (v !== heroSeen) { heroSeen = v; updateAutoplay(); syncHeroMotion(); }
    }).observe(heroBanner);
    document.addEventListener("visibilitychange", updateAutoplay);
    document.addEventListener("visibilitychange", syncHeroMotion);
    syncHeroMotion();
  }
  if (window.matchMedia) {
    var reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var onReduceMotionChange = function (e) { reduceMotion = e.matches; heroPlaying = !e.matches; if (heroPlaying) heroTicks = 0; paintHeroPause(); updateAutoplay(); };
    reduceMotionQuery.addEventListener ? reduceMotionQuery.addEventListener("change", onReduceMotionChange) : reduceMotionQuery.addListener(onReduceMotionChange);
  }

  function syncPlaynowLoop() {
    if (!playnowList) return;
    if (mq.matches && !playnowLoop && items.length > 1) {
      playnowLoop = createLoopCarousel(playnowList, {
        align: "center",
        initialReal: heroLoop ? heroLoop.realIndex : 0,
        onChange: function (real) { if (heroLoop && heroLoop.realIndex !== real) goHero(real); }
      });
      playnowList.setAttribute("data-carousel-loop", "true");
    } else if (!mq.matches && playnowLoop) {
      Array.prototype.forEach.call(playnowList.querySelectorAll('[aria-hidden="true"]'), function (c) { c.remove(); });
      playnowList.style.paddingRight = "";
      playnowLoop.destroy();
      playnowLoop = null;
      playnowList.setAttribute("data-carousel-loop", "false");
      ensureTrailingSpace();
    }
  }
  syncPlaynowLoop();

  function heroGlowColors(pic) {
    var d, n = 48, bins = [], lights = [], sats = [], tops = [], i, b;
    try {
      var cv = document.createElement("canvas"); cv.width = cv.height = n;
      var cx = cv.getContext("2d"); cx.drawImage(pic, 0, 0, n, n);
      d = cx.getImageData(0, 0, n, n).data;
    } catch (e) { return null; }
    for (b = 0; b < 36; b++) { bins[b] = lights[b] = sats[b] = tops[b] = 0; }
    for (i = 0; i < d.length; i += 4) {
      var r = d[i] / 255, g = d[i + 1] / 255, bl = d[i + 2] / 255, mx = Math.max(r, g, bl), dl = mx - Math.min(r, g, bl);
      if (mx < .2 || dl / mx < .15) continue;
      var h = mx === r ? ((g - bl) / dl + 6) % 6 : mx === g ? (bl - r) / dl + 2 : (r - g) / dl + 4;
      var s = dl / mx, w = s * s * mx, t = w * Math.pow(mx, 4);
      b = Math.floor(h * 6) % 36; bins[b] += w; lights[b] += w * mx * mx; sats[b] += t * s; tops[b] += t;
    }
    function near(k, a) { a = a || bins; return a[k] + .5 * (a[(k + 35) % 36] + a[(k + 1) % 36]); }
    var p1 = 0, p2 = -1;
    for (b = 1; b < 36; b++) if (near(b) > near(p1)) p1 = b;
    if (near(p1) < 4) return null;
    for (b = 0; b < 36; b++) {
      var gap = Math.abs(b - p1); gap = Math.min(gap, 36 - gap);
      if (gap >= 5 && near(b, lights) >= .2 * near(p1, lights) && (p2 < 0 || near(b, lights) > near(p2, lights))) p2 = b;
    }
    function css(hue, sat) {
      if (hue > 48 && hue < 75) hue = 46;
      var low = Math.min(1, Math.max(.68, sat * 1.1)), high = Math.min(1, Math.max(.72, sat * 1.7));
      sat = high;
      function rgb(v) {
        var c = v * sat, x = c * (1 - Math.abs(hue / 60 % 2 - 1)), m = v - c, k = Math.floor(hue / 60) % 6;
        var t = k === 0 ? [c, x, 0] : k === 1 ? [x, c, 0] : k === 2 ? [0, c, x] : k === 3 ? [0, x, c] : k === 4 ? [x, 0, c] : [c, 0, x];
        return [t[0] + m, t[1] + m, t[2] + m];
      }
      function lum(c) {
        function lin(u) { u *= .7; return u <= .03928 ? u / 12.92 : Math.pow((u + .055) / 1.055, 2.4); }
        return .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
      }
      var lim = .28, lo = .4, hi = 1, v, k2, out;
      if (lum(rgb(1)) > lim) {
        for (k2 = 0; k2 < 10; k2++) { v = (lo + hi) / 2; if (lum(rgb(v)) > lim) hi = v; else lo = v; }
        out = rgb(lo);
      } else {
        for (k2 = 0; k2 < 12 && sat > low; k2++) { sat = Math.max(low, sat - .04); if (lum(rgb(1)) > lim) { sat += .04; break; } }
        out = rgb(1);
      }
      return "rgb(" + Math.round(out[0] * 255) + "," + Math.round(out[1] * 255) + "," + Math.round(out[2] * 255) + ")";
    }
    var s1 = sats[p1] / (tops[p1] || 1);
    return [css(p1 * 10 + 5, s1), p2 < 0 ? css((p1 * 10 + 5 + (p1 >= 18 && p1 < 27 ? 332 : 32)) % 360, s1) : css(p2 * 10 + 5, sats[p2] / (tops[p2] || 1))];
  }

  function heroBgBake(pic) {
    var H = 72, W = Math.max(8, Math.round(H * (pic.naturalWidth || pic.width) / (pic.naturalHeight || pic.height))), R = 3, img, cv, cx, glow;
    try {
      cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      cx = cv.getContext("2d"); cx.imageSmoothingQuality = "high"; cx.drawImage(pic, 0, 0, W, H);
      glow = heroGlowColors(cv);
      img = cx.getImageData(0, 0, W, H);
    } catch (e) { return { url: null, glow: null }; }
    var src = new Float32Array(img.data), dst = new Float32Array(src.length);
    function pass(len, lines, step, lineStep) {
      for (var l = 0; l < lines; l++) for (var c = 0; c < 3; c++) {
        var base = l * lineStep + c, sum = 0, i;
        for (i = -R; i <= R; i++) sum += src[base + Math.max(0, i) * step];
        for (i = 0; i < len; i++) {
          dst[base + i * step] = sum / (R * 2 + 1);
          sum += src[base + Math.min(len - 1, i + R + 1) * step] - src[base + Math.max(0, i - R) * step];
        }
      }
      var t = src; src = dst; dst = t;
    }
    for (var k = 0; k < 3; k++) { pass(W, H, 4, W * 4); pass(H, W, W * 4, 4); }
    for (var p = 0; p < src.length; p += 4) {
      var r = Math.min(255, src[p] * 1.08), g = Math.min(255, src[p + 1] * 1.08), b = Math.min(255, src[p + 2] * 1.08), y = .213 * r + .715 * g + .072 * b;
      img.data[p] = y + (r - y) * 2; img.data[p + 1] = y + (g - y) * 2; img.data[p + 2] = y + (b - y) * 2; img.data[p + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return { url: cv.toDataURL(), glow: glow };
  }
  var heroBgState;

  function heroBgReady(st, img, done) {
    var have = st.baked[img];
    if (have) { if (have.ok) { if (done) done(have); } else if (done) have.wait.push(done); return; }
    have = st.baked[img] = { ok: false, wait: done ? [done] : [] };
    function finish() { have.ok = true; have.wait.splice(0).forEach(function (fn) { fn(have); }); }
    function bake(pic) {
      var made = pic && (pic.naturalWidth || pic.width) ? heroBgBake(pic) : { url: null, glow: null };
      if (pic && pic.close) pic.close();
      have.url = made.url; have.glow = made.glow;
      if (!made.url) { finish(); return; }

      if (st.bakeBlocked) { have.url = null; finish(); return; }
      var small = new Image(); small.onload = finish;
      small.onerror = function () { st.bakeBlocked = true; have.url = null; finish(); };
      small.src = made.url;
    }

    function fromElement() {
      var el = new Image();
      el.onload = el.onerror = function () { bake(el); };
      el.src = img;
    }
    if (window.fetch && window.createImageBitmap && location.protocol !== "file:") {
      fetch(img, { cache: "force-cache" })
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.blob(); })
        .then(function (blob) { return createImageBitmap(blob, { resizeHeight: 72, resizeQuality: "high" }); })
        .then(bake, fromElement);
    } else fromElement();
  }

  function heroBgPrepare(st) {
    if (st.prepared) return;
    st.prepared = true;
    var rest = slides.map(function (s) { return s.getAttribute("data-mobile-img"); });
    (function next() {
      if (rest.length) heroBgReady(st, rest.shift(), function () { setTimeout(next, 120); });
    })();
  }
  function setHeroBg(img) {
    var st = heroBgState || (heroBgState = { now: "", seq: 0, timer: null, baked: {} });
    var heroBgWrap = HERO_TYPE === "blur" ? document.querySelector(".hero__bg") : null;
    if (!heroBgWrap || !img || img === st.now) return;
    st.now = img;
    var seq = ++st.seq;
    heroBgReady(st, img, function (made) {
      if (seq !== st.seq) return;
      var layers = heroBgWrap.querySelectorAll(".hero__bg-img"), top = layers[layers.length - 1], next = layers[0];
      if (next !== top) {

        if (top.classList.contains("is-on")) { top.style.transition = "none"; void top.offsetWidth; }
        next.classList.remove("is-on");
      }
      var pic = next.querySelector(".hero__bg-pic");
      pic.style.backgroundImage = 'url("' + (made.url || img) + '")';
      next.classList.toggle("is-baked", !!made.url);
      ["--glow-a", "--glow-b"].forEach(function (name, i) { if (made.glow) next.style.setProperty(name, made.glow[i]); else next.style.removeProperty(name); });
      if (next !== top) { heroBgWrap.appendChild(next); next.style.transition = ""; }
      void next.offsetWidth;
      next.classList.add("is-on");
      clearTimeout(st.timer);
      st.timer = setTimeout(function () {
        if (next !== top) top.classList.remove("is-on");
        heroBgPrepare(st);
      }, 360);
    });
  }
  function paintTopArea(slide) {
    var root = document.documentElement;
    if (!mq.matches || !slide || heroPlain) {
      root.style.removeProperty("--gnb-bg");
      root.style.removeProperty("--gnb-fg");
      root.classList.remove("is-header-dark");
      return;
    }

    function setVar(name, val) { if (root.style.getPropertyValue(name) !== val) root.style.setProperty(name, val); }
    setHeroBg(slide.getAttribute("data-mobile-img"));
    if (headerOverHero) {
      setVar("--gnb-bg", "transparent");
      setVar("--gnb-fg", "#fff");
      root.classList.add("is-header-dark");
    } else {
      setVar("--gnb-bg", "#fff");
      if (root.style.getPropertyValue("--gnb-fg")) root.style.removeProperty("--gnb-fg");
      root.classList.remove("is-header-dark");
    }
  }

  var heroBgEl = HERO_PHOTO ? heroBanner : document.querySelector(".hero__bg");
  function syncHeaderTheme() {
    if (!mq.matches || !heroBgEl) return;
    var gnbEl = document.getElementById("gnb");
    if (!gnbEl) return;

    var noticeOn = HERO_PHOTO && !!document.querySelector(".notice--home.is-on:not([hidden])");
    var over = !noticeOn && heroBgEl.getBoundingClientRect().bottom - (HERO_PHOTO ? 24 : 90) > gnbEl.getBoundingClientRect().bottom;
    if (over !== headerOverHero) {
      headerOverHero = over;
      paintTopArea(slides[heroLoop ? heroLoop.realIndex : 0]);
    }
  }
  window.onScrollFrame(syncHeaderTheme);
  window.addEventListener("lp:notice", syncHeaderTheme);

  var courseRow = document.getElementById("courseCardRail") || document.getElementById("courseRow");
  var courseViewport = courseRow ? courseRow.closest(".courses-viewport") : null;

  var courseSlides = courseRow ? Array.prototype.slice.call(courseRow.children) : [];
  var bar = document.getElementById("courseBar");
  var cnt = document.getElementById("courseCount");
  var pause = document.getElementById("coursePause");
  var coursePrevBtn = document.getElementById("coursePrev");
  var courseNextBtn = document.getElementById("courseNext");
  var reduceMotionCourse = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cTimer = null, playing = true, courseHoverPaused = false, courseFocusPaused = false, COURSE_MS = 5000;

  var courseLoop = createLoopCarousel(courseRow, {
    align: "center",
    onChange: function (real, total) {
      courseSlides.forEach(function (s, k) { s.classList.toggle("is-active", k === real); });
      if (bar) bar.style.width = ((real + 1) / total * 100) + "%";
      if (cnt) cnt.textContent = (real + 1) + " / " + total;
    }
  });
  if (!courseLoop && courseSlides[0]) courseSlides[0].classList.add("is-active");

  function shouldPlayCourse() { return courseLoop && playing && !courseHoverPaused && !courseFocusPaused && !reduceMotionCourse; }
  function playCourse() { stopCourse(); cTimer = setInterval(function () { if (courseLoop && !document.hidden) courseLoop.step(1); }, COURSE_MS); }
  function stopCourse() { if (cTimer) clearInterval(cTimer); cTimer = null; }
  function updateCourseAutoplay() { shouldPlayCourse() ? playCourse() : stopCourse(); }
  if (pause) pause.addEventListener("click", function () {
    playing = !playing;
    var pauseIco = pause.querySelector(".ico-svg");
    swapIco(pauseIco, playing ? "pause" : "play");
    pause.setAttribute("aria-label", playing ? "자동 넘김 일시정지" : "자동 넘김 재생");
    updateCourseAutoplay();
  });
  if (coursePrevBtn) coursePrevBtn.addEventListener("click", function () { if (courseLoop) courseLoop.step(-1); });
  if (courseNextBtn) courseNextBtn.addEventListener("click", function () { if (courseLoop) courseLoop.step(1); });

  if (courseViewport) {
    window.holdAutoplay(courseViewport,
      function (v) { courseHoverPaused = v; updateCourseAutoplay(); },
      function (v) { courseFocusPaused = v; updateCourseAutoplay(); });
  }

  if (courseLoop) window.addEventListener("resize", function () { courseLoop.resync(); });

  (function () {
    var menu = document.querySelector(".gnb__menu");
    var active = menu && menu.querySelector("a.is-active");
    if (!menu || !active) return;
    function revealActive(animated) {
      var max = menu.scrollWidth - menu.clientWidth;
      if (max <= 0) { menu.scrollLeft = 0; return; }
      var target = active.offsetLeft - (menu.clientWidth - active.offsetWidth) / 2;
      target = Math.max(0, Math.min(target, max));
      if (animated) animateScroll(menu, target, 320);
      else menu.scrollLeft = target;
    }
    revealActive(false);

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { revealActive(false); });
    window.addEventListener("resize", function () { revealActive(false); });

    menu.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      active = a;
      revealActive(true);
    });
  })();

  (function () {
    var shown = false;
    Array.prototype.forEach.call(document.querySelectorAll(".notice"), function (notice) {
      if (shown) { notice.hidden = true; return; }
      shown = showNotice(notice);
    });
    function showNotice(notice) {
    var id = notice.getAttribute("data-notice-id") || "default";
    var version = notice.getAttribute("data-notice-version") || "1";
    var startAt = notice.getAttribute("data-notice-start");
    var endAt = notice.getAttribute("data-notice-end");
    var dismissible = notice.getAttribute("data-notice-dismissible") !== "false";

    var today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    var inRange = (!startAt || today >= startAt) && (!endAt || today <= endAt);
    var storageKey = "noticeDismissed:" + id + ":" + version;
    var dismissed = false;
    try { dismissed = window.localStorage.getItem(storageKey) === "1"; }
    catch (e) { dismissed = false; }

    var preview = false;
    try {
      if (/[?&]notice-preview=0/.test(window.location.search)) window.sessionStorage.removeItem("lp.noticePreview");
      else if (/[?&]notice-preview=1/.test(window.location.search)) window.sessionStorage.setItem("lp.noticePreview", "1");
      preview = window.sessionStorage.getItem("lp.noticePreview") === "1";
    } catch (e) { preview = /[?&]notice-preview=1/.test(window.location.search); }
    if (!preview && (!inRange || dismissed)) { notice.hidden = true; return false; }
    notice.hidden = false;
    notice.classList.add("is-on");
    var closeBtn = notice.querySelector(".notice__close");
    window.dispatchEvent(new Event("lp:notice"));
    if (!dismissible) {
      if (closeBtn) closeBtn.hidden = true;
      return true;
    }
    if (closeBtn) closeBtn.addEventListener("click", function () {
      notice.hidden = true;
      window.dispatchEvent(new Event("lp:notice"));
      try { window.localStorage.setItem(storageKey, "1"); } catch (e) {  }
    });
    return true;
    }
  })();

  function dockRailArrows(rail, prev, next) {
    var box = rail.parentElement;
    if (!box || !prev || !next) return null;
    var head = null, rails = 0;
    for (var i = 0; i < box.children.length; i++) {
      var el = box.children[i];
      if (!head && el.classList.contains("section__head")) head = el;
      if (el.hasAttribute("data-rail")) rails++;
    }
    if (!head || rails !== 1) return null;
    var top = head.querySelector(".section__head__top");
    if (!top) {
      var title = head.querySelector("h1,h2,h3");
      if (!title || title.parentElement !== head) return null;
      top = document.createElement("div");
      top.className = "section__head__top";
      head.insertBefore(top, title);
      top.appendChild(title);
    }
    var ctrl = top.querySelector(".section__head__ctrl");
    if (!ctrl) {
      ctrl = document.createElement("div");
      ctrl.className = "section__head__ctrl";
      var more = top.querySelector(".section__more");
      top.appendChild(ctrl);
      if (more && more.parentElement === top) ctrl.appendChild(more);
    }
    var nav = document.createElement("div");
    nav.className = "rail-nav";
    nav.hidden = true;
    nav.appendChild(prev);
    nav.appendChild(next);
    ctrl.appendChild(nav);
    return nav;
  }

  function wireRailArrows(rail) {
    if (rail._railArrowsWired) return;
    rail._railArrowsWired = true;
    var track = rail.querySelector(".rail__track");
    if (!track) return;
    var prev = rail.querySelector('[data-arrow="prev"]');
    var next = rail.querySelector('[data-arrow="next"]');
    var nav = dockRailArrows(rail, prev, next);

    function updateArrows() {
      var overflow = track.scrollWidth > track.clientWidth + 10;
      var atStart = track.scrollLeft <= 10;
      var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 10;
      if (prev) prev.classList.toggle("is-hidden", !overflow || atStart);
      if (next) next.classList.toggle("is-hidden", !overflow || atEnd);
      rail.classList.toggle("is-more", overflow && !atEnd);
      if (nav) {
        nav.hidden = !overflow;
        prev.setAttribute("aria-disabled", String(!overflow || atStart));
        next.setAttribute("aria-disabled", String(!overflow || atEnd));
      }

      var kids = track.children;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].hidden) continue;
        var media = kids[i].querySelector && kids[i].querySelector(".card__media");
        if (!media) break;
        var h = media.getBoundingClientRect().height;
        if (h > 0 && rail.style.getPropertyValue("--media-h") !== h + "px") {
          rail.style.setProperty("--media-h", h + "px");
        }
        break;
      }
    }

    function groupStep() {
      var card = null, kids = track.children;
      for (var i = 0; i < kids.length; i++) { if (!kids[i].hidden) { card = kids[i]; break; } }
      if (!card) return 452;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 32;
      var base = card.getBoundingClientRect().width + gap;
      var visible = Math.max(1, Math.floor((track.clientWidth + gap) / base));
      return Math.max(1, visible - 1) * base;
    }
    if (prev) prev.addEventListener("click", function () { animateScroll(track, track.scrollLeft - groupStep()); });
    if (next) next.addEventListener("click", function () { animateScroll(track, track.scrollLeft + groupStep()); });
    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    updateArrows();
    rail._updateArrows = updateArrows;

    if (window.MutationObserver) {
      new MutationObserver(updateArrows).observe(track, {
        childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"]
      });
    }

    window.addEventListener("load", updateArrows);

    if (window.ResizeObserver) new ResizeObserver(updateArrows).observe(track);
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-rail]"), wireRailArrows);
  window.wireRailArrows = wireRailArrows;

  function snapNearest(el) {
    var pl = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    var best = null, bestDist = Infinity;
    Array.prototype.forEach.call(el.children, function (kid) {
      if (kid.hidden || !kid.offsetWidth) return;
      var target = kid.offsetLeft - pl;
      var d = Math.abs(target - el.scrollLeft);
      if (d < bestDist) { bestDist = d; best = target; }
    });
    if (best === null) return;
    animateScroll(el, best, 260);
  }

  var NO_SNAP = function () {};
  function dragScroll(el, onRelease) {
    var down = false, moved = false, startX = 0, startL = 0;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      endAnim(el);
      down = true; moved = false; startX = e.clientX; startL = el.scrollLeft;
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4 && !moved) { moved = true; el.classList.add("is-dragging"); }
      if (moved) el.scrollLeft = startL - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!down) return;
      down = false;
      if (moved) { if (onRelease) onRelease(); else snapNearest(el); }
      setTimeout(function () { el.classList.remove("is-dragging"); }, 0);
    });

    el.addEventListener("click", function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    el.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  window.dragScroll = dragScroll;
  window.endAnim = endAnim;
  window.animateScroll = animateScroll;

  window.NO_SNAP_DRAG = NO_SNAP;

  Array.prototype.forEach.call(document.querySelectorAll(".rail__track"), function (el) {
    el.setAttribute("data-carousel-loop", "false");
    dragScroll(el);
  });

  var reserveListEl = document.getElementById("reserveList");
  if (reserveListEl) dragScroll(reserveListEl);

  Array.prototype.forEach.call(document.querySelectorAll(".chips"), function (el) {
    dragScroll(el, NO_SNAP);
  });

  document.addEventListener("pointerdown", function () {
    document.documentElement.setAttribute("data-input", "pointer");
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Tab" || e.key.indexOf("Arrow") === 0 || e.key === " " || e.key === "Enter") {
      document.documentElement.setAttribute("data-input", "key");
    }
  }, true);

  document.addEventListener("click", function (e) {
    var chip = e.target.closest && e.target.closest(".chips .chip");
    if (!chip || chip.classList.contains("chip--slots")) return;
    var row = chip.closest(".chips");
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    var rowRect = row.getBoundingClientRect(), chipRect = chip.getBoundingClientRect();

    var target = row.scrollLeft + (chipRect.left - rowRect.left) - (rowRect.width - chipRect.width) / 2;
    animateScroll(row, target, 300);
  });

  if (heroTrack && heroLoop) dragScroll(heroTrack, function () { heroLoop.dragRelease(); });
  if (courseRow && courseLoop) dragScroll(courseRow, function () { courseLoop.dragRelease(); });

  if (playnowList) dragScroll(playnowList, playnowLoop ? function () { playnowLoop.dragRelease(); } : undefined);

  function setupNavHero(opts) {
    var track = document.getElementById(opts.trackId);
    if (!track) return null;
    var banner = track.closest(".nav-hero__banner") || track.parentElement;
    var pauseBtn = opts.pauseId ? document.getElementById(opts.pauseId) : null;
    var idxEl = opts.idxId ? document.getElementById(opts.idxId) : null;
    var totEl = opts.totId ? document.getElementById(opts.totId) : null;
    var prevBtn = opts.arrowPrevId ? document.getElementById(opts.arrowPrevId) : null;
    var nextBtn = opts.arrowNextId ? document.getElementById(opts.arrowNextId) : null;
    var counterEl = opts.counterId ? document.getElementById(opts.counterId) : (banner ? banner.querySelector(".hero__counter") : null);
    var mqNavHero = window.matchMedia("(max-width: 997px)");
    var reduceMotionNH = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var slides = Array.prototype.slice.call(track.children);
    if (!slides.length) return null;

    var counterTimer = null;
    function positionCounter() {
      if (!counterEl || !banner) return;
      var active = track.querySelector(".nav-hero__slide.is-active");
      if (!active) return;
      var bannerRect = banner.getBoundingClientRect();
      var slideRect = active.getBoundingClientRect();
      var inset = mqNavHero.matches ? 16 : 20;

      counterEl.style.right = Math.max(inset, (bannerRect.width - slideRect.width) / 2 + inset) + "px";
      counterEl.style.bottom = Math.max(inset, bannerRect.bottom - slideRect.bottom + inset) + "px";
    }

    function paintActive(real) {

      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === real); });
      if (idxEl) idxEl.textContent = real + 1;
      positionCounter();
      clearTimeout(counterTimer);
      counterTimer = setTimeout(positionCounter, 430);
      updateAutoplay();
    }

    var loop = createLoopCarousel(track, { align: "center", onChange: paintActive });
    track._navHeroLoop = loop;
    if (totEl) totEl.textContent = slides.length;
    if (!loop) { track.children[0] && track.children[0].classList.add("is-active"); positionCounter(); }

    function stepHero(dir) { if (loop) loop.step(dir); }

    var playing = true, hoverPaused = false, focusPaused = false, timer = null, MS = 4000;
    function shouldAutoplay() { return loop && playing && !hoverPaused && !focusPaused && !reduceMotionNH; }
    function playHero() { stopHero(); timer = setInterval(function () { if (!document.hidden) stepHero(1); }, MS); }
    function stopHero() { if (timer) clearInterval(timer); timer = null; }
    function updateAutoplay() { if (shouldAutoplay()) playHero(); else stopHero(); }

    function onPauseClick() {
      playing = !playing;
      var ico = pauseBtn.querySelector(".ico-svg");
      swapIco(ico, playing ? "pause" : "play");
      pauseBtn.setAttribute("aria-label", playing ? "자동 재생 일시정지" : "자동 재생");
      updateAutoplay();
    }
    var unhold = null;
    function onPrevClick() { stepHero(-1); }
    function onNextClick() { stepHero(1); }
    function onResize() { if (loop) loop.resync(); positionCounter(); }

    if (pauseBtn) pauseBtn.addEventListener("click", onPauseClick);
    if (banner) unhold = window.holdAutoplay(banner,
      function (v) { hoverPaused = v; updateAutoplay(); },
      function (v) { focusPaused = v; updateAutoplay(); });
    if (prevBtn) prevBtn.addEventListener("click", onPrevClick);
    if (nextBtn) nextBtn.addEventListener("click", onNextClick);

    if (loop && !track._navHeroDragWired) {
      track._navHeroDragWired = true;
      dragScroll(track, function () { if (track._navHeroLoop) track._navHeroLoop.dragRelease(); });
    }
    window.addEventListener("resize", onResize);

    updateAutoplay();
    positionCounter();

    return {
      goTo: function (r) { if (loop) loop.goTo(r); },
      step: stepHero,
      destroy: function () {
        stopHero();
        if (loop) loop.destroy();
        track._navHeroLoop = null;
        if (pauseBtn) pauseBtn.removeEventListener("click", onPauseClick);
        if (unhold) unhold();
        if (prevBtn) prevBtn.removeEventListener("click", onPrevClick);
        if (nextBtn) nextBtn.removeEventListener("click", onNextClick);
        window.removeEventListener("resize", onResize);
      }
    };
  }
  window.setupNavHero = setupNavHero;

  var PICK_ICONS = window.THEME_ICONS || {};
  function activeThemes() {
    return (window.THEME_DATA || []).filter(function (t) { return t.active; }).sort(function (a, b) { return a.order - b.order; });
  }
  function themeLabelOf(themeId) {
    var found = (window.THEME_DATA || []).filter(function (t) { return t.themeId === themeId; })[0];
    return found ? found.label : themeId;
  }
  window.themeLabelOf = themeLabelOf;
  window.activeThemes = activeThemes;

  var themes = activeThemes();

  function wireThemeRail(rail, opts, followRegion) {
    if (!rail) return null;
    var track = rail.querySelector(".rail__track");
    var empty = rail.querySelector(".rail__empty");
    if (!track) return null;
    var state = { region: followRegion ? window.homeRegionPref.current() : "all", theme: "all" };
    function apply() {
      var any = false;
      Array.prototype.forEach.call(track.children, function (card) {
        var okRegion = state.region === "all" || card.getAttribute("data-region") === state.region;
        var okTheme = state.theme === "all" || (card.getAttribute("data-theme") || "").split(" ").indexOf(state.theme) > -1;
        var show = okRegion && okTheme;
        card.hidden = !show;
        if (show) any = true;
      });
      if (empty) empty.hidden = any;
      track.scrollLeft = 0;
      if (rail._updateArrows) rail._updateArrows();
    }
    if (opts) {
      Array.prototype.forEach.call(opts.querySelectorAll("[data-theme]"), function (el) { el.parentNode.removeChild(el); });
      [{ themeId: "all", label: "전체" }].concat(themes).forEach(function (t) {
        var btn = document.createElement("button");
        btn.className = "filter-line__opt" + (t.themeId === state.theme ? " is-selected" : "");
        btn.type = "button";
        btn.setAttribute("data-theme", t.themeId);
        btn.setAttribute("aria-pressed", String(t.themeId === state.theme));
        btn.innerHTML = (PICK_ICONS[t.iconKey] || "") + (t.pickLabel || t.label);
        opts.appendChild(btn);
      });
      opts.addEventListener("click", function (e) {
        var chip = e.target.closest ? e.target.closest("[data-theme]") : null;
        if (!chip) return;
        state.theme = chip.getAttribute("data-theme");
        Array.prototype.forEach.call(opts.querySelectorAll("[data-theme]"), function (c) {
          var on = c === chip;
          c.classList.toggle("is-selected", on);
          c.setAttribute("aria-pressed", String(on));
        });
        apply();
      });
    }
    if (followRegion) window.homeRegionPref.onChange(function (v) { state.region = v; apply(); });
    return { apply: apply };
  }

  (function initHomeRegion() {
    var wrap = document.getElementById("homeRegionChips");
    if (!wrap || !window.renderFilterChips) return;
    var items = [{ value: "all", label: "전체" }].concat(
      window.activeRegions().map(function (r) { return { value: r.regionId, label: r.label }; })
    );
    window.renderFilterChips(wrap, items, { attr: "data-region-chip", itemClass: "filter-line__opt", selected: window.homeRegionPref.current(), onSelect: function (v) {
      window.homeRegionPref.set(v);
      window.homeRegionPref.emit(v);
    } });

    var bar = document.getElementById("homeRegion"), gnbEl = document.querySelector(".gnb");
    if (bar && gnbEl) {
      var barTop = -1;
      var fitBar = function () { var h = gnbEl.offsetHeight; if (h !== barTop) { barTop = h; bar.style.top = h + "px"; } };
      var syncBar = function () {
        bar.classList.toggle("is-stuck", bar.getBoundingClientRect().top <= barTop + 0.5 && window.pageYOffset > 0);
      };
      fitBar(); syncBar();
      window.onScrollFrame(syncBar);
      window.addEventListener("resize", function () { fitBar(); syncBar(); });
    }
  })();

  (function initReserveNow() {
    var sec = document.getElementById("reserveNow"), list = document.getElementById("reserveList");
    if (!sec || !list || typeof window.getSearchableContent !== "function") return;
    var order = {};
    (window.HOME_EXPERIENCE_DATA || []).forEach(function (c) { order[c.contentId] = c.order; });
    var items = window.getSearchableContent().filter(function (c) { return c.published !== false && c.reservationUrl && !(window.contentOffStatus && window.contentOffStatus(c)); })
      .sort(function (a, b) { return (order[a.contentId] || 99) - (order[b.contentId] || 99); });
    function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
    function render(region) {
      var rows = items.filter(function (c) { return region === "all" || window.regionIdOf(c.region) === region; }).slice(0, 3);
      list.innerHTML = rows.map(function (c, i) {

        var metaHTML = c.hoursSummary ? window.metaIconHTML("date") + esc(c.hoursSummary) : "";
        return '<li class="soon-list__item soon-list__item--action">' +
          '<a class="soon-list__link" href="' + c.detailUrl + '">' +
            '<span class="soon-list__thumb"' + (c.image ? ' style="--img:url(' + c.image + ')"' : "") + '></span>' +
            '<span class="soon-list__body"><span class="soon-list__title">' + esc(c.title) + '</span>' +
            '<span class="soon-list__meta soon-list__meta--info">' + metaHTML + '</span></span>' +
          '</a>' +
          '<a class="soon-list__reserve" href="' + c.reservationUrl + '" target="_blank" rel="noopener" data-reserve-id="' + c.contentId + '" aria-label="' + esc(c.title) + ' 예약, 새 창 열림">예약</a>' +
        '</li>';
      }).join("");
      sec.hidden = rows.length === 0;
    }
    render(window.homeRegionPref.current());
    window.homeRegionPref.onChange(render);
  })();

  (function initRegionRefresh() {
    var follows = document.querySelectorAll("[data-region-follow]");
    if (!follows.length) return;
    window.homeRegionPref.onChange(function () {
      Array.prototype.forEach.call(follows, function (sec) {
        sec.classList.remove("is-region-refresh");
        void sec.offsetWidth;
        sec.classList.add("is-region-refresh");
      });
    });
  })();

  if (window.renderPickCards) window.renderPickCards("pickRail");
  var pickCtl = wireThemeRail(document.getElementById("pickRail"), document.getElementById("pickChips"), false);

  function createCardDeck(rail, track, onFront) {
    var mqDeck = window.matchMedia("(max-width:997px)");
    var cards = [], front = 0, aim = -1, tick = 0, ctrl = null, bar = null, btns = [];
    function on() { return mqDeck.matches; }
    var step = 1;
    var real = 0, loop = false, rest = 0, held = false;

    function settle() {
      if (!loop || held || aim >= 0 || track.scrollLeft < real * step - 2) return;
      track.scrollLeft = 0; front = 0; paint();
    }
    function xOf(i) { return i * step; }
    function nearest() { return Math.max(0, Math.min(loop ? real : real - 1, Math.round(track.scrollLeft / step))); }
    function measure() { step = Math.max(1, (parseFloat(getComputedStyle(cards[0]).width) || 0) + (parseFloat(getComputedStyle(track).columnGap) || 0)); }

    function pose(c, d) {
      var k = Math.max(0, Math.min(d, 2)), show = d > -0.99 && d < 4.01;
      if (c._deckD === d || (!show && c._deckD === null)) return;
      c._deckD = show ? d : null;
      c.classList.toggle("is-near", show);
      if (!show) return;
      c.style.transform = k ? "translate3d(" + k * 17 + "px,0,0) scale(" + (1 - k * 0.07) + ")" : "none";
      c.style.opacity = d > 2 ? Math.max(0, 3 - d) : 1;
      c.style.setProperty("--deck-veil", k * 0.2);
      c.style.setProperty("--deck-text", Math.max(0, 1 - k * 2.2));
    }
    function paint() {
      tick = 0;
      var n = real;
      if (!on() || !n) return;
      var at = aim >= 0 ? aim : nearest(), pos = track.scrollLeft / step, over = Math.max(0, Math.min(1, pos - (n - 1)));
      if (at !== front) { if (at % n !== front % n) onFront(at % n); front = at; }
      cards.forEach(function (c, i) { pose(c, i - pos); c.tabIndex = i === front ? 0 : -1; });

      bar.firstChild.style.transform = "scaleX(" + (over ? 1 - over * (1 - 1 / n) : (1 + pos) / n) + ")";
      bar.setAttribute("aria-valuemax", n); bar.setAttribute("aria-valuenow", front % n + 1);
      btns[0].disabled = !loop && front === 0; btns[1].disabled = !loop && front === n - 1;
      ctrl.hidden = n < 2;
    }
    function to(i) {
      if (!real) return;
      measure();
      if (loop && i > real) { track.scrollLeft -= real * step; i -= real; front -= real; }
      if (loop && i < 0) { track.scrollLeft += real * step; i += real; front += real; }
      i = Math.max(0, Math.min(loop ? real : real - 1, i));

      if (Math.abs(i - front) > 2) track.scrollLeft = xOf(i > front ? i - 1 : i + 1);
      aim = i; paint();
      animateScroll(track, xOf(i), 380, null, function () { aim = -1; paint(); settle(); });
    }
    function build() {
      ctrl = document.createElement("div"); ctrl.className = "deck-ctrl";
      ctrl.innerHTML = '<button type="button" class="deck-ctrl__btn" data-deck-go="-1" aria-label="이전 카드"><i class="ico ico--chevron-left" aria-hidden="true"></i></button>' +
        '<span class="deck-ctrl__bar" role="progressbar" aria-label="취향 카드 넘김 진행" aria-valuemin="1"><i></i></span>' +
        '<button type="button" class="deck-ctrl__btn" data-deck-go="1" aria-label="다음 카드"><i class="ico ico--chevron-right" aria-hidden="true"></i></button>';
      rail.appendChild(ctrl); bar = ctrl.querySelector(".deck-ctrl__bar"); btns = ctrl.querySelectorAll("button");
      ctrl.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("[data-deck-go]") : null;
        if (b) to((aim >= 0 ? aim : front) + Number(b.getAttribute("data-deck-go")));
      });
    }

    function sync(start) {
      endAnim(track); aim = -1;
      rail.classList.toggle("rail--deck", on());
      cards = Array.prototype.filter.call(track.children, function (c) { return c.classList.contains("card"); });
      if (!ctrl) build();
      real = cards.length; loop = real > 3;
      if (!on() || !real) { ctrl.hidden = true; return; }
      if (loop) cards.slice(0, 3).forEach(function (c) {
        var twin = c.cloneNode(true);
        twin.setAttribute("aria-hidden", "true");
        cards.push(track.appendChild(twin));
      });
      measure();

      cards.forEach(function (c, i) {
        c.style.zIndex = cards.length - i;
        if (i > (loop ? real : real - 1)) return;
        var stop = document.createElement("i");
        stop.className = "deck-stop"; stop.setAttribute("aria-hidden", "true");
        stop.style.left = "calc((100% - var(--pad-page) - var(--deck-peek)) * " + i + ")";
        track.appendChild(stop);
      });
      front = Math.max(0, start);
      track.scrollLeft = xOf(front);
      paint();
    }
    track.addEventListener("scroll", function () {
      if (!on()) return;
      if (!tick) tick = requestAnimationFrame(paint);
      clearTimeout(rest); rest = setTimeout(settle, 120);
    }, { passive: true });
    track.addEventListener("pointerdown", function () { if (aim >= 0) { aim = -1; endAnim(track); } }, { passive: true });
    track.addEventListener("touchstart", function () { held = true; }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (t) {
      track.addEventListener(t, function () { held = false; clearTimeout(rest); rest = setTimeout(settle, 120); }, { passive: true });
    });
    window.addEventListener("resize", function () {
      if (!on() || !cards.length) return;
      var at = front; measure(); track.scrollLeft = xOf(at); paint();
    });
    track.addEventListener("click", function (e) {
      var i = cards.indexOf(e.target.closest ? e.target.closest(".card") : null);
      if (on() && i > -1 && i !== front) { e.preventDefault(); to(front + (i > front ? 1 : -1)); }
    });
    return { on: on, to: to, sync: sync, onModeChange: function (fn) { mqDeck.addEventListener ? mqDeck.addEventListener("change", fn) : mqDeck.addListener(fn); } };
  }

  (function initTasteSection() {
    var rail = document.getElementById("tasteRail"), chips = document.getElementById("tasteChips");
    if (!rail || !chips || !window.contentCardHTML || typeof window.resolveTasteGroups !== "function") return;
    var track = rail.querySelector(".rail__track"), empty = rail.querySelector(".rail__empty");
    if (!track || !themes.length) return;
    var savedTheme = window.homeTastePref.current();
    var state = { theme: themes.some(function (t) { return t.themeId === savedTheme; }) ? savedTheme : themes[0].themeId, region: window.homeRegionPref.current() };

    var tasteType = (/[?&]taste=(grid|deck)\b/.exec(location.search) || [])[1] ||
      (HERO_PHOTO && rail.getAttribute("data-taste-type-photo")) || rail.getAttribute("data-taste-type");

    function avoidIds() {
      var shown = {}, avoid = [];
      (window.getSearchableContent ? window.getSearchableContent() : []).forEach(function (c) { shown[c.detailUrl] = c.contentId; });
      [["#expFeaturedRail", 4], ["#playgroundRail", 3]].forEach(function (above) {
        var aboveTrack = document.querySelector(above[0] + " .rail__track");
        if (aboveTrack) Array.prototype.filter.call(aboveTrack.children, function (card) { return !card.hidden; }).slice(0, above[1]).forEach(function (card) {
          var id = shown[card.getAttribute("href")];
          if (id) avoid.push(id);
        });
      });
      return avoid;
    }
    function paintChips(themeId) {
      state.theme = themeId;
      window.homeTastePref.set(themeId);
      Array.prototype.forEach.call(chips.children, function (c) {
        var on = c.getAttribute("data-theme") === themeId;
        c.classList.toggle("is-selected", on);
        c.setAttribute("aria-selected", String(on));
        if (on && chips.scrollWidth > chips.clientWidth) {
          var pad = parseFloat(getComputedStyle(chips).paddingLeft) || 0;
          if (c.offsetLeft - pad < chips.scrollLeft || c.offsetLeft + c.offsetWidth + pad > chips.scrollLeft + chips.clientWidth) animateScroll(chips, c.offsetLeft - pad, 260);
        }
      });
    }
    var tags = [], drawn = null;
    var deck = tasteType === "deck" ? createCardDeck(rail, track, function (i) { if (tags[i] && tags[i] !== state.theme) paintChips(tags[i]); }) : null;
    function deckOn() { return !!deck && deck.on(); }
    function showEmpty(isEmpty) { if (empty) empty.hidden = !isEmpty; rail.classList.toggle("is-empty", isEmpty); }
    chips.innerHTML = themes.map(function (t) {
      var on = t.themeId === state.theme;
      return '<button type="button" class="chip' + (on ? " is-selected" : "") + '" role="tab" data-theme="' + t.themeId + '" aria-selected="' + on + '">' +
        (PICK_ICONS[t.iconKey] || "") + (t.pickLabel || t.label) + '</button>';
    }).join("");
    function render() {
      var items = [], ids = themes.map(function (t) { return t.themeId; }), groups = window.resolveTasteGroups(ids, state.region, 4, avoidIds());
      tags = [];
      (deckOn() ? ids : [state.theme]).forEach(function (id) {
        groups[id].forEach(function (c) { items.push(c); tags.push(id); });
      });
      var html = items.map(function (c) { return window.contentCardHTML(c, null, { photo: true }); }).join(""), key = (deckOn() ? "deck" : state.theme) + html;
      showEmpty(tags.indexOf(state.theme) < 0);
      if (key === drawn) return;
      drawn = key;
      track.innerHTML = html;
      track.scrollLeft = 0;
      if (deck) deck.sync(tags.indexOf(state.theme));
      if (rail._updateArrows) rail._updateArrows();
    }
    chips.addEventListener("click", function (e) {
      var chip = e.target.closest ? e.target.closest("[data-theme]") : null;
      if (!chip || chip.getAttribute("data-theme") === state.theme) return;
      var id = chip.getAttribute("data-theme");
      paintChips(id);
      if (deckOn()) {
        showEmpty(tags.indexOf(id) < 0);
        if (tags.indexOf(id) > -1) deck.to(tags.indexOf(id));
        return;
      }
      render();
      if (window.motionRefresh) window.motionRefresh(track);
    });
    if (deck) deck.onModeChange(function () { drawn = null; render(); });
    render();
    window.lpTasteRefresh = function () { render(); };
    window.homeRegionPref.onChange(function (v) { state.region = v; render(); });
  })();

  if (window.renderEventCards) window.renderEventCards("eventFeaturedRail");

  var HOME_ROW_PC = 3;

  var HOME_GRID_PHONE = 4;

  (function initPlaygroundSection() {
    var rail = document.getElementById("playgroundRail");
    if (!rail || !window.contentCardHTML) return;
    var track = rail.querySelector(".rail__track"), empty = rail.querySelector(".rail__empty");
    if (!track) return;
    var PLAYGROUND_MAX = 8, rank = {};
    (window.FACILITY_GRID_DATA || []).forEach(function (c) { rank[c.contentId] = c.order; });
    var items = (window.CONTENT_DATA || [])
      .filter(function (c) { return c.published && c.category === "시설"; })
      .map(function (c, i) { return { c: c, i: i, rank: rank[c.contentId] || 100000, off: window.contentOffStatus && window.contentOffStatus(c) ? 1 : 0 }; })
      .sort(function (x, y) { return x.off - y.off || x.rank - y.rank || x.i - y.i; })
      .map(function (x) { return x.c; });
    track.innerHTML = items.map(function (c) { return window.contentCardHTML(c, null, { size: "wide" }); }).join("");

    function applyRegion(value) {
      var shown = 0;
      Array.prototype.forEach.call(track.children, function (card) {
        var show = (value === "all" || card.getAttribute("data-region") === value) && shown < PLAYGROUND_MAX;
        card.hidden = !show;
        if (show) shown++;
        card.classList.toggle("is-row-over", show && shown > HOME_ROW_PC);
      });
      if (empty) empty.hidden = shown > 0;
      track.scrollLeft = 0;
      if (rail._updateArrows) rail._updateArrows();
    }
    applyRegion(window.homeRegionPref.current());
    window.homeRegionPref.onChange(applyRegion);
  })();

  (function initExperienceSection() {
    var rail = document.getElementById("expFeaturedRail");
    if (!rail || !window.contentCardHTML || typeof window.resolveHomeExperienceCards !== "function") return;
    var track = rail.querySelector(".rail__track");
    var empty = rail.querySelector(".rail__empty");
    if (!track) return;

    var items = window.resolveHomeExperienceCards(window.HOME_EXPERIENCE_DATA)
      .map(function (c, i) { return { c: c, i: i, off: window.contentOffStatus && window.contentOffStatus(c) ? 1 : 0 }; })
      .sort(function (x, y) { return x.off - y.off || x.i - y.i; })
      .map(function (x) { return x.c; });
    track.innerHTML = items.map(function (c) { return window.contentCardHTML(c); }).join("");

    function applyRegion(value) {
      var any = false, shown = 0;
      Array.prototype.forEach.call(track.children, function (card) {
        var show = value === "all" || card.getAttribute("data-region") === value;
        card.hidden = !show;
        if (show) { any = true; shown++; }
        card.classList.toggle("is-row-over", show && shown > HOME_ROW_PC);
        card.classList.toggle("is-grid-over", show && shown > HOME_GRID_PHONE);
      });
      if (empty) empty.hidden = any;
      track.scrollLeft = 0;
      if (rail._updateArrows) rail._updateArrows();
    }

    function applyAll(value) { applyRegion(value); if (window.lpTasteRefresh) window.lpTasteRefresh(); }
    applyAll(window.homeRegionPref.current());
    window.homeRegionPref.onChange(applyAll);
  })();

  if (pickCtl) pickCtl.apply();

  if (!playnowLoop) {

    ensureTrailingSpace();
    window.addEventListener("resize", ensureTrailingSpace);
  }
  if (!heroTrack || !heroLoop) paintActiveUI(0);
  updateAutoplay();
  positionHeroCounter();
  window.addEventListener("resize", positionHeroCounter);
  syncPlaynowHeight();
  window.addEventListener("resize", syncPlaynowHeight);

  if (window.ResizeObserver && heroBanner) new ResizeObserver(syncPlaynowHeight).observe(heroBanner);
  updateCourseAutoplay();
  function onViewportChange() {
    headerOverHero = true;
    paintTopArea(slides[heroLoop ? heroLoop.realIndex : 0]);
    syncHeaderTheme();
    syncPlaynowLoop();
    syncPlaynowHeight();

    carouselResyncGraceUntil = Date.now() + 500;
    if (heroLoop) heroLoop.resync();
    if (courseLoop) courseLoop.resync();
  }
  mq.addEventListener ? mq.addEventListener("change", onViewportChange) : mq.addListener(onViewportChange);
})();

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var PERSP = 1600;

  var CARDS = [
    { key: "p", kind: "cube", left: 0, x: 0, color: "#FFEC58",
      glyph: ['M64.7027 76.658C64.7027 86.5212 61.3887 92.731 48.7243 92.731H37.4251V103.202H22.0938V60.585H48.7243C61.3887 60.585 64.7027 66.7948 64.7027 76.658ZM49.2451 76.658C49.2451 73.557 47.233 71.6633 43.0116 71.6633H37.4251V81.6448H43.0116C47.233 81.6448 49.2451 79.759 49.2451 76.6501V76.658Z'] },
    { key: "l", kind: "sphere", left: 86.0068, x: 86.0068, cx: 129.01, color: "#FF7E56",
      glyph: ['M123.882 60.585H109.679V103.194H123.882V60.585Z',
              'M148.342 103.194V88.9912H109.679V103.194H148.342Z'] },
    { key: "a", kind: "sphere", left: 172.014, x: 172.014, cx: 215.018, color: "#F1B265",
      glyph: ['M210.139 60.585H194.896V103.194H210.139V60.585Z',
              'M241.166 103.194H225.457L209.834 60.585H225.544L241.166 103.194Z'] },
    { key: "y", kind: "cube", left: 258.021, x: 258.021, color: "#97FC85",
      glyph: ['M276.958 60.585H293.37L309.704 88.9909H293.284L276.958 60.585Z',
              'M325.745 60.585H309.325L292.999 88.9909H309.419L325.745 60.585Z',
              'M309.42 103.194V88.9912H292.999V103.194H309.42Z'] }
  ];

  var WORDMARK = [
    'M148.772 0.37207H154.121L166.475 16.4161V0.37207H172.2V26.4297H167.266L154.498 9.86449V26.4297H148.772V0.37207Z',
    'M133.663 26.8392C130.123 26.8392 127.335 25.8713 125.301 23.9356C123.267 21.9999 122.25 19.1088 122.25 15.2621V0.37207H128.051V15.1132C128.051 17.2475 128.553 18.8606 129.558 19.9525C130.562 21.0196 131.956 21.5532 133.738 21.5532C135.521 21.5532 136.915 21.0321 137.919 19.9897C138.924 18.9474 139.426 17.384 139.426 15.2994V0.37207H145.226V15.076C145.226 17.0614 144.95 18.7861 144.398 20.2503C143.87 21.7145 143.104 22.9429 142.1 23.9356C141.096 24.9035 139.878 25.6356 138.447 26.1319C137.015 26.6034 135.421 26.8392 133.663 26.8392Z',
    'M107.594 13.0286C109.025 13.0286 110.117 12.6936 110.871 12.0236C111.649 11.3535 112.038 10.4601 112.038 9.34334V9.26889C112.038 8.02805 111.636 7.09742 110.833 6.477C110.029 5.85658 108.912 5.54637 107.481 5.54637H101.718V13.0286H107.594ZM95.9175 0.37207H107.97C111.31 0.37207 113.871 1.25307 115.654 3.01506C117.161 4.50407 117.914 6.48941 117.914 8.97109V9.04554C117.914 11.155 117.387 12.8797 116.332 14.2198C115.302 15.5351 113.947 16.503 112.264 17.1234L118.705 26.4297H111.925L106.275 18.0913H106.2H101.718V26.4297H95.9175V0.37207Z',
    'M82.6914 26.8021C80.6826 26.8021 78.7115 26.4671 76.778 25.7971C74.8445 25.1022 73.0868 24.0475 71.5049 22.6329L74.9324 18.5754C76.1377 19.5432 77.3681 20.3125 78.6236 20.8833C79.9042 21.4541 81.2978 21.7395 82.8044 21.7395C84.0097 21.7395 84.9388 21.5286 85.5917 21.1067C86.2696 20.66 86.6086 20.052 86.6086 19.2827V19.2082C86.6086 18.8359 86.5333 18.5133 86.3826 18.2403C86.2571 17.9425 85.9934 17.6696 85.5917 17.4214C85.215 17.1732 84.6751 16.9251 83.9721 16.6769C83.2941 16.4287 82.4027 16.1681 81.2978 15.8952C79.967 15.5725 78.7617 15.2127 77.682 14.8156C76.6022 14.4186 75.6857 13.9346 74.9324 13.3638C74.1791 12.7682 73.589 12.0361 73.1622 11.1676C72.7604 10.299 72.5595 9.21944 72.5595 7.92897V7.85452C72.5595 6.66331 72.7855 5.59619 73.2375 4.65315C73.6895 3.6853 74.3172 2.85393 75.1207 2.15906C75.9494 1.46419 76.9287 0.93063 78.0586 0.558377C79.1886 0.186126 80.4315 0 81.7875 0C83.721 0 85.4912 0.285393 87.0983 0.856179C88.7304 1.42697 90.2245 2.24592 91.5804 3.31304L88.5672 7.63117C87.387 6.83703 86.232 6.21661 85.102 5.76991C83.9721 5.29839 82.8421 5.06263 81.7121 5.06263C80.5822 5.06263 79.7284 5.28598 79.1509 5.73268C78.5985 6.15456 78.3223 6.68813 78.3223 7.33336V7.40781C78.3223 7.8297 78.3976 8.20195 78.5483 8.52457C78.724 8.82237 79.0254 9.09536 79.4522 9.34352C79.8791 9.59169 80.4566 9.82745 81.1848 10.0508C81.9381 10.2742 82.8798 10.5347 84.0097 10.8325C85.3406 11.18 86.5207 11.577 87.5502 12.0237C88.6049 12.4456 89.4837 12.9668 90.1868 13.5872C90.915 14.1828 91.4549 14.8901 91.8064 15.709C92.1831 16.528 92.3714 17.5082 92.3714 18.6498V18.7243C92.3714 20.0147 92.1328 21.1687 91.6557 22.1862C91.1787 23.1789 90.5132 24.0227 89.6595 24.7175C88.8057 25.3876 87.7888 25.9087 86.6086 26.281C85.4284 26.6284 84.1227 26.8021 82.6914 26.8021Z',
    'M54.1355 5.65805H46.1128V0.37207H67.9586V5.65805H59.9359V26.4297H54.1355V5.65805Z',
    'M22.4912 0.37207H42.3784V5.47192H28.254V10.7579H40.6835V15.8578H28.254V21.3299H42.5667V26.4297H22.4912V0.37207Z',
    'M0 0.37207H5.80044V21.2182H18.9456V26.4297H0V0.37207Z'
  ];

  function svgEl(cls, viewBox) {
    var s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("class", cls);
    s.setAttribute("viewBox", viewBox);
    return s;
  }
  function shape(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function slabScale(z, both) { return (PERSP - 8 - (both ? Math.abs(z) : Math.max(0, z))) / PERSP; }

  function buildCard(card, white) {
    var slot = document.createElement("span");
    slot.className = "logo-anim__slot";
    slot.style.left = card.left + "px";

    var scene = document.createElement("span");
    scene.className = "logo-anim__scene" + (card.kind === "sphere" ? " logo-anim__scene--round" : "");

    var inner = document.createElement("span");
    inner.className = "logo-anim__card logo-anim__card--" + card.key;

    var viewBox = card.x + " 38.4912 86.0069 86.0069";
    var isSphere = card.kind === "sphere";
    var R = 43.0035;
    var fill = white ? "#fff" : card.color;

    var edge = white ? "#E4E4E8" : fill;

    var depth = document.createElement("span");
    depth.className = "logo-anim__depth";
    var half = isSphere ? 42.5035 : 34.5;
    var count = isSphere ? 86 : 70;
    for (var i = 0; i < count; i++) {
      var z = -half + i;
      var slab = svgEl("logo-anim__slab", viewBox);
      slab.style.transform = "translateZ(" + z + "px) scale(" + slabScale(z, white) + ")";
      if (isSphere) {
        slab.appendChild(shape("circle", {
          cx: card.cx, cy: 81.4947, r: Math.sqrt(Math.max(0, R * R - z * z)), fill: edge
        }));
      } else {
        var az = Math.abs(z);
        var inset = az <= 23 ? 0 : 12 - Math.sqrt(Math.max(0, 144 - (az - 23) * (az - 23)));
        slab.appendChild(shape("rect", {
          x: card.x + inset, y: 38.4912 + inset,
          width: 86.0069 - inset * 2, height: 86.0069 - inset * 2,
          rx: 27.6451 - inset, fill: edge
        }));
      }
      depth.appendChild(slab);
    }

    var core = svgEl("logo-anim__core", viewBox);
    core.appendChild(isSphere
      ? shape("circle", { cx: card.cx, cy: 81.4947, r: 42.788, fill: edge })
      : shape("rect", { x: card.x + 8.0035, y: 38.4912, width: 70, height: 86.0069, rx: 12, fill: edge }));
    depth.appendChild(core);
    inner.appendChild(depth);

    ["front", "back"].forEach(function (side) {
      var face = svgEl("logo-anim__face logo-anim__face--" + side, viewBox);
      face.appendChild(shape("rect", {
        x: card.x, y: 38.4912, width: 86.0069, height: 86.0069,
        rx: isSphere ? 43.0035 : 27.6451, fill: fill
      }));
      card.glyph.forEach(function (d) { face.appendChild(shape("path", { d: d, fill: "black" })); });
      inner.appendChild(face);
    });

    scene.appendChild(inner);
    slot.appendChild(scene);
    return slot;
  }

  function buildLogo(white, empty) {
    var root = document.createElement("span");
    root.className = "logo-anim";
    if (empty) return root;

    var canvas = document.createElement("span");
    canvas.className = "logo-anim__canvas";

    var wm = svgEl("logo-anim__wordmark", "0 0 172.2 26.84");
    WORDMARK.forEach(function (d) { wm.appendChild(shape("path", { d: d, fill: white ? "#fff" : "#3F3F3F" })); });
    canvas.appendChild(wm);

    CARDS.forEach(function (c) { canvas.appendChild(buildCard(c, white)); });
    root.appendChild(canvas);
    return root;
  }

  function swap(srcMatch, white, empty) {
    var imgs = document.querySelectorAll('.gnb__logo img[src*="' + srcMatch + '"]');
    Array.prototype.forEach.call(imgs, function (img) {
      var link = img.closest(".gnb__logo");
      var alt = img.getAttribute("alt");
      if (link && alt && !link.getAttribute("aria-label")) link.setAttribute("aria-label", alt);

      var logo = buildLogo(white, empty);
      logo.setAttribute("aria-hidden", "true");
      if (img.className) logo.className += " " + img.className;
      img.parentNode.replaceChild(logo, img);
    });
  }
  function mount() {
    swap("logo_color.svg", false);

    var heroBgType = document.documentElement.getAttribute("data-hero-bg");
    swap("logo_white.svg", true, heroBgType !== "blur" && heroBgType !== "photo");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();

(function () {
  "use strict";

  var REGISTRY_READY = typeof window.getSearchableContent === "function";
  var DATA = REGISTRY_READY ? window.getSearchableContent() : [];
  var CAL_DATA = window.SCHEDULE_DATA || [];
  if (!REGISTRY_READY) {

    console.error("[LETSRUN PLAY] 검색 Registry를 불러오지 못했습니다 — common/content-data.js가 home.js보다 먼저 로드되는지 확인하세요.");
  }

  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function focusableIn(modal) {
    return Array.prototype.filter.call(
      modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null; }
    );
  }

  var openModals = [];
  var lastInputByKey = false;
  document.addEventListener("keydown", function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) lastInputByKey = true; }, true);
  document.addEventListener("pointerdown", function () { lastInputByKey = false; }, true);
  function quietFocus(el) {
    el.classList.add("is-quiet-focus");
    el.addEventListener("blur", function off() { el.classList.remove("is-quiet-focus"); el.removeEventListener("blur", off); });
  }
  window.addEventListener("popstate", function () { openModals.slice().forEach(function (m) { (m._close || closeModal)(m); }); });

  var modalRestorers = [];
  window.addEventListener("pageshow", function () {
    var st = history.state;
    if (openModals.length || !(st && st.lpModal)) return;
    if (modalRestorers.some(function (fn) { return fn(st); })) return;
    history.back();
  });
  function trapAndOpen(modal, restoreFocusTo) {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal._quietFocus = !lastInputByKey;
    if (openModals.indexOf(modal) === -1) openModals.push(modal);
    if (!(history.state && history.state.lpModal)) { try { history.pushState({ lpModal: 1 }, ""); } catch (e) {} }
    var closeBtn = modal.querySelector(".modal__close");
    if (closeBtn) closeBtn.focus();
    modal._restoreFocus = restoreFocusTo;
    modal._trapKeydown = function (e) {
      if (e.key !== "Tab") return;
      var focusable = focusableIn(modal);
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    modal.addEventListener("keydown", modal._trapKeydown);
  }
  function closeModal(modal) {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (modal._trapKeydown) { modal.removeEventListener("keydown", modal._trapKeydown); modal._trapKeydown = null; }
    var back = modal._restoreFocus;
    if (back) { back.focus(); if (modal._quietFocus && document.activeElement === back) quietFocus(back); }
    var at = openModals.indexOf(modal);
    if (at > -1) openModals.splice(at, 1);
    if (!openModals.length && history.state && history.state.lpModal) history.back();
  }
  function wireCommonModalClose(modal) {
    modal.addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-close") || e.target.closest("[data-close]")) closeModal(modal);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeModal(modal);
    });
  }

  window.wireCommonModal = { el: el, trapAndOpen: trapAndOpen, closeModal: closeModal, wireCommonModalClose: wireCommonModalClose };
  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function localDateStr(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }

  function eventCard(item, dateLabel) {
    var catClass = window.categoryBadgeClass(item.category);
    var itemTime = item.time === "00:00" ? "" : item.time;
    var whenPart = (dateLabel || itemTime) ? ((dateLabel || "") + (itemTime ? " " + itemTime : "")).trim() : "";
    var metaBits = [whenPart, item.region].filter(Boolean);
    var metaLine = metaBits.length ? '<p class="cal-event__meta">' + metaBits.join(" · ") + '</p>' : "";

    var schedKey = item.id || item.contentId;
    var schedItem = schedKey ? (window.SCHEDULE_DATA || []).filter(function (x) { return x.id === schedKey; })[0] : null;
    var shownStatus = (schedItem && window.scheduleDisplayStatus) ? window.scheduleDisplayStatus(schedItem) : item.status;

    var contentItem = (schedKey && window.getSearchableContent) ? window.getSearchableContent().filter(function (c) { return c.contentId === schedKey; })[0] : null;
    var offLabel = (contentItem && window.contentOffLabel) ? window.contentOffLabel(contentItem) : "";
    if (offLabel) shownStatus = offLabel;
    var statusBadge = window.statusBadgeHTML(shownStatus);
    var inner =
      '<p class="cal-event__title">' + item.title + '</p>' +
      metaLine +
      '<div class="cal-event__tags">' +
        '<span class="tag tag--cat ' + catClass + '">' + item.category + '</span>' +
        statusBadge +
      '</div>';

    return '<div class="cal-event"><a href="' + (item.detailUrl || item.url) + '">' + inner + '</a></div>';
  }

  var calBtn = document.querySelector(".gnb__icon--calendar");
  if (calBtn) {

    var today0 = new Date();
    var calState = { year: today0.getFullYear(), month: today0.getMonth() };

    var calModal = el(
      '<div class="modal sheet-modal" id="calendarModal" hidden>' +
        '<div class="modal__dim" data-close></div>' +
        '<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="calendarModalTitle">' +
          '<header class="modal__head">' +
            '<h3 id="calendarModalTitle">월별 캘린더</h3>' +
            '<button class="modal__close" data-close aria-label="닫기"><i class="ico ico--close ico-svg" aria-hidden="true"></i></button>' +
          '</header>' +
          '<div class="modal__body">' +
            '<div class="cal-nav">' +
              '<div class="cal-nav__group">' +
                '<button type="button" class="cal-nav__btn" id="calPrev" aria-label="이전 달">‹</button>' +
                '<span class="cal-nav__label" id="calLabel"></span>' +
                '<button type="button" class="cal-nav__btn" id="calNext" aria-label="다음 달">›</button>' +
              '</div>' +
              '<button type="button" class="chip cal-nav__today" id="calToday" aria-label="오늘 날짜로 이동">오늘</button>' +
            '</div>' +
            '<div class="cal-weekdays">' + "월화수목금토일".split("").map(function (w) { return "<span>" + w + "</span>"; }).join("") + '</div>' +
            '<div class="cal-grid" id="calGrid" role="grid" aria-label="월별 날짜"></div>' +
            '<p class="cal-day-title" id="calDayTitle"></p>' +
            '<div class="cal-events" id="calDayList"></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    document.body.appendChild(calModal);
    wireCommonModalClose(calModal);

    var calLabel = calModal.querySelector("#calLabel");
    var calGrid = calModal.querySelector("#calGrid");
    var calDayTitle = calModal.querySelector("#calDayTitle");
    var calDayList = calModal.querySelector("#calDayList");

    function eventsOn(dateStr) {

      return CAL_DATA.filter(function (d) {
        return window.scheduleCoversDate ? window.scheduleCoversDate(d, dateStr) : d.date === dateStr;
      });
    }

    function renderDay(dateStr) {
      var items = eventsOn(dateStr);
      var d = new Date(dateStr);
      var dayLabel = (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + "일월화수목금토"[d.getDay()] + ")";
      calDayTitle.textContent = dayLabel + " · 일정";
      calDayList.innerHTML = items.length
        ? items.map(function (it) { return eventCard(it, ""); }).join("")
        : '<p class="cal-empty">해당 날짜의 일정이 없습니다.</p>';
      Array.prototype.forEach.call(calGrid.querySelectorAll("[data-date]"), function (cell) {
        var on = cell.getAttribute("data-date") === dateStr;
        cell.setAttribute("aria-selected", String(on));
      });
    }

    function renderCalendar(forceDateStr) {
      var y = calState.year, m = calState.month;
      calLabel.textContent = y + ". " + (m + 1);
      var startDow = (new Date(y, m, 1).getDay() + 6) % 7;
      var daysInMonth = new Date(y, m + 1, 0).getDate();
      var todayStr = localDateStr(new Date());

      var html = "";
      for (var i = 0; i < startDow; i++) html += "<span></span>";
      for (var day = 1; day <= daysInMonth; day++) {
        var dateStr = y + "-" + pad2(m + 1) + "-" + pad2(day);
        var has = eventsOn(dateStr).length > 0;
        var isToday = dateStr === todayStr;
        html += '<button type="button" class="cal-day' + (isToday ? " is-today" : "") + '" data-date="' + dateStr + '" role="gridcell" aria-selected="false">' +
          day + (has ? '<span class="cal-day__dot" aria-hidden="true"></span>' : "") +
          '</button>';
      }
      calGrid.innerHTML = html;

      Array.prototype.forEach.call(calGrid.querySelectorAll("[data-date]"), function (cell) {
        cell.addEventListener("click", function () { renderDay(cell.getAttribute("data-date")); });
      });

      if (forceDateStr) {
        renderDay(forceDateStr);
        return;
      }

      var firstInMonth = CAL_DATA.filter(function (d) { return d.date.slice(0, 7) === y + "-" + pad2(m + 1); })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
      renderDay(firstInMonth ? firstInMonth.date : (y + "-" + pad2(m + 1) + "-01"));
    }

    calModal.querySelector("#calPrev").addEventListener("click", function () {
      calState.month--; if (calState.month < 0) { calState.month = 11; calState.year--; }
      renderCalendar();
    });
    calModal.querySelector("#calNext").addEventListener("click", function () {
      calState.month++; if (calState.month > 11) { calState.month = 0; calState.year++; }
      renderCalendar();
    });

    calModal.querySelector("#calToday").addEventListener("click", function () {
      var today = new Date();
      calState.year = today.getFullYear();
      calState.month = today.getMonth();
      var todayStr = localDateStr(today);
      renderCalendar(todayStr);
      calDayList.scrollTop = 0;
      var todayCell = calGrid.querySelector('[data-date="' + todayStr + '"]');
      if (todayCell) todayCell.focus();
    });

    calBtn.setAttribute("aria-label", "월별 캘린더");
    calBtn.addEventListener("click", function () {
      renderCalendar();
      trapAndOpen(calModal, calBtn);
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-calendar-open]"), function (opener) {
      opener.addEventListener("click", function () {
        renderCalendar();
        trapAndOpen(calModal, opener);
      });
    });
  }

  var searchBtn = document.querySelector(".gnb__icon--search");
  if (searchBtn) {
    var searchModal = el(
      '<div class="modal sheet-modal" id="searchModal" hidden>' +
        '<div class="modal__dim" data-close></div>' +
        '<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="searchModalTitle">' +
          '<header class="modal__head">' +
            '<h3 id="searchModalTitle">검색</h3>' +
            '<button class="modal__close" data-close aria-label="닫기"><i class="ico ico--close ico-svg" aria-hidden="true"></i></button>' +
          '</header>' +
          '<div class="modal__body">' +
            '<div class="search-input-wrap">' +
              '<i class="ico ico--search search-input__ico" aria-hidden="true"></i>' +
              '<input type="search" id="searchInput" class="search-input" placeholder="콘텐츠명을 검색해 보세요" aria-label="검색어" autocomplete="off" enterkeyhint="search">' +
              '<button type="button" class="search-input__clear" id="searchClear" aria-label="검색어 지우기" hidden>' +
                '<i class="ico ico--close ico-svg" aria-hidden="true"></i>' +
              '</button>' +
            '</div>' +

            '<div class="search-suggest" id="searchSuggest">' +
              '<div class="search-suggest__group" id="searchRecentGroup" hidden>' +
                '<div class="search-suggest__head"><span class="search-suggest__label">최근 검색어</span><button type="button" class="search-suggest__clear" id="searchRecentClear">전체 지우기</button></div>' +
                '<div class="search-suggest__chips" id="searchRecentChips"></div>' +
              '</div>' +
              '<div class="search-suggest__group" id="searchRankGroup" hidden>' +
                '<div class="search-suggest__head"><span class="search-suggest__label">추천 검색어</span></div>' +
                '<ol class="search-rank" id="searchRankList"></ol>' +
              '</div>' +
              '<div class="search-suggest__group" id="searchOpenGroup" hidden>' +
                '<div class="search-suggest__head"><span class="search-suggest__label" id="searchOpenLabel">지금 열려 있는 곳</span></div>' +
                '<div class="search-open" id="searchOpenList"></div>' +
              '</div>' +
            '</div>' +
            '<p class="cal-day-title" id="searchCount" aria-live="polite"></p>' +
            '<div class="cal-events" id="searchResults"></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    document.body.appendChild(searchModal);
    wireCommonModalClose(searchModal);
    var searchInput = searchModal.querySelector("#searchInput");
    var searchClear = searchModal.querySelector("#searchClear");
    var searchResults = searchModal.querySelector("#searchResults");
    var searchCount = searchModal.querySelector("#searchCount");
    var searchSuggest = searchModal.querySelector("#searchSuggest");
    var searchBody = searchModal.querySelector(".modal__body");
    var searchRecentGroup = searchModal.querySelector("#searchRecentGroup");
    var searchRecentChips = searchModal.querySelector("#searchRecentChips");
    var searchRankGroup = searchModal.querySelector("#searchRankGroup");
    var searchRankList = searchModal.querySelector("#searchRankList");
    var searchOpenGroup = searchModal.querySelector("#searchOpenGroup");
    var searchOpenLabel = searchModal.querySelector("#searchOpenLabel");
    var searchOpenList = searchModal.querySelector("#searchOpenList");
    var searchState = { q: "", mode: "suggest" };

    function escHTML(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

    var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
    function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, ""); }
    function chosung(s) {
      var out = "";
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        out += (c >= 0xAC00 && c <= 0xD7A3) ? CHO.charAt(Math.floor((c - 0xAC00) / 588)) : s.charAt(i);
      }
      return out;
    }
    function hayOf(d) {
      return norm([d.title, d.shortDescription, d.category, d.region, d.facilityType].concat((d.theme || []).map(window.themeLabelOf)).concat(d.searchKeywords || []).filter(Boolean).join(" "));
    }

    function scoreOf(d, q) {
      var qn = norm(q);
      if (!qn) return 0;
      var t = norm(d.title);
      if (t.indexOf(qn) === 0) return 4;
      if (t.indexOf(qn) > -1) return 3;
      if (/^[ㄱ-ㅎ]+$/.test(qn) && chosung(t).indexOf(qn) > -1) return 2;
      return hayOf(d).indexOf(qn) > -1 ? 1 : 0;
    }
    function findHits(q) {
      return DATA.map(function (d) { return { d: d, s: scoreOf(d, q), live: isLive(d) ? 1 : 0 }; })
        .filter(function (x) { return x.s > 0; })
        .sort(function (a, b) { return (b.s - a.s) || (b.live - a.live); })
        .map(function (x) { return x.d; });
    }
    function synonymsOf(q) {
      var map = window.SEARCH_SYNONYMS || {}, qn = norm(q), out = [];
      Object.keys(map).forEach(function (k) { if (norm(k) === qn) out = out.concat(map[k]); });
      return out;
    }

    var knownKeys = null;
    function isKnownKeyword(q) {
      var qn = norm(q);
      if (!qn) return false;
      if (!knownKeys) {
        var syn = window.SEARCH_SYNONYMS || {}, list = [];
        DATA.forEach(function (d) { list = list.concat([d.title, d.region, d.category, d.facilityType], (d.theme || []).map(window.themeLabelOf), d.searchKeywords || []); });
        Object.keys(syn).forEach(function (k) { list.push(k); list = list.concat(syn[k]); });
        list = list.concat(rankKeywords());
        knownKeys = list.filter(Boolean).map(norm);
      }
      var cho = /^[ㄱ-ㅎ]+$/.test(qn);
      return knownKeys.some(function (k) { return k.indexOf(qn) > -1 || (cho && chosung(k).indexOf(qn) > -1); });
    }
    function searchFlexible(q) {
      var hits = findHits(q);
      if (hits.length) return { hits: hits, via: "" };
      var syn = synonymsOf(q);
      for (var i = 0; i < syn.length; i++) {
        var h = findHits(syn[i]);
        if (h.length) return { hits: h, via: syn[i] };
      }
      return { hits: [], via: "" };
    }

    function highlight(title, q) {
      var t = String(title), i = t.toLowerCase().indexOf(String(q).trim().toLowerCase());
      if (!q.trim() || i < 0) return escHTML(t);
      var n = q.trim().length;
      return escHTML(t.slice(0, i)) + "<mark>" + escHTML(t.slice(i, i + n)) + "</mark>" + escHTML(t.slice(i + n));
    }

    var RECENT_KEY = "lpRecentSearch";
    function readRecent() { try { var v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(v) ? v.slice(0, 5) : []; } catch (e) { return []; } }
    function writeRecent(v) { try { localStorage.setItem(RECENT_KEY, JSON.stringify(v.slice(0, 5))); } catch (e) {} }
    function saveRecent(q) { q = (q || "").trim(); if (!q) return; writeRecent([q].concat(readRecent().filter(function (x) { return x !== q; }))); }
    function removeRecent(q) { writeRecent(readRecent().filter(function (x) { return x !== q; })); }

    var todayStr = (typeof window.scheduleToday === "function") ? window.scheduleToday() : "";

    var SCHED_BY_ID = {};
    (window.SCHEDULE_DATA || []).forEach(function (x) { SCHED_BY_ID[x.id] = x; });
    function statusOfItem(d) {
      var x = SCHED_BY_ID[d.contentId];
      if (!x || !window.scheduleDisplayStatus || (window.scheduleIsEnded && window.scheduleIsEnded(x))) return "";
      return window.scheduleDisplayStatus(x, todayStr) || "";
    }
    function isOngoing(d) { if (window.contentOffStatus && window.contentOffStatus(d, todayStr)) return false;  var st = statusOfItem(d); return !!st && !!window.isStatusOn && window.isStatusOn(st); }
    function isLive(d) {
      var x = SCHED_BY_ID[d.contentId];
      if (x && window.scheduleIsEnded && window.scheduleIsEnded(x)) return false;
      return !d.date || !(window.scheduleIsEnded && window.scheduleIsEnded(d));
    }
    function rankedContent() {
      var live = DATA.filter(isLive);
      var on = live.filter(isOngoing);
      var soon = live.filter(function (d) { return d.date && !isOngoing(d); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var always = live.filter(function (d) { return !d.date && !isOngoing(d); });
      return on.concat(soon, always);
    }
    function rankedTitles(exclude, n) {
      var out = [];
      rankedContent().forEach(function (d) { if (out.length < n && out.indexOf(d.title) === -1 && exclude.indexOf(d.title) === -1) out.push(d.title); });
      return out;
    }

    function rankKeywords() {
      return rankedTitles(openPicks(3).list.map(function (d) { return d.title; }), 6);
    }
    function thumbSrc(d) { return (window.contentThumb && window.contentThumb(d.contentId || d.id).src) || d.image || ""; }
    function thumbHTML(d) {
      var st = isOngoing(d) ? statusOfItem(d) : "";
      var now = st ? (window.statusLabelOf ? window.statusLabelOf(st) : st) : "";
      return '<a class="search-thumb" href="' + escHTML(d.detailUrl || d.url) + '" data-title="' + escHTML(d.title) + '">' +
        '<span class="search-thumb__img"' + (thumbSrc(d) ? ' style="background-image:url(&quot;' + escHTML(thumbSrc(d)) + '&quot;)"' : "") + '>' +
          (now ? '<span class="search-thumb__now">' + escHTML(now) + '</span>' : "") + '</span>' +
        '<span class="search-thumb__t">' + escHTML(d.title) + '</span></a>';
    }

    function opensToday(d) {
      if (!window.WEEKLY_PROGRAM_DATA || !window.weeklyOperatesOn) return isOngoing(d);
      if (d.date && d.date > todayStr && !isOngoing(d)) return false;
      var w = window.WEEKLY_PROGRAM_DATA.filter(function (x) { return x.contentId === d.contentId; })[0];
      if (w) return window.weeklyOperatesOn(w, todayStr) && !(window.contentOffStatus && window.contentOffStatus(d, todayStr));
      var x = SCHED_BY_ID[d.contentId];
      return isOngoing(d) && !!(x && window.scheduleCoversDate && window.scheduleCoversDate(x, todayStr));
    }

    function openPicks(n) {
      var live = rankedContent();
      var open = live.filter(opensToday);
      return { list: (open.length ? open : live).slice(0, n), now: open.length > 0 };
    }
    function chipHTML(q, removable) {
      return '<span class="search-chip"><button type="button" class="search-chip__q" data-q="' + escHTML(q) + '">' + escHTML(q) + "</button>" +
        (removable ? '<button type="button" class="search-chip__del" data-del="' + escHTML(q) + '" aria-label="' + escHTML(q) + ' 삭제"><i class="ico ico--close ico-svg" aria-hidden="true"></i></button>' : "") + "</span>";
    }

    function renderSuggest() {
      var rec = readRecent();
      searchRecentGroup.hidden = !rec.length;
      searchRecentChips.innerHTML = rec.map(function (q) { return chipHTML(q, true); }).join("");
      var ranks = rankKeywords();
      searchRankGroup.hidden = !ranks.length;
      searchRankList.innerHTML = ranks.map(function (q, i) {
        return '<li><button type="button" class="search-rank__item" data-q="' + escHTML(q) + '"><span class="search-rank__n">' + (i + 1) + '</span><span class="search-rank__t">' + escHTML(q) + "</span></button></li>";
      }).join("");
      var picks = openPicks(3);
      searchOpenLabel.textContent = picks.now ? "지금 열려 있는 곳" : "곧 만날 수 있는 곳";
      searchOpenGroup.hidden = !picks.list.length;
      searchOpenList.innerHTML = picks.list.map(thumbHTML).join("");
    }

    function emptyHTML(q) {
      var chips = rankKeywords().slice(0, 4).map(function (k) { return chipHTML(k, false); }).join("");
      var picks = openPicks(2).list.map(thumbHTML).join("");
      return '<div class="search-empty">' +
        '<p class="search-empty__t">‘' + escHTML(q) + '’ 결과가 없어요</p>' +
        '<p class="search-empty__d">이렇게 찾아보는 건 어때요</p>' +
        '<div class="search-suggest__chips search-empty__chips">' + chips + "</div>" +
        (picks ? '<p class="search-suggest__label">이런 곳은 어때요</p><div class="search-open">' + picks + "</div>" : "") +
      "</div>";
    }
    function viaHTML(q, via) {
      return via ? '<p class="search-note">‘' + escHTML(q) + "’ 결과가 없어 비슷한 말 ‘<b>" + escHTML(via) + "</b>’로 찾았어요</p>" : "";
    }

    function renderAutocomplete(q) {
      var r = searchFlexible(q);
      searchCount.textContent = "";
      if (!r.hits.length) { searchResults.innerHTML = emptyHTML(q); return; }
      var hq = r.via || q;
      searchResults.innerHTML = viaHTML(q, r.via) +
        '<ul class="search-ac">' + r.hits.slice(0, 8).map(function (d) {
          return '<li><a class="search-ac__row" href="' + escHTML(d.detailUrl || d.url) + '" data-title="' + escHTML(d.title) + '"><span class="search-ac__t">' + highlight(d.title, hq) + '</span><span class="search-ac__c">' + escHTML(d.facilityType || d.category || "") + "</span></a></li>";
        }).join("") + "</ul>" +
        '<button type="button" class="search-ac__all" id="searchAll">‘' + escHTML(q) + "’ 검색 결과 " + r.hits.length + "개 모두 보기</button>";
    }

    function renderFull(q) {
      var r = searchFlexible(q);
      if (window.lpSearchLog && !searchState.restoring) window.lpSearchLog(q, r.hits.length, isKnownKeyword(q));
      if (!r.hits.length) { searchCount.textContent = ""; searchResults.innerHTML = emptyHTML(q); return; }
      searchCount.textContent = "검색 결과 " + r.hits.length + "개";
      searchResults.innerHTML = viaHTML(q, r.via) + r.hits.map(function (item) {
        var dateLabel = "";
        if (item.date) {
          var d = new Date(item.date + "T00:00:00");
          dateLabel = (d.getMonth() + 1) + "." + d.getDate();
          if (item.endDate && item.endDate !== item.date) {
            var e = new Date(item.endDate + "T00:00:00");
            dateLabel += "~" + (e.getMonth() + 1) + "." + e.getDate();
          }
          dateLabel = (window.scheduleOpenLabel && window.scheduleOpenLabel(item)) || dateLabel;
        }
        return eventCard(item, dateLabel);
      }).join("");
    }

    function runSearch() {
      if (!REGISTRY_READY) {
        searchCount.textContent = "";
        searchSuggest.hidden = true;
        searchResults.innerHTML = '<p class="cal-empty">검색 데이터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>';
        return;
      }
      var q = searchState.q.trim();
      if (!q) {
        searchState.mode = "suggest";
        searchCount.textContent = "";
        searchResults.innerHTML = "";
        searchSuggest.hidden = false;
        renderSuggest();
        searchBody.scrollTop = 0;
        return;
      }
      searchSuggest.hidden = true;
      if (searchState.mode === "full") renderFull(q); else renderAutocomplete(q);
      searchBody.scrollTop = 0;
    }
    function searchFor(q, full) {
      searchState.q = q; searchInput.value = q; searchClear.hidden = !q;
      searchState.mode = full ? "full" : "ac";
      if (full) saveRecent(q);
      runSearch();
    }

    var searchDebounceTimer = null;
    searchInput.addEventListener("input", function () {
      searchState.q = searchInput.value;
      searchState.mode = "ac";
      searchClear.hidden = !searchState.q;
      clearTimeout(searchDebounceTimer);
      if (!searchState.q.trim()) { runSearch(); return; }
      searchDebounceTimer = setTimeout(runSearch, 120);
    });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
      var v = searchInput.value.trim();
      e.preventDefault();

      if (!v) {
        v = searchState.hint || "";
        if (v && hintTitles[v] && !searchFlexible(v).hits.length) v = hintTitles[v];
        if (!v) return;
      }
      clearTimeout(searchDebounceTimer);
      searchFor(v, true);
      searchInput.blur();
    });

    searchModal.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target : null;
      if (!t) return;
      var del = t.closest("[data-del]");
      if (del) { removeRecent(del.getAttribute("data-del")); renderSuggest(); return; }
      var qb = t.closest("[data-q]");
      if (qb) { searchFor(qb.getAttribute("data-q"), true); return; }
      if (t.closest("#searchAll")) { searchFor(searchState.q.trim(), true); return; }
      var a = t.closest("a");
      if (a && searchModal.contains(a)) {
        saveRecent(searchState.mode === "full" ? searchState.q.trim() : (a.getAttribute("data-title") || searchState.q.trim()));

        if (history.state && history.state.lpModal && searchState.q.trim()) {
          try { history.replaceState({ lpModal: 1, search: { q: searchState.q, mode: searchState.mode, top: searchBody.scrollTop } }, ""); } catch (err) {}
        }
      }
    });
    searchModal.querySelector("#searchRecentClear").addEventListener("click", function () {
      try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
      renderSuggest();
    });
    searchClear.addEventListener("click", function () {
      searchState.q = ""; searchInput.value = ""; searchClear.hidden = true;
      clearTimeout(searchDebounceTimer);
      runSearch();
      searchInput.focus();
    });

    var shortNames = {};
    (window.HERO_DATA || []).forEach(function (h) { if (h.heroName) { var s = SCHED_BY_ID[h.contentId]; if (s) shortNames[s.title] = h.heroName; } });
    var hintTitles = {};
    var hints = rankedTitles([], 6).map(function (t) { var n = shortNames[t] || t; hintTitles[n] = t; return n; });
    var hint = hints[0] || "";
    var entryLabel = document.querySelector(".search-entry__label");
    if (entryLabel && REGISTRY_READY) {
      var hi = 0;
      if (hints.length) entryLabel.textContent = hints[0] + " 검색해 보세요";
      if (hints.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setInterval(function () {
          hi = (hi + 1) % hints.length;
          entryLabel.classList.add("is-swap");
          setTimeout(function () { entryLabel.textContent = hints[hi] + " 검색해 보세요"; hint = hints[hi]; entryLabel.classList.remove("is-swap"); }, 150);
        }, 3600);
      }
    }

    searchBtn.setAttribute("aria-label", "검색");

    function searchOpener() {
      var entryBtn = document.querySelector("[data-search-entry]");
      return entryBtn && entryBtn.offsetParent && getComputedStyle(searchBtn).visibility === "hidden" ? entryBtn : searchBtn;
    }
    function setSearchHint() {
      searchInput.placeholder = hint ? hint + " 검색해 보세요" : "행사 · 체험 · 장소를 검색해 보세요";
      searchState.hint = hint;
    }
    searchBtn.addEventListener("click", function () {

      searchState.q = ""; searchInput.value = ""; searchClear.hidden = true; searchState.mode = "suggest";
      setSearchHint();
      runSearch();
      trapAndOpen(searchModal, searchOpener());

      setTimeout(function () { searchInput.focus({ preventScroll: true }); }, 0);
    });

    window.addEventListener("pageshow", function (e) {
      if (!e.persisted || searchModal.hidden) return;
      var refill = function () { if (searchInput.value !== searchState.q) searchInput.value = searchState.q; };

      refill(); setTimeout(refill, 0); setTimeout(refill, 120); setTimeout(refill, 400);
    });

    modalRestorers.push(function (st) {
      if (!st.search || !st.search.q) return false;
      setSearchHint();

      searchState.restoring = true;
      searchFor(st.search.q, st.search.mode === "full");
      searchState.restoring = false;
      trapAndOpen(searchModal, searchOpener());
      searchBody.scrollTop = st.search.top || 0;
      return true;
    });
  }
})();

(function () {
  var grid = document.querySelector(".detail-page main > div.container");
  var card = document.querySelector(".detail-hero__info");
  if (!grid || !card) return;
  var mq = window.matchMedia("(min-width:998px)");

  var spacer = grid.querySelector(".detail-colspacer");
  if (!spacer) { spacer = document.createElement("div"); spacer.className = "detail-colspacer"; spacer.setAttribute("aria-hidden", "true"); grid.appendChild(spacer); }
  function fit() {
    if (!mq.matches) { card.style.gridRow = ""; spacer.style.height = "0px"; return; }
    spacer.style.height = "0px";

    card.style.gridRow = "2";
    var cardH = card.offsetHeight;
    var leftH = 0;
    Array.prototype.forEach.call(grid.children, function (el) {
      if (el === card || el === spacer || el.classList.contains("detail-back") || el.classList.contains("detail-hero")) return;
      var cs = getComputedStyle(el);
      if (cs.display === "none" || cs.position === "absolute") return;
      leftH += el.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    });

    var media = grid.querySelector(".detail-hero__media");
    if (media) { var mcs = getComputedStyle(media); leftH += media.offsetHeight + parseFloat(mcs.marginTop) + parseFloat(mcs.marginBottom); }

    var need = Math.max(0, Math.ceil(cardH - leftH) + 1);
    spacer.style.height = need + "px";

    var rows = getComputedStyle(grid).gridTemplateRows.split(" ").length;
    if (rows > 1) card.style.gridRow = "2 / span " + (rows - 1);
    else card.style.gridRow = "";
  }
  window.detailFitInfoSpan = fit;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fit);
  else fit();
  if (mq.addEventListener) mq.addEventListener("change", fit); else if (mq.addListener) mq.addListener(fit);

  var wasDesktop = mq.matches, resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var isDesktop = window.innerWidth >= 998;
      if (isDesktop !== wasDesktop) { wasDesktop = isDesktop; fit(); }
    }, 80);
  });
})();

(function () {

  var fab = document.querySelector(".fab-stack") || document.querySelector(".fab");
  if (!fab) return;
  var links = document.querySelectorAll(".section__more,.playnow__more,.coll__more,.promo-band--line,.promo-band__go");
  if (!links.length) return;

  var HIT_PAD = 12;
  var GAP = 12;

  var MAX_SHIFT = 60;
  var shift = 0;
  var ticking = false;

  function neededShift() {
    var f = fab.getBoundingClientRect();
    var moved = parseFloat((getComputedStyle(fab).translate || "").split(" ")[1]) || 0;
    var restTop = f.top - moved, restBottom = f.bottom - moved;
    var need = 0;
    for (var i = 0; i < links.length; i++) {
      var r = links[i].getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.right < f.left || r.left > f.right) continue;
      var top = r.top - HIT_PAD, bottom = r.bottom + HIT_PAD;
      if (bottom < restTop || top > restBottom) continue;
      need = Math.max(need, restBottom - top + GAP);
    }
    return need > MAX_SHIFT ? 0 : need;
  }

  function sync() {
    ticking = false;
    var need = neededShift();
    if (need === shift) return;

    shift = need;
    fab.style.translate = need ? "0 " + (-need) + "px" : "";
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(sync);
  }

  window.onScrollFrame(sync);
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", onScroll);
  sync();
})();

(function () {
  var btn = document.querySelector(".fab--event");
  var label = btn && btn.querySelector(".fab__label");
  if (!label) return;
  var last = 0;
  window.onScrollFrame(function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var y = Math.max(0, Math.min(window.pageYOffset, max));
    var top = y < 24;
    if (!top && Math.abs(y - last) < 8) return;
    var fold = !top && y > last;
    last = y;
    if (fold === btn.classList.contains("is-fold")) return;
    if (fold && label.scrollWidth) btn.style.setProperty("--fab-label", label.scrollWidth + "px");
    btn.classList.toggle("is-fold", fold);
  });
})();

(function () {
  if (document.body.classList.contains("detail-page")) return;
  if (!document.querySelector(".gnb")) return;
  var path = window.location.pathname;
  var isHome = /\/home\//.test(path) || /\/$/.test(path);
  var isPlayNow = /play-now\.html/.test(path);
  var ICON = {
    search: '<i class="ico ico--search" aria-hidden="true"></i>',
    visit: '<i class="ico ico--pin" aria-hidden="true"></i>'
  };
  var nav = document.createElement("nav");
  nav.className = "tabbar"; nav.setAttribute("aria-label", "하단 메뉴");

  var isArchive = /\/collection\//.test(path);

  function tabIcon(name) { return '<i class="ico ico--tab-' + name + '" aria-hidden="true"></i>'; }
  ICON.home = tabIcon("home"); ICON.play = tabIcon("now"); ICON.archive = tabIcon("all");
  nav.innerHTML =
    '<a class="tabbar__item' + (isHome ? " is-active" : "") + '" href="../home/index.html"' + (isHome ? ' aria-current="page"' : "") + '>' + ICON.home + '<span>홈</span></a>' +
    '<a class="tabbar__item' + (isPlayNow ? " is-active" : "") + '" href="../hub/play-now.html"' + (isPlayNow ? ' aria-current="page"' : "") + '>' + ICON.play + '<span>PLAY NOW</span></a>' +
    '<a class="tabbar__item' + (isArchive ? " is-active" : "") + '" href="../collection/collection.html?topic=experience"' + (isArchive ? ' aria-current="page"' : "") + '>' + ICON.archive + '<span>모아보기</span></a>';
  document.body.appendChild(nav);
  document.body.classList.add("has-tabbar");
  nav.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab-search],[data-tab-visit]");
    if (!t) return;
    if (t.hasAttribute("data-tab-search")) { var s = document.querySelector(".gnb__icon--search"); if (s) s.click(); return; }
    if (window.openVisitSheet) window.openVisitSheet(t);
  });
})();

(function () {
  var modal = null;
  function sourceLinks() {
    var panel = document.getElementById("visitInfoPanel");
    var links = panel ? panel.querySelectorAll("a[href]") : document.querySelectorAll(".footer__cols__region[href]");
    return Array.prototype.slice.call(links);
  }
  function build(links) {
    modal = window.wireCommonModal.el(
      '<div class="modal sheet-modal sheet-modal--auto visit-modal" hidden>' +
        '<div class="modal__dim" data-close></div>' +
        '<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="visitModalTitle">' +
          '<header class="modal__head"><h3 id="visitModalTitle">방문정보</h3><p>지역을 고르면 새 창으로 열려요</p><button class="modal__close" data-close aria-label="닫기"><i class="ico ico--close ico-svg" aria-hidden="true"></i></button></header>' +
          '<div class="modal__body"><ul class="visit-sheet"></ul></div>' +
        '</div>' +
      '</div>');
    var ul = modal.querySelector(".visit-sheet");
    links.forEach(function (a) {
      var li = document.createElement("li");
      var c = a.cloneNode(true);
      c.removeAttribute("class");
      li.appendChild(c);
      ul.appendChild(li);
    });
    document.body.appendChild(modal);
    window.wireCommonModal.wireCommonModalClose(modal);

    ul.addEventListener("click", function (e) {
      if (e.target.closest("a[href]")) window.wireCommonModal.closeModal(modal);
    });
  }
  window.openVisitSheet = function (trigger) {
    if (!window.wireCommonModal) return;
    if (!modal) {
      var links = sourceLinks();
      if (!links.length) return;
      build(links);
    }
    window.wireCommonModal.trapAndOpen(modal, trigger || null);
  };
})();

(function () {
  var right = document.querySelector(".gnb__right"), search = document.querySelector(".gnb__icon--search");
  if (!right || !search || !document.getElementById("visitInfoPanel")) return;
  var b = document.createElement("button");
  b.type = "button"; b.className = "gnb__icon gnb__icon--visit"; b.setAttribute("aria-label", "방문정보");
  b.innerHTML = '<i class="ico ico--pin ico-svg" aria-hidden="true"></i>';
  right.appendChild(b);
  b.addEventListener("click", function () { if (window.openVisitSheet) window.openVisitSheet(b); });
})();

(function () {
  var entry = document.querySelector(".search-entry"), gnb = document.getElementById("gnb");
  if (!entry || !gnb || !("IntersectionObserver" in window)) return;
  var root = document.documentElement;
  function top() { return Math.round(gnb.getBoundingClientRect().height); }
  var io = null;
  function watch() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (list) {
      root.classList.toggle("is-search-entry-on", list[list.length - 1].isIntersecting);
    }, { rootMargin: "-" + top() + "px 0px 0px 0px" });
    io.observe(entry);
  }
  watch();
  window.addEventListener("resize", watch);
})();

(function () {
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-scroll-visit]") : null;
    if (!a) return;
    var sec = document.getElementById("visitInfo");
    if (!sec) return;
    e.preventDefault();
    sec.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();

(function () {
  var KEY = "lp.ret";
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-return]") : null;
    if (!a) return;
    safe(function () { sessionStorage.setItem(KEY, JSON.stringify({ title: a.getAttribute("data-return"), url: location.pathname + location.search, to: a.pathname })); });
  }, true);
  var raw = safe(function () { return sessionStorage.getItem(KEY); });
  if (!raw) return;
  var r = safe(function () { return JSON.parse(raw); });
  var ref = null;
  try { ref = document.referrer ? new URL(document.referrer) : null; } catch (e) { ref = null; }
  var ok = r && ref && ref.origin === location.origin && location.pathname === r.to && (ref.pathname + ref.search) === r.url;
  if (!ok) { safe(function () { sessionStorage.removeItem(KEY); }); return; }
  var main = document.querySelector("main");
  if (!main) return;
  var wrap = document.createElement("div");
  wrap.className = "container return-wrap";
  var a = document.createElement("a");
  a.className = "return-chip";
  a.href = r.url;
  a.innerHTML = '<i class="ico ico--chevron-left ico-svg" aria-hidden="true"></i><span></span>';
  a.querySelector("span").textContent = r.title;
  a.setAttribute("aria-label", r.title + "(으)로 돌아가기");
  wrap.appendChild(a);
  main.insertBefore(wrap, main.firstChild);
})();

(function () {
  document.addEventListener("click", function (e) {
    var entry = e.target.closest ? e.target.closest("[data-search-entry]") : null;
    if (!entry) return;
    var searchBtn = document.querySelector(".gnb__icon--search");
    if (searchBtn) searchBtn.click();
  });
})();

(function () {
  var track = document.querySelector(".sub-banners");
  if (!track || !window.matchMedia || !window.animateScroll) return;
  var dots = document.querySelector(".band-dots");
  var mq = window.matchMedia("(max-width:997px)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var MS = 5000, timer = 0, settle = 0, hold = false, seen = true, count = 0;
  var down = false, dragged = false, x0 = 0, dx = 0, from = 0, base = 0;
  var hovering = false, keyed = false, touched = false;
  function step() { var on = track.querySelectorAll(".promo-band:not([hidden])"); return count && on.length > 1 ? on[1].offsetLeft - on[0].offsetLeft : 0; }
  function index() { var w = step(); return w ? Math.round(track.scrollLeft / w) : 0; }
  function paint() {
    if (!dots || !count) return;
    var on = index() % count;
    for (var i = 0; i < dots.children.length; i++) dots.children[i].classList.toggle("is-on", i === on);
  }
  function rewind() { if (count && index() >= count) { track.scrollLeft = 0; paint(); } }
  function stop() { clearInterval(timer); timer = 0; }
  function play() {
    stop();
    if (!count || hold || down || !seen || reduce.matches) return;
    timer = setInterval(function () {
      if (document.hidden) return;
      rewind();
      window.animateScroll(track, (index() + 1) * step(), 300, null, rewind);
    }, MS);
  }
  function build() {
    stop();
    var clones = track.querySelectorAll("[data-clone]");
    for (var c = 0; c < clones.length; c++) track.removeChild(clones[c]);
    var items = Array.prototype.filter.call(track.children, function (el) { return !el.hidden; }), per = mq.matches ? 1 : 2;
    count = items.length > per ? items.length : 0;
    track.classList.toggle("is-slider", !!count);
    if (dots) dots.textContent = "";
    track.scrollLeft = 0;
    if (!count) return;
    items.slice(0, per).forEach(function (el) {
      var copy = el.cloneNode(true);
      copy.removeAttribute("id");
      copy.setAttribute("data-clone", "");
      copy.setAttribute("aria-hidden", "true");
      copy.setAttribute("tabindex", "-1");
      track.appendChild(copy);
    });
    if (dots) for (var i = 0; i < count; i++) dots.appendChild(document.createElement("i"));
    paint();
    play();
  }
  function pause() { hold = hovering || keyed || touched; if (hold) stop(); else play(); }
  track.addEventListener("scroll", function () {
    paint();
    clearTimeout(settle);
    if (!down && !track.classList.contains("is-animating")) settle = setTimeout(rewind, 160);
  }, { passive: true });
  function go(i) { window.animateScroll(track, i * step(), 300, null, rewind); }

  track.addEventListener("pointerdown", function (e) {
    dragged = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || !count) return;
    window.endAnim(track);
    rewind();
    down = true; x0 = e.clientX; dx = 0; from = base = index();
  });
  window.addEventListener("pointermove", function (e) {
    if (!down) return;
    dx = e.clientX - x0;
    if (!dragged) {
      if (Math.abs(dx) <= 4) return;
      dragged = true; stop(); track.classList.add("is-dragging");
    }
    base = from === 0 && dx > 0 ? count : from;
    track.scrollLeft = base * step() - dx;
  });
  function release() {
    if (!down) return;
    down = false;
    if (!dragged) return;
    go(base + (Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0));
    setTimeout(function () { track.classList.remove("is-dragging"); }, 0);
    play();
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  track.addEventListener("click", function (e) {
    if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
  }, true);
  track.addEventListener("dragstart", function (e) { e.preventDefault(); });
  if (dots) dots.addEventListener("click", function (e) {
    var i = Array.prototype.indexOf.call(dots.children, e.target);
    if (i > -1) { go(i); play(); }
  });
  track.addEventListener("touchstart", function () { touched = true; pause(); }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (t) { track.addEventListener(t, function () { touched = false; pause(); }, { passive: true }); });
  window.holdAutoplay(track, function (v) { hovering = v; pause(); }, function (v) { keyed = v; pause(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) play(); else stop(); }).observe(track);
  if (mq.addEventListener) mq.addEventListener("change", build);
  document.addEventListener("timedshow", build);
  build();
})();

(function () {
  var btn = document.querySelector("[data-scroll-top]");
  if (!btn) return;
  function sync() { var off = window.pageYOffset < window.innerHeight * 0.9; if (btn.hidden !== off) btn.hidden = off; }
  sync();
  window.onScrollFrame(sync);
  btn.addEventListener("click", function () {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
})();

(function () {
  var banner = document.querySelector(".hero__banner"), track = document.getElementById("heroTrack");
  if (!banner || !track || !window.ResizeObserver) return;
  var raf = 0;
  function fit() {
    if (getComputedStyle(banner).visibility === "hidden") return;
    var ts = Array.prototype.slice.call(banner.querySelectorAll(".hero__cap-title"));
    ts.forEach(function (t) { t.style.fontSize = ""; });
    ts.forEach(function (t) {
      if (!t.clientHeight) return;
      var base = parseFloat(getComputedStyle(t).fontSize), k = 1;
      while (t.scrollHeight > t.clientHeight + 1 && k > .845) { k -= .04; t.style.fontSize = (base * k).toFixed(1) + "px"; }
    });
  }
  function queue() { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); }
  new ResizeObserver(queue).observe(banner);
  new MutationObserver(queue).observe(track, { childList: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
})();

(function () {
  var SEL = ".card__title,.wson-item__title,.coll__row__t,.soon-list__title,.course__title,.cal-event__title,.detail-list h4,.detail-hero__title";
  var DOT = "\u00B7", RE = /(?:\S\s?)?\u00B7(?:\S(?=\s?\u00B7)\s?\u00B7)*\S?/g;
  function bind(el) {
    if (el.textContent.indexOf(DOT) < 0) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = walker.nextNode())) {
      if (n.nodeValue.indexOf(DOT) >= 0 && !(n.parentNode.classList && n.parentNode.classList.contains("nobr"))) list.push(n);
    }
    list.forEach(function (t) {
      var v = t.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      RE.lastIndex = 0;
      while ((m = RE.exec(v))) {
        if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
        var s = document.createElement("span"); s.className = "nobr"; s.textContent = m[0]; frag.appendChild(s);
        last = m.index + m[0].length;
      }
      if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    var up = root.closest(SEL);
    if (up) { bind(up); return; }
    var q = root.querySelectorAll(SEL);
    for (var i = 0; i < q.length; i++) bind(q[i]);
  }
  window.keepDotTogether = scan;
  scan(document.body);
  if (!window.MutationObserver) return;
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var a = ms[i].addedNodes;
      for (var j = 0; j < a.length; j++) {
        if (a[j].nodeType === 1) scan(a[j]);
        else if (a[j].nodeType === 3 && a[j].parentNode && a[j].nodeValue.indexOf(DOT) >= 0) scan(a[j].parentNode);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
