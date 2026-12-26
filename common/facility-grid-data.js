

window.FACILITY_GRID_DATA = [
  { contentId: "horse-museum", order: 1 },
  { contentId: "rookie-zone", order: 2 },
  { contentId: "nol-lounge", order: 3 },
  { contentId: "slow-pony-cafe", order: 4 },
  { contentId: "mall-friends-store", order: 5 },
  { contentId: "forest-trail", order: 6 },
  { contentId: "park-golf", order: 7 },
  { contentId: "ranch-olle-trail", order: 8 },

  { contentId: "derby-land", order: 9 },
  { contentId: "horse-island", order: 10 },
  { contentId: "pony-land", order: 11 },
  { contentId: "reckless-memorial", order: 12 },
  { contentId: "adventure-playground", order: 13 },
  { contentId: "magic-pony", order: 14 }
];

function resolveFacilityGrid(curationList) {
  return (curationList || [])
    .map(function (c) {
      var content = (window.CONTENT_DATA || []).filter(function (d) { return d.contentId === c.contentId; })[0];
      if (!content || !content.published) return null;

      var item = Object.create(content);
      item.order = c.order;
      return item;
    })
    .filter(Boolean)
    .sort(function (a, b) { return a.order - b.order; });
}

window.renderFacilityGrid = function (railId) {
  var rail = document.getElementById(railId);
  if (!rail) return;
  rail.innerHTML = resolveFacilityGrid(window.FACILITY_GRID_DATA).map(window.contentCardHTML).join("");
};
