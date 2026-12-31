"""Caminhos e funções usadas por todas as etapas."""
import json
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VIDEOS = RAIZ / "videos"
AUDIOS = RAIZ / "narracao" / "audios"
MUSICAS = RAIZ / "musicas"
TRABALHO = RAIZ / "trabalho"
SAIDA = RAIZ / "saida"

SR = 48000
FINAL_EXTRA = 3.0  # a cena com "final" ganha 3 s para as frases na tela


class Erro(Exception):
    """Problema que o usuário consegue resolver; vira uma mensagem curta."""


def le_json(caminho):
    try:
        return json.loads(Path(caminho).read_text(encoding="utf-8-sig"))
    except ValueError as e:
        raise Erro(f"{Path(caminho).name} tem um erro de escrita: {e}")


def grava_json(caminho, dados):
    Path(caminho).write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8")


def duracao(arquivo):
    """Duração em segundos de um áudio ou vídeo."""
    saida = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arquivo)]
    )
    return float(saida)


def duracao_da_cena(cena, pasta, fps):
    """A cena dura o mesmo que a fala, mais uma folga curta."""
    d = duracao(Path(pasta) / "audio" / f"{cena['n']}.wav")
    return round((d + 0.5 + (FINAL_EXTRA if "final" in cena else 0)) * fps) / fps
