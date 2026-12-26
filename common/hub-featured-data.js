
window.EXPERIENCE_HERO_DATA = [

  { contentId: "pony-experience", featured: true, order: 1, heroImage: "../assets/img/content/pony-experience/pony-experience-cover.jpg", meta: "어린이 체험 · 현장 예매" },
  { contentId: "secret-way-tour", featured: true, order: 2, heroImage: "../assets/img/content/secret-way-tour/secret-way-tour-cover.jpg", meta: "투어 · 사전 예약" },
  { contentId: "ranch-tractor-tour", featured: true, order: 3, heroImage: "../assets/img/content/ranch-tractor-tour/ranch-tractor-tour-cover.jpg", meta: "투어 · 사전 예약" }
];

window.PLACES_HERO_DATA = [
  { contentId: "nol-lounge", featured: true, order: 1, heroImage: "../assets/img/content/nol-lounge/nol-lounge-cover.jpg", meta: "토·일 (금요일 전 연령)" },
  { contentId: "slow-pony-cafe", featured: true, order: 2, heroImage: "../assets/img/content/slow-pony-cafe/slow-pony-cafe-cover.jpg", meta: "금~일 10:00–17:00"  },

  { contentId: "pony-forest-busan", featured: true, order: 3, heroImage: "../assets/img/content/pony-forest-busan/pony-forest-busan-cover.jpg", meta: "9월 시범운영" },
  { contentId: "pony-forest-jeju", featured: true, order: 4, heroImage: "../assets/img/content/pony-forest-jeju/pony-forest-jeju-gallery-06.jpg", meta: "토·일 11:00–16:00" },
  { contentId: "pony-experience", featured: true, order: 5, heroImage: "../assets/img/content/pony-experience/pony-experience-cover.jpg", meta: "수~일 10:00~18:00" },
  { contentId: "horse-museum", featured: true, order: 6, heroImage: "../assets/img/content/horse-museum/horse-museum-cover.jpg", meta: "수~일 10:00–17:30" },
  { contentId: "nol-lounge-plus", featured: true, order: 7, heroImage: "../assets/img/content/nol-lounge-plus/nol-lounge-plus-cover.jpg", meta: "토·일 (금요일 전 연령)" }
];

function resolveHubHeroSlides(curationList) {
  return (curationList || [])
    .filter(function (c) { return c.featured; })
    .map(function (c) {
      var content = (window.CONTENT_DATA || []).filter(function (d) { return d.contentId === c.contentId; })[0];
      if (!content || !content.published) return null;
      return {
        contentId: content.contentId,
        title: content.title, region: content.region, category: content.category,
        facilityType: content.facilityType, detailUrl: content.detailUrl,
        shortDescription: content.shortDescription, hoursSummary: content.hoursSummary,
        theme: content.theme,
        heroImage: c.heroImage, meta: c.meta, order: c.order
      };
    })
    .filter(Boolean)
    .sort(function (a, b) { return a.order - b.order; });
}

function hubHeroSlideHTML(item) {

  var badge = item.facilityType
    ? '<span class="tag tag--type">' + item.facilityType + '</span>'
    : '<span class="tag tag--cat ' + window.categoryBadgeClass(item.category) + '">' + item.category + '</span>';
  var typeAttr = item.facilityType ? ' data-type="' + item.facilityType + '"' : '';
  return (
    '<a class="nav-hero__slide" href="' + item.detailUrl + '"' + typeAttr + ' aria-label="' + item.title + ', ' + item.region + ', ' + item.meta + '">' +
      '<img src="' + item.heroImage + '" alt="">' +
      badge +
      '<div class="nav-hero__body">' +
        '<p class="nav-hero__title">' + item.title + '</p>' +
        '<p class="nav-hero__meta">' + item.region + ' · ' + item.meta + '</p>' +
      '</div>' +
    '</a>'
  );
}

window.renderHubHero = function (trackId, curationList) {
  var track = document.getElementById(trackId);
  if (!track) return;
  track.innerHTML = resolveHubHeroSlides(curationList).map(hubHeroSlideHTML).join("");
};

function hubFeaturedCardHTML(item) {
  return window.cardHTML({
    size: "wide",
    href: item.detailUrl,
    attrs: ' data-region="' + (window.regionIdOf ? window.regionIdOf(item.region) : item.region) + '"' +
      (item.facilityType ? ' data-type="' + item.facilityType + '"' : "") +
      (item.theme && item.theme.length ? ' data-theme="' + item.theme.join(" ") + '"' : ""),
    image: item.heroImage,
    region: item.region,
    kind: window.cardKind(item),
    title: item.title,
    desc: item.shortDescription,
    meta: item.hoursSummary || ""
  });
}

window.renderHubFeaturedCards = function (railId, curationList) {
  var rail = document.getElementById(railId);
  var track = rail && rail.querySelector(".rail__track");
  if (!track) return;
  track.innerHTML = resolveHubHeroSlides(curationList).map(hubFeaturedCardHTML).join("");
};
