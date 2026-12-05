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
    var bx = cx + dx * 55, by = cy + dy * 36;
    var R = Math.min(W, H) * 0.145 + bass * 24;
    var tilt = -0.18 + dx * 0.48, openY = 0.22 + Math.abs(dy) * 0.24;

    if (bass > 0.50 && bass - lastB > 0.08 && ondes.length < 4) ondes.push({ r: R * 1.05, a: 0.90 });
    lastB = bass;

    var bg = ctx.createRadialGradient(bx, by, R * 0.6, bx, by, Math.max(W, H) * 0.75);
    bg.addColorStop(0, rgba1(0.32 + bass * 0.24)); bg.addColorStop(0.28, rgba2(0.26 + mid * 0.18));
    bg.addColorStop(0.65, rgba2(0.06)); bg.addColorStop(1, "rgba(2, 3, 8, 0)");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    for (var e = 0; e < etoiles.length; e++) {
      var st = etoiles[e], sx = st.x * W - dx * (16 + st.s * 9), sy = st.y * H - dy * (12 + st.s * 7);
      var vx = sx - bx, vy = sy - by, dist = Math.hypot(vx, vy) || 1;
      if (dist < R * 1.03) continue;
      if (dist < R * 3.6) { var bend = Math.pow(1 - dist / (R * 3.6), 2.0) * R * 1.1; sx += (vx / dist) * bend; sy += (vy / dist) * bend; }
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now * 2.4 + st.p));
      ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(sx, sy, st.s * (1 + high * 0.45), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); ctx.globalCompositeOperation = "lighter";

    var jetH = R * (2.1 + bass * 3.2);
    for (var jDir = -1; jDir <= 1; jDir += 2) {
      var jGrad = ctx.createLinearGradient(0, 0, 0, jDir * jetH);
      jGrad.addColorStop(0, "rgba(255, 255, 255, " + (0.35 + bass * 0.45) + ")");
      jGrad.addColorStop(0.25, rgba1(0.28 + bass * 0.28));
      jGrad.addColorStop(0.65, rgba2(0.12 + mid * 0.12));
      jGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = jGrad; ctx.beginPath();
      ctx.moveTo(-R * 0.05, 0); ctx.lineTo(R * 0.05, 0);
      ctx.lineTo(R * (0.42 + high * 0.28), jDir * jetH);
      ctx.lineTo(-R * (0.42 + high * 0.28), jDir * jetH);
      ctx.closePath(); ctx.fill();
    }
    for (var side = -1; side <= 1; side += 2) {
      ctx.save(); ctx.scale(1.0 + Math.abs(dx) * 0.08, side * (0.98 - Math.abs(dy) * 0.26));
      var gDome = ctx.createRadialGradient(-R * 0.16, -R * 0.05, R * 0.98, 0, -R * 0.05, R * (1.92 + mid * 0.25));
      gDome.addColorStop(0, "rgba(255, 255, 255, 0.92)"); gDome.addColorStop(0.20, rgba1(0.76));
      gDome.addColorStop(0.48, rgba2(0.42 + bass * 0.22)); gDome.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gDome; ctx.beginPath(); ctx.arc(0, -R * 0.04, R * (1.92 + mid * 0.25), Math.PI, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (var k = 28; k >= 0; k--) {
      var rk = k / 28, rx = R * (1.08 + rk * 2.75 + bass * 0.18), ry = rx * openY;
      var turb = 0.45 + 0.55 * Math.sin(rk * 24 - now * (6.0 + bass * 3.0) + k);
      var dG = ctx.createLinearGradient(-rx, 0, rx, 0);
      dG.addColorStop(0, rgba2(0)); dG.addColorStop(0.18, "rgba(255,255,255," + ((0.62 - rk * 0.42) * turb) + ")");
      dG.addColorStop(0.40, rgba1((0.78 - rk * 0.48) * turb)); dG.addColorStop(0.72, rgba2((0.58 - rk * 0.36) * turb)); dG.addColorStop(1, rgba2(0));
      ctx.strokeStyle = dG; ctx.lineWidth = (2.2 - rk * 1.1) * (1 + mid * 0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.shadowColor = rgba1(1); ctx.shadowBlur = 38 + bass * 42;
    ctx.fillStyle = "#000002"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.6 + high * 1.6; ctx.strokeStyle = "rgba(255,255,255,0.98)"; ctx.stroke();
    ctx.lineWidth = 0.9; ctx.strokeStyle = rgba1(0.85);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.globalCompositeOperation = "lighter";
    var fY = dy * R * 0.24;
    for (var f = 0; f <= 30; f++) {
      var rf = f / 30, frx = R * (1.06 + rf * 2.80 + bass * 0.20), fry = frx * openY;
      var st = 0.40 + 0.60 * Math.sin(rf * 28 - now * (6.5 + bass * 3.5) + f * 1.4);
      var fG = ctx.createLinearGradient(-frx, fY, frx, fY);
      fG.addColorStop(0, rgba2(0)); fG.addColorStop(0.16, "rgba(255,255,255," + ((0.65 - rf * 0.45) * st) + ")");
      fG.addColorStop(0.38, rgba1((0.80 - rf * 0.50) * st)); fG.addColorStop(0.68, rgba2((0.62 - rf * 0.38) * st)); fG.addColorStop(1, rgba2(0));
      ctx.strokeStyle = fG; ctx.lineWidth = (2.1 - rf * 1.0) * (1 + bass * 0.35);
      ctx.beginPath(); ctx.ellipse(0, fY, frx, fry, 0, 0, Math.PI); ctx.stroke();
    }

    for (var arm = 0; arm < 6; arm++) {
      ctx.beginPath();
      for (var s = 0; s <= 45; s++) {
        var tS = s / 45, angS = tS * Math.PI * 2.8 + arm * (Math.PI / 3) - now * (3.2 + bass * 2.6);
        var radS = R * (1.08 + tS * 2.55), pxS = Math.cos(angS) * radS, pyS = Math.sin(angS) * radS * openY + fY;
        if (Math.sin(angS) < 0 && Math.hypot(pxS, pyS) < R * 0.98) { ctx.moveTo(pxS, pyS); continue; }
        if (s === 0) ctx.moveTo(pxS, pyS); else ctx.lineTo(pxS, pyS);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgba1(0.45 + bass * 0.30) : rgba2(0.42 + mid * 0.28);
      ctx.lineWidth = 2.2 + bass * 1.5; ctx.stroke();
    }

    for (var w = ondes.length - 1; w >= 0; w--) {
      var ow = ondes[w]; ow.r += 4.5 + bass * 4.5; ow.a *= 0.92;
      if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
      ctx.strokeStyle = rgba1(ow.a * 0.65); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, fY, ow.r * 2.4, ow.r * 2.4 * openY, 0, 0, Math.PI * 2); ctx.stroke();
    }

    for (var p2 = 0; p2 < parts.length; p2++) {
      var pt = parts[p2], kep = 1.0 + (1.0 - pt.rN) * 2.2;
      pt.ang += pt.spd * kep * (1.3 + bass * 2.8);
      var prx = R * (1.08 + pt.rN * 2.60 + bass * 0.18), px = Math.cos(pt.ang) * prx, py = Math.sin(pt.ang) * prx * openY + fY;
      if (Math.sin(pt.ang) < 0 && Math.hypot(px, py) < R * 0.98) continue;
      ctx.strokeStyle = px < -R * 0.5 ? "rgba(255,255,255,0.95)" : (pt.rN < 0.35 ? rgba1(0.90) : rgba2(0.75));
      ctx.lineWidth = pt.sz * (1.1 + high * 0.6); ctx.beginPath();
      ctx.moveTo(Math.cos(pt.ang - pt.spd * kep * 3.4) * prx, Math.sin(pt.ang - pt.spd * kep * 3.4) * prx * openY + fY);
      ctx.lineTo(px, py); ctx.stroke();
    }

    var flL = R * (0.85 + bass * 0.55), flG1 = ctx.createRadialGradient(-R * 0.96, fY, 0, -R * 0.96, fY, flL);
    flG1.addColorStop(0, "rgba(255,255,255,0.98)"); flG1.addColorStop(0.28, rgba1(0.62)); flG1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = flG1; ctx.beginPath(); ctx.arc(-R * 0.96, fY, flL, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.restore();

};
