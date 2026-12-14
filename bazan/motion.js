/* Bazan case · motion layer (14 Dec 2026). Adds scroll reveals, parallax and background motion to the existing page
   without touching its markup: it finds headings, pictures and small items and tags them. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;

  // background light + reading progress
  var bg = document.createElement("div"); bg.className = "mo-bg"; bg.setAttribute("aria-hidden", "true");
  bg.innerHTML = '<i class="b1"></i><i class="b2"></i><i class="b3"></i><div class="grid"></div>';
  document.body.appendChild(bg);
  var bar = document.createElement("div"); bar.className = "mo-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  // one observer: anything tagged gets .mo-on when it comes into view
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("mo-on"); io.unobserve(e.target); } });
  }, { threshold: .18, rootMargin: "0px 0px -8% 0px" });
  var watch = function (el) { if (reduce) el.classList.add("mo-on"); else io.observe(el); };

  // headings: split into words (keeps <br>, <em> and other inline tags)
  $$("main h2, .sf h2").forEach(function (h) {
    if (h.dataset.mo) return; h.dataset.mo = 1; var wi = 0;
    var walk = function (node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement("span"); w.className = "mo-w";
            var inner = document.createElement("span"); inner.textContent = p; inner.style.setProperty("--wi", wi++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(h); watch(h);
  });

  // kicker numbers
  $$(".kick").forEach(function (k) { k.classList.add("mo"); watch(k); });

  // pictures: screenshots, renders, phone crops (not icons, not the live prototype)
  $$("main figure img, .iso-fig img, .shot img, .ph-crop img, .sf-iso img, .bv-iso img, .bz-img, main picture img").forEach(function (im, i) {
    if (im.closest("#live") || im.classList.contains("mo-img")) return;
    var crop = im.closest(".crop"); if (crop) { if (!crop.classList.contains("mo-img")) { crop.classList.add("mo-img"); watch(crop); } return; }   // cropped screenshots: animate the frame, never the positioned picture inside
    im.classList.add("mo-img");
    var li = im.closest(".build li"); if (li) im.style.setProperty("--md", ([].indexOf.call(li.parentNode.children, li) * .15 + .25) + "s");
    watch(im);
  });

  // the look figure: callouts in order
  $$(".iso-fig").forEach(function (f) { $$(".lk", f).forEach(function (l, i) { l.style.setProperty("--li", i); }); watch(f); });

  // small things pop in order
  $$(".sw-row, .build, .avs, .lens-tabs").forEach(function (g) {
    [].slice.call(g.children).forEach(function (c, i) { if (c.matches(".sw, .bn, span, button, li")) { var t = c.matches("li") ? c.querySelector(".bn") : c; if (t) { t.classList.add("mo-pop"); t.style.setProperty("--pi", i); } } });
    watch(g);
  });

  // glints rising in the blue sections
  if (!reduce) $$("section.blue, .sf-final, .sf-red").forEach(function (s) {
    if (getComputedStyle(s).position === "static") s.style.position = "relative";
    var g = document.createElement("div"); g.className = "mo-glints"; g.setAttribute("aria-hidden", "true");
    var n = Math.max(16, Math.round(s.offsetHeight / 60));
    for (var i = 0; i < n; i++) {
      var d = document.createElement("i");
      d.style.cssText = "top:" + (10 + Math.random() * 90).toFixed(1) + "%;left:" + (Math.random() * 100).toFixed(1) + "%;--s:" + (3 + Math.random() * 5).toFixed(1) + "px;--t:" + (12 + Math.random() * 14).toFixed(1) + "s;--dl:-" + (Math.random() * 20).toFixed(1) + "s;--dx:" + (Math.random() * 80 - 40).toFixed(0) + "px;--o:" + (.25 + Math.random() * .45).toFixed(2);
      g.appendChild(d);
    }
    s.insertBefore(g, s.firstChild);
  });

  // parallax: the big pictures drift a little slower than the page
  var px = $$(".iso-fig > img, .sf-iso img, #stage").map(function (el) { el.classList.add("mo-px"); return { el: el, k: el.closest(".sf-iso") ? .1 : el.id === "stage" ? -.05 : .035 }; });
  var ticking = false;
  var onScroll = function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var max = Math.max(1, root.scrollHeight - innerHeight), sp = Math.min(1, Math.max(0, scrollY / max));
      root.style.setProperty("--sp", sp.toFixed(4));
      if (reduce) return;
      px.forEach(function (p) {
        var r = p.el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
        var c = (r.top + r.height / 2 - innerHeight / 2);
        p.el.style.setProperty("--py", (-c * p.k).toFixed(1) + "px");
      });
    });
  };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();
})();
