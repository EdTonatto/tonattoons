import {
  E,
  M,
  OURO,
  PI,
  T,
  V,
  back,
  banco,
  boneco,
  box,
  cl,
  cyl,
  estacao,
  estudio,
  fita,
  glow,
  grad,
  lp,
  luz,
  luzes,
  mesh,
  mic,
  po,
  pote,
  praia,
  rnd,
  sph,
  ss,
  tex,
  trem,
} from 'motor';

// personagens
const TEO = { pele: '#d99a72', cabelo: '#4a2c20', roupa: '#2f9c95', calca: '#3a3f63', estilo: 'cacho' };
const LIA = {
  pele: '#8f5a3c',
  cabelo: '#241718',
  roupa: '#ff7f6b',
  calca: '#f5e6cf',
  sapato: '#ffd166',
  estilo: 'longo',
};
const CANTOR = {
  pele: '#efc3a2',
  cabelo: '#5a3a28',
  roupa: '#5a55a8',
  calca: '#2b2b3d',
  estilo: 'curto',
  lenco: '#ffb84d',
};

export const cenarios = {
  tituloEstacao(s) {
    estacao(s);
    banco(s);
    const a = boneco(s, { ...TEO, lenco: '#ffb84d' }),
      p = pote(s),
      d = po(s, 18, '#ffd9a0');
    return (t) => {
      d(t);
      a.pose(t, {
        senta: 1,
        maoE: [-0.17, 1.05, 0.6],
        maoD: [0.17, 1.05, 0.6],
        pit: 0.22,
        feliz: 0.5,
        triste: 0.6,
      });
      p.position.set(0, 0.9, 0.62);
      p.luz.pulse(t);
    };
  },
  poteClose(s) {
    estacao(s);
    banco(s);
    const a = boneco(s, { ...TEO, lenco: '#ffb84d' }),
      p = pote(s),
      d = po(s, 18, '#ffd9a0');
    return (t) => {
      d(t);
      const k = ss(t, 1, 2.4);
      a.pose(t, {
        senta: 1,
        maoE: [-0.2, lp(1.05, 1.2, k), 0.68],
        maoD: [0.2, lp(1.05, 1.2, k), 0.68],
        pit: lp(0.24, 0.12, k),
        feliz: lp(0.4, 1, k),
        triste: 1 - k,
      });
      p.position.set(0, lp(0.92, 1.07, k), 0.72);
      p.luz.pulse(t * 1.3);
    };
  },
  praia(s) {
    const f = praia(s),
      a = boneco(s, TEO),
      b = boneco(s, LIA),
      l = luz(s, 1.5);
    [a, b].forEach((q) => q.r.scale.setScalar(0.82));
    const d = po(s, 16, '#fff0c8');
    return (t) => {
      f(t);
      d(t);
      const k = ss(t, 0, 2.6),
        an = t < 2.5;
      a.r.position.set(lp(-3.2, -1.05, k), 0, 0);
      b.r.position.set(lp(3.2, 1.05, k), 0, 0);
      a.r.rotation.y = lp(1.35, 0.75, ss(t, 2.3, 3));
      b.r.rotation.y = -lp(1.35, 0.75, ss(t, 2.3, 3));
      const w = ss(t, 3.6, 4.1),
        o = Math.sin(t * 9) * 0.16;
      a.pose(t, {
        anda: an,
        feliz: 1,
        olha: 0.35 * ss(t, 2.4, 3),
        pulo: t > 5 ? Math.abs(Math.sin(t * 7)) * 0.12 : 0,
      });
      b.pose(t + 0.2, {
        anda: an,
        feliz: 1,
        olha: -0.35 * ss(t, 2.4, 3),
        maoE: [lp(-0.5, -0.62, w), lp(0.75, 2.0, w), 0.25 + o * w],
      });
      const q = back(t, 3, 3.8);
      l.scale.setScalar(Math.max(0.001, q));
      l.position.set(0, 1.75 + Math.sin(t * 2.4) * 0.12, 0.3);
      l.pulse(t * 1.6);
      l.l.intensity *= cl(q);
    };
  },
  trem(s) {
    const f = praia(s, false);
    box(s, 30, 0.12, 3, M('#8d6a72'), 0, 0.02, -2.6);
    const v = trem();
    s.add(v);
    const b = boneco(v, LIA);
    b.r.position.set(-0.85, 0.55, -0.1);
    b.r.scale.setScalar(0.8);
    const a = boneco(s, TEO);
    a.r.scale.setScalar(0.82);
    return (t, D) => {
      f(t);
      const k = t * t * 0.42;
      v.position.set(lp(0.2, 0, 0) + k, 0.1 + Math.sin(t * 22) * 0.012, -2.6);
      const o = Math.sin(t * 10) * 0.18;
      b.pose(t, { feliz: 0.1, triste: 1, olha: -0.3 * ss(t, 1, 3), maoD: [0.42 + o, 1.95, 0.42] });
      const c = ss(t, 0.5, 2.9),
        r = t > 0.5 && t < 2.9;
      a.r.position.set(lp(-1.7, 0.75, c), 0, 0.5);
      a.r.rotation.y = lp(PI - 0.5, PI * 0.62, ss(t, 0.2, 0.8));
      const w = ss(t, 2.9, 3.3);
      a.pose(t, { anda: r, feliz: 0.1, triste: 1, maoD: [lp(0.5, 0.6, w), lp(0.75, 2.05, w), 0.1 + o * w] });
    };
  },
  guardaLuz(s) {
    const f = praia(s, false),
      a = boneco(s, TEO),
      p = pote(s, false),
      l = luz(s, 1),
      d = po(s, 18, '#fff0c8');
    a.r.scale.setScalar(0.82);
    return (t) => {
      f(t);
      d(t);
      const k = ss(t, 0.2, 2.3),
        z = ss(t, 2.3, 2.9);
      a.pose(t, {
        maoE: [-0.24, 1.12, 0.62],
        maoD: [0.24, 1.12, 0.62],
        pit: lp(-0.12, 0.2, k),
        feliz: lp(0.1, 1, ss(t, 2.4, 3.4)),
        triste: 1 - z,
      });
      p.position.set(0, 0.93, 0.58);
      l.position.set(
        lp(1.7, 0, k) + Math.sin(t * 3) * 0.12 * (1 - k),
        lp(3.1, 1.35, k) - 0.42 * z,
        lp(0, 0.58, k),
      );
      l.pulse(t);
      l.scale.setScalar(lp(1.2, 0.85, z));
    };
  },
  fitas(s) {
    estudio(s);
    const a = boneco(s, CANTOR),
      A = fita(s, 'A', '#ff7f6b'),
      B = fita(s, 'B', '#2f9c95');
    return (t) => {
      const e = back(t, 0.4, 1.1),
        e2 = back(t, 1.0, 1.7);
      A.position.set(-1.0, 3.4 + Math.sin(t * 3) * 0.12, 0.5);
      B.position.set(1.0, 3.4 + Math.sin(t * 3 + 2) * 0.12, 0.5);
      A.scale.setScalar(Math.max(0.001, e * 0.95));
      B.scale.setScalar(Math.max(0.001, e2 * 0.95));
      A.rotation.set(0, 0.2, Math.sin(t * 4) * 0.13);
      B.rotation.set(0, -0.2, -Math.sin(t * 4 + 1) * 0.13);
      A.gira(t);
      B.gira(t);
      a.pose(t, {
        olha: Math.sin(t * 1.7 + 2.6) * 0.5,
        pit: -0.22,
        feliz: 0.9,
        maoE: [-0.62, 1.5, 0.3],
        maoD: [0.62, 1.5, 0.3],
        pulo: Math.abs(Math.sin(t * 4)) * 0.05,
      });
    };
  },
  fitasJuntas(s) {
    estudio(s);
    const a = boneco(s, CANTOR),
      A = fita(s, 'A', '#ff7f6b'),
      B = fita(s, 'B', '#2f9c95'),
      gl = glow(s, OURO, 1, 0, 3.55, 0.8, 0),
      cs = [];
    for (let i = 0; i < 46; i++) {
      const m = box(
        s,
        0.11,
        0.17,
        0.02,
        M(['#ff7f6b', '#ffd166', '#2f9c95', '#fff2dd', '#8c7bea'][i % 5], { side: 2 }),
        0,
        -9,
        0,
      );
      cs.push({ m, a: rnd() * PI * 2, v: 1.2 + rnd() * 2.4, u: 2 + rnd() * 3, r: rnd() * 9 });
    }
    return (t) => {
      const k = ss(t, 0.7, 1.9),
        x = lp(1.25, 0.76, k) + (t > 1.9 ? Math.sin(cl((t - 1.9) * 3) * PI) * 0.0 : 0);
      const y = 3.55 + Math.sin(t * 3) * 0.07;
      A.position.set(-x, y, 0.5);
      B.position.set(x, y, 0.5);
      A.rotation.z = 0.13 * (1 - k);
      B.rotation.z = -0.13 * (1 - k);
      A.gira(t);
      B.gira(t);
      const f = t < 1.85 ? 0 : Math.exp(-(t - 1.85) * 1.6);
      gl.material.opacity = f;
      gl.scale.setScalar(3 + 6 * (1 - f));
      cs.forEach((c) => {
        const q = t - 1.85;
        if (q < 0) return;
        c.m.position.set(
          Math.cos(c.a) * c.v * Math.min(q, 1.4) * 1.0,
          y + c.u * q - 2.4 * q * q,
          0.8 + Math.sin(c.a) * c.v * q * 0.4,
        );
        c.m.rotation.set(q * c.r, q * 4, c.r);
        c.m.visible = c.m.position.y > 0.05;
      });
      const z = ss(t, 2, 2.5);
      a.pose(t, {
        pit: -0.24,
        feliz: 1,
        maoE: [lp(-0.75, -0.6, z), lp(2.0, 2.15, k), 0.2],
        maoD: [lp(0.75, 0.6, z), lp(2.0, 2.15, k), 0.2],
        pulo: t > 2 ? Math.abs(Math.sin((t - 2) * 6)) * 0.16 : 0,
      });
    };
  },
  papel(s) {
    estudio(s, '#6b3f63');
    const a = boneco(s, CANTOR);
    a.r.position.set(-0.7, 0, -0.4);
    const w = M('#c98a4b');
    box(s, 2.5, 0.12, 1.1, w, -0.7, 1.0, 0.55);
    for (const x of [-1.8, 0.4]) box(s, 0.12, 1, 0.9, w, x, 0.5, 0.55);
    const lu = new T.PointLight('#ffc070', 10, 6, 1.6);
    lu.position.set(-1.6, 2.4, 0.8);
    s.add(lu);
    cyl(s, 0.03, 0.03, 0.8, M('#2b2546'), -1.7, 1.45, 0.4);
    mesh(
      s,
      new T.ConeGeometry(0.32, 0.35, 24, 1, true),
      M('#ffd166', { side: 2, emissive: '#ff9d3a', emissiveIntensity: 0.5 }),
      -1.7,
      1.95,
      0.4,
    );
    const ce = M('#2f9c95', { side: 2 });
    mesh(s, new T.CylinderGeometry(0.48, 0.36, 0.95, 24, 1, true), ce, 1.45, 0.5, 0.9);
    const mb = M('#fff6e6', { roughness: 1, flatShading: true });
    const bl = (x, y, z, r = 0.19) => mesh(s, new T.IcosahedronGeometry(r, 1), mb, x, y, z);
    [
      [1.35, 0.9, 0.9],
      [1.6, 0.92, 0.8],
      [1.45, 0.95, 1.1],
      [2.1, 0.18, 1.3],
      [0.8, 0.18, 1.7],
      [1.9, 0.18, 1.9],
    ].forEach((q) => bl(...q));
    const fo = box(s, 0.6, 0.02, 0.75, mb, -0.7, 1.075, 0.65),
      b = bl(0, -5, 0, 0.2),
      cn = cyl(s, 0.03, 0.03, 0.45, M('#ff7f6b'), 0, 0, 0);
    return (t) => {
      const c = t > 3.1;
      fo.visible = !c;
      cn.visible = t < 2.5;
      const m = Math.sin(t * 14) * 0.09;
      cn.position.set(-0.45 + m, 1.28, 0.72);
      cn.rotation.z = -0.35;
      const k = cl((t - 4.2) / 0.75);
      const am = t > 3.1 && t < 4,
        q = ss(t, 3.9, 4.2);
      a.pose(t, {
        pit: t < 4 ? 0.32 : 0.05,
        feliz: t < 2.4 ? 0.6 : 0.05,
        triste: t > 2.4 ? 0.8 : 0,
        olha: 0.7 * ss(t, 4, 4.4),
        maoE: am || t < 3.1 ? [-0.18 + (am ? Math.sin(t * 25) * 0.04 : 0), 1.25, 0.75] : [-0.45, 1.2, 0.6],
        maoD:
          t < 2.5
            ? [0.27 + m, 1.2, 0.82]
            : am
              ? [0.16 - Math.sin(t * 25) * 0.04, 1.27, 0.75]
              : t < 4
                ? [0.2, 1.2, 0.75]
                : k > 0
                  ? [0.7, 1.75, 0.45]
                  : [lp(0.2, 0.55, q), lp(1.27, 2.1, q), 0.2],
      });
      if (c) {
        const p0 = V(-0.7 + a.mR.x, a.mR.y + 0.1, -0.4 + a.mR.z + 0.15);
        if (k <= 0) b.position.copy(p0);
        else {
          b.position.set(lp(-0.1, 1.5, k), lp(2.1, 1.05, k) + Math.sin(k * PI) * 1.25, lp(-0.1, 0.95, k));
        }
        b.rotation.set(t * k * 4, t * k * 5, 0);
      }
    };
  },
  improviso(s) {
    estudio(s, '#3a3272');
    mic(s);
    const a = boneco(s, CANTOR),
      l = new T.SpotLight('#ffcf9a', 60, 14, 0.42, 0.6, 1.4);
    l.position.set(0, 8, 3);
    l.target.position.set(0, 1, 0);
    s.add(l, l.target);
    const fs = [];
    const ds = [
      (x) => {
        x.fillStyle = '#ff9d6b';
        x.fillRect(0, 0, 128, 128);
        x.fillStyle = '#ffe2a0';
        x.beginPath();
        x.arc(64, 60, 28, 0, 7);
        x.fill();
        x.fillStyle = '#3f87a6';
        x.fillRect(0, 78, 128, 50);
      },
      (x) => {
        x.fillStyle = '#4a4a9c';
        x.fillRect(0, 0, 128, 128);
        x.fillStyle = '#e4604e';
        x.fillRect(10, 48, 108, 42);
        x.fillStyle = '#ffcf8a';
        for (let i = 0; i < 4; i++) x.fillRect(18 + i * 25, 55, 17, 17);
      },
      (x) => {
        x.fillStyle = '#2f9c95';
        x.fillRect(0, 0, 128, 128);
        x.fillStyle = '#ffd166';
        x.beginPath();
        x.arc(64, 64, 26, 0, 7);
        x.fill();
      },
    ];
    for (let i = 0; i < 9; i++) {
      const o = new T.Group();
      s.add(o);
      box(o, 0.72, 0.86, 0.03, M('#fff6e6'), 0, 0, 0);
      const m = new T.MeshStandardMaterial({ map: tex(128, 128, ds[i % 3]) });
      box(o, 0.6, 0.6, 0.04, m, 0, 0.07, 0);
      fs.push(o);
    }
    const ls = [...Array(12)].map(() => glow(s, OURO, 0.35));
    return (t) => {
      fs.forEach((o, i) => {
        const n = (i / 9) * PI * 2 + t * 0.75;
        o.position.set(Math.cos(n) * 2.0, 2.0 + Math.sin(i * 2.3 + t) * 1.5 + 0.5, Math.sin(n) * 1.7 - 0.5);
        o.rotation.set(Math.sin(t + i) * 0.3, Math.sin(t * 0.8 + i) * 0.5, Math.sin(i * 4 + t) * 0.35);
        o.scale.setScalar(0.8 * ss(t, 0.1 * i, 0.1 * i + 0.5) + 0.001);
      });
      ls.forEach((o, i) => {
        const n = (i / 12) * PI * 2 - t * 1.1;
        o.position.set(Math.cos(n) * 1.6, 1 + ((i * 0.37 + t * 0.5) % 3.2), Math.sin(n) * 1.4);
      });
      a.pose(t, {
        fecha: 1,
        feliz: Math.sin(t * 7) > 0 ? 1 : 0.2,
        tomba: Math.sin(t * 2.4) * 0.1,
        maoE: [-0.12, 1.5, 0.68],
        maoD: [0.72, lp(1.4, 2.1, 0.5 + 0.5 * Math.sin(t * 2)), 0.25],
      });
    };
  },
  robo(s) {
    estudio(s, '#7a3f4f');
    mic(s, 0, 0.95);
    const a = boneco(s, CANTOR),
      b = boneco(s, { robo: 1 }),
      gl = glow(s, '#9ff0ff', 1, 0, 1.7, 0.9, 0);
    const o = new T.Group();
    s.add(o);
    o.position.set(1.5, 1.35, 0.9);
    box(o, 1.05, 1.15, 0.4, M('#2b2546'), 0, 0, 0);
    cyl(s, 0.06, 0.06, 0.8, M('#3b3550'), 1.5, 0.4, 0.9);
    const k = new T.Group();
    k.position.set(0, -0.05, 0.25);
    o.add(k);
    cyl(k, 0.33, 0.36, 0.18, M('#ffb84d'), 0, 0, 0).rotation.x = PI / 2;
    box(k, 0.07, 0.26, 0.06, M('#fff6e6'), 0, 0.16, 0.1);
    const ld = [-1, 0, 1].map((i) => sph(o, 0.06, E('#7dffb0', 1.6), i * 0.25, 0.44, 0.2));
    return (t) => {
      const T0 = 5.0,
        q = ss(t, 3.6, 4.9),
        r = t > T0;
      a.r.visible = !r;
      b.r.visible = r;
      k.rotation.z = lp(2.1, -2.1, q);
      ld.forEach((m, i) => m.scale.setScalar(q > i * 0.33 + 0.2 ? 1.3 : 0.5));
      const gr = t > 3.3;
      const P = {
        feliz: 1,
        olha: gr && !r ? 0.55 : 0,
        maoD: gr && !r ? [1.0, 1.32, 0.75] : [0.6, 1.1, 0.3],
        maoE: [-0.15, 1.45, 0.75],
      };
      a.pose(t, { ...P, tomba: gr ? Math.sin(t * 30) * 0.02 * q : Math.sin(t * 3) * 0.07 });
      b.pose(t, {
        feliz: 1,
        tomba: Math.round(Math.sin(t * 5) * 2) * 0.05,
        maoE: [-0.72, 1.45 + (Math.sin(t * 8) > 0 ? 0.35 : 0), 0.3],
        maoD: [0.72, 1.45 + (Math.sin(t * 8) > 0 ? 0 : 0.35), 0.3],
      });
      b.r.scale.setScalar(r ? lp(0.8, 1, back(t, T0, T0 + 0.4)) : 1);
      const f = t < T0 - 0.12 ? 0 : Math.exp(-Math.abs(t - T0) * 3.2);
      gl.material.opacity = f;
      gl.scale.setScalar(4 + 5 * (1 - f));
    };
  },
  coracao(s) {
    estudio(s, '#23304f');
    const b = boneco(s, { robo: 1 });
    const pc = new T.Group();
    b.c.add(pc);
    box(pc, 0.5, 0.5, 0.1, M('#33405c'), 0, 1.2, 0.3);
    const pt = new T.Group();
    pt.position.set(-0.24, 1.2, 0.37);
    pc.add(pt);
    box(pt, 0.48, 0.48, 0.05, M('#b5d6ea', { metalness: 0.35 }), 0.24, 0, 0);
    sph(pt, 0.04, M('#ff9a5c'), 0.42, 0, 0.05);
    const l = luz(pc, 0.8),
      d = po(s, 20, '#ffd9a0');
    return (t) => {
      d(t);
      const k = ss(t, 1.5, 2.5);
      pt.rotation.y = -2.2 * k;
      l.position.set(0, 1.2, 0.4 + 0.12 * k);
      l.pulse(t * 1.6);
      l.scale.setScalar(0.01 + k);
      l.l.intensity *= k;
      b.pose(t, {
        feliz: lp(0.4, 1, k),
        pit: 0.18 * k,
        fecha: t > 3.9 ? 1 : 0,
        maoE: [-0.5, lp(0.75, 1.0, k), 0.4],
        maoD: [0.5, lp(0.75, 1.0, k), 0.4],
      });
    };
  },
  livro(s) {
    s.background = grad('#1d1a40', '#3d2d63');
    luzes(s, { ceu: '#ffd9c0', chao: '#4b3560', hi: 0.9, sol: '#ffdcae', si: 2, pos: [-3, 8, 6] });
    box(s, 18, 0.3, 12, M('#8a4f3a'), 0, -0.15, 0);
    const pg = M('#fff2dd', { roughness: 1 }),
      cp = M('#c2455a');
    const E1 = new T.Group(),
      E2 = new T.Group();
    s.add(E1, E2);
    [E1, E2].forEach((g0, i) => {
      const q = i ? 1 : -1;
      g0.position.y = 0.1;
      box(g0, 2.1, 0.08, 2.9, cp, q * 1.05, 0, 0);
      box(g0, 1.98, 0.12, 2.7, pg, q * 1.0, 0.09, 0);
    });
    const pop = new T.Group();
    s.add(pop);
    pop.position.y = 0.25;
    const on = [];
    for (let i = 0; i < 4; i++) {
      const h = new T.Shape();
      h.moveTo(-1.8, 0);
      for (let x = -1.8; x <= 1.81; x += 0.1) h.lineTo(x, 0.42 + 0.14 * Math.sin(x * 5 + i * 1.3));
      h.lineTo(1.8, 0);
      on.push(
        mesh(
          pop,
          new T.ExtrudeGeometry(h, { depth: 0.04, bevelEnabled: false }),
          M(['#2b6f8f', '#3f97a8', '#6bbcb8', '#a9dcd0'][i], { roughness: 1 }),
          0,
          0,
          -0.65 + i * 0.42,
        ),
      );
    }
    const bc = new T.Group();
    pop.add(bc);
    const sh = (p, c, z = 0) => {
      const h = new T.Shape();
      p.forEach((q, i) => (i ? h.lineTo(...q) : h.moveTo(...q)));
      return mesh(
        bc,
        new T.ExtrudeGeometry(h, { depth: 0.05, bevelEnabled: false }),
        M(c, { roughness: 1, side: 2 }),
        0,
        0,
        z,
      );
    };
    sh(
      [
        [-0.62, 0.28],
        [0.62, 0.28],
        [0.36, -0.08],
        [-0.36, -0.08],
      ],
      '#fff6e6',
      0.06,
    );
    sh(
      [
        [-0.3, 0.28],
        [0.3, 0.28],
        [0, 0.9],
      ],
      '#ff7f6b',
    );
    const lz = luz(bc, 0.6);
    lz.position.set(0, 1.05, 0.05);
    const lua = new T.Group();
    pop.add(lua);
    mesh(
      lua,
      new T.CylinderGeometry(0.42, 0.42, 0.05, 40),
      new T.MeshBasicMaterial({ color: '#ffe3a0', toneMapped: false }),
      0,
      0,
      0,
    ).rotation.x = PI / 2;
    glow(lua, '#ffd98a', 2.2, 0, 0, 0.1, 0.45);
    cyl(lua, 0.012, 0.012, 3, M('#fff'), 0, 1.9, 0);
    const st = [...Array(9)].map((_, i) => {
      const o = new T.Group();
      pop.add(o);
      mesh(o, new T.OctahedronGeometry(0.09), E('#ffe6a8', 0.9));
      o.position.set(-1.8 + i * 0.45, 2.6 + Math.sin(i * 3) * 0.55, -0.5);
      return o;
    });
    return (t) => {
      const k = ss(t, 0.2, 1.5);
      E1.rotation.z = -(1 - k) * 1.5;
      E2.rotation.z = (1 - k) * 1.5;
      const p = back(t, 1.1, 2.1);
      pop.scale.set(1, Math.max(0.001, p), 1);
      pop.visible = t > 1.1;
      on.forEach((o, i) => (o.position.x = Math.sin(t * 1.6 + i * 1.4) * 0.13));
      const x = lp(-1.3, 0.2, ss(t, 2, 7));
      bc.position.set(x, 0.42 + Math.sin(t * 2.2) * 0.07, -0.02);
      bc.rotation.z = Math.sin(t * 2.2 + 1) * 0.1;
      lz.pulse(t);
      lua.position.set(0.95, 2.15 + Math.sin(t) * 0.05, -0.1);
      st.forEach((o, i) => (o.rotation.y = t + i));
    };
  },
  tremPassa(s) {
    estacao(s, false);
    const a = boneco(s, { ...TEO, lenco: '#ffb84d' }),
      p = pote(s),
      v = trem();
    s.add(v);
    v.rotation.y = PI;
    return (t) => {
      a.r.position.set(-0.55, 0, 0.6);
      a.pose(t, {
        maoE: [-0.2, 1.15, 0.6],
        maoD: [0.2, 1.15, 0.6],
        feliz: 0.4,
        tomba: Math.sin(t * 9) * 0.012,
      });
      p.position.set(-0.55, 1.02, 1.22);
      p.luz.pulse(t);
      v.position.set(16 - t * 6.5, -0.65 + Math.sin(t * 25) * 0.015, 4);
    };
  },
  reencontro(s) {
    estacao(s, false);
    const a = boneco(s, { ...TEO, lenco: '#ffb84d' }),
      b = boneco(s, { ...LIA, lenco: '#2f9c95' }),
      p = pote(s, false),
      q = pote(s, false),
      l = luz(s, 1),
      m = luz(s, 1),
      v = trem(),
      gl = glow(s, OURO, 1, 0, 4.1, 4, 0),
      d = [...Array(40)].map(() => ({
        m: glow(s, OURO, 0.2, 0, -9, 0, 0.9),
        a: rnd() * 7,
        v: 0.5 + rnd() * 2,
        u: rnd(),
      }));
    s.add(v);
    v.rotation.y = PI;
    return (t) => {
      v.position.set(-17 - t * 6.5 + 0, -0.65, 4);
      a.r.position.set(-0.55, 0, 0.6);
      b.r.position.set(0.65, 0, 7.4);
      b.r.rotation.y = PI;
      const w = ss(t, 2.2, 2.8),
        k = ss(t, 2.6, 5.0),
        o = Math.sin(t * 8) * 0.15 * w * (1 - ss(t, 4.4, 5));
      const u = lp(1.15, 1.55, w);
      const h = {
        maoE: [-0.2, u, 0.6],
        maoD: [0.2, u, 0.6],
        feliz: 1,
        pit: -0.3 * k,
        pulo: t > 1 && t < 1.5 ? Math.sin((t - 1) * 2 * PI) * 0.12 : 0,
      };
      a.pose(t, h);
      b.pose(t + 1, h);
      const y = u - 0.13;
      p.position.set(-0.55, y, 1.22);
      q.position.set(0.65, y, 6.78);
      const n = k * PI * 2.5,
        r = 1 - k;
      l.position.set(lp(-0.55, 0, k) + Math.sin(n) * 0.7 * r * k * 2, lp(y, 4.1, k), lp(1.22, 4, k));
      m.position.set(lp(0.65, 0, k) - Math.sin(n) * 0.7 * r * k * 2, lp(y, 4.1, k), lp(6.78, 4, k));
      l.pulse(t);
      m.pulse(t + 0.5);
      l.l.intensity *= 1 + k;
      const f = ss(t, 4.9, 5.4);
      gl.material.opacity = 0.75 * f;
      gl.position.y = 4.1;
      gl.scale.setScalar(2 + 3.4 * f + Math.sin(t * 3) * 0.2);
      d.forEach((c) => {
        const z = t - 5;
        if (z < 0) return;
        c.m.position.set(
          Math.cos(c.a) * c.v * Math.min(1.6, z * 1.5),
          4.1 + Math.sin(c.a) * c.v * Math.min(1.4, z * 1.4) - 0.12 * z * z - c.u * 0.3,
          4,
        );
        c.m.material.opacity = 0.9 * (0.6 + 0.4 * Math.sin(t * 5 + c.a));
      });
    };
  },
};

// cena da capa: monte em s e devolva a camera
export function capa(s) {
  const f = praia(s, false),
    d = po(s, 34, '#fff0c8');
  f(1);
  d(2);
  const a = boneco(s, TEO),
    b = boneco(s, LIA),
    p = pote(s);
  a.r.position.set(-0.82, 0, 0);
  b.r.position.set(0.82, 0, 0);
  a.r.rotation.y = 0.62;
  b.r.rotation.y = -0.62;
  a.pose(1, { feliz: 1, maoE: [-0.06, 0.98, 0.66], maoD: [0.12, 1.12, 0.74], pit: 0.12, olha: 0.12 });
  b.pose(1.3, { feliz: 1, maoE: [-0.12, 1.12, 0.74], maoD: [0.06, 0.98, 0.66], pit: 0.12, olha: -0.12 });
  p.scale.setScalar(1.35);
  p.position.set(0, 1.12, 0.52);
  p.luz.g.scale.setScalar(1.7);
  p.luz.g.material.depthTest = false;
  p.luz.g.material.opacity = 0.7;
  p.luz.l.intensity = 2.6;

  return { cam: [0, 1.9, 10.6], olha: [0, 2.75, 0] };
}
