"""Filma as cenas quadro a quadro em um navegador invisível.

Uso interno do montar_video.py:  python -m motor.render PASTA (cenas|quadros|capa) [números das cenas]
"""
import base64
import subprocess
import sys
from pathlib import Path

from .comum import RAIZ, duracao_da_cena, le_json

FONTES = {"Anton": "Anton.ttf", "Montserrat": "Montserrat.ttf", "Caveat": "Caveat.woff2"}
OPCOES = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
MOMENTOS = (0.3, 0.62, 0.93)  # começo, meio e fim de cada cena na folha de quadros


def _estilo():
    regras = []
    for nome, arquivo in FONTES.items():
        dados = base64.b64encode((RAIZ / "motor" / "fontes" / arquivo).read_bytes()).decode()
        regras.append(f"@font-face{{font-family:{nome};font-weight:100 900;src:url(data:font/ttf;base64,{dados})}}")
    return "<style>" + "".join(regras) + '</style><body style="margin:0"></body>'


def abre(p, pasta):
    """Abre o motor já empacotado, com as fontes do repositório."""
    navegador = p.chromium.launch(args=OPCOES)
    pg = navegador.new_page(viewport={"width": 720, "height": 1280})
    erros = []
    pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.set_content(_estilo())
    pg.evaluate(
        """async () => {
          window.FONTE_MAO = 'Caveat';
          await Promise.all(['40px Anton', '800 40px Montserrat', '40px Caveat'].map(f => document.fonts.load(f, 'aã')));
        }"""
    )
    pg.add_script_tag(path=str(pasta / "motor.js"))
    if erros:
        sys.exit("Erro nas cenas: " + erros[0])
    pg.wait_for_function("window.pronto")
    return pg


def filma(pg, i, cena, dur, fps, pasta):
    parcial, destino = pasta / "cenas" / f"tmp_{cena['n']}.mp4", pasta / "cenas" / f"{cena['n']}.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg", "-i", "-"]
    cmd += ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(parcial)]
    pg.evaluate(f"carrega({i})")
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for k in range(round(dur * fps)):
        ff.stdin.write(base64.b64decode(pg.evaluate(f"quadro({k / fps},{dur})")))
    ff.stdin.close()
    if ff.wait():
        sys.exit(f"O ffmpeg falhou na cena {cena['n']}.")
    parcial.replace(destino)


def main():
    from playwright.sync_api import sync_playwright

    pasta, modo, quais = Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
    r = le_json(pasta / "roteiro.json")
    with sync_playwright() as p:
        pg = abre(p, pasta)
        if modo == "capa":
            capa = le_json(pasta / "video.json")["capa"]
            png = pg.evaluate("([t, f]) => capa(t, f)", [capa["linhas"], capa["frase"]])
            Path(quais[0]).write_bytes(base64.b64decode(png))
            return
        for i, cena in enumerate(r["cenas"]):
            if quais and cena["n"] not in quais:
                continue
            if modo == "quadros":
                pg.evaluate(f"carrega({i})")
                for j, f in enumerate(MOMENTOS):
                    jpg = pg.evaluate(f"quadro({cena['dur'] * f},{cena['dur']})")
                    (pasta / "quadros" / f"{cena['n']}_{j}.jpg").write_bytes(base64.b64decode(jpg))
            else:
                filma(pg, i, cena, duracao_da_cena(cena, pasta, r["fps"]), r["fps"], pasta)
            print(f"  cena {cena['n']} pronta", flush=True)


if __name__ == "__main__":
    main()
