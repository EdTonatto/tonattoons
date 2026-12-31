# 🎬 narrador

Narração e montagem dos vídeos do **Explicador de Música** e do **Explicando Coisas**, no Mac ou no Windows.

O repositório guarda o motor de cada vídeo: roteiro, cenas, trilha e narração. O MP4 é gerado no seu computador, com a legenda seguindo a voz e a música de fundo.

## 🚀 Começar

**1. Instale uma vez em cada computador** o Python 3.10 ou mais novo, o Node.js e o ffmpeg:

| Mac | Windows |
| --- | --- |
| `brew install python node ffmpeg` | `winget install Python.Python.3.13 OpenJS.NodeJS.LTS Gyan.FFmpeg` |

**2. Abra um terminal novo na pasta do repositório** e prepare o resto:

```bash
python instalar.py
```

No Mac, use `python3` em todos os comandos. No Windows, se `python` não funcionar, use `py`.

**3. Monte um vídeo:**

```bash
python montar_video.py                  # lista os vídeos e o que falta em cada um
python montar_video.py instant-crush    # monta o vídeo e a capa em saida/instant-crush/
```

## 📁 Estrutura

```
narrador/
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
│   └── _modelo/           ponto de partida de um vídeo novo
│
├── motor/                 código comum a todos: render, legenda, som e capa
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
    "com_musica": { "musica": "instant-crush.mp3", "ancora": "07:91", "volume": 12.5 },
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
| `volume` | Volume da música nas pausas, em % do original. Ela abaixa mais durante a fala |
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

Antes de trabalhar, `git pull`. Depois, `git add -A`, `git commit -m "o que mudou"` e `git push`. Em cada computador ficam só o seu `.env` (a chave do HeyGen) e a pasta `musicas/`.
