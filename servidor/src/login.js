// Página que o Claude ou o ChatGPT abre para você autorizar a conexão, com a senha do painel.
import { Erro, conferaSenha } from './comum.js';

const seguro = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const pagina = (cliente, destino, erro) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>Conectar ao estúdio</title>
<style>:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;padding:20px;background:light-dark(#fff4e6,#1d1730);color:light-dark(#2a1d4a,#f7efff)}
main{width:100%;max-width:380px}h1{font-size:28px;line-height:1.1;margin:0 0 12px}label{display:block;margin:20px 0 6px;font-weight:600}
input,button{width:100%;min-height:48px;font:inherit;border-radius:10px;padding:0 14px;border:2px solid currentColor}input{background:transparent;color:inherit}
button{margin-top:14px;background:#ff5a3c;border-color:#ff5a3c;color:#2a0d05;font-weight:700}.erro{color:light-dark(#b3201a,#ff9c8f);font-weight:600}</style>
<main><h1>Conectar ao estúdio</h1><p><b>${seguro(cliente)}</b> quer enviar vídeos ao seu painel e gravar no seu repositório. Depois de entrar, você volta para <b>${seguro(destino)}</b>.</p>
<p>Só continue se foi você que pediu essa conexão agora.</p>${erro ? `<p class="erro" role="alert">${seguro(erro)}</p>` : ''}
<form method="post"><label for="senha">Senha do painel</label><input id="senha" name="senha" type="password" autocomplete="current-password" required autofocus><button>Autorizar</button></form></main></html>`;

export async function autoriza(env, request) {
  const mostra = (html, status) =>
    new Response(html, {
      status,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'", 'Referrer-Policy': 'no-referrer' },
    });
  if (request.method !== 'GET' && request.method !== 'POST') throw new Erro('Método inválido.', 405);
  let pedido, cliente;
  try {
    pedido = await env.OAUTH_PROVIDER.parseAuthRequest(new Request(request.url));
    cliente = await env.OAUTH_PROVIDER.lookupClient(pedido.clientId);
  } catch {
    throw new Erro('Pedido de conexão inválido. Comece de novo pelo Claude ou pelo ChatGPT.');
  }
  if (!cliente) throw new Erro('Conexão desconhecida. Comece de novo pelo Claude ou pelo ChatGPT.');
  const nome = cliente.clientName || 'Um aplicativo';
  const destino = new URL(pedido.redirectUri).host;
  if (request.method === 'GET') return mostra(pagina(nome, destino), 200);

  try {
    await conferaSenha(env, request, (await request.formData()).get('senha'));
  } catch (e) {
    if (e instanceof Erro && e.codigo < 500) return mostra(pagina(nome, destino, e.message), e.codigo);
    throw e;
  }
  const { redirectTo } = await env.OAUTH_PROVIDER.completeAuthorization({ request: pedido, userId: 'dono', metadata: { cliente: nome }, scope: pedido.scope, props: { dono: true } });
  return Response.redirect(redirectTo, 302);
}
