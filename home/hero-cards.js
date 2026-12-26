
(function () {
  var root = document.documentElement;
  if (root.getAttribute("data-hero-pc") !== "cards") return;
  var banner = document.getElementById("heroBanner"), hero = banner && banner.parentNode;
  if (!banner || !hero) return;

  var box = null, cards = [], n = 0, cur = -1;
  var center = root.getAttribute("data-hero-cards") === "center";

  function realSlides() {
    return Array.prototype.slice.call(banner.querySelectorAll(".hero__slide[data-hero-i]"))
      .filter(function (el) { return el.getAttribute("aria-hidden") !== "true"; })
      .sort(function (a, b) { return a.getAttribute("data-hero-i") - b.getAttribute("data-hero-i"); });
  }
  function pad(v) { return (v < 10 ? "0" : "") + v; }
  function attr(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }

  function rest(p) { if (center) return p <= 1 ? String(p) : (p === n - 1 ? "-1" : "off"); return p <= 2 ? String(p) : (p === n - 1 ? "-1" : "off"); }
  function shown(s) { return s === "0" || s === "1" || (center ? s === "-1" : s === "2"); }
  function place(c, s, jump) {
    if (c.getAttribute("data-p") === s) return;
    if (jump) c.classList.add("is-jump");
    c.setAttribute("data-p", s);
    if (jump) { void c.offsetWidth; c.classList.remove("is-jump"); }
  }

  function prime(c, p) {
    var near = p <= 4 || p === n - 1;
    Array.prototype.forEach.call(c.querySelectorAll("img[data-src]"), function (img) {
      if (center ? (near && img.className.indexOf("--pc") > -1) : (near && (img.className.indexOf("--m") > -1 || p <= 2 || p === n - 1))) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
    });
  }

  function paint(i) {
    if (i === cur || i < 0 || i >= n) return;
    var prev = cur, d = prev < 0 ? 0 : ((i - prev) % n + n) % n;
    var dir = d === 1 ? 1 : (d === n - 1 ? -1 : 0);
    var slide = dir !== 0 && n >= 4;

    if (prev >= 0) cards.forEach(function (c, j) { var s = c.getAttribute("data-p"); if (s === "3" || (center && (s === "2" || s === "-2"))) place(c, rest(((j - prev) % n + n) % n), true); });
    cur = i;
    cards.forEach(function (c, j) {
      var p = ((j - i) % n + n) % n, to = rest(p), from = c.getAttribute("data-p");
      prime(c, p);
      if (!slide) { place(c, to, true); }
      else if (center) {
        if (dir > 0 && to === "1" && from !== "0") place(c, "2", true);
        if (dir < 0 && to === "-1" && from !== "0") place(c, "-2", true);
        if (dir > 0 && from === "-1") to = "-2";
        if (dir < 0 && from === "1") to = "2";
        place(c, to, !(shown(to) || shown(c.getAttribute("data-p"))));
      }
      else {
        if (dir > 0 && to === "2" && from !== "3") place(c, "3", true);
        if (dir < 0 && to === "0" && from !== "-1") place(c, "-1", true);
        if (dir < 0 && from === "2") to = "3";
        place(c, to, !(shown(to) || shown(c.getAttribute("data-p"))));
      }
      var on = center ? p === 0 : shown(rest(p));
      c.setAttribute("aria-hidden", on ? "false" : "true");
      c.tabIndex = on ? 0 : -1;
      c.classList.toggle("is-lead", p === 0);
    });
    box.querySelector(".hero-cards__num").innerHTML = "<b>" + pad(i + 1) + "</b> / " + pad(n);
    box.querySelector(".hero-cards__bar i").style.transform = "scaleX(" + ((i + 1) / n) + ")";
  }

  function sync() {
    var a = banner.querySelector(".hero__slide.is-active[data-hero-i]");
    if (a) paint(Number(a.getAttribute("data-hero-i")));
  }
  function step(d) { var b = banner.querySelector('[data-hero-step="' + d + '"]'); if (b) b.click(); }
  function syncPause() {
    var src = document.getElementById("heroPause"), dst = box && box.querySelector(".hero-cards__pause");
    if (!src || !dst) return;
    var ico = src.querySelector(".ico-svg");
    dst.setAttribute("aria-label", src.getAttribute("aria-label") || "");
    if (ico) dst.querySelector("i").className = ico.className;
  }

  function build() {
    var s = realSlides();
    if (box || s.length < 3) return s.length > 0 && s.length < 3 ? (root.removeAttribute("data-hero-pc"), true) : !!box;
    n = s.length;
    box = document.createElement("div");
    box.className = "hero-cards" + (n < 4 ? " is-few" : "");
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "주요 배너");
    var h = '<div class="hero-cards__view">';
    s.forEach(function (el) {
      var img = el.querySelector(".hero__media img"), pc = img ? img.getAttribute("src") : "", m = el.getAttribute("data-mobile-img") || pc;
      var pcPos = img && pc === m ? img.style.getPropertyValue("--hero-pos-pc") : "";
      var t = el.querySelector(".hero__cap-title"), info = el.querySelector(".hero__cap-info");
      var badges = Array.prototype.map.call(el.querySelectorAll(".card-region-badge"), function (b) { return "<b>" + b.textContent + "</b>"; }).join("");
      var ext = el.getAttribute("target") ? ' target="' + attr(el.getAttribute("target")) + '" rel="' + attr(el.getAttribute("rel") || "noopener") + '"' : "";
      h += '<a class="hero-cards__card" data-p="off" href="' + attr(el.getAttribute("href")) + '"' + ext + ' draggable="false" aria-label="' + attr(el.getAttribute("aria-label")) + '" data-content-id="' + attr(el.getAttribute("data-content-id")) + '">' +
             '<img class="hero-cards__img hero-cards__img--m" data-src="' + attr(m) + '" alt="" decoding="async" draggable="false">' +
             '<img class="hero-cards__img hero-cards__img--pc" data-src="' + attr(pc) + '"' + (pcPos ? ' style="--hero-pos-pc:' + attr(pcPos) + '"' : "") + ' alt="" decoding="async" draggable="false">' +
             '<span class="hero-cards__cap">' +
               (badges ? '<span class="hero-cards__badges">' + badges + '</span>' : "") +
               (t ? '<strong class="hero-cards__title">' + t.innerHTML + '</strong>' : "") +
               (info ? '<span class="hero-cards__info">' + info.textContent + '</span>' : "") +
             '</span>' +
           '</a>';
    });

    h +=   '<div class="hero-cards__ui">' +
             '<span class="hero-cards__bar" aria-hidden="true"><i></i></span>' +
             '<span class="hero-cards__num"></span>' +
             '<button class="hero-cards__btn hero-cards__pause" type="button" aria-label="자동 재생 일시정지"><i class="ico ico--pause ico-svg" aria-hidden="true"></i></button>' +
           '</div>' +
         '</div>' +
         '<button class="hero-cards__btn rail__arrow rail__arrow--prev" type="button" data-d="-1" aria-label="이전 배너"><i class="ico ico--chevron-left" aria-hidden="true"></i></button>' +
         '<button class="hero-cards__btn rail__arrow rail__arrow--next" type="button" data-d="1" aria-label="다음 배너"><i class="ico ico--chevron-right" aria-hidden="true"></i></button>';
    box.innerHTML = h;
    hero.insertBefore(box, banner);
    cards = Array.prototype.slice.call(box.querySelectorAll(".hero-cards__card"));

    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".hero-cards__btn") : null;
      if (!b) return;
      if (b.hasAttribute("data-d")) step(Number(b.getAttribute("data-d")));
      else { var p = document.getElementById("heroPause"); if (p) p.click(); syncPause(); }
    });

    var view = box.querySelector(".hero-cards__view"), x0 = null, dragged = false;
    view.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button !== 0) return; x0 = e.clientX; dragged = false; });
    window.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 48) { dragged = true; step(dx < 0 ? 1 : -1); }
    });
    view.addEventListener("click", function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
      if (!center) return;
      var c = e.target.closest ? e.target.closest(".hero-cards__card") : null, s = c && c.getAttribute("data-p");
      if (s === "1" || s === "-1") { e.preventDefault(); e.stopPropagation(); step(Number(s)); }
    }, true);
    view.addEventListener("dragstart", function (e) { e.preventDefault(); });

    new MutationObserver(function () { sync(); syncPause(); }).observe(banner, { subtree: true, attributes: true, attributeFilter: ["class", "aria-label"] });
    sync();
    if (cur < 0) paint(0);
    syncPause();
    return true;
  }

  if (!build()) {
    var tries = 0, iv = setInterval(function () { if (build() || ++tries > 80) clearInterval(iv); }, 50);
  }
})();
