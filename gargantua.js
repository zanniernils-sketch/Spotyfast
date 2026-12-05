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
      gDome.addColorStop(0, "rgba(255, 255, 255, 0.98)");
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
      ctx.strokeStyle = dG; ctx.lineWidth = (3.6 - rk * 1.9) * (1 + mid * 0.4);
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
      fG.addColorStop(0.45, "rgba(255, 255, 255, " + (0.98 - rf * 0.56) + ")");
      fG.addColorStop(0.62, rgba1(0.92 - rf * 0.55)); fG.addColorStop(0.80, rgba2(0.68 - rf * 0.42)); fG.addColorStop(1, rgba2(0));
      ctx.strokeStyle = fG; ctx.lineWidth = (4.2 - rf * 2.2) * (1 + bass * 0.48);
      ctx.beginPath(); ctx.ellipse(0, fY, frx, fry, 0, 0, Math.PI); ctx.stroke();
    }

    for (var p2 = 0; p2 < parts.length; p2++) {
      var pt = parts[p2]; pt.ang += pt.spd * (1.2 + bass * 2.6);
      var prx = R * (1.12 + pt.rN * 2.25 + bass * 0.16), px = Math.cos(pt.ang) * prx, py = Math.sin(pt.ang) * prx * openY + fY;
      if (Math.sin(pt.ang) < 0 && Math.hypot(px, py) < R * 0.98) continue;
      ctx.strokeStyle = pt.rN < 0.35 ? rgba1(0.9) : rgba2(0.85);
      ctx.lineWidth = pt.sz * (1 + high * 0.5);
      ctx.beginPath(); ctx.moveTo(Math.cos(pt.ang - pt.spd * 2.4) * prx, Math.sin(pt.ang - pt.spd * 2.4) * prx * openY + fY); ctx.lineTo(px, py); ctx.stroke();
    }

    var flares = [{ x: -R * 0.95, y: fY, s: 1.0 }, { x: R * 0.97, y: fY, s: 0.85 }];
    for (var fl = 0; fl < flares.length; fl++) {
      var ptF = flares[fl], radF = R * (0.55 + bass * 0.44) * ptF.s;
      var flG = ctx.createRadialGradient(ptF.x, ptF.y, 0, ptF.x, ptF.y, radF);
      flG.addColorStop(0, "rgba(255, 255, 255, 0.98)"); flG.addColorStop(0.32, rgba1(0.65)); flG.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = flG; ctx.beginPath(); ctx.arc(ptF.x, ptF.y, radF, 0, Math.PI * 2); ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over"; ctx.restore();
  } else if (modeVisu === "liquid") {
    ctx.strokeStyle = rgba1(1); ctx.lineWidth = 3.5; ctx.beginPath();
    for (var i = 0; i <= 96; i++) {
      var a = (i / 96) * Math.PI * 2, rad = 78 + (sSpec[i % 48] || 0) * 125 + bass * 38;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  } else if (modeVisu === "waves") {
    ctx.strokeStyle = rgba2(1); ctx.lineWidth = 3.5; ctx.beginPath();
    for (var j = 0; j < 48; j++) {
      var wx = (j / 47) * W, wy = cy + Math.sin(now * 4 + j * 0.35) * ((sSpec[j] || 0) * 165 + 4);
      if (j === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  } else if (modeVisu === "nebula") {
    var dxN = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
    var dyN = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
    var radBase = Math.min(W, H) * 0.25 + bass * 38;
    var rotY = now * 0.38 + dxN * 1.65;
    var rotX = Math.sin(now * 0.22) * 0.38 + dyN * 1.25;
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    if (bass > 0.52 && bass - lastB > 0.08 && ondes.length < 4) {
      ondes.push({ r: radBase * 0.35, a: 0.85 });
    }
    lastB = bass;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Nuages de gaz nebulaires volumetriques en rotation lente
    for (var cl = 0; cl < 5; cl++) {
      var angCl = now * (cl % 2 === 0 ? 0.18 : -0.14) + cl * 1.25;
      var distCl = radBase * (0.35 + (cl % 3) * 0.22);
      var clX = cx + Math.cos(angCl) * distCl * 1.25;
      var clY = cy + Math.sin(angCl) * distCl * 0.75;
      var clR = radBase * (0.75 + mid * 0.35);
      var clG = ctx.createRadialGradient(clX, clY, 4, clX, clY, clR);
      clG.addColorStop(0, cl % 2 === 0 ? rgba1(0.18 + bass * 0.16) : rgba2(0.18 + mid * 0.16));
      clG.addColorStop(0.55, cl % 2 === 0 ? rgba2(0.08) : rgba1(0.08));
      clG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = clG;
      ctx.beginPath(); ctx.arc(clX, clY, clR, 0, Math.PI * 2); ctx.fill();
    }

    // 2. Coeur stellaire incandescent central
    var coreG = ctx.createRadialGradient(cx, cy, 2, cx, cy, radBase * 1.15);
    coreG.addColorStop(0, "rgba(255, 255, 255, " + (0.45 + bass * 0.35) + ")");
    coreG.addColorStop(0.25, rgba1(0.42 + bass * 0.25));
    coreG.addColorStop(0.62, rgba2(0.18 + mid * 0.14));
    coreG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreG; ctx.beginPath(); ctx.arc(cx, cy, radBase * 1.15, 0, Math.PI * 2); ctx.fill();

    // 3. Anneaux gyroscopiques 3D autour de la nebuleuse
    for (var gr = 0; gr < 2; gr++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((gr === 0 ? 0.38 : -0.45) + dxN * 0.35);
      var rRing = radBase * (1.18 + gr * 0.24 + high * 0.14);
      var tiltY = Math.max(0.18, Math.abs(0.32 + dyN * 0.28 + Math.sin(now * 0.6 + gr) * 0.12));
      ctx.strokeStyle = gr === 0 ? rgba1(0.36 + high * 0.3) : rgba2(0.34 + mid * 0.28);
      ctx.lineWidth = 1.4 + high * 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rRing, rRing * tiltY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Ondes de choc sur les kicks
    for (var w = ondes.length - 1; w >= 0; w--) {
      var ow = ondes[w];
      ow.r += 4.2 + bass * 4.5;
      ow.a *= 0.93;
      if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
      ctx.strokeStyle = rgba1(ow.a * 0.65);
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, ow.r, 0, Math.PI * 2); ctx.stroke();
    }

    // 5. Projection 3D de 135 noeuds quantiques avec respiration organique
    var pts3D = [];
    var totalPts = 135;
    for (var n = 0; n < totalPts; n++) {
      var phi = Math.acos(1 - 2 * ((n + 0.5) / totalPts));
      var theta = Math.PI * (1 + Math.sqrt(5)) * n + Math.sin(now * 0.9 + n * 0.2) * 0.08;
      var sp = sSpec[n % 48] || 0;
      var couche = (n % 3 === 0) ? 0.55 : ((n % 3 === 1) ? 0.88 : 1.15);
      var rPt = radBase * couche * (0.82 + sp * 0.58);

      var x0 = rPt * Math.sin(phi) * Math.cos(theta);
      var y0 = rPt * Math.cos(phi);
      var z0 = rPt * Math.sin(phi) * Math.sin(theta);

      var x1 = x0 * cosY - z0 * sinY;
      var z1 = z0 * cosY + x0 * sinY;
      var y2 = y0 * cosX - z1 * sinX;
      var z2 = z1 * cosX + y0 * sinX;
      var persp = 480 / (480 + z2);
      pts3D.push({ x: cx + x1 * persp, y: cy + y2 * persp, z: z2, p: persp, sp: sp, idx: n });
    }

    // Tri de profondeur (Z-Sorting : du fond vers l'avant)
    pts3D.sort(function(a, b) { return b.z - a.z; });

    // 6. Filaments synaptiques et arcs electriques entre noeuds proches
    for (var a1 = 0; a1 < pts3D.length; a1++) {
      var pA = pts3D[a1];
      var depthA = Math.max(0.18, Math.min(1.0, (pA.p - 0.55) * 1.6));
      for (var a2 = a1 + 1; a2 < pts3D.length; a2++) {
        var pB = pts3D[a2];
        var dAB = Math.hypot(pA.x - pB.x, pA.y - pB.y);
        if (dAB < 56) {
          var ratio = 1 - dAB / 56;
          var excite = (pA.sp + pB.sp) * 0.5;
          if (excite > 0.34 && dAB < 44) {
            // Arc synaptique blanc incandescent sur les pics audio
            ctx.strokeStyle = "rgba(255, 255, 255, " + (ratio * depthA * 0.65) + ")";
            ctx.lineWidth = 1.4;
          } else {
            ctx.strokeStyle = (pA.idx % 2 === 0) ? rgba1(ratio * depthA * 0.38) : rgba2(ratio * depthA * 0.38);
            ctx.lineWidth = 0.85;
          }
          ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        }
      }

      // Etoile / Noeud lumineux avec halo de profondeur
      var rStar = Math.max(1.2, (2.1 + pA.sp * 4.4) * pA.p);
      if (pA.sp > 0.25 && depthA > 0.5) {
        var hG = ctx.createRadialGradient(pA.x, pA.y, 0, pA.x, pA.y, rStar * 3.4);
        hG.addColorStop(0, pA.idx % 2 === 0 ? rgba1(0.65 * depthA) : rgba2(0.65 * depthA));
        hG.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = hG;
        ctx.beginPath(); ctx.arc(pA.x, pA.y, rStar * 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = pA.idx % 3 === 0 ? "rgba(255, 255, 255, " + depthA + ")" : (pA.idx % 2 === 0 ? rgba1(depthA) : rgba2(depthA));
      ctx.beginPath(); ctx.arc(pA.x, pA.y, rStar, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (modeVisu === "dna") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var spanW = W * 0.74, startX = W * 0.13, ampH = H * (0.22 + bass * 0.12);
    for (var d = 0; d < 48; d++) {
      var tD = d / 47;
      var xD = startX + tD * spanW;
      var phase = tD * Math.PI * 3.2 - now * 2.6;
      var spD = sSpec[d] || 0;
      var rAmp = ampH * (0.75 + spD * 0.85);
      var y1 = cy + Math.sin(phase) * rAmp;
      var y2 = cy - Math.sin(phase) * rAmp;
      var z1 = Math.cos(phase);

      var gradBar = ctx.createLinearGradient(xD, y1, xD, y2);
      gradBar.addColorStop(0, rgba1(0.28 + spD * 0.55));
      gradBar.addColorStop(0.5, "rgba(255,255,255," + (0.15 + spD * 0.5) + ")");
      gradBar.addColorStop(1, rgba2(0.28 + spD * 0.55));
      ctx.strokeStyle = gradBar;
      ctx.lineWidth = 1.4 + spD * 2.4;
      ctx.beginPath(); ctx.moveTo(xD, y1); ctx.lineTo(xD, y2); ctx.stroke();

      ctx.fillStyle = rgba1(0.95);
      ctx.beginPath(); ctx.arc(xD, y1, Math.max(2, (3.4 + spD * 4.5) * (1 + z1 * 0.28)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba2(0.95);
      ctx.beginPath(); ctx.arc(xD, y2, Math.max(2, (3.4 + spD * 4.5) * (1 - z1 * 0.28)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (modeVisu === "prism") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    var maxR = Math.min(W, H) * 0.36;
    for (var ring = 0; ring < 6; ring++) {
      var rr = ring / 5;
      var sides = 6 + (ring % 2) * 2;
      var rPoly = maxR * (0.28 + rr * 0.72) + (sSpec[ring * 6] || 0) * 48 + bass * 26;
      ctx.save();
      ctx.rotate(now * (ring % 2 === 0 ? 0.35 : -0.28) + rr * 0.8);
      ctx.strokeStyle = ring % 2 === 0 ? rgba1(0.75 - rr * 0.35) : rgba2(0.75 - rr * 0.35);
      ctx.lineWidth = 2.4 - rr * 0.8 + high * 1.6;
      ctx.beginPath();
      for (var v = 0; v <= sides; v++) {
        var angV = (v / sides) * Math.PI * 2;
        var spV = 1 + (sSpec[(v * 5 + ring * 3) % 48] || 0) * 0.26;
        var vx = Math.cos(angV) * rPoly * spV;
        var vy = Math.sin(angV) * rPoly * spV;
        if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    var pCore = ctx.createRadialGradient(0, 0, 2, 0, 0, maxR * 0.55);
    pCore.addColorStop(0, "rgba(255,255,255," + (0.45 + bass * 0.4) + ")");
    pCore.addColorStop(0.45, rgba1(0.28));
    pCore.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = pCore; ctx.beginPath(); ctx.arc(0, 0, maxR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else {
    var bw = (W * 0.76) / 48, sx0 = W * 0.075;
    for (var b = 0; b < 48; b++) {
      var bh = Math.max(6, (sSpec[b] || 0) * (H * 0.82));
      ctx.fillStyle = b % 2 === 0 ? rgba1(0.95) : rgba2(0.95);
      ctx.fillRect(sx0 + b * bw, cy + 90 - bh, bw - 3, bh);
    }
  }
};
