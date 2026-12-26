
(function () {
  "use strict";
  var T = window.lpToday; if (!T || !T.today) return;
  var board = document.getElementById("todayBoard");

  var inBanner = {};
  Array.prototype.forEach.call(document.querySelectorAll('.hero__slide[data-content-id]:not([aria-hidden="true"])'), function (s) { inBanner[s.getAttribute("data-content-id")] = true; });

  var pref = window.homeRegionPref;
  var setRegion = board && T.board ? T.board(board, { exclude: inBanner }) : null;
  if (setRegion) { setRegion(pref ? pref.current() : "all"); if (pref) pref.onChange(setRegion); }
  T.lazy();

  if (T.qr && board) setTimeout(function () { window.scrollTo({ top: board.getBoundingClientRect().top + window.pageYOffset - 64, behavior: "instant" }); }, 50);

  var mq = window.matchMedia("(min-width:998px)");
  function place() { document.body.classList.toggle("home-v7-desk", mq.matches); }
  place();
  if (mq.addEventListener) mq.addEventListener("change", place); else if (mq.addListener) mq.addListener(place);
})();
