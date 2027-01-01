// Entrada do servidor: login do MCP, rotas do painel e rotas da montagem.
import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import { env as ambiente } from 'cloudflare:workers';
import { Erro, conferaSenha, corpoDoEnvio, entrega, exigeMontagem, exigeSessao, json, novaSessao, preparaBanco } from './comum.js';
import * as heygen from './heygen.js';
import { autoriza } from './login.js';
import { mcp } from './mcp.js';
import * as ritmos from './ritmos.js';
import * as videos from './videos.js';

const corpo = async (request) => {
  const d = await request.json().catch(() => null);
  if (!d || typeof d !== 'object') throw new Erro('Pedido inválido.');
  return d;
};
const ok = () => json({ ok: true });

// ---------- painel ----------

async function rotasDoPainel(env, request, url) {
  const [, , grupo, nome, acao, item, sub] = url.pathname.split('/').map(decodeURIComponent);
  const rota = `${request.method} ${grupo}${nome ? '/:nome' : ''}${acao ? '/' + acao : ''}${item !== undefined ? '/:item' : ''}${acao === 'falas' && sub ? '/' + sub : sub !== undefined ? '/:sub' : ''}`;

  if (rota === 'POST entrar') {
    await conferaSenha(env, request, (await corpo(request)).senha);
    return json({ sessao: await novaSessao(env) });
  }
  await exigeSessao(env, request);
  const depois = async (f) => {
    await f;
    return json(await videos.detalhe(env, nome));
  };

  switch (rota) {
    case 'GET videos':
      return json([...(await videos.lista(env)), ...(await ritmos.lista(env))].sort((a, b) => b.atualizado - a.atualizado));
    case 'GET videos/:nome':
      return json(await videos.detalhe(env, nome));
    case 'PATCH videos/:nome':
      return depois(videos.ajusta(env, nome, await corpo(request)));
    case 'DELETE videos/:nome':
      await videos.remove(env, nome);
      return ok();
    case 'PATCH videos/:nome/textos': {
      const d = await corpo(request);
      const campos = ['titulo_youtube', 'legenda_youtube', 'legenda_reels_tiktok', 'comentario_fixado'];
      return depois(videos.mudaTextos(env, nome, Object.fromEntries(campos.filter((c) => typeof d[c] === 'string').map((c) => [c, d[c].slice(0, 5000)]))));
    }
    case 'POST videos/:nome/falas/:item/gerar':
      return json(await videos.geraFala(env, nome, item, await corpo(request)));
    case 'PUT videos/:nome/falas/:item': {
      const tipo = request.headers.get('Content-Type') || '';
      if (!/^(audio|video)\/[\w.+-]+/.test(tipo)) throw new Erro('Envie um arquivo de áudio.');
      await videos.recebeFala(env, nome, item, corpoDoEnvio(request), tipo);
      return ok();
    }
    case 'GET videos/:nome/falas/:item/audio': {
      const f = await videos.chaveDaFala(env, nome, item);
      return entrega(env, f.chave, f.tipo);
    }
    case 'POST videos/:nome/narracao':
      return depois(videos.aprovaNarracao(env, nome));
    case 'PUT videos/:nome/musica':
      return depois(videos.recebeMusica(env, nome, corpoDoEnvio(request), url.searchParams.get('arquivo')));
    case 'POST videos/:nome/montar':
      return depois(videos.monta(env, nome));
    case 'POST videos/:nome/aprovar':
      return depois(videos.aprova(env, nome));
    case 'GET videos/:nome/arquivos/:item/:sub':
      return entrega(env, await videos.chaveDoArquivo(env, nome, item, Number(sub)));
    case 'GET ritmos/:nome':
      return json(await ritmos.detalhe(env, nome));
    case 'PATCH ritmos/:nome':
      await ritmos.ajusta(env, nome, await corpo(request));
      return json(await ritmos.detalhe(env, nome));
    case 'DELETE ritmos/:nome':
      await ritmos.remove(env, nome);
      return ok();
    case 'GET vozes': {
      const [salvas, ajustes] = await env.DB.batch([env.DB.prepare('SELECT * FROM vozes ORDER BY nome'), env.DB.prepare('SELECT * FROM ajustes')]);
      const a = Object.fromEntries(ajustes.results.map((x) => [x.chave, x.valor]));
      return json({ salvas: salvas.results, padrao: { musica: a.voz_musica ?? null, coisas: a.voz_coisas ?? null, novela: a.voz_novela ?? null } });
    }
    case 'POST vozes': {
      const d = await corpo(request);
      const v = await heygen.voz(env, String(d.id || '').trim());
      const origem = d.origem === 'heygen' ? 'heygen' : 'minha';
      await env.DB.prepare('INSERT OR REPLACE INTO vozes (id, nome, origem) VALUES (?, ?, ?)').bind(v.id, String(d.nome || v.nome || v.id).slice(0, 80), origem).run();
      return json(v);
    }
    case 'PUT vozes': {
      const d = await corpo(request);
      for (const t of ['musica', 'coisas', 'novela'])
        if (t in d) await env.DB.prepare('INSERT OR REPLACE INTO ajustes (chave, valor) VALUES (?, ?)').bind('voz_' + t, d[t] || null).run();
      return ok();
    }
    case 'DELETE vozes/:nome':
      await env.DB.prepare('DELETE FROM vozes WHERE id = ?').bind(nome).run();
      return ok();
    case 'GET heygen':
      return json(await heygen.vozes(env, url.searchParams.get('publicas') === '1', url.searchParams.get('pagina'), Object.fromEntries(url.searchParams)));
    case 'POST heygen': {
      const v = await heygen.cria(env, await corpo(request));
      await env.DB.prepare('INSERT OR REPLACE INTO vozes (id, nome, origem) VALUES (?, ?, ?)').bind(v.id, v.nome, 'criada').run();
      return json(v);
    }
    case 'GET heygen/:nome':
      if (nome !== 'conta') break;
      return json(await videos.vozesDaConta(env));
    case 'DELETE heygen/:nome':
      await videos.apagaVoz(env, nome);
      return ok();
    case 'GET heygen/:nome/previa': {
      const a = await heygen.previa(env, nome);
      return new Response(a.body, { headers: { 'Content-Type': a.headers.get('Content-Type') || 'audio/mpeg', 'Cache-Control': 'no-store' } });
    }
  }
  throw new Erro('Não encontrado.', 404);
}

// ---------- GitHub Actions ----------

async function rotasDaMontagem(env, request, url) {
  await exigeMontagem(env, request);
  const [, , nome, acao, item] = url.pathname.split('/').map(decodeURIComponent);
  const tarefa = request.headers.get('X-Tarefa');
  switch (`${request.method} ${acao}`) {
    case 'GET pacote':
      return json(await videos.pacote(env, nome, tarefa, url.searchParams.get('url')));
    case 'GET audio':
      return entrega(env, await videos.chaveDaTarefa(env, nome, tarefa, item));
    case 'PUT parte':
      return json({ chave: await videos.recebeParte(env, nome, tarefa, corpoDoEnvio(request)) });
    case 'POST fim':
      await videos.termina(env, nome, tarefa, await corpo(request));
      return ok();
  }
  throw new Erro('Não encontrado.', 404);
}

// ---------- entrada ----------

function comCors(env, request, r) {
  const origem = request.headers.get('Origin');
  if (!origem || !env.PAINEL.split(',').includes(origem)) return r;
  r = new Response(r.body, r);
  r.headers.set('Access-Control-Allow-Origin', origem);
  r.headers.append('Vary', 'Origin');
  return r;
}

const site = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      const r = new Response(null, {
        status: 204,
        headers: { 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' },
      });
      return comCors(env, request, r);
    }
    let r;
    try {
      await preparaBanco(env);
      if (url.pathname.startsWith('/api/')) r = await rotasDoPainel(env, request, url);
      else if (url.pathname.startsWith('/montagem/')) r = await rotasDaMontagem(env, request, url);
      else if (url.pathname === '/authorize') return await autoriza(env, request);
      else r = new Response('Estúdio tonattoons no ar.\n', { status: url.pathname === '/' ? 200 : 404 });
    } catch (e) {
      if (!(e instanceof Erro)) console.error(e);
      r = json({ erro: e instanceof Erro ? e.message : 'Erro inesperado no servidor.' }, e instanceof Erro ? e.codigo : 500);
    }
    return comCors(env, request, r);
  },
};

export default new OAuthProvider({
  apiRoute: '/mcp',
  apiHandler: mcp,
  defaultHandler: site,
  authorizeEndpoint: '/authorize',
  tokenEndpoint: '/oauth/token',
  clientRegistrationEndpoint: '/oauth/register',
  resourceMetadata: { resource: ambiente.ENDERECO + '/mcp' },
  refreshTokenIdleTTL: 90 * 86400, // a conexão só vence depois de 90 dias parada
});
