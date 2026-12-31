#!/usr/bin/env python3
"""Prepara o computador (Mac, Windows ou Linux). Rode uma vez:  python instalar.py"""
import os
import shutil
import subprocess
import sys
import venv
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PY = AQUI / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
COMO = {
    "darwin": {"node": "brew install node", "ffmpeg": "brew install ffmpeg"},
    "win32": {"node": "winget install OpenJS.NodeJS.LTS", "ffmpeg": "winget install Gyan.FFmpeg"},
}


def passo(texto, *cmd):
    print(f"\n> {texto}", flush=True)
    if subprocess.call([str(c) for c in cmd], cwd=AQUI):
        sys.exit(f"\nParou em: {texto}. Veja o erro acima, corrija e rode de novo.")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if sys.version_info < (3, 10):
        sys.exit("Precisa do Python 3.10 ou mais novo: https://www.python.org/downloads/")
    faltam = [p for p in ("node", "ffmpeg") if not shutil.which(p)]
    if faltam:
        dicas = COMO.get(sys.platform, {})
        print("Instale antes, abra um terminal novo e rode este arquivo de novo:\n")
        for p in faltam:
            print(f"  {p}: {dicas.get(p, 'use o instalador de pacotes do seu sistema')}")
        sys.exit(1)
    if not PY.exists():
        print("> Criando o ambiente Python (.venv)", flush=True)
        venv.create(AQUI / ".venv", with_pip=True)
    passo("Bibliotecas Python", PY, "-m", "pip", "install", "-q", "-r", "requirements.txt")
    passo("Navegador que filma as cenas", PY, "-m", "playwright", "install", "chromium")
    passo("Bibliotecas de animação", shutil.which("npm") or "npm", "ci")
    print("\nTudo pronto! Agora rode: python montar_video.py")


if __name__ == "__main__":
    main()
