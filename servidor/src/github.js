// Grava os vídeos no repositório e inicia a renderização.
import { Erro, segredo } from './comum.js';

async function chama(env, metodo, rota, corpo) {
  const r = await fetch(`${env.GITHUB_API}/repos/${env.REPOSITORIO}${rota}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${segredo(env, 'GITHUB_TOKEN')}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'tonattoons-estudio',
    },
    body: corpo && JSON.stringify(corpo),
  });
  if (r.ok) return r.status === 204 ? null : r.json();
  const erro = new Erro(
    r.status === 401 || r.status === 403
      ? 'O GitHub recusou o token. Confira a validade e as permissões Contents e Actions.'
      : `O GitHub respondeu ${r.status} em ${rota.split('?')[0]}.`,
    502,
  );
  erro.github = r.status;
  throw erro;
}

/** Um commit só com todos os arquivos. Tenta de novo se a branch andou no meio. */
export async function grava(env, arquivos, mensagem) {
  const tree = Object.entries(arquivos).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content }));
  for (let i = 0; ; i++) {
    const { object } = await chama(env, 'GET', `/git/ref/heads/${env.BRANCH}`);
    const base = await chama(env, 'GET', `/git/commits/${object.sha}`);
    const nova = await chama(env, 'POST', '/git/trees', { base_tree: base.tree.sha, tree });
    if (nova.sha === base.tree.sha) return object.sha;
    const c = await chama(env, 'POST', '/git/commits', { message: mensagem, tree: nova.sha, parents: [object.sha] });
    try {
      await chama(env, 'PATCH', `/git/refs/heads/${env.BRANCH}`, { sha: c.sha, force: false });
      return c.sha;
    } catch (e) {
      if (e.github !== 422 || i >= 2) throw e;
    }
  }
}

export async function le(env, caminho) {
  const rota = caminho.split('/').map(encodeURIComponent).join('/');
  try {
    const r = await chama(env, 'GET', `/contents/${rota}?ref=${encodeURIComponent(env.BRANCH)}`);
    if (Array.isArray(r)) return r.map((x) => (x.type === 'dir' ? x.path + '/' : x.path)).join('\n');
    return new TextDecoder().decode(Uint8Array.from(atob(r.content.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  } catch (e) {
    if (e.github === 404) return null;
    throw e;
  }
}

export const inicia = (env, nome, tarefa) =>
  chama(env, 'POST', '/actions/workflows/montar.yml/dispatches', { ref: env.BRANCH, inputs: { nome, tarefa } });
