// Erros, acesso e banco: usado por todas as rotas.
export class Erro extends Error {
  constructor(mensagem, codigo = 400) {
    super(mensagem);
    this.codigo = codigo;
  }
}

export const DIA = 86400;
export const agora = () => Math.floor(Date.now() / 1000);
export const json = (dados, status = 200) => Response.json(dados, { status, headers: { 'Cache-Control': 'no-store' } });

export async function resumo(texto) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Compara sem revelar, pelo tempo de resposta, quantas letras estão certas. */
export async function iguais(a, b) {
  const [x, y] = await Promise.all([resumo(String(a)), resumo(String(b))]);
  let dif = 0;
  for (let i = 0; i < x.length; i++) dif |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return dif === 0;
}

export function segredo(env, nome) {
  if (!env[nome]) throw new Erro(`Falta o segredo ${nome} no Cloudflare.`, 500);
  return env[nome];
}

// ---------- senha e sessão ----------

const LIMITE = 8; // tentativas erradas por endereço a cada 15 minutos

export async function conferaSenha(env, request, senha) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const janela = Math.floor(agora() / 900);
  const linha = await env.DB.prepare('SELECT erros FROM tentativas WHERE ip = ? AND janela = ?').bind(ip, janela).first();
  if (linha?.erros >= LIMITE) throw new Erro('Muitas tentativas. Espere 15 minutos.', 429);
  if (await iguais(senha ?? '', segredo(env, 'PAINEL_SENHA'))) return;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM tentativas WHERE janela < ?').bind(janela),
    env.DB.prepare(
      'INSERT INTO tentativas (ip, janela, erros) VALUES (?, ?, 1) ON CONFLICT (ip, janela) DO UPDATE SET erros = erros + 1',
    ).bind(ip, janela),
  ]);
  throw new Erro('Senha errada.', 401);
}

async function assina(env, texto) {
  const e = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', e.encode('sessao:' + segredo(env, 'PAINEL_SENHA')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const b = await crypto.subtle.sign('HMAC', chave, e.encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** A sessão vale 30 dias. Trocar a senha encerra todas. */
export async function novaSessao(env) {
  const ate = agora() + 30 * DIA;
  return `${ate}.${await assina(env, String(ate))}`;
}

const portador = (request) => (request.headers.get('Authorization') || '').replace(/^Bearer /, '');

export async function exigeSessao(env, request) {
  const [ate, marca] = portador(request).split('.');
  if (!(Number(ate) > agora()) || !(await iguais(marca, await assina(env, ate)))) throw new Erro('Entre de novo.', 401);
}

export async function exigeMontagem(env, request) {
  if (!(await iguais(portador(request), segredo(env, 'MONTAGEM_SEGREDO')))) throw new Erro('Sem acesso.', 401);
}

// ---------- banco ----------

const TABELAS = [
  `CREATE TABLE IF NOT EXISTS videos (
    nome TEXT PRIMARY KEY, tipo TEXT NOT NULL, titulo TEXT NOT NULL, video_json TEXT NOT NULL,
    publicacao TEXT NOT NULL DEFAULT '{}', fontes TEXT NOT NULL DEFAULT '[]',
    voz TEXT, estilo TEXT NOT NULL, volume REAL, volume_fala REAL,
    narracao_ok INTEGER NOT NULL DEFAULT 0,
    musica TEXT NOT NULL DEFAULT 'falta', musica_chave TEXT, musica_nome TEXT, musica_ate INTEGER,
    montagem TEXT, tarefa TEXT, montagem_em INTEGER, montagem_url TEXT, erro TEXT, arquivos TEXT, arquivos_ate INTEGER,
    aprovado_em INTEGER, criado INTEGER NOT NULL, atualizado INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS falas (
    video TEXT NOT NULL, n TEXT NOT NULL, texto TEXT NOT NULL, voz TEXT NOT NULL,
    chave TEXT, tipo TEXT, ate INTEGER, marca TEXT, tomada INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (video, n))`,
  `CREATE TABLE IF NOT EXISTS ritmos (
    nome TEXT PRIMARY KEY, opcoes TEXT NOT NULL, publicacao TEXT NOT NULL, motivo TEXT, comando TEXT,
    pronto_em INTEGER, criado INTEGER NOT NULL, atualizado INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS vozes (id TEXT PRIMARY KEY, nome TEXT NOT NULL, origem TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT)',
  'CREATE TABLE IF NOT EXISTS tentativas (ip TEXT, janela INTEGER, erros INTEGER, PRIMARY KEY (ip, janela))',
];

let pronto;
/** Cria as tabelas na primeira vez que o servidor acorda. */
export function preparaBanco(env) {
  pronto ??= env.DB.batch(TABELAS.map((t) => env.DB.prepare(t))).catch((e) => {
    pronto = undefined;
    throw e;
  });
  return pronto;
}

// ---------- arquivos temporários ----------

export const MAXIMO = 25 * 1024 * 1024;

/** Cada envio ganha um nome novo, porque o KV pode demorar até um minuto para trocar o conteúdo de um nome antigo. */
export async function guarda(env, video, corpo, dias) {
  const chave = `tmp/${video}/${crypto.randomUUID()}`;
  await env.ARQUIVOS.put(chave, corpo, { expirationTtl: dias * DIA });
  return { chave, ate: agora() + dias * DIA };
}

export const apaga = (env, chaves) => Promise.all(chaves.filter(Boolean).map((k) => env.ARQUIVOS.delete(k)));

export async function entrega(env, chave, tipo) {
  const corpo = chave && (await env.ARQUIVOS.get(chave, 'stream'));
  if (!corpo) throw new Erro('Este arquivo já saiu do ar.', 404);
  return new Response(corpo, { headers: { 'Content-Type': tipo || 'application/octet-stream', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}

/** Recebe um envio, conferindo o tamanho antes. */
export function corpoDoEnvio(request) {
  const tamanho = Number(request.headers.get('Content-Length'));
  if (!request.body || !tamanho) throw new Erro('O arquivo chegou vazio.');
  if (tamanho > MAXIMO) throw new Erro('O arquivo passa de 25 MB. Converta para MP3.', 413);
  return request.body;
}
