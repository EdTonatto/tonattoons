"""Trilha original deste vídeo:  python trilha.py SEGUNDOS  ->  trilha.wav

O montador roda este arquivo depois de renderizar. Os começos das cenas, para os efeitos
sonoros, estão em tempos_cenas.json: {"inicio": {"01": 0.0, "02": 5.4}, "total": 12.1}
"""
import json
import sys
import wave

import numpy as np

SR = 44100
BPM = 108
ACORDES = [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69]]  # notas MIDI

total = float(sys.argv[1])
n = int(total * SR)
x = np.zeros(n + 6 * SR)


def nota(inicio, midi, dur, volume, queda=0.0, ataque=0.01):
    t = np.arange(int(dur * SR)) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    y *= np.exp(-queda * t) * np.minimum(1, t / ataque) * np.minimum(1, (dur - t) / 0.05)
    i = int(inicio * SR)
    fim = min(len(x), i + len(y))
    x[i:fim] += y[: fim - i] * volume


tempo, compasso, t = 60 / BPM, 0, 0.0
while t < total:
    acorde = ACORDES[compasso % len(ACORDES)]
    for m in acorde:
        nota(t, m, 4 * tempo, 0.05, ataque=0.3)
    nota(t, acorde[0] - 24, 2 * tempo, 0.16, queda=1.5)
    if compasso:  # a melodia entra depois do gancho
        for i in range(8):
            nota(t + i * tempo / 2, acorde[(i * 3) % 4] + 12, 0.5, 0.08, queda=6)
    t += 4 * tempo
    compasso += 1

# efeito: um brilho curto na entrada de cada cena
with open("tempos_cenas.json", encoding="utf-8") as f:
    tempos = json.load(f)["inicio"]
    for cena in ("04", "08", "09", "12", "15", "16"):
        inicio = tempos[cena]
        for k, m in enumerate((81, 85)):
            nota(inicio + 0.35 + k * 0.07, m, 0.16, 0.045, queda=12)
    virada = tempos["10"]
    j = int(virada*SR)
    a = max(0,j-SR//2)
    x[a:j] *= np.linspace(1,.12,j-a)

x = x[:n]
s = np.arange(n) / SR
x *= np.minimum(1, s / 0.5) * np.minimum(1, (total - s) / 2.0)
x *= 0.5 / np.abs(x).max()
with wave.open("trilha.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype("<i2").tobytes())
