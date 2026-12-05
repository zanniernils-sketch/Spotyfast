var _seekDrag = false;
window.addEventListener("pointerup", function() { _seekDrag = false; });
setTimeout(function() {
  var skEl = document.getElementById("seek");
  if (skEl) {
    skEl.addEventListener("pointerdown", function() { _seekDrag = true; });
    skEl.addEventListener("input", function() { document.getElementById("time-cur").innerText = fmt(this.value); });
  }
}, 300);
ï»¿setTimeout(function() {
  var s = document.getElementById("splash");
  if (s) { s.style.opacity = "0"; setTimeout(function() { s.remove(); }, 600); }
}, 900);

var pistes = [], pistesStream = [], pistesFav = [], favSet = {};
var pisteActuelleObj = null, sourceAudio = "local", timerStream = null;
var streamActifId = "", filtre = "", modeVisu = "bh", dernierIdx = -1;
var gMouseX = -9999, gMouseY = -9999, sMouseX = -9999, sMouseY = -9999, gActif = false;

window.addEventListener("mousemove", function(e) {
  var cv = document.getElementById("visu-canvas");
  if (!cv) return;
  var r = cv.getBoundingClientRect(), cx = r.width * 0.5, cy = r.height * 0.5;
  gMouseX = cx + Math.max(-450, Math.min(450, (e.clientX - r.left) - cx));
  gMouseY = cy + Math.max(-340, Math.min(340, (e.clientY - r.top) - cy));
  if (!gActif) { sMouseX = gMouseX; sMouseY = gMouseY; gActif = true; }
});

function fmt(s) {
  s = Math.max(0, Math.floor(s || 0));
  var m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
}

function setVisu(m, el) {
  modeVisu = m;
  document.querySelectorAll(".topbar .tab").forEach(function(b) { b.classList.remove("active"); });
  if (el) el.classList.add("active");
}

function togglePlay() { if (window.pywebview) pywebview.api.play_pause(); }
function pisteSuivante() { if (window.pywebview) pywebview.api.suivant(); }
function pistePrecedente() { if (window.pywebview) pywebview.api.precedent(); }
function toggleBoucle() { if (window.pywebview) pywebview.api.toggle_boucle(); }
function toggleAlea() { if (window.pywebview) pywebview.api.toggle_aleatoire(); }
function chercherPos(v) { if (window.pywebview) pywebview.api.chercher(parseFloat(v)); }
function majVol(v) { if (window.pywebview) pywebview.api.volume(parseFloat(v)); }
function changerBass(v) { if (window.pywebview) pywebview.api.bass_boost(parseFloat(v)); }

function chargerFavoris() {
  if (!window.pywebview) return;
  pywebview.api.obtenir_favoris().then(function(l) {
    pistesFav = l || []; favSet = {};
    pistesFav.forEach(function(f) { favSet[f.cle] = true; });
    majBoutonFavActuel();
    if (sourceAudio === "fav") afficherListeFav();
    else if (sourceAudio === "local") afficherListe(dernierIdx);
    else afficherListeStream();
  });
}

function basculerFavori(e, item) {
  if (e) e.stopPropagation();
  if (!window.pywebview || !item) return;
  pywebview.api.toggle_favori(item).then(function(l) {
    pistesFav = l || []; favSet = {};
    pistesFav.forEach(function(f) { favSet[f.cle] = true; });
    majBoutonFavActuel();
    if (sourceAudio === "fav") afficherListeFav();
    else if (sourceAudio === "local") afficherListe(dernierIdx);
    else afficherListeStream();
  });
}

function majBoutonFavActuel() {
  var b = document.getElementById("btn-fav-now");
  if (!b) return;
  if (!pisteActuelleObj) { b.style.display = "none"; return; }
  b.style.display = "inline-block";
  var on = !!favSet[pisteActuelleObj.cle];
  b.innerText = on ? "â˜…" : "â˜†";
  b.style.color = on ? "#fbbf24" : "#f8fafc";
}

function toggleFavActuel() { if (pisteActuelleObj) basculerFavori(null, pisteActuelleObj); }

function changerSource(src, el) {
  sourceAudio = src;
  ["local", "stream", "fav"].forEach(function(s) {
    document.getElementById("src-" + s).classList.toggle("active", src === s);
  });
  var inp = document.getElementById("search"), msg = document.getElementById("stream-msg");
  msg.style.display = "none";
  if (src === "local") {
    inp.placeholder = "ðŸ” Filtrer les morceaux locaux...";
    document.getElementById("track-count").innerText = "BIBLIOTHÃˆQUE â€¢ " + pistes.length + " TITRES";
    afficherListe(dernierIdx);
  } else if (src === "stream") {
    inp.placeholder = "ðŸŒ Rechercher une musique...";
    document.getElementById("track-count").innerText = "STREAMING â€¢ " + pistesStream.length + " RÃ‰SULTATS";
    afficherListeStream();
  } else {
    inp.placeholder = "ðŸ” Filtrer mes favoris...";
    document.getElementById("track-count").innerText = "FAVORIS â€¢ " + pistesFav.length + " TITRES";
    afficherListeFav();
  }
}

function gererRecherche() {
  if (sourceAudio === "local") { filtre = document.getElementById("search").value.toLowerCase(); afficherListe(dernierIdx); }
  else if (sourceAudio === "fav") { filtre = document.getElementById("search").value.toLowerCase(); afficherListeFav(); }
  else { clearTimeout(timerStream); timerStream = setTimeout(lancerRechercheStream, 500); }
}

function lancerRechercheStream() {
  if (sourceAudio !== "stream" || !window.pywebview) return;
  var q = document.getElementById("search").value.trim(), msg = document.getElementById("stream-msg");
  if (!q) { pistesStream = []; msg.style.display = "none"; afficherListeStream(); return; }
  msg.innerText = "Recherche en cours..."; msg.style.display = "block";
  pywebview.api.rechercher_stream(q).then(function(res) {
    pistesStream = (res && res.ok) ? (res.pistes || []) : [];
    msg.style.display = pistesStream.length === 0 ? "block" : "none";
    if (pistesStream.length === 0) msg.innerText = (res && res.erreur) ? res.erreur : "Aucun rÃ©sultat.";
    document.getElementById("track-count").innerText = "STREAMING â€¢ " + pistesStream.length + " RÃ‰SULTATS";
    afficherListeStream();
  });
}

function creerLigne(nom, badge, actif, objFav, onPlay) {
  var btn = document.createElement("button");
  btn.className = "track" + (actif ? " active" : "");
  var on = !!favSet[objFav.cle];
  btn.innerHTML = "<span style='flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px;'>"
    + (actif ? "â—ˆ  " : "â€¢  ") + nom + "</span>"
    + "<span style='display:flex;align-items:center;gap:8px;flex-shrink:0;'>"
    + "<span class='fav-star' style='font-size:15px;color:" + (on ? "#fbbf24" : "rgba(255,255,255,0.45)") + ";'>"
    + (on ? "â˜…" : "â˜†") + "</span>"
    + "<span style='font-size:10px;opacity:0.75;font-weight:700;color:#38bdf8'>" + badge + "</span></span>";
  btn.querySelector(".fav-star").onclick = function(ev) { basculerFavori(ev, objFav); };
  btn.onclick = onPlay;
  return btn;
}

function afficherListe(actifIdx) {
  if (sourceAudio !== "local") return;
  var box = document.getElementById("playlist");
  box.innerHTML = "";
  pistes.filter(function(p) { return p.nom.toLowerCase().includes(filtre); }).forEach(function(p) {
    var obj = { cle: "local:" + p.nom, type: "local", idx: p.idx, nom: p.nom, ext: p.ext };
    box.appendChild(creerLigne(p.nom, p.ext, p.idx === actifIdx, obj, function() {
      streamActifId = ""; pisteActuelleObj = obj; majBoutonFavActuel();
      pywebview.api.jouer_par_nom(p.nom);
    }));
  });
}

function afficherListeStream() {
  if (sourceAudio !== "stream") return;
  var box = document.getElementById("playlist");
  box.innerHTML = "";
  pistesStream.forEach(function(p, idx) {
    var obj = { cle: "stream:" + p.id, type: "stream", id: p.id, url: p.url || p.id, nom: p.nom, duree: p.duree };
    box.appendChild(creerLigne(p.nom, fmt(p.duree), p.id === streamActifId, obj, function() {
      streamActifId = p.id; pisteActuelleObj = obj; majBoutonFavActuel(); afficherListeStream();
      document.getElementById("track-title").innerText = "Chargement du flux...";
      pywebview.api.definir_file_stream(pistesStream, idx);
      pywebview.api.jouer_stream(p.url || p.id, p.nom);
    }));
  });
}

function afficherListeFav() {
  if (sourceAudio !== "fav") return;
  document.getElementById("track-count").innerText = "FAVORIS â€¢ " + pistesFav.length + " TITRES";
  var box = document.getElementById("playlist");
  box.innerHTML = "";
  pistesFav.filter(function(f) { return f.nom.toLowerCase().includes(filtre); }).forEach(function(f) {
    var idx = pistesFav.indexOf(f);
    box.appendChild(creerLigne(f.nom, f.type === "stream" ? fmt(f.duree) : (f.ext || "LOCAL"), pisteActuelleObj && pisteActuelleObj.cle === f.cle, f, function() {
      pisteActuelleObj = f; majBoutonFavActuel(); afficherListeFav();
      if (f.type === "local") { streamActifId = ""; pywebview.api.jouer_par_nom(f.nom); }
      else {
        streamActifId = f.id;
        document.getElementById("track-title").innerText = "Chargement du flux...";
        pywebview.api.definir_file_stream(pistesFav, idx);
        pywebview.api.jouer_stream(f.url || f.id, f.nom);
      }
    }));
  });
}

function chargerListe() {
  if (!window.pywebview) return;
  chargerFavoris();
  pywebview.api.scanner_musiques().then(function(res) {
    pistes = res || [];
    if (sourceAudio === "local") {
      document.getElementById("track-count").innerText = "BIBLIOTHÃˆQUE â€¢ " + pistes.length + " TITRES";
      afficherListe(dernierIdx);
    }
  });
}

var spec = new Array(48).fill(0), sSpec = new Array(48).fill(0), bass = 0, mid = 0, high = 0, lastB = 0, ondes = [];
var etoiles = Array.from({length: 110}, function(_, i) {
  return { x: ((i * 73) % 100) / 100, y: ((i * 137) % 100) / 100, s: 0.6 + (i % 3) * 0.7, p: i * 0.5, c: i % 4 === 0 ? "#bae6fd" : (i % 3 === 0 ? "#fef08a" : "#ffffff") };
});
var parts = Array.from({length: 110}, function(_, i) {
  var rN = (i % 30) / 30;
  return { ang: (i * 2.39996) % (Math.PI * 2), rN: rN, spd: (0.022 - rN * 0.013), sz: 1.0 + (1 - rN) * 2.1, yO: ((i % 7) - 3) * 0.016, col: i % 5 === 0 ? "#ffffff" : (i % 3 === 0 ? "#fde047" : (i % 2 === 0 ? "#fb923c" : "#ef4444")) };
});

var _etatEnCours = false;
function boucleEtat() {
  if (!_etatEnCours && window.pywebview && pywebview.api && pywebview.api.etat) {
    _etatEnCours = true;
    pywebview.api.etat().then(function(st) {
      _etatEnCours = false;
      if (!st) return;
      document.getElementById("track-title").innerText = st.nom || "SÃ©lectionnez un morceau";
      document.getElementById("btn-play").innerText = st.en_lecture ? "âšâš" : "â–¶";
document.getElementById("btn-loop").classList.toggle("active", !!st.boucle);
document.getElementById("btn-shuf").classList.toggle("active", !!st.aleatoire);
var sk = document.getElementById("seek");
if (!_seekDrag && !sk.matches(":active")) { sk.max = st.duree || 100; sk.value = st.pos || 0; }
document.getElementById("time-cur").innerText = fmt(st.pos);
document.getElementById("time-tot").innerText = fmt(st.duree);
if (st.bass !== undefined) document.getElementById("bass-val").innerText = Math.round(st.bass * 100) + "%";
if (st.spectre && st.spectre.length) spec = st.spectre;
if (st.idx !== dernierIdx) { dernierIdx = st.idx; if (sourceAudio === "local") afficherListe(dernierIdx); }
}).catch(function() { _etatEnCours = false; });
}
setTimeout(boucleEtat, 40);
}
window.animer = function() {
for (var i = 0; i < 48; i++) { sSpec[i] += ((spec[i] || 0) - sSpec[i]) * 0.42; }
bass = (sSpec[0] + sSpec[1] + sSpec[2] + sSpec[3]) * 0.25;
mid = (sSpec[8] + sSpec[12] + sSpec[16] + sSpec[20]) * 0.25;
high = (sSpec[28] + sSpec[34] + sSpec[40] + sSpec[45]) * 0.25;
var cv = document.getElementById("visu-canvas");
if (cv) {
var W = cv.width = cv.clientWidth || 600, H = cv.height = cv.clientHeight || 360, ctx = cv.getContext("2d");
if (gActif) { sMouseX += (gMouseX - sMouseX) * 0.14; sMouseY += (gMouseY - sMouseY) * 0.14; }
ctx.clearRect(0, 0, W, H);
var cx = W * 0.5, cy = H * 0.5, now = performance.now() * 0.001;
if (modeVisu === "bh") {
var dx = gActif ? Math.max(-1, Math.min(1, (sMouseX - cx) / (W * 0.5))) : 0;
var dy = gActif ? Math.max(-1, Math.min(1, (sMouseY - cy) / (H * 0.5))) : 0;
var bx = cx + dx * 45, by = cy + dy * 32, R = Math.min(W, H) * 0.145 + bass * 48;
var sq = Math.max(0.14, Math.abs(0.23 + dy * 0.16));
if (bass > 0.55 && bass - lastB > 0.1 && ondes.length < 4) ondes.push({ r: R * 1.05, a: 0.85 });
lastB = bass;
var bg = ctx.createRadialGradient(bx, by, R * 0.4, bx, by, Math.max(W, H) * 0.65);
bg.addColorStop(0, "rgba(251,146,60," + (0.30 + bass * 0.26) + ")");
bg.addColorStop(0.35, "rgba(180,83,9," + (0.15 + mid * 0.15) + ")");
bg.addColorStop(1, "rgba(4,4,7,0)");
ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
for (var e = 0; e < etoiles.length; e++) {
var st = etoiles[e], sx = st.x * W - dx * (12 + st.s * 8), sy = st.y * H - dy * (10 + st.s * 6);
var vx = sx - bx, vy = sy - by, dist = Math.hypot(vx, vy) || 1;
if (dist < R * 1.05) continue;
if (dist < R * 2.7) { var bend = Math.pow(1 - dist / (R * 2.7), 2) * R * 0.7; sx += (vx / dist) * bend; sy += (vy / dist) * bend; }
ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now * 2.4 + st.p));
ctx.fillStyle = st.c; ctx.beginPath(); ctx.arc(sx, sy, st.s * (1 + high * 0.45), 0, Math.PI * 2); ctx.fill();
}
ctx.globalAlpha = 1; ctx.save(); ctx.translate(bx, by); ctx.rotate(dx * 0.22 - 0.12);
if (bass > 0.05) {
var jH = R * (1.7 + bass * 4.2);
for (var dir = -1; dir <= 1; dir += 2) {
var jG = ctx.createLinearGradient(0, dir * R * 0.85, 0, dir * jH);
jG.addColorStop(0, "rgba(224,242,254," + (0.50 + bass * 0.45) + ")");
jG.addColorStop(0.35, "rgba(56,189,248,0.25)");
jG.addColorStop(1, "rgba(56,189,248,0)");
ctx.fillStyle = jG; ctx.beginPath();
ctx.moveTo(-R * 0.09, dir * R * 0.85); ctx.lineTo(R * 0.09, dir * R * 0.85);
ctx.lineTo(R * (0.3 + high * 0.22), dir * jH); ctx.lineTo(-R * (0.3 + high * 0.22), dir * jH);
ctx.closePath(); ctx.fill();
}
}
for (var arch = -1; arch <= 1; arch += 2) {
ctx.save(); ctx.scale(1, arch * (0.95 + high * 0.16));
var aG = ctx.createRadialGradient(0, -R * 0.08, R * 0.96, 0, -R * 0.08, R * 1.75);
aG.addColorStop(0, "rgba(255,255,255,0.98)"); aG.addColorStop(0.22, "rgba(254,240,138,0.86)");
aG.addColorStop(0.52, "rgba(249,115,22,0.48)"); aG.addColorStop(1, "rgba(0,0,0,0)");
ctx.fillStyle = aG; ctx.beginPath(); ctx.arc(0, -R * 0.06, R * 1.75, Math.PI, Math.PI * 2); ctx.fill(); ctx.restore();
}
for (var k = 14; k >= 0; k--) {
var rk = k / 14, rx = R * (1.16 + rk * 1.88 + bass * 0.25), ry = rx * sq;
var dG = ctx.createLinearGradient(-rx, 0, rx, 0);
dG.addColorStop(0, "rgba(255,255,255," + (0.95 - rk * 0.65) + ")"); dG.addColorStop(0.28, "rgba(254,240,138," + (0.88 - rk * 0.58) + ")");
dG.addColorStop(0.6, "rgba(249,115,22," + (0.72 - rk * 0.50) + ")"); dG.addColorStop(1, "rgba(127,29,29,0)");
ctx.strokeStyle = dG; ctx.lineWidth = (2.2 + (1 - rk) * 4.5) * (1 + mid * 0.55);
ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
}
for (var w = ondes.length - 1; w >= 0; w--) {
var ow = ondes[w]; ow.r += 4.5 + bass * 5; ow.a *= 0.94;
if (ow.a < 0.03) { ondes.splice(w, 1); continue; }
ctx.strokeStyle = "rgba(253,224,71," + ow.a + ")"; ctx.lineWidth = 2.2;
ctx.beginPath(); ctx.ellipse(0, 0, ow.r * 1.65, ow.r * sq * 1.4, 0, 0, Math.PI * 2); ctx.stroke();
}
ctx.save(); ctx.shadowColor = "#fef08a"; ctx.shadowBlur = 34 + bass * 35; ctx.fillStyle = "#010103";
ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
ctx.lineWidth = 2.6 + high * 1.8; ctx.strokeStyle = "#ffffff"; ctx.stroke(); ctx.restore();
for (var f = 0; f <= 14; f++) {
var rf = f / 14, frx = R * (1.12 + rf * 1.95 + bass * 0.28), fry = frx * sq;
var fG = ctx.createLinearGradient(-frx, 0, frx, 0);
fG.addColorStop(0, "rgba(255,255,255," + (1.0 - rf * 0.65) + ")"); fG.addColorStop(0.26, "rgba(254,249,195," + (0.95 - rf * 0.60) + ")");
fG.addColorStop(0.58, "rgba(251,146,60," + (0.82 - rf * 0.55) + ")"); fG.addColorStop(1, "rgba(127,29,29,0)");
ctx.strokeStyle = fG; ctx.lineWidth = (2.6 + (1 - rf) * 5.0) * (1 + bass * 0.65);
ctx.beginPath(); ctx.ellipse(0, 0, frx, fry, 0, 0, Math.PI); ctx.stroke();
}
for (var p2 = 0; p2 < parts.length; p2++) {
var pt = parts[p2]; pt.ang += pt.spd * (1 + bass * 2.8);
var prx = R * (1.14 + pt.rN * 1.9 + bass * 0.2), px = Math.cos(pt.ang) * prx, py = Math.sin(pt.ang) * prx * sq + pt.yO * R;
if (py < 0 && Math.hypot(px, py) < R * 0.98) continue;
ctx.strokeStyle = pt.col; ctx.globalAlpha = (1 - pt.rN * 0.6) * 0.95; ctx.lineWidth = pt.sz * (1 + high * 0.7);
ctx.beginPath(); ctx.moveTo(Math.cos(pt.ang - pt.spd * 2.5) * prx, Math.sin(pt.ang - pt.spd * 2.5) * prx * sq + pt.yO * R); ctx.lineTo(px, py); ctx.stroke();
}
ctx.restore();
} else if (modeVisu === "liquid") {
ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3.5; ctx.beginPath();
for (var i = 0; i <= 96; i++) {
var a = (i / 96) * Math.PI * 2, rad = 78 + (sSpec[i % 48] || 0) * 125 + bass * 38;
var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
}
ctx.closePath(); ctx.stroke();
} else if (modeVisu === "waves") {
ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 3.5; ctx.beginPath();
for (var j = 0; j < 48; j++) {
var wx = (j / 47) * W, wy = cy + Math.sin(now * 4 + j * 0.35) * ((sSpec[j] || 0) * 165 + 4);
if (j === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
}
ctx.stroke();
} else {
var bw = (W * 0.76) / 48, sx0 = W * 0.12;
for (var b = 0; b < 48; b++) {
var bh = Math.max(6, (sSpec[b] || 0) * (H * 0.82));
ctx.fillStyle = b % 2 === 0 ? "#38bdf8" : "#818cf8";
ctx.fillRect(sx0 + b * bw, cy + 90 - bh, bw - 3, bh);
}
}
}
}
window.addEventListener("pywebviewready", function() { chargerListe(); boucleEtat(); });
setTimeout(function() { if (window.pywebview) { chargerListe(); boucleEtat(); } }, 500);
function _loopBH() { if (window.animer) window.animer(); requestAnimationFrame(_loopBH); }
requestAnimationFrame(_loopBH);


window.changerSource = changerSource;
setTimeout(function() {
  ["local", "stream", "fav"].forEach(function(s) {
    var el = document.getElementById("src-" + s);
    if (el) el.addEventListener("pointerdown", function(e) { e.stopPropagation(); changerSource(s, el); });
  });
}, 300);
