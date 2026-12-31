"""Limpa e nivela a narração: sem silêncio nas pontas, menos ruído e volume igual em todas as falas."""
import re
import shutil
import subprocess

import numpy as np

from .comum import SR, Erro

EXTENSOES = {".wav", ".mp3", ".m4a", ".aac", ".ogg", ".opus", ".flac", ".mp4", ".webm"}


def _le(arquivo):
    bruto = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(arquivo), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    )
    return np.frombuffer(bruto, np.float32)


def _tem_voz(x):
    """Um verdadeiro ou falso a cada 10 ms."""
    h = SR // 100
    n = len(x) // h
    r = 20 * np.log10(np.sqrt((x[: n * h].reshape(n, h) ** 2).mean(1)) + 1e-7)
    piso, topo = np.percentile(r, 10), np.percentile(r, 95)
    return r > max(piso + 0.35 * (topo - piso), topo - 35)


def _salva(x, n, destino):
    v = np.where(_tem_voz(x))[0] if len(x) >= SR // 10 else []
    if not len(v):
        raise Erro(f"Fala {n}: não encontrei voz no áudio.")
    a = max(0, v[0] * SR // 100 - int(0.08 * SR))
    b = min(len(x), v[-1] * SR // 100 + int(0.2 * SR))
    filtro = "highpass=f=80,afftdn=nr=8:nf=-40,loudnorm=I=-16:TP=-2:LRA=7"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    cmd += ["-af", filtro, "-ar", str(SR), str(destino / f"{n}.wav")]
    subprocess.run(cmd, input=x[a:b].tobytes(), check=True)
    print(f"  fala {n}: {(b - a) / SR:.2f}s")


def _divide(x, numeros):
    """Corta uma gravação única nas maiores pausas."""
    if len(numeros) < 2:
        return [x]
    v = np.where(_tem_voz(x))[0]
    vaos = np.diff(v)
    if len(vaos) < len(numeros) - 1:
        raise Erro("A gravação única é curta demais para o número de falas.")
    cortes = np.sort(np.argsort(-vaos)[: len(numeros) - 1])
    pausas = np.sort(vaos)[::-1] / 100
    if len(pausas) >= len(numeros) and pausas[len(numeros) - 2] < pausas[len(numeros) - 1] * 1.25:
        print("  ATENÇÃO: há pausas parecidas; confira se as falas foram cortadas no lugar certo.")
    c = [0] + [int((v[k] + v[k + 1]) / 2 * SR / 100) for k in cortes] + [len(x)]
    return [x[a:b] for a, b in zip(c, c[1:])]


def fontes(pasta, numeros):
    """Acha os áudios. Devolve {numero: arquivo}, ou {"unico": arquivo} para gravação única."""
    if not pasta.is_dir():
        return {}
    arquivos = sorted(f for f in pasta.iterdir() if f.is_file() and f.suffix.lower() in EXTENSOES)
    for f in arquivos:
        if f.stem.lower() == "completa":
            return {"unico": f}
    achados = {}
    for f in arquivos:
        nome = re.sub(r"^[0-9a-f]{8}-", "", f.stem)
        k = [q.zfill(2) for q in re.findall(r"(?<!\d)\d{1,2}(?!\d)", nome) if q.zfill(2) in numeros]
        if k:
            achados.setdefault(k[0], f)
    return achados


def preparar(achados, numeros, destino):
    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)
    if "unico" in achados:
        for n, parte in zip(numeros, _divide(_le(achados["unico"]), numeros)):
            _salva(parte, n, destino)
    else:
        for n in numeros:
            _salva(_le(achados[n]), n, destino)
