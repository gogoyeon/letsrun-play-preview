
(function () {
  "use strict";
  var DATA = window.COURSE_DATA || [];

  function findCourse(id) {
    for (var i = 0; i < DATA.length; i++) { if (DATA[i].id === id) return DATA[i]; }
    return null;
  }

  function buildSpotsList(stops) {
    var ol = document.createElement("ol");
    ol.className = "modal__spots";
    stops.forEach(function (stop, idx) {
      var li = document.createElement("li");
      var num = document.createElement("em");
      num.textContent = String(idx + 1).padStart(2, "0");
      var wrap = document.createElement("div");
      var strong = document.createElement("strong");
      strong.textContent = stop.name;
      wrap.appendChild(strong);
      if (stop.desc) {
        var span = document.createElement("span");
        span.textContent = stop.desc;
        wrap.appendChild(span);
      }
      li.appendChild(num);
      li.appendChild(wrap);
      ol.appendChild(li);
    });
    return ol;
  }

  var FALLBACK_GRADIENTS = [
    ["#3c7a56", "#12261a"], ["#c14a28", "#4a1a0c"], ["#ae7126", "#3a2610"],
    ["#2e2e33", "#0e0e12"], ["#8a7a1e", "#2e2a0a"], ["#4a6e8a", "#1b2e3d"]
  ];
  function courseColors(course, i) {
    if (course.c1 && course.c2) return [course.c1, course.c2];
    return FALLBACK_GRADIENTS[i % FALLBACK_GRADIENTS.length];
  }
  var rail = document.getElementById("courseCardRail") || document.getElementById("courseRow");
  if (rail) {
    DATA.forEach(function (course, i) {
      var g = courseColors(course, i);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "course";
      btn.style.setProperty("--c1", g[0]);
      btn.style.setProperty("--c2", g[1]);
      btn.setAttribute("data-course-open", course.id);
      btn.setAttribute("aria-haspopup", "dialog");
      btn.innerHTML =
        '<span class="course__title">' + course.title + '</span>' +
        '<span class="course__meta">' + course.summary + '</span>';
      rail.appendChild(btn);
    });

    var railWrap = rail.closest("[data-rail]");
    if (railWrap && railWrap._updateArrows) railWrap._updateArrows();

    var modal = document.getElementById("coursePreviewModal");
    var modalHead = modal ? modal.querySelector(".modal__head") : null;
    var titleEl = document.getElementById("coursePreviewTitle");
    var summaryEl = document.getElementById("coursePreviewSummary");
    var countEl = document.getElementById("coursePreviewCount");
    var spotsHost = document.getElementById("coursePreviewSpots");
    var detailLink = document.getElementById("coursePreviewDetailLink");
    var lastTrigger = null;

    function openCourseModal(course, trigger) {
      if (!modal) return;
      lastTrigger = trigger || null;
      titleEl.textContent = course.title;

      var g = courseColors(course, DATA.indexOf(course));
      if (modalHead) modalHead.style.background = "linear-gradient(135deg," + g[0] + "," + g[1] + ")";
      summaryEl.textContent = course.summary;
      countEl.textContent = course.stops.length + "개 지점 · 전체 동선";
      spotsHost.innerHTML = "";
      spotsHost.appendChild(buildSpotsList(course.stops));
      detailLink.href = course.detailUrl;

      var shell = window.wireCommonModal;
      if (shell) { shell.trapAndOpen(modal, lastTrigger); return; }
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      var closeBtn = modal.querySelector(".modal__close");
      if (closeBtn) closeBtn.focus();
    }
    function closeCourseModal() {
      if (!modal || modal.hidden) return;
      var shell = window.wireCommonModal;
      if (shell) { shell.closeModal(modal); return; }
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }

    rail.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-course-open]");
      if (!btn) return;
      var course = findCourse(btn.getAttribute("data-course-open"));
      if (course) openCourseModal(course, btn);
    });
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target.hasAttribute("data-close") || e.target.closest("[data-close]")) closeCourseModal();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !modal.hidden) closeCourseModal();
      });
    }
  }

  var detailRoot = document.getElementById("courseDetailRoot");
  if (detailRoot) {
    var params = new URLSearchParams(window.location.search);
    var course = findCourse(params.get("course"));
    var emptyEl = document.getElementById("courseDetailEmpty");

    if (!course) {
      detailRoot.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
    } else {
      document.title = course.title + " · 렛츠런 PLAY";
      var titleNode = document.getElementById("courseDetailTitle");
      var summaryNode = document.getElementById("courseDetailSummary");
      var mediaNode = document.getElementById("courseDetailMedia");
      var crumbNode = document.getElementById("courseDetailCrumb");
      var spotsHostNode = document.getElementById("courseDetailSpots");
      if (titleNode) titleNode.textContent = course.title;
      if (summaryNode) summaryNode.textContent = course.summary;

      if (mediaNode) {
        var dg = courseColors(course, DATA.indexOf(course));
        mediaNode.style.background = "linear-gradient(135deg," + dg[0] + "," + dg[1] + ")";
      }
      if (crumbNode) crumbNode.textContent = course.title;
      if (spotsHostNode) {
        spotsHostNode.innerHTML = "";
        spotsHostNode.appendChild(buildSpotsList(course.stops));
      }
    }
  }
})();
