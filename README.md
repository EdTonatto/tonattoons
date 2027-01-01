# 🎬 tonattoons

Narração e montagem dos vídeos do **Explicador de Música**, do **Explicando Coisas** e do **Nesta Cidade**, no Mac ou no Windows.

O repositório guarda o motor de cada vídeo: roteiro, cenas, trilha e narração. O MP4 é gerado no seu computador, com a legenda seguindo a voz e a música de fundo.

## 🖥️ Painel

O jeito mais fácil é pelo [painel](https://edtonatto.github.io/tonattoons/): o Claude ou o ChatGPT envia o roteiro e as cenas, você aprova a narração, envia a música e recebe o vídeo montado. A montagem roda no GitHub Actions. Para configurar, veja [servidor/LEIA-ME.md](servidor/LEIA-ME.md).

O resto deste arquivo explica como montar no seu computador.

## 🚀 Instalar

Faça uma vez em cada computador. O `instalar.py` cria sozinho o ambiente virtual do Python (`.venv`), instala as bibliotecas nele e baixa o navegador que filma as cenas.

### 🍎 Mac

1. Instale o [Homebrew](https://brew.sh), se ainda não tiver, e os programas:

   ```bash
   brew install python node ffmpeg git gh
   ```

2. Abra um terminal novo, entre na sua conta do GitHub e baixe o repositório:

   ```bash
   gh auth login
   gh repo clone EdTonatto/tonattoons
   cd tonattoons
   ```

3. Prepare o resto e confira:

   ```bash
   python3 instalar.py
   python3 montar_video.py
   ```

O último comando deve listar os vídeos. Se o `instalar.py` pedir um Python mais novo, o terminal está usando o que vem no Mac: feche, abra de novo e veja se `python3 --version` mostra 3.10 ou mais.

### 🪟 Windows

1. No PowerShell, instale os programas:

   ```powershell
   winget install Python.Python.3.13
   winget install OpenJS.NodeJS.LTS
   winget install Gyan.FFmpeg
   winget install Git.Git
   winget install GitHub.cli
   ```

2. Feche e abra o PowerShell, entre na sua conta do GitHub e baixe o repositório:

   ```powershell
   gh auth login
   gh repo clone EdTonatto/tonattoons
   cd tonattoons
   ```

3. Prepare o resto e confira:

   ```powershell
   py instalar.py
   py montar_video.py
   ```

### 🐍 Ambiente virtual (.venv)

**Você não precisa criar nem ativar nada.** O `montar_video.py` acha o `.venv` e usa o Python dele. O `gerar_voz.py` não precisa de bibliotecas, então roda com qualquer Python.

Se preferir criar e ativar você mesmo no Mac:

```bash
python3 -m venv .venv
source .venv/bin/activate
python instalar.py
python montar_video.py
```

Com o ambiente ativo, aparece `(.venv)` no começo da linha e o comando é `python`. Para sair, use `deactivate`. Em um terminal novo, ative de novo com `source .venv/bin/activate` ou use `python3` sem ativar: os dois funcionam.

O `.venv` não vai para o Git nem serve em outro computador. Se der problema, apague a pasta e rode o `instalar.py` de novo.

## ▶️ Usar

```bash
python montar_video.py                  # lista os vídeos e o que falta em cada um
python montar_video.py instant-crush    # monta o vídeo e a capa em saida/instant-crush/
```

Os comandos deste README usam `python`. Troque conforme o computador:

| Onde | Comando |
| --- | --- |
| Mac | `python3` |
| Mac com o `.venv` ativo | `python` |
| Windows | `py` |

## 📁 Estrutura

```
tonattoons/
├── montar_video.py        monta o vídeo com um comando
├── instalar.py            prepara o Mac ou o Windows
│
├── narracao/              tudo da voz
│   ├── gerar_voz.py       gera as falas no HeyGen
│   ├── roteiros/          falas em .md
│   └── audios/            uma pasta por vídeo: 01.wav, 02.wav...
│
├── videos/                o motor de cada vídeo
│   ├── musica/            Explicador de Música
│   ├── coisas/            Explicando Coisas
│   ├── novela/            Nesta Cidade
│   └── _modelo/           ponto de partida de um vídeo novo
│
├── motor/                 código comum a todos: render, legenda, som e capa
├── docs/                  painel, publicado no GitHub Pages
├── servidor/              MCP e API do painel, no Cloudflare
├── musicas/               músicas dos artistas (não vão para o Git)
└── saida/                 vídeos prontos (não vão para o Git)
```

A pasta em `videos/` e a pasta em `narracao/audios/` têm sempre o mesmo nome.

## 🎞️ Fazer um vídeo

1. **Crie a pasta:** `python montar_video.py --novo coisas/por-que-o-aviao-voa`
2. **Escreva** `roteiro.json`, `cenas.js` e `trilha.py`, ou coloque os que o Claude gerou. As peças prontas estão em [motor/LEIA-ME.md](motor/LEIA-ME.md).
3. **Confira o visual** antes de ter a voz: `python montar_video.py por-que-o-aviao-voa --quadros`
4. **Gere a narração:** `python narracao/gerar_voz.py roteiro videos/coisas/por-que-o-aviao-voa/roteiro.json`. Detalhes em [narracao/LEIA-ME.md](narracao/LEIA-ME.md).
5. **Monte:** `python montar_video.py por-que-o-aviao-voa`

Rodar de novo só refaz o que mudou. Trocar a música ou o volume, por exemplo, não renderiza as cenas outra vez.

## 🎵 Versões e volume

O `video.json` de cada vídeo diz quais versões montar:

```json
{
  "versoes": {
    "com_musica": { "musica": "instant-crush.mp3", "ancora": "07:91", "volume": 28, "volume_fala": 20 },
    "segura": {}
  },
  "capa": { "linhas": ["INSTANT", "CRUSH"], "frase": "o que ela realmente quer dizer" }
}
```

| Campo | O que faz |
| --- | --- |
| `musica` | Arquivo da pasta `musicas/`. Sem ele, usa a trilha original (`trilha.py`) |
| `ancora` | `07:91` faz o segundo 91 da música cair no começo da cena 07 |
| `inicio` | Segundo da música em que o vídeo começa, se não houver âncora |
| `volume` | Volume da música nas pausas, em % do original |
| `volume_fala` | Volume aproximado da música durante a fala, em % do original. Sem ele, ela cai para cerca de um quarto do `volume` |
| `distancia` | Em vez de `volume`: quantos dB abaixo da voz. O padrão é 18 |

Para monetizar, publique a versão com a trilha original: a música do artista pode gerar reivindicação de direitos autorais mesmo baixinha.

## ⚙️ Opções

| Opção | Para que serve |
| --- | --- |
| `--quadros` | Três quadros por cena em uma imagem só |
| `--capa` | Só a capa |
| `--versao segura` | Monta só uma versão |
| `--processos 4` | Cenas renderizadas ao mesmo tempo |
| `--refazer` | Refaz tudo, mesmo sem mudança |

## 🔄 Dois computadores

Antes de trabalhar, `git pull`. Depois, `git add -A`, `git commit -m "o que mudou"` e `git push`. Em cada computador ficam só o seu `.env` (chave e voz do HeyGen), a narração e a pasta `musicas/`.
