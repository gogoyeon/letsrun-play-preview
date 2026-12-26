
(function () {
  "use strict";
  var DAY = 24 * 60 * 60 * 1000, KST = 9 * 60 * 60 * 1000;
  function today() { return new Date(Date.now() + KST).toISOString().slice(0, 10); }
  function apply() {
    var d = today();
    var rm = document.querySelectorAll("[data-remove-from]");
    for (var r = 0; r < rm.length; r++) {
      var rf = rm[r].getAttribute("data-remove-from");
      if (rf && d >= rf && rm[r].parentNode) rm[r].parentNode.removeChild(rm[r]);
    }
    var els = document.querySelectorAll("[data-show-from],[data-show-until]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i], from = el.getAttribute("data-show-from"), until = el.getAttribute("data-show-until");
      var on = (!from || d >= from) && (!until || d <= until);
      el.hidden = !on;
      el.style.display = on ? "" : "none";
    }
    document.dispatchEvent(new Event("timedshow"));
  }
  function schedule() {

    var left = DAY - ((Date.now() + KST) % DAY) + 1000;
    setTimeout(function () { apply(); schedule(); }, Math.min(left, 2147483647));
  }
  apply();
  schedule();
})();
