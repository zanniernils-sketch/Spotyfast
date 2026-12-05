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
    var radBase = Math.min(W, H) * 0.285 + bass * 34;
    var rotY = now * 0.26 + dxN * 1.75;
    var rotX = Math.sin(now * 0.17) * 0.36 + dyN * 1.30;
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    if (bass > 0.52 && bass - lastB > 0.09 && ondes.length < 4) {
      ondes.push({ r: radBase * 0.16, a: 0.78 });
    }
    lastB = bass;

    ctx.save();

    // 1. Halo cosmique profond multicouche
    var deepBg = ctx.createRadialGradient(cx, cy, radBase * 0.08, cx, cy, radBase * 1.75);
    deepBg.addColorStop(0, rgba1(0.18 + bass * 0.12));
    deepBg.addColorStop(0.42, rgba2(0.15 + mid * 0.11));
    deepBg.addColorStop(0.78, rgba1(0.05));
    deepBg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = deepBg;
    ctx.beginPath(); ctx.arc(cx, cy, radBase * 1.75, 0, Math.PI * 2); ctx.fill();

    ctx.globalCompositeOperation = "lighter";

    // 2. Volutes de gaz nebulaire en 3D (24 nuages organiques)
    for (var cl = 0; cl < 24; cl++) {
      var tCl = cl / 24;
      var angCl = tCl * Math.PI * 4.0 + now * 0.15;
      var rCl3D = radBase * (0.20 + tCl * 1.02);
      var gx0 = Math.cos(angCl) * rCl3D * 1.28;
      var gy0 = Math.sin(angCl * 1.6) * radBase * 0.40;
      var gz0 = Math.sin(angCl) * rCl3D * 1.28;

      var gx1 = gx0 * cosY - gz0 * sinY;
      var gz1 = gz0 * cosY + gx0 * sinY;
      var gy2 = gy0 * cosX - gz1 * sinX;
      var gz2 = gz1 * cosX + gy0 * sinX;
      var pG = 520 / (520 + gz2);

      var clX = cx + gx1 * pG;
      var clY = cy + gy2 * pG;
      var clR = radBase * (0.32 + (cl % 4) * 0.10 + mid * 0.18) * pG;
      var alphaCl = (0.068 + bass * 0.048) * Math.min(1.2, pG);

      var clGrad = ctx.createRadialGradient(clX, clY, 2, clX, clY, clR);
      clGrad.addColorStop(0, cl % 2 === 0 ? rgba1(alphaCl) : rgba2(alphaCl));
      clGrad.addColorStop(0.55, cl % 2 === 0 ? rgba2(alphaCl * 0.45) : rgba1(alphaCl * 0.45));
      clGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = clGrad;
      ctx.beginPath(); ctx.arc(clX, clY, clR, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Poussieres sombres d'absorption (Dark Lanes) pour le contraste 3D James Webb
    ctx.globalCompositeOperation = "source-over";
    for (var dl = 0; dl < 3; dl++) {
      ctx.beginPath();
      for (var sDl = 0; sDl <= 40; sDl++) {
        var tD = sDl / 40;
        var angD = tD * Math.PI * 2.2 + dl * (Math.PI * 2 / 3) + 0.35 - now * 0.32;
        var radD = radBase * (0.24 + tD * 1.05);
        var dx0 = Math.cos(angD) * radD * 1.2;
        var dy0 = Math.sin(angD * 1.2) * radBase * 0.22 * (dl - 1);
        var dz0 = Math.sin(angD) * radD * 1.2;

        var dx1 = dx0 * cosY - dz0 * sinY;
        var dz1 = dz0 * cosY + dx0 * sinY;
        var dy2 = dy0 * cosX - dz1 * sinX;
        var dz2 = dz1 * cosX + dy0 * sinX;
        var pD = 520 / (520 + dz2);
        var pxD = cx + dx1 * pD, pyD = cy + dy2 * pD;
        if (sDl === 0) ctx.moveTo(pxD, pyD); else ctx.lineTo(pxD, pyD);
      }
      ctx.strokeStyle = "rgba(4, 5, 12, 0.38)";
      ctx.lineWidth = 7.5;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "lighter";

    // 4. Filaments de plasma doubles (3 bras galactiques principaux + 3 brins fins)
    for (var arm = 0; arm < 6; arm++) {
      var estPrincipal = arm < 3;
      var baseIdx = arm % 3;
      ctx.beginPath();
      for (var stp = 0; stp <= 58; stp++) {
        var tS = stp / 58;
        var angS = tS * Math.PI * 2.5 + baseIdx * (Math.PI * 2 / 3) + (estPrincipal ? 0 : 0.18) - now * 0.34;
        var spArm = sSpec[(stp + arm * 9) % 48] || 0;
        var radS = radBase * (0.13 + tS * 1.22 + spArm * (estPrincipal ? 0.15 : 0.22));
        var sx0 = Math.cos(angS) * radS * 1.22;
        var sy0 = Math.sin(angS * 1.35) * radBase * 0.28 * (baseIdx - 1);
        var sz0 = Math.sin(angS) * radS * 1.22;

        var sx1 = sx0 * cosY - sz0 * sinY;
        var sz1 = sz0 * cosY + sx0 * sinY;
        var sy2 = sy0 * cosX - sz1 * sinX;
        var sz2 = sz1 * cosX + sy0 * sinX;
        var pS = 520 / (520 + sz2);
        var pxS = cx + sx1 * pS, pyS = cy + sy2 * pS;
        if (stp === 0) ctx.moveTo(pxS, pyS); else ctx.lineTo(pxS, pyS);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgba1((estPrincipal ? 0.24 : 0.14) + bass * 0.18) : rgba2((estPrincipal ? 0.24 : 0.14) + mid * 0.18);
      ctx.lineWidth = (estPrincipal ? 1.8 : 0.9) + bass * (estPrincipal ? 1.5 : 0.8);
      ctx.stroke();
    }

    // 5. Coeur de pulsar cisele + double flare anamorphique croise
    var coreR = radBase * (0.26 + bass * 0.14);
    var coreG = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR);
    coreG.addColorStop(0, "rgba(255, 255, 255, 0.90)");
    coreG.addColorStop(0.22, rgba1(0.48 + bass * 0.25));
    coreG.addColorStop(0.65, rgba2(0.16));
    coreG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreG; ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, Math.PI * 2); ctx.fill();

    var flareW = radBase * (1.65 + bass * 0.90);
    var anamG = ctx.createLinearGradient(cx - flareW, cy, cx + flareW, cy);
    anamG.addColorStop(0, "rgba(0,0,0,0)");
    anamG.addColorStop(0.35, rgba1(0.20 + high * 0.22));
    anamG.addColorStop(0.50, "rgba(255, 255, 255, " + (0.60 + bass * 0.35) + ")");
    anamG.addColorStop(0.65, rgba2(0.20 + high * 0.22));
    anamG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = anamG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, flareW, 1.3 + bass * 1.8, dxN * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // 6. Ondes de choc fines sur les kicks
    for (var w = ondes.length - 1; w >= 0; w--) {
      var ow = ondes[w];
      ow.r += 4.2 + bass * 4.0;
      ow.a *= 0.93;
      if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
      ctx.strokeStyle = rgba1(ow.a * 0.45);
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, ow.r, 0, Math.PI * 2); ctx.stroke();
    }

    // 7. Amas de 360 etoiles et poussieres stellaires spirales en 3D (Z-Sorted)
    var pts3D = [];
    var totalPts = 360;
    for (var n = 0; n < totalPts; n++) {
      var sp = sSpec[n % 48] || 0;
      var x0, y0, z0;
      if (n < 120) {
        // Poussiere stellaire suivant exactement les 3 bras spiraux
        var bIdx = n % 3;
        var tB = (n / 120);
        var angB = tB * Math.PI * 2.5 + bIdx * (Math.PI * 2 / 3) - now * 0.34 + ((n * 17) % 10 - 5) * 0.04;
        var radB = radBase * (0.16 + tB * 1.22 + sp * 0.16);
        x0 = Math.cos(angB) * radB * 1.22;
        y0 = Math.sin(angB * 1.35) * radBase * 0.28 * (bIdx - 1) + ((n * 29) % 10 - 5) * 2.2;
        z0 = Math.sin(angB) * radB * 1.22;
      } else {
        // Halo spherique d'etoiles et amas profonds
        var idxH = n - 120;
        var phi = Math.acos(1 - 2 * ((idxH + 0.5) / 240));
        var theta = Math.PI * (1 + Math.sqrt(5)) * idxH + Math.sin(now * 0.65 + idxH * 0.18) * 0.08;
        var estDisque = (idxH % 3 !== 0);
        var couche = 0.22 + ((idxH * 37) % 100) / 100 * 1.32;
        var rPt = radBase * couche * (0.85 + sp * 0.45);
        x0 = rPt * Math.sin(phi) * Math.cos(theta) * (estDisque ? 1.28 : 0.96);
        y0 = rPt * Math.cos(phi) * (estDisque ? 0.56 : 0.96);
        z0 = rPt * Math.sin(phi) * Math.sin(theta) * (estDisque ? 1.28 : 0.96);
      }

      var x1 = x0 * cosY - z0 * sinY;
      var z1 = z0 * cosY + x0 * sinY;
      var y2 = y0 * cosX - z1 * sinX;
      var z2 = z1 * cosX + y0 * sinX;
      var persp = 520 / (520 + z2);
      pts3D.push({ x: cx + x1 * persp, y: cy + y2 * persp, z: z2, p: persp, sp: sp, idx: n });
    }

    pts3D.sort(function(a, b) { return b.z - a.z; });

    // 8. Constellations fines, arcs de choc et etoiles a aigrettes James Webb
    for (var a1 = 0; a1 < pts3D.length; a1++) {
      var pA = pts3D[a1];
      var depthA = Math.max(0.14, Math.min(0.96, (pA.p - 0.52) * 1.6));

      for (var a2 = a1 + 1; a2 < Math.min(pts3D.length, a1 + 24); a2++) {
        var pB = pts3D[a2];
        var dAB = Math.hypot(pA.x - pB.x, pA.y - pB.y);
        if (dAB < 40) {
          var ratio = 1 - dAB / 40;
          ctx.strokeStyle = (pA.idx % 2 === 0) ? rgba1(ratio * depthA * 0.24) : rgba2(ratio * depthA * 0.24);
          ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        }
      }

      var estGeante = (pA.idx % 21 === 0);
      var rStar = (estGeante ? 2.2 + pA.sp * 2.8 : 0.7 + pA.sp * 1.8) * pA.p;

      if (estGeante && depthA > 0.45) {
        var hG = ctx.createRadialGradient(pA.x, pA.y, 0, pA.x, pA.y, rStar * 4.8);
        hG.addColorStop(0, pA.idx % 2 === 0 ? rgba1(0.60 * depthA) : rgba2(0.60 * depthA));
        hG.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = hG;
        ctx.beginPath(); ctx.arc(pA.x, pA.y, rStar * 4.8, 0, Math.PI * 2); ctx.fill();

        // Arc de choc devant l'etoile geante
        ctx.strokeStyle = pA.idx % 2 === 0 ? rgba1(depthA * 0.45) : rgba2(depthA * 0.45);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(pA.x, pA.y, rStar * 2.4, -0.7, 0.7);
        ctx.stroke();

        // 6 aigrettes de diffraction style James Webb
        var spikeLen = rStar * (3.5 + high * 2.6);
        ctx.strokeStyle = "rgba(255, 255, 255, " + (depthA * 0.58) + ")";
        ctx.lineWidth = 0.65;
        for (var spk = 0; spk < 3; spk++) {
          var aSpk = (spk * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(pA.x - Math.cos(aSpk) * spikeLen, pA.y - Math.sin(aSpk) * spikeLen);
          ctx.lineTo(pA.x + Math.cos(aSpk) * spikeLen, pA.y + Math.sin(aSpk) * spikeLen);
ctx.stroke();
}
}
ctx.fillStyle = (pA.idx % 4 === 0) ? "rgba(255, 255, 255, " + depthA + ")" : (pA.idx % 2 === 0 ? rgba1(depthA) : rgba2(depthA));
ctx.beginPath(); ctx.arc(pA.x, pA.y, Math.max(0.65, rStar), 0, Math.PI * 2); ctx.fill();
}
ctx.restore();
  } else if (modeVisu === "dna") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var spanW = W * 0.76, startX = W * 0.12, ampH = H * (0.23 + bass * 0.11);
    var brin1 = [], brin2 = [];

    for (var d = 0; d < 48; d++) {
      var tD = d / 47;
      var xD = startX + tD * spanW;
      var phase = tD * Math.PI * 3.4 - now * 2.4;
      var spD = sSpec[d] || 0;
      var rAmp = ampH * (0.72 + spD * 0.85);
      var y1 = cy + Math.sin(phase) * rAmp;
      var y2 = cy - Math.sin(phase) * rAmp;
      var z1 = Math.cos(phase);
      brin1.push({ x: xD, y: y1, z: z1, sp: spD });
      brin2.push({ x: xD, y: y2, z: -z1, sp: spD });

      // Barreau lumineux degrade reliant les 2 helices
      var gradBar = ctx.createLinearGradient(xD, y1, xD, y2);
      gradBar.addColorStop(0, rgba1(0.32 + spD * 0.55));
      gradBar.addColorStop(0.5, "rgba(255,255,255," + (0.20 + spD * 0.55) + ")");
      gradBar.addColorStop(1, rgba2(0.32 + spD * 0.55));
      ctx.strokeStyle = gradBar;
      ctx.lineWidth = 1.4 + spD * 2.2;
      ctx.beginPath(); ctx.moveTo(xD, y1); ctx.lineTo(xD, y2); ctx.stroke();
    }

    // Rubans continus reliant les spheres de chaque brin
    for (var bIdx = 0; bIdx < 2; bIdx++) {
      var arrB = bIdx === 0 ? brin1 : brin2;
      ctx.strokeStyle = bIdx === 0 ? rgba1(0.65) : rgba2(0.65);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var k = 0; k < arrB.length; k++) {
        if (k === 0) ctx.moveTo(arrB[k].x, arrB[k].y);
        else ctx.lineTo(arrB[k].x, arrB[k].y);
      }
      ctx.stroke();

      for (var m = 0; m < arrB.length; m++) {
        var ptD = arrB[m];
        var radN = Math.max(2.2, (3.2 + ptD.sp * 4.4) * (1 + ptD.z * 0.30));
        if (ptD.z > 0.2) {
          var hD = ctx.createRadialGradient(ptD.x, ptD.y, 0, ptD.x, ptD.y, radN * 2.8);
          hD.addColorStop(0, bIdx === 0 ? rgba1(0.55) : rgba2(0.55));
          hD.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = hD; ctx.beginPath(); ctx.arc(ptD.x, ptD.y, radN * 2.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = ptD.z > 0.5 ? "rgba(255,255,255,0.95)" : (bIdx === 0 ? rgba1(0.95) : rgba2(0.95));
        ctx.beginPath(); ctx.arc(ptD.x, ptD.y, radN, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  } else if (modeVisu === "prism") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    var maxR = Math.min(W, H) * 0.38;
    var sommetsPrev = null;

    for (var ring = 0; ring < 7; ring++) {
      var rr = ring / 6;
      var sides = 6;
      var rPoly = maxR * (0.20 + rr * 0.80) + (sSpec[ring * 6] || 0) * 42 + bass * 24;
      var rotP = now * (ring % 2 === 0 ? 0.32 : -0.24) + rr * 0.55;
      var sommets = [];

      ctx.strokeStyle = ring % 2 === 0 ? rgba1(0.80 - rr * 0.35) : rgba2(0.80 - rr * 0.35);
      ctx.lineWidth = 2.6 - rr * 0.9 + high * 1.4;
      ctx.beginPath();
      for (var v = 0; v <= sides; v++) {
        var angV = rotP + (v / sides) * Math.PI * 2;
        var spV = 1 + (sSpec[(v * 6 + ring * 3) % 48] || 0) * 0.22;
        var vx = Math.cos(angV) * rPoly * spV;
        var vy = Math.sin(angV) * rPoly * spV;
        if (v < sides) sommets.push({ x: vx, y: vy });
        if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.stroke();

      // Rayons prismatiques 3D reliant chaque couche a la precedente
      if (sommetsPrev) {
        ctx.strokeStyle = "rgba(255, 255, 255, " + (0.22 - rr * 0.14) + ")";
        ctx.lineWidth = 0.9;
        for (var sv = 0; sv < sides; sv++) {
          ctx.beginPath();
          ctx.moveTo(sommetsPrev[sv].x, sommetsPrev[sv].y);
          ctx.lineTo(sommets[sv].x, sommets[sv].y);
          ctx.stroke();
        }
      }
      sommetsPrev = sommets;
    }

    var pCore = ctx.createRadialGradient(0, 0, 2, 0, 0, maxR * 0.52);
    pCore.addColorStop(0, "rgba(255,255,255," + (0.55 + bass * 0.35) + ")");
    pCore.addColorStop(0.42, rgba1(0.32));
    pCore.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = pCore; ctx.beginPath(); ctx.arc(0, 0, maxR * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (modeVisu === "liquid") {
    // Anneau liquide organique lisse (3 membranes Bezier entrelacees sans pointes)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var baseR = Math.min(W, H) * 0.22 + bass * 28;

    var haloL = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, baseR * 1.75);
    haloL.addColorStop(0, rgba1(0.24 + bass * 0.22));
    haloL.addColorStop(0.55, rgba2(0.14 + mid * 0.14));
    haloL.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = haloL; ctx.beginPath(); ctx.arc(cx, cy, baseR * 1.75, 0, Math.PI * 2); ctx.fill();

    for (var layer = 0; layer < 3; layer++) {
      var nbPts = 64;
      var ptsL = [];
      for (var i = 0; i < nbPts; i++) {
        var a = (i / nbPts) * Math.PI * 2;
        var spIdx = Math.floor((i / nbPts) * 48);
        var spL = sSpec[spIdx] || 0;
        var ondeDouce = Math.sin(a * (3 + layer) + now * (2.2 - layer * 0.5)) * (8 + mid * 14);
        var rad = baseR * (0.92 + layer * 0.10) + spL * (68 - layer * 14) + ondeDouce;
        ptsL.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
      }

      ctx.strokeStyle = layer === 0 ? "rgba(255,255,255,0.88)" : (layer === 1 ? rgba1(0.82) : rgba2(0.75));
      ctx.lineWidth = 3.2 - layer * 0.7;
      ctx.beginPath();
      for (var p = 0; p < nbPts; p++) {
        var pCurr = ptsL[p];
        var pNext = ptsL[(p + 1) % nbPts];
        var xc = (pCurr.x + pNext.x) * 0.5;
        var yc = (pCurr.y + pNext.y) * 0.5;
        if (p === 0) {
          var pPrev = ptsL[nbPts - 1];
          ctx.moveTo((pPrev.x + pCurr.x) * 0.5, (pPrev.y + pCurr.y) * 0.5);
        }
        ctx.quadraticCurveTo(pCurr.x, pCurr.y, xc, yc);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  } else if (modeVisu === "waves") {
    // Ruban d'ondes harmoniques multicouches (5 vagues fluides avec halo)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var wSpan = W * 0.84, wStart = W * 0.08;

    for (var wv = 0; wv < 5; wv++) {
      var tW = wv / 4;
      ctx.strokeStyle = wv === 0 ? "rgba(255,255,255,0.85)" : (wv % 2 === 1 ? rgba1(0.72 - tW * 0.35) : rgba2(0.72 - tW * 0.35));
      ctx.lineWidth = 3.2 - tW * 1.6;
      ctx.beginPath();
      for (var j = 0; j < 48; j++) {
        var uW = j / 47;
        var envW = Math.sin(uW * Math.PI);
        var wx = wStart + uW * wSpan;
        var spW = sSpec[j] || 0;
        var freq = 3.2 + wv * 0.65;
        var phaseW = now * (3.6 - wv * 0.35) + j * 0.24 + wv * 0.9;
        var wy = cy + Math.sin(phaseW) * (spW * 145 + 6 + bass * 22) * envW * (1 - tW * 0.22);
        if (j === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Barres spectrales symetriques haute definition avec reflet miroir
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var nbB = 48;
    var totalW = W * 0.80, startX0 = W * 0.10;
    var stepB = totalW / nbB, barW = stepB * 0.62;
    var baseY = cy + 28;

    // Ligne d'horizon lumineuse
    var lineG = ctx.createLinearGradient(startX0, baseY, startX0 + totalW, baseY);
    lineG.addColorStop(0, "rgba(0,0,0,0)");
    lineG.addColorStop(0.5, rgba1(0.55));
    lineG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.strokeStyle = lineG; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(startX0, baseY); ctx.lineTo(startX0 + totalW, baseY); ctx.stroke();

    for (var b = 0; b < nbB; b++) {
      var spB = sSpec[b] || 0;
      var bh = Math.max(5, spB * (H * 0.44));
      var bx0 = startX0 + b * stepB + (stepB - barW) * 0.5;

      // Barre principale vers le haut
      var gradTop = ctx.createLinearGradient(bx0, baseY - bh, bx0, baseY);
      gradTop.addColorStop(0, "rgba(255,255,255,0.95)");
      gradTop.addColorStop(0.35, rgba1(0.90));
      gradTop.addColorStop(1, rgba2(0.45));
      ctx.fillStyle = gradTop;
      ctx.beginPath();
      ctx.roundRect(bx0, baseY - bh, barW, bh, 999);
      ctx.fill();

      // Reflet miroir doux sous la ligne d'horizon
      var refH = bh * 0.42;
      var gradBot = ctx.createLinearGradient(bx0, baseY + 3, bx0, baseY + 3 + refH);
      gradBot.addColorStop(0, rgba2(0.35));
      gradBot.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradBot;
      ctx.beginPath();
      ctx.roundRect(bx0, baseY + 3, barW, refH, 999);
      ctx.fill();
    }
    ctx.restore();
  }
  }
};
