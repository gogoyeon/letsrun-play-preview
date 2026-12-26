
(function () {
  "use strict";
  var tabs = document.querySelector(".camp-tabs");
  if (!tabs) return;
  var root = document.documentElement;
  var gnb = document.querySelector(".gnb");
  var links = Array.prototype.slice.call(tabs.querySelectorAll('a[href^="#"]'));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var topPx = 0;

  function measure() {
    var t = gnb ? Math.round(gnb.getBoundingClientRect().height) : 0;
    var n = document.querySelector(".notice.detail-notice:not([hidden])");
    if (n && n.offsetHeight && getComputedStyle(n).position === "sticky") t = Math.round((parseFloat(getComputedStyle(n).top) || 0) + n.offsetHeight);
    topPx = t;
    root.style.setProperty("--camp-top", t + "px");
  }
  function mark() {
    var line = topPx + tabs.offsetHeight + 12, on = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) on = i; });
    links.forEach(function (a, i) {
      a.classList.toggle("is-selected", i === on);
      if (i === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  var ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; mark(); }); }
  function refresh() { measure(); mark(); }

  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);

  Array.prototype.forEach.call(document.querySelectorAll('.camp a[href^="#camp-"]'), function (a) {
    a.addEventListener("click", function (e) {
      var sec = document.getElementById(a.getAttribute("href").slice(1));
      if (!sec) return;
      e.preventDefault();
      sec.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });
  });

  var motion = document.querySelector(".camp-poster__motion");
  var saver = !!(navigator.connection && navigator.connection.saveData);
  if (motion && !calm && !saver && window.matchMedia) {
    var wide = window.matchMedia("(min-width:768px)");
    var play = function () { var p = motion.play(); if (p && p.catch) p.catch(function () {}); };
    var load = function () {
      motion.classList.remove("is-on");
      motion.src = motion.getAttribute(wide.matches ? "data-src-wide" : "data-src-narrow");
      play();
    };
    motion.addEventListener("playing", function () { motion.classList.add("is-on"); });
    if (document.readyState === "complete") load(); else window.addEventListener("load", load, { once: true });
    if (wide.addEventListener) wide.addEventListener("change", load);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        if (!motion.getAttribute("src")) return;
        if (es[0].isIntersecting) play(); else motion.pause();
      }).observe(motion);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", refresh);

  var notice = document.querySelector(".notice.detail-notice");
  if (notice && typeof MutationObserver === "function") new MutationObserver(function () { requestAnimationFrame(refresh); }).observe(notice, { attributes: true, attributeFilter: ["hidden", "class", "style"] });
  refresh();
})();
