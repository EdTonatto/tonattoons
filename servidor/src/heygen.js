// Fala com a API de voz do HeyGen. As regras são as mesmas do narracao/gerar_voz.py.
import { Erro, segredo } from './comum.js';

const FAIXAS = {
  velocidade: ['speed', 0.75, 1.25],
  expressividade: ['expressiveness_boost', 0, 1],
  tom: ['pitch_shift', -4, 4],
  variacao_tom: ['pitch_variance', 0.5, 2],
  semente: ['seed', 0, 4294967295],
};
export const ESTILOS = {
  marcas: null,
  contido: ['', 0.5],
  solto: ['', 1],
  entusiasmo: ['[enthusiastic] ', null],
  sorriso: ['[speaking through a smile] ', null],
};

export const limpo = (s) => s.replace(/\[[^\]]*\]|<[^>]*>|\*/g, '').split(/\s+/).filter(Boolean).join(' ');

/** Transforma a direção de uma fala no corpo que a API espera. */
export function pedido(voz, vozId, estilo, tomada = 0, idioma = 'pt') {
  voz = { ...voz };
  const e = ESTILOS[estilo];
  if (e) {
    voz.texto = e[0] + limpo(voz.texto);
    voz.expressividade = e[1];
  }
  const texto = voz.texto.trim();
  if (!texto || texto.length > 10000) throw new Erro('O texto da fala precisa ter de 1 a 10.000 letras.');
  if (/\]\s*\[/.test(texto)) throw new Erro('Há duas marcas de emoção coladas: ' + texto);
  const corpo = { model: 'heygen-voice-1', voice_id: vozId, text: texto, language: idioma, seed: 7 };
  for (const [campo, [nome, menor, maior]] of Object.entries(FAIXAS)) {
    const v = voz[campo];
    if (v === undefined || v === null) continue;
    if (!(v >= menor && v <= maior)) throw new Erro(`${campo} deve ficar entre ${menor} e ${maior}.`);
    corpo[nome] = v;
  }
  corpo.seed = (corpo.seed + tomada * 101) % 4294967296; // cada nova tentativa sai diferente
  return corpo;
}

async function chama(env, rota, corpo) {
  const r = await fetch(env.HEYGEN_API + rota, {
    method: corpo ? 'POST' : 'GET',
    headers: { 'x-api-key': segredo(env, 'HEYGEN_API_KEY'), 'Content-Type': 'application/json' },
    body: corpo && JSON.stringify(corpo),
  });
  if (r.ok) return r.json();
  const e = (await r.json().catch(() => null))?.error;
  const dica = {
    401: 'O HeyGen recusou a chave.',
    402: 'Sem saldo na API do HeyGen. Ele é separado do plano do site.',
    404: 'O HeyGen não achou essa voz nesta conta.',
    409: `A voz ainda não está pronta. O HeyGen disse: ${String(e?.message || e?.code || 'sem detalhes').slice(0, 200)}`,
    429: 'O HeyGen está ocupado. Tente de novo em instantes.',
  }[r.status];
  throw new Erro(dica || `O HeyGen respondeu ${r.status}: ${String(e?.message || 'sem detalhes').slice(0, 200)}`, 502);
}

export async function fala(env, corpo) {
  const r = await chama(env, '/v3/models/audio/tts', corpo);
  const audio = await fetch(r.data.audio_url); // sem a chave: o áudio fica em outro endereço
  if (!audio.ok) throw new Erro('O HeyGen gerou a fala, mas o download falhou.', 502);
  return audio;
}

const resumida = (v) => ({ id: v.voice_id, nome: v.name, modo: v.mode, estado: v.status, idioma: v.language, genero: v.gender, idade: v.age, descricao: v.description,
  amostra: Boolean(v.preview_audio_url), falha: v.failure_reason });

const IDADES = ['young', 'middle_aged', 'old'];
const GENEROS = ['male', 'female'];

/** Os filtros de idioma, gênero e idade só valem para as vozes prontas do HeyGen. */
export async function vozes(env, publicas, pagina, { busca, idioma, genero, idade } = {}) {
  const q = new URLSearchParams({ type: publicas ? 'public' : 'private', limit: '100' });
  if (pagina) q.set('token', pagina);
  if (busca) q.set('query', String(busca).slice(0, 256));
  if (publicas && ['pt', 'en'].includes(idioma)) q.set('language', idioma);
  if (publicas && GENEROS.includes(genero)) q.set('gender', genero);
  if (publicas && IDADES.includes(idade)) q.set('age', idade);
  const r = await chama(env, '/v3/models/audio/voices?' + q);
  return { vozes: r.data.map(resumida), proxima: r.has_more ? r.next_token : null };
}

const detalhes = async (env, id) => {
  const r = await chama(env, '/v3/models/audio/voices/' + encodeURIComponent(id));
  return { voice_id: id, ...(r.data ?? r) };
};
export const voz = async (env, id) => resumida(await detalhes(env, id));

/** Cria uma voz a partir de uma descrição. Ela fica PENDING por um tempo antes de poder ser usada. */
export async function cria(env, { nome, idioma, descricao }) {
  nome = String(nome || '').trim().slice(0, 64);
  descricao = String(descricao || '').trim();
  if (!nome) throw new Erro('Dê um nome à voz.');
  if (descricao.length < 20 || descricao.length > 500) throw new Erro('A descrição precisa ter de 20 a 500 letras.');
  if (!['pt', 'en'].includes(idioma)) throw new Erro('O idioma precisa ser "pt" ou "en".');
  const r = await chama(env, '/v3/models/audio/voices', { mode: 'design', name: nome, language: idioma, description: descricao });
  return { id: r.data.voice_id, nome };
}

/** Apaga a voz da conta do HeyGen. Não tem volta. Uma que já não existe conta como apagada. */
export async function apagaVoz(env, id) {
  const r = await fetch(env.HEYGEN_API + '/v3/models/audio/voices/' + encodeURIComponent(id), {
    method: 'DELETE',
    headers: { 'x-api-key': segredo(env, 'HEYGEN_API_KEY') },
  });
  if (!r.ok && r.status !== 404) throw new Erro(`O HeyGen não apagou a voz (${r.status}).`, 502);
}

/** A amostra de uma voz, baixada pelo servidor porque o painel não carrega áudio de fora. */
export async function previa(env, id) {
  const v = await detalhes(env, id);
  if (v.status === 'FAILED') throw new Erro('O HeyGen não conseguiu criar essa voz.', 409);
  if (!v.preview_audio_url) throw new Erro(`O HeyGen ainda não gerou a amostra (estado: ${v.status || 'não informado'}).`, 409);
  const audio = await fetch(v.preview_audio_url);
  if (!audio.ok) throw new Erro('Não consegui baixar a amostra.', 502);
  return audio;
}
