

window.PICK_FEATURED_DATA = [
  { contentId: "rookie-zone", featured: true, order: 1 },
  { contentId: "sled-hill", featured: true, order: 2 },
  { contentId: "forest-trail", featured: true, order: 3 },
  { contentId: "park-golf", featured: true, order: 4 },
  { contentId: "derby-land", featured: true, order: 5 },
  { contentId: "reckless-memorial", featured: true, order: 6 },
  { contentId: "mall-friends-store", featured: true, order: 7 },
  { contentId: "nol-lounge-plus", featured: true, order: 8 }
];

function resolvePickCards(curationList) {
  var all = typeof window.getSearchableContent === "function"
    ? window.getSearchableContent() : (window.CONTENT_DATA || []);
  return (curationList || [])
    .filter(function (c) { return c.featured; })
    .map(function (c) {
      var content = all.filter(function (d) { return d.contentId === c.contentId; })[0];
      if (!content) return null;
      content = Object.create(content);
      content.order = c.order;
      return content;
    })
    .filter(Boolean)
    .sort(function (a, b) { return a.order - b.order; });
}

window.renderPickCards = function (railId) {
  var rail = document.getElementById(railId);
  var track = rail && rail.querySelector(".rail__track");
  if (!track) return;
  var curated = resolvePickCards(window.PICK_FEATURED_DATA);
  var seen = {};
  curated.forEach(function (c) { seen[c.contentId] = true; });
  var all = typeof window.getSearchableContent === "function"
    ? window.getSearchableContent() : (window.CONTENT_DATA || []);
  var rest = all.filter(function (c) { return c.published !== false && !seen[c.contentId]; });
  track.innerHTML = curated.concat(rest).map(window.contentCardHTML).join("");
};
