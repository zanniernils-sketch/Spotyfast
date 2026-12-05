import json, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import yt_dlp

def _req_json(url, timeout=5):
    req = urllib.request.Request(url, headers={"User-Agent": "spotiFAST/2.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", errors="ignore"))

def _chercher_ytdlp(prefixe, source_tag, requete, limite):
    opts = {"quiet": True, "no_warnings": True, "extract_flat": True, "skip_download": True}
    res = []
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(f"{prefixe}{limite}:{requete}", download=False)
            for e in (info.get("entries") or []):
                if not e: continue
                vid = e.get("id") or ""
                url = e.get("url") or e.get("webpage_url") or (f"https://youtube.com{vid}" if prefixe == "ytsearch" else "")
                if not url: continue
                res.append({"id": f"{source_tag}_{vid}", "url": url, "nom": e.get("title") or "Sans titre", "duree": int(e.get("duration") or 0), "source": source_tag})
    except Exception:
        pass
    return res

def _chercher_audius(requete, limite=15):
    res = []
    try:
        q = urllib.parse.quote(requete)
        data = _req_json(f"https://audius.co{q}&app_name=spotiFAST")
        for t in (data.get("data") or [])[:limite]:
            tid = t.get("id")
            if not tid: continue
            artiste = (t.get("user") or {}).get("name") or ""
            titre = f"{artiste} - {t.get('title')}" if artiste else (t.get("title") or "Sans titre")
            res.append({"id": f"AUDIUS_{tid}", "url": f"https://audius.co{tid}/stream?app_name=spotiFAST", "nom": titre, "duree": int(t.get("duration") or 0), "source": "AUDIUS"})
    except Exception:
        pass
    return res

def _chercher_deezer(requete, limite=15):
    res = []
    try:
        q = urllib.parse.quote(requete)
        data = _req_json(f"https://deezer.com{q}&limit={limite}")
        for t in (data.get("data") or []):
            did = t.get("id")
            artiste = (t.get("artist") or {}).get("name") or ""
            titre = f"{artiste} - {t.get('title')}" if artiste else (t.get("title") or "")
            if not titre: continue
            res.append({"id": f"DZ_{did}", "url": f"ytsearch1:{titre} audio", "nom": titre, "duree": int(t.get("duration") or 0), "source": "DZ"})
    except Exception:
        pass
    return res

def rechercher_stream(requete):
    q = (requete or "").strip()
    if not q: return {"ok": True, "pistes": []}
    with ThreadPoolExecutor(max_workers=4) as ex:
        f_yt = ex.submit(_chercher_ytdlp, "ytsearch", "YT", q, 25)
        f_sc = ex.submit(_chercher_ytdlp, "scsearch", "SC", q, 20)
        f_au = ex.submit(_chercher_audius, q, 15)
        f_dz = ex.submit(_chercher_deezer, q, 15)
        listes = [f_yt.result(), f_sc.result(), f_au.result(), f_dz.result()]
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
    if url_ou_id.startswith("http") and "/stream?app_name=" in url_ou_id:
        return url_ou_id, None
    cible = url_ou_id if (url_ou_id.startswith("http") or url_ou_id.startswith("ytsearch")) else f"https://youtube.com{url_ou_id}"
    opts = {"format": "bestaudio/best", "quiet": True, "no_warnings": True, "noplaylist": True}
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(cible, download=False)
        if "entries" in info and info["entries"]: info = info["entries"][0]
        return info["url"], info.get("title")

class ClientStreamingAudius:
    def rechercher(self, requete):
        return rechercher_stream(requete)

    def url_stream(self, url_ou_id):
        url, _ = extraire_flux_audio(url_ou_id)
        return url

    def obtenir_flux(self, url_ou_id):
        return extraire_flux_audio(url_ou_id)
