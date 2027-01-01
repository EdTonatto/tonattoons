import { T, boneco, box, sph, cyl, mesh, M, E, grad, glow, tex, luzes, ss, lp, cl, back, rnd, PI } from 'motor';

const OURO = '#ffc45e';
const pele = '#c98a66';
const ELENCO = {
  bia: { pele, cabelo: '#2b1a16', roupa: '#2f9c95', calca: '#3a3f63', estilo: 'cacho', esc: 0.76 },
  mae: { pele, cabelo: '#2b1a16', roupa: '#d9546b', calca: '#4a3558', estilo: 'longo', esc: 1 },
  padeiro: { pele: '#f0c3a0', cabelo: '#d8d4cc', roupa: '#f4ede0', calca: '#6a5a7a', esc: 1 },
  freguesa: { pele: '#8a5a40', cabelo: '#1c1210', roupa: '#6f8fd0', estilo: 'longo', esc: 0.96 },
  juca: { pele: '#e0a27c', cabelo: '#a7a7b2', roupa: '#6d7f4e', calca: '#4b4038', esc: 1 },
  prof: { pele: '#b9785a', cabelo: '#3a2222', roupa: '#7a63b8', estilo: 'longo', esc: 1 },
  leo: { pele: '#eeb890', cabelo: '#c9762e', roupa: '#e8a13c', calca: '#34507c', esc: 0.78 },
  davi: { pele: '#7a4c36', cabelo: '#15100e', roupa: '#4f7fd9', calca: '#333a4a', estilo: 'cacho', esc: 0.78 },
  homem: { pele: '#d99a72', cabelo: '#2a2424', roupa: '#555b7a', calca: '#2b2b38', esc: 1.05 },
};

// boneco com o colar de dez luzes e uma boca que abre
function gente(s, nome) {
  const d = ELENCO[nome];
  const p = boneco(s, d);
  p.esc = d.esc;
  p.r.scale.setScalar(d.esc);
  const acesa = E(OURO, 1.5);
  const apagada = M('#5b5866', { roughness: 0.8 });
  const contas = [];
  for (let i = 0; i < 10; i++) {
    const a = ((i - 4.5) / 4.5) * 1.15;
    const b = sph(p.c, 0.048, acesa, 0.37 * Math.sin(a), 1.56 - 0.2 * Math.cos(a), 0.37 * Math.cos(a) + 0.02);
    b.castShadow = false;
    const halo = glow(p.c, OURO, 0.2, b.position.x, b.position.y, b.position.z + 0.04, 0.55);
    contas.push({ b, halo });
  }
  const faisca = glow(p.c, '#ffe3a8', 0.3, 0, 0, 0, 0);
  const boca = sph(p.h, 0.075, M('#3a1512'), 0, 0.29, 0.545, [1, 0.01, 0.3]);
  boca.castShadow = false;
  p.luzes = (v) => {
    const n = Math.ceil(v - 0.001);
    contas.forEach((c, i) => {
      c.b.material = i < n ? acesa : apagada;
      c.halo.visible = i < n;
    });
    const voo = n - v;
    faisca.material.opacity = voo > 0.01 && voo < 0.99 ? 1 - voo : 0;
    if (n > 0 && n <= 10) {
      const q = contas[n - 1].b.position;
      faisca.position.set(q.x * (1 + voo), q.y + voo * 0.7, q.z + 0.1);
    }
  };
  p.boca = (t, fala) => {
    const a = fala ? 0.25 + 0.75 * Math.abs(Math.sin(t * 11)) : 0;
    boca.visible = a > 0;
    boca.scale.set(1, Math.max(0.01, a), 0.3);
  };
  // posiciona, faz a pose, ajusta luzes e boca
  p.ato = (t, x, z, ry, pose = {}, { n = 10, fala = false, y = 0 } = {}) => {
    p.r.position.set(x, y, z);
    p.r.rotation.y = ry;
    p.pose(t, pose);
    p.luzes(n);
    p.boca(t, fala);
  };
  // converte um ponto do mundo para o alvo da mao (para tocar objetos)
  p.alvo = (wx, wy, wz) => {
    const dx = (wx - p.r.position.x) / p.esc;
    const dz = (wz - p.r.position.z) / p.esc;
    const c = Math.cos(p.r.rotation.y);
    const q = Math.sin(p.r.rotation.y);
    return [dx * c - dz * q, (wy - p.r.position.y) / p.esc - p.c.position.y, dx * q + dz * c];
  };
  return p;
}
const entre = (a, b, k) => a.map((v, i) => lp(v, b[i], k));
const DESCE_E = [-0.5, 0.75, 0.1];
const DESCE_D = [0.5, 0.75, 0.1];

// ---------- objetos ----------
function grupo(s, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  s.add(g);
  return g;
}
function barquinho(s) {
  const o = grupo(s);
  const casco = new T.Shape();
  casco.moveTo(-0.28, 0.08);
  casco.lineTo(0.28, 0.08);
  casco.lineTo(0.15, -0.08);
  casco.lineTo(-0.15, -0.08);
  const papel = M('#fff6e6', { roughness: 0.8, side: T.DoubleSide });
  mesh(o, new T.ExtrudeGeometry(casco, { depth: 0.1, bevelEnabled: false }), papel, 0, 0, -0.05);
  const vela = new T.Shape();
  vela.moveTo(-0.16, 0.08);
  vela.lineTo(0.16, 0.08);
  vela.lineTo(0, 0.38);
  mesh(o, new T.ShapeGeometry(vela), papel, 0, 0, 0);
  return o;
}
function livro(s, capa = '#b8434a') {
  const o = grupo(s);
  box(o, 0.86, 0.06, 0.56, M(capa), 0, 0, 0);
  const pag = M('#fff3dc', { roughness: 0.9 });
  o.paginas = [-1, 1].map((k) => box(o, 0.39, 0.035, 0.5, pag, k * 0.2, 0.045, 0));
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) box(o, 0.27, 0.005, 0.022, M('#6a5a6e'), k * 0.2, 0.066, -0.14 + i * 0.09);
  o.vira = box(o, 0.39, 0.008, 0.5, pag, 0.2, 0.08, 0);
  o.folheia = (k) => {
    const a = (k % 1) * PI;
    o.vira.visible = k > 0 && k % 1 > 0.01;
    o.vira.rotation.z = a;
    o.vira.position.set(0.2 * Math.cos(a), 0.08 + 0.2 * Math.sin(a), 0);
  };
  o.folheia(0);
  return o;
}
function folha(s, w, h, px = 512) {
  const tx = tex(px, Math.round((px * h) / w), () => {});
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, roughness: 0.9 }));
  s.add(m);
  m.escreve = (f) => {
    const c = tx.image;
    f(c.getContext('2d'), c.width, c.height);
    tx.needsUpdate = true;
  };
  return m;
}
function texto(g, txt, x, y, px, cor, fonte = 'Caveat') {
  g.font = px + 'px ' + fonte;
  g.fillStyle = cor;
  g.textAlign = 'center';
  g.fillText(txt, x, y);
}
function anel(s, cor = OURO) {
  const m = mesh(s, new T.TorusGeometry(1, 0.035, 8, 48), new T.MeshBasicMaterial({ color: cor, transparent: true }), 0, 0, 0, false);
  m.pulsa = (k, r = 0.5) => {
    m.visible = k > 0 && k < 1;
    m.scale.setScalar(0.05 + r * k);
    m.material.opacity = 1 - k;
  };
  m.pulsa(0);
  return m;
}
function pombo(s) {
  const o = grupo(s);
  const c = M('#8d93a8');
  sph(o, 0.2, c, 0, 0.24, 0, [1.35, 1, 1]);
  const cab = grupo(o, 0.24, 0.42, 0);
  sph(cab, 0.12, M('#6f7690'), 0, 0, 0);
  mesh(cab, new T.ConeGeometry(0.04, 0.12, 10), M('#e8a13c'), 0.14, -0.01, 0).rotation.z = -PI / 2;
  for (const z of [-0.07, 0.07]) sph(cab, 0.022, M('#1d1512'), 0.08, 0.03, z * 1.4);
  mesh(o, new T.ConeGeometry(0.11, 0.26, 10), c, -0.34, 0.27, 0).rotation.z = PI / 2;
  for (const z of [-0.08, 0.08]) cyl(o, 0.015, 0.015, 0.14, M('#d9704f'), 0, 0.06, z);
  o.cab = cab;
  return o;
}

// ---------- lugares ----------
function interior(s, { parede = '#81a9ad', chao = '#c9946b', noite = false, janela = true } = {}) {
  s.background = grad('#1b2348', '#4a4a7c');
  luzes(s, noite
    ? { ceu: '#9ea8e8', chao: '#3b2f55', hi: 0.9, sol: '#ffcf9a', si: 1.4, pos: [-4, 7, 6] }
    : { ceu: '#ffe5ce', chao: '#5c6078', hi: 1.15, sol: '#ffd4a4', si: 2.0, pos: [-3, 8, 6] });
  box(s, 14, 0.2, 10, M(chao), 0, -0.1, 1);
  for (let i = -6; i < 7; i++) box(s, 0.02, 0.01, 10, M('#8f6147'), i, 0.006, 1);
  box(s, 14, 7, 0.2, M(parede), 0, 3.5, -2.2);
  box(s, 14, 0.2, 0.24, M('#f1d9b5'), 0, 0.12, -2.08);
  let ceu = null;
  if (janela) {
    box(s, 1.7, 1.7, 0.08, M('#f1d9b5'), 1.25, 2.7, -2.08);
    ceu = box(s, 1.5, 1.5, 0.08, new T.MeshBasicMaterial({ color: noite ? '#243266' : '#a9dcf0' }), 1.25, 2.7, -2.05);
    box(s, 0.07, 1.5, 0.1, M('#f1d9b5'), 1.25, 2.7, -2.02);
    box(s, 1.5, 0.07, 0.1, M('#f1d9b5'), 1.25, 2.7, -2.02);
    box(s, 2, 0.1, 0.4, M('#f1d9b5'), 1.25, 1.82, -1.95);
    for (const x of [0.2, 2.3]) box(s, 0.35, 2.1, 0.1, M('#e4876b'), x, 2.75, -1.95);
  }
  box(s, 0.9, 1.1, 0.06, M('#4d3a3c'), -1.5, 2.9, -2.06);
  box(s, 0.74, 0.94, 0.07, M('#ffd9a0'), -1.5, 2.9, -2.05);
  sph(s, 0.17, M('#e4604e'), -1.5, 2.85, -2.0, [1, 1, 0.2]);
  return ceu;
}
function abajur(s, x, y, z, i = 6) {
  cyl(s, 0.16, 0.2, 0.08, M('#3b3550'), x, y + 0.04, z);
  cyl(s, 0.03, 0.03, 0.4, M('#3b3550'), x, y + 0.27, z);
  mesh(s, new T.CylinderGeometry(0.16, 0.28, 0.3, 24, 1, true), M('#ffd9a0', { emissive: '#ff9d4a', emissiveIntensity: 0.7, side: T.DoubleSide }), x, y + 0.6, z);
  const l = new T.PointLight('#ffb866', i, 6, 1.6);
  l.position.set(x, y + 0.65, z + 0.2);
  s.add(l);
  return l;
}
function quarto(s, noite = true) {
  interior(s, { parede: noite ? '#4d6a8c' : '#e6b98c', noite });
  box(s, 3, 0.35, 1.25, M('#8a5a40'), 0, 0.2, -0.65);
  box(s, 2.9, 0.2, 1.2, M('#fff2dd'), 0, 0.45, -0.65);
  box(s, 2.92, 0.06, 0.8, M('#6f8fd0'), 0, 0.57, -0.45);
  box(s, 0.2, 1.3, 1.3, M('#8a5a40'), -1.6, 0.65, -0.65);
  sph(s, 0.38, M('#fff6e6'), -1.15, 0.7, -0.75, [0.8, 0.45, 1.2]);
  box(s, 0.6, 0.8, 0.55, M('#b5673f'), 1.95, 0.4, -0.4);
  return abajur(s, 1.95, 0.8, -0.4, noite ? 9 : 4);
}
function cozinha(s, noite = false) {
  interior(s, { parede: noite ? '#5a6f8f' : '#e9b98a', noite });
  box(s, 2.4, 0.1, 0.9, M('#b5673f'), 0, 0.86, 0.72);
  for (const x of [-1.05, 1.05]) box(s, 0.1, 0.82, 0.1, M('#8a4d30'), x, 0.41, 1.05);
  box(s, 0.8, 0.1, 0.6, M('#8a4d30'), 0, 0.62, -0.1);
  cyl(s, 0.12, 0.1, 0.24, M('#4f7fd9'), -0.9, 1.04, 0.6);
}
function rua(s, noite = false) {
  s.background = noite ? grad('#1c2150', '#5a477f', '#d9806f') : grad('#6fb7d9', '#bfe3e8', '#ffe2b8');
  luzes(s, noite
    ? { ceu: '#8b8fe0', chao: '#3a2a48', hi: 1.1, sol: '#ffc8a0', si: 1.4, pos: [4, 8, 7] }
    : { ceu: '#fff0d8', chao: '#6a6078', hi: 1.2, sol: '#ffe0b0', si: 2.3, pos: [4, 8, 7] });
  box(s, 30, 0.2, 6, M('#b9a99a'), 0, -0.1, 0);
  box(s, 30, 0.2, 5, M('#55506a'), 0, -0.16, 5.4);
  const cores = ['#e4876b', '#6fa89c', '#e8b75a', '#8c7ab8', '#d9546b'];
  for (let i = 0; i < 7; i++) {
    const x = -8.4 + i * 2.8;
    const h = 3 + ((i * 7) % 3) * 0.6;
    box(s, 2.6, h, 1, M(cores[i % 5]), x, h / 2, -3);
    mesh(s, new T.ConeGeometry(1.95, 1, 4), M('#7a3f3a'), x, h + 0.5, -3).rotation.y = PI / 4;
    for (const dx of [-0.6, 0.6])
      box(s, 0.6, 0.8, 0.08, noite ? E('#ffc873', 0.9) : M('#cfeaff'), x + dx, 2.1, -2.46);
    box(s, 0.6, 1.1, 0.08, M('#4d3a3c'), x, 0.55, -2.46);
  }
  for (const x of [-2.4, 2.4]) {
    cyl(s, 0.05, 0.07, 2.9, M('#2b2546'), x, 1.45, -1.4);
    sph(s, 0.18, noite ? E('#ffe2a8', 1.6) : M('#fff2dd'), x, 2.98, -1.4);
    if (noite) glow(s, '#ffbe6a', 1.8, x, 2.98, -1.2, 0.6);
  }
}
function escola(s) {
  interior(s, { parede: '#a9d3bd', janela: false });
  box(s, 3.5, 1.9, 0.08, M('#8a5a40'), 0, 2.25, -2.06);
  for (const x of [-2.6, 2.6]) {
    box(s, 0.9, 0.08, 0.6, M('#b5673f'), x, 0.7, 0.2);
    box(s, 0.08, 0.7, 0.5, M('#3b3550'), x, 0.35, 0.2);
  }
}
function patio(s) {
  s.background = grad('#5fb0dc', '#c4e6ee', '#ffe8c0');
  luzes(s, { ceu: '#fff0d8', chao: '#5a7a58', hi: 1.2, sol: '#ffe0b0', si: 2.4, pos: [-4, 8, 6] });
  box(s, 30, 0.2, 20, M('#79a85f', { roughness: 1 }), 0, -0.1, -2);
  box(s, 14, 2.2, 0.3, M('#e4a07a'), 0, 1.1, -5);
  for (const x of [-5, -2, 1, 4]) box(s, 1.1, 0.9, 0.1, M('#cfeaff'), x, 1.35, -4.8);
  const trave = M('#fff6e6');
  for (const x of [0.5, 2.5]) cyl(s, 0.06, 0.06, 1.7, trave, x, 0.85, -1.8);
  cyl(s, 0.06, 0.06, 2, trave, 1.5, 1.7, -1.8).rotation.z = PI / 2;
  for (let i = 0; i < 9; i++) box(s, 0.015, 1.7, 0.015, trave, 0.5 + i * 0.25, 0.85, -2.2);
  for (let i = 0; i < 6; i++) box(s, 2, 0.015, 0.015, trave, 1.5, 0.2 + i * 0.3, -2.2);
  for (const x of [-3.4, 3.8]) {
    cyl(s, 0.14, 0.18, 1.6, M('#8a5a40'), x, 0.8, -3);
    sph(s, 0.9, M('#4f8f5a'), x, 2.1, -3);
  }
  const bola = grupo(s);
  sph(bola, 0.17, M('#fff6e6'), 0, 0, 0);
  for (let i = 0; i < 5; i++)
    sph(bola, 0.055, M('#2b2546'), 0.14 * Math.cos(i * 1.26), 0.14 * Math.sin(i * 1.26), 0.08);
  return bola;
}
// guiche de passagens: quem vende fica atras do balcao
function guiche(s, hora = 9) {
  s.background = grad('#8fb8cc', '#f1d9b5');
  luzes(s, { ceu: '#ffe8d0', chao: '#5c5a78', hi: 1.2, sol: '#ffd9ac', si: 2.0, pos: [4, 8, 7] });
  box(s, 20, 0.2, 12, M('#9b93a8'), 0, -0.1, 0);
  box(s, 14, 6, 0.2, M('#6f8fa8'), 0, 3, -3);
  box(s, 3.4, 0.9, 0.5, M('#b5673f'), 0, 0.45, 0.62);
  box(s, 3.6, 0.1, 0.7, M('#f1d9b5'), 0, 0.95, 0.62);
  for (const x of [-1.72, 1.72]) box(s, 0.12, 2.8, 0.12, M('#3b3550'), x, 1.9, 0.62);
  box(s, 3.7, 0.5, 0.3, M('#3b3550'), 0, 3.45, 0.62);
  const placa = folha(s, 3.4, 0.42, 680);
  placa.position.set(0, 3.45, 0.78);
  placa.escreve((g, w, h) => {
    g.fillStyle = '#2b2546';
    g.fillRect(0, 0, w, h);
    texto(g, 'PASSAGENS', w / 2, h * 0.78, 68, '#ffd166', 'Anton');
  });
  cyl(s, 0.4, 0.4, 0.08, M('#fff6e6'), -1.25, 2.75, -2.86).rotation.x = PI / 2;
  const ponteiro = grupo(s, -1.25, 2.75, -2.8);
  box(ponteiro, 0.04, 0.3, 0.02, M('#2b2546'), 0, 0.14, 0);
  ponteiro.rotation.z = (-hora / 12) * PI * 2;
  box(s, 0.04, 0.22, 0.02, M('#2b2546'), -1.25, 2.86, -2.79);
  const onibus = grupo(s, 1.6, 0, -2.4);
  box(onibus, 2.6, 1.3, 0.6, M('#e4604e'), 0, 0.95, 0);
  for (const x of [-0.8, 0, 0.8]) box(onibus, 0.6, 0.5, 0.05, M('#cfeaff'), x, 1.2, 0.31);
  for (const x of [-0.8, 0.8]) cyl(onibus, 0.26, 0.26, 0.7, M('#2b2546'), x, 0.3, 0).rotation.x = PI / 2;
  const maco = box(s, 0.3, 0.12, 0.22, M('#ffd166'), -0.55, 1.06, 0.62);
  return { maco, onibus, ponteiro };
}
function bilhete(s) {
  return box(s, 0.24, 0.02, 0.14, M('#fff6c8'), 0, 0, 0);
}

// dois adultos frente a frente, dizendo a mesma coisa
function juntos(s) {
  const a = gente(s, 'juca');
  const b = gente(s, 'padeiro');
  cyl(b.h, 0.34, 0.3, 0.34, M('#fff6e6'), 0, 1.14, 0);
  return [a, b];
}
// quarto com mae e Bia sentadas na beira da cama
function dupla(s, noite = true) {
  const luz = quarto(s, noite);
  const mae = gente(s, 'mae');
  const bia = gente(s, 'bia');
  const lv = livro(s);
  lv.position.set(0, 0.95, 0.6);
  lv.rotation.x = 0.4;
  const p = (t, { nm = 10, nb = 10, fm = false, fb = false, mae: pm = {}, bia: pb = {}, juntar = 0 } = {}) => {
    const xm = lp(0.6, 0.5, juntar);
    const xb = lp(-0.5, -0.38, juntar);
    mae.ato(t, xm, 0, -0.25, { senta: 1, olha: -0.35, pit: 0.15, maoE: [-0.6, 1.0, 0.62], maoD: [0.45, 0.8, 0.4], ...pm }, { n: nm, fala: fm });
    bia.ato(t, xb, 0.02, 0.28, { senta: 1, olha: 0.35, pit: 0.12, maoE: [-0.45, 0.85, 0.45], maoD: [0.6, 1.05, 0.65], ...pb }, { n: nb, fala: fb, y: 0.18 });
  };
  return { mae, bia, lv, luz, p };
}

export const cenarios = {
  gancho(s) {
    quarto(s, false);
    const bia = gente(s, 'bia');
    const bq = barquinho(s);
    return (t, D) => {
      const u = cl(t / D);
      bia.ato(t, 0, 0.4, 0, { maoE: [-0.16, 1.05, 0.55], maoD: [0.16, 1.05, 0.55], feliz: 0.75, pit: 0.05 * Math.sin(t * 3) }, { n: 10 - 10 * ss(u, 0.08, 0.9), fala: u < 0.9 });
      bq.position.set(0, 0.86 + 0.02 * Math.sin(t * 7), 0.92);
      bq.scale.setScalar(0.8);
    };
  },
  regra(s) {
    const ceu = interior(s, { parede: '#e6b98c' });
    const bia = gente(s, 'bia');
    return (t, D) => {
      const u = cl(t / D);
      const m = ss(u, 0.4, 0.62);
      bia.ato(t, -0.15, 0.3, 0.15, { maoD: entre(DESCE_D, [0.12, 1.55, 0.6], m), feliz: lp(0.8, 0.1, m), triste: m, pit: 0.18 * m }, { n: 1 - ss(u, 0.18, 0.34), fala: u < 0.85 && (u < 0.34 || m < 1) });
      ceu.material.color.set('#a9dcf0').lerp(new T.Color('#1d2a5c'), ss(u, 0.5, 0.95));
    };
  },
  padaria(s) {
    interior(s, { parede: '#f0b27a', janela: false });
    box(s, 3.2, 0.9, 0.55, M('#b5673f'), 0, 0.45, 0.3);
    box(s, 3.4, 0.1, 0.7, M('#f1d9b5'), 0, 0.95, 0.3);
    for (let j = 0; j < 3; j++) {
      box(s, 3.4, 0.08, 0.5, M('#8a4d30'), 0, 1.5 + j * 0.65, -1.9);
      for (let i = 0; i < 6; i++)
        sph(s, 0.2, M(j % 2 ? '#d9954a' : '#c9782f'), -1.4 + i * 0.56, 1.7 + j * 0.65, -1.85, [1.2, 0.75, 0.8]);
    }
    const pao1 = sph(s, 0.2, M('#d9954a'), -0.35, 1.13, 0.35, [1.5, 0.7, 0.8]);
    const pao2 = sph(s, 0.22, M('#b8662a'), 0.35, 1.15, 0.35, [1.2, 0.85, 1]);
    const pad = gente(s, 'padeiro');
    cyl(pad.h, 0.34, 0.3, 0.34, M('#fff6e6'), 0, 1.14, 0);
    const fr = gente(s, 'freguesa');
    return (t, D) => {
      const u = cl(t / D);
      const aponta = ss(u, 0.32, 0.46);
      const pega = ss(u, 0.62, 0.76);
      pad.ato(t, 0.2, -0.45, -0.15, { maoE: entre(DESCE_E, [-0.1, 1.15, 0.8], aponta), olha: -0.3, feliz: 0.75 });
      fr.ato(t, -0.8, 1.0, 2.35, { maoD: entre(DESCE_D, [0.45, 1.15, 0.72], ss(u, 0.08, 0.24) - ss(u, 0.34, 0.46) + pega), pit: 0.15 * Math.sin(ss(u, 0.46, 0.62) * PI * 3) });
      pao1.position.y = 1.13;
      pao2.position.set(lp(0.35, -0.35, pega), 1.15 + 0.2 * Math.sin(pega * PI), lp(0.35, 0.6, pega));
    };
  },
  pombo(s) {
    rua(s);
    for (let i = 0; i < 9; i++) box(s, 0.1, 0.8, 0.08, M('#fff2dd'), -0.1 + i * 0.22, 0.4, 0);
    box(s, 2, 0.1, 0.18, M('#fff2dd'), 0.8, 0.83, 0);
    const juca = gente(s, 'juca');
    const pb = pombo(s);
    return (t, D) => {
      const u = cl(t / D);
      const raiva = ss(u, 0.05, 0.2);
      juca.ato(t, -0.75, 0.1, 0.9, { maoD: [0.55, 1.75 + 0.18 * Math.sin(t * 13) * raiva, 0.5], triste: -raiva, feliz: 0.05, tomba: 0.04 * Math.sin(t * 9) }, { n: 10 - 10 * ss(u, 0.08, 0.92), fala: u < 0.92 });
      pb.position.set(0.5, 0.88, 0);
      pb.rotation.y = PI;
      pb.cab.position.y = 0.42 + 0.03 * Math.sin(t * 5);
    };
  },
  pomboNada(s) {
    rua(s);
    for (let i = 0; i < 9; i++) box(s, 0.1, 0.8, 0.08, M('#fff2dd'), -0.1 + i * 0.22, 0.4, 0);
    box(s, 2, 0.1, 0.18, M('#fff2dd'), 0.8, 0.83, 0);
    const juca = gente(s, 'juca');
    const pb = pombo(s);
    sph(s, 0.035, M('#e8b75a'), 0.95, 0.9, 0.05);
    return (t, D) => {
      const u = cl(t / D);
      const vira = ss(u, 0.28, 0.42);
      const bica = ss(u, 0.6, 0.7) * Math.abs(Math.sin(t * 8));
      juca.ato(t, -0.6, 0.1, 0.9, { maoE: [-0.55, 1.6, 0.35], maoD: [0.55, 1.6 + 0.2 * Math.sin(t * 12), 0.4], triste: -1, feliz: 0 }, { n: 0, fala: true });
      pb.position.set(0.55 + 0.12 * vira, 0.88 + 0.28 * Math.sin(vira * PI), 0);
      pb.rotation.y = lp(PI, 0, vira);
      pb.cab.position.set(0.24, 0.42 - 0.22 * bica, 0);
    };
  },
  giz(s) {
    escola(s);
    const q = folha(s, 3.3, 1.7, 660);
    q.position.set(0, 2.25, -2.0);
    const prof = gente(s, 'prof');
    const leo = gente(s, 'leo');
    const giz = box(s, 0.05, 0.16, 0.05, M('#ffffff'), 0, 0, 0);
    const frase = ['Hoje', 'vamos', 'aprender', 'sobre', 'o', 'ciclo', 'da', 'água', 'na', 'natureza', 'e…'];
    return (t, D) => {
      const u = cl(t / D);
      const n = Math.min(10, Math.floor(11 * ss(u, 0.04, 0.68)));
      const trava = u > 0.7;
      q.escreve((g, w, h) => {
        g.fillStyle = '#28594a';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++)
          texto(g, frase[i], 130 + (i % 3) * 200, 70 + Math.floor(i / 3) * 78, 58, '#f4f1e6');
      });
      const x = -0.75 + 0.45 * (n % 3) + 0.06 * Math.sin(t * 14);
      const y = 2.5 - 0.22 * Math.floor(n / 3);
      prof.ato(t, x - 0.35, -1.35, PI - 0.5, {}, { n: 10 - n });
      prof.pose(t, { maoD: prof.alvo(x, trava ? 2.0 : y, -1.9), olha: trava ? 0.9 : 0, triste: trava ? 0.8 : 0 });
      prof.r.updateMatrixWorld(true);
      giz.position.copy(prof.c.localToWorld(prof.mR.clone()));
      giz.rotation.z = trava ? 1.2 : 0.4;
      if (u > 0.82) giz.position.y = Math.max(0.08, giz.position.y - (u - 0.82) * 14);
      leo.ato(t, 0.85, 0.5, PI + 0.3, { senta: 1, olha: 0.4 * ss(u, 0.75, 0.9) });
    };
  },
  leoUm(s) {
    const bola = patio(s);
    const leo = gente(s, 'leo');
    const davi = gente(s, 'davi');
    return (t, D) => {
      const u = cl(t / D);
      const k = ss(u, 0, 0.72);
      leo.ato(t, lp(-1.2, -0.15, k), 0.4, 0.8, { anda: u < 0.72, maoD: entre(DESCE_D, [0.1, 1.72, 0.6], ss(u, 0.15, 0.35)), feliz: 0.8 }, { n: 1 });
      davi.ato(t, 0.9, -0.8, -0.7, { maoD: [0.7, 1.6, 0.3], maoE: [-0.6, 1.1, 0.4], olha: -0.2 });
      const x = lp(-0.6, 0.35, k);
      bola.position.set(x, 0.17, 0.65);
      bola.rotation.z = -x * 5;
    };
  },
  gol(s) {
    const bola = patio(s);
    const leo = gente(s, 'leo');
    const davi = gente(s, 'davi');
    const som = anel(s);
    som.position.set(0, 2.25, 0.4);
    return (t, D) => {
      const u = cl(t / D);
      const chute = ss(u, 0.0, 0.14);
      const voo = ss(u, 0.12, 0.38);
      const pula = u > 0.38 ? Math.abs(Math.sin((u - 0.38) * 13)) * 0.3 : 0;
      const braco = ss(u, 0.36, 0.46);
      const pose = { maoE: entre(DESCE_E, [-0.65, 2.1, 0.2], braco), maoD: entre(DESCE_D, [0.65, 2.1, 0.2], braco), feliz: 1, pulo: pula };
      leo.ato(t, -0.65, 0.5, lp(PI - 0.6, 0.45, braco), { ...pose, tomba: -0.12 * Math.sin(chute * PI) }, { n: 1, fala: u > 0.4 && u < 0.62 });
      davi.ato(t, 0.55, 0.35, -0.45, pose, { n: 6, fala: u > 0.4 && u < 0.62 });
      bola.position.set(lp(-0.35, 1.5, voo), 0.17 + 1.1 * Math.sin(voo * PI * 0.75), lp(0.55, -1.9, voo));
      bola.rotation.x = -t * 8 * (u < 0.38 ? 1 : 0);
      som.pulsa(cl((u - 0.42) * 2.6), 1);
    };
  },
  guiche(s) {
    guiche(s, 9);
    const mae = gente(s, 'mae');
    const fila = ['homem', 'freguesa', 'padeiro'].map((n) => gente(s, n));
    const bl = bilhete(s);
    return (t, D) => {
      const u = cl(t / D);
      const ciclo = (u * 3) % 1;
      const vez = Math.min(2, Math.floor(u * 3));
      const da = ss(ciclo, 0.2, 0.5) - ss(ciclo, 0.7, 0.9);
      mae.ato(t, 0, -0.05, 0.1, { maoD: entre([0.4, 1.1, 0.5], [0.45, 1.18, 0.84], da), olha: 0.15, feliz: 0.9 }, { n: 10 - 8 * ss(u, 0.05, 0.95), fala: ciclo < 0.65 });
      fila.forEach((p, i) => {
        const pos = i - vez;
        const anda = ss(ciclo, 0.75, 1);
        const x = pos < 0 ? 2.4 : pos === 0 ? lp(0.75, 2.4, anda) : lp(0.75 + pos * 0.9, 0.75 + (pos - 1) * 0.9, anda);
        p.ato(t, x, 1.55 + pos * 0.1, pos === 0 && anda > 0 ? 1.5 : PI + 0.6, { anda: anda > 0 && anda < 1, maoE: pos === 0 ? entre(DESCE_E, [-0.4, 1.1, 0.7], da) : DESCE_E });
      });
      bl.position.set(lp(0.45, 0.6, ss(ciclo, 0.35, 0.6)), 1.14, lp(0.65, 1.0, ss(ciclo, 0.35, 0.6)));
      bl.visible = ciclo > 0.15 && ciclo < 0.75;
    };
  },
  plataforma(s) {
    guiche(s, 5);
    const mae = gente(s, 'mae');
    return (t, D) => {
      const u = cl(t / D);
      mae.ato(t, 0, 0.1, 0.05, { maoD: [0.75, 1.55 + 0.08 * Math.sin(t * 6), 0.5], maoE: [-0.4, 1.1, 0.5], feliz: 0.95 }, { n: 5 - 4 * ss(u, 0.08, 0.85), fala: u < 0.86 });
    };
  },
  plataformaFim(s) {
    guiche(s, 5);
    const mae = gente(s, 'mae');
    return (t, D) => {
      const u = cl(t / D);
      const fim = ss(u, 0.35, 0.65);
      mae.ato(t, 0, 0.1, 0.05, { maoD: entre([0.75, 1.55, 0.5], [0.4, 1.1, 0.45], fim), maoE: [-0.4, 1.1, 0.5], feliz: lp(0.95, 0.15, fim), triste: fim, pit: 0.2 * fim }, { n: 1 - ss(u, 0.1, 0.35) });
    };
  },
  chegada(s) {
    interior(s, { parede: '#5a6f8f', noite: true });
    box(s, 1.25, 2.9, 0.06, M('#20264a'), -1.05, 1.45, -2.06);
    const porta = grupo(s, -1.65, 0, -2.0);
    box(porta, 1.2, 2.85, 0.08, M('#8a5a40'), 0.6, 1.43, 0);
    sph(porta, 0.06, M('#ffd166'), 1.05, 1.4, 0.08);
    abajur(s, 1.6, 0, -1.3, 8);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    box(mae.c, 0.22, 0.34, 0.3, M('#3b3550'), -0.5, 0.88, 0);
    return (t, D) => {
      const u = cl(t / D);
      porta.rotation.y = -1.5 * ss(u, 0, 0.18);
      const k = ss(u, 0.05, 0.4);
      const carinho = ss(u, 0.68, 0.82);
      mae.ato(t, lp(-1.1, -0.35, k), lp(-1.7, 0.2, k), lp(0.2, 1.1, ss(u, 0.35, 0.5)), { anda: u > 0.05 && u < 0.4, feliz: 0.35, triste: 0.7, pit: 0.22 * ss(u, 0.5, 0.65) }, { n: 0, fala: u > 0.48 && u < 0.62 });
      const xb = lp(1.5, 0.45, ss(u, 0.1, 0.46));
      bia.ato(t, xb, 0.3, -1.25, { anda: u > 0.1 && u < 0.46, maoD: entre(DESCE_D, [0.3, 1.4, 0.7], ss(u, 0.44, 0.55)), feliz: lp(1, 0.25, carinho), triste: carinho });
      if (carinho > 0) {
        const c = mae.alvo(0.33, 1.65 + 0.05 * Math.sin(t * 5), 0.35);
        mae.pose(t, { maoD: entre(DESCE_D, c, carinho), triste: 0.7, feliz: 0.5, pit: 0.25 });
      }
    };
  },
  antes(s) {
    const q = dupla(s, false);
    return (t, D) => {
      const u = cl(t / D);
      q.p(t, { fm: u < 0.85, juntar: ss(u, 0.3, 0.7), mae: { feliz: 1 }, bia: { feliz: 1, tomba: -0.12 * ss(u, 0.4, 0.7) } });
      q.lv.folheia(ss(u, 0.55, 0.85));
    };
  },
  toques(s) {
    const q = dupla(s, false);
    const an = anel(s);
    an.rotation.x = -PI / 2 + 0.4;
    return (t, D) => {
      const u = cl(t / D);
      const k = cl((u - 0.34) / 0.54) * 3;
      const sobe = u > 0.34 && u < 0.88 ? Math.abs(Math.sin(k * PI)) : 1;
      q.p(t, { fm: u < 0.9, juntar: 0.6 });
      const toque = [0.18, 1.04 + 0.25 * sobe, 0.62];
      q.mae.pose(t, { senta: 1, olha: -0.35, pit: 0.2, feliz: 0.9, maoE: q.mae.alvo(...toque), maoD: [0.45, 0.8, 0.4] });
      an.position.set(0.18, 1.06, 0.62);
      an.pulsa(u > 0.34 && u < 0.92 ? (k % 1) * 1.4 : 0, 0.4);
    };
  },
  marcador(s) {
    const luz = quarto(s, true);
    const lv = livro(s);
    lv.paginas.forEach((p) => (p.visible = false));
    box(s, 0.8, 0.1, 0.52, M('#fff3dc'), 0, 0.88, 0.3);
    box(s, 0.9, 0.86, 0.7, M('#b5673f'), 0, 0.4, 0.3);
    const bq = barquinho(s);
    return (t, D) => {
      const u = cl(t / D);
      lv.position.set(0, 0.96, 0.3);
      lv.rotation.y = 0.12;
      lv.vira.visible = false;
      bq.position.set(0.2, 1.08 + 0.015 * Math.sin(t * 2), 0.56);
      bq.rotation.set(0, 0, 0.12 * Math.sin(t * 1.4));
      luz.intensity = lp(10, 3, ss(u, 0.3, 0.9));
    };
  },
  noites(s) {
    quarto(s, true);
    const q = folha(s, 1.9, 1.2, 570);
    q.position.set(-0.35, 1.85, -2.05);
    const bia = gente(s, 'bia');
    const lv = livro(s);
    lv.position.set(0.75, 0.64, -0.2);
    return (t, D) => {
      const u = cl(t / D);
      const n = u < 0.35 ? 40 : 41;
      q.escreve((g, w, h) => {
        g.fillStyle = '#4d6a8c';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#fff6e6';
        g.lineWidth = 5;
        for (let i = 0; i < n; i++) {
          const x = 30 + (i % 14) * 38;
          const y = 40 + Math.floor(i / 14) * 100;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 6, y + 65);
          g.stroke();
        }
      });
      const vira = ss(u, 0.52, 0.72);
      bia.ato(t, -0.15, -0.9, lp(PI + 0.1, 0.9, vira), { feliz: 0.2, triste: 0.8 }, { y: 0.15 });
      if (vira < 0.1) bia.pose(t, { maoD: bia.alvo(0.4, 1.65 - 0.25 * ss(u, 0.2, 0.38), -1.6), triste: 0.6 });
    };
  },
  plano1(s) {
    const luz = quarto(s, false);
    const bia = gente(s, 'bia');
    return (t, D) => {
      const u = cl(t / D);
      const levanta = ss(u, 0.05, 0.28);
      const junta = ss(u, 0.35, 0.6);
      bia.ato(t, 0, 0.05, 0, { senta: 1, maoE: entre(DESCE_E, [-0.22, 1.25, 0.55], junta), maoD: entre(DESCE_D, [0.22, 1.25, 0.55], junta), pit: lp(0.3, -0.05, ss(u, 0.65, 0.8)), feliz: lp(0.3, 1, ss(u, 0.6, 0.8)), pulo: 0.08 * levanta + 0.1 * Math.sin(ss(u, 0.68, 0.82) * PI) }, { y: 0.18 });
      luz.intensity = 5;
    };
  },
  topada(s) {
    interior(s, { parede: '#e9b98a' });
    box(s, 0.6, 0.1, 0.6, M('#8a4d30'), 0.55, 0.55, 0.3);
    box(s, 0.6, 0.8, 0.1, M('#8a4d30'), 0.55, 0.98, 0.02);
    for (const x of [0.3, 0.8]) for (const z of [0.08, 0.52]) box(s, 0.08, 0.52, 0.08, M('#8a4d30'), x, 0.26, z);
    const bia = gente(s, 'bia');
    const ai = glow(s, '#ff7a5c', 0.5, 0.25, 0.2, 0.55, 0);
    return (t, D) => {
      const u = cl(t / D);
      const dor = ss(u, 0.4, 0.46);
      const pula = dor * (1 - ss(u, 0.84, 0.95));
      const x = u < 0.4 ? lp(-1.3, -0.02, ss(u, 0, 0.4)) : -0.02 - 0.45 * ss(u, 0.44, 0.65);
      bia.ato(t, x, 0.35, lp(1.3, 0.15, dor), { anda: u < 0.4, maoD: entre(DESCE_D, [0.08, 1.72, 0.62], dor), maoE: entre(DESCE_E, [-0.7, 1.4, 0.2], dor), fecha: pula > 0.6 ? 1 : 0, feliz: lp(0.7, 0.05, dor), pulo: pula * Math.abs(Math.sin(t * 10)) * 0.2, tomba: 0.15 * pula * Math.sin(t * 10) });
      ai.material.opacity = u > 0.4 && u < 0.6 ? 1 - (u - 0.4) * 5 : 0;
    };
  },
  entrega(s) {
    cozinha(s, true);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    const bolinha = glow(s, OURO, 0.4, 0, 0, 0, 1);
    return (t, D) => {
      const u = cl(t / D);
      const abaixa = ss(u, 0.15, 0.4);
      const leva = ss(u, 0.35, 0.82);
      mae.ato(t, 0.6, -0.5, -0.8, { pit: 0.35 * abaixa, tomba: 0.12 * abaixa, feliz: 0.7, olha: -0.2 }, { n: 0 });
      bia.ato(t, -0.55, -0.15, 1.0, { maoD: entre([0.2, 1.4, 0.55], [0.35, 1.75, 0.7], leva), feliz: 0.8, pulo: 0.06 * ss(u, 0.5, 0.8) }, { n: u > 0.3 ? 9 : 10 });
      const mao = [lp(-0.25, 0.15, leva), lp(1.05, 1.45, leva), lp(0.25, -0.15, leva)];
      bolinha.position.set(...mao);
      bolinha.material.opacity = ss(u, 0.28, 0.34);
    };
  },
  voltam(s) {
    cozinha(s, true);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    const bolinha = glow(s, OURO, 0.42, 0, 0, 0, 1);
    return (t, D) => {
      const u = cl(t / D);
      const v = ss(u, 0.12, 0.65);
      const cai = ss(u, 0.65, 0.82);
      mae.ato(t, 0.55, -0.4, -0.75, { pit: 0.3, triste: cai, feliz: lp(0.7, 0.25, cai), maoE: entre(DESCE_E, [-0.4, 1.3, 0.5], ss(u, 0.2, 0.4)) }, { n: 0 });
      bia.ato(t, -0.5, -0.1, 0.9, { pit: 0.28 * cai, triste: cai, feliz: lp(0.8, 0.15, cai), tomba: 0 }, { n: u < 0.65 ? 9 : 10 });
      bolinha.position.set(lp(0.25, -0.3, v), lp(1.45, 1.05, v) + Math.sin(v * PI) * 0.75, lp(-0.1, 0.15, v));
      bolinha.visible = u < 0.66;
    };
  },
  carta(s) {
    cozinha(s);
    const bia = gente(s, 'bia');
    const q = box(s, 0.8, 0.012, 0.55, M('#fff6e6'), 0, 0.918, 0.65);
    const lapis = cyl(s, 0.025, 0.025, 0.42, M('#ffd166'), 0, 0, 0);
    return (t, D) => {
      const u = cl(t / D);
      const desce = ss(u, 0.25, 0.5);
      bia.ato(t, 0, 0, 0, { senta: 1, pit: 0.25 * desce, feliz: 0.8, maoE: [-0.4, 1.15, 0.65], maoD: [lp(0.55, 0.15, desce) + 0.06 * Math.sin(t * 11) * desce, lp(1.5, 1.12, desce), 0.75] }, { y: 0.25 });
      lapis.position.set(bia.mR.x * 0.76, 0.25 + (bia.mR.y + bia.c.position.y) * 0.76 + 0.06, bia.mR.z * 0.76);
      lapis.rotation.z = -0.5;
      q.position.x = lp(1.2, 0, ss(u, 0, 0.2));
    };
  },
  cartaTexto(s) {
    cozinha(s);
    const bia = gente(s, 'bia');
    const q = folha(s, 1.1, 0.82, 550);
    q.rotation.x = -PI / 2;
    q.position.set(0, 0.925, 0.68);
    const lapis = cyl(s, 0.022, 0.006, 0.4, M('#ffd166'), 0, 0, 0);
    const pal = ['Mãe,', 'sinto', 'falta', 'da', 'sua', 'voz.', 'Lê', 'pra', 'mim', 'o'];
    const onde = [[110, 90], [270, 90], [420, 90], [90, 185], [200, 185], [350, 185], [100, 280], [210, 280], [340, 280], [450, 280]];
    return (t, D) => {
      const u = cl(t / D);
      const v = 10 * cl((u - 0.03) / 0.85);
      const n = Math.min(10, Math.ceil(v));
      q.escreve((g, w, h) => {
        g.fillStyle = '#fff6e6';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#b9d4e8';
        for (let i = 0; i < 4; i++) g.fillRect(20, 110 + i * 95, w - 40, 3);
        for (let i = 0; i < n; i++) texto(g, pal[i], onde[i][0], onde[i][1], 74, '#3a2f52');
      });
      const [px, py] = onde[Math.max(0, n - 1)];
      const wx = (px / 550 - 0.5) * 1.1;
      const wz = 0.68 + (py / 410 - 0.5) * 0.82;
      lapis.position.set(wx + 0.16 + 0.02 * Math.sin(t * 16), 1.09, wz);
      lapis.rotation.z = -0.9;
      bia.ato(t, 0, -0.05, 0, { senta: 1, pit: 0.22, feliz: 0.6, maoE: [-0.45, 1.15, 0.6], maoD: [0.35 + wx * 0.5, 1.15, 0.65] }, { y: 0.25, n: 10 - v });
    };
  },
  lapis(s) {
    cozinha(s);
    const bia = gente(s, 'bia');
    box(s, 0.8, 0.012, 0.55, M('#fff6e6'), 0, 0.918, 0.65);
    const lapis = cyl(s, 0.025, 0.025, 0.42, M('#ffd166'), 0, 0, 0);
    const ponta = mesh(s, new T.ConeGeometry(0.03, 0.09, 10), M('#3a2f52'), 0, 0, 0);
    return (t, D) => {
      const u = cl(t / D);
      const risca = u < 0.55 ? 1 : 0;
      const parou = ss(u, 0.55, 0.68);
      const rx = 0.16 * Math.sin(t * 22) * risca;
      bia.ato(t, 0, 0, 0, { senta: 1, pit: lp(0.28, 0, parou), triste: 0.6, feliz: 0.1, olha: 0.25 * Math.sin(ss(u, 0.75, 1) * PI * 2), maoE: [-0.4, 1.15, 0.65], maoD: [0.2 + rx, lp(1.12, 1.6, parou), 0.72] }, { y: 0.25, n: 0 });
      lapis.position.set(bia.mR.x * 0.76, 0.25 + (bia.mR.y + bia.c.position.y) * 0.76 + 0.06, bia.mR.z * 0.76);
      lapis.rotation.z = -0.5 + rx;
      const q = ss(u, 0.52, 0.72);
      ponta.position.set(0.2 + 0.5 * q, q > 0 ? 0.95 + 0.5 * Math.sin(q * PI) : 0.95, 0.75 + 0.2 * q);
      ponta.rotation.z = 2.6 + q * 7;
    };
  },
  beijo(s) {
    cozinha(s, true);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    const q = box(s, 0.42, 0.3, 0.015, M('#fff6e6'), 0, 0, 0);
    const amor = glow(s, '#ff8a9c', 0.6, 0, 0, 0, 0);
    return (t, D) => {
      const u = cl(t / D);
      const boca = ss(u, 0.25, 0.4) - ss(u, 0.5, 0.62);
      const peito = ss(u, 0.52, 0.68);
      const m = entre(entre([0, 1.3, 0.6], [0, 1.9, 0.68], boca), [0, 1.25, 0.46], peito);
      mae.ato(t, 0.35, -0.3, -0.45, { maoE: [m[0] - 0.16, m[1], m[2]], maoD: [m[0] + 0.16, m[1], m[2]], fecha: boca > 0.7 || peito > 0.8 ? 1 : 0, pit: 0.2, triste: peito, feliz: 0.6 }, { n: 0 });
      mae.r.updateMatrixWorld(true);
      q.position.copy(mae.c.localToWorld(mae.mL.clone().add(mae.mR).multiplyScalar(0.5)));
      q.rotation.y = -0.45;
      bia.ato(t, -0.6, 0.15, 0.95, { pit: lp(-0.05, 0.25, ss(u, 0.75, 0.9)), feliz: lp(0.75, 0.2, ss(u, 0.75, 0.9)), triste: ss(u, 0.75, 0.9) }, { n: 0 });
      amor.position.set(0.25, 2.5 + 0.3 * ss(u, 0.4, 0.75), 0.4);
      amor.material.opacity = u > 0.4 && u < 0.75 ? 0.9 : 0;
    };
  },
  plano3(s) {
    const { maco } = guiche(s, 8);
    const caixa = box(s, 0.8, 0.45, 0.6, M('#c9946b'), 0, 0.22, 0);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    return (t, D) => {
      const u = cl(t / D);
      const puxa = ss(u, 0, 0.32);
      const sobe = ss(u, 0.36, 0.55);
      caixa.position.set(lp(-2, -0.35, puxa), 0.22, -0.05);
      bia.ato(t, lp(-2.5, -0.35, Math.max(puxa, sobe)) - (u < 0.34 ? 0.15 : 0), -0.05, lp(1.3, 0.1, sobe), { anda: u < 0.32, maoD: entre(DESCE_D, [0.3, 1.15, 0.78], ss(u, 0.6, 0.75)), feliz: 0.95 }, { y: 0.45 * sobe + 0.15 * Math.sin(sobe * PI) });
      mae.ato(t, 0.65, -0.2, -0.6, { maoD: entre(DESCE_D, [0.1, 1.5, 0.55], ss(u, 0.68, 0.82)), feliz: 0.5, olha: -0.2, pit: 0.12 }, { n: 7 });
      maco.position.set(-0.55, 1.06 + 0.15 * ss(u, 0.75, 0.9), 0.62);
    };
  },
  vendas(s) {
    guiche(s, 10);
    box(s, 0.8, 0.45, 0.6, M('#c9946b'), -0.15, 0.22, -0.05);
    const bia = gente(s, 'bia');
    const mae = gente(s, 'mae');
    const a = gente(s, 'homem');
    const b = gente(s, 'freguesa');
    const bls = [bilhete(s), bilhete(s), bilhete(s)];
    return (t, D) => {
      const u = cl(t / D);
      const lado = Math.sin(u * PI * 5);
      bia.ato(t, -0.15, -0.05, 0.25 * lado, { maoD: lado > 0 ? [0.85, 1.5, 0.45] : [0.4, 1.2, 0.6], maoE: lado < 0 ? [-0.85, 1.5, 0.45] : [-0.4, 1.2, 0.6], feliz: 0.9, olha: 0.3 * lado }, { y: 0.45, n: 10 - 7 * ss(u, 0.02, 0.98), fala: true });
      mae.ato(t, 0.85, -0.7, -0.5, { maoD: [0.15, 1.55, 0.55], feliz: 0.4, triste: 0.4 }, { n: 7 });
      a.ato(t, lp(1.9, 0.85, ss(u, 0, 0.25)), 1.65, PI + 0.5, { anda: u < 0.25, maoE: [-0.4, 1.3, 0.7] });
      b.ato(t, lp(-2.1, -0.9, ss(u, 0.2, 0.45)), 1.7, PI - 0.5, { anda: u > 0.2 && u < 0.45, maoD: [0.4, 1.4, 0.7] });
      bls.forEach((q, i) => {
        const k = cl(u * 3.3 - i);
        q.visible = k > 0 && k < 1;
        q.position.set(lp(-0.1, i % 2 ? -0.8 : 0.8, k), 1.2 + Math.sin(k * PI) * 0.4, lp(0.4, 1.4, k));
        q.rotation.y = k * 5;
      });
    };
  },
  fila(s) {
    const { ponteiro, maco } = guiche(s, 12);
    box(s, 0.8, 0.45, 0.6, M('#c9946b'), -0.15, 0.22, -0.05);
    const bia = gente(s, 'bia');
    const fila = ['homem', 'freguesa', 'juca', 'padeiro', 'prof'].map((n) => gente(s, n));
    return (t, D) => {
      const u = cl(t / D);
      ponteiro.rotation.z = lp(0.5, 0, ss(u, 0, 0.2));
      maco.position.y = 1.06;
      bia.ato(t, -0.15, -0.05, 0.35, { maoD: entre([0.4, 1.2, 0.6], [0.12, 1.75, 0.6], ss(u, 0.25, 0.45)), triste: 1, feliz: 0.05, olha: 0.5 * ss(u, 0.55, 0.75) }, { y: 0.45, n: 0, fala: u > 0.12 && u < 0.3 });
      fila.forEach((p, i) => {
        const bravo = ss(u, 0.35 + i * 0.07, 0.5 + i * 0.07);
        p.ato(t, 1.0 + i * 0.4 - 0.8 * (i % 2), 1.6 - i * 0.75 + (i === 0 ? 0 : 0.2), i ? -0.9 : PI + 0.6, { maoD: entre(DESCE_D, [0.3, 1.25, 0.55], bravo), tomba: 0.08 * bravo * Math.sin(t * 7 + i), triste: -bravo, feliz: lp(0.6, 0.05, bravo) });
        if (i) p.r.position.set(1.7 + 0.5 * (i - 1), 0, 1.2 - (i - 1) * 1.1);
      });
    };
  },
  grito(s) {
    guiche(s, 12);
    box(s, 0.8, 0.45, 0.6, M('#c9946b'), -0.4, 0.22, -0.05);
    const bia = gente(s, 'bia');
    const mae = gente(s, 'mae');
    const h = gente(s, 'homem');
    const som = anel(s, '#ff7a5c');
    return (t, D) => {
      const u = cl(t / D);
      const bate = ss(u, 0.08, 0.18);
      const recua = ss(u, 0.18, 0.32);
      const levanta = ss(u, 0.58, 0.78);
      h.ato(t, 0.65, 1.45, PI + 0.55, { maoE: [-0.45, lp(1.9, 1.05, bate), 0.62], maoD: [0.6, 1.7 + 0.15 * Math.sin(t * 14), 0.4], triste: -1, feliz: 0, tomba: 0.05 * Math.sin(t * 10) }, { fala: u > 0.12 && u < 0.85 });
      bia.ato(t, -0.4, -0.05 - 0.35 * recua, 0.35, { maoE: [-0.2, 1.4, 0.5], maoD: [0.2, 1.4, 0.5], triste: 1, feliz: 0.05, pit: 0.15 * recua, tomba: -0.08 * recua }, { y: 0.45, n: 0 });
      mae.ato(t, lp(1.15, 0.28, levanta), -0.25, -0.35, { senta: 1 - levanta, feliz: 0.25, triste: -0.5 * levanta, olha: 0.3, maoE: entre(DESCE_E, [-0.75, 1.3, 0.35], levanta) }, { n: 5 });
      som.position.set(0.5, 2.1, 1.2);
      som.pulsa(cl((u - 0.14) * 2.5), 1.1);
    };
  },
  defesaAntes(s) {
    guiche(s, 12);
    box(s, 0.8, 0.45, 0.6, M('#c9946b'), -0.4, 0.22, -0.05);
    const bia = gente(s, 'bia');
    const mae = gente(s, 'mae');
    const h = gente(s, 'homem');
    return (t, D) => {
      const u = cl(t / D);
      const abraca = ss(u, 0.1, 0.55);
      bia.ato(t, -0.4, -0.15, 0.3, { olha: 0.45 * abraca, pit: -0.15 * abraca, triste: 0.9, feliz: 0.08 }, { y: 0.45, n: 0 });
      mae.ato(t, lp(0.5, 0.25, abraca), -0.2, 0.05, { feliz: 0.25, triste: -0.5, maoE: entre(DESCE_E, [-0.75, 1.35, 0.15], abraca), pulo: 0.03 * Math.sin(ss(u, 0.65, 0.9) * PI) }, { n: 5 });
      h.ato(t, 0.8, 1.6, PI + 0.5, { maoD: [0.6, 1.6 + 0.15 * Math.sin(t * 13), 0.4], triste: -1, feliz: 0 }, { fala: u < 0.7 });
    };
  },
  defesa(s) {
    guiche(s, 12);
    box(s, 0.8, 0.45, 0.6, M('#c9946b'), -0.4, 0.22, -0.05);
    const bia = gente(s, 'bia');
    const mae = gente(s, 'mae');
    const h = gente(s, 'homem');
    return (t, D) => {
      const u = cl(t / D);
      const calma = ss(u, 0.72, 0.9);
      bia.ato(t, -0.4, -0.15, 0.3, { olha: 0.45, pit: -0.15, triste: 0.7, feliz: lp(0.1, 0.5, calma) }, { y: 0.45, n: 0 });
      mae.ato(t, 0.25, -0.2, 0.05, { feliz: 0.25, triste: -0.35, maoE: [-0.75, 1.35, 0.15] }, { n: 5 * (1 - ss(u, 0.08, 0.85)), fala: u < 0.86 });
      h.ato(t, 0.8, 1.6, PI + 0.5, { maoD: entre([0.6, 1.6, 0.4], DESCE_D, calma), triste: lp(-1, 0.8, calma), feliz: 0.1, pit: 0.35 * calma });
    };
  },
  nada(s) {
    rua(s, true);
    box(s, 2.6, 0.12, 0.7, M('#b5673f'), 0, 0.5, -0.15);
    box(s, 2.6, 0.5, 0.1, M('#b5673f'), 0, 1.0, -0.52);
    for (const x of [-1.1, 1.1]) box(s, 0.12, 0.5, 0.6, M('#3b3550'), x, 0.25, -0.15);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    return (t, D) => {
      const u = cl(t / D);
      const chega = ss(u, 0.62, 0.85);
      mae.ato(t, 0.5, 0, lp(0.2, -0.15, chega), { senta: 1, pit: 0.25, triste: 1, feliz: 0.1, olha: lp(0.35, -0.2, chega), maoE: [-0.25, 0.85, 0.5], maoD: [0.25, 0.85, 0.5] }, { n: 0 });
      bia.ato(t, lp(-0.65, -0.18, chega), 0.02, 0, { senta: 1, pit: 0.2, triste: 1, feliz: 0.1, olha: lp(-0.35, 0.15, chega), tomba: -0.22 * chega, maoE: [-0.3, 0.85, 0.5], maoD: [0.3, 0.85, 0.5] }, { n: 0, y: 0.16 });
    };
  },
  janela(s) {
    s.background = grad('#f1a27a', '#ffe2b8');
    luzes(s, { ceu: '#ffe8d0', chao: '#5c4a70', hi: 1.2, sol: '#ffd0a0', si: 2.0, pos: [3, 7, 7] });
    box(s, 20, 0.2, 10, M('#55506a'), 0, -0.1, 0);
    // rua que passa do lado de fora
    const fora = grupo(s, 0, 0, -3);
    for (let i = 0; i < 12; i++) {
      box(fora, 1.5, 2.2 + (i % 3) * 0.5, 0.4, M(['#e4876b', '#6fa89c', '#8c7ab8'][i % 3]), -8 + i * 1.7, 1.2, -1.4);
    }
    const leo = gente(s, 'leo');
    const davi = gente(s, 'davi');
    const bola = grupo(s);
    sph(bola, 0.15, M('#fff6e6'), 0, 0, 0);
    // lateral do onibus, em primeiro plano
    box(s, 8, 1.0, 0.2, M('#e4604e'), 0, 0.5, 0);
    box(s, 8, 0.6, 0.2, M('#e4604e'), 0, 3.15, 0);
    for (const x of [-1.25, 1.25]) box(s, 0.14, 2, 0.2, M('#3b3550'), x, 1.9, 0);
    const bia = gente(s, 'bia');
    return (t, D) => {
      const u = cl(t / D);
      const passa = lp(1.3, -0.5, u);
      fora.position.x = lp(2.5, -2.5, u);
      const grita = u > 0.62;
      const pose = grita ? { maoE: [-0.65, 2.1, 0.2], maoD: [0.65, 2.1, 0.2], feliz: 1, pulo: Math.abs(Math.sin(t * 8)) * 0.25 } : { feliz: 0.8, anda: true };
      leo.ato(t, passa - 0.45, -2, 0.5, pose, { n: 1, fala: grita });
      davi.ato(t, passa + 0.45, -2, -0.5, pose, { n: 6, fala: grita });
      bola.position.set(passa + 0.3 * Math.sin(t * 5), 0.15, -1.7);
      const olha = ss(u, 0.3, 0.55);
      bia.ato(t, -0.75, -0.65, lp(0.1, 1.6, olha), { olha: 0.4 * olha, feliz: lp(0.15, 0.6, olha), triste: 1 - olha }, { y: 0.4, n: 0 });
    };
  },
  percebe(s) {
    s.background = grad('#2b2a58', '#8a5a80');
    luzes(s, { ceu: '#c8c8ff', chao: '#4a3558', hi: 1.1, sol: '#ffd0a0', si: 1.8, pos: [3, 7, 7] });
    const bia = gente(s, 'bia');
    const memoria = grupo(s, 0.75, 2.35, -0.5);
    const leo = gente(memoria, 'leo');
    leo.r.scale.setScalar(0.36);
    mesh(memoria, new T.CircleGeometry(0.62, 40), new T.MeshBasicMaterial({ color: '#ffe8b8' }), 0, 0.45, -0.35, false);
    const halo = anel(memoria);
    for (const x of [-1.1, 1.1]) box(s, 0.12, 3.5, 0.1, M('#3b3550'), x, 1.75, 0.6);
    return (t, D) => {
      const u = cl(t / D);
      const surpresa = ss(u, 0.6, 0.7);
      bia.ato(t, -0.2, 0, lp(0.5, 0, surpresa), { maoE: [-0.55, 1.35, 0.6], maoD: [0.55, 1.35, 0.6], pit: -0.12 * surpresa, feliz: lp(0.35, 1, ss(u, 0.75, 0.9)), pulo: 0.1 * Math.sin(ss(u, 0.62, 0.8) * PI) }, { n: 0, y: 0.1 });
      memoria.scale.setScalar(Math.max(0.01, back(u, 0.12, 0.35)));
      leo.pose(t, { maoE: [-0.65, 2.1, 0.2], maoD: [0.65, 2.1, 0.2], feliz: 1 });
      leo.luzes(1);
      leo.boca(t, u < 0.6);
      halo.position.set(0, 0.52, 0.25);
      halo.pulsa(u > 0.5 ? (t * 1.4) % 1 : 0, 0.35);
    };
  },
  duasVozes(s) {
    const bola = patio(s);
    const leo = gente(s, 'leo');
    const davi = gente(s, 'davi');
    const q = folha(s, 1.4, 0.6, 420);
    q.material.transparent = true;
    q.escreve((g, w, h) => {
      g.clearRect(0, 0, w, h);
      texto(g, 'GOL!', w / 2, h * 0.8, 150, OURO, 'Anton');
    });
    q.material.emissive.set('#ffffff');
    q.material.emissiveMap = q.material.map;
    const s1 = anel(s);
    const s2 = anel(s);
    return (t, D) => {
      const u = cl(t / D);
      const fala = u > 0.18 && u < 0.6;
      leo.ato(t, -0.65, 0.2, 0.85, { feliz: 1, maoD: [0.55, 1.5, 0.5] }, { n: 1, fala });
      davi.ato(t, 0.65, 0.2, -0.85, { feliz: 1, maoE: [-0.55, 1.5, 0.5] }, { n: 6, fala });
      const k = back(u, 0.22, 0.48);
      q.visible = u > 0.22;
      q.position.set(0, 2.15 + 0.35 * ss(u, 0.3, 1), 0.4);
      q.scale.setScalar(Math.max(0.01, k));
      s1.position.set(-0.3, 1.6, 0.6);
      s2.position.set(0.3, 1.6, 0.6);
      s1.pulsa(fala ? (u * 4) % 1 : 0, 0.7);
      s2.pulsa(fala ? (u * 4) % 1 : 0, 0.7);
      bola.position.set(0, 0.17, 0.6);
    };
  },
  abre(s) {
    const q = dupla(s, true);
    const bq = barquinho(q.lv);
    return (t, D) => {
      const u = cl(t / D);
      const abre = ss(u, 0.05, 0.35);
      const nao = ss(u, 0.62, 0.72);
      q.p(t, { nm: 0, nb: 0, mae: { maoD: entre([0.45, 0.8, 0.4], [0.15, 1.45, 0.5], ss(u, 0.48, 0.62)), olha: -0.25 + 0.4 * Math.sin(t * 7) * nao, triste: nao, feliz: 0.25 }, bia: { feliz: lp(0.9, 0.5, nao), olha: 0.4 } });
      q.lv.position.set(lp(-0.45, 0, abre), lp(0.75, 1.0, abre), 0.62);
      bq.position.set(0.15, 0.16, 0.18);
      bq.scale.setScalar(0.55);
    };
  },
  tres(s) {
    const q = dupla(s, true);
    const an = anel(s);
    an.rotation.x = -PI / 2 + 0.4;
    const bq = barquinho(q.lv);
    return (t, D) => {
      const u = cl(t / D);
      const k = cl((u - 0.24) / 0.6) * 3;
      const sobe = u > 0.24 && u < 0.84 ? Math.abs(Math.sin(k * PI)) : 1;
      q.p(t, { nm: 0, nb: 0, juntar: 0.5, mae: { olha: -0.4, pit: 0.25, feliz: lp(0.2, 0.75, u), triste: 1 - u } });
      q.bia.pose(t, { senta: 1, olha: 0.25, pit: 0.22, feliz: 0.8, maoE: [-0.45, 0.85, 0.45], maoD: q.bia.alvo(-0.14, 1.04 + 0.24 * sobe, 0.62) });
      an.position.set(-0.14, 1.06, 0.62);
      an.pulsa(u > 0.24 && u < 0.9 ? (k % 1) * 1.4 : 0, 0.4);
      bq.position.set(0.28, 0.16, 0.16);
      bq.scale.setScalar(0.5);
    };
  },
  once(s) {
    const q = dupla(s, true);
    const calor = glow(s, '#ffb45e', 2, 0, 1.6, 0.4, 0);
    const a1 = anel(s);
    return (t, D) => {
      const u = cl(t / D);
      const fala = (u > 0.2 && u < 0.4) || (u > 0.62 && u < 0.85);
      const coracao = ss(u, 0.5, 0.66);
      q.p(t, { nm: 0, nb: 0, fm: fala, fb: fala, juntar: ss(u, 0.5, 0.9), mae: { maoD: entre([0.45, 0.8, 0.4], [-0.05, 1.35, 0.46], coracao), olha: -0.5, feliz: 1, triste: 0.5 * coracao, pit: 0.05 }, bia: { olha: 0.5, feliz: 1, pit: -0.08 } });
      calor.material.opacity = 0.75 * ss(u, 0.22, 0.45);
      calor.scale.setScalar(1.2 + ss(u, 0.22, 0.9));
      a1.position.set(0, 1.75, 0.5);
      a1.pulsa(cl((u - 0.24) * 2), 1);
    };
  },
  apagadas(s) {
    const q = dupla(s, true);
    return (t, D) => {
      const u = cl(t / D);
      const ri = ss(u, 0.55, 0.72);
      q.p(t, { nm: 0, nb: 0, fm: u < 0.9, fb: u < 0.9, juntar: 0.8, mae: { olha: -0.45, feliz: 1, fecha: u > 0.72 && u < 0.86 ? 1 : 0, pit: -0.15 * Math.sin(ri * PI), pulo: 0.04 * ri * Math.abs(Math.sin(t * 9)) }, bia: { olha: 0.45, feliz: 1, pulo: 0.04 * ri * Math.abs(Math.sin(t * 9 + 1)) } });
      q.lv.folheia(ss(u, 0.35, 0.55));
    };
  },
  sabia(s) {
    const q = dupla(s, true);
    return (t, D) => {
      const u = cl(t / D);
      const linha = ss(u, 0.05, 0.55);
      q.p(t, { nm: 0, nb: 0, fm: u < 0.8, fb: u < 0.8, juntar: 1, mae: { tomba: 0.15, pit: 0.28, feliz: 1 }, bia: { tomba: -0.2, pit: 0.22, feliz: 1 } });
      q.mae.pose(t, { senta: 1, olha: -0.3, pit: 0.28, tomba: 0.14, feliz: 1, maoE: q.mae.alvo(lp(0.05, 0.32, linha), 1.08, 0.6), maoD: [0.45, 0.8, 0.4] });
      q.bia.pose(t, { senta: 1, olha: 0.3, pit: 0.22, tomba: -0.16, feliz: 1, maoE: [-0.45, 0.85, 0.45], maoD: q.bia.alvo(lp(-0.32, -0.05, linha), 1.08, 0.64) });
      q.lv.folheia(ss(u, 0.65, 0.92));
    };
  },
  barco(s) {
    const q = dupla(s, true);
    const bq = barquinho(s);
    const ondas = [];
    for (let i = 0; i < 9; i++) ondas.push(sph(s, 0.16, M('#6f8fd0'), -0.7 + i * 0.18, 0.6, 0.6, [1.1, 0.45, 1]));
    return (t, D) => {
      const u = cl(t / D);
      const nav = ss(u, 0.3, 0.88);
      q.p(t, { nm: 0, nb: 0, fm: u < 0.5, fb: u < 0.5, juntar: 0.6, mae: { feliz: 1, olha: lp(-0.45, 0.1, nav) }, bia: { feliz: 1, olha: lp(0.45, -0.1, nav) } });
      q.lv.position.set(0, 0.82, 0.62);
      q.lv.folheia(u < 0.5 ? (u * 6) % 1 : 0);
      ondas.forEach((o, i) => (o.position.y = 0.6 + 0.07 * Math.sin(t * 4 - i * 0.9) * ss(u, 0.2, 0.4)));
      bq.visible = u > 0.18;
      bq.position.set(lp(-0.55, 0.5, nav), lp(0.9, 1.15, ss(u, 0.18, 0.3)) + 0.06 * Math.sin(t * 4), 0.85);
      bq.rotation.z = 0.14 * Math.sin(t * 3.4);
    };
  },
  rua(s) {
    rua(s, true);
    const nomes = [['mae', 'bia'], ['juca', 'padeiro'], ['prof', 'leo'], ['freguesa', 'davi']];
    const pares = nomes.map(([a, b]) => [gente(s, a), gente(s, b)]);
    const onde = [[0, 1.4], [-1.55, -0.7], [1.55, -0.7], [0, -2.5]];
    const ans = onde.map(() => anel(s));
    for (const [x, z] of onde) box(s, 1.9, 0.12, 0.9, M('#8a5a40'), x, 0.06, z);
    return (t, D) => {
      const u = cl(t / D);
      pares.forEach(([a, b], i) => {
        const [x, z] = onde[i];
        const ini = 0.08 + i * 0.16;
        const fala = u > ini;
        a.ato(t, x - 0.48, z, 0.8, { feliz: 1, maoD: fala ? [0.6, 1.4, 0.5] : DESCE_D }, { n: 0, fala, y: 0.12 });
        b.ato(t, x + 0.48, z, -0.8, { feliz: 1, maoE: fala ? [-0.6, 1.4, 0.5] : DESCE_E }, { n: 0, fala, y: 0.12 });
        ans[i].position.set(x, 2.3 + 0.9 * cl((u - ini) * 1.5), z + 0.2);
        ans[i].pulsa(fala ? ((u - ini) * 3) % 1 : 0, 0.75);
      });
    };
  },
  gus(s) {
    rua(s, true);
    const [juca, pad] = juntos(s);
    for (let i = 0; i < 6; i++) box(s, 0.1, 0.6, 0.08, M('#fff2dd'), 0.75 + i * 0.22, 0.3, 0.7);
    box(s, 1.4, 0.08, 0.18, M('#fff2dd'), 1.3, 0.62, 0.7);
    const pb = pombo(s);
    const a = anel(s);
    return (t, D) => {
      const u = cl(t / D);
      const fala = u > 0.1 && u < 0.6;
      const acena = ss(u, 0.15, 0.3);
      juca.ato(t, -0.6, 0, 0.7, { feliz: 1, maoD: entre(DESCE_D, [0.6, 1.9 + 0.1 * Math.sin(t * 8), 0.4], acena) }, { n: 0, fala });
      pad.ato(t, 0.5, -0.2, -0.7, { feliz: 1, maoE: entre(DESCE_E, [-0.6, 1.9 + 0.1 * Math.sin(t * 8), 0.4], acena) }, { n: 0, fala });
      const vira = ss(u, 0.62, 0.74);
      pb.position.set(1.0, 0.66 + 0.25 * Math.sin(vira * PI), 0.7);
      pb.rotation.y = lp(PI, -0.4, vira);
      a.position.set(-0.05, 2.35, 0.3);
      a.pulsa(fala ? (u * 3) % 1 : 0, 0.8);
    };
  },
  terceiro(s) {
    const luz = quarto(s, false);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    const velho = livro(s);
    velho.position.set(-1.0, 0.65, -0.35);
    const outro = livro(s, '#3f8f6a');
    outro.position.set(-1.02, 0.78, -0.33);
    outro.rotation.y = 0.3;
    const novo = livro(s, '#3f62b8');
    return (t, D) => {
      const u = cl(t / D);
      const vem = ss(u, 0.15, 0.5);
      const ri = ss(u, 0.55, 0.65);
      mae.ato(t, 0.55, 0, -0.35, { senta: 1, feliz: 1, olha: -0.3, maoE: [-0.45, 1.05, 0.65], pit: -0.12 * ri, pulo: 0.05 * ri * Math.abs(Math.sin(t * 9)) }, { n: 10, fala: u > 0.7 });
      bia.ato(t, -0.5, 0.02, 0.4, { senta: 1, feliz: 1, olha: 0.35, maoD: entre([0.4, 1.6, 0.4], [0.75, 1.05, 0.55], vem), pulo: 0.06 * ri * Math.abs(Math.sin(t * 9 + 1)) }, { y: 0.18, n: 10, fala: u > 0.75 });
      novo.position.set(lp(-0.45, 0.22, vem), lp(1.55, 0.95, vem) + 0.25 * Math.sin(vem * PI), 0.6);
      novo.rotation.x = 0.4;
      luz.intensity = 5;
    };
  },
  janelaFim(s) {
    const lampada = quarto(s, true);
    const bq = barquinho(s);
    const mae = gente(s, 'mae');
    const bia = gente(s, 'bia');
    const aurora = new T.PointLight('#ffb070', 0, 8, 1.4);
    aurora.position.set(1.25, 2.6, -1.3);
    s.add(aurora);
    const brilho = glow(s, '#ffd9a0', 2.4, 1.25, 2.45, -1.9, 0);
    return (t, D) => {
      const u = cl(t / D);
      const dia = ss(u, 0.2, 0.75);
      bq.position.set(1.45, 1.98 + 0.012 * Math.sin(t * 2), -1.8);
      bq.scale.setScalar(1.15);
      bq.rotation.z = 0.08 * Math.sin(t * 1.8);
      aurora.intensity = 9 * dia;
      brilho.material.opacity = 0.65 * dia;
      lampada.intensity = lp(9, 3, dia);
      const n = 10 * ss(u, 0.45, 0.88);
      mae.ato(t, 0.35, -0.2, -0.2, { senta: 1, fecha: 1, tomba: 0.22, pit: 0.2, feliz: 0.85, maoE: [-0.7, 1.0, 0.45] }, { n: Math.floor(n) });
      bia.ato(t, -0.28, -0.05, 0.15, { senta: 1, fecha: 1, tomba: -0.32, pit: 0.15, feliz: 0.85 }, { y: 0.18, n: Math.floor(n) });
    };
  },
};

export function capa(s) {
  const q = dupla(s, true);
  q.p(0.5, { nm: 0, nb: 0, fm: true, fb: true, juntar: 0.7, mae: { olha: -0.4, feliz: 1 }, bia: { olha: 0.4, feliz: 1 } });
  const bq = barquinho(s);
  bq.position.set(0.02, 1.2, 0.85);
  glow(s, '#ffb45e', 2.2, 0, 1.5, 0.3, 0.55);
  return { cam: [0, 2.5, 7.4], olha: [0, 2.15, 0] };
}
