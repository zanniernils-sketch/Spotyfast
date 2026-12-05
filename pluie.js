(function() {
  var gouttes = Array.from({ length: 165 }, function() {
    return {
      x: Math.random(),
      y: Math.random(),
      impactY: 0.15 + Math.random() * 0.84,
      len: 12 + Math.random() * 20,
      spd: 0.008 + Math.random() * 0.013,
      op: 0.14 + Math.random() * 0.26,
      w: 0.8 + Math.random() * 0.8
    };
  });

  var eclaboussures = [];

  function dessinerPluie() {
    var rc = document.getElementById("rain-canvas");
    if (!rc) return;
    var W = rc.width = rc.clientWidth || 1060;
    var H = rc.height = rc.clientHeight || 660;
    var ctx = rc.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    var vc = document.getElementById("visu-canvas");
    var bhBox = null;
    if (vc && typeof modeVisu !== "undefined" && modeVisu === "bh") {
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
      g.y += g.spd * (1 + (typeof bass !== "undefined" ? bass * 0.7 : 0));
      g.x -= g.spd * 0.16;

      var px = g.x * W;
      var py = g.y * H;

      var dansBH = false;
      if (bhBox) {
        var nx = (px - bhBox.cx) / bhBox.rx;
        var ny = (py - bhBox.cy) / bhBox.ry;
        if ((nx * nx + ny * ny) < 1.0) dansBH = true;
      }

      // Impact de la goutte sur la surface de l'eau
      if (g.y >= g.impactY) {
        if (!dansBH && px > 10 && px < W - 10 && py > 10 && py < H - 10 && Math.random() < 0.166) {
          if (window.perturberEau) {
            window.perturberEau(px, py, W, H, 2, 58);
          }
          if (eclaboussures.length < 45) {
            eclaboussures.push({ x: px, y: py, r: 1.5, a: 0.45 });
          }
        }
        g.y = -0.05;
        g.x = Math.random() * 1.15;
        g.impactY = 0.12 + Math.random() * 0.86;
        continue;
      }

      if (dansBH) continue;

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

    // Petits anneaux d'impact visuels au point de contact des gouttes
    for (var k = eclaboussures.length - 1; k >= 0; k--) {
      var ep = eclaboussures[k];
      ep.r += 0.65;
      ep.a *= 0.91;
      if (ep.a < 0.03) { eclaboussures.splice(k, 1); continue; }
      ctx.strokeStyle = "rgba(186, 230, 253, " + ep.a + ")";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(ep.x, ep.y, ep.r * 1.6, ep.r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function _loopPluie() {
    if (!window._appEnArrierePlan) dessinerPluie();
    requestAnimationFrame(_loopPluie);
  }
  requestAnimationFrame(_loopPluie);
})();

