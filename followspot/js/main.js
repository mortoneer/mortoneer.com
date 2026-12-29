/* Page chrome: reveal on scroll, current section in the nav. */
(function () {
  const items = S.$$('.reveal');
  if ('IntersectionObserver' in window && !S.reduce) {
    const io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (i) { io.observe(i); });
  } else items.forEach(function (i) { i.classList.add('in'); });

  const links = S.$$('nav.top a.l');
  const map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  const so = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && map[e.target.id]) { links.forEach(function (a) { a.classList.remove('cur'); }); map[e.target.id].classList.add('cur'); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(map).forEach(function (id) { const s = document.getElementById(id); if (s) so.observe(s); });
})();
