import ctypes, gc

def _liberer_ram_windows():
    gc.collect()
    try:
        pid = os.getpid()
        h = ctypes.windll.kernel32.OpenProcess(0x0100 | 0x0400, False, pid)
        if h:
            ctypes.windll.kernel32.SetProcessWorkingSetSize(h, -1, -1)
            ctypes.windll.kernel32.CloseHandle(h)
    except Exception:
        pass

import os, json, random, time, ctypes
import webview

try:
    ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("nilsznr.spotifast.studio")
except Exception:
    pass

from moteur_audio import MoteurAudioBass
from stream_api import ClientStreamingAudius

DOSSIER_BASE = os.path.dirname(os.path.abspath(__file__))
os.chdir(DOSSIER_BASE)
EXTENSIONS_AUDIO = (".mp3", ".wav", ".ogg", ".flac", ".m4a", ".aac")

class ApiLecteur:
    def __init__(self):
        self.moteur = MoteurAudioBass()
        self.stream_client = ClientStreamingAudius()
        self.fichier_fav = os.path.join(DOSSIER_BASE, "favoris.json")
        try: self.favoris = json.load(open(self.fichier_fav, encoding="utf-8")) if os.path.exists(self.fichier_fav) else []
        except Exception: self.favoris = []
        self.tous, self.idx, self.boucle, self.alea = [], -1, False, False
        self.titre_stream_actuel, self.file_stream, self.idx_stream = "", [], -1

    def obtenir_favoris(self): return self.favoris
    def toggle_favori(self, item):
        c = item.get("cle")
        self.favoris = [x for x in self.favoris if x.get("cle") != c] if any(x.get("cle") == c for x in self.favoris) else [item] + self.favoris
        json.dump(self.favoris, open(self.fichier_fav, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        return self.favoris

    def scanner_musiques(self):
        dossiers = [DOSSIER_BASE, os.path.join(os.path.expanduser("~"), "Music"), os.path.join(os.path.expanduser("~"), "Downloads")]
        trouves, vus = [], set()
        for d in dossiers:
            if not os.path.isdir(d): continue
            for racine, _, fichiers in os.walk(d):
                for nom in sorted(fichiers):
                    if nom.lower().endswith(EXTENSIONS_AUDIO) and not nom.startswith("spotifast_buf_"):
                        c = os.path.join(racine, nom)
                        if c not in vus: vus.add(c); trouves.append(c)
        self.tous = trouves
        return [{"idx": i, "nom": os.path.splitext(os.path.basename(c))[0], "ext": os.path.splitext(c)[1].upper()[1:]} for i, c in enumerate(self.tous)]


    def jouer_par_nom(self, nom: str):
        for i, c in enumerate(self.tous):
            if os.path.splitext(os.path.basename(c))[0] == nom:
                return self.jouer_index(i)
        return self.etat()

    def jouer_index(self, idx: int):
        if 0 <= idx < len(self.tous):
            self.titre_stream_actuel = ""; self.stream_client.liberer_tampon(); self.idx = idx
            self.moteur.charger_et_jouer(self.tous[idx], 0.0)
        return self.etat()

    def definir_file_stream(self, liste, idx=-1):
        self.file_stream = liste if isinstance(liste, list) else []; self.idx_stream = int(idx); return True

    def rechercher_stream(self, requete: str): return self.stream_client.rechercher(requete, 15)

    def jouer_stream(self, url_stream: str, nom: str):
        tmp = self.stream_client.preparer_flux(url_stream)
        if not tmp: return {"ok": False, "erreur": "Flux indisponible."}
        self.idx = -1; self.titre_stream_actuel = nom or "Streaming"; self.moteur.charger_et_jouer(tmp, 0.0)
        return {"ok": True}

    def play_pause(self): self.moteur.basculer_pause(); return self.etat()
    def _jouer_el(self, i):
        if not (0 <= i < len(self.file_stream)): return self.etat()
        self.idx_stream = i; it = self.file_stream[i]
        return self.jouer_index(int(it["idx"])) if it.get("type") == "local" and "idx" in it else self.jouer_stream(it.get("url") or it.get("id"), it.get("nom", "Streaming"))

    def suivant(self):
        if self.titre_stream_actuel and self.file_stream:
            n = len(self.file_stream); return self._jouer_el(random.randint(0, n - 1) if self.alea else (self.idx_stream + 1) % n)
        if self.tous: return self.jouer_index(random.randint(0, len(self.tous) - 1) if self.alea else (self.idx + 1) % len(self.tous))

    def precedent(self):
        if self.titre_stream_actuel and self.file_stream: return self._jouer_el((self.idx_stream - 1) % len(self.file_stream))
        if self.tous: return self.jouer_index((self.idx - 1) % len(self.tous))

    def toggle_boucle(self): self.boucle = not self.boucle; return self.etat()
    def toggle_aleatoire(self): self.alea = not self.alea; return self.etat()
    def chercher(self, pos: float): self.moteur.definir_position(pos)
    def volume(self, v: float): self.moteur.definir_volume(v)
    def bass_boost(self, b: float): self.moteur.definir_bass(b)

    def etat(self):
        if self.moteur.fin_piste and (self.idx != -1 or self.titre_stream_actuel):
            self.moteur.fin_piste = False
            if self.boucle:
                if self.titre_stream_actuel and os.path.exists(self.moteur.chemin_actuel): self.moteur.charger_et_jouer(self.moteur.chemin_actuel, 0.0)
                elif self.idx != -1: self.jouer_index(self.idx)
            else: self.suivant()
        nom = self.titre_stream_actuel or (os.path.splitext(os.path.basename(self.tous[self.idx]))[0] if 0 <= self.idx < len(self.tous) else "Sélectionnez un morceau")
        return {"nom": nom, "idx": self.idx, "en_lecture": self.moteur.en_lecture, "pos": self.moteur.obtenir_position(), "duree": self.moteur.duree_totale, "boucle": self.boucle, "aleatoire": self.alea, "bass": getattr(self.moteur, "gain_bass", 0.0), "spectre": self.moteur.obtenir_spectre()}


def activer_verre_windows():
    import time, ctypes.wintypes
    user32 = ctypes.windll.user32
    pid_cible = os.getpid()
    WNDENUMPROC = ctypes.WINFUNCTYPE(ctypes.wintypes.BOOL, ctypes.wintypes.HWND, ctypes.wintypes.LPARAM)

    def cb(hwnd, _):
        pid = ctypes.wintypes.DWORD()
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        if pid.value == pid_cible and user32.IsWindowVisible(hwnd):
            ex_style = user32.GetWindowLongW(hwnd, -20)
            user32.SetWindowLongW(hwnd, -20, ex_style | 0x00080000)
            # 234 sur 255 (~92% d'opacite) : verre fume noir-violet subtil
            user32.SetLayeredWindowAttributes(hwnd, 0, 234, 0x00000002)
        return True

    for _ in range(30):
        user32.EnumWindows(WNDENUMPROC(cb), 0)
        time.sleep(0.15)

import threading
threading.Thread(target=activer_verre_windows, daemon=True).start()
api = ApiLecteur()
fenetre = webview.create_window("spotiFAST", url=os.path.join(DOSSIER_BASE, "ui.html"), js_api=api, width=1060, height=660, frameless=True, transparent=False, background_color='#06080F')
api.fermer = lambda: fenetre.destroy()
api.minimiser = lambda: fenetre.minimize()
ico = os.path.join(DOSSIER_BASE, "logo_spotifast.ico")
webview.start(icon=ico if os.path.exists(ico) else None)



