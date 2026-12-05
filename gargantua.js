var bhRGB1 = { r: 254, g: 240, b: 138 }, bhRGB2 = { r: 249, g: 115, b: 22 };
function hexToRgb(h) {
  var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(h);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 255, g: 255, b: 255 };
}
window.majCouleursBH = function() {
  var c1 = document.getElementById("bh-col1"), c2 = document.getElementById("bh-col2");
  if (c1) bhRGB1 = hexToRgb(c1.value);
  if (c2) bhRGB2 = hexToRgb(c2.value);
};
function rgba1(a) { return "rgba(" + bhRGB1.r + "," + bhRGB1.g + "," + bhRGB1.b + "," + a + ")"; }
function rgba2(a) { return "rgba(" + bhRGB2.r + "," + bhRGB2.g + "," + bhRGB2.b + "," + a + ")"; }

window.animer = function() {
  for (var i = 0; i < 48; i++) { sSpec[i] += ((spec[i] || 0) - sSpec[i]) * 0.18; }
  bass = (sSpec[0] + sSpec[1] + sSpec[2] + sSpec[3]) * 0.25;
  mid = (sSpec[8] + sSpec[12] + sSpec[16] + sSpec[20]) * 0.25;
  high = (sSpec[28] + sSpec[34] + sSpec[40] + sSpec[45]) * 0.25;

  var cv = document.getElementById("visu-canvas");
  if (!cv) return;
  var W = cv.width = cv.clientWidth || 600, H = cv.height = cv.clientHeight || 360, ctx = cv.getContext("2d");
  if (gActif) { sMouseX += (gMouseX - sMouseX) * 0.075; sMouseY += (gMouseY - sMouseY) * 0.075; }
  ctx.clearRect(0, 0, W, H);
  var cx = W * 0.5, cy = H * 0.5, now = performance.now() * 0.001;

  if (modeVisu === "bh") {
    var dx = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
    var dy = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
    var bx = cx + dx * 45, by = cy + dy * 30;
    var R = Math.min(W, H) * 0.142 + bass * 24;
    var tilt = -0.17 + dx * 0.45;
    var openY = 0.22 + Math.abs(dy) * 0.24;

    var bg = ctx.createRadialGradient(bx, by, R * 0.6, bx, by, Math.max(W, H) * 0.68);
    bg.addColorStop(0, rgba1(0.36 + bass * 0.25));
    bg.addColorStop(0.28, rgba2(0.28 + mid * 0.18));
    bg.addColorStop(1, "rgba(2, 3, 8, 0)");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    for (var e = 0; e < etoiles.length; e++) {
      var st = etoiles[e], sx = st.x * W - dx * (14 + st.s * 8), sy = st.y * H - dy * (11 + st.s * 6);
      var vx = sx - bx, vy = sy - by, dist = Math.hypot(vx, vy) || 1;
      if (dist < R * 1.04) continue;
      if (dist < R * 3.1) {
        var bend = Math.pow(1 - dist / (R * 3.1), 2.1) * R * 0.85;
        sx += (vx / dist) * bend; sy += (vy / dist) * bend;
      }
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now * 2.3 + st.p));
      ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(sx, sy, st.s * (1 + high * 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); ctx.globalCompositeOperation = "lighter";

    for (var side = -1; side <= 1; side += 2) {
      ctx.save(); ctx.scale(1.0 + Math.abs(dx) * 0.08, side * (0.98 - Math.abs(dy) * 0.28));
      var gDome = ctx.createRadialGradient(0, -R * 0.08, R * 0.96, 0, -R * 0.08, R * (1.82 + mid * 0.22));
      gDome.addColorStop(0, "rgba(255, 255, 255, 0.72)");
      gDome.addColorStop(0.22, rgba1(0.88));
      gDome.addColorStop(0.50, rgba2(0.52 + bass * 0.22));
      gDome.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gDome; ctx.beginPath(); ctx.arc(0, -R * 0.05, R * (1.82 + mid * 0.22), Math.PI, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (var k = 20; k >= 0; k--) {
      var rk = k / 20, rx = R * (1.14 + rk * 2.35 + bass * 0.16), ry = rx * openY;
      var dG = ctx.createLinearGradient(-rx, 0, rx, 0);
      dG.addColorStop(0, rgba2(0)); dG.addColorStop(0.24, rgba2(0.68 - rk * 0.45));
      dG.addColorStop(0.50, rgba1(0.95 - rk * 0.58)); dG.addColorStop(0.76, rgba2(0.64 - rk * 0.42)); dG.addColorStop(1, rgba2(0));
      ctx.strokeStyle = dG; ctx.lineWidth = (1.75 - rk * 0.85) * (1 + mid * 0.32);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.shadowColor = rgba1(1); ctx.shadowBlur = 34 + bass * 35;
    ctx.fillStyle = "#010103"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.6 + high * 1.6; ctx.strokeStyle = "rgba(255, 255, 255, 0.96)"; ctx.stroke(); ctx.restore();

    ctx.globalCompositeOperation = "lighter";
    var fY = dy * R * 0.25;
    for (var f = 0; f <= 20; f++) {
      var rf = f / 20, frx = R * (1.10 + rf * 2.40 + bass * 0.18), fry = frx * openY;
      var fG = ctx.createLinearGradient(-frx, fY, frx, fY);
      fG.addColorStop(0, rgba2(0)); fG.addColorStop(0.22, rgba2(0.75 - rf * 0.46));
      fG.addColorStop(0.20, "rgba(255, 255, 255, " + ((0.48 - rf * 0.34) * (0.45 + 0.55 * Math.sin(rf * 32 - now * 6.5 + f))) + ")");
      fG.addColorStop(0.62, rgba1(0.92 - rf * 0.55)); fG.addColorStop(0.80, rgba2(0.68 - rf * 0.42)); fG.addColorStop(1, rgba2(0));
      ctx.strokeStyle = fG; ctx.lineWidth = (1.75 - rf * 0.85) * (1 + bass * 0.35);
      ctx.beginPath(); ctx.ellipse(0, fY, frx, fry, 0, 0, Math.PI); ctx.stroke();
    }

    for (var p2 = 0; p2 < parts.length; p2++) {
      var pt = parts[p2]; pt.ang += pt.spd * (1.2 + bass * 2.6);
      var prx = R * (1.12 + pt.rN * 2.25 + bass * 0.16), px = Math.cos(pt.ang) * prx, py = Math.sin(pt.ang) * prx * openY + fY;
      if (Math.sin(pt.ang) < 0 && Math.hypot(px, py) < R * 0.98) continue;
      ctx.strokeStyle = px < -R * 0.5 ? "rgba(255,255,255,0.92)" : (pt.rN < 0.35 ? rgba1(0.88) : rgba2(0.55));
      ctx.lineWidth = pt.sz * (1 + high * 0.5);
      ctx.beginPath(); ctx.moveTo(Math.cos(pt.ang - pt.spd * 2.4) * prx, Math.sin(pt.ang - pt.spd * 2.4) * prx * openY + fY); ctx.lineTo(px, py); ctx.stroke();
    }

    var flares = [{ x: -R * 0.95, y: fY, s: 1.0 }, { x: R * 0.97, y: fY, s: 0.85 }];
    for (var fl = 0; fl < flares.length; fl++) {
      var ptF = flares[fl], radF = R * (0.55 + bass * 0.44) * ptF.s;
      var flG = ctx.createRadialGradient(ptF.x, ptF.y, 0, ptF.x, ptF.y, radF);
      flG.addColorStop(0, "rgba(255, 255, 255, 0.72)"); flG.addColorStop(0.32, rgba1(0.65)); flG.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = flG; ctx.beginPath(); ctx.arc(ptF.x, ptF.y, radF, 0, Math.PI * 2); ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over"; ctx.restore();
  } else if (modeVisu === "liquid") {
    var dxL = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
    var dyL = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
    var lx = cx + dxL * 75, ly = cy + dyL * 50;
    var baseR = Math.min(W, H) * 0.21 + bass * 32;

    if (bass > 0.52 && bass - lastB > 0.08 && ondes.length < 4) ondes.push({ r: baseR * 0.85, a: 0.85 });
    lastB = bass;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Halo atmospherique ferrofluide
    var haloL = ctx.createRadialGradient(lx, ly, baseR * 0.15, lx, ly, baseR * 2.15);
    haloL.addColorStop(0, rgba1(0.32 + bass * 0.26));
    haloL.addColorStop(0.45, rgba2(0.18 + mid * 0.16));
    haloL.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = haloL; ctx.beginPath(); ctx.arc(lx, ly, baseR * 2.15, 0, Math.PI * 2); ctx.fill();

    // 2. Coeur stellaire pulsant au centre de l'anneau
    var coreL = ctx.createRadialGradient(lx, ly, 2, lx, ly, baseR * (0.65 + bass * 0.25));
    coreL.addColorStop(0, "rgba(255, 255, 255, " + (0.45 + bass * 0.35) + ")");
    coreL.addColorStop(0.35, rgba1(0.28 + mid * 0.20));
    coreL.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreL; ctx.beginPath(); ctx.arc(lx, ly, baseR * (0.65 + bass * 0.25), 0, Math.PI * 2); ctx.fill();

    // 3. Ondes de choc circulaires sur les kicks
    for (var w = ondes.length - 1; w >= 0; w--) {
      var ow = ondes[w];
      ow.r += 4.5 + bass * 4.5;
      ow.a *= 0.92;
      if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
      ctx.strokeStyle = rgba1(ow.a * 0.65);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(lx, ly, ow.r, 0, Math.PI * 2); ctx.stroke();
    }

    // 4. Quatre membranes liquides Bezier entrelacees
    for (var layer = 0; layer < 4; layer++) {
      var ptsL = [], nbPts = 72;
      for (var k = 0; k < nbPts; k++) {
        var a = (k / nbPts) * Math.PI * 2;
        var spIdx = Math.floor((k / nbPts) * 48);
        var spL = sSpec[spIdx] || 0;
        var w1 = Math.sin(a * (3 + layer) + now * (2.4 - layer * 0.45)) * (9 + mid * 16);
        var w2 = Math.cos(a * (5 - layer) - now * (1.8 + layer * 0.3)) * (5 + high * 12);
        var rad = baseR * (0.88 + layer * 0.09) + spL * (72 - layer * 12) + w1 + w2;
        ptsL.push({ x: lx + Math.cos(a) * rad, y: ly + Math.sin(a) * rad });
      }

      if (layer === 0) {
        var fillGrad = ctx.createRadialGradient(lx, ly, baseR * 0.3, lx, ly, baseR * 1.45);
        fillGrad.addColorStop(0, rgba1(0.14 + bass * 0.14));
        fillGrad.addColorStop(1, rgba2(0.04));
        ctx.fillStyle = fillGrad;
      }

      ctx.strokeStyle = layer === 0 ? "rgba(255,255,255,0.95)" : (layer % 2 === 1 ? rgba1(0.85 - layer * 0.12) : rgba2(0.85 - layer * 0.12));
      ctx.lineWidth = 3.4 - layer * 0.55;
      ctx.beginPath();
      for (var p = 0; p < nbPts; p++) {
        var cP = ptsL[p], nP = ptsL[(p + 1) % nbPts];
        if (p === 0) ctx.moveTo((ptsL[nbPts - 1].x + cP.x) * 0.5, (ptsL[nbPts - 1].y + cP.y) * 0.5);
        ctx.quadraticCurveTo(cP.x, cP.y, (cP.x + nP.x) * 0.5, (cP.y + nP.y) * 0.5);
      }
      ctx.closePath();
      if (layer === 0) ctx.fill();
      ctx.stroke();
    }

    // 5. Couronne de 48 particules orbitales reactives
    for (var pt = 0; pt < 48; pt++) {
      var angPt = (pt / 48) * Math.PI * 2 + now * 0.55;
      var spP = sSpec[pt] || 0;
      var rOrb = baseR * 1.38 + spP * 85 + Math.sin(now * 3 + pt) * 8;
      var px = lx + Math.cos(angPt) * rOrb, py = ly + Math.sin(angPt) * rOrb;
      ctx.fillStyle = pt % 3 === 0 ? "rgba(255,255,255,0.9)" : (pt % 2 === 0 ? rgba1(0.85) : rgba2(0.85));
      ctx.beginPath(); ctx.arc(px, py, 1.3 + spP * 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

  } else {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var wSpan = W * 0.88, wStart = W * 0.06;

    // 1. Halo d'aurore boreale en arriere-plan
    var aurG = ctx.createLinearGradient(wStart, cy - 130, wStart + wSpan, cy + 130);
    aurG.addColorStop(0, "rgba(0,0,0,0)");
    aurG.addColorStop(0.25, rgba1(0.14 + bass * 0.14));
    aurG.addColorStop(0.5, rgba2(0.18 + mid * 0.16));
    aurG.addColorStop(0.75, rgba1(0.14 + bass * 0.14));
    aurG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aurG;
    ctx.fillRect(wStart, cy - 140, wSpan, 280);

    // 2. Ligne d'horizon lumineuse centrale
    var horG = ctx.createLinearGradient(wStart, cy, wStart + wSpan, cy);
    horG.addColorStop(0, "rgba(0,0,0,0)");
    horG.addColorStop(0.5, "rgba(255,255,255,0.45)");
    horG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.strokeStyle = horG; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(wStart, cy); ctx.lineTo(wStart + wSpan, cy); ctx.stroke();

    // 3. Sept nappes d'ondes harmoniques lissees par courbes de Bezier + remplissage aurore
    for (var wv = 0; wv < 7; wv++) {
      var tW = wv / 6;
      var ptsW = [];
      for (var j = 0; j < 48; j++) {
        var uW = j / 47;
        var envW = Math.pow(Math.sin(uW * Math.PI), 1.15);
        var wx = wStart + uW * wSpan;
        var spW = sSpec[j] || 0;
        var freq1 = Math.sin(now * (3.8 - wv * 0.32) + j * 0.25 + wv * 0.85);
        var freq2 = Math.cos(now * (2.2 + wv * 0.25) - j * 0.16) * 0.35;
        var wy = cy + (freq1 + freq2) * (spW * 155 + 8 + bass * 26) * envW * (1 - tW * 0.22);
        ptsW.push({ x: wx, y: wy, sp: spW });
      }

      // Remplissage translucide entre l'onde et l'horizon sur les 2 premieres nappes
      if (wv < 2) {
        var fillW = ctx.createLinearGradient(0, cy - 140, 0, cy + 140);
        fillW.addColorStop(0, wv === 0 ? rgba1(0.24) : rgba2(0.20));
        fillW.addColorStop(0.5, "rgba(255,255,255,0.04)");
        fillW.addColorStop(1, wv === 0 ? rgba2(0.24) : rgba1(0.20));
        ctx.fillStyle = fillW;
        ctx.beginPath();
        ctx.moveTo(ptsW[0].x, cy);
        for (var fw = 0; fw < ptsW.length - 1; fw++) {
          var xm = (ptsW[fw].x + ptsW[fw + 1].x) * 0.5;
          var ym = (ptsW[fw].y + ptsW[fw + 1].y) * 0.5;
          ctx.quadraticCurveTo(ptsW[fw].x, ptsW[fw].y, xm, ym);
        }
        ctx.lineTo(ptsW[ptsW.length - 1].x, cy);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = wv === 0 ? "rgba(255,255,255,0.95)" : (wv % 2 === 1 ? rgba1(0.82 - tW * 0.42) : rgba2(0.82 - tW * 0.42));
      ctx.lineWidth = 3.4 - tW * 1.9;
      ctx.beginPath();
      ctx.moveTo(ptsW[0].x, ptsW[0].y);
      for (var sw = 0; sw < ptsW.length - 1; sw++) {
        var xc = (ptsW[sw].x + ptsW[sw + 1].x) * 0.5;
        var yc = (ptsW[sw].y + ptsW[sw + 1].y) * 0.5;
        ctx.quadraticCurveTo(ptsW[sw].x, ptsW[sw].y, xc, yc);
      }
      ctx.lineTo(ptsW[ptsW.length - 1].x, ptsW[ptsW.length - 1].y);
      ctx.stroke();

      // Etincelles lumineuses sur les cretes de l'onde principale
      if (wv === 0) {
        for (var spk = 2; spk < ptsW.length - 2; spk += 2) {
          if (ptsW[spk].sp > 0.25) {
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            ctx.beginPath(); ctx.arc(ptsW[spk].x, ptsW[spk].y, 1.5 + ptsW[spk].sp * 2.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }
};
