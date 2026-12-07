// Shared behaviour for IMEMA pages: reveal-on-scroll, header state, scroll indicator.

// Greek capitals: text shown in capitals (CSS uppercase) must drop the accent
// (τόνος), e.g. «Καρδιοχειρουργική» → ΚΑΡΔΙΟΧΕΙΡΟΥΡΓΙΚΗ. Browsers don't do this
// reliably, so on Greek pages we rewrite the text of uppercase-styled elements.
// An accented first vowel before ι/υ (e.g. «τσάι») gets a dialytika: ΤΣΑΪ.
(function () {
  if (!/^el\b/i.test(document.documentElement.lang)) return;
  function greekUpper(s) {
    s = s.replace(/([άέό])([ιυ])/g, function (m, a, b) { return a + (b === 'ι' ? 'ϊ' : 'ϋ'); });
    return s.normalize('NFD').replace(/́/g, '').normalize('NFC').toUpperCase();
  }
  var all = document.body.getElementsByTagName('*');
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    if (getComputedStyle(el).textTransform !== 'uppercase') continue;
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && /[Ͱ-Ͽἀ-῿]/.test(n.nodeValue)) n.nodeValue = greekUpper(n.nodeValue);
    }
  }
})();

(function () {
  // Reveal elements as they enter the viewport (fade + rise), like the original site.
  var els = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function (el) { el.style.opacity = '0'; el.style.transform = 'translateY(24px)'; el.style.transition = 'opacity .7s ease, transform .7s ease'; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.style.opacity = '1'; e.target.style.transform = 'none'; io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    els.forEach(function (el) { io.observe(el); });
  }

  // Home page header: transparent over the hero, solid once scrolled.
  var header = document.querySelector('header[data-solid-on-scroll]');
  if (header) {
    var solid = ['bg-background/85', 'backdrop-blur-md', 'border-b', 'border-border'];
    var update = function () {
      var on = window.scrollY > 40;
      solid.forEach(function (c) { header.classList.toggle(c, on); });
      header.classList.toggle('bg-transparent', !on);
    };
    addEventListener('scroll', update, { passive: true }); update();
  }

  // Scroll indicator line bobbing.
  var bob = document.querySelector('[data-bob]');
  if (bob) {
    var t = 0;
    (function loop() { t += 0.05; bob.style.transform = 'translateY(' + (Math.sin(t) * 6).toFixed(2) + 'px)'; requestAnimationFrame(loop); })();
  }
})();


// Hero parallax, as on the original site: as you scroll through the hero, the
// background zooms in (data-parallax-scale = extra scale at the end) and the
// text drifts up (data-parallax-y = pixels at the end).
(function () {
  var root = document.querySelector('[data-parallax-root]');
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var scaled = root.querySelectorAll('[data-parallax-scale]');
  var moved = root.querySelectorAll('[data-parallax-y]');
  var ticking = false;
  function update() {
    ticking = false;
    var p = Math.min(Math.max(window.scrollY / (root.offsetHeight || 1), 0), 1);
    scaled.forEach(function (el) { el.style.transform = p ? 'scale(' + (1 + parseFloat(el.dataset.parallaxScale) * p) + ')' : ''; });
    moved.forEach(function (el) { el.style.transform = p ? 'translateY(' + (parseFloat(el.dataset.parallaxY) * p) + 'px)' : ''; });
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();

// Map: load Google Maps only when the visitor asks for it (no Google requests or cookies before that).
document.querySelectorAll('[data-map] button[data-map-src]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = btn.getAttribute('data-map-src'); f.title = btn.getAttribute('data-map-title') || 'Map';
    f.className = 'h-full w-full border-0'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    btn.replaceWith(f);
  });
});

// Remember the language chosen with the EN / ΕΛ switch (stored only in this browser).
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[hreflang]');
  if (!a) return;
  try { localStorage.setItem('imema-lang', a.getAttribute('hreflang') === 'el' ? 'el' : 'en'); } catch (err) {}
});
