(function() {
  var cv = document.createElement("canvas");
  cv.id = "water-refraction-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;";
  var shell = document.querySelector(".glass-shell");
  (shell || document.body).prepend(cv);

  var COLS = 340;
  var ROWS = 212;
  var taille = COLS * ROWS;
  var buf1 = new Float32Array(taille);
  var buf2 = new Float32Array(taille);
  var masqueObstacles = new Uint8Array(taille);
  var amortissement = 0.971;

  var bioParticules = [];
  var ondesSurface = [];

  window._viderGrilleEau = function() {
    buf1.fill(0);
    buf2.fill(0);
    bioParticules.length = 0;
    ondesSurface.length = 0;
  };

  function majMasqueObstacles() {
    masqueObstacles.fill(0);
    var W = window.innerWidth || 1060;
    var H = window.innerHeight || 660;
    var blocs = document.querySelectorAll(".panel, .player-bar");
    blocs.forEach(function(el) {
      var r = el.getBoundingClientRect();
      var x1 = Math.max(2, Math.floor((r.left / W) * COLS));
      var x2 = Math.min(COLS - 3, Math.floor((r.right / W) * COLS));
      var y1 = Math.max(2, Math.floor((r.top / H) * ROWS));
      var y2 = Math.min(ROWS - 3, Math.floor((r.bottom / H) * ROWS));
      for (var x = x1; x <= x2; x++) {
        masqueObstacles[y1 * COLS + x] = 1;
        masqueObstacles[y2 * COLS + x] = 1;
      }
      for (var y = y1; y <= y2; y++) {
        masqueObstacles[y * COLS + x1] = 1;
        masqueObstacles[y * COLS + x2] = 1;
      }
    });
  }
  setTimeout(majMasqueObstacles, 400);
  window.addEventListener("resize", majMasqueObstacles);

  var fondRGB = new Uint8Array(taille * 3);
  for (var fy = 0; fy < ROWS; fy++) {
    for (var fx = 0; fx < COLS; fx++) {
      var u = fx / COLS;
      var v = fy / ROWS;
      var diag = Math.min(1, Math.max(0, (u * 0.55 + v * 0.45)));
      var dxC = u - 0.56, dyC = v - 0.50;
      var halo = Math.exp(-(dxC * dxC * 9 + dyC * dyC * 12)) * 22;
      var i3 = (fy * COLS + fx) * 3;
      fondRGB[i3]     = Math.min(255, 5 + Math.pow(diag, 1.5) * 36 + halo * 1.15);
      fondRGB[i3 + 1] = Math.min(255, 6 + Math.pow(diag, 1.7) * 14 + halo * 0.65);
      fondRGB[i3 + 2] = Math.min(255, 12 + Math.pow(diag, 1.3) * 58 + halo * 0.95);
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
        var idx = ny * COLS + nx;
        if (masqueObstacles[idx]) continue;
        var d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          var norm = Math.sqrt(d2) / rayon;
          var falloff = Math.cos(norm * Math.PI * 0.5);
          buf1[idx] += force * falloff * falloff;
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
        var idx = ny * COLS + nx;
        if (masqueObstacles[idx]) continue;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= rMax) {
          var profil = Math.cos((d / rayon) * Math.PI);
          buf1[idx] -= profondeur * profil;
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
    charge = 0.14;
  });

  function libererVague() {
    if (!clique) return;
    var W = window.innerWidth || 1060;
    var H = window.innerHeight || 660;
    var p = Math.max(0.28, charge);

    // Double vague physique dans l'eau
    window.perturberEau(rx, ry, W, H, Math.round(3 + p * 3), 220 + p * 420);

    // Onde lumineuse bioluminescente en surface
    ondesSurface.push({ x: rx, y: ry, r: 8, vR: 4.5 + p * 7.5, a: 0.85, w: 2.0 + p * 2.5 });
    ondesSurface.push({ x: rx, y: ry, r: 3, vR: 2.8 + p * 5.0, a: 0.65, w: 1.2 + p * 1.5 });

    // Gerbe de plancton bioluminescent projetee par l'onde
    var nb = Math.floor(16 + p * 34);
    for (var k = 0; k < nb; k++) {
      if (bioParticules.length >= 110) break;
      var ang = Math.random() * Math.PI * 2;
      var spd = (1.5 + Math.random() * 4.2) * (0.6 + p * 1.1);
      bioParticules.push({
        x: rx, y: ry,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        sz: 1.2 + Math.random() * 1.8,
        hue: k % 3 === 0 ? "255, 255, 255" : (k % 2 === 0 ? "56, 189, 248" : "192, 132, 252")
      });
    }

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
    var now = performance.now() * 0.001;

    if (actif) {
      prevRx = rx;
      prevRy = ry;

      var ax = (tx - rx) * 0.088;
      var ay = (ty - ry) * 0.088;
      vx = (vx + ax) * 0.65;
      vy = (vy + ay) * 0.65;
      rx += vx;
      ry += vy;

      var dist = Math.hypot(rx - prevRx, ry - prevRy);
      if (dist > 0.35) {
        var dirX = (rx - prevRx) / dist;
        var dirY = (ry - prevRy) / dist;
        var perpX = -dirY;
        var perpY = dirX;
        var steps = Math.min(10, Math.ceil(dist / 2.3));
        var force = Math.min(82, 16 + dist * 3.2);

        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          var cx = prevRx + (rx - prevRx) * t;
          var cy = prevRy + (ry - prevRy) * t;
          window.perturberEau(cx + dirX * 3.5, cy + dirY * 3.5, W, H, 2, force);
          window.perturberEau(cx - dirX * 4.5, cy - dirY * 4.5, W, H, 2, -force * 0.70);
          if (dist > 3.0 && s % 2 === 0) {
            window.perturberEau(cx + perpX * 5.5, cy + perpY * 5.5, W, H, 1, force * 0.35);
            window.perturberEau(cx - perpX * 5.5, cy - perpY * 5.5, W, H, 1, force * 0.35);
          }
        }

        // Excitation de particules bioluminescentes dans le sillage des vagues
        if (dist > 1.2 && bioParticules.length < 110) {
          var nbBio = Math.min(3, Math.ceil(dist / 5));
          for (var b = 0; b < nbBio; b++) {
            var side = (Math.random() - 0.5) * 18;
            bioParticules.push({
              x: rx + perpX * side + (Math.random() - 0.5) * 6,
              y: ry + perpY * side + (Math.random() - 0.5) * 6,
              vx: perpX * side * 0.08 - vx * 0.14 + (Math.random() - 0.5) * 0.6,
              vy: perpY * side * 0.08 - vy * 0.14 + (Math.random() - 0.5) * 0.6,
              life: 0.95,
              sz: 1.0 + Math.random() * 1.6,
              hue: Math.random() > 0.45 ? "56, 189, 248" : (Math.random() > 0.3 ? "192, 132, 252" : "255, 255, 255")
            });
          }
        }
      }

      if (clique) {
        charge = Math.min(1.0, charge + 0.018);
        creerMenisque(rx, ry, W, H, Math.round(3 + charge * 3), 24 + charge * 40);

        // Vortex de plancton lumineux aspire en spirale vers le menisque
        if (bioParticules.length < 110 && Math.random() < 0.75) {
          var aV = Math.random() * Math.PI * 2;
          var rV = 24 + charge * 36;
          bioParticules.push({
            x: rx + Math.cos(aV) * rV,
            y: ry + Math.sin(aV) * rV,
            vx: -Math.cos(aV) * 1.6 - Math.sin(aV) * 1.4,
            vy: -Math.sin(aV) * 1.6 + Math.cos(aV) * 1.4,
            life: 0.75,
            sz: 1.1 + charge * 1.0,
            hue: Math.random() > 0.5 ? "56, 189, 248" : "232, 121, 249"
          });
        }
      }
    }

    // Propagation physique des ondes + shader optique de refraction & caustiques
    for (var y = 1; y < ROWS - 1; y++) {
      var row = y * COLS;
      for (var x = 1; x < COLS - 1; x++) {
        var idx = row + x;
        if (masqueObstacles[idx]) {
          buf2[idx] = 0;
          pixels[idx * 4 + 3] = 0;
          continue;
        }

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
        var laplacien = (buf2[idx - 1] + buf2[idx + 1] + buf2[idx - COLS] + buf2[idx + COLS]) - 4.0 * buf2[idx];
        var pente = Math.abs(nx) + Math.abs(ny);

        var pIdx = idx * 4;
        if (pente > 0.20 || Math.abs(laplacien) > 0.28) {
          var offX = Math.round(nx * 0.16);
          var offY = Math.round(ny * 0.16);

var sxR = Math.min(COLS - 1, Math.max(0, x + offX));
var syR = Math.min(ROWS - 1, Math.max(0, y + offY));
var sxB = Math.min(COLS - 1, Math.max(0, x + Math.round(nx * 0.22)));
var syB = Math.min(ROWS - 1, Math.max(0, y + Math.round(ny * 0.22)));
var rBase = fondRGB[(syR * COLS + sxR) * 3];
var gBase = fondRGB[(syR * COLS + sxR) * 3 + 1];
var bBase = fondRGB[(syB * COLS + sxB) * 3 + 2];
var spec = Math.max(0, nx * 0.65 + ny * 0.85);
var refl = Math.pow(spec, 1.28) * 2.25;
var caustique = Math.max(0, laplacien) * 1.85;
var ombre = Math.max(0, -(nx * 0.65 + ny * 0.85)) * 0.58;
pixels[pIdx]     = Math.min(255, Math.max(0, rBase - ombre + refl * 0.85 + caustique * 0.65));
pixels[pIdx + 1] = Math.min(255, Math.max(0, gBase - ombre + refl * 0.98 + caustique * 0.96));
pixels[pIdx + 2] = Math.min(255, Math.max(0, bBase - ombre * 0.6 + refl * 1.25 + caustique * 1.30));
pixels[pIdx + 3] = Math.min(245, (pente * 1.55 + Math.abs(laplacien) * 1.30) * 1.42);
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
ctx.globalCompositeOperation = "lighter";
// 1. Ondes bioluminescentes liberees au clic
for (var w = ondesSurface.length - 1; w >= 0; w--) {
var ow = ondesSurface[w];
ow.r += ow.vR;
ow.vR *= 0.96;
ow.a *= 0.92;
if (ow.a < 0.025) { ondesSurface.splice(w, 1); continue; }
ctx.strokeStyle = "rgba(125, 211, 252, " + ow.a + ")";
ctx.lineWidth = ow.w * ow.a;
ctx.beginPath();
ctx.arc(ow.x, ow.y, ow.r, 0, Math.PI * 2);
ctx.stroke();
}
// 2. Plancton bioluminescent flottant dans le courant de l'eau
for (var i = bioParticules.length - 1; i >= 0; i--) {
var bp = bioParticules[i];
bp.vx *= 0.95;
bp.vy *= 0.95;
// Courant aquatique ondulant naturel
bp.x += bp.vx + Math.sin(now * 3.0 + i) * 0.25;
bp.y += bp.vy + Math.cos(now * 2.5 + i) * 0.25;
bp.life *= 0.955;
if (bp.life < 0.04) { bioParticules.splice(i, 1); continue; }
var radP = bp.sz * bp.life;
var glowP = ctx.createRadialGradient(bp.x, bp.y, 0, bp.x, bp.y, radP * 3.2);
glowP.addColorStop(0, "rgba(" + bp.hue + ", " + (bp.life * 0.85) + ")");
glowP.addColorStop(1, "rgba(0, 0, 0, 0)");
ctx.fillStyle = glowP;
ctx.beginPath();
ctx.arc(bp.x, bp.y, radP * 3.2, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "rgba(255, 255, 255, " + (bp.life * 0.9) + ")";
ctx.beginPath();
ctx.arc(bp.x, bp.y, radP * 0.7, 0, Math.PI * 2);
ctx.fill();
}
// 3. Halo Fresnel bioluminescent sous le verre au niveau du curseur
if (actif) {
var bPulse = (typeof bass !== "undefined" ? bass * 16 : 0);
var rFresnel = 32 + bPulse + (clique ? charge * 22 : 0);
var g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rFresnel);
g.addColorStop(0, clique ? "rgba(232, 121, 249, 0.24)" : "rgba(224, 242, 254, 0.20)");
g.addColorStop(0.5, "rgba(56, 189, 248, 0.09)");
g.addColorStop(1, "rgba(0, 0, 0, 0)");
ctx.fillStyle = g;
ctx.beginPath();
ctx.arc(rx, ry, rFresnel, 0, Math.PI * 2);
ctx.fill();
}
ctx.restore();
}
setInterval(function() { if (!window._appEnArrierePlan) animerEau(); }, 1000 / 80);
})();
