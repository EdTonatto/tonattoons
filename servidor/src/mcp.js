// As ferramentas que o Claude e o ChatGPT enxergam.
import { McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler } from 'agents/mcp/server';
import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { Erro, preparaBanco } from './comum.js';
import * as github from './github.js';
import * as heygen from './heygen.js';
import * as ritmos from './ritmos.js';
import * as videos from './videos.js';

const INSTRUCOES = `Estúdio dos canais Explicador de Música (tipo "musica"), Explicando Coisas (tipo "coisas") e Nesta Cidade / In This Town, as historinhas da skill novela-ai-cinematica (tipo "novela").
Novelas usam trilha original, sem música enviada. O padrão delas é narração em inglês: para história em português, mande idioma "pt".
Envie com enviar_video o motor do vídeo (roteiro.json, cenas.js, trilha.py, video.json) e os textos de publicação. Não envie vídeo pronto: ele é montado depois, com a narração.
Se não conhece o formato, leia antes com ler_repositorio: motor/LEIA-ME.md, videos/_modelo/ e videos/musica/instant-crush/.
Depois do envio, o usuário gera e aprova a narração, envia a música e revisa no painel. Só ele faz essas etapas.
Vídeos de ritmo (canal TnTT Beats) usam só enviar_ritmo: publique antes o tema no repositório beats-studio (no modo finger, use tema auto ou uma das famílias prontas; não exige arquivo de tema) e mande as opções e os textos. O usuário escolhe a música e gera o vídeo no painel; nunca envie a música.
Nunca peça nem envie chave, senha ou token.`;

const publicacao = z
  .object({
    titulo_youtube: z.string().max(100).describe('Título recomendado do YouTube Shorts'),
    titulos_alternativos: z.array(z.string().max(100)).max(5).optional(),
    legenda_youtube: z.string().max(5000),
    legenda_reels_tiktok: z.string().max(2200).describe('Curta: uma frase, uma pergunta e até 4 hashtags'),
    comentario_fixado: z.string().max(1000),
  })
  .describe('Textos prontos para copiar');
const nome = z.string().describe('Nome da pasta do vídeo: minúsculas, números e hífens. Ex.: instant-crush');

/** Erros que dá para corrigir voltam como texto, para a IA ajustar e tentar de novo. */
const responde = (f) => async (dados) => {
  try {
    await preparaBanco(env);
    const r = await f(dados);
    return { content: [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r) }] };
  } catch (e) {
    if (!(e instanceof Erro)) console.error(e);
    return { isError: true, content: [{ type: 'text', text: e instanceof Erro ? e.message : 'Erro inesperado no servidor.' }] };
  }
};

function cria() {
  const s = new McpServer({ name: 'tonattoons-estudio', version: '1.3.0' }, { instructions: INSTRUCOES });

  s.registerTool(
    'enviar_video',
    {
      title: 'Enviar vídeo ao painel',
      description:
        'Envia o motor e os textos de um vídeo ao painel. Com "arquivos", grava os quatro em videos/TIPO/NOME/ no GitHub (público). Sem "arquivos", usa os que já estão lá, depois de um push. Reenviar o mesmo nome atualiza o vídeo e mantém o áudio das falas que não mudaram.',
      inputSchema: z.object({
        tipo: z.enum(['musica', 'coisas', 'novela']),
        nome,
        idioma: z.enum(['pt', 'en']).optional().describe('Idioma das falas. Padrão: "en" em novela, "pt" nos outros'),
        arquivos: z
          .object({
            'roteiro.json': z.string().max(200000),
            'cenas.js': z.string().max(400000),
            'trilha.py': z.string().max(100000),
            'video.json': z.string().max(20000),
          })
          .optional()
          .describe('Conteúdo completo dos quatro arquivos'),
        publicacao: publicacao.optional().describe('Obrigatório no primeiro envio'),
        fontes: z.array(z.string().max(500)).max(40).optional().describe('Fontes dos fatos, com link'),
        vozes: z.record(z.string(), z.string().max(100)).optional().describe('Só novela: ID da voz do HeyGen por personagem do "elenco" do roteiro. Ex.: {"mae": "abc123"}'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    responde(async (d) => {
      const v = await videos.recebe(env, d);
      const falta = v.publicacao.titulo_youtube ? '' : ' Faltam os textos de publicação: envie com atualizar_textos.';
      return `Vídeo "${v.titulo}" no painel, com ${v.falas.length} falas. Etapa: ${v.etapa}.${falta} Painel: ${env.PAINEL}/${env.REPOSITORIO.split('/')[1]}/#${v.nome}`;
    }),
  );

  s.registerTool(
    'enviar_ritmo',
    {
      title: 'Enviar vídeo de ritmo ao painel',
      description:
        'Envia ao painel as opções e os textos de um vídeo de ritmo do TnTT Beats (skill video-ritmo). O tema precisa já estar publicado no beats-studio, exceto no modo finger que aceita um mundo pronto ou auto. Finger Rhythm: modo finger, finger_audio e finger_fases opcionais. O painel abre o gerador com tudo preenchido. Reenviar o mesmo nome atualiza.',
      inputSchema: z.object({ nome: z.string().describe('Minúsculas, números e hífens, com o modo no fim. Ex.: reptilia-faixas'), ...ritmos.envio }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    responde(async (d) => {
      const r = await ritmos.recebe(env, d);
      return `"${r.titulo}" no painel, pronto para gerar: ${env.PAINEL}/${env.REPOSITORIO.split('/')[1]}/#ritmo/${r.nome}`;
    }),
  );

  s.registerTool(
    'atualizar_textos',
    {
      title: 'Atualizar textos de publicação',
      description: 'Troca só os textos informados de um vídeo de música, coisas ou novela: título, legendas e comentário fixado. Para ritmo, reenvie com enviar_ritmo.',
      inputSchema: z.object({ nome, publicacao: publicacao.partial() }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    responde(async (d) => {
      await videos.mudaTextos(env, d.nome, d.publicacao);
      return 'Textos atualizados no painel.';
    }),
  );

  s.registerTool(
    'listar_videos',
    { title: 'Listar vídeos', description: 'Lista os vídeos do painel e a etapa de cada um.', inputSchema: z.object({}), annotations: { readOnlyHint: true } },
    responde(async () => [...(await videos.lista(env)), ...(await ritmos.lista(env))]),
  );

  s.registerTool(
    'ver_video',
    { title: 'Ver vídeo', description: 'Mostra etapa, falas, textos, fontes e erro de montagem de um vídeo, ou as opções de um vídeo de ritmo.', inputSchema: z.object({ nome, ritmo: z.boolean().optional().describe('true para um vídeo de ritmo') }), annotations: { readOnlyHint: true } },
    responde((d) => (d.ritmo ? ritmos : videos).detalhe(env, d.nome)),
  );

  s.registerTool(
    'listar_vozes',
    {
      title: 'Listar vozes do HeyGen',
      description: 'Lista vozes do HeyGen para escolher a de cada personagem de uma novela. Devolve as salvas no painel e uma página da busca. Não gera áudio nem cobra.',
      inputSchema: z.object({
        publicas: z.boolean().optional().describe('true (padrão): vozes prontas do HeyGen; false: as da conta'),
        idioma: z.enum(['pt', 'en']).optional().describe('Só vozes prontas'),
        genero: z.enum(['male', 'female']).optional().describe('Só vozes prontas'),
        idade: z.enum(['young', 'middle_aged', 'old']).optional().describe('Só vozes prontas'),
        busca: z.string().max(256).optional().describe('Palavras procuradas no nome e na descrição'),
        pagina: z.string().max(300).optional().describe('O valor "proxima" da resposta anterior'),
      }),
      annotations: { readOnlyHint: true },
    },
    responde(async ({ publicas = true, pagina = '', ...filtros }) => {
      const [salvas, r] = await Promise.all([env.DB.prepare('SELECT * FROM vozes ORDER BY nome').all(), heygen.vozes(env, publicas, pagina, filtros)]);
      return { salvas: salvas.results, ...r };
    }),
  );

  s.registerTool(
    'ler_repositorio',
    {
      title: 'Ler arquivo do repositório',
      description: 'Lê um arquivo de texto do repositório, ou lista uma pasta. Use para aprender o formato ou retomar um vídeo.',
      inputSchema: z.object({ caminho: z.string().max(200).describe('Ex.: motor/LEIA-ME.md ou videos/_modelo') }),
      annotations: { readOnlyHint: true },
    },
    responde(async (d) => {
      const caminho = d.caminho.replace(/^\/+|\/+$/g, '');
      if (caminho.split('/').some((p) => p === '..' || p === '.')) throw new Erro('Caminho inválido.');
      if (/\.(ttf|woff2|png|jpg|mp4|wav|mp3)$/i.test(caminho)) throw new Erro('Só leio arquivos de texto.');
      const t = await github.le(env, caminho);
      if (t === null) throw new Erro(`Não existe ${caminho} no repositório.`);
      return t;
    }),
  );
  return s;
}

const atende = createMcpHandler(cria);
export const mcp = { fetch: (request, env, ctx) => atende(request, env, ctx) };

