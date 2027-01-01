// O caminho de um vídeo: roteiro, narração, música, montagem, revisão e publicação.
import { Erro, agora, apaga, guarda, resumo } from './comum.js';
import * as github from './github.js';
import * as heygen from './heygen.js';

const TIPOS = { musica: { estilo: 'contido', volume: 28, volume_fala: 20 }, coisas: { estilo: 'marcas', volume: null, volume_fala: null }, novela: { estilo: 'marcas', volume: null, volume_fala: null } };
const IDIOMA_PADRAO = { musica: 'pt', coisas: 'pt', novela: 'en' };
const idiomaDe = (v) => JSON.parse(v.video_json).idioma ?? IDIOMA_PADRAO[v.tipo];

/** Aceita "en", "en-US", "pt", "pt-BR"... e devolve o código de duas letras. */
function confereIdioma(x) {
  const i = String(x).toLowerCase().split(/[-_]/)[0];
  if (i !== 'pt' && i !== 'en') throw new Erro('O idioma precisa ser "pt" ou "en".');
  return i;
}
const PRAZO = { narracao: 7, musica: 3, video: 7 }; // dias
const TEMPO_LIMITE = 100 * 60; // uma montagem sem resposta depois disso parou

const linhaVideo = async (env, nome) => {
  const v = await env.DB.prepare('SELECT * FROM videos WHERE nome = ?').bind(nome).first();
  if (!v) throw new Erro(`Não achei o vídeo "${nome}".`, 404);
  return v;
};
const linhasFalas = async (env, nome) => (await env.DB.prepare('SELECT * FROM falas WHERE video = ? ORDER BY n').bind(nome).all()).results;

/** Muda campos do vídeo. Os nomes vêm sempre do código, nunca do pedido. */
export const muda = (env, nome, campos) => {
  const k = Object.keys(campos);
  return env.DB.prepare(`UPDATE videos SET ${k.map((c) => c + ' = ?').join(', ')}, atualizado = ? WHERE nome = ?`)
    .bind(...k.map((c) => campos[c] ?? null), agora(), nome)
    .run();
};

const viva = (f) => Boolean(f.chave && f.ate > agora());
const montando = (v) => v.montagem === 'rodando' && v.montagem_em > agora() - TEMPO_LIMITE;
const musicaPronta = (v) => v.tipo !== 'musica' || v.musica === 'sem' || (v.musica === 'enviada' && v.musica_ate > agora());

export function etapa(v) {
  if (v.aprovado_em) return 'pronto';
  if (montando(v)) return 'montando';
  if (v.montagem === 'rodando' || v.montagem === 'erro') return 'erro';
  if (v.montagem === 'feita') return 'revisao';
  if (!v.narracao_ok) return 'narracao';
  if (!musicaPronta(v)) return 'musica';
  return 'montar';
}

// ---------- leitura ----------

export async function lista(env) {
  const { results } = await env.DB.prepare('SELECT * FROM videos ORDER BY atualizado DESC').all();
  return results.map((v) => ({ nome: v.nome, tipo: v.tipo, titulo: v.titulo, etapa: etapa(v), atualizado: v.atualizado }));
}

export async function detalhe(env, nome) {
  const [v, falas] = await Promise.all([linhaVideo(env, nome), linhasFalas(env, nome)]);
  const atual = v.arquivos_ate > agora();
  return {
    nome: v.nome,
    tipo: v.tipo,
    titulo: v.titulo,
    etapa: etapa(v),
    publicacao: JSON.parse(v.publicacao),
    fontes: JSON.parse(v.fontes),
    voz: v.voz ?? (await vozPadrao(env, v.tipo)),
    elenco: Object.entries(JSON.parse(v.video_json).elenco ?? {}).map(([id, p]) => ({ id, nome: p.nome, descricao: p.descricao ?? '', genero: p.genero ?? '', idade: p.idade ?? '', narrador: Boolean(p.narrador), voz: JSON.parse(v.video_json).vozes?.[id] ?? null })),
    idioma: idiomaDe(v),
    estilo: v.estilo,
    volume: v.volume,
    volume_fala: v.volume_fala,
    narracao_ok: Boolean(v.narracao_ok),
    musica: v.musica === 'enviada' && v.musica_ate <= agora() ? 'vencida' : v.musica,
    musica_nome: v.musica_nome,
    montagem_url: v.montagem_url,
    erro: v.montagem === 'rodando' && !montando(v) ? 'A montagem passou do tempo e não respondeu.' : v.erro,
    arquivos: atual ? JSON.parse(v.arquivos || '[]').map(({ chaves, ...a }) => ({ ...a, partes: chaves.length })) : [],
    arquivos_ate: atual ? v.arquivos_ate : null,
    falas: falas.map((f) => ({ n: f.n, quem: JSON.parse(f.voz).quem ?? null, texto: f.texto, audio: viva(f) ? f.chave.split('/').pop() : null, ate: f.ate })),
  };
}

// ---------- entrada pelo MCP ----------

const NOME = /^[a-z0-9][a-z0-9-]{0,59}$/;

function confereRoteiro(texto) {
  let r;
  try {
    r = JSON.parse(texto);
  } catch (e) {
    throw new Erro(`roteiro.json tem um erro de escrita: ${e.message}`);
  }
  if (!Array.isArray(r.cenas) || !r.cenas.length || r.cenas.length > 60) throw new Erro('roteiro.json precisa ter de 1 a 60 cenas.');
  if (!r.titulo) throw new Erro('roteiro.json precisa ter "titulo".');
  const elenco = r.elenco ?? {};
  if (typeof elenco !== 'object' || Array.isArray(elenco) || Object.keys(elenco).length > 8) throw new Erro('"elenco" precisa ser um objeto com até 8 personagens.');
  for (const [id, p] of Object.entries(elenco))
    if (!/^[a-z][a-z0-9_]{0,23}$/.test(id) || typeof p?.nome !== 'string' || !p.nome.trim()) throw new Erro(`Personagem "${id}": use um id em minúsculas e preencha "nome".`);
  const vistos = new Set();
  for (const c of r.cenas) {
    if (c.quem !== undefined && !Object.hasOwn(elenco, c.quem)) throw new Erro(`Cena ${c.n}: "${c.quem}" não está no elenco.`);
    if (!/^\d\d$/.test(c.n) || vistos.has(c.n)) throw new Erro(`Número de cena inválido ou repetido: ${c.n}. Use "01", "02"...`);
    vistos.add(c.n);
    if (typeof c.fala !== 'string' || !c.fala.trim()) throw new Erro(`Cena ${c.n}: falta a fala.`);
    if (!c.cenario || !(c.dur > 0) || !Array.isArray(c.cam) || !Array.isArray(c.olha)) throw new Erro(`Cena ${c.n}: faltam cenario, dur, cam ou olha.`);
    c.voz ??= { texto: c.fala.replaceAll('*', '') };
    if (heygen.limpo(c.voz.texto) !== heygen.limpo(c.fala)) throw new Erro(`Cena ${c.n}: o texto da voz não bate com o da fala.`);
    heygen.pedido(c.voz, 'teste', 'marcas'); // acusa agora o que o HeyGen recusaria depois
  }
  return r;
}

export async function recebe(env, { tipo, nome, idioma, arquivos, publicacao, fontes, vozes }) {
  if (!TIPOS[tipo]) throw new Erro('O tipo precisa ser "musica", "coisas" ou "novela".');
  if (!NOME.test(nome)) throw new Erro('O nome só pode ter minúsculas, números e hífens.');
  const antes = await env.DB.prepare('SELECT * FROM videos WHERE nome = ?').bind(nome).first();
  if (antes && antes.tipo !== tipo) throw new Erro('Já existe um vídeo com esse nome em outro canal.');
  if (antes && montando(antes)) throw new Erro('Este vídeo está sendo montado. Espere terminar para enviar de novo.', 409);

  const pasta = `videos/${tipo}/${nome}/`;
  let roteiro = arquivos?.['roteiro.json'];
  let config = arquivos?.['video.json'];
  if (!arquivos) {
    [roteiro, config] = await Promise.all([github.le(env, pasta + 'roteiro.json'), github.le(env, pasta + 'video.json')]);
    if (!roteiro || !config) throw new Erro(`Não achei ${pasta} no repositório. Envie os arquivos ou faça o push antes.`);
  }
  const r = confereRoteiro(roteiro);
  let c;
  try {
    c = JSON.parse(config);
  } catch (e) {
    throw new Erro(`video.json tem um erro de escrita: ${e.message}`);
  }
  // o idioma fica no video.json guardado, que a montagem recebe de volta para alinhar a legenda
  const anterior = antes ? idiomaDe(antes) : null;
  c.idioma = confereIdioma(idioma ?? r.idioma ?? c.idioma ?? anterior ?? IDIOMA_PADRAO[tipo]);
  const trocouIdioma = Boolean(antes) && anterior !== c.idioma;
  const elenco = tipo === 'novela' ? (r.elenco ?? {}) : {};
  if (vozes && Object.keys(vozes).some((q) => !Object.hasOwn(elenco, q))) throw new Erro('"vozes" só aceita personagens do elenco do roteiro.');
  if (arquivos) {
    if (!/export\s+const\s+cenarios/.test(arquivos['cenas.js'])) throw new Erro('cenas.js precisa ter "export const cenarios".');
    if (!/export\s+function\s+capa/.test(arquivos['cenas.js'])) throw new Erro('cenas.js precisa ter "export function capa".');
    const gravar = { ...arquivos, 'video.json': JSON.stringify(c, null, 2) + '\n' };
    await github.grava(env, Object.fromEntries(Object.entries(gravar).map(([a, t]) => [pasta + a, t])), `${antes ? 'Atualiza' : 'Adiciona'} o vídeo ${nome}`);
  }
  // elenco e vozes ficam só no banco: os IDs não vão para o repositório público
  const salvas = { ...(antes ? JSON.parse(antes.video_json).vozes : {}), ...(await registraVozes(env, vozes)) };
  c.elenco = elenco;
  c.vozes = Object.fromEntries(Object.entries(salvas).filter(([q, id]) => id && Object.hasOwn(elenco, q)));

  const m = Object.values(c.versoes || {}).find((x) => x.musica) || {};
  const p = TIPOS[tipo];
  const velhas = Object.fromEntries((antes ? await linhasFalas(env, nome) : []).map((f) => [f.n, f]));
  for (const x of r.cenas) if (x.quem && tipo === 'novela') x.voz = { ...x.voz, quem: x.quem };
  const mudou = !antes || trocouIdioma || r.cenas.length !== Object.keys(velhas).length || r.cenas.some((x) => velhas[x.n]?.texto !== x.fala || velhas[x.n]?.voz !== JSON.stringify(x.voz));
  const t = agora();
  const sql = [
    env.DB.prepare(
      `INSERT INTO videos (nome, tipo, titulo, video_json, publicacao, fontes, estilo, volume, volume_fala, criado, atualizado)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)
       ON CONFLICT (nome) DO UPDATE SET titulo = ?3, video_json = ?4, publicacao = ?5, fontes = ?6, atualizado = ?10,
       montagem = NULL, erro = NULL, aprovado_em = NULL${mudou ? ', narracao_ok = 0' : ''}`,
    ).bind(
      nome, tipo, r.titulo, JSON.stringify(c),
      JSON.stringify(publicacao ?? JSON.parse(antes?.publicacao ?? '{}')),
      JSON.stringify(fontes ?? JSON.parse(antes?.fontes ?? '[]')),
      p.estilo, m.volume_fala != null ? m.volume : p.volume, m.volume_fala ?? p.volume_fala, t,
    ),
    env.DB.prepare('DELETE FROM falas WHERE video = ?').bind(nome),
  ];
  for (const x of r.cenas) {
    const voz = JSON.stringify(x.voz);
    // fala igual mantém o áudio já pago; em outro idioma, o áudio gerado não serve (gravação própria fica)
    const igual = velhas[x.n]?.texto === x.fala && velhas[x.n]?.voz === voz && !(trocouIdioma && velhas[x.n].marca);
    const f = igual ? velhas[x.n] : {};
    sql.push(
      env.DB.prepare('INSERT INTO falas (video, n, texto, voz, chave, tipo, ate, marca, tomada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(
        nome, x.n, x.fala, voz, f.chave ?? null, f.tipo ?? null, f.ate ?? null, f.marca ?? null, f.tomada ?? 0,
      ),
    );
  }
  await env.DB.batch(sql);
  return detalhe(env, nome);
}

export async function mudaTextos(env, nome, publicacao) {
  const v = await linhaVideo(env, nome);
  await muda(env, nome, { publicacao: JSON.stringify({ ...JSON.parse(v.publicacao), ...publicacao }) });
}

// ---------- voz ----------

/** Onde cada voz está escolhida: padrão de canal, narração ou personagem. */
async function usoDasVozes(env) {
  const usos = {};
  const marca = (id, onde) => id && (usos[id] ??= []).push(onde);
  const [ajustes, videos] = await Promise.all([
    env.DB.prepare('SELECT * FROM ajustes').all(),
    env.DB.prepare('SELECT * FROM videos').all(),
  ]);
  for (const a of ajustes.results) if (a.chave.startsWith('voz_')) marca(a.valor, 'voz padrão do canal ' + a.chave.slice(4));
  for (const v of videos.results) {
    marca(v.voz, v.titulo);
    for (const id of Object.values(JSON.parse(v.video_json).vozes ?? {})) marca(id, v.titulo);
  }
  return usos;
}

/** As vozes da conta, dizendo quais estão em uso e quais foram criadas por descrição. */
export async function vozesDaConta(env) {
  const todas = [];
  let pagina = '';
  for (let i = 0; i < 20; i++) {
    const r = await heygen.vozes(env, false, pagina);
    todas.push(...r.vozes);
    if (!(pagina = r.proxima)) break;
  }
  const usos = await usoDasVozes(env);
  const criadas = new Set((await env.DB.prepare("SELECT id FROM vozes WHERE origem = 'criada'").all()).results.map((x) => x.id));
  return todas.map((v) => ({ ...v, criada: v.modo === 'design' || criadas.has(v.id), usos: [...new Set(usos[v.id] ?? [])] }));
}

export async function apagaVoz(env, id) {
  const onde = (await usoDasVozes(env))[id];
  if (onde) throw new Erro('Essa voz está em uso em: ' + [...new Set(onde)].join(', ') + '. Troque a voz lá antes de apagar.', 409);
  await heygen.apagaVoz(env, id);
  await env.DB.prepare('DELETE FROM vozes WHERE id = ?').bind(id).run();
}

/** Confere os IDs no HeyGen e guarda na lista de vozes salvas, para aparecerem no painel. */
async function registraVozes(env, vozes) {
  const r = {};
  for (const [quem, id] of Object.entries(vozes ?? {})) {
    r[quem] = id ? String(id).trim() : null;
    if (!r[quem] || (await env.DB.prepare('SELECT id FROM vozes WHERE id = ?').bind(r[quem]).first())) continue;
    const v = await heygen.voz(env, r[quem]);
    await env.DB.prepare('INSERT OR REPLACE INTO vozes (id, nome, origem) VALUES (?, ?, ?)').bind(r[quem], String(v.nome || r[quem]).slice(0, 80), 'heygen').run();
  }
  return r;
}

export const vozPadrao = async (env, tipo) => (await env.DB.prepare('SELECT valor FROM ajustes WHERE chave = ?').bind('voz_' + tipo).first())?.valor ?? null;

export async function ajusta(env, nome, d) {
  const v = await linhaVideo(env, nome);
  const campos = {};
  if ('voz' in d) campos.voz = d.voz ? String(d.voz).trim() : null;
  if ('estilo' in d) {
    if (!(d.estilo in heygen.ESTILOS)) throw new Erro('Jeito de falar desconhecido.');
    campos.estilo = d.estilo;
  }
  for (const c of ['volume', 'volume_fala'])
    if (c in d) {
      if (!(d[c] >= 1 && d[c] <= 100)) throw new Erro('O volume vai de 1 a 100.');
      campos[c] = d[c];
    }
  let descartadas = [];
  if ('vozes' in d) {
    const atual = JSON.parse(v.video_json);
    const novas = { ...atual.vozes };
    for (const [quem, id] of Object.entries(d.vozes ?? {})) {
      if (!Object.hasOwn(atual.elenco ?? {}, quem)) throw new Erro('Personagem desconhecido.');
      if (id) novas[quem] = String(id).trim();
      else delete novas[quem];
    }
    v.video_json = JSON.stringify({ ...atual, vozes: novas });
    campos.video_json = v.video_json;
  }
  if ('idioma' in d) {
    const idioma = confereIdioma(d.idioma);
    if (idioma !== idiomaDe(v)) {
      if (montando(v)) throw new Erro('Espere a montagem terminar.', 409);
      descartadas = (await linhasFalas(env, nome)).filter((f) => f.marca && f.chave);
      await env.DB.prepare('UPDATE falas SET chave = NULL, tipo = NULL, ate = NULL, marca = NULL WHERE video = ? AND marca IS NOT NULL').bind(nome).run();
      Object.assign(campos, { video_json: JSON.stringify({ ...JSON.parse(v.video_json), idioma }), narracao_ok: 0, montagem: null, aprovado_em: null });
    }
  }
  if (d.musica === 'sem' || d.musica === 'falta') {
    if (montando(v)) throw new Erro('Espere a montagem terminar.', 409);
    await apaga(env, [v.musica_chave]);
    Object.assign(campos, { montagem: null, aprovado_em: null, musica: d.musica, musica_chave: null, musica_nome: null, musica_ate: null });
  }
  if (Object.keys(campos).length) await muda(env, nome, campos);
  await apaga(env, descartadas.map((f) => f.chave));
  if (d.musica === 'sem') await montaSePuder(env, nome);
}

async function trocaAudio(env, nome, n, corpo, tipo, marca, tomada) {
  const f = await env.DB.prepare('SELECT chave FROM falas WHERE video = ? AND n = ?').bind(nome, n).first();
  if (!f) throw new Erro(`Não existe a fala ${n}.`, 404);
  const novo = await guarda(env, nome, corpo, PRAZO.narracao);
  await env.DB.batch([
    env.DB.prepare('UPDATE falas SET chave = ?, ate = ?, tipo = ?, marca = ?, tomada = ? WHERE video = ? AND n = ?').bind(novo.chave, novo.ate, tipo, marca, tomada, nome, n),
    env.DB.prepare('UPDATE videos SET narracao_ok = 0, montagem = NULL, aprovado_em = NULL, atualizado = ? WHERE nome = ?').bind(agora(), nome),
  ]);
  await apaga(env, [f.chave]);
}

/** Gera uma fala. Sem mudança, devolve a que já existe e não cobra de novo. */
export async function geraFala(env, nome, n, { outra } = {}) {
  const v = await linhaVideo(env, nome);
  if (montando(v)) throw new Erro('Espere a montagem terminar.', 409);
  const f = await env.DB.prepare('SELECT * FROM falas WHERE video = ? AND n = ?').bind(nome, n).first();
  if (!f) throw new Erro(`Não existe a fala ${n}.`, 404);
  const direcao = JSON.parse(f.voz);
  const { elenco = {}, vozes = {} } = JSON.parse(v.video_json);
  const quem = direcao.quem;
  // quem narra usa a voz do vídeo; os outros personagens precisam da própria
  const voz = quem && !elenco[quem]?.narrador ? vozes[quem] : v.voz || (await vozPadrao(env, v.tipo));
  if (!voz) throw new Erro(quem && !elenco[quem]?.narrador ? `Escolha a voz de ${elenco[quem]?.nome ?? quem} antes de gerar.` : 'Escolha uma voz antes de gerar.');
  const tomada = f.tomada + (outra ? 1 : 0);
  const corpo = heygen.pedido(direcao, voz, v.estilo, tomada, idiomaDe(v));
  const marca = await resumo(JSON.stringify(corpo));
  if (viva(f) && f.marca === marca) return { gerada: false };
  const audio = await heygen.fala(env, corpo);
  await trocaAudio(env, nome, n, audio.body, audio.headers.get('Content-Type') || 'audio/wav', marca, tomada);
  return { gerada: true };
}

export async function recebeFala(env, nome, n, corpo, tipo) {
  if (montando(await linhaVideo(env, nome))) throw new Erro('Espere a montagem terminar.', 409);
  await trocaAudio(env, nome, n, corpo, tipo, null, 0);
}

export async function aprovaNarracao(env, nome) {
  const falas = await linhasFalas(env, nome);
  const faltam = falas.filter((f) => !viva(f)).map((f) => f.n);
  if (!falas.length || faltam.length) throw new Erro('Faltam as falas: ' + faltam.join(', '));
  await muda(env, nome, { narracao_ok: 1 });
  await montaSePuder(env, nome);
}

// ---------- música ----------

const EXTENSAO = /\.(mp3|m4a|wav|ogg|opus|flac|aac|mp4)$/i;

export async function recebeMusica(env, nome, corpo, arquivo) {
  const v = await linhaVideo(env, nome);
  if (v.tipo !== 'musica') throw new Erro('Este canal usa só a trilha original.');
  if (montando(v)) throw new Erro('Espere a montagem terminar.', 409);
  if (!EXTENSAO.test(arquivo || '')) throw new Erro('Use MP3, M4A, WAV, OGG, FLAC ou MP4.');
  const novo = await guarda(env, nome, corpo, PRAZO.musica);
  await muda(env, nome, { montagem: null, aprovado_em: null, musica: 'enviada', musica_chave: novo.chave, musica_ate: novo.ate, musica_nome: arquivo.slice(-120) });
  await apaga(env, [v.musica_chave]);
  await montaSePuder(env, nome);
}

// ---------- montagem ----------

/** Começa sozinha quando a narração está aprovada e a música, resolvida. */
async function montaSePuder(env, nome) {
  if (etapa(await linhaVideo(env, nome)) === 'montar') await monta(env, nome);
}

export async function monta(env, nome) {
  const [v, falas] = await Promise.all([linhaVideo(env, nome), linhasFalas(env, nome)]);
  if (montando(v)) throw new Erro('Este vídeo já está sendo montado.', 409);
  if (!v.narracao_ok) throw new Erro('Aprove a narração antes.');
  const folga = agora() + 2 * 3600;
  if (falas.some((f) => !f.chave || f.ate < folga)) {
    await muda(env, nome, { narracao_ok: 0, montagem: null, aprovado_em: null });
    throw new Erro('A narração já saiu do ar. Gere ou envie de novo.');
  }
  if (!musicaPronta(v) || (v.musica === 'enviada' && v.musica_ate < folga)) {
    await muda(env, nome, { musica: 'falta', montagem: null, aprovado_em: null });
    throw new Erro('Envie a música de novo ou marque "sem música".');
  }
  const tarefa = crypto.randomUUID();
  await muda(env, nome, { montagem: 'rodando', tarefa, montagem_em: agora(), montagem_url: null, erro: null, aprovado_em: null });
  try {
    await github.inicia(env, nome, tarefa);
  } catch (e) {
    await muda(env, nome, { montagem: 'erro', erro: e.message });
    throw e;
  }
}

async function daTarefa(env, nome, tarefa) {
  const v = await linhaVideo(env, nome);
  if (!tarefa || v.tarefa !== tarefa || v.montagem !== 'rodando') throw new Erro('Esta montagem foi substituída por outra.', 409);
  return v;
}

/** O que o GitHub Actions precisa para montar. */
export async function pacote(env, nome, tarefa, url) {
  const v = await daTarefa(env, nome, tarefa);
  await muda(env, nome, { montagem_url: /^https:\/\/github\.com\//.test(url || '') ? url : null });
  const c = JSON.parse(v.video_json);
  const comMusica = v.tipo === 'musica' && v.musica === 'enviada';
  const base = Object.values(c.versoes || {}).find((x) => x.musica) || {};
  const ext = comMusica ? v.musica_nome.match(EXTENSAO)[1].toLowerCase() : null;
  const musica = { ...base, musica: `${nome}.${ext}`, volume: v.volume, volume_fala: v.volume_fala };
  return {
    tipo: v.tipo,
    video: { ...c, versoes: comMusica ? { com_musica: musica, segura: {} } : { final: {} } },
    musica: comMusica ? musica.musica : null,
    falas: (await linhasFalas(env, nome)).map((f) => ({ n: f.n, tipo: f.tipo })),
  };
}

export async function chaveDaTarefa(env, nome, tarefa, qual) {
  const v = await daTarefa(env, nome, tarefa);
  if (qual === 'musica') return v.musica_chave;
  return (await env.DB.prepare('SELECT chave FROM falas WHERE video = ? AND n = ?').bind(nome, qual).first())?.chave;
}

export async function recebeParte(env, nome, tarefa, corpo) {
  await daTarefa(env, nome, tarefa);
  return (await guarda(env, nome, corpo, PRAZO.video)).chave;
}

export async function termina(env, nome, tarefa, { arquivos, erro }) {
  const v = await daTarefa(env, nome, tarefa);
  if (erro) return muda(env, nome, { montagem: 'erro', erro: String(erro).slice(0, 600) });
  const certos = (arquivos || []).filter((a) => /^[\w-]+\.(mp4|png)$/.test(a.nome) && a.chaves?.length && a.chaves.every((k) => k.startsWith(`tmp/${nome}/`)));
  if (!certos.some((a) => a.nome.endsWith('.mp4'))) throw new Erro('A montagem não trouxe nenhum vídeo.');
  const antigos = JSON.parse(v.arquivos || '[]').flatMap((a) => a.chaves);
  await muda(env, nome, { montagem: 'feita', erro: null, arquivos: JSON.stringify(certos), arquivos_ate: agora() + PRAZO.video * 86400 });
  await apaga(env, antigos);
}

export async function chaveDoArquivo(env, nome, arquivo, parte) {
  const v = await linhaVideo(env, nome);
  return JSON.parse(v.arquivos || '[]').find((a) => a.nome === arquivo)?.chaves[parte];
}

export const chaveDaFala = async (env, nome, n) => {
  const f = await env.DB.prepare('SELECT chave, tipo FROM falas WHERE video = ? AND n = ?').bind(nome, n).first();
  return f ?? {};
};

/** Aprovado: a música do artista sai na hora. Narração e vídeo ficam até o prazo, para baixar. */
export async function aprova(env, nome) {
  const v = await linhaVideo(env, nome);
  if (etapa(v) !== 'revisao') throw new Erro('Este vídeo ainda não está em revisão.');
  await muda(env, nome, { aprovado_em: agora(), musica: v.musica === 'enviada' ? 'falta' : v.musica, musica_chave: null, musica_ate: null });
  await apaga(env, [v.musica_chave]);
}

/** Tira do painel. Os arquivos do vídeo no GitHub ficam. */
export async function remove(env, nome) {
  const [v, falas] = await Promise.all([linhaVideo(env, nome), linhasFalas(env, nome)]);
  if (montando(v)) throw new Erro('Espere a montagem terminar.', 409);
  await env.DB.batch(['DELETE FROM falas WHERE video = ?', 'DELETE FROM videos WHERE nome = ?'].map((q) => env.DB.prepare(q).bind(nome)));
  await apaga(env, [v.musica_chave, ...falas.map((f) => f.chave), ...JSON.parse(v.arquivos || '[]').flatMap((a) => a.chaves)]);
}
