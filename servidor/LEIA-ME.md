# Servidor do estúdio

Roda no Cloudflare e liga quatro coisas: Claude ou ChatGPT (pelo MCP), painel, HeyGen e GitHub Actions.

| Arquivo | O que faz |
| --- | --- |
| `src/index.js` | Rotas do painel e da montagem |
| `src/mcp.js` | Ferramentas que o Claude e o ChatGPT enxergam |
| `src/login.js` | Página que autoriza a conexão |
| `src/videos.js` | Etapas de um vídeo, da narração à aprovação |
| `src/ritmos.js` | Opções e textos dos vídeos de ritmo (TnTT Beats) |
| `src/heygen.js` | Geração das falas |
| `src/github.js` | Grava os vídeos no repositório e inicia a montagem |
| `src/comum.js` | Senha, banco e arquivos temporários |

## Configurar

**1. Publicar no Cloudflare.** Em Workers & Pages, crie um Worker a partir deste repositório, com o nome `estudio`, a branch `main` e o diretório raiz `servidor`. O comando de publicação é `npx wrangler deploy`. Cada mudança na `main` publica de novo.

**2. Criar o token do GitHub.** Em Settings, Developer settings, Fine-grained tokens: só o repositório `tonattoons`, com Contents e Actions em Read and write.

**3. Colar os segredos no Cloudflare.** No Worker `estudio`, em Settings, Variables and Secrets, todos do tipo Secret:

| Segredo | Valor |
| --- | --- |
| `PAINEL_SENHA` | Uma senha longa, só para o painel |
| `HEYGEN_API_KEY` | A chave da API do HeyGen |
| `GITHUB_TOKEN` | O token do passo 2 |
| `MONTAGEM_SEGREDO` | Um texto longo e aleatório |

**4. Colar o mesmo `MONTAGEM_SEGREDO` no GitHub.** No repositório: Settings, Secrets and variables, Actions, New repository secret.

**5. Ligar o painel.** No repositório: Settings, Pages, branch `main`, pasta `/docs`.

**6. Conectar a IA.** Adicione um conector MCP com o endereço `https://estudio.edtonatto.workers.dev/mcp`. Ela abre uma página que pede a senha do painel.

## Canais

| Tipo | Canal | Música | Idioma padrão |
| --- | --- | --- | --- |
| `musica` | Explicador de Música | do artista ou trilha original | pt |
| `coisas` | Explicando Coisas | trilha original | pt |
| `novela` | Nesta Cidade (skill `novela-ai-cinematica`) | trilha original | en |

O idioma escolhe a voz do HeyGen e o alinhamento da legenda. Nas novelas, dá para trocar no painel.

## Vozes por personagem (só novela)

No `roteiro.json`, `elenco` lista os personagens e cada cena pode dizer `quem` fala. Sem `quem`, ou em quem tem `narrador: true`, vale a voz do vídeo.

```json
"elenco": { "bia": { "nome": "Bia", "narrador": true }, "mae": { "nome": "Mãe", "descricao": "mulher adulta, calma" } },
"cenas": [{ "n": "01", "quem": "mae", "...": "..." }]
```

As vozes são escolhidas no painel ou pelo MCP (`listar_vozes` e o campo `vozes` do `enviar_video`). Os IDs ficam só no banco.

## Prazos

| Arquivo | Some em |
| --- | --- |
| Música | 3 dias, ou quando o vídeo é aprovado |
| Narração | 7 dias |
| Vídeo e capa | 7 dias |

## Segurança

- O repositório é público: nenhum segredo, áudio ou música entra nele.
- Trocar a `PAINEL_SENHA` encerra todas as sessões do painel. As conexões das IAs continuam até você desconectar ou apagar as chaves `grant:` e `token:` do KV.
- Quem tem a senha pode gastar o saldo do HeyGen e gravar no repositório.

## Vídeos de ritmo

O painel abre a página [beats-studio](https://github.com/EdTonatto/beats-studio) dentro dele e preenche os campos com as opções enviadas pela skill `video-ritmo`. O vídeo é gerado no navegador, e a música não sai do aparelho. Nos modos botões, quatro faixas e setas, a dificuldade pode ser `facil`, `normal`, `medio`, `dificil` ou `progressivo` (Fácil → Normal → Médio, um terço do vídeo cada). O mesmo esquema valida o salvamento pelo painel e a ferramenta MCP `enviar_ritmo`. A ligação entre as opções e os campos está em `docs/ritmo.js`: se um campo da página mudar de `id`, mude lá também.

O atalho **Finger Rhythm** do painel abre o gerador já no modo `finger`. O MCP e o salvamento das opções aceitam `finger_audio` (original/8bit/16bit/hibrido) e `finger_fases` (lista opcional de fases, com dedos 3 ou 4, velocidade calma/media/rapida, peso e tema opcional). O padrão é cinco fases progressivas e tema automático; os mundos prontos são floresta, neon, cosmos, vulcao, oceano, castelo, deserto e gelo. Não exige arquivo JS de tema.

As duas páginas ficam no mesmo endereço, então um tema carregado no beats-studio consegue acessar a sessão do painel. Carregue só temas seus.

## Testar no computador

Crie `servidor/.dev.vars` com os quatro segredos e rode `npm install` e `npm run dev`.

