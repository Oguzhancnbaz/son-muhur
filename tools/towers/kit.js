import * as THREE from "three";
export const TAU = Math.PI * 2;
export let rnd = () => 0;
export const seed = (n) => { let s = n >>> 0 || 1; rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
/* Döşenebilir gürültü dokuları */
const N = 256;
function noise(freq, oct, sd) {
  const g = [], out = new Float32Array(N * N); let s = sd; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const f = freq << o, t = Float32Array.from({ length: f * f }, r); g.push([f, t, amp]); tot += amp; amp *= 0.55; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [f, t, a] of g) { const u = (x / N) * f, w = (y / N) * f, i = u | 0, j = w | 0, fu = u - i, fw = w - j, k = (q) => q * q * (3 - 2 * q), a1 = k(fu), b1 = k(fw), T = (p, q) => t[(q % f) * f + (p % f)]; v += a * ((T(i, j) * (1 - a1) + T(i + 1, j) * a1) * (1 - b1) + (T(i, j + 1) * (1 - a1) + T(i + 1, j + 1) * a1) * b1); } out[y * N + x] = v / tot; }
  return out;
}
const tex = (f, srgb) => { const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), d = x.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = f(i % N, (i / N) | 0, i); d.data.set([v[0], v[1], v[2], 255], i * 4); } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const bumps = (h, k) => tex((x, y) => { const g = (a, b) => h[((b + N) % N) * N + ((a + N) % N)], dx = (g(x - 1, y) - g(x + 1, y)) * k, dy = (g(x, y - 1) - g(x, y + 1)) * k, l = Math.hypot(dx, dy, 1); return [(dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255]; });
const cache = {};
function surface(kind) {
  if (cache[kind]) return cache[kind];
  const a = noise(4, 6, 77), b = noise(16, 4, 991), h = new Float32Array(N * N); let col, k = 5, ro = [0.7, 1];
  if (kind === "stone") { for (let i = 0; i < N * N; i++) { const c = Math.abs(a[i] - 0.5) * 2; h[i] = a[i] * 0.6 + b[i] * 0.4 - (c < 0.035 ? 0.25 : 0); } col = (i) => 0.62 + 0.62 * (h[i] - 0.25); k = 6; }
  else if (kind === "wood") { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; h[i] = 0.5 + 0.5 * Math.sin((x / N) * TAU * 14 + a[i] * 9); h[i] = h[i] * 0.6 + b[(y >> 2) * N + x] * 0.4; } col = (i) => 0.55 + 0.6 * h[i]; k = 3; }
  else if (kind === "metal") { for (let i = 0; i < N * N; i++) h[i] = a[i] * 0.5 + b[i] * 0.5; col = (i) => 0.8 + 0.4 * (a[i] - 0.4); k = 0.8; ro = [0.55, 1.35]; }
  else if (kind === "ice") { for (let i = 0; i < N * N; i++) h[i] = Math.abs(a[i] - 0.5) * 2; col = (i) => 0.78 + 0.5 * h[i]; k = 2; ro = [0.4, 1.6]; }
  else { for (let i = 0; i < N * N; i++) h[i] = a[i]; col = () => 1; k = 1; }
  const c8 = (v) => Math.max(0, Math.min(255, v * 255));
  return (cache[kind] = { map: tex((x, y, i) => { const v = c8(col(i)); return [v, v, v]; }, true), normalMap: bumps(h, k), roughnessMap: tex((x, y, i) => { const v = c8((ro[0] + (ro[1] - ro[0]) * a[i]) * 0.75); return [v, v, v]; }) });
}
export function mat(color, o = {}) {
  const { kind = "stone", rough = 0.75, metal = 0, glow = 0, glowColor, clear = 0, wear = 1.5, scale = 1.1, bump = 1 } = o;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, vertexColors: true, clearcoat: clear, clearcoatRoughness: 0.15, side: THREE.DoubleSide });
  if (kind) { Object.assign(m, surface(kind)); m.normalScale = new THREE.Vector2(bump, bump); }
  if (glow) { m.emissive = new THREE.Color(glowColor ?? color); m.emissiveIntensity = glow; }
  m.userData = { wear, scale }; return m;
}
export const lit = (color, k = 3) => mat(color, { kind: null, rough: 0.4, glow: k, wear: 1 });
/* Geometri */
const ext = (sh, h, b, seg = 10) => new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg }).translate(0, 0, b);
export const sector = (r0, r1, a0, a1, h, b = 0.018) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); return ext(s, h, b, Math.max(3, Math.ceil((a1 - a0) * 10))); };
export const poly = (pts, h, b = 0.018, holes = []) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); for (const q of holes) s.holes.push(new THREE.Path(q.map((p) => new THREE.Vector2(...p)))); return ext(s, h, b); };
export const ngon = (n, r, off = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU + off) * r, Math.sin((i / n) * TAU + off) * r]);
export const plate = (n, r, h, b = 0.02, off = 0, hole = 0) => poly(ngon(n, r, off), h, b, hole ? [ngon(n, hole, off).reverse()] : []);
export const disc = (r, h, b = 0.02, hole = 0) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false); if (hole) { const p = new THREE.Path(); p.absarc(0, 0, hole, 0, TAU, true); s.holes.push(p); } return ext(s, h, b, 48); };
export const gear = (n, r0, r1, h, b = 0.015, hole = 0) => { const p = []; for (let i = 0; i < n; i++) for (const [f, r] of [[0, r0], [0.18, r1], [0.5, r1], [0.68, r0]]) p.push([Math.cos(((i + f) / n) * TAU) * r, Math.sin(((i + f) / n) * TAU) * r]); return poly(p, h, b, hole ? [ngon(40, hole).reverse()] : []); };
export const box = (w, d, h, b = 0.015) => poly([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], h, b);
export const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg).rotateX(Math.PI / 2);
export const ball = (r, d = 24) => new THREE.SphereGeometry(r, d, d >> 1);
export const torus = (R, r, arc = TAU) => new THREE.TorusGeometry(R, r, 12, 72, arc);
export const tube = (pts, r, taper = 1) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, 28, r, 9, false); if (taper !== 1) { const p = g.attributes.position; for (let i = 0; i <= 28; i++) { const o = c.getPointAt(i / 28), k = 1 + (taper - 1) * (i / 28); for (let j = 0; j <= 9; j++) { const q = i * 10 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } g.computeVertexNormals(); } return g; };
/** Ucu sivri kristal; +y boyunca uzanır. */
export const crystal = (r, len, n = 6, tip = 0.35, flat = 0.7) => { const g = new THREE.CylinderGeometry(0.001, r, len * tip, n, 1).translate(0, len * (1 - tip / 2), 0), k = new THREE.CylinderGeometry(r, r * 0.72, len * (1 - tip), n, 1).translate(0, (len * (1 - tip)) / 2, 0); return merge([g, k]).scale(1, 1, flat); };
/** Üstten görünen kıvrık bıçak: +y yönünde, ucu x'e doğru eğik. */
export const blade = (len, w, bend, h = 0.07, b = 0.02) => { const L = [], R = [], n = 14; for (let i = 0; i <= n; i++) { const t = i / n, x = bend * t * t, y = len * t, ww = w * Math.sin(Math.PI * Math.min(1, 0.28 + t * 0.72)) * 0.5; L.push([x - ww, y]); R.push([x + ww, y]); } return poly([...R, ...L.reverse().slice(1)], h, b); };
export function merge(gs) { const P = [], Q = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); Q.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(Q, 3)); return g; }
export class Kit {
  root = new THREE.Group();
  add(geo, m, o = {}) {
    const { x = 0, y = 0, z = 0, a = 0, rx = 0, ry = 0, s = 1, tint = 1, flat = false } = o;
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (flat) g.computeVertexNormals();
    const P = g.attributes.position, Q = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), k = m.userData.scale, ox = rnd(), oy = rnd();
    for (let i = 0; i < n; i++) {
      const nx = Math.abs(Q.getX(i)), ny = Math.abs(Q.getY(i)), nz = Math.abs(Q.getZ(i)), X = P.getX(i), Y = P.getY(i), Z = P.getZ(i);
      const [u, v] = nz >= nx && nz >= ny ? [X, Y] : nx >= ny ? [Y, Z] : [X, Z]; uv[i * 2] = u * k + ox; uv[i * 2 + 1] = v * k + oy;
      // Pah kenarları aşınmış görünür.
      const edge = nz > 0.25 && nz < 0.93 ? 1 : 0, w = tint * (edge ? m.userData.wear : 1); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = w;
    }
    g = new THREE.BufferGeometry().setAttribute("position", P).setAttribute("normal", Q); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.scale.setScalar(s); e.rotation.set(rx, ry, a, "ZYX"); this.root.add(e); return e;
  }
  /** n parçayı çevreye dizer; f(i, açı) seçenek döndürür. Parça +y'ye bakar, dışa döner. */
  around(n, r, geo, m, o = {}) { const { off = Math.PI / 2, tilt = 0, z = 0, jitter = 0, ...q } = o; for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; this.add(typeof geo === "function" ? geo(i) : geo, m, { x: Math.cos(a) * r, y: Math.sin(a) * r, z, a: a - Math.PI / 2 + (rnd() - 0.5) * jitter, rx: tilt, tint: 1 + (rnd() - 0.5) * 0.25, ...q }); } }
  /** Taş örgü halka. */
  course(n, r0, r1, h, m, o = {}) { const { gap = 0.012, z = 0, vary = 0.18, off = 0, b = 0.018, lift = 0.02 } = o; for (let i = 0; i < n; i++) this.add(sector(r0, r1, off + (i / n) * TAU + gap / r1, off + ((i + 1) / n) * TAU - gap / r1, h + rnd() * lift, b), m, { z, tint: 1 + (rnd() - 0.5) * vary * 2 }); }
}
