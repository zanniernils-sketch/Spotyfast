import os, time, json, glob, tempfile, subprocess

class ClientStreamingAudius:
    def __init__(self):
        self.dossier_tmp = tempfile.gettempdir()
        self._urls_pistes = {}
        self._proc = None

    def rechercher(self, requete: str, limite: int = 12):
        q = (requete or "").strip()
        if not q: return {"ok": True, "pistes": []}
        lim = min(15, max(1, int(limite)))
        self._urls_pistes.clear()
        cmd = ["python", "-m", "yt_dlp", f"ytsearch{lim}:{q}", "--dump-single-json", "--flat-playlist", "--no-warnings", "--ignore-errors"]
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore", creationflags=0x08000000, timeout=15)
            brut = (res.stdout or "").strip()
            if not brut: return {"ok": False, "erreur": "Aucun résultat trouvé.", "pistes": []}
            data = json.loads(brut)
            pistes = []
            for idx, it in enumerate((data.get("entries") or [])[:lim]):
                if not it: continue
                vid = it.get("id") or str(idx)
                url_v = it.get("url") or f"https://youtube.com{vid}"
                if not str(url_v).startswith("http"): url_v = f"https://youtube.com{vid}"
                titre = it.get("title") or "Titre inconnu"
                chaine = it.get("uploader") or it.get("channel") or ""
                nom_affiche = f"{chaine} - {titre}" if (chaine and chaine.lower() not in titre.lower()) else titre
                uid = f"yt_{vid}"
                self._urls_pistes[uid] = url_v
                pistes.append({"id": uid, "url": url_v, "nom": nom_affiche, "duree": int(it.get("duration") or 0)})
            return {"ok": True, "pistes": pistes}
        except Exception as e:
            return {"ok": False, "erreur": f"Erreur : {e}", "pistes": []}
    def preparer_flux(self, id_ou_url: str):
        u = id_ou_url if str(id_ou_url).startswith("http") else self._urls_pistes.get(id_ou_url)
        return self.preparer_flux_url(u)

    def preparer_flux_url(self, url_stream: str):
        self.liberer_tampon()
        if not url_stream: return None
        base = os.path.join(self.dossier_tmp, f"spotifast_buf_{int(time.time() * 1000)}")
        cmd = ["python", "-m", "yt_dlp", "-f", "bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio", "--no-playlist", "--no-warnings", "--max-filesize", "25M", "-o", base + ".%(ext)s", url_stream]
        try:
            self._proc = subprocess.Popen(cmd, creationflags=0x08000000)
            self._proc.wait(timeout=25)
            fichiers = glob.glob(base + ".*")
            return fichiers[0] if fichiers and os.path.getsize(fichiers[0]) > 2048 else None
        except Exception:
            self.liberer_tampon()
            return None

    def liberer_tampon(self):
        try:
            if self._proc and self._proc.poll() is None: self._proc.kill()
        except Exception: pass
        for ancien in glob.glob(os.path.join(self.dossier_tmp, "spotifast_buf_*.*")):
            try: os.remove(ancien)
            except Exception: pass
