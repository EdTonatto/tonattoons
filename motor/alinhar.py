"""Descobre o segundo em que cada palavra é dita, para a legenda seguir a voz.

Uma voz sintética local (espeak) lê o mesmo texto, e a comparação das duas gravações dá o tempo de
cada palavra. Também avisa quando um áudio parece ser de outra fala.
"""
import ctypes as c
import os
import re

import numpy as np

PASSO = 0.01  # resolução da comparação, em segundos


class _Evento(c.Structure):
    _fields_ = [
        ("type", c.c_int),
        ("uid", c.c_uint),
        ("pos", c.c_int),
        ("len", c.c_int),
        ("ms", c.c_int),
        ("sample", c.c_int),
        ("ud", c.c_void_p),
        ("id", c.c_char * 8),
    ]


VOZES = {"pt": b"pt-br", "en": b"en-us"}


class _Espeak:
    def __init__(self, idioma="pt"):
        import espeakng_loader

        self.lib = c.CDLL(espeakng_loader.get_library_path())
        self.partes, self.eventos = [], []
        self.callback = c.CFUNCTYPE(c.c_int, c.POINTER(c.c_short), c.c_int, c.POINTER(_Evento))(self._recebe)
        dados = espeakng_loader.get_data_path()
        self.sr = self.lib.espeak_Initialize(1, 0, os.path.dirname(dados).encode(), 0)
        if self.sr < 0:
            self.sr = self.lib.espeak_Initialize(1, 0, dados.encode(), 0)
        if self.sr < 0:
            raise RuntimeError("o espeak não abriu")
        self.lib.espeak_SetSynthCallback(self.callback)
        nome = VOZES.get(idioma, VOZES["pt"])
        if self.lib.espeak_SetVoiceByName(nome) != 0:
            raise RuntimeError(f"o espeak não tem a voz {nome.decode()}")
        self.lib.espeak_SetParameter(1, 165, 0)

    def _recebe(self, onda, n, ev):
        if onda and n > 0:
            self.partes.append(np.ctypeslib.as_array(onda, (n,)).copy())
        i = 0
        while ev[i].type:
            if ev[i].type == 1:  # começo de palavra
                self.eventos.append((ev[i].pos - 1, ev[i].ms / 1000))
            i += 1
        return 0

    def le(self, texto):
        self.partes.clear()
        self.eventos.clear()
        b = texto.encode()
        self.lib.espeak_Synth(b, len(b) + 1, 0, 1, 0, 1, None, None)
        self.lib.espeak_Synchronize()
        return np.concatenate(self.partes).astype(np.float32) / 32768, list(self.eventos)


def _marcas(x, sr):
    import librosa

    x = librosa.resample(x, orig_sr=sr, target_sr=16000)
    m = librosa.feature.mfcc(y=x, sr=16000, n_mfcc=20, n_fft=400, hop_length=160, n_mels=40)
    m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6)
    return np.vstack([m, librosa.feature.delta(m) * 0.7])


def _compara(a, b):
    import librosa

    passos = np.array([[1, 1], [1, 2], [2, 1], [0, 1], [1, 0]])
    custo, caminho = librosa.sequence.dtw(
        a, b, metric="cosine", step_sizes_sigma=passos, weights_add=np.array([0, 0, 0, 0.12, 0.12])
    )
    return custo[-1, -1] / len(caminho), caminho[::-1]


def _fala_sintetica(cena, voz):
    """Palavras da legenda, tempo de cada uma na voz sintética e o som dela."""
    palavras = cena["fala"].replace("*", "").split(" ")
    x, eventos = voz.le(re.sub(r"[“”]", "", " ".join(palavras)))
    pos, inicios = 0, []
    for p in palavras:
        inicios.append(pos)
        pos += len(re.sub(r"[“”]", "", p)) + 1
    tempos = []
    for k in inicios:
        z = [t for p, t in eventos if k - 1 <= p <= k + 4]
        tempos.append(z[0] if z else None)
    if tempos[0] is None:
        tempos[0] = 0
    ok = [i for i, v in enumerate(tempos) if v is not None]
    tempos = np.interp(range(len(tempos)), ok, [tempos[i] for i in ok])
    return palavras, tempos, _marcas(x, voz.sr)


def _pausas(y, sr):
    h = int(sr * PASSO)
    nivel = np.array([np.mean(y[k : k + h] ** 2) for k in range(0, len(y) - h, h)])
    mudo = 20 * np.log10(np.sqrt(nivel) + 1e-7) < -34
    k, achadas = 0, []
    while k < len(mudo):
        j = k
        while j < len(mudo) and mudo[j]:
            j += 1
        if j - k >= 12:
            achadas.append((k * PASSO, j * PASSO))
        k = max(j, k + 1)
    return achadas


def alinhar(cenas, pasta_audio, idioma="pt"):
    """Devolve {numero da cena: [segundo de cada palavra]}."""
    import librosa

    voz = _Espeak(idioma)
    sinteticas = [_fala_sintetica(q, voz) for q in cenas]
    reais = []
    for q in cenas:
        y, sr = librosa.load(str(pasta_audio / f"{q['n']}.wav"), sr=None)
        reais.append((_marcas(y, sr), y, sr))
    tempos = {}
    for i, q in enumerate(cenas):
        som, y, sr = reais[i]
        comparacoes = [_compara(som, s[2]) for s in sinteticas]
        custos = [x[0] for x in comparacoes]
        melhor = int(np.argmin(custos))
        if melhor != i:
            print(f"  ATENÇÃO: o áudio {q['n']} parece ser a fala {cenas[melhor]['n']}. Confira se não estão trocados.")
        palavras, previstos, _ = sinteticas[i]
        caminho = comparacoes[i][1]
        jj = np.unique(caminho[:, 1])
        aa = [np.median(caminho[caminho[:, 1] == j, 0]) for j in jj]
        u = [float(np.interp(v / PASSO, jj, aa)) * PASSO for v in previstos]
        # palavra logo antes ou dentro de uma pausa começa quando a pausa acaba
        pausas = _pausas(y, sr)
        for n in range(1, len(palavras)):
            if re.search(r"[.?!:,…]”?$", palavras[n - 1]):
                z = [b for a, b in pausas if a - 0.35 <= u[n] <= b + 0.35 and b < len(y) / sr - 0.15]
                if z:
                    u[n] = min(z, key=lambda b: abs(b - u[n]))
        tempos[q["n"]] = [round(float(v), 2) for v in np.maximum.accumulate(u)]
    return tempos
