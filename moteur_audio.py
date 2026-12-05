import gc
﻿import os, time, tempfile, wave, subprocess, glob, threading
import numpy as np
import pygame

class MoteurAudioBass:
    def __init__(self):
        try:
            pygame.mixer.init(frequency=44100, size=-16, channels=2, buffer=1024)
        except Exception:
            pass
        self.chemin_actuel = ""
        self.en_lecture = False
        self.fin_piste = False
        self.duree_totale = 0.0
        self.gain_bass = 0.0
        self.vol = 0.85
        self._offset_pos = 0.0
        self._t_depart = 0.0
        self._pcm_brut = None
        self._sub_cache = None
        self._sr = 44100
        self._tmp_wav = ""
        self._lock = threading.Lock()
        self._dernier_bass_t = 0.0

    def _nettoyer_tmp(self):
        try:
            pygame.mixer.music.stop()
            pygame.mixer.music.unload()
        except Exception:
            pass
        for f in glob.glob(os.path.join(tempfile.gettempdir(), "spotifast_rt_bass_*.wav")):
            try:
                os.remove(f)
            except Exception:
                pass

    def _decoder_pcm(self, chemin: str):
        self._pcm_brut = None
        self._sub_cache = None
        try:
            import imageio_ffmpeg
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            ffmpeg_exe = "ffmpeg"

        cmd = [ffmpeg_exe, "-y", "-i", chemin, "-f", "s16le", "-acodec", "pcm_s16le", "-ar", "44100", "-ac", "2", "-"]
        try:
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, creationflags=0x08000000, timeout=25)
            if res.returncode == 0 and len(res.stdout) > 4096:
                arr = np.frombuffer(res.stdout, dtype=np.int16).reshape(-1, 2).astype(np.float32)
                self._pcm_brut = arr
                self._sr = 44100
                self.duree_totale = len(arr) / 44100.0
                self._preparer_sub_cache()
                return
        except Exception:
            pass

        try:
            snd = pygame.mixer.Sound(chemin)
            self.duree_totale = float(snd.get_length())
            arr = pygame.sndarray.array(snd).astype(np.float32)
            if arr.ndim == 1:
                arr = np.column_stack((arr, arr))
            self._pcm_brut = arr
        except Exception:
            self._pcm_brut = None
        self._sub_cache = None

    def _preparer_sub_cache(self):
        if self._pcm_brut is None:
            self._sub_cache = None
            return
        # Double passe-bas vectorise en C (< 65 Hz, ultra rapide)
        k = np.hanning(360).astype(np.float32)
        k /= np.sum(k)
        g = np.convolve(np.convolve(self._pcm_brut[:, 0], k, mode="same"), k, mode="same")
        d = np.convolve(np.convolve(self._pcm_brut[:, 1], k, mode="same"), k, mode="same")
        self._sub_cache = np.column_stack((g, d))

    def _appliquer_bass_boost(self) -> str:
        self._nettoyer_tmp()
        if self._pcm_brut is None:
            return self.chemin_actuel
        if self.gain_bass <= 0.02:
            if self.chemin_actuel.lower().endswith((".mp3", ".wav", ".ogg")):
                return self.chemin_actuel
            # Convertir les .m4a / .aac en WAV standard meme a 0% de basses
            pcm_int16 = np.clip(self._pcm_brut, -32767.0, 32767.0).astype(np.int16)
            self._tmp_wav = os.path.join(tempfile.gettempdir(), f"spotifast_rt_bass_{int(time.time() * 1000)}.wav")
            with wave.open(self._tmp_wav, "wb") as wf:
                wf.setnchannels(2)
                wf.setsampwidth(2)
                wf.setframerate(self._sr)
                wf.writeframes(pcm_int16.tobytes())
            return self._tmp_wav

        fenetre = 420
        noyau = np.ones(fenetre, dtype=np.float32) / fenetre
        basses_g = np.convolve(self._pcm_brut[:, 0], noyau, mode="same")
        basses_d = np.convolve(self._pcm_brut[:, 1], noyau, mode="same")
        basses = np.column_stack((basses_g, basses_d))

        boost = self.gain_bass * 6.5
        mix = self._pcm_brut * max(0.25, 1.0 - self.gain_bass * 0.22) + basses * boost
        mix = np.tanh(mix / 24000.0) * 32000.0
        pcm_int16 = mix.astype(np.int16)

        self._tmp_wav = os.path.join(tempfile.gettempdir(), f"spotifast_rt_bass_{int(time.time() * 1000)}.wav")
        with wave.open(self._tmp_wav, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(self._sr)
            wf.writeframes(pcm_int16.tobytes())
        return self._tmp_wav

    def charger_et_jouer(self, chemin: str, pos: float = 0.0, redecoder: bool = True):
        with self._lock:
            self._charger_et_jouer_sync(chemin, pos, redecoder)

    def _charger_et_jouer_sync(self, chemin: str, pos: float = 0.0, redecoder: bool = True):
        if not chemin or not os.path.exists(chemin):
            return
        if redecoder or chemin != self.chemin_actuel or self._pcm_brut is None:
            self.chemin_actuel = chemin
            self._decoder_pcm(chemin)
        self.fin_piste = False
        cible = self._appliquer_bass_boost()
        try:
            pygame.mixer.music.load(cible)
            pygame.mixer.music.set_volume(self.vol)
            pygame.mixer.music.play(start=max(0.0, float(pos)))
            self._offset_pos = float(pos)
            self._t_depart = time.time()
            self.en_lecture = True
        except Exception:
            self.en_lecture = False

    def basculer_pause(self):
        if not self.chemin_actuel:
            return
        if self.en_lecture:
            self._offset_pos = self.obtenir_position()
            pygame.mixer.music.pause()
            self.en_lecture = False
        else:
            pygame.mixer.music.unpause()
            self._t_depart = time.time()
            self.en_lecture = True

    def arreter(self):
        self._nettoyer_tmp()
        self.en_lecture = False
        self._offset_pos = 0.0

    def definir_position(self, pos: float):
        if self.chemin_actuel:
            self.charger_et_jouer(self.chemin_actuel, float(pos), redecoder=False)

    def obtenir_position(self) -> float:
        if not self.en_lecture:
            return self._offset_pos
        pos = self._offset_pos + (time.time() - self._t_depart)
        if self.duree_totale > 0 and pos >= self.duree_totale:
            self.en_lecture = False
            self.fin_piste = True
            return self.duree_totale
        return pos

    def definir_volume(self, v: float):
        self.vol = max(0.0, min(1.0, float(v)))
        try:
            pygame.mixer.music.set_volume(self.vol)
        except Exception:
            pass

    def definir_bass(self, b: float):
        nouveau = max(0.0, min(3.0, float(b)))
        if abs(nouveau - self.gain_bass) < 0.03:
            return
        self.gain_bass = nouveau
        if self.chemin_actuel and os.path.exists(self.chemin_actuel):
            pos_actuelle = self.obtenir_position()
            etait_en_lecture = self.en_lecture
            self.charger_et_jouer(self.chemin_actuel, pos_actuelle, redecoder=False)
            if not etait_en_lecture:
                pygame.mixer.music.pause()
                self.en_lecture = False

    def obtenir_spectre(self):
        pcm = self._pcm_brut
        if not self.en_lecture or pcm is None:
            return [0.0] * 48
        # Compensation de latence audio (+65 ms) pour coller exactement au son entendu
        idx = int((self.obtenir_position() + 0.065) * self._sr)
        if idx < 0 or idx + 2048 >= len(pcm):
            return [0.0] * 48
        bloc = pcm[idx:idx + 2048, 0] * np.hanning(2048)
        fft = np.abs(np.fft.rfft(bloc))[:150]
        bandes = np.array_split(fft, 48)
        # Limiter le gain visuel a +45% max (meme a 300% de basses) pour eviter que le spectre bloque a 1.0
        boost = 1.0 + min(1.0, self.gain_bass) * 0.45
        spec = []
        for i, b in enumerate(bandes):
            brut = (np.mean(b) / 175000.0) * (boost if i < 8 else 1.0)
            if brut < 0.18:
                val = 0.0
            else:
                norm = min(1.0, (brut - 0.18) / 0.82)
                val = (norm ** 1.65) * 1.25
            spec.append(min(1.0, round(float(val), 3)))
        return spec
