import { E, M, PI, T, V, box, cl, cyl, glow, grad, lp, mesh, rnd, sph, tex } from './base.js';
export const OURO = '#ffc45e';
export function luz(p, s = 1) {
  const o = new T.Group();
  const nu = sph(
    o,
    0.1 * s,
    new T.MeshBasicMaterial({ color: '#fff6d8', toneMapped: false, depthWrite: false }),
    0,
    0,
    0,
  );
  nu.castShadow = nu.receiveShadow = false;
  o.g = glow(o, OURO, 1.5 * s);
  o.l = new T.PointLight(OURO, 5 * s, 7, 1.6);
  o.add(o.l);
  p.add(o);
  o.pulse = (t) => {
    const k = 0.85 + 0.25 * Math.sin(t * 3.2);
    o.g.scale.setScalar(1.5 * s * k);
    o.l.intensity = 5 * s * k;
  };
  return o;
}
export function pote(p, acesa = true) {
  const o = new T.Group();
  const v = new T.MeshStandardMaterial({
    color: '#cfeaff',
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
    depthWrite: false,
  });
  cyl(o, 0.2, 0.2, 0.42, v, 0, 0, 0).castShadow = false;
  cyl(o, 0.17, 0.17, 0.09, M('#c98a4b'), 0, 0.25, 0);
  cyl(o, 0.2, 0.2, 0.03, M('#8fb8cc'), 0, -0.21, 0);
  if (acesa) o.luz = luz(o, 0.8);
  p.add(o);
  return o;
}
export const UP = V(0, 1, 0);
export function seg(m, a, b) {
  const d = b.clone().sub(a);
  const L = d.length() || 0.001;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(UP, d.divideScalar(L));
}
export function limb(p, r, mat, end, endR) {
  const o = {
    a: mesh(p, new T.CylinderGeometry(r, r, 1, 16), mat),
    b: mesh(p, new T.CylinderGeometry(r, r * 0.9, 1, 16), mat),
    j: sph(p, r, mat, 0, 0, 0),
    s: sph(p, r, mat, 0, 0, 0),
    e: sph(p, endR, end, 0, 0, 0),
  };
  o.set = (A, B, len, bend) => {
    const d = B.clone().sub(A);
    let L = d.length();
    if (L > len * 0.999) {
      d.multiplyScalar((len * 0.999) / L);
      B = A.clone().add(d);
      L = len * 0.999;
    }
    const h = Math.sqrt(Math.max(0, (len * len) / 4 - (L * L) / 4));
    const n = bend
      .clone()
      .addScaledVector(d, -bend.dot(d) / (L * L))
      .normalize();
    const K = A.clone().addScaledVector(d, 0.5).addScaledVector(n, h);
    seg(o.a, A, K);
    seg(o.b, K, B);
    o.j.position.copy(K);
    o.s.position.copy(A);
    o.e.position.copy(B);
    return B;
  };
  return o;
}
export function boneco(
  p,
  {
    pele = '#e0a27c',
    cabelo = '#3b2620',
    roupa = '#e8a13c',
    calca = '#34507c',
    sapato = '#f4ede0',
    estilo = 'curto',
    lenco,
    robo,
  } = {},
) {
  const r = new T.Group();
  p.add(r);
  const c = new T.Group();
  r.add(c);
  const mp = M(robo ? '#9fc3dc' : pele, robo ? { metalness: 0.1, roughness: 0.4 } : {}),
    mr = M(robo ? '#7fa9c9' : roupa, robo ? { metalness: 0.1, roughness: 0.4 } : {}),
    mc = M(robo ? '#5c6c80' : calca);
  const corpo = mesh(c, new T.CapsuleGeometry(0.33, 0.42, 8, 24), mr, 0, 1.16, 0);
  if (estilo == 'longo') cyl(c, 0.33, 0.52, 0.5, mr, 0, 0.86, 0);
  const h = new T.Group();
  h.position.set(0, 1.62, 0);
  c.add(h);
  if (robo) {
    box(h, 1.02, 0.84, 0.86, mp, 0, 0.5, 0);
    box(h, 0.84, 0.6, 0.04, M('#17324a'), 0, 0.5, 0.43);
    cyl(h, 0.03, 0.03, 0.3, mp, 0.2, 1.05, 0);
    sph(h, 0.09, E('#ff7a5c', 1.2), 0.2, 1.24, 0);
    cyl(h, 0.13, 0.13, 1.2, M('#ff9a5c'), 0, 0.5, 0).rotation.z = PI / 2;
  } else {
    sph(h, 0.58, mp, 0, 0.5, 0, [1, 0.95, 0.95]);
    sph(h, 0.1, mp, -0.57, 0.45, 0);
    sph(h, 0.1, mp, 0.57, 0.45, 0);
    const bl = new T.MeshStandardMaterial({
      color: '#ee7763',
      transparent: true,
      opacity: 0.45,
      roughness: 1,
    });
    for (const s of [-1, 1]) sph(h, 0.1, bl, s * 0.33, 0.32, 0.42, [1, 0.6, 0.35]).castShadow = false;
    const k = M(cabelo, { roughness: 0.75 });
    const cap = mesh(h, new T.SphereGeometry(0.62, 28, 16, 0, PI * 2, 0, PI * 0.48), k, 0, 0.55, -0.05);
    cap.rotation.x = -0.32;
    if (estilo == 'longo') {
      sph(h, 0.5, k, 0, 0.28, -0.27, [1.18, 1.25, 0.62]);
      for (const s of [-1, 1]) sph(h, 0.2, k, s * 0.54, 0.2, -0.05, [0.75, 2.1, 0.9]);
      sph(h, 0.3, k, -0.14, 0.88, 0.3, [1.35, 0.55, 0.7]);
      sph(h, 0.12, M('#ffd166'), 0.42, 0.88, 0.25);
    } else if (estilo == 'cacho') {
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * PI * 2;
        sph(h, 0.19, k, Math.cos(a) * 0.42, 0.9 + 0.05 * Math.sin(i * 5), Math.sin(a) * 0.38 - 0.04);
      }
      for (let i = 0; i < 5; i++) sph(h, 0.2, k, (i - 2) * 0.17, 1.08, -0.05);
    } else {
      for (let i = 0; i < 7; i++) {
        const m = sph(
          h,
          0.17,
          k,
          (i - 3) * 0.15,
          0.95 - 0.02 * (i - 3) ** 2,
          0.36 - 0.03 * (i - 3) ** 2,
          [0.8, 1.25, 0.7],
        );
        m.rotation.z = 0.35 - i * 0.05;
      }
      for (const s of [-1, 1]) sph(h, 0.17, k, s * 0.53, 0.55, -0.06, [0.6, 1.5, 1]);
    }
  }
  const olho = E(robo ? '#8ff5ff' : '#1d1512', robo ? 1.6 : 0);
  const eyes = [-1, 1].map((s) =>
    sph(h, robo ? 0.085 : 0.06, olho, s * 0.2, 0.5, robo ? 0.44 : 0.53, [1, 1.3, 0.5]),
  );
  eyes.forEach((e) => (e.castShadow = false));
  const bo = mesh(
    h,
    new T.TorusGeometry(0.09, 0.016, 8, 20, PI),
    robo ? olho : M('#6e2f28'),
    0,
    0.32,
    robo ? 0.455 : 0.55,
  );
  bo.rotation.z = PI;
  bo.castShadow = false;
  const sob = robo
    ? []
    : [-1, 1].map((s) => {
        const m = box(h, 0.14, 0.03, 0.03, M(cabelo), s * 0.2, 0.68, 0.535);
        return m;
      });
  if (lenco) {
    const m = mesh(c, new T.TorusGeometry(0.27, 0.1, 12, 28), M(lenco, { roughness: 0.9 }), 0, 1.55, 0);
    m.rotation.x = PI / 2;
    box(c, 0.17, 0.42, 0.09, M(lenco, { roughness: 0.9 }), 0.17, 1.3, 0.33);
  }
  const bL = limb(c, 0.1, mr, mp, 0.125),
    bR = limb(c, 0.1, mr, mp, 0.125),
    pL = limb(r, 0.125, mc, M(sapato), 0.16),
    pR = limb(r, 0.125, mc, M(sapato), 0.16);
  const o = { r, c, h, corpo, mR: V(0, 0, 0), mL: V(0, 0, 0) };
  const ph = rnd() * 5;
  o.pose = (
    t,
    {
      maoE = [-0.5, 0.75, 0.1],
      maoD = [0.5, 0.75, 0.1],
      senta = 0,
      anda = 0,
      vira = 0,
      olha = 0,
      pit = 0,
      tomba = 0,
      feliz = 0.6,
      fecha = 0,
      triste = 0,
      pulo = 0,
    } = {},
  ) => {
    const resp = Math.sin(t * 2 + ph) * 0.012,
      bob = anda ? Math.abs(Math.sin(t * 9)) * 0.07 : 0,
      dy = (senta ? -0.2 : 0) + resp + bob + pulo;
    c.position.y = dy;
    c.rotation.set(anda ? 0.12 : 0, vira * 0.25, tomba);
    h.rotation.set(pit, olha, tomba * 0.5 + Math.sin(t * 1.1 + ph) * 0.02);
    const pis = Math.max(fecha, (t + ph) % 3.1 < 0.13 ? 1 : 0);
    eyes.forEach((e) => (e.scale.y = 1.3 * (1 - pis * 0.9)));
    bo.scale.set(1, lp(-0.7, 1, cl(feliz)), 1);
    bo.position.y = feliz < 0.35 ? 0.25 : 0.32;
    sob.forEach((b, i) => {
      b.rotation.z = (i ? -1 : 1) * triste * 0.4;
    });
    const w = anda ? Math.sin(t * 9) : 0;
    let e = V(...maoE),
      d = V(...maoD);
    if (anda) {
      e.z += w * 0.35;
      d.z -= w * 0.35;
    }
    o.mL.copy(bL.set(V(-0.32, 1.42, 0), e, 0.86, V(-0.8, -0.5, -0.3)));
    o.mR.copy(bR.set(V(0.32, 1.42, 0), d, 0.86, V(0.8, -0.5, -0.3)));
    const hy = 0.8 + dy;
    [
      [pL, -1],
      [pR, 1],
    ].forEach(([q, s]) =>
      q.set(
        V(s * 0.17, hy, 0),
        senta
          ? V(s * 0.2, 0.1, 0.62)
          : V(
              s * 0.19,
              0.13 + pulo + (anda ? Math.max(0, s * Math.cos(t * 9)) * 0.22 : 0),
              (anda ? -s * w * 0.45 : 0) + 0.05,
            ),
        0.8,
        V(0, 0.2, 1),
      ),
    );
  };
  o.pose(0);
  return o;
}
export function luzes(
  s,
  { ceu = '#ffd9b8', chao = '#4b4468', hi = 1.1, sol = '#ffe0b0', si = 2.4, pos = [4, 8, 7] } = {},
) {
  s.add(new T.HemisphereLight(ceu, chao, hi));
  const d = new T.DirectionalLight(sol, si);
  d.position.set(...pos);
  d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024);
  const c = d.shadow.camera;
  c.left = c.bottom = -9;
  c.right = c.top = 9;
  c.far = 40;
  d.shadow.bias = -0.0015;
  d.shadow.normalBias = 0.03;
  s.add(d);
}
export function po(s, n, c, w = 8, h = 6) {
  const a = [];
  for (let i = 0; i < n; i++)
    a.push({
      m: glow(s, c, 0.06 + rnd() * 0.12, 0, 0, 0, 0.6),
      x: (rnd() - 0.5) * w,
      y: rnd() * h,
      z: (rnd() - 0.5) * 6,
      p: rnd() * 9,
    });
  return (t) =>
    a.forEach((q) => q.m.position.set(q.x + Math.sin(t * 0.5 + q.p) * 0.3, (q.y + t * 0.15) % h, q.z));
}
export function trem(cor = '#e4604e') {
  const o = new T.Group(),
    m = M(cor),
    c = M('#f7e7cc'),
    i = M('#ffcf8a', { emissive: '#ff9d4a', emissiveIntensity: 0.55 });
  for (let k = 0; k < 3; k++) {
    const x = k * -7.4;
    box(o, 7, 1.35, 1.7, m, x, 0.95, 0);
    box(o, 7, 0.14, 1.74, c, x, 1.5, 0);
    box(o, 7, 0.4, 1.7, m, x, 3.15, 0);
    box(o, 7.1, 0.16, 1.8, c, x, 3.4, 0);
    box(o, 7, 1.4, 0.06, i, x, 2.3, -0.8);
    for (let j = 0; j < 5; j++) box(o, 0.34, 1.4, 1.7, m, x - 3.33 + j * 1.665, 2.3, 0);
    for (const w of [-2.4, -1.4, 1.4, 2.4])
      cyl(o, 0.34, 0.34, 1.8, M('#3b3550'), x + w, 0.32, 0).rotation.x = PI / 2;
  }
  return o;
}
export function estacao(s, parede = true) {
  s.background = grad('#141638', '#3b2f6b', '#a0567f');
  luzes(s, {
    ceu: '#8b8fe0',
    chao: '#2a2348',
    hi: 1.0,
    sol: '#b9c4ff',
    si: 1.1,
    pos: parede ? [5, 8, 6] : [4, 8, -6],
  });
  box(s, 24, 0.5, 4.4, M('#7a6b94'), 0, -0.25, -0.2);
  box(s, 24, 0.06, 0.3, M('#ffd166'), 0, 0.02, 1.75);
  for (let i = -12; i < 13; i++) {
    box(s, 0.35, 0.1, 2.6, M('#4d3a3c'), i, -0.75, 4);
  }
  for (const z of [3.2, 4.8]) box(s, 26, 0.12, 0.1, M('#a9a5bd', { metalness: 0.5 }), 0, -0.65, z);
  box(s, 30, 0.1, 6, M('#3d3558'), 0, -0.86, 4);
  if (parede) {
    box(s, 14, 6, 0.3, M('#5d4b86'), 0, 3, -2.3);
    for (const x of [-2.6, 2.6]) {
      box(s, 1.5, 2.1, 0.1, M('#f1d9b5'), x, 2.7, -2.1);
      box(s, 1.25, 1.85, 0.12, E('#ffb866', 0.8), x, 2.7, -2.07);
      box(s, 0.08, 1.85, 0.16, M('#f1d9b5'), x, 2.7, -2.03);
    }
  } else {
    box(s, 24, 0.5, 4, M('#7a6b94'), 0, -0.25, 8);
    box(s, 24, 0.06, 0.3, M('#ffd166'), 0, 0.02, 6.2);
    for (let i = 0; i < 12; i++) {
      const h = 2 + rnd() * 5;
      box(s, 1.7, h, 1, M('#33295e'), -11 + i * 2, h / 2 - 0.5, 17);
      for (let j = 0; j < 4; j++)
        box(
          s,
          0.22,
          0.3,
          0.1,
          E('#ffc873', 0.9),
          -11 + i * 2 + (rnd() - 0.5),
          0.6 + rnd() * (h - 1.4),
          16.45,
        );
    }
    for (let i = 0; i < 60; i++)
      glow(s, '#fff', 0.1 + rnd() * 0.15, (rnd() - 0.5) * 34, 8 + rnd() * 16, 24, 0.8);
  }
  for (const [x, z] of parede
    ? [
        [3.4, 0.4],
        [-3.6, 0.4],
      ]
    : [
        [-3, 8.6],
        [3.2, 8.6],
      ]) {
    cyl(s, 0.06, 0.09, 3.6, M('#2b2546'), x, 1.8, z);
    sph(s, 0.24, E('#ffe2a8', 1.6), x, 3.75, z);
    glow(s, '#ffbe6a', 2.6, x, 3.75, z + (parede ? 0.3 : -0.3), 0.6);
    const l = new T.PointLight('#ffb866', 9, 9, 1.6);
    l.position.set(x, 3.5, z + (parede ? 0.6 : -0.6));
    s.add(l);
  }
}
export const banco = (s) => {
  const m = M('#b5673f');
  box(s, 3, 0.12, 0.8, m, 0, 0.5, -0.1);
  box(s, 3, 0.5, 0.1, m, 0, 1.05, -0.5);
  for (const x of [-1.2, 1.2]) box(s, 0.12, 0.5, 0.7, M('#3b3550'), x, 0.25, -0.1);
};
export function praia(s, barraca = true) {
  s.background = grad('#4a4a9c', '#c8648d', '#ff9d6b', '#ffd08a');
  luzes(s, { ceu: '#ffc9a8', chao: '#a8607a', hi: 1.3, sol: '#ffc890', si: 2.6, pos: [-5, 6, 7] });
  mesh(s, new T.CylinderGeometry(20, 20, 0.4, 40), M('#f0c08a', { roughness: 1 }), 0, -0.2, 8);
  const mar = box(s, 60, 0.1, 26, M('#3f87a6', { roughness: 0.25, metalness: 0.2 }), 0, -0.12, -24);
  const esp = [];
  for (let i = 0; i < 4; i++) esp.push(box(s, 40, 0.04, 0.13, M('#ffe9d2'), 0, 0, -13 - i * 3.4));
  sph(s, 3.2, new T.MeshBasicMaterial({ color: '#ffd894', toneMapped: false }), 0, 3.6, -40).castShadow =
    false;
  glow(s, '#ffb070', 17, 0, 3.6, -39, 0.55);
  if (barraca) {
    const p = new T.Group();
    s.add(p);
    p.position.set(-2.1, 0, -6);
    p.rotation.z = 0.1;
    cyl(p, 0.05, 0.05, 3.6, M('#fff2dd'), 0, 1.8, 0);
    for (let i = 0; i < 10; i++) {
      mesh(
        p,
        new T.ConeGeometry(1.7, 0.75, 4, 1, false, (i / 10) * PI * 2, PI / 5),
        M(i % 2 ? '#ff7f6b' : '#fff2dd', { side: 2 }),
        0,
        3.5,
        0,
      );
    }
    const b = new T.Group();
    s.add(b);
    b.position.set(2.7, 0.35, -2);
    for (let i = 0; i < 6; i++) {
      mesh(
        b,
        new T.SphereGeometry(0.45, 12, 20, (i / 6) * PI * 2, PI / 3),
        M(['#2f9c95', '#fff2dd', '#ffd166'][i % 3]),
        0,
        0,
        0,
      );
    }
    const k = M('#e0a86c', { roughness: 1 });
    cyl(s, 0.5, 0.62, 0.6, k, 1.7, 0.3, 1.9);
    mesh(s, new T.ConeGeometry(0.3, 0.5, 20), k, 1.7, 0.85, 1.9);
  }
  return (t) => {
    esp.forEach((e, i) => (e.position.z = -12.6 - i * 3.4 + Math.sin(t * 1.1 + i) * 0.5));
  };
}
export function estudio(s, cor = '#23585f') {
  s.background = new T.Color('#1b1730');
  luzes(s, { ceu: '#ffd9c0', chao: '#4b3560', hi: 1.0, sol: '#ffe3bd', si: 1.9, pos: [4, 8, 8] });
  box(s, 16, 0.4, 12, M('#9c5a40'), 0, -0.2, 0);
  for (let i = -7; i < 8; i++) box(s, 0.03, 0.02, 12, M('#6e3b30'), i, 0.005, 0);
  box(s, 16, 11, 0.3, M(cor), 0, 5, -3.4);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const m = mesh(
        s,
        new T.ConeGeometry(0.75, 0.35, 4),
        M(cor, { roughness: 1 }),
        -3.2 + i * 1.6,
        3 + j * 1.6,
        -3.1,
      );
      m.rotation.set(PI / 2, PI / 4, 0);
    }
  const t = mesh(s, new T.CylinderGeometry(2.6, 2.6, 0.05, 48), M('#d9546b', { roughness: 1 }), 0, 0.03, 0.2);
  mesh(s, new T.CylinderGeometry(2.1, 2.1, 0.06, 48), M('#f0a35e', { roughness: 1 }), 0, 0.035, 0.2);
  for (const x of [-3.1, 3.1]) {
    box(s, 1.3, 2.3, 1, M('#2b2546'), x, 1.15, -2.3);
    cyl(s, 0.42, 0.42, 0.1, M('#57509a'), x, 0.75, -1.78).rotation.x = PI / 2;
    cyl(s, 0.24, 0.24, 0.1, M('#57509a'), x, 1.7, -1.78).rotation.x = PI / 2;
    sph(s, 0.06, E('#7dffb0', 1.5), x + 0.45, 2.1, -1.78);
  }
}
export function mic(s, x = 0, z = 0.75) {
  const m = M('#c7c3d6', { metalness: 0.6, roughness: 0.3 });
  cyl(s, 0.03, 0.03, 1.75, m, x, 0.88, z);
  cyl(s, 0.3, 0.34, 0.06, m, x, 0.06, z);
  sph(s, 0.13, M('#3b3550', { roughness: 0.3 }), x, 1.8, z, [1, 1.25, 1]);
}
export function fita(s, l, cor) {
  const o = new T.Group();
  s.add(o);
  box(o, 1.5, 0.98, 0.24, M(cor), 0, 0, 0);
  const tx = tex(256, 128, (x, w, h) => {
    x.fillStyle = '#fff2dd';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2b2546';
    x.font = '100px Anton';
    x.textAlign = 'center';
    x.fillText(l, w / 2, 107);
  });
  box(o, 1.2, 0.48, 0.03, new T.MeshStandardMaterial({ map: tx }), 0, 0.17, 0.125);
  o.rd = [-0.3, 0.3].map((x) => {
    const q = new T.Group();
    q.position.set(x, -0.27, 0.13);
    o.add(q);
    cyl(q, 0.13, 0.13, 0.05, M('#fff2dd'), 0, 0, 0).rotation.x = PI / 2;
    box(q, 0.2, 0.05, 0.07, M('#2b2546'), 0, 0, 0);
    return q;
  });
  o.gira = (t) => o.rd.forEach((r) => (r.rotation.z = -t * 3));
  return o;
}
