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
    var radBase = Math.min(W, H) * 0.255 + bass * 38;
    var rotY = now * 0.42 + dxN * 1.9;
    var rotX = Math.sin(now * 0.24) * 0.42 + dyN * 1.4;
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    if (bass > 0.50 && bass - lastB > 0.08 && ondes.length < 5) {
      ondes.push({ r: radBase * 0.25, a: 0.92 });
    }
    lastB = bass;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Jets polaires energetiques rotatifs en 3D
    if (bass > 0.05) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(dxN * 0.55 + Math.sin(now * 0.35) * 0.22);
      var jetLen = radBase * (1.55 + bass * 1.35);
      for (var dir = -1; dir <= 1; dir += 2) {
        var jGrad = ctx.createLinearGradient(0, 0, 0, dir * jetLen);
        jGrad.addColorStop(0, "rgba(255, 255, 255, " + (0.42 + bass * 0.38) + ")");
        jGrad.addColorStop(0.35, rgba1(0.28 + bass * 0.25));
        jGrad.addColorStop(0.75, rgba2(0.12));
        jGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = jGrad;
        ctx.beginPath();
        ctx.moveTo(-radBase * 0.04, 0);
        ctx.lineTo(radBase * 0.04, 0);
        ctx.lineTo(radBase * (0.24 + high * 0.18), dir * jetLen);
        ctx.lineTo(-radBase * (0.24 + high * 0.18), dir * jetLen);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Rayons crepusculaires volumetriques (16 God Rays)
    var nbRays = 16;
    for (var rIdx = 0; rIdx < nbRays; rIdx++) {
      var rAng = (rIdx / nbRays) * Math.PI * 2 + now * 0.16 + dxN * 0.45;
      var spRay = sSpec[(rIdx * 3) % 48] || 0;
      var rLen = radBase * (1.28 + spRay * 1.05 + bass * 0.45);
      var rayGrad = ctx.createLinearGradient(cx, cy, cx + Math.cos(rAng) * rLen, cy + Math.sin(rAng) * rLen);
      rayGrad.addColorStop(0, rIdx % 2 === 0 ? rgba1(0.24 + bass * 0.22) : rgba2(0.22 + mid * 0.20));
      rayGrad.addColorStop(0.55, rgba2(0.06 + spRay * 0.11));
      rayGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(rAng - 0.065) * rLen, cy + Math.sin(rAng - 0.065) * rLen);
      ctx.lineTo(cx + Math.cos(rAng + 0.065) * rLen, cy + Math.sin(rAng + 0.065) * rLen);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Nuages de gaz nebulaires volumetriques multicouches
    for (var cl = 0; cl < 8; cl++) {
      var angCl = now * (cl % 2 === 0 ? 0.20 : -0.15) + cl * 0.785;
      var distCl = radBase * (0.26 + (cl % 4) * 0.21);
      var clX = cx + Math.cos(angCl) * distCl * 1.32;
      var clY = cy + Math.sin(angCl) * distCl * 0.82;
      var clR = radBase * (0.74 + mid * 0.36);
      var clG = ctx.createRadialGradient(clX, clY, 4, clX, clY, clR);
      clG.addColorStop(0, cl % 2 === 0 ? rgba1(0.20 + bass * 0.18) : rgba2(0.20 + mid * 0.18));
      clG.addColorStop(0.55, cl % 2 === 0 ? rgba2(0.09) : rgba1(0.09));
      clG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = clG;
      ctx.beginPath(); ctx.arc(clX, clY, clR, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Quatre bras spiraux galactiques 3D en rotation
    for (var arm = 0; arm < 4; arm++) {
      ctx.beginPath();
      for (var stp = 0; stp <= 44; stp++) {
        var tS = stp / 44;
        var angS = tS * Math.PI * 2.8 + arm * (Math.PI * 0.5) - now * 0.58;
        var radS = radBase * (0.15 + tS * 1.22);
        var sx0 = Math.cos(angS) * radS;
        var sy0 = Math.sin(angS * 0.6) * radBase * 0.24 * (arm % 2 === 0 ? 1 : -1);
        var sz0 = Math.sin(angS) * radS;

        var sx1 = sx0 * cosY - sz0 * sinY;
        var sz1 = sz0 * cosY + sx0 * sinY;
        var sy2 = sy0 * cosX - sz1 * sinX;
        var sz2 = z2 = sz1 * cosX + sy0 * sinX;
        var pS = 490 / (490 + sz2);
        var pxS = cx + sx1 * pS, pyS = cy + sy2 * pS;
        if (stp === 0) ctx.moveTo(pxS, pyS); else ctx.lineTo(pxS, pyS);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgba1(0.28 + bass * 0.25) : rgba2(0.28 + mid * 0.25);
      ctx.lineWidth = (arm < 2 ? 4.2 : 2.2) + bass * 3.2;
      ctx.stroke();
    }

    // 5. Coeur stellaire hyper-lumineux + Flare anamorphique horizontal
    var coreG = ctx.createRadialGradient(cx, cy, 1, cx, cy, radBase * 1.15);
    coreG.addColorStop(0, "rgba(255, 255, 255, " + (0.72 + bass * 0.28) + ")");
    coreG.addColorStop(0.20, rgba1(0.55 + bass * 0.25));
    coreG.addColorStop(0.55, rgba2(0.22 + mid * 0.16));
    coreG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = coreG; ctx.beginPath(); ctx.arc(cx, cy, radBase * 1.15, 0, Math.PI * 2); ctx.fill();

    var flareW = radBase * (1.85 + bass * 1.15);
    var anamG = ctx.createLinearGradient(cx - flareW, cy, cx + flareW, cy);
    anamG.addColorStop(0, "rgba(0,0,0,0)");
    anamG.addColorStop(0.32, rgba1(0.25 + high * 0.25));
    anamG.addColorStop(0.50, "rgba(255, 255, 255, " + (0.65 + bass * 0.35) + ")");
    anamG.addColorStop(0.68, rgba2(0.25 + high * 0.25));
    anamG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = anamG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, flareW, 2.2 + bass * 3.5, dxN * 0.15, 0, Math.PI * 2);
    ctx.fill();

    // 6. Trois anneaux gyroscopiques 3D avec cometes orbitales trainantes
    for (var gr = 0; gr < 3; gr++) {
      ctx.save();
      ctx.translate(cx, cy);
      var angGyro = (gr === 0 ? 0.36 : (gr === 1 ? -0.48 : 0.08)) + dxN * (0.35 + gr * 0.1);
      ctx.rotate(angGyro);
      var rRing = radBase * (1.12 + gr * 0.20 + high * 0.14);
      var tiltY = Math.max(0.16, Math.abs(0.28 + dyN * 0.26 + Math.sin(now * 0.7 + gr * 1.4) * 0.14));
      ctx.strokeStyle = gr % 2 === 0 ? rgba1(0.42 + high * 0.32) : rgba2(0.40 + mid * 0.30);
      ctx.lineWidth = 1.5 + high * 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rRing, rRing * tiltY, 0, 0, Math.PI * 2);
      ctx.stroke();

      var dirSat = gr % 2 === 0 ? 1 : -1;
      var satAng = now * (1.45 - gr * 0.28) * dirSat + gr * 2.1;
      // Trainee de comete derriere le satellite
      for (var tr = 1; tr <= 8; tr++) {
        var tAng = satAng - tr * 0.06 * dirSat;
        ctx.fillStyle = gr % 2 === 0 ? rgba1((1 - tr / 9) * 0.65) : rgba2((1 - tr / 9) * 0.65);
        ctx.beginPath();
        ctx.arc(Math.cos(tAng) * rRing, Math.sin(tAng) * rRing * tiltY, (2.6 - tr * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(Math.cos(satAng) * rRing, Math.sin(satAng) * rRing * tiltY, 2.8 + bass * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 7. Ondes de choc spheriques multiples sur les kicks
    for (var w = ondes.length - 1; w >= 0; w--) {
      var ow = ondes[w];
      ow.r += 4.8 + bass * 4.8;
      ow.a *= 0.93;
      if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
      ctx.strokeStyle = rgba1(ow.a * 0.75);
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.arc(cx, cy, ow.r, 0, Math.PI * 2); ctx.stroke();
    }

    // 8. Projection 3D de 210 noeuds stellaires multi-couches + poussiere cosmique
    var pts3D = [];
    var totalPts = 210;
    for (var n = 0; n < totalPts; n++) {
      var phi = Math.acos(1 - 2 * ((n + 0.5) / totalPts));
      var theta = Math.PI * (1 + Math.sqrt(5)) * n + Math.sin(now * 1.15 + n * 0.25) * 0.11;
      var sp = sSpec[n % 48] || 0;
      var couche = (n % 4 === 0) ? 0.42 : ((n % 4 === 1) ? 0.76 : ((n % 4 === 2) ? 1.05 : 1.35));
      var rPt = radBase * couche * (0.80 + sp * 0.64);

      var x0 = rPt * Math.sin(phi) * Math.cos(theta);
      var y0 = rPt * Math.cos(phi);
      var z0 = rPt * Math.sin(phi) * Math.sin(theta);

      var x1 = x0 * cosY - z0 * sinY;
      var z1 = z0 * cosY + x0 * sinY;
      var y2 = y0 * cosX - z1 * sinX;
      var z2 = z1 * cosX + y0 * sinX;
      var persp = 500 / (500 + z2);
      pts3D.push({ x: cx + x1 * persp, y: cy + y2 * persp, z: z2, p: persp, sp: sp, idx: n });
    }

    pts3D.sort(function(a, b) { return b.z - a.z; });

    // 9. Constellations synaptiques et eclairs fractals entre noeuds excites
    for (var a1 = 0; a1 < pts3D.length; a1++) {
      var pA = pts3D[a1];
      var depthA = Math.max(0.16, Math.min(1.0, (pA.p - 0.52) * 1.65));
      for (var a2 = a1 + 1; a2 < pts3D.length; a2++) {
        var pB = pts3D[a2];
        var dAB = Math.hypot(pA.x - pB.x, pA.y - pB.y);
        if (dAB < 50) {
          var ratio = 1 - dAB / 50;
          var excite = (pA.sp + pB.sp) * 0.5;
          if (excite > 0.35 && dAB < 40) {
            var mx = (pA.x + pB.x) * 0.5 + (Math.random() - 0.5) * 9;
            var my = (pA.y + pB.y) * 0.5 + (Math.random() - 0.5) * 9;
            ctx.strokeStyle = "rgba(255, 255, 255, " + (ratio * depthA * 0.82) + ")";
            ctx.lineWidth = 1.45;
            ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(mx, my); ctx.lineTo(pB.x, pB.y); ctx.stroke();
          } else {
            ctx.strokeStyle = (pA.idx % 2 === 0) ? rgba1(ratio * depthA * 0.36) : rgba2(ratio * depthA * 0.36);
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
          }
        }
      }

      var rStar = Math.max(1.1, (2.0 + pA.sp * 4.5) * pA.p);
      if (pA.sp > 0.22 && depthA > 0.45) {
        var hG = ctx.createRadialGradient(pA.x, pA.y, 0, pA.x, pA.y, rStar * 3.8);
        hG.addColorStop(0, pA.idx % 2 === 0 ? rgba1(0.72 * depthA) : rgba2(0.72 * depthA));
        hG.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = hG;
ctx.beginPath(); ctx.arc(pA.x, pA.y, rStar * 3.8, 0, Math.PI * 2); ctx.fill();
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
