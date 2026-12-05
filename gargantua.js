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
  } else if (modeVisu === "nebula") {
    var dxN = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
    var dyN = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
    var nbX = cx + dxN * 95, nbY = cy + dyN * 65, radBase = Math.min(W, H) * 0.285 + bass * 34;
    var rotY = now * 0.26 + dxN * 1.75, rotX = Math.sin(now * 0.17) * 0.36 + dyN * 1.30;
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    ctx.save();
    var deepBg = ctx.createRadialGradient(nbX, nbY, radBase * 0.08, nbX, nbY, radBase * 1.78);
    deepBg.addColorStop(0, rgba1(0.18 + bass * 0.12)); deepBg.addColorStop(0.42, rgba2(0.15 + mid * 0.11)); deepBg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = deepBg; ctx.beginPath(); ctx.arc(nbX, nbY, radBase * 1.78, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    for (var cl = 0; cl < 24; cl++) {
      var tCl = cl / 24, angCl = tCl * Math.PI * 4.0 + now * 0.15, rCl3D = radBase * (0.20 + tCl * 1.02);
      var gx0 = Math.cos(angCl) * rCl3D * 1.28, gy0 = Math.sin(angCl * 1.6) * radBase * 0.40, gz0 = Math.sin(angCl) * rCl3D * 1.28;
      var gx1 = gx0 * cosY - gz0 * sinY, gz1 = gz0 * cosY + gx0 * sinY, gy2 = gy0 * cosX - gz1 * sinX, gz2 = gz1 * cosX + gy0 * sinX;
      var pG = 520 / (520 + gz2), clX = nbX + gx1 * pG, clY = nbY + gy2 * pG, clR = radBase * (0.32 + (cl % 4) * 0.10 + mid * 0.18) * pG;
      var alphaCl = (0.068 + bass * 0.048) * Math.min(1.2, pG), clGrad = ctx.createRadialGradient(clX, clY, 2, clX, clY, clR);
      clGrad.addColorStop(0, cl % 2 === 0 ? rgba1(alphaCl) : rgba2(alphaCl)); clGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = clGrad; ctx.beginPath(); ctx.arc(clX, clY, clR, 0, Math.PI * 2); ctx.fill();
    }

    for (var arm = 0; arm < 6; arm++) {
      var estP = arm < 3, bIdx = arm % 3; ctx.beginPath();
      for (var stp = 0; stp <= 58; stp++) {
        var tS = stp / 58, angS = tS * Math.PI * 2.5 + bIdx * (Math.PI * 2 / 3) + (estP ? 0 : 0.18) - now * 0.34;
        var radS = radBase * (0.13 + tS * 1.22 + (sSpec[(stp + arm * 9) % 48] || 0) * 0.18);
        var sx0 = Math.cos(angS) * radS * 1.22, sy0 = Math.sin(angS * 1.35) * radBase * 0.28 * (bIdx - 1), sz0 = Math.sin(angS) * radS * 1.22;
        var sx1 = sx0 * cosY - sz0 * sinY, sz1 = sz0 * cosY + sx0 * sinY, sy2 = sy0 * cosX - sz1 * sinX, sz2 = sz1 * cosX + sy0 * sinX;
        var pS = 520 / (520 + sz2); if (stp === 0) ctx.moveTo(nbX + sx1 * pS, nbY + sy2 * pS); else ctx.lineTo(nbX + sx1 * pS, nbY + sy2 * pS);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgba1((estP ? 0.24 : 0.14) + bass * 0.18) : rgba2((estP ? 0.24 : 0.14) + mid * 0.18);
      ctx.lineWidth = (estP ? 1.8 : 0.9) + bass * 1.2; ctx.stroke();
    }
    var coreR = radBase * (0.26 + bass * 0.14), coreG = ctx.createRadialGradient(nbX, nbY, 1, nbX, nbY, coreR);
    coreG.addColorStop(0, "rgba(255,255,255,0.92)"); coreG.addColorStop(0.25, rgba1(0.48 + bass * 0.25)); coreG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreG; ctx.beginPath(); ctx.arc(nbX, nbY, coreR, 0, Math.PI * 2); ctx.fill();
    var pts3D = [];
    for (var n = 0; n < 300; n++) {
      var sp = sSpec[n % 48] || 0, phi = Math.acos(1 - 2 * ((n + 0.5) / 300)), theta = Math.PI * (1 + Math.sqrt(5)) * n + Math.sin(now * 0.65 + n * 0.18) * 0.08;
      var estD = (n % 3 !== 0), couche = 0.22 + ((n * 37) % 100) / 100 * 1.32, rPt = radBase * couche * (0.85 + sp * 0.45);
      var x0 = rPt * Math.sin(phi) * Math.cos(theta) * (estD ? 1.28 : 0.96), y0 = rPt * Math.cos(phi) * (estD ? 0.56 : 0.96), z0 = rPt * Math.sin(phi) * Math.sin(theta) * (estD ? 1.28 : 0.96);
      var x1 = x0 * cosY - z0 * sinY, z1 = z0 * cosY + x0 * sinY, y2 = y0 * cosX - z1 * sinX, z2 = z1 * cosX + y0 * sinX, persp = 520 / (520 + z2);
      pts3D.push({ x: nbX + x1 * persp, y: nbY + y2 * persp, z: z2, p: persp, sp: sp, idx: n });
    }
    pts3D.sort(function(a, b) { return b.z - a.z; });
    for (var a1 = 0; a1 < pts3D.length; a1++) {
      var pA = pts3D[a1], depthA = Math.max(0.14, Math.min(0.96, (pA.p - 0.52) * 1.6)), estG = (pA.idx % 21 === 0), rStar = (estG ? 2.2 + pA.sp * 2.8 : 0.7 + pA.sp * 1.8) * pA.p;
      if (estG && depthA > 0.45) {
        var spL = rStar * (3.5 + high * 2.6); ctx.strokeStyle = "rgba(255,255,255," + (depthA * 0.62) + ")"; ctx.lineWidth = 0.65;
        for (var spk = 0; spk < 3; spk++) { var aSpk = (spk * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(pA.x - Math.cos(aSpk) * spL, pA.y - Math.sin(aSpk) * spL); ctx.lineTo(pA.x + Math.cos(aSpk) * spL, pA.y + Math.sin(aSpk) * spL); ctx.stroke(); }
      }
      ctx.fillStyle = (pA.idx % 4 === 0) ? "rgba(255,255,255," + depthA + ")" : (pA.idx % 2 === 0 ? rgba1(depthA) : rgba2(depthA));
      ctx.beginPath(); ctx.arc(pA.x, pA.y, Math.max(0.65, rStar), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

  } else if (modeVisu === "nebula") {
    var dxN = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
    var dyN = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
    var nbX = cx + dxN * 95, nbY = cy + dyN * 65, radBase = Math.min(W, H) * 0.285 + bass * 34;
    var rotY = now * 0.26 + dxN * 1.75, rotX = Math.sin(now * 0.17) * 0.36 + dyN * 1.30;
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    ctx.save();
    var deepBg = ctx.createRadialGradient(nbX, nbY, radBase * 0.08, nbX, nbY, radBase * 1.78);
    deepBg.addColorStop(0, rgba1(0.18 + bass * 0.12)); deepBg.addColorStop(0.42, rgba2(0.15 + mid * 0.11)); deepBg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = deepBg; ctx.beginPath(); ctx.arc(nbX, nbY, radBase * 1.78, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    for (var cl = 0; cl < 24; cl++) {
      var tCl = cl / 24, angCl = tCl * Math.PI * 4.0 + now * 0.15, rCl3D = radBase * (0.20 + tCl * 1.02);
      var gx0 = Math.cos(angCl) * rCl3D * 1.28, gy0 = Math.sin(angCl * 1.6) * radBase * 0.40, gz0 = Math.sin(angCl) * rCl3D * 1.28;
      var gx1 = gx0 * cosY - gz0 * sinY, gz1 = gz0 * cosY + gx0 * sinY, gy2 = gy0 * cosX - gz1 * sinX, gz2 = gz1 * cosX + gy0 * sinX;
      var pG = 520 / (520 + gz2), clX = nbX + gx1 * pG, clY = nbY + gy2 * pG, clR = radBase * (0.32 + (cl % 4) * 0.10 + mid * 0.18) * pG;
      var alphaCl = (0.068 + bass * 0.048) * Math.min(1.2, pG), clGrad = ctx.createRadialGradient(clX, clY, 2, clX, clY, clR);
      clGrad.addColorStop(0, cl % 2 === 0 ? rgba1(alphaCl) : rgba2(alphaCl)); clGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = clGrad; ctx.beginPath(); ctx.arc(clX, clY, clR, 0, Math.PI * 2); ctx.fill();
    }

    for (var arm = 0; arm < 6; arm++) {
      var estP = arm < 3, bIdx = arm % 3; ctx.beginPath();
      for (var stp = 0; stp <= 58; stp++) {
        var tS = stp / 58, angS = tS * Math.PI * 2.5 + bIdx * (Math.PI * 2 / 3) + (estP ? 0 : 0.18) - now * 0.34;
        var radS = radBase * (0.13 + tS * 1.22 + (sSpec[(stp + arm * 9) % 48] || 0) * 0.18);
        var sx0 = Math.cos(angS) * radS * 1.22, sy0 = Math.sin(angS * 1.35) * radBase * 0.28 * (bIdx - 1), sz0 = Math.sin(angS) * radS * 1.22;
        var sx1 = sx0 * cosY - sz0 * sinY, sz1 = sz0 * cosY + sx0 * sinY, sy2 = sy0 * cosX - sz1 * sinX, sz2 = sz1 * cosX + sy0 * sinX;
        var pS = 520 / (520 + sz2); if (stp === 0) ctx.moveTo(nbX + sx1 * pS, nbY + sy2 * pS); else ctx.lineTo(nbX + sx1 * pS, nbY + sy2 * pS);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgba1((estP ? 0.24 : 0.14) + bass * 0.18) : rgba2((estP ? 0.24 : 0.14) + mid * 0.18);
      ctx.lineWidth = (estP ? 1.8 : 0.9) + bass * 1.2; ctx.stroke();
    }
    var coreR = radBase * (0.26 + bass * 0.14), coreG = ctx.createRadialGradient(nbX, nbY, 1, nbX, nbY, coreR);
    coreG.addColorStop(0, "rgba(255,255,255,0.92)"); coreG.addColorStop(0.25, rgba1(0.48 + bass * 0.25)); coreG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreG; ctx.beginPath(); ctx.arc(nbX, nbY, coreR, 0, Math.PI * 2); ctx.fill();
    var pts3D = [];
    for (var n = 0; n < 300; n++) {
      var sp = sSpec[n % 48] || 0, phi = Math.acos(1 - 2 * ((n + 0.5) / 300)), theta = Math.PI * (1 + Math.sqrt(5)) * n + Math.sin(now * 0.65 + n * 0.18) * 0.08;
      var estD = (n % 3 !== 0), couche = 0.22 + ((n * 37) % 100) / 100 * 1.32, rPt = radBase * couche * (0.85 + sp * 0.45);
      var x0 = rPt * Math.sin(phi) * Math.cos(theta) * (estD ? 1.28 : 0.96), y0 = rPt * Math.cos(phi) * (estD ? 0.56 : 0.96), z0 = rPt * Math.sin(phi) * Math.sin(theta) * (estD ? 1.28 : 0.96);
      var x1 = x0 * cosY - z0 * sinY, z1 = z0 * cosY + x0 * sinY, y2 = y0 * cosX - z1 * sinX, z2 = z1 * cosX + y0 * sinX, persp = 520 / (520 + z2);
      pts3D.push({ x: nbX + x1 * persp, y: nbY + y2 * persp, z: z2, p: persp, sp: sp, idx: n });
    }
    pts3D.sort(function(a, b) { return b.z - a.z; });
    for (var a1 = 0; a1 < pts3D.length; a1++) {
      var pA = pts3D[a1], depthA = Math.max(0.14, Math.min(0.96, (pA.p - 0.52) * 1.6)), estG = (pA.idx % 21 === 0), rStar = (estG ? 2.2 + pA.sp * 2.8 : 0.7 + pA.sp * 1.8) * pA.p;
      if (estG && depthA > 0.45) {
        var spL = rStar * (3.5 + high * 2.6); ctx.strokeStyle = "rgba(255,255,255," + (depthA * 0.62) + ")"; ctx.lineWidth = 0.65;
        for (var spk = 0; spk < 3; spk++) { var aSpk = (spk * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(pA.x - Math.cos(aSpk) * spL, pA.y - Math.sin(aSpk) * spL); ctx.lineTo(pA.x + Math.cos(aSpk) * spL, pA.y + Math.sin(aSpk) * spL); ctx.stroke(); }
      }
      ctx.fillStyle = (pA.idx % 4 === 0) ? "rgba(255,255,255," + depthA + ")" : (pA.idx % 2 === 0 ? rgba1(depthA) : rgba2(depthA));
      ctx.beginPath(); ctx.arc(pA.x, pA.y, Math.max(0.65, rStar), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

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
