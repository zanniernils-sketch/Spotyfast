(function() {
  var cv = document.createElement("canvas");
  cv.id = "water-ripple-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;filter:blur(0.8px);opacity:0.78;";
  var shell = document.querySelector(".glass-shell");
  (shell || document.body).prepend(cv);

  // Grille haute definition pour des ridules fines et realistes
  var COLS = 260;
  var ROWS = 162;
  var taille = COLS * ROWS;
  var buf1 = new Float32Array(taille);
  var buf2 = new Float32Array(taille);
  var amortissement = 0.958;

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
          var falloff = Math.cos((Math.sqrt(d2) / rayon) * Math.PI * 0.5);
          buf1[ny * COLS + nx] += force * falloff;
        }
      }
    }
  };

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
    // Onde circulaire fine et nette au relachement
    window.perturberEau(rx, ry, W, H, Math.round(2 + p * 3), 135 + p * 260);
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
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;

      var dist = Math.hypot(rx - prevRx, ry - prevRy);
      if (dist > 0.5) {
        var steps = Math.min(8, Math.ceil(dist / 3));
        var force = Math.min(75, 16 + dist * 3.2);
        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          window.perturberEau(prevRx + (rx - prevRx) * t, prevRy + (ry - prevRy) * t, W, H, 2, force);
        }
      }

      if (clique) {
        charge = Math.min(1.0, charge + 0.018);
        var vib = Math.sin(performance.now() * 0.045) * (35 + charge * 75);
        window.perturberEau(rx, ry, W, H, 2, vib);
      }
    }

    // Propagation physique des ondes et eclairage speculaire realiste (lumiere rasante)
    for (var y = 1; y < ROWS - 1; y++) {
      var row = y * COLS;
      for (var x = 1; x < COLS - 1; x++) {
        var idx = row + x;
        var val = (buf1[idx - 1] + buf1[idx + 1] + buf1[idx - COLS] + buf1[idx + COLS]) * 0.5 - buf2[idx];
        val *= amortissement;
        buf2[idx] = val;

        var dx = buf2[idx - 1] - buf2[idx + 1];
        var dy = buf2[idx - COLS] - buf2[idx + COLS];
        var pente = dx * 0.75 + dy * 0.85;
        var absPente = Math.abs(pente);

        var pIdx = idx * 4;
        if (absPente > 0.6) {
          var refl = Math.min(255, Math.pow(absPente, 1.15) * 2.2);
          if (pente > 0) {
            // Reflet cristallin blanc-bleute sur la crete de la vague
            pixels[pIdx]     = Math.min(255, 195 + refl * 0.4);
            pixels[pIdx + 1] = Math.min(255, 228 + refl * 0.25);
            pixels[pIdx + 2] = 255;
            pixels[pIdx + 3] = Math.min(145, absPente * 1.45);
          } else {
            // Creux d'ombre subtil pour donner le vrai relief 3D de l'eau
            pixels[pIdx]     = 12;
            pixels[pIdx + 1] = 18;
            pixels[pIdx + 2] = 36;
            pixels[pIdx + 3] = Math.min(110, absPente * 1.1);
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

    // Tres leger reflet sous le curseur
    if (actif) {
      var rGlow = 32 + (clique ? charge * 18 : 0);
      var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rGlow);
      g.addColorStop(0, "rgba(186, 230, 253, 0.12)");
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
