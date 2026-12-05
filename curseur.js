(function() {
  var cv = document.createElement("canvas");
  cv.id = "water-refraction-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;";
  var shell = document.querySelector(".glass-shell");
  (shell || document.body).prepend(cv);

  // Grille haute precision (340 x 212) pour une refraction optique sans pixelisation
  var COLS = 340;
  var ROWS = 212;
  var taille = COLS * ROWS;
  var buf1 = new Float32Array(taille);
  var buf2 = new Float32Array(taille);
  window._viderGrilleEau = function() { buf1.fill(0); buf2.fill(0); };
  var amortissement = 0.968;

  // Pre-calcul de la carte du fond noir -> violet pour la vraie refraction de Snell
  var fondRGB = new Uint8Array(taille * 3);
  for (var fy = 0; fy < ROWS; fy++) {
    for (var fx = 0; fx < COLS; fx++) {
      var u = fx / COLS;
      var v = fy / ROWS;
      var diag = Math.min(1, Math.max(0, (u * 0.55 + v * 0.45)));
      // Degrade exact du fond (#04050a -> #0d091c -> #24103d) + subtile lueur centrale
      var dxC = u - 0.56, dyC = v - 0.50;
      var halo = Math.exp(-(dxC * dxC * 9 + dyC * dyC * 12)) * 18;
      var r = 4 + Math.pow(diag, 1.5) * 34 + halo * 1.1;
      var g = 5 + Math.pow(diag, 1.7) * 12 + halo * 0.6;
      var b = 10 + Math.pow(diag, 1.3) * 54 + halo * 0.9;
      var i3 = (fy * COLS + fx) * 3;
      fondRGB[i3]     = Math.min(255, r);
      fondRGB[i3 + 1] = Math.min(255, g);
      fondRGB[i3 + 2] = Math.min(255, b);
    }
  }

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
    window.perturberEau(rx, ry, W, H, Math.round(2 + p * 3), 175 + p * 330);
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

      var ax = (tx - rx) * 0.08;
      var ay = (ty - ry) * 0.08;
      vx = (vx + ax) * 0.68;
      vy = (vy + ay) * 0.68;
      rx += vx;
      ry += vy;

      var dist = Math.hypot(rx - prevRx, ry - prevRy);
      if (dist > 0.35) {
        var dirX = (rx - prevRx) / dist;
        var dirY = (ry - prevRy) / dist;
        var steps = Math.min(10, Math.ceil(dist / 2.4));
        var force = Math.min(72, 13 + dist * 2.9);

        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          var cx = prevRx + (rx - prevRx) * t;
          var cy = prevRy + (ry - prevRy) * t;
          window.perturberEau(cx + dirX * 3, cy + dirY * 3, W, H, 2, force);
          window.perturberEau(cx - dirX * 4, cy - dirY * 4, W, H, 2, -force * 0.65);
        }
      }

      if (clique) {
        charge = Math.min(1.0, charge + 0.018);
        creerMenisque(rx, ry, W, H, Math.round(3 + charge * 3), 20 + charge * 35);
      }
    }

    // Propagation physique + Refraction de Snell + Caustiques de courbure + Dispersion RGB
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

        var nx = buf2[idx - 1] - buf2[idx + 1];
        var ny = buf2[idx - COLS] - buf2[idx + COLS];
        // Laplacien : mesure la convergence de la lumiere (vraies caustiques au fond de l'eau)
        var laplacien = (buf2[idx - 1] + buf2[idx + 1] + buf2[idx - COLS] + buf2[idx + COLS]) - 4.0 * buf2[idx];
        var pente = Math.abs(nx) + Math.abs(ny);

        var pIdx = idx * 4;
        if (pente > 0.25 || Math.abs(laplacien) > 0.35) {
          // Decalage des rayons lumineux (indice de refraction de l'eau n = 1.333)
          var offX = Math.round(nx * 0.14);
          var offY = Math.round(ny * 0.14);

          // Dispersion chromatique : le bleu et le rouge devies legerement differemment
          var sxR = Math.min(COLS - 1, Math.max(0, x + offX));
          var syR = Math.min(ROWS - 1, Math.max(0, y + offY));
          var sxB = Math.min(COLS - 1, Math.max(0, x + Math.round(nx * 0.19)));
          var syB = Math.min(ROWS - 1, Math.max(0, y + Math.round(ny * 0.19)));

          var rBase = fondRGB[(syR * COLS + sxR) * 3];
          var gBase = fondRGB[(syR * COLS + sxR) * 3 + 1];
          var bBase = fondRGB[(syB * COLS + sxB) * 3 + 2];

          // Eclairage speculaire de Fresnel (lumiere venant du haut-gauche)
          var spec = Math.max(0, nx * 0.65 + ny * 0.85);
          var refl = Math.pow(spec, 1.35) * 1.95;

          // Caustiques (concentration lumineuse dans les creux convergents)
          var caustique = Math.max(0, laplacien) * 1.55;

          // Ombre de pente opposee a la lumiere
          var ombre = Math.max(0, -(nx * 0.65 + ny * 0.85)) * 0.55;

          var rOut = Math.max(0, rBase - ombre + refl * 0.82 + caustique * 0.55);
          var gOut = Math.max(0, gBase - ombre + refl * 0.94 + caustique * 0.85);
          var bOut = Math.max(0, bBase - ombre * 0.6 + refl * 1.15 + caustique * 1.15);

          pixels[pIdx]     = Math.min(255, rOut);
          pixels[pIdx + 1] = Math.min(255, gOut);
          pixels[pIdx + 2] = Math.min(255, bOut);
          pixels[pIdx + 3] = Math.min(235, (pente * 1.45 + Math.abs(laplacien) * 1.2) * 1.35);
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

    // Reflet Fresnel subtil au point de contact sous le verre
    if (actif) {
      var rFresnel = 24 + (clique ? charge * 16 : 0);
      var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rFresnel);
      g.addColorStop(0, "rgba(240, 249, 255, 0.13)");
      g.addColorStop(0.55, "rgba(125, 211, 252, 0.04)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rFresnel, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function _loopEau() {
    if (!window._appEnArrierePlan) animerEau();
    requestAnimationFrame(_loopEau);
  }
  requestAnimationFrame(_loopEau);
})();
