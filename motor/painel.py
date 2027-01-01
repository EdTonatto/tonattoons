"""Liga a montagem no GitHub Actions ao painel:  python -m motor.painel (baixar|enviar|falhou)

Usa só a biblioteca padrão. Lê NOME, TAREFA, SERVIDOR e MONTAGEM_SEGREDO do ambiente.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from .comum import AUDIOS, MUSICAS, RAIZ, SAIDA, VIDEOS

PARTE = 20 * 1024 * 1024  # o servidor aceita até 25 MB por envio
EXTENSOES = {"mpeg": "mp3", "mp3": "mp3", "mp4": "m4a", "x-m4a": "m4a", "aac": "aac", "ogg": "ogg", "webm": "webm", "flac": "flac"}


def chama(metodo, rota, corpo=None):
    url = f"{os.environ['SERVIDOR']}/montagem/{os.environ['NOME']}/{rota}"
    cab = {
        "Authorization": f"Bearer {os.environ['MONTAGEM_SEGREDO']}",
        "X-Tarefa": os.environ["TAREFA"],
        "Content-Type": "application/octet-stream" if isinstance(corpo, bytes) else "application/json",
        "User-Agent": "tonattoons-montagem",
    }
    dados = corpo if corpo is None or isinstance(corpo, bytes) else json.dumps(corpo).encode()
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, dados, cab, method=metodo), timeout=180) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # um arquivo recém-enviado pode levar até um minuto para aparecer em outra região
            if (e.code >= 500 or e.code == 404) and i < 4:
                time.sleep(15)
                continue
            sys.exit(f"O painel respondeu {e.code}: {e.read().decode('utf-8', 'replace')[:300]}")
        except urllib.error.URLError as e:
            if i == 4:
                sys.exit(f"Sem conexão com o painel: {e.reason}")
            time.sleep(15)


def baixar(nome):
    p = json.loads(chama("GET", "pacote?url=" + urllib.parse.quote(os.environ.get("URL", ""), safe="")))
    if p["tipo"] not in ("musica", "coisas", "novela"):
        sys.exit("Tipo de vídeo desconhecido.")
    (VIDEOS / p["tipo"] / nome / "video.json").write_text(json.dumps(p["video"], ensure_ascii=False, indent=2), encoding="utf-8")
    pasta = AUDIOS / nome
    pasta.mkdir(parents=True, exist_ok=True)
    for f in p["falas"]:
        if not re.fullmatch(r"\d\d", f["n"]):
            sys.exit("Número de fala inválido.")
        tipo = (f["tipo"] or "").split(";")[0].split("/")[-1]
        (pasta / f"{f['n']}.{EXTENSOES.get(tipo, 'wav')}").write_bytes(chama("GET", f"audio/{f['n']}"))
    print(f"{len(p['falas'])} falas")
    if p["musica"]:
        if not re.fullmatch(r"[a-z0-9-]+\.[a-z0-9]+", p["musica"]):
            sys.exit("Nome de música inválido.")
        (MUSICAS / p["musica"]).write_bytes(chama("GET", "audio/musica"))
        print("Música ok")


def enviar(nome):
    arquivos = []
    for f in sorted((SAIDA / nome).iterdir()):
        if f.suffix not in (".mp4", ".png"):
            continue
        dados = f.read_bytes()
        chaves = [json.loads(chama("PUT", "parte", dados[i : i + PARTE]))["chave"] for i in range(0, len(dados), PARTE)]
        arquivos.append({"nome": f.name, "tamanho": len(dados), "chaves": chaves})
        print(f"{f.name}: {len(dados) / 1e6:.1f} MB")
    chama("POST", "fim", {"arquivos": arquivos})


def falhou():
    registro = RAIZ / "montagem.txt"
    linhas = registro.read_text(encoding="utf-8", errors="replace").strip().splitlines()[-6:] if registro.exists() else []
    chama("POST", "fim", {"erro": "\n".join(linhas) or "A preparação falhou antes da montagem."})


if __name__ == "__main__":
    video = os.environ["NOME"]
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", video):
        sys.exit("Nome de vídeo inválido.")
    if sys.argv[1] == "baixar":
        baixar(video)
    elif sys.argv[1] == "enviar":
        enviar(video)
    else:
        falhou()
