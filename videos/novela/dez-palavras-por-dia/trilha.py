"""Trilha original de "Dez Palavras por Dia":  python trilha.py SEGUNDOS  ->  trilha.wav

Musica, ambiente de cada lugar e efeitos, alinhados por tempos_cenas.json.
"""
import json
import sys
import wave

import numpy as np

SR = 44100
total = float(sys.argv[1])
n = int(total * SR)
x = np.zeros(n + 6 * SR)
rng = np.random.default_rng(2027)

with open("tempos_cenas.json", encoding="utf-8") as f:
    inicio = json.load(f)["inicio"]
chaves = sorted(inicio)


def entrada(cena):
    """As cenas 10 e 28 têm duas falas cada (Bia e mãe), ou seja, duas entradas no roteiro."""
    return cena + (cena > 10) + (cena > 28)


def ini(num):
    return inicio.get(f"{entrada(num):02d}", total)


def fim(num):
    return ini(num + 1)


def em(num, u):
    return ini(num) + u * (fim(num) - ini(num))


def soma(t0, y, vol):
    i = max(0, int(t0 * SR))
    j = min(len(x), i + len(y))
    if j > i:
        x[i:j] += y[: j - i] * vol


def nota(t0, midi, dur, vol, queda=0.0, ataque=0.01, brilho=0.22):
    t = np.arange(int(dur * SR)) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    y = np.sin(2 * np.pi * f * t) + brilho * np.sin(4 * np.pi * f * t)
    y *= np.exp(-queda * t) * np.minimum(1, t / ataque) * np.clip((dur - t) / 0.08, 0, 1)
    soma(t0, y, vol)


def ruido(dur, suave):
    y = rng.standard_normal(int(dur * SR) + suave)
    c = np.cumsum(np.insert(y, 0, 0))
    y = (c[suave:] - c[:-suave]) / suave
    return y / (np.abs(y).max() + 1e-9)


def batida(t0, vol, grave=90, dur=0.14):
    t = np.arange(int(dur * SR)) / SR
    y = np.sin(2 * np.pi * grave * t) * np.exp(-28 * t) + 0.35 * ruido(dur, 12)[: len(t)] * np.exp(-60 * t)
    soma(t0, y, vol)


def sopro(t0, dur, vol, suave=60):
    y = ruido(dur, suave)
    y *= np.sin(np.pi * np.linspace(0, 1, len(y))) ** 2
    soma(t0, y, vol)


def brilho(t0, notas=(84, 88, 91), vol=0.05):
    for k, m in enumerate(notas):
        nota(t0 + k * 0.07, m, 0.6, vol, queda=6)


def apaga(num, u0, u1, qtd, vol=0.035):
    """uma notinha que desce a cada luz que se apaga"""
    for k in range(qtd):
        nota(em(num, u0 + (u1 - u0) * k / max(1, qtd - 1)), 93 - k, 0.18, vol, queda=18)


def arrulho(t0):
    for k, d in enumerate((0, 0.22)):
        t = np.arange(int(0.18 * SR)) / SR
        y = np.sin(2 * np.pi * (330 - 40 * k) * t + 3 * np.sin(2 * np.pi * 22 * t))
        soma(t0 + d, y * np.sin(np.pi * t / 0.18), 0.06)


def passos(num, u0, u1, qtd=6):
    for k in range(qtd):
        batida(em(num, u0 + (u1 - u0) * k / qtd), 0.09, 110, 0.09)


# ---------- musica: um tema de cinco notas que muda com a historia ----------
MAIOR = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
MENOR = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]
TEMA = [76, 79, 81, 79, 72]
TRECHOS = [  # primeira cena, ultima, andamento, acordes, volume, pulso
    (1, 2, 92, MAIOR, 0.028, False),
    (3, 8, 112, MAIOR, 0.032, True),
    (9, 11, 70, MENOR, 0.028, False),
    (12, 13, 76, MAIOR, 0.032, False),
    (14, 15, 66, MENOR, 0.024, False),
    (16, 25, 96, MAIOR, 0.026, True),
    (26, 28, 104, MENOR, 0.030, True),
    (29, 29, 60, MENOR, 0.018, False),
    (30, 31, 66, MENOR, 0.008, False),
    (32, 34, 72, MAIOR, 0.012, False),
    (35, 38, 78, MAIOR, 0.036, False),
    (39, 42, 100, MAIOR, 0.034, True),
]
for a, b, bpm, acordes, vol, pulso in TRECHOS:
    t, fim_t, comp = ini(a), fim(b), 0
    batidas = 60 / bpm
    while t < fim_t - 0.2:
        ac = acordes[comp % 4]
        resto = min(4 * batidas, fim_t - t + 0.4)
        for m in ac:
            nota(t, m, resto, vol, ataque=0.35, brilho=0.12)
        nota(t, ac[0] - 24, min(2 * batidas, resto), vol * 2.2, queda=1.5, ataque=0.03)
        if pulso:
            for i in range(8):
                if t + i * batidas / 2 < fim_t:
                    nota(t + i * batidas / 2, ac[(i * 2) % 3] + 12, 0.35, vol * 1.3, queda=9)
        elif comp % 2 == 0:
            for i, m in enumerate(TEMA):
                if t + i * batidas * 0.75 < fim_t:
                    nota(t + i * batidas * 0.75, m if acordes is MAIOR else m - 3, 1.2, vol * 1.5, queda=3)
        t += 4 * batidas
        comp += 1

# ---------- ambientes por lugar (emendas suaves) ----------
AMBIENTES = [  # primeira, ultima, suavidade do ruido, volume
    (1, 2, 220, 0.012), (3, 3, 120, 0.016), (4, 5, 60, 0.018), (6, 6, 200, 0.012),
    (7, 8, 30, 0.020), (9, 10, 45, 0.028), (11, 23, 260, 0.010), (24, 28, 45, 0.028),
    (29, 29, 120, 0.016), (30, 31, 180, 0.030), (32, 32, 30, 0.010), (33, 38, 300, 0.008),
    (39, 40, 120, 0.016), (41, 42, 220, 0.010),
]
for a, b, suave, vol in AMBIENTES:
    t0, t1 = max(0, ini(a) - 0.3), min(total, fim(b) + 0.3)
    if t1 <= t0:
        continue
    y = ruido(t1 - t0, suave)
    y *= np.minimum(1, np.minimum(np.arange(len(y)), np.arange(len(y))[::-1]) / (0.6 * SR))
    soma(t0, y, vol)
for num in (4, 7, 29, 39, 42):  # passarinhos
    for k in range(3):
        t0 = em(num, 0.15 + 0.3 * k)
        nota(t0, 100 + k, 0.08, 0.018, queda=20)
        nota(t0 + 0.1, 103 - k, 0.08, 0.018, queda=20)

# ---------- efeitos, nos mesmos instantes da animacao ----------
apaga(1, 0.1, 0.86, 10)
apaga(2, 0.2, 0.32, 1, 0.06)
batida(em(3, 0.74), 0.12, 160)
apaga(4, 0.12, 0.9, 10)
arrulho(em(4, 0.5))
arrulho(em(5, 0.4))
for k in range(4):
    batida(em(5, 0.62 + 0.07 * k), 0.05, 900, 0.04)
for k in range(10):
    sopro(em(6, 0.08 + 0.06 * k), 0.14, 0.04, 6)
batida(em(6, 0.72), 0.14, 1400, 0.06)
passos(7, 0.0, 0.7, 5)
batida(em(8, 0.08), 0.30, 120)
sopro(em(8, 0.38), 1.2, 0.10, 14)
apaga(9, 0.15, 0.9, 8, 0.028)
for k in range(3):
    batida(em(9, (k + 0.45) / 3), 0.08, 500, 0.05)
apaga(10, 0.12, 0.76, 5)
sopro(em(11, 0.0), 0.5, 0.09, 30)
batida(em(11, 0.18), 0.16, 70, 0.25)
passos(11, 0.1, 0.46, 6)
for k in range(3):
    batida(em(13, 0.43 + 0.18 * k), 0.20, 180)
    brilho(em(13, 0.43 + 0.18 * k), (79,), 0.04)
sopro(em(12, 0.6), 0.5, 0.05, 8)
sopro(em(15, 0.2), 0.5, 0.06, 5)
batida(em(16, 0.75), 0.10, 140)
passos(17, 0.0, 0.4, 4)
batida(em(17, 0.41), 0.34, 75, 0.25)
brilho(em(18, 0.34), (81, 88), 0.05)
for k in range(8):  # a luz volta
    nota(em(19, 0.14 + 0.065 * k), 88 - k if k < 4 else 80 + k, 0.2, 0.035, queda=12)
for k in range(12):
    sopro(em(20, 0.4 + 0.045 * k), 0.1, 0.035, 5)
for k in range(10):
    sopro(em(21, 0.04 + 0.085 * k), 0.22, 0.045, 5)
apaga(21, 0.06, 0.86, 10, 0.025)
for k in range(9):
    sopro(em(22, 0.02 + 0.055 * k), 0.11, 0.07, 4)
batida(em(22, 0.54), 0.24, 1700, 0.06)
sopro(em(23, 0.15), 0.6, 0.04, 8)
brilho(em(23, 0.42), (76, 83), 0.035)
for k in range(5):  # a caixa arrastada
    sopro(em(24, 0.02 + 0.06 * k), 0.25, 0.08, 40)
batida(em(24, 0.54), 0.14, 110)
for k in range(3):
    brilho(em(25, (k + 0.1) / 3.3), (86,), 0.05)
apaga(25, 0.05, 0.95, 7)
for k in range(8):
    batida(em(26, 0.03 + 0.12 * k), 0.05, 1000, 0.03)
batida(em(27, 0.17), 0.45, 65, 0.3)
sopro(em(27, 0.6), 0.5, 0.06, 20)
apaga(28, 0.49, 0.9, 5)
sopro(em(30, 0.0), 2.0, 0.07, 200)
batida(em(30, 0.64), 0.18, 120)
brilho(em(31, 0.14), (84, 91), 0.05)
brilho(em(31, 0.64), (79, 84, 88, 91), 0.06)
brilho(em(32, 0.24), (72, 79, 84), 0.06)
sopro(em(33, 0.1), 0.6, 0.05, 10)
for k in range(3):
    batida(em(34, 0.34 + 0.2 * k), 0.22, 180)
    brilho(em(34, 0.34 + 0.2 * k), (79,), 0.035)
brilho(em(35, 0.24), (72, 76, 79, 84), 0.07)
brilho(em(35, 0.64), (76, 79, 84, 88), 0.06)
for num, u in ((36, 0.4), (37, 0.7), (38, 0.12), (38, 0.28), (38, 0.44)):
    sopro(em(num, u), 0.4, 0.06, 7)
for k in range(6):  # ondas do cobertor
    sopro(em(38, 0.3 + 0.1 * k), 0.7, 0.045, 90)
for k in range(4):
    brilho(em(39, 0.1 + 0.16 * k), (76 + 3 * k, 83 + 2 * k), 0.035)
arrulho(em(40, 0.68))
batida(em(41, 0.5), 0.14, 100)
for k in range(10):  # as luzes voltam, uma a uma
    nota(em(42, 0.46 + 0.042 * k), 76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 24][k], 0.7, 0.04, queda=4)

# ---------- silencio antes da virada, fades e limite ----------
x = x[:n]
s = np.arange(n) / SR
corte = em(31, 0.56)
x *= 1 - 0.85 * np.clip(1 - np.abs(s - corte) / 0.45, 0, 1)
x *= np.clip(s / 0.4, 0, 1) * np.clip((total - s) / 2.2, 0, 1)
pico = np.abs(x).max()
if pico > 0:
    x = np.tanh(1.2 * x / pico) / np.tanh(1.2) * 0.5
with wave.open("trilha.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype("<i2").tobytes())
