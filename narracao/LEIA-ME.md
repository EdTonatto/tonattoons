# Narração

Gera a narração dos vídeos com a API de voz do HeyGen. Lê o roteiro (`.md` ou o `roteiro.json` do vídeo) e devolve um WAV por fala, já com a voz, a emoção e a velocidade de cada cena.

Precisa só do Python 3.8 ou mais novo. Não há nada para instalar com `pip`.

## Configurar (uma vez só)

1. Crie uma chave de API na sua conta do HeyGen. O saldo da API é separado do plano do site.
2. Na raiz do repositório, copie `.env.exemplo` com o nome `.env` e cole a chave nele:

   ```
   HEYGEN_API_KEY=sua_chave
   HEYGEN_VOICE_ID=id_da_voz
   ```

O `.env` está no `.gitignore`, então o git não envia a chave. **Se for subir os arquivos pelo site do GitHub, não envie o `.env`**: por ali o `.gitignore` não protege. Sem o `.env`, o programa pede a chave na hora.

## Usar

No Mac, use `python3` (ou `python` com o `.venv` ativo). No Windows, use `py`. Rode sempre da raiz do repositório.

**1. Confira sem gastar.** Mostra as falas e o custo estimado:

```bash
python narracao/gerar_voz.py roteiro narracao/roteiros/kiribati-ano-novo.md --simular
```

**2. Gere a narração:**

```bash
python narracao/gerar_voz.py roteiro narracao/roteiros/kiribati-ano-novo.md --zip
```

Os áudios saem em `narracao/audios/kiribati-ano-novo/` como `01.wav`, `02.wav`..., e o `--zip` junta tudo em `narracao/audios/kiribati-ano-novo.zip`.

**3. Não gostou de alguma fala?** Gere mais versões só dela:

```bash
python narracao/gerar_voz.py roteiro narracao/roteiros/kiribati-ano-novo.md --cenas 2 9 --tomadas 3
```

As versões extras vão para a pasta `tomadas/`. Para usar uma delas, copie por cima do original (`02_t3.wav` vira `02.wav`) e rode o passo 2 de novo para refazer o zip.

**4. Monte o vídeo.** O montador já procura os áudios nesta pasta, pelo nome do vídeo:

```bash
python montar_video.py nome-do-video
```

Rodar de novo não cobra o que já está pronto: só as falas novas ou alteradas são geradas.

## Outros comandos

| Comando | O que faz |
| --- | --- |
| `python narracao/gerar_voz.py frase "[warm] Oi, tudo bem?" --nome oi` | Gera uma frase solta |
| `python narracao/gerar_voz.py vozes` | Lista as suas vozes e os IDs |
| `python narracao/gerar_voz.py vozes --publicas` | Lista as vozes prontas do HeyGen |
| `python narracao/gerar_voz.py clonar amostra.mp3 --nome "Minha voz"` | Cria um clone (1 a 3 minutos de fala limpa) |

Clone só a sua voz ou a de quem autorizou.

## Opções

| Opção | Para que serve |
| --- | --- |
| `--simular` | Mostra o que seria enviado, sem gastar |
| `--cenas 2 9` | Gera só essas cenas |
| `--tomadas 3` | Gera três versões de cada fala (cobra pelas três) |
| `--refazer` | Gera de novo mesmo sem mudança (cobra de novo) |
| `--zip` | Junta as falas em um `.zip` |
| `--voz ID` | Usa outra voz, sua ou do HeyGen. O padrão é o `HEYGEN_VOICE_ID` do `.env` |
| `--saida pasta` | Muda a pasta dos áudios |
| `--estilo` | `marcas` (padrão) segue as emoções do roteiro. `solto`, `contido`, `entusiasmo` e `sorriso` usam um jeito só no vídeo todo |
| `--modelo heygen-voice-1-turbo` | Modelo mais barato |

## Formato do roteiro

Cada cena começa com `###` e o número. As outras linhas do roteiro (imagem, câmera, som) são ignoradas.

```markdown
### 1. gancho
- **Fala:** Esse *balão* faz barulho!
- **Voz (HeyGen):** `[playful] Esse balão faz barulho!` · velocidade 1,07
```

- O texto da voz precisa ser igual ao da fala, fora os asteriscos e as marcas. Se não for, o programa avisa e para antes de gastar.
- As marcas de emoção ficam em inglês, entre colchetes: `[curious]`, `[amused]`, `[warm]`, `[pause]`. Não cole duas seguidas.
- A velocidade vai de 0,75 a 1,25.
- Sem a linha de voz, o programa lê a própria fala, sem emoção marcada.

Também aceita o `roteiro.json` de um vídeo. Os áudios vão para a pasta com o nome dele:

```bash
python narracao/gerar_voz.py roteiro videos/musica/instant-crush/roteiro.json --estilo contido
```

## Narração gravada por você

Crie `narracao/audios/NOME-DO-VIDEO/` e coloque um áudio por fala (`01.wav`, `02.m4a`...), ou uma gravação só chamada `completa.wav`, com 2 segundos de pausa entre as falas.

## O que vai para o Git

Nenhum áudio. O repositório é público, e a sua voz poderia ser copiada. Para montar em outro computador, leve a pasta `narracao/audios/NOME-DO-VIDEO/` por fora.

## Problemas comuns

| Mensagem | O que fazer |
| --- | --- |
| `Erro 401` | Confira a chave no `.env` |
| `Erro 402` | Coloque saldo na API do HeyGen |
| Erro citando a voz | Rode `vozes` e veja se o ID aparece na conta dessa chave |
| `serviço ocupado` | Espere: ele tenta de novo sozinho |

Se parar no meio, rode o mesmo comando de novo. Ele continua de onde parou.

O custo mostrado é uma estimativa com os preços de dezembro de 2026. O valor real está na sua conta do HeyGen.
