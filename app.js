var _vortexTimer = null, _vortexAng = 0, _debutChargement = 0, _nomAvantChargement = "";
function setChargement(actif) {
  if (actif) {
    _debutChargement = performance.now();
    var elTitre = document.getElementById("track-title");
    if (elTitre) _nomAvantChargement = elTitre.innerText;
  }
  var wrap = document.getElementById("loading-star-wrap");
  if (wrap) wrap.style.display = actif ? "inline-flex" : "none";
  if (actif && !_vortexTimer) {
    _vortexTimer = setInterval(function() {
      var el = document.getElementById("loading-star-wrap");
      if (!el || el.style.display === "none") return;
      var r = el.getBoundingClientRect();
      _vortexAng += 0.45;
      var cx = r.left + r.width * 0.5 + Math.cos(_vortexAng) * 26;
      var cy = r.top + r.height * 0.5 + Math.sin(_vortexAng) * 26;
      if (window.perturberEau) window.perturberEau(cx, cy, window.innerWidth, window.innerHeight, 2, 48);
    }, 45);
  } else if (!actif && _vortexTimer) {
    clearInterval(_vortexTimer);
    _vortexTimer = null;
  }
}
﻿var _seekDrag = false;
window.addEventListener("pointerup", function() { _seekDrag = false; });
setTimeout(function() {
  var skEl = document.getElementById("seek");
  if (skEl) {
    skEl.addEventListener("pointerdown", function() { _seekDrag = true; });
    skEl.addEventListener("input", function() { document.getElementById("time-cur").innerText = fmt(this.value); });
  }
}, 300);

var pistes = [], pistesStream = [], pistesFav = [], favSet = {};
var pisteActuelleObj = null, sourceAudio = "local", timerStream = null;
var streamActifId = "", filtre = "", modeVisu = "bh", dernierIdx = -1;
var gMouseX = -9999, gMouseY = -9999, sMouseX = -9999, sMouseY = -9999, gActif = false;
var spec = new Array(48).fill(0), sSpec = new Array(48).fill(0), bass = 0, mid = 0, high = 0, lastB = 0, ondes = [];

var etoiles = Array.from({length: 110}, function(_, i) {
  return { x: ((i * 73) % 100) / 100, y: ((i * 137) % 100) / 100, s: 0.6 + (i % 3) * 0.7, p: i * 0.5, c: i % 4 === 0 ? "#bae6fd" : (i % 3 === 0 ? "#fef08a" : "#ffffff") };
});
var parts = Array.from({length: 110}, function(_, i) {
  var rN = (i % 30) / 30;
  return { ang: (i * 2.39996) % (Math.PI * 2), rN: rN, spd: (0.022 - rN * 0.013), sz: 1.0 + (1 - rN) * 2.1, yO: ((i % 7) - 3) * 0.016, col: i % 5 === 0 ? "#ffffff" : (i % 3 === 0 ? "#fde047" : (i % 2 === 0 ? "#fb923c" : "#ef4444")) };
});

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

window.setVisu = function(m, el) {
  modeVisu = m;
  document.querySelectorAll(".topbar .tab").forEach(function(b) { b.classList.remove("active"); });
  if (el) el.classList.add("active");
};

window.togglePlay = function() { if (window.pywebview) pywebview.api.play_pause(); };
window.pisteSuivante = function() { if (window.pywebview) { setChargement(true); pywebview.api.suivant(); } };
window.pistePrecedente = function() { if (window.pywebview) { setChargement(true); pywebview.api.precedent(); } };
window.toggleBoucle = function() { if (window.pywebview) pywebview.api.toggle_boucle(); };
window.toggleAlea = function() { if (window.pywebview) pywebview.api.toggle_aleatoire(); };
window.chercherPos = function(v) { if (window.pywebview) pywebview.api.chercher(parseFloat(v)); };
window.majVol = function(v) { if (window.pywebview) pywebview.api.volume(parseFloat(v)); };
window.changerBass = function(v) { if (window.pywebview) pywebview.api.bass_boost(parseFloat(v)); };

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
  b.innerText = on ? "★" : "☆";
  b.style.color = on ? "#fbbf24" : "#f8fafc";
}

window.toggleFavActuel = function() { if (pisteActuelleObj) basculerFavori(null, pisteActuelleObj); };

window.changerSource = function(src, el) {
  sourceAudio = src;
  ["local", "stream", "fav"].forEach(function(s) {
    var b = document.getElementById("src-" + s);
    if (b) b.classList.toggle("active", src === s);
  });
  var inp = document.getElementById("search"), msg = document.getElementById("stream-msg");
  if (msg) msg.style.display = "none";
  if (src === "local") {
    inp.placeholder = "🔍 Filtrer les morceaux locaux...";
    document.getElementById("track-count").innerText = "BIBLIOTHÈQUE • " + pistes.length + " TITRES";
    afficherListe(dernierIdx);
  } else if (src === "stream") {
    inp.placeholder = "🌐 Rechercher une musique...";
    document.getElementById("track-count").innerText = "STREAMING • " + pistesStream.length + " RÉSULTATS";
    if (pistesStream.length === 0 && !inp.value.trim()) {
      inp.value = "phonk bass boosted";
      lancerRechercheStream();
      return;
    }
    afficherListeStream();
  } else {
    inp.placeholder = "🔍 Filtrer mes favoris...";
    document.getElementById("track-count").innerText = "FAVORIS • " + pistesFav.length + " TITRES";
    afficherListeFav();
  }
};

window.gererRecherche = function() {
  if (sourceAudio === "local") { filtre = document.getElementById("search").value.toLowerCase(); afficherListe(dernierIdx); }
  else if (sourceAudio === "fav") { filtre = document.getElementById("search").value.toLowerCase(); afficherListeFav(); }
  else { clearTimeout(timerStream); timerStream = setTimeout(lancerRechercheStream, 500); }
};

function lancerRechercheStream() {
  if (sourceAudio !== "stream" || !window.pywebview) return;
  var q = document.getElementById("search").value.trim(), msg = document.getElementById("stream-msg");
  if (!q) { pistesStream = []; if (msg) msg.style.display = "none"; afficherListeStream(); return; }
  if (msg) { msg.innerText = "Recherche en cours..."; msg.style.display = "block"; }
  pywebview.api.rechercher_stream(q).then(function(res) {
    pistesStream = (res && res.ok) ? (res.pistes || []) : [];
    if (msg) {
      msg.style.display = pistesStream.length === 0 ? "block" : "none";
      if (pistesStream.length === 0) msg.innerText = (res && res.erreur) ? res.erreur : "Aucun résultat.";
    }
    document.getElementById("track-count").innerText = "STREAMING • " + pistesStream.length + " RÉSULTATS";
    afficherListeStream();
  });
}

function creerLigne(nom, badge, actif, objFav, onPlay) {
  var btn = document.createElement("button");
  btn.className = "track" + (actif ? " active" : "");
  var on = !!favSet[objFav.cle];
  btn.innerHTML = "<span style='flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px;'>"
    + (actif ? "◈  " : "•  ") + nom + "</span>"
    + "<span style='display:flex;align-items:center;gap:8px;flex-shrink:0;'>"
    + "<span class='fav-star' style='font-size:15px;color:" + (on ? "#fbbf24" : "rgba(255,255,255,0.45)") + ";'>"
    + (on ? "★" : "☆") + "</span>"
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
      setChargement(true);
      document.getElementById("track-title").innerText = "Préparation : " + p.nom;
      if (window.pywebview && pywebview.api) {
        if (pywebview.api.jouer) pywebview.api.jouer(p.idx);
        else if (pywebview.api.jouer_par_nom) pywebview.api.jouer_par_nom(p.nom);
      }
    }));
  });
}

function afficherListeStream() {
  if (sourceAudio !== "stream") return;
  var box = document.getElementById("playlist");
  box.innerHTML = "";
  pistesStream.forEach(function(p, idx) {
    var obj = { cle: "stream:" + p.id, type: "stream", id: p.id, url: p.url || p.id, nom: p.nom, duree: p.duree };
    box.appendChild(creerLigne(p.nom, (p.source ? p.source + ' • ' : '') + fmt(p.duree), p.id === streamActifId, obj, function() {
      streamActifId = p.id; pisteActuelleObj = obj; majBoutonFavActuel(); afficherListeStream();
      setChargement(true); document.getElementById("track-title").innerText = "Chargement du flux...";
      pywebview.api.definir_file_stream(pistesStream, idx);
      pywebview.api.jouer_stream(p.url || p.id, p.nom);
    }));
  });
}

function afficherListeFav() {
  if (sourceAudio !== "fav") return;
  document.getElementById("track-count").innerText = "FAVORIS • " + pistesFav.length + " TITRES";
  var box = document.getElementById("playlist");
  box.innerHTML = "";
  pistesFav.filter(function(f) { return f.nom.toLowerCase().includes(filtre); }).forEach(function(f) {
    var idx = pistesFav.indexOf(f);
    box.appendChild(creerLigne(f.nom, f.type === "stream" ? fmt(f.duree) : (f.ext || "LOCAL"), pisteActuelleObj && pisteActuelleObj.cle === f.cle, f, function() {
      pisteActuelleObj = f; majBoutonFavActuel(); afficherListeFav();
      if (f.type === "local") { streamActifId = ""; setChargement(true); document.getElementById("track-title").innerText = "Préparation : " + f.nom; if(pywebview.api.jouer && f.idx !== undefined) pywebview.api.jouer(f.idx); else pywebview.api.jouer_par_nom(f.nom); }
      else {
        streamActifId = f.id;
        setChargement(true); document.getElementById("track-title").innerText = "Chargement du flux...";
        pywebview.api.definir_file_stream(pistesFav, idx);
        pywebview.api.jouer_stream(f.url || f.id, f.nom);
      }
    }));
  });
}

window.chargerListe = function() {
  if (!window.pywebview) return;
  chargerFavoris();
  pywebview.api.scanner_musiques().then(function(res) {
    pistes = res || [];
    if (sourceAudio === "local") {
document.getElementById("track-count").innerText = "BIBLIOTHÈQUE • " + pistes.length + " TITRES";
afficherListe(dernierIdx);
}
});
};
var _etatEnCours = false;
function boucleEtat() {
if (!window._appEnArrierePlan && !_etatEnCours && window.pywebview && pywebview.api && pywebview.api.etat) {
_etatEnCours = true;
pywebview.api.etat().then(function(st) {
_etatEnCours = false;
if (!st) return;
var titreTxt = st.nom || "Sélectionnez un morceau"; var ecoule = performance.now() - _debutChargement; if (ecoule > 450 && st.en_lecture && !titreTxt.startsWith("Chargement") && !titreTxt.startsWith("Préparation")) { setChargement(false); } if (!document.getElementById("track-title").innerText.startsWith("Préparation") || st.en_lecture) { document.getElementById("track-title").innerText = titreTxt; }
document.getElementById("btn-play").innerHTML = st.en_lecture ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.5"></rect><rect x="14" y="4" width="4" height="16" rx="1.5"></rect></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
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
setTimeout(boucleEtat, window._appEnArrierePlan ? 650 : 45);
}
window.addEventListener("pywebviewready", function() { chargerListe(); boucleEtat(); });
setTimeout(function() { if (window.pywebview) { chargerListe(); boucleEtat(); } }, 500);
setInterval(function() { if (!window._appEnArrierePlan && window.animer) window.animer(); }, 1000 / 80);


function _majCouleurRails() {
  ["seek", "vol", "bass"].forEach(function(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var min = parseFloat(el.min) || 0, max = parseFloat(el.max) || 100, val = parseFloat(el.value) || 0;
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.background = "linear-gradient(90deg, rgba(255,255,255,0.85) 0%, #38bdf8 " + pct + "%, rgba(255,255,255,0.14) " + pct + "%)";
  });
}
setInterval(_majCouleurRails, 60);
