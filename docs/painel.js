{
  const SERVIDOR = 'https://estudio.edtonatto.workers.dev';
  const tela = document.getElementById('tela'), aviso = document.getElementById('aviso');
  const NOMES = { gerar: 'Gerar vídeo', narracao: 'Narração', musica: 'Falta a música', montar: 'Pronto para montar', montando: 'Montando', erro: 'Deu erro', revisao: 'Revisar', pronto: 'Pronto' };
  const CANAL = { musica: 'Explicador de Música', coisas: 'Explicando Coisas', novela: 'Nesta Cidade', ritmo: 'TnTT Beats' };
  const MODOS = { botoes: 'botões', faixas: '4 faixas', aneis: 'anéis', setas: 'setas de dança', finger: 'Finger Rhythm' };
  const JEITOS = { contido: 'Contido, sem marcas', marcas: 'Seguir as emoções do roteiro', solto: 'Solto', entusiasmo: 'Entusiasmado', sorriso: 'Sorrindo' };
  let relogio, soltos = [], visita = 0;

  const guardado = {
    get: () => { try { return localStorage.getItem('sessao'); } catch { return guardado.v; } },
    set: (v) => { guardado.v = v; try { v ? localStorage.setItem('sessao', v) : localStorage.removeItem('sessao'); } catch {} },
  };

  // ---------- peças ----------
  /** Cria um elemento. Texto entra sempre como texto, nunca como HTML. */
  const el = (marca, props = {}, ...filhos) => {
    const [tag, ...classes] = marca.split('.');
    const e = document.createElement(tag);
    if (classes.length) e.className = classes.join(' ');
    for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
    e.append(...filhos.flat().filter((x) => x !== null && x !== undefined && x !== false));
    return e;
  };
  let some;
  const diz = (t) => { aviso.textContent = t; clearTimeout(some); some = setTimeout(() => (aviso.textContent = ''), 6000); };
  const link = (blob) => { const u = URL.createObjectURL(blob); soltos.push(u); return u; };
  const baixa = (blob, nome) => el('a', { href: link(blob), download: nome }).click();

  /** Botão que trava enquanto trabalha e mostra o erro, se houver. */
  const botao = (texto, f, classe = '') => {
    const b = el('button' + classe, { type: 'button' }, texto);
    b.onclick = async () => {
      b.disabled = true;
      try { await f(b); } catch (e) { diz(e.message); }
      b.disabled = false;
      if (b.dataset.texto) { b.textContent = b.dataset.texto; delete b.dataset.texto; }
    };
    return b;
  };
  const andamento = (b, t) => { b.dataset.texto ??= b.textContent; b.textContent = t; };
  const envio = (texto, accept, f, multiple = false) => {
    const i = el('input', { type: 'file', accept, multiple });
    const s = el('span.botao', {}, texto);
    i.onchange = async () => {
      if (!i.files.length) return;
      i.disabled = true; s.textContent = 'Enviando...';
      try { await f([...i.files]); } catch (e) { diz(e.message); }
      i.disabled = false; i.value = ''; s.textContent = texto;
    };
    return el('label', {}, i, s);
  };
  const escolha = (id, rotulo, opcoes, valor, f) => {
    const s = el('select', { id }, Object.entries(opcoes).map(([v, t]) => el('option', { value: v }, t)));
    s.value = valor ?? '';
    s.onchange = async () => { try { await f(s.value); } catch (e) { diz(e.message); } };
    return el('label', {}, rotulo, s);
  };

  // ---------- servidor ----------
  async function pede(metodo, rota, corpo, tipo) {
    const cab = {};
    if (guardado.get()) cab.Authorization = 'Bearer ' + guardado.get();
    const bruto = corpo instanceof Blob;
    if (corpo) cab['Content-Type'] = bruto ? tipo || corpo.type : 'application/json';
    let r;
    try {
      r = await fetch(SERVIDOR + '/api/' + rota, { method: metodo, headers: cab, body: corpo && (bruto ? corpo : JSON.stringify(corpo)) });
    } catch { throw new Error('Não consegui falar com o servidor. Confira a internet.'); }
    if (r.ok) return r;
    const e = await r.json().catch(() => ({}));
    if (r.status === 401 && rota !== 'entrar') { guardado.set(null); abre(); }
    throw new Error(e.erro || `O servidor respondeu ${r.status}.`);
  }
  const dados = async (...a) => (await pede(...a)).json();
  const doVideo = (v, resto = '') => `videos/${encodeURIComponent(v.nome)}${resto}`;

  async function trazArquivo(v, a, passo = () => {}) {
    const partes = [];
    for (let i = 0; i < a.partes; i++) {
      passo(i / a.partes);
      partes.push(await (await pede('GET', doVideo(v, `/arquivos/${encodeURIComponent(a.nome)}/${i}`))).arrayBuffer());
    }
    return new Blob(partes, { type: a.nome.endsWith('.png') ? 'image/png' : 'video/mp4' });
  }

  // ---------- telas ----------
  function entrada() {
    const senha = el('input', { id: 'senha', type: 'password', autocomplete: 'current-password', required: true });
    const erro = el('p.erro', { role: 'alert' });
    const f = el('form', {}, el('section', {}, el('h1', {}, 'Entrar no estúdio'), el('label', {}, 'Senha do painel', senha), erro, el('button.forte', {}, 'Entrar')));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      erro.textContent = '';
      try { guardado.set((await dados('POST', 'entrar', { senha: senha.value })).sessao); abre(); } catch (e) { erro.textContent = e.message; }
    };
    tela.replaceChildren(f);
  }

  const selo = (etapa) => el(`span.selo.${etapa}`, {}, NOMES[etapa]);

  async function inicio(minha) {
    const l = await dados('GET', 'videos');
    if (minha !== visita) return;
    tela.replaceChildren(
      el('h1', {}, 'Vídeos'),
      l.length
        ? el('ul.lista', {}, l.map((v) => el('li', {}, el('a.video', { href: (v.tipo === 'ritmo' ? '#ritmo/' : '#') + v.nome }, el('div', {}, el('h2', {}, v.titulo), el('span.fraco', {}, CANAL[v.tipo] + (v.modo ? ', ' + MODOS[v.modo] : ''))), selo(v.etapa)))))
        : el('p', {}, 'Nenhum vídeo ainda. Peça um ao Claude ou ao ChatGPT: quando ele terminar o roteiro e as cenas, o vídeo aparece aqui.'),
    );
    if (l.some((v) => v.etapa === 'montando')) relogio = setTimeout(abre, 30000);
  }

  function trilho(v) {
    const passos = [['narracao', 'Narração'], ...(v.tipo === 'musica' ? [['musica', 'Música']] : []), ['montando', 'Montar'], ['revisao', 'Revisão'], ['pronto', 'Pronto']];
    const onde = { montar: 'montando', erro: 'montando' }[v.etapa] ?? v.etapa;
    const i = passos.findIndex((p) => p[0] === onde);
    return el('ol.etapas', { 'aria-label': 'Andamento' }, passos.map(([k, t], j) => el('li' + (j < i || v.etapa === 'pronto' ? '.feita' : j === i ? '.atual' : ''), j === i ? { 'aria-current': 'step' } : {}, el('b', {}, t))));
  }

  async function video(nome, minha) {
    const [v, voz] = await Promise.all([dados('GET', 'videos/' + encodeURIComponent(nome)), dados('GET', 'vozes')]);
    if (minha !== visita) return;
    const mostra = () => abre();
    const travado = v.etapa === 'montando';
    const partes = [el('section', {}, el('span.fraco', {}, CANAL[v.tipo]), el('h1', {}, v.titulo), trilho(v))];

    if (travado) {
      partes.push(el('section', {}, el('h2', {}, 'Montando o vídeo'), el('p', {}, 'Leva de 10 a 20 minutos. Pode fechar o painel.'), v.montagem_url && el('a', { href: v.montagem_url, target: '_blank', rel: 'noopener' }, 'Ver andamento no GitHub')));
      relogio = setTimeout(abre, 30000);
    }
    if (v.etapa === 'erro')
      partes.push(el('section', {}, el('h2', {}, 'A montagem parou'), el('p.erro', {}, v.erro || 'Sem detalhes.'), el('div.linha', {}, botao('Tentar de novo', async () => { await dados('POST', doVideo(v, '/montar'), {}); mostra(); }, '.forte'), v.montagem_url && el('a', { href: v.montagem_url, target: '_blank', rel: 'noopener' }, 'Ver no GitHub'))));
    if (v.etapa === 'montar')
      partes.push(el('section', {}, el('h2', {}, 'Tudo pronto para montar'), el('div', {}, botao('Montar o vídeo', async () => { await dados('POST', doVideo(v, '/montar'), {}); mostra(); }, '.forte'))));
    if (v.arquivos.length && !travado) partes.push(resultado(v, mostra));

    const narr = narracao(v, voz, mostra, travado);
    partes.push(v.etapa === 'narracao' ? narr : el('details', {}, el('summary', {}, 'Narração'), narr));
    if (v.tipo === 'musica') {
      const m = musica(v, mostra, travado);
      partes.push(['narracao', 'musica'].includes(v.etapa) ? m : el('details', {}, el('summary', {}, 'Música e volume'), m));
    }
    const t = textos(v);
    partes.push(['revisao', 'pronto'].includes(v.etapa) ? t : el('details', {}, el('summary', {}, 'Textos para publicar'), t));
    partes.push(el('div', {}, botao('Tirar do painel', async () => {
      if (!confirm(`Tirar "${v.titulo}" do painel? A narração, a música e o vídeo são apagados. O roteiro e as cenas continuam no GitHub.`)) return;
      await dados('DELETE', doVideo(v)); location.hash = '';
    }, '.leve')));
    tela.replaceChildren(...partes);
  }

  function resultado(v, mostra) {
    const ate = new Date(v.arquivos_ate * 1000).toLocaleDateString('pt-BR');
    const s = el('section', {}, el('h2', {}, v.etapa === 'pronto' ? 'Vídeo pronto' : v.etapa === 'revisao' ? 'Assista e aprove' : 'Última montagem'), el('p.fraco', {}, `Baixe até ${ate}. Depois disso, os arquivos se apagam.`));
    const rotulo = (n) => (n.endsWith('.png') ? 'Capa' : n.includes('com_musica') ? 'Com a música' : n.includes('segura') ? 'Segura para monetizar' : 'Vídeo');
    const prontos = {};
    const traz = async (a, b) => (prontos[a.nome] ??= await trazArquivo(v, a, (x) => andamento(b, `Carregando ${Math.round(x * 100)}%`)));
    for (const a of v.arquivos) {
      const lugar = el('div');
      s.append(el('h3', {}, rotulo(a.nome)), lugar, el('div.linha', {},
        botao('Ver', async (b) => {
          const u = link(await traz(a, b));
          lugar.replaceChildren(a.nome.endsWith('.png') ? el('img.capa', { src: u, alt: 'Capa do vídeo' }) : el('video', { src: u, controls: true, playsInline: true }));
        }),
        botao(`Baixar (${(a.tamanho / 1e6).toFixed(1).replace('.', ',')} MB)`, async (b) => baixa(await traz(a, b), a.nome))));
    }
    s.append(el('div.linha', {},
      v.etapa === 'revisao' && botao('Aprovar para publicação', async () => { await dados('POST', doVideo(v, '/aprovar'), {}); mostra(); }, '.forte'),
      botao('Baixar tudo em zip', async (b) => {
        const z = [];
        for (const a of v.arquivos) z.push({ nome: a.nome, blob: await traz(a, b) });
        for (const f of v.falas.filter((x) => x.audio)) {
          andamento(b, `Narração ${f.n}`);
          const blob = await (await pede('GET', doVideo(v, `/falas/${f.n}/audio`))).blob();
          z.push({ nome: `narracao/${f.n}.${/mpeg|mp3/.test(blob.type) ? 'mp3' : /mp4|m4a/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'wav'}`, blob });
        }
        const p = v.publicacao;
        z.push({ nome: 'textos.txt', blob: new Blob([TEXTOS.map(([k, t]) => `${t}\n${p[k] || ''}`).join('\n\n')]) });
        baixa(await fazZip(z), v.nome + '.zip');
      })));
    return s;
  }

  function narracao(v, voz, mostra, travado) {
    const s = el('section', {}, el('h2', {}, 'Narração'));
    if (travado) return s.append(el('p', {}, 'Dá para mudar quando a montagem terminar.')), s;
    const salva = async (d) => { Object.assign(v, await dados('PATCH', doVideo(v), d)); };
    const opcoes = Object.fromEntries([['', 'Escolha uma voz'], ...voz.salvas.map((x) => [x.id, x.nome + (x.origem === 'heygen' ? ' (HeyGen)' : '')])]);
    if (v.voz && !opcoes[v.voz]) opcoes[v.voz] = 'ID ' + v.voz.slice(0, 8);
    const narra = v.elenco.find((p) => p.narrador);
    s.append(el('div.dupla', {}, escolha('voz', narra ? `Voz de ${narra.nome} (narração)` : 'Voz', opcoes, v.voz, (x) => salva({ voz: x || null })), escolha('jeito', 'Jeito de falar', JEITOS, v.estilo, (x) => salva({ estilo: x }))));
    const outros = v.elenco.filter((p) => !p.narrador);
    if (outros.length) s.append(el('div.dupla', {}, outros.map((p) => escolha('voz-' + p.id, `Voz de ${p.nome}${p.descricao ? ` (${p.descricao})` : ''}`,
      p.voz && !opcoes[p.voz] ? { ...opcoes, [p.voz]: 'ID ' + p.voz.slice(0, 8) } : opcoes, p.voz, (x) => salva({ vozes: { [p.id]: x || null } })))));
    const comDescricao = v.elenco.filter((p) => p.descricao);
    if (comDescricao.length) s.append(el('div.linha', {}, comDescricao.map((p) => botao(`Achar ou criar voz de ${p.nome}`, () => {
      pedidoVoz = { nome: p.nome, descricao: p.descricao, genero: p.genero, idade: p.idade, idioma: v.idioma };
      location.hash = 'vozes';
    }, '.leve'))));
    if (v.tipo === 'novela') s.append(escolha('idioma', 'Idioma das falas', { en: 'Inglês', pt: 'Português' }, v.idioma, async (x) => {
      if (v.falas.some((f) => f.audio) && !confirm('As falas geradas no HeyGen serão apagadas e precisarão ser geradas de novo, com nova cobrança. Continuar?')) return mostra();
      await salva({ idioma: x }); mostra();
    }));
    if (!voz.salvas.length) s.append(el('p', {}, 'Nenhuma voz salva ainda. ', el('a', { href: '#vozes' }, 'Adicionar uma voz')));

    const gera = (n, outra) => dados('POST', doVideo(v, `/falas/${n}/gerar`), { outra });
    const faltam = () => v.falas.filter((f) => !f.audio).length;
    s.append(el('div.linha', {},
      botao(faltam() ? `Gerar ${faltam()} ${faltam() === 1 ? 'fala' : 'falas'} no HeyGen` : 'Conferir e atualizar falas', async (b) => {
        if (!faltam() && !confirm('As falas que usam outra voz ou outro jeito serão geradas de novo, com nova cobrança. Continuar?')) return;
        let novas = 0;
        try {
          for (const [i, f] of v.falas.entries()) { andamento(b, `Gerando ${i + 1} de ${v.falas.length}`); novas += (await gera(f.n)).gerada; }
        } finally { mostra(); }
        diz(novas ? `${novas} falas geradas.` : 'Nada mudou. Não houve cobrança.');
      }, faltam() ? '.forte' : ''),
      envio('Enviar minha gravação', 'audio/*', async (fs) => {
        const pares = fs.map((f) => [f, (f.name.match(/(?<!\d)\d{1,2}(?!\d)/) || [''])[0].padStart(2, '0')]).filter(([, n]) => v.falas.some((x) => x.n === n));
        if (pares.length !== fs.length) throw new Error('Cada arquivo precisa ter o número da fala no nome: 01, 02...');
        try { for (const [f, n] of pares) await pede('PUT', doVideo(v, `/falas/${n}`), f); } finally { mostra(); }
        diz(`${pares.length} falas enviadas.`);
      }, true)));

    s.append(el('ul.lista', {}, v.falas.map((f) => {
      const lugar = el('div');
      return el('li.fala', {}, el('p', {}, el('span', {}, f.n), v.elenco.length ? el('b', {}, (v.elenco.find((p) => p.id === f.quem) ?? v.elenco.find((p) => p.narrador))?.nome + ': ') : '', f.texto.replaceAll('*', '')), lugar, el('div.linha', {},
        f.audio && botao('Ouvir', async () => {
          const a = el('audio', { src: link(await (await pede('GET', doVideo(v, `/falas/${f.n}/audio`))).blob()), controls: true });
          lugar.replaceChildren(a); a.play().catch(() => {});
        }),
        botao(f.audio ? 'Gerar outra' : 'Gerar só esta', async (b) => {
          if (v.narracao_ok && !confirm('Isso reabre a narração, e o vídeo precisará ser montado de novo. Continuar?')) return;
          andamento(b, 'Gerando...'); await gera(f.n, Boolean(f.audio)); mostra();
        }),
        envio('Enviar áudio', 'audio/*', async ([a]) => { await pede('PUT', doVideo(v, `/falas/${f.n}`), a); mostra(); })));
    })));
    if (!v.narracao_ok) {
      const b = botao('Aprovar a narração', async () => { await dados('POST', doVideo(v, '/narracao'), {}); mostra(); scrollTo(0, 0); }, '.forte');
      b.disabled = faltam() > 0;
      s.append(el('div.linha', {}, b, faltam() > 0 && el('span.fraco', {}, `Faltam ${faltam()} de ${v.falas.length}`)));
    }
    return s;
  }

  function musica(v, mostra, travado) {
    const s = el('section', {}, el('h2', {}, 'Música'));
    if (travado) return s.append(el('p', {}, 'Dá para mudar quando a montagem terminar.')), s;
    s.append(el('p', {}, { falta: 'Envie a música, em até 25 MB. Ela se apaga em 3 dias ou quando você aprovar o vídeo.', vencida: 'O prazo da música acabou. Envie de novo.', sem: 'Sem música: o vídeo usa só a trilha original.', enviada: 'Enviada: ' + v.musica_nome }[v.musica]));
    s.append(el('div.linha', {},
      envio(v.musica === 'enviada' ? 'Trocar a música' : 'Enviar a música', 'audio/*,video/mp4', async ([a]) => {
        if (a.size > 25 * 1024 * 1024) throw new Error('O arquivo passa de 25 MB. Converta para MP3.');
        await pede('PUT', doVideo(v, '/musica?arquivo=' + encodeURIComponent(a.name)), a, a.type || 'application/octet-stream'); mostra();
      }),
      v.musica !== 'sem' && botao('Sem música', async () => { await dados('PATCH', doVideo(v), { musica: 'sem' }); mostra(); })));
    if (v.musica !== 'sem') {
      const campo = (id, t) => { const i = el('input', { id, type: 'number', min: 1, max: 100, inputMode: 'numeric', value: v[id] }); return [el('label', {}, t, i), i]; };
      const [a, ia] = campo('volume', 'Volume nas pausas (%)'), [b, ib] = campo('volume_fala', 'Volume durante a fala (%)');
      const feito = ['revisao', 'pronto', 'erro'].includes(v.etapa) && v.musica === 'enviada';
      s.append(el('div.dupla', {}, a, b), el('div', {}, botao(feito ? 'Salvar e montar de novo' : 'Salvar volume', async () => {
        await dados('PATCH', doVideo(v), { volume: Number(ia.value), volume_fala: Number(ib.value) });
        if (feito) { await dados('POST', doVideo(v, '/montar'), {}); mostra(); scrollTo(0, 0); } else diz('Volume salvo.');
      })));
    }
    s.append(el('p.fraco', {}, 'A versão com a música do artista pode receber reivindicação de direitos autorais, em qualquer volume. Para monetizar, use a segura.'));
    return s;
  }

  const TEXTOS = [['titulo_youtube', 'Título do YouTube Shorts'], ['legenda_youtube', 'Legenda do YouTube'], ['legenda_reels_tiktok', 'Legenda de Reels e TikTok'], ['comentario_fixado', 'Comentário para fixar']];
  function textos(v) {
    const s = el('section', {}, el('h2', {}, 'Textos para publicar'));
    const campos = {};
    for (const [k, t] of TEXTOS) {
      const c = (campos[k] = el(k === 'titulo_youtube' ? 'input' : 'textarea', { id: k, value: v.publicacao[k] || '' }));
      s.append(el('label', {}, t, c), el('div', {}, botao('Copiar', async (b) => {
        await navigator.clipboard.writeText(c.value).catch(() => { c.select(); throw new Error('O navegador não deixou copiar. O texto está selecionado.'); });
        diz('Copiado.');
      })));
    }
    const outros = v.publicacao.titulos_alternativos || [];
    if (outros.length) s.append(el('p', {}, 'Outros títulos: ' + outros.join(' · ')));
    s.append(el('div', {}, botao('Salvar textos', async () => { await dados('PATCH', doVideo(v, '/textos'), Object.fromEntries(TEXTOS.map(([k]) => [k, campos[k].value]))); diz('Textos salvos.'); })));
    if (v.fontes.length) s.append(el('details', {}, el('summary', {}, 'Fontes'), el('ul', {}, v.fontes.map((f) => el('li', {}, f)))));
    return s;
  }

  const estadoVoz = (x) => x.estado === 'FAILED' ? `falhou no HeyGen${x.falha ? ` (${x.falha})` : ''}`
    : x.estado === 'PENDING' ? 'HeyGen ainda criando' : x.estado === 'ACTIVE' ? (x.amostra ? 'pronta' : 'ativa, sem amostra') : x.estado;

  let pedidoVoz = null; // o personagem escolhido na página do vídeo
  const ouvir = (id, lugar) => botao('Ouvir', async (b) => {
    andamento(b, 'Carregando...');
    const a = el('audio', { src: link(await (await pede('GET', `heygen/${encodeURIComponent(id)}/previa`)).blob()), controls: true });
    lugar.replaceChildren(a); a.play().catch(() => {});
  });

  async function vozes(minha) {
    const d = await dados('GET', 'vozes');
    if (minha !== visita) return;
    const salva = async (x) => { await dados('POST', 'vozes', x); diz('Voz salva.'); abre(); };
    const opcoes = Object.fromEntries([['', 'Nenhuma'], ...d.salvas.map((x) => [x.id, x.nome])]);
    const id = el('input', { id: 'voz-id', autocomplete: 'off' }), nome = el('input', { id: 'voz-nome', placeholder: 'Minha voz animada' });
    const achadas = el('div');
    const p = pedidoVoz ?? {};
    const filtros = {
      idioma: escolha('f-idioma', 'Idioma', { pt: 'Português', en: 'Inglês', '': 'Qualquer' }, p.idioma ?? 'pt', () => {}),
      genero: escolha('f-genero', 'Gênero', { '': 'Qualquer', female: 'Feminino', male: 'Masculino' }, p.genero, () => {}),
      idade: escolha('f-idade', 'Idade', { '': 'Qualquer', young: 'Jovem', middle_aged: 'Adulta', old: 'Idosa' }, p.idade, () => {}),
    };
    const busca = el('input', { id: 'f-busca', type: 'search', placeholder: 'warm, calm, child...' });
    const lista = async (publicas, b) => {
      andamento(b, 'Buscando...');
      const ul = el('ul.lista');
      const q = new URLSearchParams({ publicas: publicas ? 1 : 0, busca: busca.value.trim() });
      for (const [k, campo] of Object.entries(filtros)) q.set(k, campo.querySelector('select').value);
      let pagina = '', total = 0;
      const mais = botao('Carregar mais', async () => { await traz(); });
      const traz = async () => {
        q.set('pagina', pagina);
        const r = await dados('GET', 'heygen?' + q);
        total += r.vozes.length; pagina = r.proxima || ''; mais.hidden = !pagina;
        ul.append(...r.vozes.map((x) => {
          const lugar = el('div');
          return el('li', {}, el('div.linha', {}, el('b', {}, x.nome || x.id), el('span.fraco', {}, [x.idioma, x.genero, x.idade, x.estado && x.estado !== 'ACTIVE' && x.estado].filter(Boolean).join(', ')), ouvir(x.id, lugar), botao('Salvar', () => salva({ id: x.id, nome: x.nome, origem: publicas ? 'heygen' : 'minha' }))), lugar);
        }));
      };
      await traz();
      achadas.replaceChildren(el('section', {}, el('h3', {}, publicas ? 'Vozes do HeyGen' : 'Minhas vozes no HeyGen'), total ? ul : el('p', {}, 'Nenhuma voz encontrada. Tente com menos palavras ou filtros.'), el('div', {}, mais)));
    };
    const procura = (publicas) => (b) => lista(publicas, b);
    const novoNome = el('input', { id: 'nova-nome', value: p.nome ?? '' });
    const novaDescricao = el('textarea', { id: 'nova-descricao', value: p.descricao ?? '', placeholder: 'Menina de 8 anos, voz doce e curiosa, ritmo calmo, português do Brasil.' });
    const novoIdioma = escolha('nova-idioma', 'Idioma', { pt: 'Português', en: 'Inglês' }, p.idioma ?? 'pt', () => {});
    const criada = el('div');
    const cria = botao('Criar voz', async (b) => {
      if (!confirm('Criar uma voz nova no HeyGen? A criação pode ser cobrada e tem limite diário.')) return;
      andamento(b, 'Criando...');
      const v = await dados('POST', 'heygen', { nome: novoNome.value, descricao: novaDescricao.value, idioma: novoIdioma.querySelector('select').value });
      const lugar = el('div');
      criada.replaceChildren(el('p', {}, `"${v.nome}" foi criada e salva. Em alguns instantes a amostra fica pronta.`), el('div.linha', {}, ouvir(v.id, lugar)), lugar);
      diz('Voz criada e salva.');
    }, '.forte');
    pedidoVoz = null;
    const conta = el('div');
    const apaga = (id) => dados('DELETE', 'heygen/' + encodeURIComponent(id));
    const carregaConta = async () => {
      const todas = await dados('GET', 'heygen/conta');
      const sobras = todas.filter((x) => x.criada && !x.usos.length);
      conta.replaceChildren(
        sobras.length ? el('div', {}, botao(`Apagar as ${sobras.length} criadas e não usadas`, async (b) => {
          if (!confirm(`Apagar do HeyGen, sem volta:\n\n${sobras.map((x) => x.nome || x.id).join('\n')}`)) return;
          try {
            for (const [i, x] of sobras.entries()) { andamento(b, `Apagando ${i + 1} de ${sobras.length}`); await apaga(x.id); }
          } finally { await carregaConta(); }
          diz('Vozes apagadas.');
        })) : el('p', {}, 'Nenhuma voz criada sobrando.'),
        todas.length ? el('ul.lista', {}, todas.map((x) => {
          const lugar = el('div');
          return el('li', {}, el('div.linha', {}, el('b', {}, x.nome || x.id),
            el('span.fraco', {}, [x.criada ? 'criada por descrição' : 'clonada ou enviada', x.usos.length ? 'em uso: ' + x.usos.join(', ') : 'sem uso', estadoVoz(x)].filter(Boolean).join(', ')),
            ouvir(x.id, lugar),
            !x.usos.length && botao('Apagar do HeyGen', async () => {
              if (!confirm(`Apagar "${x.nome || x.id}" do HeyGen? Não tem volta.`)) return;
              await apaga(x.id); await carregaConta(); diz('Voz apagada.');
            }, '.leve')), lugar);
        })) : el('p', {}, 'Nenhuma voz na conta.'));
    };
    const limpeza = el('section', {}, el('h2', {}, 'Limpar vozes do HeyGen'), el('p.fraco', {}, '"Em uso" é a voz escolhida em um canal, vídeo ou personagem deste painel.'), el('div', {}, botao('Ver o que dá para apagar', carregaConta)), conta);
    tela.replaceChildren(
      el('h1', {}, 'Vozes'),
      el('section', {}, el('h2', {}, 'Voz padrão de cada canal'), el('div.dupla', {}, ['musica', 'coisas', 'novela'].map((t) => escolha('padrao-' + t, CANAL[t], opcoes, d.padrao[t], async (x) => { await dados('PUT', 'vozes', { [t]: x || null }); diz('Voz padrão salva.'); })))),
      el('section', {}, el('h2', {}, 'Vozes salvas'), d.salvas.length ? el('ul.lista', {}, d.salvas.map((x) => el('li', {}, el('div.linha', {}, el('b', {}, x.nome), el('span.fraco', {}, x.origem === 'heygen' ? 'HeyGen' : ''), botao('Remover', async () => { await dados('DELETE', 'vozes/' + encodeURIComponent(x.id)); abre(); }, '.leve'))))) : el('p', {}, 'Nenhuma ainda. Busque abaixo ou cole o ID.')),
      el('section', {}, el('h2', {}, 'Achar uma voz pronta'), el('div.dupla', {}, filtros.idioma, filtros.genero, filtros.idade), el('label', {}, 'Palavras no nome ou na descrição', busca),
        el('div.linha', {}, botao('Buscar no HeyGen', procura(true), '.forte'), botao('Ver as minhas', procura(false))), achadas),
      el('section', {}, el('h2', {}, 'Criar voz por descrição'), el('div.dupla', {}, el('label', {}, 'Nome', novoNome), novoIdioma), el('label', {}, 'Como é a voz', novaDescricao), el('div', {}, cria), criada),
      limpeza,
      el('section', {}, el('h2', {}, 'Adicionar pelo ID'), el('div.dupla', {}, el('label', {}, 'ID da voz', id), el('label', {}, 'Nome para lembrar', nome)), el('div', {}, botao('Salvar pelo ID', () => salva({ id: id.value, nome: nome.value })))),
    );
  }

  // ---------- ritmo (TnTT Beats) ----------
  /** O gerador é a página beats-studio, no mesmo endereço. Aqui ela só recebe as opções; a música fica no aparelho. */
  // o endereço muda a cada abertura: com um fixo, o navegador mostrava o gerador antigo depois de uma publicação
  function gerador(opcoes, modoInicial) {
    const q = el('iframe.gerador', { title: 'Gerador TnTT Beats', src: '../beats-studio/?v=' + Date.now(), allow: 'autoplay; fullscreen' });
    q.addEventListener('load', () => Ritmo.prepara(q, opcoes, modoInicial).catch((e) => diz(e.message)));
    return q;
  }

  async function ritmo(nome, minha, modoInicial) {
    if (!nome) return tela.replaceChildren(el('section', {}, el('h1', {}, modoInicial==='finger'?'Finger Rhythm':'Vídeo de ritmo'), el('p', {}, 'Escolha a música e as opções. O arquivo não sai do seu aparelho.'),el('div.linha', {},botao(modoInicial==='finger'?'Todos os modos':'Finger Rhythm',()=>{location.hash=modoInicial==='finger'?'ritmo':'finger';}))), gerador(null,modoInicial));
    const rota = 'ritmos/' + encodeURIComponent(nome);
    const r = await dados('GET', rota);
    if (minha !== visita) return;
    const q = gerador(r.opcoes);
    const campos = {};
    const texto = (k, t, tag) => {
      const c = (campos[k] = el(tag, { id: k, value: r.publicacao[k] || '' }));
      return [el('label', {}, t, c), el('div', {}, botao('Copiar', async () => {
        await navigator.clipboard.writeText(c.value).catch(() => { c.select(); throw new Error('O navegador não deixou copiar. O texto está selecionado.'); });
        diz('Copiado.');
      }))];
    };
    const pronto = r.etapa === 'pronto';
    tela.replaceChildren(
      el('section', {}, el('span.fraco', {}, `${CANAL.ritmo}, ${MODOS[r.opcoes.modo]}`), el('h1', {}, r.titulo), el('div', {}, selo(r.etapa)), r.motivo && el('p', {}, r.motivo)),
      el('section', {}, el('h2', {}, 'Gerar o vídeo'), el('p', {}, 'As opções já estão preenchidas. Escolha a música, monte a prévia e gere o MP4 e a capa. A música não sai do seu aparelho.'), q,
        el('div.linha', {},
          botao(pronto ? 'Voltar para gerar' : 'Marcar como pronto', async () => { await dados('PATCH', rota, { pronto: !pronto }); abre(); }, pronto ? '' : '.forte'),
          botao('Salvar opções', async () => { await dados('PATCH', rota, { opcoes: Ritmo.le(q, r.opcoes) }); diz('Opções salvas.'); }),
          botao('Voltar às opções da skill', async () => { await Ritmo.preenche(q, r.opcoes); diz('Opções preenchidas de novo.'); }))),
      el('section', {}, el('h2', {}, 'Textos para publicar'), texto('titulo_youtube', 'Título do YouTube Shorts (inglês)', 'input'), texto('descricao', 'Legenda do post (inglês)', 'textarea'),
        texto('titulo_youtube_pt', 'Título do YouTube Shorts (português)', 'input'), texto('descricao_pt', 'Legenda do post (português)', 'textarea'),
        el('div', {}, botao('Salvar textos', async () => { await dados('PATCH', rota, { publicacao: Object.fromEntries(Object.entries(campos).map(([k, c]) => [k, c.value])) }); diz('Textos salvos.'); }))),
      ...(r.comando ? [el('details', {}, el('summary', {}, 'Gerar no computador'), el('section', {}, el('pre', {}, r.comando), el('div', {}, botao('Copiar comando', async () => { await navigator.clipboard.writeText(r.comando); diz('Copiado.'); }))))] : []),
      el('div', {}, botao('Tirar do painel', async () => {
        if (!confirm(`Tirar "${r.titulo}" do painel? O tema continua no beats-studio.`)) return;
        await dados('DELETE', rota); location.hash = '';
      }, '.leve')),
    );
  }

  // ---------- navegação ----------
  let ultima;
  async function abre() {
    clearTimeout(relogio);
    const minha = ++visita, onde = decodeURIComponent(location.hash.slice(1));
    document.querySelector('header nav').hidden = !guardado.get();
    if (!guardado.get()) return entrada();
    if (onde !== ultima) { tela.replaceChildren(el('p', {}, 'Carregando...')); scrollTo(0, 0); }
    ultima = onde;
    tela.classList.toggle('largo', onde==='finger'||/^ritmo(\/|$)/.test(onde));
    const velhos = soltos; soltos = [];
    try {
      await (onde === 'vozes' ? vozes(minha) : onde==='finger' ? ritmo('',minha,'finger') : /^ritmo(\/|$)/.test(onde) ? ritmo(onde.slice(6), minha) : onde ? video(onde, minha) : inicio(minha));
      velhos.forEach((u) => URL.revokeObjectURL(u));
    } catch (e) {
      if (guardado.get() && minha === visita) tela.replaceChildren(el('section', {}, el('h1', {}, 'Não abriu'), el('p.erro', {}, e.message), el('div', {}, botao('Tentar de novo', abre))));
    }
  }
  document.getElementById('sair').onclick = () => { guardado.set(null); ultima = null; abre(); };
  addEventListener('hashchange', abre);
  abre();
}

