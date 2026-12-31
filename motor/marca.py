"""Marca d'água do canal e aviso de curtir e seguir, aplicados sobre o vídeo pronto.

Vale para qualquer MP4 vertical, inclusive um já montado:
  python -m motor.marca video.mp4 [saida.mp4]
"""
import base64
import subprocess
import sys
import tempfile
from pathlib import Path

from .comum import RAIZ, duracao

CANAL = "@tonattoons"
AVISO = (30.0, 35.0)  # segundos em que o aviso aparece
TRANSICAO = 0.4
ALTURA_AVISO = 190  # em um quadro de 720x1280: abaixo da marca, longe da legenda

PAGINA = """async ([canal, fonte]) => {
  const f = new FontFace('M', `url(data:font/ttf;base64,${fonte})`, {weight: '100 900'});
  document.fonts.add(await f.load());
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

  const [a, g] = novo(720, 1280);
  g.font = '800 28px M'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 8; g.fillStyle = 'rgba(255,255,255,.6)';
  g.fillText(canal, 360, 76);

  const [b, h] = novo(500, 112);
  h.fillStyle = 'rgba(16,10,38,.82)';
  h.beginPath(); h.roundRect(10, 10, 480, 92, 46); h.fill();
  h.fillStyle = '#ff4d6d';  // coração
  h.beginPath(); h.moveTo(62, 74);
  h.bezierCurveTo(26, 50, 34, 32, 49, 32); h.bezierCurveTo(56, 32, 61, 37, 62, 43);
  h.bezierCurveTo(63, 37, 68, 32, 75, 32); h.bezierCurveTo(90, 32, 98, 50, 62, 74);
  h.fill();
  h.textBaseline = 'middle'; h.fillStyle = '#fff'; h.font = '800 27px M';
  h.fillText('Curtiu? Deixa o like', 110, 43);
  h.fillStyle = '#ffd166'; h.font = '700 22px M';
  h.fillText('e siga ' + canal, 110, 74);
  return [a, b].map(c => c.toDataURL('image/png').slice(22));
}"""


def _desenha(canal, pasta):
    from playwright.sync_api import sync_playwright

    fonte = base64.b64encode((RAIZ / "motor" / "fontes" / "Montserrat.ttf").read_bytes()).decode()
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        imagens = navegador.new_page().evaluate(PAGINA, [canal, fonte])
        navegador.close()
    for nome, dados in zip(("marca.png", "aviso.png"), imagens):
        (pasta / nome).write_bytes(base64.b64decode(dados))


def aplica(video, saida, canal=CANAL):
    """Grava em saida uma cópia de video com a marca e o aviso. O som não é recodificado."""
    video, saida = Path(video).resolve(), Path(saida).resolve()
    if video == saida:
        raise ValueError("A saída precisa ser diferente do vídeo de entrada.")
    largura = subprocess.check_output(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width", "-of", "csv=p=0", str(video)],
        text=True,
    )
    k = int(largura.strip().rstrip(",")) / 720
    ini, fim = AVISO
    total = duracao(video)
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        _desenha(canal, pasta)
        # o aviso entra deslizando de cima e some suavemente
        filtro = (
            f"[1:v]scale=iw*{k}:-1[m];[0:v][m]overlay=0:0[a];"
            f"[2:v]scale=iw*{k}:-1,format=rgba,fade=t=in:st={ini}:d={TRANSICAO}:alpha=1,"
            f"fade=t=out:st={fim - TRANSICAO}:d={TRANSICAO}:alpha=1[v];"
            f"[a][v]overlay=x=(W-w)/2:y='{ALTURA_AVISO * k}-{30 * k}*max(0,1-(t-{ini})/{TRANSICAO})':"
            f"enable='between(t,{ini},{fim})':shortest=1[fim]"
        )
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(pasta / "marca.png")]
        cmd += ["-loop", "1", "-framerate", "30", "-t", f"{total:.3f}", "-i", str(pasta / "aviso.png")]
        cmd += ["-filter_complex", filtro.replace(":shortest=1", ""), "-map", "[fim]", "-map", "0:a?"]
        cmd += ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p"]
        cmd += ["-c:a", "copy", "-t", f"{total:.3f}", "-movflags", "+faststart", str(saida)]
        subprocess.run(cmd, check=True)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Uso: python -m motor.marca video.mp4 [saida.mp4]")
    entrada = Path(sys.argv[1])
    destino = sys.argv[2] if len(sys.argv) > 2 else entrada.with_name(entrada.stem + "_marca.mp4")
    aplica(entrada, destino)
    print(f"Pronto: {destino}")
