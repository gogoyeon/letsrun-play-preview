
(function () {
  var bar = document.querySelector(".notice[data-countdown]");
  if (!bar) return;
  var textEl = bar.querySelector(".notice__text");
  if (!textEl) return;
  var title = bar.getAttribute("data-countdown-title") || "";
  var start = bar.getAttribute("data-countdown-start");
  var end = bar.getAttribute("data-countdown-end") || start;
  var label = bar.getAttribute("data-countdown-label") || "";
  var ddayLabel = bar.getAttribute("data-countdown-dday-label") || "";
  var ddayText = bar.getAttribute("data-countdown-dday") || "";
  if (!start) return;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function kstToday() { return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10); }
  function dayNum(str) { var p = str.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }

  function render() {
    var today = kstToday();
    if (today > end) { bar.hidden = true; return false; }
    var sep = ' <span class="notice__sep" aria-hidden="true">|</span> ';
    var parts = ["<strong>" + esc(title) + "</strong>"];
    if (today < start) {
      var n = dayNum(start) - dayNum(today);
      parts.push((label ? esc(label) + " " : "") + "<strong>D-" + n + "</strong>");
    } else {
      parts.push((ddayLabel ? esc(ddayLabel) + " " : "") + "<strong>D-DAY</strong>");
      if (ddayText) parts.push(esc(ddayText));
    }
    textEl.innerHTML = parts.map(function (t) { return '<span class="notice__seg">' + t + "</span>"; }).join(sep);
    return true;
  }

  if (!render()) return;
  var timer = setInterval(function () { if (!render()) clearInterval(timer); }, 60000);
})();
