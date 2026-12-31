"""Junta as cenas, a narração e a música em um MP4."""
import subprocess

from .comum import Erro, duracao

ATRASO_DA_VOZ = 0.15  # a fala começa um instante depois do corte
QUEDA_NA_FALA = 0.25  # com o compressor inteiro, a música cai para cerca de 1/4 durante a fala


def linha_do_tempo(cenas, pasta):
    """Devolve (segundo em que cada cena começa, duração total)."""
    t, inicio = 0, {}
    for c in cenas:
        inicio[c["n"]] = t
        t += duracao(pasta / "cenas" / f"{c['n']}.mp4")
    return inicio, t


def _trecho(versao, inicio, musica):
    """Segundo da música em que o vídeo começa, e quanto ela espera para entrar."""
    s = float(versao.get("inicio", 0))
    if versao.get("ancora"):
        cena, _, segundo = str(versao["ancora"]).partition(":")
        if cena.zfill(2) not in inicio or not segundo:
            raise Erro(f'A âncora "{versao["ancora"]}" precisa ser CENA:SEGUNDO, como "07:91".')
        s = float(segundo) - inicio[cena.zfill(2)]
    espera, s = max(0, -s), max(0, s)
    if s >= duracao(musica):
        raise Erro("O ponto escolhido passa do fim da música.")
    return s, espera


def _mistura(versao):
    """Quanto do compressor usar para a música chegar perto de "volume_fala" durante a fala."""
    if versao.get("volume_fala") is None:
        return 1.0
    if not versao.get("volume"):
        raise Erro('"volume_fala" precisa do "volume" junto, no video.json.')
    parte = float(versao["volume_fala"]) / float(versao["volume"])
    return min(1.0, max(0.0, (1 - parte) / (1 - QUEDA_NA_FALA)))


def montar(cenas, pasta, saida, versao, musica):
    inicio, total = linha_do_tempo(cenas, pasta)
    (pasta / "lista.txt").write_text("\n".join(f"file 'cenas/{c['n']}.mp4'" for c in cenas), encoding="utf-8")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "lista.txt"]
    filtro, vozes = "", ""
    for i, c in enumerate(cenas):
        cmd += ["-i", f"audio/{c['n']}.wav"]
        ms = round((inicio[c["n"]] + ATRASO_DA_VOZ) * 1000)
        filtro += f"[{i + 1}:a]aresample=48000,adelay={ms}:all=1[v{i}];"
        vozes += f"[v{i}]"
    filtro += f"{vozes}amix={len(cenas)}:normalize=0:duration=longest,apad,atrim=0:{total:.3f}[voz];"

    s, espera = _trecho(versao, inicio, musica)
    cmd += ["-ss", f"{s:.3f}", "-i", str(musica)]
    if versao.get("volume") is not None:  # % do volume original da gravação
        nivel = f"volume={float(versao['volume']) / 100:.4f}"
    else:  # quantos dB abaixo da voz
        nivel = f"loudnorm=I={-13 - float(versao.get('distancia', 18))}:TP=-6:LRA=11"
    filtro += (
        f"[{len(cenas) + 1}:a]aresample=48000,pan=mono|c0=.5*c0+.5*c1,adelay={round(espera * 1000)}:all=1,"
        f"apad,atrim=0:{total:.3f},{nivel},aresample=48000,equalizer=f=2200:t=q:w=1:g=-4,"
        f"afade=t=in:st={espera:.2f}:d=1.2,afade=t=out:st={max(0, total - 2.5):.3f}:d=2.5[mu];"
        # a música abaixa sozinha enquanto há fala
        "[voz]asplit[v1][v2];[mu][v2]sidechaincompress=threshold=0.03:ratio=3:attack=60:release=700"
        f":mix={_mistura(versao):.3f}[md];"
        "[v1][md]amix=2:normalize=0,alimiter=limit=0.89:level=0[fim]"
    )
    cmd += ["-filter_complex", filtro, "-map", "0:v", "-map", "[fim]", "-c:v", "copy"]
    cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}", "-movflags", "+faststart", str(saida)]
    subprocess.run(cmd, check=True, cwd=pasta)
    return total
