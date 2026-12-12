/* Bazan · isometric case study: reveals, the lens stack, the safety bars. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, {threshold: .15, rootMargin: "0px 0px -6% 0px"});
  [].forEach.call(document.querySelectorAll("[data-r], .bars"), function (el) { io.observe(el); });

  // the live prototype: loads on demand, the tabs switch the lens
  var live = document.getElementById("live");
  if (live) {
    var base = "../prototypes/bazan/", src = "index.html?embed", frame = null;
    var load = function () {
      if (window.innerWidth < 640) { window.open(base + src.replace(/[?&]embed/, "").replace(/^([^?]*)&/, "$1?"), "_blank", "noopener"); return; }
      if (!frame) {
        frame = document.createElement("iframe");
        frame.title = "Bazan Operations Center, live prototype";
        live.appendChild(frame);
        var p = live.querySelector(".poster"); if (p) p.remove();
      }
      frame.src = base + src;
    };
    live.querySelector(".poster").addEventListener("click", load);
    // on desktop it loads by itself as you get near it; a shield keeps the page scrolling until you click in
    if (window.innerWidth >= 640 && "IntersectionObserver" in window) {
      var lo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { lo.disconnect(); load(); addShield(); } }, {rootMargin: "400px 0px"});
      lo.observe(live);
    }
    function addShield() {
      if (live.querySelector(".shield")) return;
      var s = document.createElement("button"); s.type = "button"; s.className = "shield";
      s.innerHTML = "<span>Click to use the prototype</span>";
      s.addEventListener("click", function () { s.remove(); });
      live.appendChild(s);
    }
    live.addEventListener("mouseleave", function () { if (frame) addShield(); });
    [].forEach.call(document.querySelectorAll(".lens-tabs button"), function (b) {
      b.addEventListener("click", function () {
        src = b.dataset.src;
        [].forEach.call(document.querySelectorAll(".lens-tabs button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (frame || window.innerWidth >= 640) load();
      });
    });
  }

  // the lenses rise once the page has loaded, and the toggle stacks or flattens them
  var stage = document.getElementById("stage");
  if (stage) {
    setTimeout(function () { stage.classList.add("up"); }, reduce ? 0 : 500);
    [].forEach.call(stage.querySelectorAll(".stage-toggle button"), function (b) {
      b.addEventListener("click", function () {
        var flat = b.dataset.v === "flat";
        stage.classList.toggle("flat", flat);
        [].forEach.call(stage.querySelectorAll(".stage-toggle button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });
  }
})();
