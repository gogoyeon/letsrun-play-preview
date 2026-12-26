
window.HOME_EXPERIENCE_DATA = [
  { contentId: "pony-experience", featured: true, order: 1 },
  { contentId: "secret-way-tour", featured: true, order: 2 },
  { contentId: "letsrun-tour", featured: true, order: 3 },
  { contentId: "pony-forest-busan", featured: true, order: 4 },
  { contentId: "pony-forest-jeju", featured: true, order: 5 },
  { contentId: "ranch-tractor-tour", featured: true, order: 6 },
  { contentId: "sled-hill", featured: true, order: 7 },
  { contentId: "derby-pass", featured: true, order: 8 }
];

window.resolveHomeExperienceCards = function (curationList) {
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
};
