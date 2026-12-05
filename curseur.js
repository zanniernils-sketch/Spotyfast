(function() {
  var cv = document.createElement("canvas");
  cv.id = "water-ripple-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;filter:blur(1.5px);opacity:0.95;";
  var shell = document.querySelector(".glass-shell");
  (shell || document.body).prepend(cv);

  // Grille physique de simulation d'eau (equation des ondes 2D temps reel)
  var COLS = 180;
  var ROWS = 112;
  var taille = COLS * ROWS;
  var buf1 = new Float32Array(taille);
  var buf2 = new Float32Array(taille);
  var amortissement = 0.968;

  var off = document.createElement("canvas");
  off.width = COLS;
  off.height = ROWS;
  var offCtx = off.getContext("2d", { willReadFrequently: true });
  var imgData = offCtx.createImageData(COLS, ROWS);
  var pixels = imgData.data;

  var tx = -200, ty = -200;
  var rx = -200, ry = -200;
  var prevRx = -200, prevRy = -200;
  var actif = false;
  var clique = false;
  var charge = 0;

  function perturberEau(px, py, W, H, rayon, force) {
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
          var falloff = Math.cos((Math.sqrt(d2) / rayon) * Math.PI * 0.5);
          buf1[ny * COLS + nx] += force * falloff;
        }
      }
    }
  }

  window.addEventListener("mousemove", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) {
      rx = prevRx = tx;
      ry = prevRy = ty;
      actif = true;
    }
  });

  window.addEventListener("mousedown", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) { rx = prevRx = tx; ry = prevRy = ty; actif = true; }
    clique = true;
    charge = 0.15;
  });

  function libererVague() {
    if (!clique) return;
    var W = window.innerWidth || 1060;
    var H = window.innerHeight || 660;
    var p = Math.max(0.3, charge);
    // Grande vague circulaire liberee au relachement du clic
    perturberEau(rx, ry, W, H, Math.round(4 + p * 6), 380 + p * 850);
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
      // Latence fluide du mouvement sous l'eau
      rx += (tx - rx) * 0.14;
      ry += (ty - ry) * 0.14;

      var dist = Math.hypot(rx - prevRx, ry - prevRy);
      if (dist > 0.4) {
        var steps = Math.min(8, Math.ceil(dist / 4));
        var force = Math.min(260, 45 + dist * 9);
        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          perturberEau(prevRx + (rx - prevRx) * t, prevRy + (ry - prevRy) * t, W, H, 3, force);
        }
      }

      if (clique) {
        charge = Math.min(1.0, charge + 0.02);
        var vib = Math.sin(performance.now() * 0.04) * (120 + charge * 260);
        perturberEau(rx, ry, W, H, Math.round(3 + charge * 3), vib);
      }
    }

    // Gouttes de pluie et basses qui font aussi vibrer la surface de l'eau
    if (Math.random() < 0.22) {
      perturberEau(Math.random() * W, Math.random() * H, W, H, 2, 55);
    }
    if (typeof bass !== "undefined" && bass > 0.55 && Math.random() < 0.35) {
      perturberEau(W * 0.5 + (Math.random() - 0.5) * 280, H * 0.5 + (Math.random() - 0.5) * 180, W, H, 4, bass * 180);
    }

    // Propagation physique des ondes sur toute la surface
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

        // Calcul de la normale de l'eau (refraction lumineuse cyan / violet / blanc)
        var dx = buf2[idx - 1] - buf2[idx + 1];
        var dy = buf2[idx - COLS] - buf2[idx + COLS];
        var lum = dx * 0.85 + dy * 0.65;
        var absLum = Math.abs(lum);

        var pIdx = idx * 4;
        if (absLum > 1.2) {
          var intensite = Math.min(255, absLum * 2.4);
          var crete = lum > 0;
          pixels[pIdx]     = crete ? Math.min(255, 110 + intensite * 0.7) : Math.min(255, 130 + intensite * 0.5);
          pixels[pIdx + 1] = crete ? Math.min(255, 210 + intensite * 0.4) : Math.min(255, 90 + intensite * 0.4);
          pixels[pIdx + 2] = 255;
          pixels[pIdx + 3] = Math.min(215, absLum * 1.65);
        } else {
          pixels[pIdx + 3] = 0;
        }
      }
    }

    // Echanger les tampons d'onde
    var tmp = buf1;
    buf1 = buf2;
    buf2 = tmp;

    offCtx.putImageData(imgData, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(off, 0, 0, W, H);

    // Lueur douce sous la surface a la position retardee du curseur
    if (actif) {
      var rGlow = 55 + (clique ? charge * 40 : 0);
      var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rGlow);
      g.addColorStop(0, clique ? "rgba(216, 180, 254, 0.34)" : "rgba(56, 189, 248, 0.24)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rGlow, 0, Math.PI * 2);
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
