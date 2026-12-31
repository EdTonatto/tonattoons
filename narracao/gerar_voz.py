#!/usr/bin/env python3
"""Gera a narração dos vídeos na API do HeyGen (HeyGen Voice 1).

Só usa a biblioteca padrão do Python 3.8+: não precisa instalar nada.

  python narracao/gerar_voz.py roteiro narracao/roteiros/video.md --simular      confere tudo, sem gastar
  python narracao/gerar_voz.py roteiro narracao/roteiros/video.md                gera um WAV por fala
  python narracao/gerar_voz.py roteiro narracao/roteiros/video.md --cenas 2 9 --tomadas 3
  python narracao/gerar_voz.py frase "[warm] Oi, tudo bem?" --nome oi   gera uma frase solta
  python narracao/gerar_voz.py vozes                                    lista as suas vozes
  python narracao/gerar_voz.py vozes --publicas                         lista as vozes prontas do HeyGen
  python narracao/gerar_voz.py clonar amostra.mp3 --nome "Minha voz"    cria um clone de voz

A chave vem de HEYGEN_API_KEY (ambiente, arquivo .env ou Secrets do Colab).
Se não achar, o programa pede na hora. Nunca escreva a chave neste arquivo.
"""
import argparse
import base64
import getpass
import hashlib
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
API = "https://api.heygen.com"
AGENTE = "narrador/1.0"
SEMENTE = 7

# US$ por milhão de caracteres, clone instantâneo (dez/2026). Serve só para a estimativa.
PRECO = {"heygen-voice-1": 15, "heygen-voice-1-turbo": 4}

# nome no roteiro: (nome na API, mínimo, máximo)
FAIXAS = {
    "velocidade": ("speed", 0.75, 1.25),
    "expressividade": ("expressiveness_boost", 0, 1),
    "tom": ("pitch_shift", -4, 4),
    "variacao_tom": ("pitch_variance", 0.5, 2),
    "semente": ("seed", 0, 4294967295),
}

# (marca única para a fala inteira, expressividade). None = usa as marcas do roteiro.
ESTILOS = {
    "marcas": None,
    "solto": ("", 1.0),
    "contido": ("", 0.5),
    "entusiasmo": ("[enthusiastic] ", None),
    "sorriso": ("[speaking through a smile] ", None),
}


# ---------- configuração ----------

def carregar_env():
    """Lê um .env simples (NOME=valor) da pasta atual, da raiz do repositório ou da pasta do programa."""
    pastas = [os.getcwd(), os.path.dirname(AQUI), AQUI]
    for pasta in pastas:
        caminho = os.path.join(pasta, ".env")
        if not os.path.exists(caminho):
            continue
        with open(caminho, encoding="utf-8-sig") as f:
            for linha in f:
                nome, igual, valor = linha.strip().partition("=")
                valor = valor.strip().strip("\"'")
                if igual and valor and not nome.startswith("#"):
                    os.environ.setdefault(nome.strip(), valor)


def chave():
    k = os.environ.get("HEYGEN_API_KEY")
    if not k:
        try:
            from google.colab import userdata
            k = userdata.get("HEYGEN_API_KEY")
        except Exception:
            pass
    k = (k or getpass.getpass("Chave da API do HeyGen (não aparece na tela): ")).strip()
    if not k:
        sys.exit("Sem chave, não dá para continuar.")
    return k


# ---------- conversa com a API ----------

def chama(metodo, rota, k, corpo=None):
    """Devolve (json, cabeçalhos). Tenta de novo sozinho quando o serviço está ocupado."""
    dados = json.dumps(corpo).encode() if corpo is not None else None
    cab = {"x-api-key": k, "Content-Type": "application/json", "User-Agent": AGENTE}
    for i in range(6):
        req = urllib.request.Request(API + rota, dados, cab, method=metodo)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r), r.headers
        except urllib.error.HTTPError as e:
            bruto = e.read().decode("utf-8", "replace")
            if e.code in (429, 500, 502, 503, 504) and i < 5:
                try:
                    espera = float(e.headers.get("Retry-After") or 2 ** (i + 1))
                except ValueError:
                    espera = 2 ** (i + 1)
                espera = min(espera, 60)
                print(f"  serviço ocupado ({e.code}), nova tentativa em {espera:.0f}s", flush=True)
                time.sleep(espera)
                continue
            explica_erro(e.code, bruto)
        except urllib.error.URLError as e:
            sys.exit(f"Sem conexão com o HeyGen: {e.reason}")


def explica_erro(codigo, bruto):
    try:
        erro = json.loads(bruto).get("error")
    except (ValueError, AttributeError):
        erro = None
    if not isinstance(erro, dict):
        erro = {}
    dica = {
        401: "Chave inválida ou sem permissão.",
        402: "Sem saldo na API (ele é separado do plano do site).",
        409: "A voz ainda não está pronta, ou o treino falhou.",
    }.get(codigo, "")
    if "voice" in f"{erro.get('param')}{erro.get('code')}":
        dica = 'Rode "vozes" para ver os IDs aceitos pela sua conta.'
    sys.exit(f"Erro {codigo}: {erro.get('code', '')} {erro.get('message') or bruto[:300]}\n{dica}")


def baixa(url, destino):
    # A chave não vai junto: o áudio fica em outro endereço.
    parcial = destino + ".parte"
    req = urllib.request.Request(url, headers={"User-Agent": AGENTE})
    try:
        with urllib.request.urlopen(req, timeout=180) as r, open(parcial, "wb") as f:
            shutil.copyfileobj(r, f)
    except OSError as e:
        sys.exit(f"O áudio foi gerado, mas o download falhou: {e}")
    os.replace(parcial, destino)


def gera(corpo, destino, k):
    r, _ = chama("POST", "/v3/models/audio/tts", k, corpo)
    baixa(r["data"]["audio_url"], destino)
    print(f"  {destino}  {r['data'].get('duration') or 0:.2f}s", flush=True)


# ---------- roteiro ----------

def limpo(s):
    """Texto falado, sem marcas: serve para conferir a voz contra a legenda."""
    return " ".join(re.sub(r"\[[^\]]*\]|<[^>]*>|\*", "", s).split())


def ler_md(texto):
    """Lê cenas "### N" com as linhas **Fala:** e **Voz (HeyGen):**."""
    cenas = []
    for bloco in re.split(r"(?m)^###\s+(?=\d)", texto)[1:]:
        bloco = re.split(r"(?m)^#{1,2}\s", bloco)[0]
        numero = re.match(r"\d+", bloco).group().zfill(2)
        fala = re.search(r"(?m)^\s*-\s*\*\*Fala:\*\*\s*(.+)$", bloco)
        if not fala:
            sys.exit(f"Cena {numero}: falta a linha **Fala:**")
        voz = {"texto": fala.group(1).replace("*", "").strip()}
        linha = re.search(r"(?m)^\s*-\s*\*\*Voz[^*]*\*\*\s*(.+)$", bloco)
        if linha:
            dito = re.search(r"`([^`]+)`", linha.group(1))
            if not dito:
                sys.exit(f"Cena {numero}: o texto da voz precisa ficar entre crases (`)")
            voz["texto"] = dito.group(1).strip()
            vel = re.search(r"velocidade\s*:?\s*(\d+(?:[.,]\d+)?)", linha.group(1)[dito.end():])
            if vel:
                voz["velocidade"] = float(vel.group(1).replace(",", "."))
        cenas.append({"n": numero, "fala": fala.group(1), "voz": voz})
    return cenas


def ler_roteiro(caminho):
    try:
        with open(caminho, encoding="utf-8-sig") as f:
            texto = f.read()
    except OSError as e:
        sys.exit(f"Não consegui abrir o roteiro: {e}")
    if caminho.lower().endswith(".json"):
        cenas = json.loads(texto)["cenas"]
        for c in cenas:
            c["n"] = str(c["n"]).zfill(2)
            c["voz"] = c.get("voz") or {"texto": c["fala"].replace("*", "")}
    else:
        cenas = ler_md(texto)
    if not cenas:
        sys.exit('Nenhuma cena encontrada. Cada cena começa com "### 1".')
    vistos = set()
    for c in cenas:
        if c["n"] in vistos:
            sys.exit(f"Cena {c['n']} aparece duas vezes.")
        vistos.add(c["n"])
        if limpo(c["voz"]["texto"]) != limpo(c["fala"]):
            sys.exit(f"Cena {c['n']}: o texto da voz não bate com o da legenda.\n"
                     f"  legenda: {limpo(c['fala'])}\n  voz:     {limpo(c['voz']['texto'])}")
    return cenas


def nome_do_video(caminho):
    """roteiros/kiribati.md -> kiribati; videos/musica/instant-crush/roteiro.json -> instant-crush"""
    nome = os.path.splitext(os.path.basename(caminho))[0]
    return os.path.basename(os.path.dirname(os.path.abspath(caminho))) if nome == "roteiro" else nome


def monta_pedido(voz, a):
    """Transforma a direção de uma fala no corpo que a API espera."""
    if not a.voz and not a.simular:
        sys.exit("Falta a voz. Preencha HEYGEN_VOICE_ID no .env ou use --voz ID. Para ver os IDs, rode: vozes")
    extra = set(voz) - set(FAIXAS) - {"texto"}
    if extra:
        sys.exit('Campo desconhecido em "voz": ' + ", ".join(sorted(extra)))
    voz = dict(voz)
    estilo = ESTILOS[a.estilo]
    if estilo:
        voz["texto"] = estilo[0] + limpo(voz["texto"])
        voz["expressividade"] = estilo[1]
    texto = voz["texto"].strip()
    if not 0 < len(texto) <= 10000:
        sys.exit("O texto precisa ter de 1 a 10.000 caracteres.")
    if re.search(r"\]\s*\[", texto):
        sys.exit("Duas marcas coladas; use uma só por ponto: " + texto)
    corpo = {"model": a.modelo, "voice_id": a.voz, "text": texto, "language": a.idioma, "seed": SEMENTE}
    for campo, (nome, menor, maior) in FAIXAS.items():
        if voz.get(campo) is not None:
            if not menor <= voz[campo] <= maior:
                sys.exit(f"{campo} deve ficar entre {menor} e {maior}: {texto}")
            corpo[nome] = voz[campo]
    return corpo


# ---------- comandos ----------

def cmd_roteiro(a):
    if a.tomadas < 1:
        sys.exit("--tomadas precisa ser 1 ou mais.")
    cenas = ler_roteiro(a.arquivo)
    quer = {x.zfill(2) for x in a.cenas or []}
    falta = quer - {c["n"] for c in cenas}
    if falta:
        sys.exit("Cena inexistente: " + ", ".join(sorted(falta)))
    # Monta todos os pedidos antes de enviar: um erro na última fala aparece sem gastar nada.
    fila = [(c["n"], monta_pedido(c["voz"], a)) for c in cenas if not quer or c["n"] in quer]

    pasta = a.saida or os.path.join(AQUI, "audios", nome_do_video(a.arquivo))
    registro = os.path.join(pasta, "geracao.json")
    feito = {}
    if os.path.exists(registro):
        with open(registro, encoding="utf-8") as f:
            feito = json.load(f)

    tarefas = []
    for n, corpo in fila:
        for t in range(1, a.tomadas + 1):
            b = dict(corpo, seed=(corpo["seed"] + (t - 1) * 101) % 4294967296)
            nome = f"{n}.wav" if t == 1 else os.path.join("tomadas", f"{n}_t{t}.wav")
            marca = hashlib.sha256(json.dumps(b, sort_keys=True).encode()).hexdigest()
            destino = os.path.join(pasta, nome)
            pronta = os.path.exists(destino) and feito.get(nome) == marca and not a.refazer
            if not pronta:
                tarefas.append((nome, destino, b, marca))

    if a.simular:
        for nome, _, b, _ in tarefas:
            print(f"{nome}  velocidade {b.get('speed', 1)}  {b['text']}")
    prontas = len(fila) * a.tomadas - len(tarefas)
    letras = sum(len(b["text"]) for _, _, b, _ in tarefas)
    print(f"{len(tarefas)} áudio(s) a gerar, {prontas} já pronto(s). {letras} caracteres, "
          f"cerca de US$ {letras * PRECO[a.modelo] / 1e6:.3f}")
    if a.simular:
        return

    k = chave() if tarefas else None
    for nome, destino, b, marca in tarefas:
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        gera(b, destino, k)
        feito[nome] = marca
        with open(registro, "w", encoding="utf-8") as f:
            json.dump(feito, f, indent=1)
    print("Pronto:", pasta)
    if a.zip:
        # Só as falas deste roteiro, sem tomadas extras nem o registro.
        import zipfile
        with zipfile.ZipFile(pasta + ".zip", "w") as z:
            for c in cenas:
                wav = os.path.join(pasta, c["n"] + ".wav")
                if os.path.exists(wav):
                    z.write(wav, c["n"] + ".wav")
        print("Zip:", pasta + ".zip")


def cmd_frase(a):
    b = monta_pedido({"texto": a.texto, "velocidade": a.velocidade}, a)
    if a.simular:
        print(json.dumps(b, ensure_ascii=False, indent=1))
        return
    pasta = a.saida or os.path.join(AQUI, "audios", "frases")
    os.makedirs(pasta, exist_ok=True)
    gera(b, os.path.join(pasta, a.nome + ".wav"), chave())


def cmd_vozes(a):
    k, pagina, total = chave(), None, 0
    while True:
        q = {"type": "public" if a.publicas else "private", "limit": 100}
        if pagina:
            q["token"] = pagina
        r, _ = chama("GET", "/v3/models/audio/voices?" + urllib.parse.urlencode(q), k)
        for v in r["data"]:
            total += 1
            print(" | ".join(str(v.get(c) or "") for c in ("voice_id", "name", "mode", "status", "language")))
        pagina = r.get("next_token")
        if not r.get("has_more") or not pagina:
            break
    if a.publicas:
        print(f"{total} vozes do HeyGen.")
        return
    print('Use uma voz "instant" e ACTIVE: só ela interpreta as marcas de emoção.' if total
          else 'Nenhuma voz do HeyGen Voice 1 nesta conta. Crie uma com "clonar".')


def cmd_clonar(a):
    tipo = {".mp3": "audio/mpeg", ".wav": "audio/wav"}.get(os.path.splitext(a.arquivo)[1].lower())
    if not tipo:
        sys.exit("Use MP3 ou WAV.")
    with open(a.arquivo, "rb") as f:
        dados = f.read()
    if len(dados) > 16e6:
        sys.exit("Arquivo acima de 16 MB: converta para MP3.")
    k = chave()
    r, _ = chama("POST", "/v3/models/audio/voices", k, {
        "mode": "instant", "name": a.nome, "language": a.idioma, "similarity": "max",
        "audio": [{"type": "base64", "media_type": tipo, "data": base64.b64encode(dados).decode()}]})
    vid = r["data"]["voice_id"]
    for _ in range(60):
        v, _cab = chama("GET", "/v3/models/audio/voices/" + urllib.parse.quote(vid, safe=""), k)
        v = v.get("data", v)
        if v["status"] == "ACTIVE":
            print("Voz pronta. ID:", vid)
            return
        if v["status"] == "FAILED":
            sys.exit(f"O clone falhou: {v.get('failure_reason')}")
        time.sleep(3)
    print('Ainda processando. Confira depois com "vozes". ID:', vid)


def main():
    for fluxo in (sys.stdout, sys.stderr):  # acentos no terminal do Windows
        if hasattr(fluxo, "reconfigure"):
            fluxo.reconfigure(encoding="utf-8", errors="replace")
    carregar_env()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)

    comum = argparse.ArgumentParser(add_help=False)
    comum.add_argument("--voz", default=os.environ.get("HEYGEN_VOICE_ID"), help="ID da voz, sua ou do HeyGen (padrão: HEYGEN_VOICE_ID do .env)")
    comum.add_argument("--saida", help="pasta de saída (padrão: narracao/audios/NOME_DO_VIDEO)")
    comum.add_argument("--idioma", default="pt")
    comum.add_argument("--modelo", default="heygen-voice-1", choices=list(PRECO))
    comum.add_argument("--estilo", default="marcas", choices=list(ESTILOS), help="padrão: usa as marcas do roteiro")
    comum.add_argument("--simular", action="store_true", help="mostra o que seria enviado, sem gastar")

    c = s.add_parser("roteiro", parents=[comum], help="gera a narração de um roteiro .md ou .json")
    c.add_argument("arquivo")
    c.add_argument("--cenas", nargs="+", metavar="N", help="só estas cenas")
    c.add_argument("--tomadas", type=int, default=1, help="versões de cada fala para escolher")
    c.add_argument("--refazer", action="store_true", help="gera de novo mesmo sem mudança (cobra de novo)")
    c.add_argument("--zip", action="store_true", help="junta as falas em um .zip no final")
    c.set_defaults(f=cmd_roteiro)

    c = s.add_parser("frase", parents=[comum], help="gera uma frase solta")
    c.add_argument("texto")
    c.add_argument("--nome", required=True, help="nome do arquivo, sem .wav")
    c.add_argument("--velocidade", type=float)
    c.set_defaults(f=cmd_frase)

    c = s.add_parser("vozes", help="lista as suas vozes")
    c.add_argument("--publicas", action="store_true", help="lista as vozes prontas do HeyGen")
    c.set_defaults(f=cmd_vozes)

    c = s.add_parser("clonar", help="cria um clone de voz a partir de um áudio")
    c.add_argument("arquivo")
    c.add_argument("--nome", required=True)
    c.add_argument("--idioma", default="pt")
    c.set_defaults(f=cmd_clonar)

    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nInterrompido. O que já foi gerado está salvo; rode de novo para continuar.")
