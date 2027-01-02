// Preenche e lê os campos da página beats-studio aberta dentro do painel.
{
  // opção da skill -> id do campo na página
  const CAMPOS = {
    modo: 'modo', tema: 'tema', inicio: 'inicio', duracao: 'duracao', dificuldade: 'dificuldade', seguir: 'seguir', graves: 'graves', som: 'som', popup: 'popup',
    finger_audio: 'finger-audio', finger_fases: 'finger-fases',
    bpm: 'bpm', dourados: 'dourados', aberturas: 'abrir', semente: 'semente', nome_musica: 'nome-musica', banda: 'nome-banda', slogan: 'slogan',
  };
  const NUMEROS = ['inicio', 'duracao', 'bpm', 'semente'], LISTAS = ['dourados', 'aberturas'];
  const pagina = (q) => q.contentDocument;
  const espera = async (f, ms) => {
    for (const fim = Date.now() + ms; Date.now() < fim; await new Promise((r) => setTimeout(r, 100))) if (f()) return true;
    return false;
  };

  function poe(q, id, valor) {
    const c = pagina(q).getElementById(id);
    if (!c) throw new Error(`O gerador mudou e não tem mais o campo "${id}". Preencha à mão.`);
    c.value = valor;
    c.dispatchEvent(new q.contentWindow.Event('change', { bubbles: true }));
    return c;
  }
  const capa = (q, o) => { for (const k of ['nome_musica', 'banda', 'slogan']) poe(q, CAMPOS[k], o[k]); };

  async function preenche(q, o) {
    const d = pagina(q);
    const tema = d.getElementById('tema');
    if (![...d.getElementById('modo').options].some(x => x.value === o.modo))
      throw new Error('O modo ainda não está publicado no Beats Studio. Aguarde o GitHub Pages e recarregue.');
    poe(q, 'modo', o.modo);
    // Trocar o modo recarrega a lista de temas, às vezes mais de uma vez: escolhe e confere se a escolha ficou.
    let existe = false;
    for (const fim = Date.now() + 12000; Date.now() < fim; ) {
      if (!(await espera(() => [...tema.options].some((x) => x.value === o.tema), 3000))) continue;
      tema.value = o.tema;
      await new Promise((r) => setTimeout(r, 700));
      if ((existe = tema.value === o.tema)) break;
    }
    poe(q, 'trecho', 'manual');
    for (const [k, id] of Object.entries(CAMPOS)) {
      if (k === 'modo' || k === 'tema') continue;
      if (k === 'finger_audio' || k === 'finger_fases') {
        if(o.modo==='finger') poe(q,id,k==='finger_audio' ? (o[k]??'16bit') : (o[k] ? JSON.stringify(o[k],null,2) : ''));
        continue;
      }
      if (LISTAS.includes(k)) poe(q, id, (o[k] || []).join(', '));
      else if (k === 'bpm') poe(q, id, o.bpm ?? '');
      else if (o[k] !== undefined) poe(q, id, o[k]);
    }
    poe(q, 't1', o.abertura?.[0] ?? '');
    poe(q, 't2', o.abertura?.[1] ?? '');
    const s = d.getElementById('separar');
    if (!s.disabled && s.checked !== Boolean(o.separar)) s.click();
    if (!existe) throw new Error(`O tema "${o.tema}" ainda não está na página. Se ele acabou de ser publicado, espere alguns minutos e abra de novo.`);
  }

  function le(q, antes) {
    const d = pagina(q), o = { ...antes };
    for (const [k, id] of Object.entries(CAMPOS)) {
      if (k==='finger_audio'||k==='finger_fases') {
        if(d.getElementById('modo').value!=='finger'){delete o[k];continue;}
        const campo=d.getElementById(id);
        if(!campo)throw new Error('O Beats Studio ainda não atualizou. Recarregue.');
        const v=campo.value.trim();
        if(k==='finger_fases'){
          if(v){try{o[k]=JSON.parse(v);}catch{throw new Error('JSON de fases inválido.');}}
          else delete o[k];
        }else o[k]=v;
        continue;
      }
      const v = d.getElementById(id).value.trim();
      if (NUMEROS.includes(k)) v ? (o[k] = Number(v)) : delete o[k];
      else if (LISTAS.includes(k)) {
        const l = v.split(/[,; ]+/).filter(Boolean).map(Number).filter(Number.isFinite);
        l.length ? (o[k] = l) : delete o[k];
      } else o[k] = v;
    }
    o.separar = d.getElementById('separar').checked;
    const linhas = ['t1', 't2'].map((x) => d.getElementById(x).value.trim()).filter(Boolean);
    linhas.length ? (o.abertura = linhas) : delete o.abertura;
    return o;
  }

  /** Troca o visual da página do gerador pelo do painel. Aberta sozinha, ela continua como é. */
  function veste(d) {
    d.querySelectorAll('style').forEach((s) => s.remove());
    const fontes = document.querySelector('link[href*="fonts.googleapis"]');
    for (const href of [fontes?.href, new URL('estilo.css', location.href).href, new URL('gerador.css', location.href).href]) {
      if (href) d.head.append(Object.assign(d.createElement('link'), { rel: 'stylesheet', href }));
    }
  }

  async function prepara(q, o, modoInicial) {
    const d = pagina(q);
    veste(d);
    if (!(await espera(() => d.getElementById('tema')?.options.length && d.getElementById('modo')?.onchange, 20000))) throw new Error('O gerador não abriu. Recarregue a página.');
    const mede = () => (q.style.height = d.querySelector('main').offsetHeight + 60 + 'px');
    new q.contentWindow.ResizeObserver(mede).observe(d.querySelector('main'));
    d.querySelector('header')?.remove(); // o painel já tem o cabeçalho
    if (!o) {
      if(modoInicial){
        if(![...d.getElementById('modo').options].some(x=>x.value===modoInicial))throw new Error('O modo Finger Rhythm ainda não foi publicado no Beats Studio. Recarregue em alguns minutos.');
        poe(q,'modo',modoInicial);
      }
      return;
    }
    // A página adivinha música e banda pelo nome do arquivo; os da skill valem mais.
    d.getElementById('musica').addEventListener('change', () => capa(q, o));
    await preenche(q, o);
  }
  window.Ritmo = { prepara, preenche, le };
}

