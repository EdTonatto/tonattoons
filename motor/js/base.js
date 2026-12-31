import * as T from 'three';
export { T };
export const W = 720;
export const H = 1280;
export const PI = Math.PI;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lp = (a, b, k) => a + (b - a) * k;
export const ss = (t, a, b) => {
  const k = cl((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const back = (t, a, b) => {
  const k = cl((t - a) / (b - a)) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};
let seed = 1;
export const semente = (n) => {
  seed = n;
};
export const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const ren = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
ren.setSize(W, H);
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
ren.toneMapping = T.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.15;
export const out = document.createElement('canvas');
out.width = W;
out.height = H;
document.body.appendChild(out);
export const g = out.getContext('2d');
export const cam = new T.PerspectiveCamera(35, W / H, 0.1, 200);
export const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
export const E = (c, i = 1) =>
  new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.6 });
export const mesh = (p, geo, mat, x = 0, y = 0, z = 0, sh = true) => {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = sh;
  p.add(m);
  return m;
};
export const box = (p, w, h, d, mat, x, y, z) => mesh(p, new T.BoxGeometry(w, h, d), mat, x, y, z);
export const sph = (p, r, mat, x, y, z, s) => {
  const m = mesh(p, new T.SphereGeometry(r, 28, 20), mat, x, y, z);
  if (s) m.scale.set(...s);
  return m;
};
export const cyl = (p, a, b, h, mat, x, y, z) => mesh(p, new T.CylinderGeometry(a, b, h, 28), mat, x, y, z);
export const tex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
export const grad = (...cs) =>
  tex(8, 512, (x, w, h) => {
    const q = x.createLinearGradient(0, 0, 0, h);
    cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c));
    x.fillStyle = q;
    x.fillRect(0, 0, w, h);
  });
export const glowT = tex(128, 128, (x) => {
  const q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,1)');
  q.addColorStop(0.25, 'rgba(255,255,255,.45)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = q;
  x.fillRect(0, 0, 128, 128);
});
export const glow = (p, c, s, x = 0, y = 0, z = 0, o = 0.8) => {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: glowT,
      color: c,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: o,
    }),
  );
  m.scale.setScalar(s);
  m.position.set(x, y, z);
  p.add(m);
  return m;
};
