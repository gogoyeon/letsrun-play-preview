
(function () {
  if (location.protocol !== "file:") return;
  var me = document.currentScript, link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = (me && me.src ? me.src.replace(/icons-local\.js.*$/, "") : "../common/") + "icons-local.css";
  document.head.appendChild(link);
})();
