
(function () {
  if ((!/\/home\//.test(location.pathname) || (window.matchMedia && window.matchMedia("(min-width:998px)").matches)) && document.readyState === "loading") {
    var root = document.documentElement, shown = false;
    var show = function () { if (shown) return; shown = true; root.classList.remove("is-booting"); };
    root.classList.add("is-booting");
    document.addEventListener("DOMContentLoaded", show);
    setTimeout(show, 3000);
  }
  var me = document.currentScript, base = me && me.src ? me.src.replace(/icons-local\.js.*$/, "") : "../common/";
  if (location.protocol === "file:") {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = base + "icons-local.css";
    document.head.appendChild(link);
    return;
  }
  var names = ["search"];
  if (window.matchMedia && window.matchMedia("(max-width:997px)").matches) {
    names.push("pin");
    if (!/\/detail\//.test(location.pathname)) names.push("tab-home", "tab-now", "tab-all");
  }
  names.forEach(function (name) {
    var pre = document.createElement("link");
    pre.rel = "preload";
    pre.as = "image";
    pre.href = base + "../assets/icons/" + name + ".svg";
    pre.crossOrigin = "anonymous";
    pre.setAttribute("fetchpriority", "high");
    document.head.appendChild(pre);
  });
})();
