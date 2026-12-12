/* Node Editor · launch page: live product shots, the race chart, the view tabs, the hero tilt. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // live product shots: the real sandbox, scaled into a window and posed by script
  var SHOT_CSS = "#task,#toast,#helpPop,#narrow{display:none!important}";
  function scale(box) {
    var f = box.querySelector("iframe");
    box.style.setProperty("--s", box.clientWidth / 1600);
    return f;
  }
  function pose(box, view) {
    var f = box.querySelector("iframe"), d;
    try { d = f.contentDocument; } catch (e) { return; }
    if (!d || !d.getElementById("viewAnimator")) return;
    if (!d.getElementById("shotcss")) { var s = d.createElement("style"); s.id = "shotcss"; s.textContent = SHOT_CSS; d.head.appendChild(s); }
    var btn = d.getElementById(view === "programmer" ? "viewProgrammer" : "viewAnimator");
    if (btn && !btn.classList.contains("on")) btn.click();
    if (view !== "programmer" && !box.dataset.picked) {
      var n = d.querySelectorAll(".node");
      if (n[2]) {
        var w = f.contentWindow, r = n[2].getBoundingClientRect(), o = {bubbles: true, button: 0, clientX: r.left + 30, clientY: r.top + 20, pointerId: 1};
        n[2].dispatchEvent(new w.PointerEvent("pointerdown", o)); w.dispatchEvent(new w.PointerEvent("pointerup", o));
        box.dataset.picked = "1";
        if (box.dataset.shot === "hero") { var zi = d.getElementById("zoomIn"); if (zi) zi.click(); }
      }
    }
  }
  [].forEach.call(document.querySelectorAll(".l-live"), function (box) {
    var f = scale(box);
    var start = function () {
      var tries = 0;
      (function go() { pose(box, box.dataset.view || "animator"); if (++tries < 6) setTimeout(go, 400); })();
    };
    f.addEventListener("load", start);
    try { if (f.contentDocument && f.contentDocument.readyState === "complete" && f.contentDocument.getElementById("viewAnimator")) start(); } catch (e) {}
  });
  window.addEventListener("resize", function () { [].forEach.call(document.querySelectorAll(".l-live"), scale); });

  // the view tabs drive the product shot
  var product = document.getElementById("product");
  if (product) {
    product.dataset.view = "animator";
    var tabs = product.querySelectorAll(".l-tabs button"), live = product.querySelector(".l-live");
    [].forEach.call(tabs, function (t) {
      t.addEventListener("click", function () {
        var v = t.dataset.view;
        [].forEach.call(tabs, function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
        product.dataset.view = v; live.dataset.view = v; pose(live, v);
      });
    });
  }

  // reveal-driven pieces
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, {threshold: .35});
  [].forEach.call(document.querySelectorAll(".l-race"), function (el) { io.observe(el); });

  // the hero window lies back, then stands up as you scroll
  var tilt = document.querySelector(".l-tilt .l-win");
  if (tilt && !reduce) {
    var onScroll = function () {
      var r = tilt.getBoundingClientRect(), h = innerHeight;
      var p = Math.min(1, Math.max(0, (h - r.top) / (h * .9)));
      tilt.style.setProperty("--tilt", (16 * (1 - p)).toFixed(2) + "deg");
    };
    addEventListener("scroll", onScroll, {passive: true}); onScroll();
  }
})();
