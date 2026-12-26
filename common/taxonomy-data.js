
window.CATEGORY_DATA = [
  { catId: "행사", label: "행사", badgeClass: "tag--event", order: 1, active: true },

  { catId: "시즌", label: "시즌", badgeClass: "tag--season", order: 2, active: false },
  { catId: "체험", label: "체험", badgeClass: "tag--exp", order: 3, active: true },
  { catId: "시설", label: "시설", badgeClass: "tag--fac", order: 4, active: true }
];

window.REGION_DATA = [
  { regionId: "seoul", label: "서울", order: 1, active: true },
  { regionId: "busan", label: "부산경남", order: 2, active: true },
  { regionId: "jeju", label: "제주", order: 3, active: true },
  { regionId: "youngcheon", label: "영천", order: 4, active: true }
];

window.FACILITY_TYPE_DATA = [
  { typeId: "공간", label: "공간", order: 1, active: true },
  { typeId: "F&B", label: "F&B", order: 2, active: true },
  { typeId: "전시", label: "전시", order: 3, active: true },
  { typeId: "액티비티", label: "액티비티", order: 4, active: true }
];

function sortByOrder(a, b) { return a.order - b.order; }

window.activeCategories = function () {
  return window.CATEGORY_DATA.filter(function (c) { return c.active; }).sort(sortByOrder);
};
window.categoryBadgeClass = function (catId) {
  var found = window.CATEGORY_DATA.filter(function (c) { return c.catId === catId; })[0];
  return found ? found.badgeClass : "tag--event";
};

window.activeRegions = function () {
  return window.REGION_DATA.filter(function (r) { return r.active; }).sort(sortByOrder);
};
window.regionLabelOf = function (regionId) {
  var found = window.REGION_DATA.filter(function (r) { return r.regionId === regionId; })[0];
  return found ? found.label : regionId;
};

window.regionIdOf = function (label) {
  var found = window.REGION_DATA.filter(function (r) { return r.label === label; })[0];
  return found ? found.regionId : label;
};

window.activeFacilityTypes = function () {
  return window.FACILITY_TYPE_DATA.filter(function (t) { return t.active; }).sort(sortByOrder);
};

window.renderFilterOptions = function (panelId, items, idKey, attrName) {
  var panel = document.getElementById(panelId);
  if (!panel) return;
  var resetOpt = panel.querySelector('[data-' + attrName + '="all"]');
  var resetLi = resetOpt ? resetOpt.closest("li") : null;
  var generated = items.map(function (it) {
    return '<li><button class="chip-dd__opt" data-' + attrName + '="' + it[idKey] + '" role="option" aria-selected="false"><span class="chip-dd__box">✓</span>' + it.label + '</button></li>';
  }).join("");
  panel.innerHTML = (resetLi ? resetLi.outerHTML : "") + generated;
};

var STATUS_ON = { "진행중": "NOW", "진행 중": "NOW", "D-DAY": "D-DAY", "D-0": "D-DAY", "오늘": "D-DAY", "이번주": "이번주", "오늘 운영": "오늘 운영" };

var STATUS_ENDED = { "종료": "종료", "종료됨": "종료", "ended": "종료" };

window.statusLabelOf = function (status) {
  return STATUS_ON[status] || STATUS_ENDED[status] || status || "";
};

window.isStatusEnded = function (status) {
  return !!STATUS_ENDED[status];
};

window.isStatusOn = function (status) {
  return !!STATUS_ON[status];
};

window.statusBadgeHTML = function (status, extraClass) {
  if (!status) return "";
  var tone = window.isStatusOn(status) ? "badge--on" : window.isStatusEnded(status) || status === "휴장" || status === "미운영" ? "badge--ended" : "badge--muted";
  return '<span class="badge ' + tone
    + (extraClass ? " " + extraClass : "") + '">' + window.statusLabelOf(status) + '</span>';
};

window.statusRank = function (status) {
  if (status === "진행중" || status === "진행 중") return 0;
  if (STATUS_ON[status]) return 1;
  if (STATUS_ENDED[status]) return 3;
  return 2;
};
