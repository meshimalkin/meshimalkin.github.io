/* Bazan · isometric case study: reveals, the lens stack, the safety bars. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, {threshold: .15, rootMargin: "0px 0px -6% 0px"});
  [].forEach.call(document.querySelectorAll("[data-r], .bars"), function (el) { io.observe(el); });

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
