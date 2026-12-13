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

  // the hero: the map lands, the lenses rise, then each lens takes its turn on top
  var stage = document.getElementById("stage");
  if (stage) {
    var lenses = [].slice.call(stage.querySelectorAll(".lens")).reverse(); // top first: work owner, manager, warehouse, employee
    var cur = -1, timer = null, flat = false, hovering = false, visible = true;
    var show = function (i) {
      cur = i;
      lenses.forEach(function (l, k) { l.classList.toggle("on", k === i); });
      stage.classList.add("live");
    };
    var tick = function () { if (!flat && !hovering && visible) show((cur + 1) % lenses.length); };
    var start = function () { if (!reduce && !timer) timer = setInterval(tick, 2600); };
    setTimeout(function () { stage.classList.add("up"); }, reduce ? 0 : 400);
    setTimeout(function () { if (!reduce) { show(0); start(); } }, 2200);
    lenses.forEach(function (l, k) {
      var tag = l.querySelector("span");
      tag.addEventListener("mouseenter", function () { hovering = true; show(k); });
      tag.addEventListener("mouseleave", function () { hovering = false; });
      tag.addEventListener("click", function () { show(k); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; stage.classList.toggle("paused", !visible); }).observe(stage);
    }
    [].forEach.call(stage.querySelectorAll(".stage-toggle button"), function (b) {
      b.addEventListener("click", function () {
        flat = b.dataset.v === "flat";
        stage.classList.toggle("flat", flat);
        if (flat) { lenses.forEach(function (l) { l.classList.remove("on"); }); stage.classList.remove("live"); } else { show(0); }
        [].forEach.call(stage.querySelectorAll(".stage-toggle button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });
  }

  // the isometric hero: one plant, four people; each person takes a turn
  var hub = document.getElementById("hub");
  if (hub) {
    var keys = ["wo", "ma", "wh", "em"], hcur = -1, htimer = null, hhover = false, hvis = true;
    var hshow = function (i) {
      hcur = i;
      keys.forEach(function (k, j) {
        [].forEach.call(hub.querySelectorAll('[data-k="' + k + '"]'), function (el) { el.classList.toggle("on", j === i); });
      });
    };
    setTimeout(function () { hub.classList.add("up"); }, reduce ? 0 : 250);
    setTimeout(function () { hshow(0); if (!reduce) htimer = setInterval(function () { if (!hhover && hvis) hshow((hcur + 1) % keys.length); }, 2600); }, reduce ? 0 : 1600);
    [].forEach.call(hub.querySelectorAll(".st, .hub-legend li"), function (el) {
      var i = keys.indexOf(el.getAttribute("data-k"));
      el.addEventListener("mouseenter", function () { hhover = true; hshow(i); });
      el.addEventListener("mouseleave", function () { hhover = false; });
      el.addEventListener("click", function () { hshow(i); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { hvis = es[0].isIntersecting; hub.classList.toggle("paused", !hvis); }).observe(hub);
    }
  }

  // the constraints board: a tile and its line light up together
  var board = document.getElementById("board");
  if (board) {
    var bset = function (i) {
      [].forEach.call(board.querySelectorAll(".bt, .board-legend li"), function (el) { el.classList.toggle("on", el.getAttribute("data-i") === String(i)); });
    };
    [].forEach.call(board.querySelectorAll(".bt, .board-legend li"), function (el) {
      el.addEventListener("mouseenter", function () { bset(el.getAttribute("data-i")); });
      el.addEventListener("mouseleave", function () { bset(-1); });
    });
  }
})();
