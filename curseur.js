(function() {
  var cv = document.createElement("canvas");
  cv.id = "cursor-trail-canvas";
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;filter:blur(2px) brightness(1.18);opacity:0.88;";
  var shell = document.querySelector(".glass-shell"); (shell || document.body).prepend(cv);

  var tx = -200, ty = -200;
  var rx = -200, ry = -200;
  var gx = -200, gy = -200;
  var vx = 0, vy = 0;
  var actif = false;
  var btnSurvol = null;
  var clique = false;
  var charge = 0;
  var flashAlpha = 0;
  var flashX = 0, flashY = 0;
  var anneauR = 16;
  var angleOrbite = 0;
  var trail = [];
  var etincelles = [];
  var ondesClic = [];

  window.addEventListener("mousemove", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) { rx = gx = tx; ry = gy = ty; actif = true; }
    btnSurvol = e.target.closest("button, input, .track, .tab, .mag-btn, .play-big, .dot");
  });

  window.addEventListener("mousedown", function(e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!actif) { rx = gx = tx; ry = gy = ty; actif = true; }
    clique = true;
    charge = 0.12;
  });

  function libererOnde() {
    if (!clique) return;
    var p = Math.max(0.25, charge);
    var cx = rx, cy = ry;

    flashAlpha = 0.38 + p * 0.42;
    flashX = cx;
    flashY = cy;

    // Triple onde hypersonique fine et nerveuse
    ondesClic.push({ x: cx, y: cy, r: 6, vR: 7.0 + p * 12.5, a: 0.95, w: 2.2 + p * 3.2, col: "255, 255, 255" });
    ondesClic.push({ x: cx, y: cy, r: 4, vR: 4.8 + p * 9.0, a: 0.90, w: 1.8 + p * 2.6, col: "56, 189, 248" });
    ondesClic.push({ x: cx, y: cy, r: 2, vR: 3.0 + p * 6.0, a: 0.80, w: 1.4 + p * 2.0, col: "232, 121, 249" });

    var nb = Math.floor(18 + p * 44);
    for (var k = 0; k < nb; k++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (2.2 + Math.random() * 7.2) * (0.6 + p * 1.25);
      etincelles.push({
        x: cx, y: cy, px: cx, py: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        drag: 0.94 + Math.random() * 0.03,
        life: 1.0,
        sz: (1.0 + Math.random() * 1.6) * (0.8 + p * 0.5),
        col: k % 3 === 0 ? "255, 255, 255" : (k % 2 === 0 ? "56, 189, 248" : "232, 121, 249")
      });
    }

    clique = false;
    charge = 0;
  }

  window.addEventListener("mouseup", libererOnde);
  window.addEventListener("blur", libererOnde);
  window.addEventListener("mouseleave", function() { libererOnde(); actif = false; });

  function dessinerEclair(ctx, x1, y1, x2, y2, segs, amp, alpha) {
    ctx.strokeStyle = "rgba(224, 242, 254, " + alpha + ")";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (var i = 1; i < segs; i++) {
      var t = i / segs;
      ctx.lineTo(x1 + (x2 - x1) * t + (Math.random() - 0.5) * amp, y1 + (y2 - y1) * t + (Math.random() - 0.5) * amp);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function animerCurseur() {
    var W = cv.width = window.innerWidth || 1060;
    var H = cv.height = window.innerHeight || 660;
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    if (!actif && ondesClic.length === 0 && etincelles.length === 0 && flashAlpha <= 0.01) return;

    var surBouton = !!btnSurvol;

    if (clique) {
      charge = Math.min(1.0, charge + 0.018);
      var nbAsp = Math.ceil(1 + charge * 3);
      for (var a = 0; a < nbAsp; a++) {
        if (etincelles.length < 95) {
          var aIn = Math.random() * Math.PI * 2;
          var distIn = 26 + charge * 42;
          var sx = rx + Math.cos(aIn) * distIn;
          var sy = ry + Math.sin(aIn) * distIn;
          var pull = 2.4 + charge * 3.4;
          var spin = 1.5 + charge * 2.2;
          etincelles.push({
            x: sx, y: sy, px: sx, py: sy,
            vx: -Math.cos(aIn) * pull - Math.sin(aIn) * spin,
            vy: -Math.sin(aIn) * pull + Math.cos(aIn) * spin,
            drag: 0.95,
            life: 0.60,
            sz: 1.1 + charge * 0.9,
            col: Math.random() > 0.4 ? "56, 189, 248" : "232, 121, 249"
          });
        }
      }
    }

    var ax = (tx - rx) * 0.088;
    var ay = (ty - ry) * 0.088;
    vx = (vx + ax) * 0.63;
    vy = (vy + ay) * 0.63;
    rx += vx;
    ry += vy;

    gx += (tx - gx) * 0.055;
    gy += (ty - gy) * 0.055;

    var vitesse = Math.hypot(vx, vy);
    var dirAngle = Math.atan2(vy, vx);
    var bPulse = (typeof bass !== "undefined" ? bass * 10 : 0);
    var mPulse = (typeof mid !== "undefined" ? mid * 5 : 0);
    var hPulse = (typeof high !== "undefined" ? high * 0.11 : 0);
    angleOrbite += 0.036 + hPulse + charge * 0.24 + Math.min(0.15, vitesse * 0.01);

    var cibleR = (surBouton ? 26 : 16) * (clique ? (0.68 - charge * 0.22) : 1.0) + bPulse;
    anneauR += (cibleR - anneauR) * 0.17;

    if (vitesse > 1.5 && etincelles.length < 95) {
      etincelles.push({
        x: rx + (Math.random() - 0.5) * 8,
        y: ry + (Math.random() - 0.5) * 8,
        px: rx, py: ry,
        vx: -vx * 0.18 + (Math.random() - 0.5) * 1.4,
        vy: -vy * 0.18 + (Math.random() - 0.5) * 1.4,
        drag: 0.93,
        life: 1.0,
        sz: 1.0 + Math.random() * 1.4,
        col: Math.random() > 0.5 ? "56, 189, 248" : "232, 121, 249"
      });
    }

    if (actif) {
      trail.push({ x: rx, y: ry });
      if (trail.length > 26) trail.shift();
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Flash compact au relachement
    if (flashAlpha > 0.01) {
      var fRad = 85 * (1.2 - flashAlpha * 0.45);
      var fGrad = ctx.createRadialGradient(flashX, flashY, 0, flashX, flashY, fRad);
      fGrad.addColorStop(0, "rgba(255, 255, 255, " + flashAlpha + ")");
      fGrad.addColorStop(0.4, "rgba(56, 189, 248, " + (flashAlpha * 0.55) + ")");
      fGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(flashX, flashY, fRad, 0, Math.PI * 2);
      ctx.fill();
      flashAlpha *= 0.85;
    }

    // 2. Halo nebulaire subtil
    if (actif) {
      var glowR = 105 + bPulse * 2.0 + charge * 28;
      var glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR);
      glow.addColorStop(0, clique ? "rgba(232, 121, 249, " + (0.22 + charge * 0.25) + ")" : (surBouton ? "rgba(216, 180, 254, 0.22)" : "rgba(56, 189, 248, 0.16)"));
      glow.addColorStop(0.5, "rgba(139, 92, 246, 0.07)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Sphere de charge compacte haute precision
    if (actif && clique && charge > 0) {
      var rCharge = 8 + charge * 16 + Math.sin(performance.now() * 0.06) * (charge * 1.2);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2.6 + charge * 1.6;
      ctx.beginPath();
      ctx.arc(rx, ry, rCharge, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8 + charge * 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, rCharge, -Math.PI * 0.5, -Math.PI * 0.5 + charge * Math.PI * 2);
      ctx.stroke();

      // Micro-eclairs fins autour de la charge compacte
      var nbArcs = Math.floor(2 + charge * 3);
      for (var l = 0; l < nbArcs; l++) {
        var a1 = Math.random() * Math.PI * 2;
        var a2 = a1 + (Math.random() - 0.5) * 1.3;
        dessinerEclair(
          ctx,
          rx + Math.cos(a1) * (rCharge * 0.45), ry + Math.sin(a1) * (rCharge * 0.45),
          rx + Math.cos(a2) * (rCharge * 1.35), ry + Math.sin(a2) * (rCharge * 1.35),
          4, 6 + charge * 7, 0.45 + charge * 0.45
        );
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#030408";
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5 + charge * 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
    }

    // 4. Ruban prismatique lisse a double coeur
    if (actif && trail.length > 3) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (var i = 1; i < trail.length - 1; i++) {
        var t = i / trail.length;
        var xc = (trail[i].x + trail[i + 1].x) * 0.5;
        var yc = (trail[i].y + trail[i + 1].y) * 0.5;
        ctx.strokeStyle = surBouton ? "rgba(192, 132, 252, " + (t * t * 0.44) + ")" : "rgba(56, 189, 248, " + (t * t * 0.42) + ")";
        ctx.lineWidth = Math.pow(t, 1.2) * (surBouton ? 10.0 : 7.5);
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.quadraticCurveTo(trail[i].x, trail[i].y, xc, yc);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, " + (t * t * t * 0.72) + ")";
        ctx.lineWidth = Math.pow(t, 1.6) * 2.2;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.quadraticCurveTo(trail[i].x, trail[i].y, xc, yc);
        ctx.stroke();
      }
    }

    // 5. Ondes de choc au relachement
    for (var w = ondesClic.length - 1; w >= 0; w--) {
      var ow = ondesClic[w];
      ow.r += ow.vR;
      ow.vR *= 0.962;
      ow.a *= 0.925;
      if (ow.a < 0.02) { ondesClic.splice(w, 1); continue; }
      ctx.strokeStyle = "rgba(" + ow.col + ", " + ow.a + ")";
      ctx.lineWidth = ow.w * ow.a;
      ctx.beginPath();
      ctx.arc(ow.x, ow.y, ow.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Etincelles filantes + micro-constellations entre particules proches
    ctx.lineCap = "round";
    for (var s = etincelles.length - 1; s >= 0; s--) {
      var sp = etincelles[s];
      sp.px = sp.x;
      sp.py = sp.y;
      sp.vx *= sp.drag;
      sp.vy *= sp.drag;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life *= 0.92;
      if (sp.life < 0.04) { etincelles.splice(s, 1); continue; }

      ctx.strokeStyle = "rgba(" + sp.col + ", " + sp.life + ")";
      ctx.lineWidth = sp.sz * sp.life;
      ctx.beginPath();
ctx.moveTo(sp.px, sp.py);
ctx.lineTo(sp.x, sp.y);
ctx.stroke();
// Relier les etincelles proches par de fins filaments laser
for (var s2 = s - 1; s2 >= Math.max(0, s - 8); s2--) {
var sp2 = etincelles[s2];
var dSp = Math.hypot(sp.x - sp2.x, sp.y - sp2.y);
if (dSp < 36) {
ctx.strokeStyle = "rgba(186, 230, 253, " + ((1 - dSp / 36) * sp.life * 0.35) + ")";
ctx.lineWidth = 0.7;
ctx.beginPath();
ctx.moveTo(sp.x, sp.y);
ctx.lineTo(sp2.x, sp2.y);
ctx.stroke();
}
}
}
// 7. Systeme orbital prismatique
if (actif && !clique) {
ctx.save();
ctx.translate(rx, ry);
var stretch = Math.min(0.26, vitesse * 0.014);
ctx.rotate(dirAngle);
ctx.scale(1 + stretch, 1 - stretch * 0.65);
ctx.rotate(-dirAngle);
ctx.rotate(angleOrbite);
var ringGrad = ctx.createLinearGradient(-anneauR, -anneauR, anneauR, anneauR);
ringGrad.addColorStop(0, "#ffffff");
ringGrad.addColorStop(0.5, surBouton ? "#e879f9" : "#38bdf8");
ringGrad.addColorStop(1, "rgba(139, 92, 246, 0.25)");
ctx.strokeStyle = ringGrad;
ctx.lineWidth = surBouton ? 2.1 : 1.6;
ctx.beginPath();
ctx.arc(0, 0, anneauR, 0, Math.PI * 1.55);
ctx.stroke();
ctx.rotate(-angleOrbite * 2.3);
var rExt = anneauR + 5.5 + mPulse * 0.45;
ctx.strokeStyle = surBouton ? "rgba(244, 114, 182, 0.72)" : "rgba(167, 139, 250, 0.60)";
ctx.lineWidth = 1.1;
ctx.beginPath();
ctx.arc(0, 0, rExt, 0.2, Math.PI * 0.85);
ctx.stroke();
ctx.beginPath();
ctx.arc(0, 0, rExt, Math.PI + 0.2, Math.PI * 1.85);
ctx.stroke();
for (var m = 0; m < 4; m++) {
var ma = (m / 4) * Math.PI * 2;
ctx.fillStyle = m % 2 === 0 ? "#ffffff" : (surBouton ? "#f472b6" : "#38bdf8");
ctx.beginPath();
ctx.arc(Math.cos(ma) * rExt, Math.sin(ma) * rExt, m === 0 ? 2.1 : 1.4, 0, Math.PI * 2);
ctx.fill();
}
ctx.restore();
}
ctx.restore();
}
function _loopCur(){ animerCurseur(); requestAnimationFrame(_loopCur); } requestAnimationFrame(_loopCur);
})();

