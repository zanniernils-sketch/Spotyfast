(function() {
  var gouttes = Array.from({ length: 170 }, function() {
    return {
      x: Math.random(),
      y: Math.random(),
      len: 12 + Math.random() * 22,
      spd: 0.008 + Math.random() * 0.014,
      op: 0.14 + Math.random() * 0.28,
      w: 0.8 + Math.random() * 0.9
    };
  });

  function dessinerPluie() {
    var rc = document.getElementById("rain-canvas");
    if (!rc) return;
    var W = rc.width = rc.clientWidth || 1060;
    var H = rc.height = rc.clientHeight || 660;
    var ctx = rc.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    // Recuperer la zone exacte du visualiseur / Trou Noir pour ne jamais dessiner dessus
    var vc = document.getElementById("visu-canvas");
    var bhBox = null;
    if (vc && modeVisu === "bh") {
      var vr = vc.getBoundingClientRect();
      var rr = rc.getBoundingClientRect();
      bhBox = {
        cx: (vr.left - rr.left) + vr.width * 0.5,
        cy: (vr.top - rr.top) + vr.height * 0.5,
        rx: Math.min(vr.width, vr.height) * 0.46,
        ry: Math.min(vr.width, vr.height) * 0.34
      };
    }

    ctx.lineCap = "round";
    for (var i = 0; i < gouttes.length; i++) {
      var g = gouttes[i];
      g.y += g.spd * (1 + (typeof bass !== "undefined" ? bass * 0.8 : 0));
      g.x -= g.spd * 0.16;
      if (g.y > 0.96) { if (window.perturberEau && Math.random() < 0.45) { window.perturberEau(g.x * W, g.y * H, W, H, 1, 24); } g.y = -0.05; g.x = Math.random() * 1.15; }
      if (g.x < -0.05) { g.x += 1.1; }

      var px = g.x * W;
      var py = g.y * H;

      // Exclure toute la zone du Trou Noir Gargantua et de son disque d'accretion
      if (bhBox) {
        var nx = (px - bhBox.cx) / bhBox.rx;
        var ny = (py - bhBox.cy) / bhBox.ry;
        if ((nx * nx + ny * ny) < 1.0) continue;
      }

      var grad = ctx.createLinearGradient(px, py, px + g.len * 0.16, py - g.len);
      grad.addColorStop(0, "rgba(186, 230, 253, " + g.op + ")");
      grad.addColorStop(1, "rgba(167, 139, 250, 0)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = g.w;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + g.len * 0.16, py - g.len);
      ctx.stroke();
    }
  }

  function _loopPluie(){ dessinerPluie(); requestAnimationFrame(_loopPluie); } requestAnimationFrame(_loopPluie);
})();


