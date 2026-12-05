import json, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
import yt_dlp

def _req_json(url, timeout=3):
    req = urllib.request.Request(url, headers={"User-Agent": "spotiFAST/2.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", errors="ignore"))

def _chercher_ytdlp(prefixe, tag, q, lim):
    opts = {"quiet": True, "no_warnings": True, "extract_flat": "in_playlist", "skip_download": True, "socket_timeout": 3}
    res = []
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(f"{prefixe}{lim}:{q}", download=False)
            for e in (info.get("entries") or []):
                if not e: continue
                vid = e.get("id") or ""
                url = e.get("url") or e.get("webpage_url") or (f"https://youtube.com{vid}" if prefixe == "ytsearch" else "")
                if url:
                    res.append({"id": f"{tag}_{vid}", "url": url, "nom": e.get("title") or "Sans titre", "duree": int(e.get("duration") or 0), "source": tag})
    except Exception:
        pass
    return res

def _chercher_deezer(q, lim=20):
    res = []
    try:
        data = _req_json(f"https://deezer.com{urllib.parse.quote(q)}&limit={lim}")
        for t in (data.get("data") or []):
            art = (t.get("artist") or {}).get("name") or ""
            nom = f"{art} - {t.get('title')}" if art else (t.get("title") or "")
            if nom:
                res.append({"id": f"DZ_{t.get('id')}", "url": f"ytsearch1:{nom} audio", "nom": nom, "duree": int(t.get("duration") or 0), "source": "DZ"})
    except Exception:
        pass
    return res

def _chercher_itunes(q, lim=20):
    res = []
    try:
        data = _req_json(f"https://apple.com{urllib.parse.quote(q)}&media=music&limit={lim}")
        for t in (data.get("results") or []):
            art, trk = t.get("artistName") or "", t.get("trackName") or ""
            nom = f"{art} - {trk}" if art else trk
            if nom:
                res.append({"id": f"IT_{t.get('trackId')}", "url": f"ytsearch1:{nom} audio", "nom": nom, "duree": int((t.get("trackTimeMillis") or 0) // 1000), "source": "APPLE"})
    except Exception:
        pass
    return res

def rechercher_stream(requete):
    q = (requete or "").strip()
    if not q: return {"ok": True, "pistes": []}
    ex = ThreadPoolExecutor(max_workers=4)
    futs = [
        ex.submit(_chercher_deezer, q, 20),
        ex.submit(_chercher_itunes, q, 20),
        ex.submit(_chercher_ytdlp, "ytsearch", "YT", q, 20),
        ex.submit(_chercher_ytdlp, "scsearch", "SC", q, 15)
    ]
    listes = []
    try:
        for f in as_completed(futs, timeout=4.5):
            try: listes.append(f.result(timeout=0.1))
            except Exception: pass
    except Exception:
        pass
    ex.shutdown(wait=False, cancel_futures=True)

    pistes, vus = [], set()
    for i in range(max((len(l) for l in listes), default=0)):
        for l in listes:
            if i < len(l):
                cle = l[i]["nom"].lower().strip()
                if cle not in vus:
                    vus.add(cle)
                    pistes.append(l[i])
    return {"ok": True, "pistes": pistes, "erreur": "" if pistes else "Aucun résultat trouvé."}

def extraire_flux_audio(url_ou_id):
    cible = url_ou_id if (url_ou_id.startswith("http") or url_ou_id.startswith("ytsearch")) else f"https://youtube.com{url_ou_id}"
    opts = {"format": "bestaudio/best", "quiet": True, "no_warnings": True, "noplaylist": True, "socket_timeout": 6}
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(cible, download=False)
        if "entries" in info and info["entries"]: info = info["entries"][0]
        return info["url"], info.get("title")

class ClientStreamingAudius:
    def rechercher(self, requete, limite=25): return rechercher_stream(requete)
    def url_stream(self, url_ou_id): return extraire_flux_audio(url_ou_id)[0]
    def obtenir_flux(self, url_ou_id): return extraire_flux_audio(url_ou_id)

    def preparer_flux(self, url_ou_id):
        import os, tempfile, uuid
        cible = url_ou_id if (url_ou_id.startswith("http") or url_ou_id.startswith("ytsearch")) else f"https://youtube.com{url_ou_id}"
        dossier_tmp = os.path.join(tempfile.gettempdir(), "spotifast_stream")
        os.makedirs(dossier_tmp, exist_ok=True)
        base_out = os.path.join(dossier_tmp, f"flux_{uuid.uuid4().hex[:10]}")
        opts = {
            "format": "bestaudio[ext=m4a]/bestaudio/best",
            "outtmpl": base_out + ".%(ext)s",
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
            "socket_timeout": 8,
        }
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(cible, download=True)
            if "entries" in info and info["entries"]:
                info = info["entries"][0]
            fichier = ydl.prepare_filename(info)
            if os.path.exists(fichier):
                return fichier
            for f in os.listdir(dossier_tmp):
                if f.startswith(os.path.basename(base_out)):
                    return os.path.join(dossier_tmp, f)
        return None

    def liberer_tampon(self):
        import os, tempfile, glob
        dossier_tmp = os.path.join(tempfile.gettempdir(), "spotifast_stream")
        if os.path.isdir(dossier_tmp):
            for f in glob.glob(os.path.join(dossier_tmp, "*")):
                try:
                    os.remove(f)
                except Exception:
                    pass
