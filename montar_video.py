#!/usr/bin/env python3
"""Monta um vídeo pronto: narração, legenda sincronizada, animação e música de fundo.

  python montar_video.py                              lista os vídeos e o que falta em cada um
  python montar_video.py musica/instant-crush         monta o vídeo e a capa
  python montar_video.py instant-crush --quadros      três quadros por cena, para conferir o visual
  python montar_video.py instant-crush --capa         só a capa
  python montar_video.py --novo coisas/meu-tema       cria a pasta de um vídeo a partir do modelo

Rodar de novo só refaz o que mudou. O resultado fica em saida/.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def usa_ambiente():
    """Roda com o Python do instalar.py, sem precisar ativar nada."""
    venv = AQUI / ".venv"
    py = venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if py.exists() and Path(sys.prefix).resolve() != venv.resolve():
        try:
            sys.exit(subprocess.call([str(py), str(Path(__file__).resolve()), *sys.argv[1:]]))
        except KeyboardInterrupt:
            sys.exit(130)


def resumo(*partes):
    h = hashlib.sha256()
    for p in partes:
        h.update(p if isinstance(p, bytes) else json.dumps(p, sort_keys=True).encode())
        h.update(b"|")
    return h.hexdigest()


# ---------- achar e listar ----------

def acha_videos():
    pastas = [f.parent for f in VIDEOS.glob("*/*/roteiro.json")]
    return {p.relative_to(VIDEOS).as_posix(): p for p in sorted(pastas)}


def acha_video(nome):
    nome = nome.replace("\\", "/").strip("/").removeprefix("videos/")
    todos = acha_videos()
    achados = [k for k in todos if k == nome or k.split("/")[-1] == nome]
    if not achados:
        raise Erro(f'Não achei o vídeo "{nome}". Existem: ' + (", ".join(todos) or "nenhum"))
    if len(achados) > 1:
        raise Erro("Há mais de um com esse nome: " + ", ".join(achados))
    return todos[achados[0]]


def le_video(origem):
    r = le_json(origem / "roteiro.json")
    r.setdefault("fps", 30)
    config = le_json(origem / "video.json") if (origem / "video.json").exists() else {}
    return r, config


def falta_narracao(origem, r):
    numeros = [c["n"] for c in r["cenas"]]
    achados = fontes(AUDIOS / origem.name, numeros)
    return achados, [] if "unico" in achados else [n for n in numeros if n not in achados]


def lista():
    todos = acha_videos()
    if not todos:
        print("Nenhum vídeo ainda. Crie com: python montar_video.py --novo coisas/meu-tema")
    for nome, origem in todos.items():
        r, config = le_video(origem)
        _, falta = falta_narracao(origem, r)
        voz = "narração ok" if not falta else f"faltam {len(falta)} de {len(r['cenas'])} falas"
        musicas = [v["musica"] for v in config.get("versoes", {}).values() if v.get("musica")]
        sem = [m for m in musicas if not (MUSICAS / m).exists()]
        print(f"{nome:<36} {len(r['cenas'])} cenas | {voz}" + (f" | falta musicas/{sem[0]}" if sem else ""))


def cria(nome):
    partes = nome.replace("\\", "/").strip("/").split("/")
    if len(partes) != 2 or not all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", p) for p in partes):
        raise Erro("Use tipo/nome, só com minúsculas, números e hífen. Ex.: coisas/por-que-o-aviao-voa")
    destino = VIDEOS / partes[0] / partes[1]
    if destino.exists():
        raise Erro(f"Já existe: {destino.relative_to(AQUI)}")
    if any(k.split("/")[-1] == partes[1] for k in acha_videos()):
        raise Erro("Já existe um vídeo com esse nome em outra pasta; a narração dos dois se misturaria.")
    shutil.copytree(VIDEOS / "_modelo", destino)
    (AUDIOS / partes[1]).mkdir(parents=True, exist_ok=True)
    print(f"Criado: {destino.relative_to(AQUI)}\nNarração vai em: narracao/audios/{partes[1]}/")


# ---------- etapas ----------

def confere_programas():
    dica = {"ffmpeg": "ffmpeg", "ffprobe": "ffmpeg", "node": "Node.js"}
    faltam = sorted({dica[p] for p in dica if not shutil.which(p)})
    if faltam or not (AQUI / "node_modules" / "esbuild").exists():
        raise Erro("Falta instalar: " + (", ".join(faltam) or "as bibliotecas") + ". Rode: python instalar.py")


def copia(origem, pasta):
    """O motor trabalha em uma cópia; a pasta do vídeo nunca é alterada."""
    for f in pasta.iterdir() if pasta.exists() else []:
        if f.is_file() and f.suffix != ".wav":
            f.unlink()
    shutil.copytree(origem, pasta, dirs_exist_ok=True)
    for sub in ("cenas", "quadros"):
        (pasta / sub).mkdir(exist_ok=True)


def narracao(origem, r, pasta, refazer, idioma="pt"):
    """Prepara os áudios e devolve os tempos das palavras."""
    achados, falta = falta_narracao(origem, r)
    if falta:
        raise Erro(
            f"Faltam as falas: {', '.join(falta)}.\nColoque os áudios (01.wav, 02.wav...) em "
            f"narracao/audios/{origem.name}/, ou uma gravação só com o nome completa.wav."
        )
    numeros = [c["n"] for c in r["cenas"]]
    falas = [c["fala"] for c in r["cenas"]]
    # em português a marca continua igual à de antes
    marca = resumo(falas if idioma == "pt" else [idioma, falas], sorted(achados), *[f.read_bytes() for f in achados.values()])
    registro = pasta / "audio" / "tempos.json"
    if registro.exists() and not refazer:
        feito = le_json(registro)
        if feito["marca"] == marca:
            print("Narração: sem mudanças")
            return feito["tempos"]
    print("Narração: limpando e nivelando")
    preparar(achados, numeros, pasta / "audio")
    print("Narração: sincronizando a legenda")
    tempos = alinhar(r["cenas"], pasta / "audio", idioma)
    grava_json(registro, {"marca": marca, "tempos": tempos})
    return tempos


def empacota(r, pasta):
    """Junta motor e cenas. Um src.js na pasta do vídeo é um motor próprio e substitui o comum."""
    grava_json(pasta / "roteiro.json", r)
    entrada = pasta / "src.js"
    if not entrada.exists():
        if not (pasta / "cenas.js").exists():
            raise Erro("A pasta do vídeo precisa ter cenas.js (ou src.js, se tiver motor próprio).")
        entrada = pasta / "entrada.js"
        entrada.write_text(
            "import { inicia } from 'motor';\nimport roteiro from './roteiro.json';\n"
            "import * as video from './cenas.js';\ninicia(roteiro, video);\n",
            encoding="utf-8",
        )
    cmd = ["node", str(AQUI / "motor" / "empacotar.mjs"), str(entrada), str(pasta / "motor.js")]
    if subprocess.call(cmd, cwd=AQUI):
        raise Erro("Há um erro no código das cenas (veja acima).")


def filmagem(pasta, modo, *extra):
    return subprocess.Popen([sys.executable, "-m", "motor.render", str(pasta), modo, *map(str, extra)], cwd=AQUI)


def espera(processos):
    try:
        codigos = [p.wait() for p in processos]
    except KeyboardInterrupt:
        for p in processos:
            p.terminate()
        raise
    if any(codigos):
        raise Erro("A renderização parou (veja o erro acima). As cenas prontas foram guardadas.")


def renderiza(r, pasta, processos, refazer):
    """Só refaz as cenas que mudaram: código, texto, tempos ou duração."""
    codigo = [f.read_bytes() for f in sorted((AQUI / "motor" / "js").glob("*.js"))]
    codigo += [f.read_bytes() for f in sorted(pasta.rglob("*.js")) if f.name != "motor.js"]
    geral = {k: v for k, v in r.items() if k != "cenas"}
    fila = []
    for i, c in enumerate(r["cenas"]):
        d = duracao_da_cena(c, pasta, r["fps"])
        marca, arq = resumo(i, geral, c, d, *codigo), pasta / "cenas" / f"{c['n']}.txt"
        pronta = (pasta / "cenas" / f"{c['n']}.mp4").exists() and arq.exists() and arq.read_text() == marca
        if refazer or not pronta:
            arq.unlink(missing_ok=True)
            (pasta / "cenas" / f"{c['n']}.mp4").unlink(missing_ok=True)
            fila.append((d, c["n"], arq, marca))
    if not fila:
        print("Cenas: sem mudanças")
        return
    print(f"Cenas: renderizando {len(fila)} de {len(r['cenas'])}")
    # divide por duração, para os processos terminarem juntos
    grupos = [[] for _ in range(min(processos, len(fila)))]
    for item in sorted(fila, reverse=True, key=lambda x: x[0]):
        min(grupos, key=lambda g: sum(x[0] for x in g)).append(item)
    try:
        espera([filmagem(pasta, "cenas", *sorted(x[1] for x in g)) for g in grupos])
    finally:
        for _, n, arq, marca in fila:
            if (pasta / "cenas" / f"{n}.mp4").exists():
                arq.write_text(marca)


def trilha(r, pasta):
    """Roda a trilha.py do vídeo. Ela recebe a duração e pode ler o começo de cada cena em tempos_cenas.json."""
    if not (pasta / "trilha.py").exists():
        raise Erro("Esta versão usa a trilha original, mas a pasta do vídeo não tem trilha.py.")
    inicio, total = linha_do_tempo(r["cenas"], pasta)
    grava_json(pasta / "tempos_cenas.json", {"inicio": inicio, "total": total})
    if subprocess.call([sys.executable, "trilha.py", f"{total:.3f}"], cwd=pasta) or not (pasta / "trilha.wav").exists():
        raise Erro("A trilha.py deste vídeo falhou (veja acima).")
    return pasta / "trilha.wav"


def finaliza(origem, r, config, pasta, so_versao):
    versoes = config.get("versoes") or {"final": {}}
    if so_versao:
        if so_versao not in versoes:
            raise Erro(f'Versão "{so_versao}" não existe. Opções: ' + ", ".join(versoes))
        versoes = {so_versao: versoes[so_versao]}
    destino = SAIDA / origem.name
    destino.mkdir(parents=True, exist_ok=True)
    prontos, som = 0, None
    for nome, v in versoes.items():
        if v.get("musica"):
            musica = MUSICAS / v["musica"]
            if not musica.exists():
                print(f"Versão {nome}: pulada, falta o arquivo musicas/{v['musica']}")
                continue
        else:
            musica = som = som or trilha(r, pasta)
        arquivo = destino / f"{origem.name}_{nome}.mp4"
        if origem.parent.name == "coisas":  # Explicando Coisas leva a marca do canal
            sem_marca = pasta / "sem_marca.mp4"
            total = montar(r["cenas"], pasta, sem_marca, v, musica)
            print("Marca do canal e aviso de curtir e seguir")
            aplica(sem_marca, arquivo)
        else:
            total = montar(r["cenas"], pasta, arquivo, v, musica)
        prontos += 1
        print(f"Pronto: {arquivo.relative_to(AQUI)} ({int(total // 60)}min{int(total % 60):02d})")
    if not prontos:
        raise Erro("Nenhuma versão foi montada.")


def faz_capa(origem, config, pasta):
    arquivo = SAIDA / origem.name / f"{origem.name}_capa.png"
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    espera([filmagem(pasta, "capa", arquivo)])
    print(f"Pronto: {arquivo.relative_to(AQUI)}")


def folha_de_quadros(r, origem, pasta):
    for f in (pasta / "quadros").glob("*.jpg"):
        f.unlink()
    espera([filmagem(pasta, "quadros")])
    arquivo = SAIDA / origem.name / f"{origem.name}_quadros.jpg"
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    lista_q = pasta / "quadros" / "lista.txt"
    nomes = [f"{c['n']}_{j}.jpg" for c in r["cenas"] for j in range(3)]
    lista_q.write_text("\n".join(f"file '{n}'" for n in nomes), encoding="utf-8")
    linhas = -(-len(nomes) // 6)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista_q)]
    cmd += ["-vf", f"scale=300:-2,tile=6x{linhas}:padding=6", "-frames:v", "1", "-update", "1", str(arquivo)]
    subprocess.run(cmd, check=True)
    print(f"Pronto: {arquivo.relative_to(AQUI)}")


def monta(a):
    confere_programas()
    origem = acha_video(a.video)
    r, config = le_video(origem)
    pasta = TRABALHO / origem.name
    idioma = config.get("idioma") or r.get("idioma") or ("en" if origem.parent.name == "novela" else "pt")
    if not (a.quadros or a.capa):
        _, falta = falta_narracao(origem, r)
        if falta:
            narracao(origem, r, pasta, False, idioma)  # avisa o que falta antes de começar
    copia(origem, pasta)
    if a.quadros or a.capa:
        empacota(r, pasta)
        if a.quadros:
            folha_de_quadros(r, origem, pasta)
        if a.capa:
            if not config.get("capa"):
                raise Erro('O video.json não tem o bloco "capa".')
            faz_capa(origem, config, pasta)
        return
    tempos = narracao(origem, r, pasta, a.refazer, idioma)
    for c in r["cenas"]:
        c["tempos"] = tempos[c["n"]]
    empacota(r, pasta)
    renderiza(r, pasta, a.processos, a.refazer)
    finaliza(origem, r, config, pasta, a.versao)
    if config.get("capa"):
        faz_capa(origem, config, pasta)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video", nargs="?", help="tipo/nome ou só o nome")
    p.add_argument("--novo", metavar="TIPO/NOME", help="cria a pasta de um vídeo novo")
    p.add_argument("--quadros", action="store_true", help="só a folha de quadros (não precisa de narração)")
    p.add_argument("--capa", action="store_true", help="só a capa")
    p.add_argument("--versao", help="monta só uma das versões do video.json")
    p.add_argument("--refazer", action="store_true", help="refaz tudo, mesmo sem mudança")
    p.add_argument("--processos", type=int, default=min(4, max(2, (os.cpu_count() or 2) // 2)), help="cenas renderizadas ao mesmo tempo")
    a = p.parse_args()
    if a.processos < 1:
        p.error("--processos precisa ser 1 ou mais")
    if a.novo:
        cria(a.novo)
    elif a.video:
        monta(a)
    else:
        lista()


if __name__ == "__main__":
    usa_ambiente()
    os.environ["PYTHONUTF8"] = "1"
    os.environ["PYTHONUNBUFFERED"] = "1"
    for fluxo in (sys.stdout, sys.stderr):  # acentos no terminal do Windows
        fluxo.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    try:
        from motor.alinhar import alinhar
        from motor.comum import AUDIOS, MUSICAS, SAIDA, TRABALHO, VIDEOS, Erro, duracao_da_cena, grava_json, le_json
        from motor.marca import aplica
        from motor.montagem import linha_do_tempo, montar
        from motor.preparar import fontes, preparar
    except ModuleNotFoundError as e:
        sys.exit(f"Falta instalar ({e.name}). Rode: python instalar.py")
    try:
        main()
    except Erro as e:
        sys.exit(f"\n{e}")
    except subprocess.CalledProcessError as e:
        sys.exit(f"\nO comando {Path(str(e.cmd[0])).name} falhou (veja o erro acima).")
    except KeyboardInterrupt:
        sys.exit("\nInterrompido. As cenas prontas foram guardadas; rode de novo para continuar.")
