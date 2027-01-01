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
    409: 'A voz ainda não está pronta.',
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

const resumida = (v) => ({ id: v.voice_id, nome: v.name, modo: v.mode, estado: v.status, idioma: v.language, genero: v.gender });

export async function vozes(env, publicas, pagina) {
  const q = new URLSearchParams({ type: publicas ? 'public' : 'private', limit: '100' });
  if (pagina) q.set('token', pagina);
  const r = await chama(env, '/v3/models/audio/voices?' + q);
  return { vozes: r.data.map(resumida), proxima: r.has_more ? r.next_token : null };
}

export async function voz(env, id) {
  const r = await chama(env, '/v3/models/audio/voices/' + encodeURIComponent(id));
  return resumida({ voice_id: id, ...(r.data ?? r) });
}
