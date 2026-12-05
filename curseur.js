(function() {
  var cv = document.createElement("canvas");
  cv.id = "water-ripple-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;filter:blur(0.55px);opacity:0.86;";
  var shell = document.querySelector(".glass-shell");
  (shell || document.body).prepend(cv);

  // Grille haute resolution (320 x 200) pour des ondes d'une finesse photographique
  var COLS = 320;
  var ROWS = 200;
  var taille = COLS * ROWS;
  var buf1 = new Float32Array(taille);
  var buf2 = new Float32Array(taille);
  var amortissement = 0.966;

  var off = document.createElement("canvas");
  off.width = COLS;
  off.height = ROWS;
  var offCtx = off.getContext("2d", { willReadFrequently: true });
  var imgData = offCtx.createImageData(COLS, ROWS);
  var pixels = imgData.data;

  var tx = -200, ty = -200;
  var rx = -200, ry = -200;
  var prevRx = -200, prevRy = -200;
  var vx = 0, vy = 0;
  var actif = false;
  var clique = false;
  var charge = 0;

  window.perturberEau = function(px, py, W, H, rayon, force) {
    W = W || window.innerWidth || 1060;
    H = H || window.innerHeight || 660;
    var gx = Math.floor((px / W) * COLS);
    var gy = Math.floor((py / H) * ROWS);
    var r2 = rayon * rayon;
    for (var dy = -rayon; dy <= rayon; dy++) {
      var ny = gy + dy;
      if (ny < 2 || ny >= ROWS - 2) continue;
      for (var dx = -rayon; dx <= rayon; dx++) {
        var nx = gx + dx;
        if (nx < 2 || nx >= COLS - 2) continue;
        var d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          var norm = Math.sqrt(d2) / rayon;
          var falloff = Math.cos(norm * Math.PI * 0.5);
          buf1[ny * COLS + nx] += force * falloff * falloff;
        }
      }
    }
  };

  // Menisque liquide au clic maintenu (creux au centre + bourrelet autour)
  function creerMenisque(px, py, W, H, rayon, profondeur) {
    var gx = Math.floor((px / W) * COLS);
    var gy = Math.floor((py / H) * ROWS);
    var rMax = rayon + 2;
    for (var dy = -rMax; dy <= rMax; dy++) {
      var ny = gy + dy;
      if (ny < 2 || ny >= ROWS - 2) continue;
      for (var dx = -rMax; dx <= rMax; dx++) {
        var nx = gx + dx;
        if (nx < 2 || nx >= COLS - 2) continue;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= rMax) {
          var profil = Math.cos((d / rayon) * Math.PI);
          buf1[ny * COLS + nx] -= profondeur * profil;
        }
      }
    }
  }

  window.addEventListener("mousemove", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) { rx = prevRx = tx; ry = prevRy = ty; actif = true; }
  });

  window.addEventListener("mousedown", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) { rx = prevRx = tx; ry = prevRy = ty; actif = true; }
    clique = true;
    charge = 0.12;
  });

  function libererVague() {
    if (!clique) return;
    var W = window.innerWidth || 1060;
    var H = window.innerHeight || 660;
    var p = Math.max(0.25, charge);
    // Fermeture brutale du menisque -> onde circulaire double tres nette
    window.perturberEau(rx, ry, W, H, Math.round(2 + p * 3), 160 + p * 310);
    clique = false;
    charge = 0;
  }

  window.addEventListener("mouseup", libererVague);
  window.addEventListener("blur", libererVague);
  window.addEventListener("mouseleave", function() { libererVague(); actif = false; });

  function animerEau() {
    var W = cv.width = window.innerWidth || 1060;
    var H = cv.height = window.innerHeight || 660;
    var ctx = cv.getContext("2d");

    if (actif) {
      prevRx = rx;
      prevRy = ry;

      // Inertie fluide sous la surface de l'eau
      var ax = (tx - rx) * 0.11;
      var ay = (ty - ry) * 0.11;
      vx = (vx + ax) * 0.58;
      vy = (vy + ay) * 0.58;
      rx += vx;
      ry += vy;

      var dist = Math.hypot(rx - prevRx, ry - prevRy);
      if (dist > 0.35) {
        var dirX = (rx - prevRx) / dist;
        var dirY = (ry - prevRy) / dist;
        var steps = Math.min(10, Math.ceil(dist / 2.5));
        var force = Math.min(68, 12 + dist * 2.8);

        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          var cx = prevRx + (rx - prevRx) * t;
          var cy = prevRy + (ry - prevRy) * t;
          // Surpression a l'avant + depression a l'arriere = vrai sillage de Kelvin en V
          window.perturberEau(cx + dirX * 3, cy + dirY * 3, W, H, 2, force);
          window.perturberEau(cx - dirX * 4, cy - dirY * 4, W, H, 2, -force * 0.65);
        }
      }

      if (clique) {
        charge = Math.min(1.0, charge + 0.018);
        creerMenisque(rx, ry, W, H, Math.round(3 + charge * 3), 18 + charge * 32);
      }
    }

    // Propagation des ondes + rendu optique (refraction caustique + ombre de profondeur + dispersion)
    for (var y = 1; y < ROWS - 1; y++) {
      var row = y * COLS;
      for (var x = 1; x < COLS - 1; x++) {
        var idx = row + x;
        var val = (
          buf1[idx - 1] +
          buf1[idx + 1] +
          buf1[idx - COLS] +
          buf1[idx + COLS]
        ) * 0.5 - buf2[idx];
        val *= amortissement;
        buf2[idx] = val;

        // Normale de surface (direction de la lumiere : haut-gauche)
        var nx = buf2[idx - 1] - buf2[idx + 1];
        var ny = buf2[idx - COLS] - buf2[idx + COLS];
        var eclairement = nx * 0.72 + ny * 0.88;
        var courbure = Math.abs(nx) + Math.abs(ny);

        var pIdx = idx * 4;
        if (courbure > 0.45) {
          if (eclairement > 0) {
            // Reflet speculaire cristallin + caustique cyan/blanc
            var spec = Math.min(255, Math.pow(eclairement, 1.25) * 2.6);
            pixels[pIdx]     = Math.min(255, 185 + spec * 0.45);
            pixels[pIdx + 1] = Math.min(255, 225 + spec * 0.30);
            pixels[pIdx + 2] = 255;
            pixels[pIdx + 3] = Math.min(165, eclairement * 1.65);
          } else {
            // Ombre refracted profonde (teinte indigo-violet sombre)
            var ombre = Math.min(255, Math.abs(eclairement) * 1.8);
            pixels[pIdx]     = 14;
            pixels[pIdx + 1] = 10;
            pixels[pIdx + 2] = 32;
            pixels[pIdx + 3] = Math.min(125, ombre * 1.15);
          }
        } else {
          pixels[pIdx + 3] = 0;
        }
      }
    }

    var tmp = buf1;
    buf1 = buf2;
    buf2 = tmp;

    offCtx.putImageData(imgData, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(off, 0, 0, W, H);

    // Micro-reflet Fresnel sous le curseur
    if (actif) {
      var rFresnel = 26 + (clique ? charge * 18 : 0);
      var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rFresnel);
      g.addColorStop(0, "rgba(224, 242, 254, 0.14)");
      g.addColorStop(0.6, "rgba(56, 189, 248, 0.05)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rFresnel, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function _loopEau() {
    animerEau();
    requestAnimationFrame(_loopEau);
  }
  requestAnimationFrame(_loopEau);
})();
