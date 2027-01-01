# Motor

Código comum a todos os vídeos. Uma melhoria aqui vale para todos na próxima montagem.

| Arquivo | O que faz |
| --- | --- |
| `preparar.py` | Limpa e nivela a narração |
| `alinhar.py` | Acha o tempo de cada palavra e avisa se um áudio parece trocado |
| `render.py` | Filma as cenas quadro a quadro |
| `montagem.py` | Junta cenas, voz e música |
| `marca.py` | Nos vídeos de `videos/coisas/`: marca @tonattoons o vídeo todo e aviso de curtir e seguir dos 30 aos 35 s |
| `painel.py` | No GitHub Actions: baixa narração e música do painel e devolve o vídeo |
| `js/base.js` | Formas, materiais, câmera e funções de tempo |
| `js/pecas.js` | Personagem, objetos e ambientes prontos |
| `js/tela.js` | Legenda, título, frases finais e capa |

Para marcar um MP4 já montado: `python -m motor.marca video.mp4` (com o Python do `.venv`).

## Pasta de um vídeo

| Arquivo | Conteúdo |
| --- | --- |
| `roteiro.json` | Falas, câmera, direção e voz |
| `cenas.js` | `cenarios` (uma função por cenário) e `capa` |
| `trilha.py` | Trilha original: recebe a duração e grava `trilha.wav` |
| `video.json` | Versões, música, volume e título da capa |

**Vídeo com motor próprio:** se a pasta tiver um `src.js` no lugar do `cenas.js`, ele é usado inteiro, sem o motor comum. Serve para guardar os vídeos antigos como foram feitos.

## roteiro.json

Na raiz: `titulo`, `fps`, `abertura` (`linhas` e `subtitulo` da primeira cena), `cor_destaque` (padrão laranja), `ingles` e `idioma` (`"pt"` ou `"en"`; o padrão é `"en"` em `videos/novela/` e `"pt"` nos outros).

Em cada cena:

| Campo | Conteúdo |
| --- | --- |
| `n` | Número, `"01"` |
| `cenario` | Nome da função em `cenarios` |
| `dur` | Duração para a qual a ação foi escrita. O vídeo ajusta à fala |
| `fala` | Texto da legenda, com o destaque entre *asteriscos* |
| `cam` | Posição inicial e final da câmera |
| `olha` | Ponto para onde ela olha |
| `nota` | Opcional: texto manuscrito, como um ano |
| `final` | Só na última: duas frases na tela. A cena ganha 3 s |
| `voz` | Texto com as marcas, velocidade e semente |
| `quem` | Só novela: personagem do `elenco` que diz a fala. Veja `servidor/LEIA-ME.md` |
| `acao` | Descrição da cena, para leitura |

## Peças para o cenas.js

Importe de `'motor'`. Exemplo completo em `videos/_modelo/cenas.js`.

- **Personagem:** `boneco(s, { pele, cabelo, roupa, calca, sapato, estilo: 'curto' | 'cacho' | 'longo', lenco, robo })`. Anime com `.pose(t, { maoE, maoD, senta, anda, vira, olha, pit, tomba, feliz, fecha, triste, pulo })`. Mova e gire por `.r`.
- **Ambientes:** `estacao(s, parede)`, `praia(s, barraca)` (devolve a animação do mar), `estudio(s, cor)`, `banco(s)`, `trem(cor)`.
- **Objetos:** `luz`, `pote`, `fita(s, letra, cor)`, `mic`, `glow`, `po` (partículas; devolve a animação).
- **Formas:** `box`, `sph`, `cyl`, `mesh`; materiais `M(cor)` e `E(cor, brilho)`; `grad(...cores)` para o céu.
- **Tempo:** `ss(t, a, b)` vai de 0 a 1 entre `a` e `b`; `back` faz isso com ricochete; `lp(a, b, k)` mistura dois valores.
- **Acaso:** use `rnd()`, nunca `Math.random()`, para todo render sair igual.

**Enquadramento:** a 10 unidades da câmera cabem 3,5 de largura. A legenda ocupa de y 890 a 1010, e os 20% de baixo ficam sob os botões do aplicativo.
