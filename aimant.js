(function() {
  var style = document.createElement("style");
  style.textContent = `
    button, .track, .tab, .mag-btn, .play-big, .dot {
      position: relative;
      overflow: hidden;
      transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, background 0.18s ease !important;
      transform-style: flat;
      will-change: transform;
    }
    button::after, .track::after, .tab::after, .mag-btn::after, .play-big::after {
      content: "";
      position: absolute;
      top: -20%;
      left: 130%;
      width: 55%;
      height: 140%;
      background: linear-gradient(
        105deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.55) 50%,
        rgba(255, 255, 255, 0) 100%
      );
      transform: skewX(-22deg);
      pointer-events: none;
    }
    button.sheen-run::after, .track.sheen-run::after, .tab.sheen-run::after, .mag-btn.sheen-run::after, .play-big.sheen-run::after {
      animation: refletDroiteGauche 1.05s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
    }
    @keyframes refletDroiteGauche {
      0% { left: 135%; opacity: 0.9; }
      100% { left: -85%; opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  var cibleActuelle = null;

  function resetBouton(el) {
    if (!el) return;
    el.style.transform = "";
    el.style.boxShadow = "";
  }

  function lancerBrillance(btn) {
    if (!btn || e.buttons !== 0) return;
    btn.classList.remove("sheen-run");
    void btn.offsetWidth;
    btn.classList.add("sheen-run");
  }

  document.addEventListener("mousemove", function(e) {
    var btn = e.target.closest("button, .track, .tab, .mag-btn, .play-big, .dot");
    if (cibleActuelle !== btn) {
      resetBouton(cibleActuelle);
      cibleActuelle = btn;
      lancerBrillance(btn);
    }
    if (!btn || e.buttons !== 0) return;

    var r = btn.getBoundingClientRect();
    var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    var ny = ((e.clientY - r.top) / r.height) * 2 - 1;

    var estPiste = btn.classList.contains("track");
    var forceMove = estPiste ? 3.5 : 5.5;
    var forceTilt = estPiste ? 7 : 18;

    var tx = nx * forceMove;
    var ty = ny * forceMove;
    var rx = -ny * forceTilt;
    var ry = nx * forceTilt;
    var scale = estPiste ? 1.015 : 1.07;

    btn.style.transform = "perspective(420px) translate3d(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px, 0) rotateX(" + rx.toFixed(1) + "deg) rotateY(" + ry.toFixed(1) + "deg) scale(" + scale + ")";
    btn.style.boxShadow = (-nx * 6).toFixed(1) + "px " + (-ny * 6).toFixed(1) + "px 18px rgba(56, 189, 248, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.35)";
  });

  document.addEventListener("mouseleave", function() {
    resetBouton(cibleActuelle);
    cibleActuelle = null;
  });
})();


