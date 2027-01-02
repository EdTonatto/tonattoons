// Vídeos de ritmo (TnTT Beats). O painel só guarda as opções e os textos: quem gera o vídeo é a página
// beats-studio, no navegador, e a música nunca passa por aqui.
import { z } from 'zod';
import { Erro, agora } from './comum.js';

const segundos = z.array(z.number().min(0).max(3600)).max(60);

/** As opções da página beats-studio. O nome de cada campo é o que a skill envia; o painel sabe em qual campo da página ele entra. */
export const opcoes = z.object({
  modo: z.enum(['botoes', 'faixas', 'aneis', 'setas', 'finger']),
  tema: z.string().regex(/^[a-z0-9_-]{1,40}$/).describe('id do tema na lista.json do modo, já publicado no beats-studio, ou "auto"'),
  inicio: z.number().min(0).max(36000).describe('Início do trecho na música, em segundos'),
  duracao: z.number().min(10).max(900).describe('Duração do trecho, em segundos'),
  dificuldade: z.enum(['facil', 'normal', 'medio', 'dificil', 'progressivo']).optional().describe('Não vale nos modos aneis ou finger. Progressivo: Fácil, Normal e Médio, um terço do vídeo cada.'),
  finger_audio: z.enum(['original','8bit','16bit','hibrido']).optional().describe('Finger Rhythm: processamento de timbre do áudio enviado no navegador; padrão 16bit'),
  finger_fases: z.array(z.object({
    dedos: z.union([z.literal(3),z.literal(4)]),
    velocidade: z.enum(['calma','media','rapida']),
    peso: z.number().positive().max(100).optional(),
    tema: z.enum(['floresta','neon','cosmos','vulcao','oceano','castelo','deserto','gelo']).optional(),
  })).min(1).max(10).optional().describe('Finger Rhythm: fases personalizadas, peso relativo da duração; padrão 3 calma, 3 média, 4 calma, 4 média, 4 rápida'),
  seguir: z.enum(['tudo', 'otimizado', 'bateria', 'baixo', 'guitarra', 'bumbo', 'marcantes', 'batida', 'grito']).optional().describe('O que os botões seguem. Não vale no modo aneis'),
  separar: z.boolean().optional().describe('Separar as faixas com IA antes de marcar'),
  graves: z.enum(['direita', 'esquerda']).optional(),
  som: z.enum(['musica', 'limpo', 'efeitos', 'picos']).optional(),
  popup: z.enum(['follow', 'subscribe', 'nao']).optional(),
  bpm: z.number().min(50).max(220).optional().describe('Só se a batida detectada estiver errada'),
  dourados: segundos.optional().describe('Só se corrigiu; segundos contados do início do trecho'),
  aberturas: segundos.optional().describe('Só no modo aneis; segundos do vídeo'),
  semente: z.number().int().min(1).max(1e9).optional(),
  abertura: z.array(z.string().max(14)).max(2).optional().describe('Texto de abertura em inglês, até 2 linhas. Só no modo botoes'),
  nome_musica: z.string().max(40).describe('Para a capa; "|" quebra a linha'),
  banda: z.string().max(30),
  slogan: z.string().max(26).describe('Em inglês, maiúsculas'),
});

export const publicacao = z.object({
  titulo_youtube: z.string().max(100).describe('Título do YouTube Shorts, em inglês'),
  descricao: z.string().max(3000).describe('Descrição completa do post em inglês, com hashtags e créditos'),
  titulo_youtube_pt: z.string().max(100).optional().describe('O mesmo título, em português'),
  descricao_pt: z.string().max(3000).optional().describe('A mesma descrição (legenda do post), em português'),
});

export const envio = {
  opcoes,
  publicacao,
  motivo: z.string().max(600).optional().describe('Por que este trecho e este instrumento, em uma ou duas frases'),
  comando: z.string().max(1500).optional().describe('Melhor comando da versão local, completo'),
};

const NOME = /^[a-z0-9][a-z0-9-]{0,59}$/;

async function linha(env, nome) {
  const r = await env.DB.prepare('SELECT * FROM ritmos WHERE nome = ?').bind(nome).first();
  if (!r) throw new Erro(`Não achei o vídeo de ritmo "${nome}".`, 404);
  return r;
}

const titulo = (o) => `${o.nome_musica.replaceAll('|', ' ')} - ${o.banda}`;
const etapa = (r) => (r.pronto_em ? 'pronto' : 'gerar');

export async function lista(env) {
  const { results } = await env.DB.prepare('SELECT * FROM ritmos').all();
  return results.map((r) => {
    const o = JSON.parse(r.opcoes);
    return { nome: r.nome, tipo: 'ritmo', modo: o.modo, titulo: titulo(o), etapa: etapa(r), atualizado: r.atualizado };
  });
}

export async function detalhe(env, nome) {
  const r = await linha(env, nome);
  const o = JSON.parse(r.opcoes);
  return { nome, tipo: 'ritmo', titulo: titulo(o), etapa: etapa(r), opcoes: o, publicacao: JSON.parse(r.publicacao), motivo: r.motivo, comando: r.comando };
}

export async function recebe(env, d) {
  if (!NOME.test(d.nome)) throw new Erro('O nome só pode ter minúsculas, números e hífens.');
  const t = agora();
  await env.DB.prepare(
    `INSERT INTO ritmos (nome, opcoes, publicacao, motivo, comando, criado, atualizado) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)
     ON CONFLICT (nome) DO UPDATE SET opcoes = ?2, publicacao = ?3, motivo = ?4, comando = ?5, atualizado = ?6, pronto_em = NULL`,
  )
    .bind(d.nome, JSON.stringify(d.opcoes), JSON.stringify(d.publicacao), d.motivo ?? null, d.comando ?? null, t)
    .run();
  return detalhe(env, d.nome);
}

/** Mudanças feitas no painel: opções, textos e a marca de pronto. */
export async function ajusta(env, nome, d) {
  const r = await linha(env, nome);
  const confere = (forma, v) => {
    const x = forma.safeParse(v);
    if (!x.success) throw new Erro(`Valor inválido em ${x.error.issues[0].path.join('.') || 'opções'}.`);
    return JSON.stringify(x.data);
  };
  const o = d.opcoes ? confere(opcoes, d.opcoes) : r.opcoes;
  const p = d.publicacao ? confere(publicacao, d.publicacao) : r.publicacao;
  const pronto = 'pronto' in d ? (d.pronto ? agora() : null) : r.pronto_em;
  await env.DB.prepare('UPDATE ritmos SET opcoes = ?, publicacao = ?, pronto_em = ?, atualizado = ? WHERE nome = ?').bind(o, p, pronto, agora(), nome).run();
}

export async function remove(env, nome) {
  await linha(env, nome);
  await env.DB.prepare('DELETE FROM ritmos WHERE nome = ?').bind(nome).run();
}

