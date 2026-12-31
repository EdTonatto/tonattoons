import * as T from 'three';
import { W, H, V, ren, out, g, cam, semente, ss, lp, back } from './base.js';

let R,
  video,
  atual = null;
const manuscrito = window.FONTE_MAO || 'Caveat';
const destaque = () => R.cor_destaque || '#ffb347';

// diminui a letra ate a linha caber na largura
function cabe(texto, px, largura, fonte, passo = 4) {
  g.font = px + 'px ' + fonte;
  while (g.measureText(texto).width > largura) {
    px -= passo;
    g.font = px + 'px ' + fonte;
  }
  return px;
}

function carrega(i) {
  semente(77 + i * 13);
  const c = R.cenas[i],
    s = new T.Scene(),
    monta = video.cenarios[c.cenario];
  if (!monta) throw new Error('cena ' + c.n + ': o cenario "' + c.cenario + '" nao existe em cenas.js');
  atual = { i, c, s, u: monta(s) };
}

// titulo grande da primeira cena: roteiro.json > abertura { linhas, subtitulo }
function abertura(a, t) {
  const e = Math.max(0.01, back(t, 0.1, 0.7));
  g.save();
  g.translate(W / 2, 270);
  g.scale(e, e);
  sombra(20);
  g.fillStyle = '#fff6e6';
  a.linhas.forEach((l, i) => {
    cabe(l, 128, 640, 'Anton');
    g.fillText(l, 0, -20 + i * 140);
  });
  g.restore();
  if (!a.subtitulo) return;
  g.globalAlpha = ss(t, 0.8, 1.3);
  sombra(12);
  g.fillStyle = destaque();
  cabe(a.subtitulo, 52, 660, manuscrito, 2);
  g.fillText(a.subtitulo, W / 2, 465 + (a.linhas.length - 2) * 140);
  g.globalAlpha = 1;
}

function sombra(b = 14) {
  g.shadowColor = 'rgba(10,5,30,.75)';
  g.shadowBlur = b;
  g.shadowOffsetY = 3;
}
function legenda(c, t, dur) {
  const ps = [];
  let hi = false;
  c.fala.split(' ').forEach((w) => {
    if (/^[“(]?\*/.test(w)) hi = true;
    const fim = /\*[.,:;?!…”]*$/.test(w) && (w.match(/\*/g).length > 1 || !/^\*/.test(w));
    ps.push({ w: w.replace(/\*/g, ''), hi });
    if (fim) hi = false;
  });
  const tot = ps.reduce((a, p) => a + p.w.length + 2, 0);
  let ac = 0;
  const fim = dur - (c.final ? 3.6 : 0.45);
  ps.forEach((p) => {
    p.t = 0.15 + (ac / tot) * (fim - 0.15);
    ac += p.w.length + 2 + (/[.?:,]$/.test(p.w) ? 3 : 0);
  });
  if (c.tempos && c.tempos.length == ps.length) ps.forEach((p, i) => (p.t = c.tempos[i] + 0.15));
  const len = (q) => q.reduce((a, p) => a + p.w.length + 1, 0);
  const divide = (q, max) => {
    const n = Math.ceil(len(q) / max);
    if (n < 2) return [q];
    const alvo = len(q) / n,
      o = [[]];
    q.forEach((p) => {
      if (o.length < n && len(o.at(-1)) + p.w.length * 0.5 >= alvo) o.push([]);
      o.at(-1).push(p);
    });
    return o;
  };
  const fr = [[]];
  ps.forEach((p, i) => {
    fr.at(-1).push(p);
    if (
      ps[i + 1] &&
      (/[.?:!…]”?$/.test(p.w) || (/,$/.test(p.w) && len(fr.at(-1)) > 14)) &&
      len(fr.at(-1)) > 5
    )
      fr.push([]);
  });
  const bl = fr.flatMap((q) => divide(q, 34));
  let k = 0;
  bl.forEach((x, i) => {
    if (t >= x[0].t - 0.06) k = i;
  });
  if (c.final && t > fim + 0.5) return;
  const B = bl[k];
  g.font = '800 46px Montserrat';
  const li = divide(B, 21).map((q) => q.map((p) => ({ ...p, l: g.measureText(p.w + ' ').width })));
  li.forEach((L, j) => {
    const S = L.reduce((a, p) => a + p.l, 0) - g.measureText(' ').width;
    let x = W / 2 - S / 2;
    const y = 935 + j * 58;
    L.forEach((p) => {
      const on = t >= p.t;
      sombra(12);
      g.textAlign = 'left';
      g.globalAlpha = on ? 1 : 0.38;
      g.fillStyle = on && p.hi ? destaque() : '#fff';
      const s = on ? 1 + 0.1 * Math.max(0, 1 - (t - p.t) / 0.16) : 1;
      g.save();
      g.translate(x + p.l / 2, y);
      g.scale(s, s);
      g.fillText(p.w, -p.l / 2, 0);
      g.restore();
      x += p.l;
    });
  });
  g.globalAlpha = 1;
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
}
function quadro(t, dur) {
  const { c, s, u } = atual;
  u(t * (c.dur / dur), c.dur);
  const k = ss(t, 0, dur) * 0.6 + (t / dur) * 0.4;
  const A = c.cam[0],
    B = c.cam[1];
  cam.position.set(...A.map((a, i) => lp(a, B[i], k)));
  cam.lookAt(...c.olha);
  cam.setViewOffset(W, H, 0, 70, W, H);
  ren.render(s, cam);
  g.drawImage(ren.domElement, 0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.75);
  v.addColorStop(0, 'rgba(15,8,40,0)');
  v.addColorStop(1, 'rgba(15,8,40,.55)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  legenda(c, t, dur);
  g.textAlign = 'center';
  if (R.abertura && atual.i === 0) abertura(R.abertura, t);
  if (c.nota) {
    g.save();
    g.globalAlpha = ss(t, 2.4, 2.9);
    g.translate(W / 2, 150);
    g.rotate(-0.07);
    sombra();
    g.fillStyle = '#fff6e6';
    g.font = '72px ' + manuscrito;
    g.fillText(c.nota, 0, 0);
    g.restore();
  }
  if (c.final) {
    const f = dur - 3.0;
    c.final.forEach((l, i) => {
      g.globalAlpha = ss(t, f + i * 0.8, f + 0.6 + i * 0.8);
      sombra(18);
      g.fillStyle = i ? destaque() : '#fff6e6';
      g.font = '84px ' + manuscrito;
      g.fillText(l, W / 2, 170 + i * 92);
    });
    g.globalAlpha = 1;
  }
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  if (atual.i === 0 || c.final) {
    const f = c.final ? ss(t, dur - 0.5, dur) : 1 - ss(t, 0, 0.25);
    if (c.final && f > 0) {
      g.fillStyle = `rgba(10,6,28,${f})`;
      g.fillRect(0, 0, W, H);
    }
  }
  return out.toDataURL('image/jpeg', 0.93).slice(23);
}

// capa 1080x1920. A cena vem de cenas.js (funcao capa); o titulo e o degrade sao comuns.
function capa(titulo, frase) {
  const w = 1080,
    h = 1920;
  if (!video.capa) throw new Error('cenas.js nao tem a funcao capa(s)');
  semente(5);
  const s = new T.Scene(),
    { cam: de, olha } = video.capa(s);
  ren.setPixelRatio(1);
  ren.setSize(w, h);
  cam.position.set(...de);
  cam.lookAt(...olha);
  cam.clearViewOffset();
  ren.render(s, cam);
  out.width = w;
  out.height = h;
  g.drawImage(ren.domElement, 0, 0, w, h);
  const faixa = (y0, y1, a, b) => {
    const q = g.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, `rgba(20,10,55,${a})`);
    q.addColorStop(1, `rgba(20,10,55,${b})`);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  };
  faixa(0, h * 0.55, 0.72, 0);
  faixa(h * 0.72, h, 0, 0.6);
  g.textAlign = 'center';
  sombra(34);
  g.fillStyle = '#fff6e6';
  let y = 475;
  titulo.forEach((l, i) => {
    const z = cabe(l, 250, 860, 'Anton');
    y += i ? z * 1.08 : 0;
    g.fillText(l, w / 2, y);
  });
  cabe(frase, 100, 850, manuscrito, 2);
  g.fillStyle = '#ffd166';
  g.fillText(frase, w / 2, y + 108);
  return out.toDataURL('image/png').slice(22);
}

export function inicia(roteiro, v) {
  R = roteiro;
  video = v;
  Object.assign(window, { carrega, quadro, capa, pronto: true });
}
