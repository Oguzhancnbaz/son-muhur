import { TAU, Kit, seed, rnd, mat, lit, sector, poly, ngon, plate, disc, gear, box, lathe, ball, torus, tube, crystal, blade } from "./kit.js";
const P = Math.PI, H = P / 2;
const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
/* Malzemeler */
const M = {
  obs: () => mat(0x3a3350, { rough: 0.55, wear: 2.1, bump: 0.7 }), obsD: () => mat(0x231d33, { rough: 0.6, wear: 1.8 }), gold: () => mat(0xd9a441, { kind: "metal", rough: 0.32, metal: 0.85, wear: 1.3 }),
  steel: () => mat(0x49566b, { kind: "metal", rough: 0.38, metal: 0.7, wear: 1.8 }), dark: () => mat(0x1c212d, { kind: "metal", rough: 0.45, metal: 0.5, wear: 2.4 }),
  lacq: () => mat(0x2a2024, { kind: "wood", rough: 0.4, clear: 0.6, wear: 1.9 }), red: () => mat(0xa8231f, { kind: "wood", rough: 0.45, clear: 0.5, wear: 1.4 }), paper: () => mat(0xcbb68c, { kind: 'metal', rough: 0.9, wear: 1.1, bump: 0.6 }), tile: () => mat(0x4a4f5c, { rough: 0.6, wear: 1.7, bump: 0.6 }),
  rock: () => mat(0x4d3833, { rough: 0.85, wear: 1.7, bump: 1.8 }), rockD: () => mat(0x2c1f20, { rough: 0.8, wear: 1.9, bump: 1.6 }), horn: () => mat(0x1d161a, { kind: "metal", rough: 0.25, clear: 1, wear: 2.6 }),
  ice: () => mat(0x6fb4dc, { kind: "ice", rough: 0.12, clear: 1, wear: 1.35 }), iceD: () => mat(0x2f74aa, { kind: "ice", rough: 0.2, clear: 0.8, wear: 1.7 }), snow: () => mat(0xe2ecf8, { kind: null, rough: 0.95, wear: 1.05 }),
  bark: () => mat(0x7a5232, { kind: "wood", rough: 0.85, wear: 1.5, bump: 1.8 }), cut: () => mat(0xb0844f, { kind: "wood", rough: 0.8, wear: 1.2 }), moss: () => mat(0x6e9a3a, { rough: 1, wear: 1.2, bump: 2 }), leaf: () => mat(0x4a8f35, { kind: 'metal', rough: 0.7, wear: 1.5, bump: 0.6 }), leafG: () => mat(0xc79a35, { kind: 'metal', rough: 0.7, wear: 1.4, bump: 0.6 }),
  navy: () => mat(0x333b8a, { kind: 'metal', rough: 0.35, clear: 0.6, wear: 1.7 }), marble: () => mat(0x5a62a8, { rough: 0.4, clear: 0.4, wear: 1.5, bump: 0.6 }), silver: () => mat(0xc9d3f2, { kind: "metal", rough: 0.25, metal: 0.8, wear: 1.2 }),
  brass: () => mat(0xc98a3a, { kind: "metal", rough: 0.34, metal: 0.8, wear: 1.4 }), copper: () => mat(0xb0552c, { kind: "metal", rough: 0.36, metal: 0.75, wear: 1.5 }), iron: () => mat(0x4a4038, { kind: "metal", rough: 0.55, metal: 0.55, wear: 1.8 }),
  bone: () => mat(0xd6c6aa, { rough: 0.6, wear: 1.2, bump: 0.5, scale: 0.8 }), boneD: () => mat(0x9c8874, { rough: 0.75, wear: 1.4, bump: 1.2 }), wine: () => mat(0x5a1424, { rough: 0.4, clear: 0.6, wear: 1.7 }), rose: () => mat(0xc21d36, { kind: null, rough: 0.5, wear: 1.3 }),
};
const memo = {}, m = (k) => (memo[k] ??= M[k]());
const L = {}, li = (c, k) => (L[c + "_" + k] ??= lit(c, k));
const rivets = (k, n, r, z, s, mt, off = 0) => k.around(n, r, ball(s, 10), m(mt), { z, off });
const gem = (r, h) => { const g = crystal(r, h, 6, 0.5, 1); return g.rotateX(H); };

/* ---------- Gövdeler ---------- */
const BODY = {
  obsidian_arcane(k, s) {
    const R = 0.86, V = li(0xa24bff, 3.2);
    k.add(plate(8, R + 0.05, 0.16, 0.03, P / 8), m("obsD")); k.course(8, 0.63, R - 0.02, 0.3, m("obs"), { off: P / 8, z: 0.05, b: 0.03 });
    k.add(plate(8, 0.62, 0.2, 0.02, P / 8), m("obsD")); k.course(12, 0.42, 0.59, 0.24, m("obs"), { z: 0.02 });
    k.add(torus(0.61, 0.022), m("gold"), { z: 0.3 }); k.add(torus(0.4, 0.018), m("gold"), { z: 0.27 });
    k.around(8, 0.8, box(0.24, 0.24, 0.44, 0.03), m("obs"), { off: H + P / 8 * 0 }); k.around(8, 0.8, box(0.2, 0.2, 0.03, 0.01), m("gold"), { z: 0.44 }); k.around(8, 0.8, poly([[0, 0.075], [0.05, 0], [0, -0.075], [-0.05, 0]], 0.03, 0.008), V, { z: 0.47 });
    k.around(8, 0.5, box(0.02, 0.12, 0.02, 0.004), V, { z: 0.26, off: H + P / 8 });
    if (s > 0) k.around(s > 2 ? 8 : 4, 0.84, crystal(0.085, 0.3 + s * 0.02, 6, 0.6), li(0x8c3df0, 1.1), { z: 0.3, off: H + P / 8 });
    if (s > 0) k.around(8, 0.84, blade(0.24, 0.2, 0, 0.08), m("gold"), { z: 0.16, off: H + P / 8 });
    if (s > 1) { k.around(4, 0.86, blade(0.3, 0.2, 0, 0.12), m("gold"), { z: 0.3 }); k.around(4, 0.9, blade(0.18, 0.09, 0, 0.05), V, { z: 0.42 }); k.add(torus(0.73, 0.02), m("gold"), { z: 0.36 }); }
    if (s > 2) { k.add(torus(1.0, 0.018), m("gold"), { z: 0.2 }); k.around(8, 0.7, gem(0.05, 0.16), V, { z: 0.34, off: H + P / 8 }); }
  },
  neon_core(k, s) {
    const C = li(0x27e6ff, 3), G = li(0xff3fb4, 3);
    k.add(plate(6, 0.92, 0.14, 0.03, H), m("dark")); k.add(plate(6, 0.84, 0.26, 0.05, H), m("steel")); k.add(plate(6, 0.68, 0.34, 0.02, H, 0.42), m("dark"));
    k.around(6, 0.66, box(0.52, 0.02, 0.03, 0.005), C, { z: 0.33, off: 0 }); k.around(6, 0.76, box(0.3, 0.1, 0.06, 0.02), m("dark"), { z: 0.25, off: 0 }); k.around(6, 0.77, box(0.2, 0.025, 0.02, 0.005), G, { z: 0.31, off: 0 });
    k.around(6, 0.86, poly([[-0.1, -0.1], [0.1, -0.1], [0.06, 0.12], [-0.06, 0.12]], 0.42, 0.03), m("steel")); k.around(6, 0.86, box(0.03, 0.15, 0.02, 0.005), C, { z: 0.42 });
    k.course(18, 0.44, 0.56, 0.38, m("steel"), { gap: 0.014 }); k.add(torus(0.42, 0.014), G, { z: 0.37 });
    if (s > 0) { k.around(6, 0.92, box(0.2, 0.16, 0.24, 0.03), m("dark"), { off: 0 }); k.around(6, 0.92, disc(0.05, 0.03, 0.01), G, { z: 0.24, off: 0 }); k.around(6, 0.98, box(0.26, 0.03, 0.03, 0.006), C, { z: 0.16, off: 0 }); }
    if (s > 1) { k.around(6, 0.98, poly([[-0.07, -0.12], [0.07, -0.12], [0.03, 0.17], [-0.03, 0.17]], 0.34, 0.025), m("steel")); k.around(6, 1.0, box(0.025, 0.2, 0.02, 0.005), G, { z: 0.34 }); for (const d of [-0.09, 0.09]) k.around(6, 0.6, box(0.015, 0.14, 0.02, 0.004), C, { z: 0.38, off: H + d }); }
    if (s > 2) { k.add(plate(6, 1.08, 0.08, 0.02, 0, 0.98), m("steel"), { z: 0.05 }); k.add(plate(6, 1.045, 0.04, 0.008, 0, 1.015), C, { z: 0.11 }); k.around(6, 1.02, ball(0.055, 14), C, { z: 0.2, off: 0 }); }
  },
  ancient_ink(k, s) {
    const F = li(0xff5a36, 2.4);
    const roof = (r, z, mt, trim, rot = 0) => { // Köşeleri yukarı kıvrık dört yüzlü çatı
      const pts = []; for (let i = 0; i < 4; i++) { const a = rot + P / 4 + i * H, c = pol(r * 1.28, a), n = rot + P / 4 + (i + 0.5) * H, q = pol(r * 0.84, n); pts.push([c, a], [q, n]); }
      const line = []; for (let i = 0; i < 4; i++) { const a = rot + P / 4 + i * H; for (let j = 0; j < 12; j++) { const t = j / 12, b = a + t * H, w = Math.abs(t - 0.5) * 2; line.push(pol(r * (0.86 + 0.42 * w ** 2.6), b)); } }
      k.add(poly(line, 0.1, 0.02), m(mt), { z }); k.add(poly(line.map(([x, y]) => [x * 0.93, y * 0.93]), 0.06, 0.02), m(trim), { z: z + 0.07 });
      for (let i = 0; i < 4; i++) { const a = rot + P / 4 + i * H; k.add(tube([[...pol(0.4, a), z + 0.2], [...pol(r * 0.8, a), z + 0.12], [...pol(r * 1.24, a), z + 0.2]], 0.032, 0.7), m("red")); k.add(ball(0.045, 14), m("gold"), { x: pol(r * 1.24, a)[0], y: pol(r * 1.24, a)[1], z: z + 0.2 });
        for (let j = -4; j <= 4; j++) { const n = a + P / 4, d = r * 0.8, o = j * r * 0.15, x0 = Math.cos(n), y0 = Math.sin(n); k.add(box(0.045, r * 0.42, 0.05, 0.015), m("tile"), { x: x0 * (d - r * 0.18) - y0 * o, y: y0 * (d - r * 0.18) + x0 * o, z: z + 0.11, a: n - H, tint: 0.9 + rnd() * 0.3 }); } }
    };
    if (s > 1) roof(0.84, -0.12, "lacq", "tile", P / 4);
    roof(0.8 + s * 0.02, 0.02, "lacq", "tile"); if (s > 0) roof(0.63, 0.16, "red", "tile", s > 1 ? 0 : P / 4 * 0);
    k.add(disc(0.5, 0.16, 0.02), m("red"), { z: 0.2 }); k.add(disc(0.45, 0.16, 0.015), m("paper"), { z: 0.23 }); k.course(16, 0.43, 0.5, 0.1, m("lacq"), { z: 0.33 }); k.around(4, 0.465, box(0.08, 0.06, 0.03, 0.01), m("gold"), { z: 0.43 });
    k.around(4, 0.76, ball(0.06, 18), F, { z: 0.24 }); k.around(4, 0.76, torus(0.065, 0.014), m("lacq"), { z: 0.26 });
    if (s > 2) { k.around(4, 0.98, ball(0.075, 18), F, { z: 0.2 }); k.around(4, 0.98, torus(0.08, 0.016), m("gold"), { z: 0.22 }); k.around(4, 0.62, box(0.16, 0.2, 0.03, 0.008), m("paper"), { z: 0.34, off: H }); k.around(4, 0.62, box(0.05, 0.12, 0.02, 0.005), m("red"), { z: 0.37, off: H }); }
  },
  ember(k, s) {
    const V = li(0xff5a14, 3.4), Y = li(0xff9a26, 2.4);
    const jag = (n, r, j) => Array.from({ length: n }, (_, i) => pol(r * (1 - rnd() * j), (i / n) * TAU));
    k.add(poly(jag(22, 0.94, 0.12), 0.1, 0.03), m("rockD")); k.add(disc(0.86, 0.13, 0), V);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, w = TAU / 11 - 0.07 - rnd() * 0.05; k.add(sector(0.66, 0.84 + rnd() * 0.09, a, a + w, 0.26 + rnd() * 0.12, 0.035), m("rock"), { tint: 0.8 + rnd() * 0.45 }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, w = TAU / 8 - 0.09; k.add(sector(0.42, 0.62, a, a + w, 0.24 + rnd() * 0.07, 0.03), m("rockD"), { tint: 0.9 + rnd() * 0.5 }); }
    k.add(torus(0.4, 0.03), m("horn"), { z: 0.27 }); k.add(disc(0.37, 0.1, 0), V); for (let i = 0; i < 7; i++) k.add(sector(0.09, 0.36, (i / 7) * TAU + 0.05, ((i + 1) / 7) * TAU - 0.05, 0.16 + rnd() * 0.04, 0.02), m('rock'));
    const horn = (r, a, l, w, b) => { const [x, y] = pol(r, a), [x1, y1] = pol(r + l * 0.6, a + b * 0.4), [x2, y2] = pol(r + l, a + b); k.add(tube([[x, y, 0.2], [x1, y1, 0.38], [x2, y2, 0.5]], w, 0.08), m("horn")); };
    for (let i = 0; i < 5 + (s > 0 ? 0 : 0); i++) horn(0.78, H + (i / 5) * TAU, 0.24 + s * 0.02, 0.07, 0.14);
    if (s > 0) for (let i = 0; i < 5; i++) { const a = H + ((i + 0.5) / 5) * TAU; k.add(gem(0.09, 0.26), li(0xff3a0c, 1.6), { x: pol(0.84, a)[0], y: pol(0.84, a)[1], z: 0.2, rx: 0.2 }); }
    if (s > 1) for (let i = 0; i < 10; i++) horn(0.86, H + ((i + 0.5) / 10) * TAU, 0.24, 0.055, i % 2 ? 0.1 : -0.1);
    if (s > 2) { for (let i = 0; i < 5; i++) { horn(0.6, H + (i / 5) * TAU, 0.5, 0.075, -0.26); } k.around(10, 0.64, box(0.035, 0.11, 0.05, 0.01), Y, { z: 0.27, jitter: 0.3 }); k.add(torus(0.65, 0.016), Y, { z: 0.28 }); }
  },
  winter(k, s) {
    const V = li(0x35b8ff, 1);
    k.add(plate(12, 0.8, 0.14, 0.03), m("iceD")); k.course(12, 0.58, 0.78, 0.3, m("ice"), { b: 0.035, vary: 0.25 }); k.add(disc(0.58, 0.2, 0.02), m("iceD")); k.course(6, 0.41, 0.56, 0.28, m("ice"), { off: P / 6, b: 0.03 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rnd() * 0.25, w = 0.2 + rnd() * 0.28, r0 = 0.64 + rnd() * 0.05; k.add(sector(r0, r0 + 0.1 + rnd() * 0.04, a, a + w, 0.1, 0.045), m("snow"), { z: 0.28 }); }
    // Altı kollu kar tanesi
    k.around(6, 0.66, crystal(0.1, 0.42 + s * 0.02, 6, 0.4, 0.8), m("ice"), { z: 0.24 });
    k.around(6, 0.5, poly([[0, 0.09], [0.035, 0], [0, -0.09], [-0.035, 0]], 0.03, 0.006), V, { z: 0.27 }); k.add(torus(0.39, 0.016), V, { z: 0.24 });
    const side = (r, d, l, w) => { for (let i = 0; i < 6; i++) { const a = H + (i / 6) * TAU, [x, y] = pol(r, a); for (const q of [1, -1]) k.add(crystal(w, l, 6, 0.5), m("ice"), { x, y, z: 0.24, a: a - H + q * d }); } };
    if (s > 0) side(0.8, 0.95, 0.24, 0.05);
    if (s > 1) { side(0.95, 0.95, 0.15, 0.036); k.around(6, 0.78, crystal(0.085, 0.3, 6, 0.55), m("iceD"), { z: 0.12, off: H + P / 6 }); }
    if (s > 2) { k.around(12, 0.74, crystal(0.055, 0.38, 6, 0.6), V, { z: 0.14, off: H + P / 12 }); k.around(6, 0.66, gem(0.06, 0.18), V, { z: 0.3 , off: H + P / 6}); }
  },
  grove(k, s) {
    const V = li(0x3dffb0, 2.6);
    const root = (a, l, w, b) => { const p = [0.5, 0.72, 0.72 + l * 0.5, 0.72 + l].map((r, i) => [...pol(r, a + b * i * i * 0.05 + Math.sin(i * 2 + a * 5) * 0.04), [0.22, 0.2, 0.1, 0.02][i]]); k.add(tube(p, w, 0.15), m("bark")); };
    for (let i = 0; i < 9 + s * 2; i++) root((i / (9 + s * 2)) * TAU + rnd() * 0.2, 0.24 + rnd() * 0.08 + s * 0.02, 0.1, rnd() > 0.5 ? 1 : -1);
    k.add(poly(Array.from({ length: 40 }, (_, i) => pol(0.74 + 0.03 * Math.sin(i * 2.3) + rnd() * 0.02, (i / 40) * TAU)), 0.3, 0.04), m("bark")); k.add(disc(0.66, 0.33, 0.02), m("cut"));
    for (const r of [0.6, 0.53, 0.46]) k.add(torus(r, 0.008), m("bark"), { z: 0.33 }); k.course(9, 0.38, 0.44, 0.38, m("bark"), { gap: 0.02 });
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, [x, y] = pol(0.64 + rnd() * 0.1, a); k.add(ball(0.07 + rnd() * 0.06, 14).scale(1, 1, 0.5), m("moss"), { x, y, z: 0.29 }); }
    const leafs = (n, r, l, w, mt, z, off = 0) => k.around(n, r, () => blade(l * (0.85 + rnd() * 0.3), w, (rnd() - 0.5) * 0.1, 0.035, 0.012), m(mt), { z, off: H + off, jitter: 0.5 });
    leafs(8, 0.72, 0.2, 0.12, "leaf", 0.3);
    for (let i = 0; i < 4; i++) { const a = P / 4 + i * H, [x, y] = pol(0.66, a); k.add(gem(0.05, 0.16), V, { x, y, z: 0.3 }); }
    if (s > 0) { leafs(14, 0.78, 0.26, 0.15, "leaf", 0.2, 0.2); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.5, [x, y] = pol(0.84, a); k.add(ball(0.075, 18).scale(1, 1, 0.6), m("rose"), { x, y, z: 0.28 }); for (let j = 0; j < 4; j++) k.add(ball(0.014, 8), m("snow"), { x: x + Math.cos(j * 1.7) * 0.036, y: y + Math.sin(j * 1.7) * 0.036, z: 0.318 }); } }
    if (s > 1) { leafs(18, 0.86, 0.26, 0.15, "leafG", 0.12); for (let i = 0; i < 4; i++) for (const q of [1, -1]) { const a = i * H + H; k.add(tube([[...pol(0.62, a), 0.3], [...pol(0.84, a + q * 0.1), 0.42], [...pol(1.02, a + q * 0.3), 0.46]], 0.035, 0.25), m("bark")); k.add(tube([[...pol(0.84, a + q * 0.1), 0.42], [...pol(1.0, a + q * 0.08), 0.46], [...pol(1.1, a + q * 0.12), 0.46]], 0.025, 0.25), m("bark")); } }
    if (s > 2) { leafs(22, 0.9, 0.24, 0.13, "leaf", 0.06, 0.1); k.around(8, 0.56, gem(0.035, 0.12), V, { z: 0.33 }); k.around(4, 1.0, ball(0.05, 14), V, { z: 0.3, off: 0 }); }
  },
  cosmos(k, s) {
    const V = li(0x8fb4ff, 2.8), W = li(0xfff2c4, 2.8);
    k.add(disc(0.9, 0.12, 0.03), m("navy")); k.add(torus(0.88, 0.028), m("gold"), { z: 0.13 }); k.course(12, 0.66, 0.83, 0.2, m("marble"), { b: 0.02, vary: 0.1 }); k.add(disc(0.64, 0.18, 0.02), m("navy")); k.add(torus(0.65, 0.022), m("gold"), { z: 0.2 });
    k.around(12, 0.745, (i) => (i % 3 ? disc(0.022, 0.02, 0.005) : poly(Array.from({ length: 8 }, (_, j) => pol(j % 2 ? 0.02 : 0.06, (j / 8) * TAU)), 0.02, 0.004)), W, { z: 0.21, off: P / 12 });
    for (let i = 0; i < 26; i++) { const [x, y] = pol(0.42 + rnd() * 0.2, rnd() * TAU); k.add(ball(0.006 + rnd() * 0.009, 8), W, { x, y, z: 0.185 }); }
    k.add(lathe([[0.375, 0.1], [0.375, 0.25], [0.39, 0.265], [0.43, 0.265], [0.445, 0.25], [0.445, 0.1]], 64), m("gold"));
    const orbit = (r, tilt, a, sz, mt) => { const e = torus(r, 0.014); k.add(e, m("gold"), { z: 0.3, rx: tilt }); const [x, y] = pol(r, a); k.add(ball(sz, 24), typeof mt === "string" ? m(mt) : mt, { x, y, z: 0.3 }); };
    orbit(0.54, 0, 0.9, 0.06, "copper"); k.around(4, 0.9, blade(0.16, 0.1, 0, 0.1), m("gold"), { z: 0.08 });
    if (s > 0) { orbit(0.75, 0, 2.6, 0.085, "marble"); const [x, y] = pol(0.75, 2.6); k.add(torus(0.125, 0.014).scale(1, 0.55, 1), m("gold"), { x, y, z: 0.33, a: 0.5 }); k.around(4, 0.9, blade(0.12, 0.08, 0, 0.1), m("silver"), { z: 0.08, off: H + P / 4 }); }
    if (s > 1) { orbit(0.98, 0, 4.4, 0.09, "iceD"); k.around(4, 0.96, blade(0.2, 0.1, 0, 0.1), m("gold"), { z: 0.22 }); k.add(disc(1.0, 0.04, 0.01, 0.94), m("navy"), { z: 0.1 }); }
    if (s > 2) { orbit(1.08, 0, 5.8, 0.07, V); orbit(0.98, 0, 1.2, 0.055, "rose"); k.around(24, 1.03, box(0.016, 0.07, 0.03, 0.005), m("gold"), { z: 0.26 }); k.around(8, 0.58, poly(Array.from({ length: 8 }, (_, j) => pol(j % 2 ? 0.018 : 0.055, (j / 8) * TAU)), 0.03, 0.005), V, { z: 0.19 }); }
  },
  brass(k, s) {
    const V = li(0x5cc8ff, 2.6), F = li(0xff8a2a, 2.8);
    k.add(gear(16, 0.8, 0.94, 0.16, 0.02), m("brass")); k.add(disc(0.78, 0.24, 0.03), m("copper")); k.course(8, 0.56, 0.74, 0.3, m("brass"), { b: 0.02, vary: 0.12 }); rivets(k, 24, 0.71, 0.31, 0.016, "iron"); rivets(k, 24, 0.59, 0.31, 0.013, "iron", 0.1);
    k.add(disc(0.54, 0.26, 0.02), m("iron")); k.add(gear(20, 0.44, 0.5, 0.33, 0.01, 0.38), m("gold")); k.around(8, 0.65, disc(0.04, 0.03, 0.008), V, { z: 0.3, off: P / 8 }); k.around(8, 0.65, torus(0.044, 0.012), m("iron"), { z: 0.33, off: P / 8 });
    const dome = (r, a, q) => { const [x, y] = pol(r, a); k.add(ball(q, 28).scale(1, 1, 0.8), m("copper"), { x, y, z: 0.22 }); k.add(torus(q, 0.018), m("brass"), { x, y, z: 0.24 }); k.add(disc(q * 0.32, 0.06, 0.01), m("brass"), { x, y, z: 0.22 + q * 0.74 }); };
    const pipe = (a0, a1, r, w = 0.032) => { const p = []; for (let i = 0; i <= 6; i++) p.push([...pol(i === 0 || i === 6 ? r - 0.16 : r, a0 + ((a1 - a0) * i) / 6), i === 0 || i === 6 ? 0.28 : 0.34]); k.add(tube(p, w), m("copper")); for (const q of [1, 5]) k.add(ball(w * 1.35, 14), m("brass"), { x: p[q][0], y: p[q][1], z: p[q][2] }); };
    pipe(0.3, 1.2, 0.84); pipe(0.3 + P, 1.2 + P, 0.84);
    if (s > 0) for (let i = 0; i < 4; i++) dome(0.86, P / 4 + i * H + 0.35, 0.12);
    if (s > 1) { for (let i = 0; i < 4; i++) { const [x, y] = pol(0.95, i * H + H); k.add(gear(10, 0.13, 0.17, 0.1, 0.01, 0.05), m(i % 2 ? "gold" : "iron"), { x, y, z: 0.18, a: i * 0.2 }); k.add(disc(0.045, 0.16, 0.01), m("iron"), { x, y, z: 0.16 }); } pipe(1.9, 2.8, 0.84); pipe(1.9 + P, 2.8 + P, 0.84); }
    if (s > 2) { k.add(gear(28, 1.0, 1.08, 0.08, 0.012, 0.9), m("iron"), { z: 0.02 }); for (let i = 0; i < 4; i++) { const [x, y] = pol(1.0, P / 4 + i * H - 0.12); k.add(lathe([[0.001, 0.05], [0.09, 0.05], [0.075, 0.42], [0.095, 0.44], [0.095, 0.5], [0.06, 0.5], [0.055, 0.36], [0.001, 0.36]]), m("brass"), { x, y }); k.add(disc(0.055, 0.02, 0), F, { x, y, z: 0.4 }); } k.around(8, 0.8, box(0.08, 0.03, 0.03, 0.006), F, { z: 0.25, off: 0.2 }); }
  },
  moon(k, s) {
    const V = li(0xff2f4e, 2.6);
    k.add(plate(12, 0.84, 0.14, 0.03, P / 12), m("boneD")); k.add(disc(0.8, 0.17, 0), li(0x9c0f26, 0.9)); k.course(12, 0.62, 0.8, 0.28, m("bone"), { b: 0.03, vary: 0.12, gap: 0.02 }); k.add(disc(0.6, 0.2, 0.02), m("wine"));
    k.around(12, 0.52, sector(0.02, 0.12, H - 0.5, H + 0.5, 0.05, 0.012), m("bone"), { z: 0.18 }); k.add(lathe([[0.38, 0.1], [0.38, 0.27], [0.4, 0.285], [0.43, 0.285], [0.45, 0.27], [0.45, 0.1]], 64), m("bone")); k.add(torus(0.6, 0.014), V, { z: 0.21 });
    const cres = (R, w, h) => { const p = [], q = []; for (let i = 0; i <= 28; i++) { const t = i / 28, a = -0.35 + t * (P + 0.7); p.push(pol(R, a)); const o = pol(R - w * 0.15, a); const kk = Math.sin(t * P) ** 0.8 * w; q.push(pol(R - 0.012 - kk, a)); } return poly([...p, ...q.reverse()], h, 0.012); };
    const rose = (r, a, q, z = 0.28) => { const [x, y] = pol(r, a); for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU + l * 0.6, rr = q * (0.62 - l * 0.22); k.add(ball(q * (0.52 - l * 0.1), 14).scale(1, 1, 0.55), m("rose"), { x: x + Math.cos(b) * rr, y: y + Math.sin(b) * rr, z: z + l * q * 0.28, tint: 0.85 + l * 0.2 }); } };
    k.around(6, 0.78, blade(0.24 + s * 0.02, 0.15, 0, 0.12), m("bone"), { z: 0.16 }); for (let i = 0; i < 3; i++) rose(0.71, H + P / 6 + (i / 3) * TAU, 0.07);
    if (s > 0) { k.around(3, 0.93, cres(0.24, 0.15, 0.1), m("silver"), { z: 0.3, off: H }); k.around(6, 0.7, gem(0.035, 0.1), V, { z: 0.28 }); }
    if (s > 1) { k.around(3, 0.93, cres(0.24, 0.15, 0.1), m("bone"), { z: 0.3, off: H + P / 3 }); for (let i = 0; i < 3; i++) rose(0.71, H - P / 6 + (i / 3) * TAU + P / 3 * 0, 0.075); }
    if (s > 2) { k.around(6, 0.82, blade(0.36, 0.16, 0, 0.1), m("wine"), { z: 0.2, off: H + P / 6 }); k.around(6, 0.88, blade(0.2, 0.05, 0, 0.03), V, { z: 0.3, off: H + P / 6 }); k.around(12, 0.92, gem(0.03, 0.12), V, { z: 0.14, off: P / 12 }); k.around(12, 0.55, box(0.016, 0.06, 0.02, 0.004), V, { z: 0.25, off: P / 12 }); }
  },
};
/* ---------- Dönen halkalar: gövdenin çevresinde ---------- */
const ROTOR = {
  obsidian_arcane(k, s) { const n = 4 + s * 2; k.around(n, 1.12, poly([[0, 0.15], [0.06, 0], [0, -0.13], [-0.06, 0]], 0.09, 0.03), m("obs")); k.around(n, 1.12, poly([[0, 0.075], [0.022, 0], [0, -0.065], [-0.022, 0]], 0.03, 0.006), li(0xa24bff, 3), { z: 0.08 }); },
  neon_core(k, s) { const n = 3 + s; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.add(sector(1.12, 1.18, a, a + (TAU / n) * 0.62, 0.05, 0.012), m("steel")); k.add(sector(1.14, 1.16, a + 0.04, a + (TAU / n) * 0.62 - 0.04, 0.02, 0.004), li(i % 2 ? 0xff3fb4 : 0x27e6ff, 3), { z: 0.05 }); } },
  ancient_ink(k, s) { const n = 4 + s * 2; k.around(n, 1.14, box(0.1, 0.2, 0.02, 0.006), m("paper")); k.around(n, 1.14, box(0.03, 0.13, 0.02, 0.005), m("red"), { z: 0.015 }); k.around(n, 1.04, ball(0.02, 10), m("gold")); },
  ember(k, s) { const n = 7 + s * 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.2, [x, y] = pol(1.1 + rnd() * 0.12, a), q = 0.04 + rnd() * 0.05; k.add(poly(ngon(5, q, rnd() * 6), q, q * 0.25), m("rock"), { x, y, z: 0.05 }); if (i % 2) k.add(ball(q * 0.42, 10), li(0xff5a14, 3), { x: x + q * 0.9, y, z: 0.05 }); } },
  winter(k, s) { const n = 6 + s * 2; k.around(n, 1.06, crystal(0.04, 0.19, 6, 0.5), m("ice")); k.around(n, 1.17, ball(0.018, 10), li(0x7fe6ff, 1.7), { off: H + P / n }); },
  grove(k, s) { const n = 7 + s * 3; k.around(n, 1.1, () => blade(0.15, 0.09, 0.05, 0.025, 0.008), m("leaf"), { jitter: 1.6 }); k.around(n, 1.16, ball(0.022, 10), li(0x9dff5c, 2.6), { off: H + P / n }); },
  cosmos(k, s) { k.add(torus(1.16, 0.012), m("gold")); const n = 3 + s; for (let i = 0; i < n; i++) { const [x, y] = pol(1.16, (i / n) * TAU + i * 0.13); k.add(ball(0.045 + (i % 3) * 0.014, 20), m(["marble", "copper", "silver", "iceD", "rose", "gold"][i]), { x, y }); } k.around(n, 1.16, ball(0.016, 8), li(0xfff2c4, 2.8), { off: 0.7 }); },
  brass(k, s) { k.add(gear(36, 1.13, 1.18, 0.05, 0.008, 1.07), m("brass")); k.around(6 + s * 2, 1.1, disc(0.018, 0.02, 0.004), s > 1 ? li(0x5cc8ff, 2.6) : m("iron"), { z: 0.05 }); },
  moon(k, s) { const n = 3 + s; k.around(n, 1.0, blade(0.26, 0.1, 0.12, 0.04, 0.012), m("bone")); k.around(n * 2, 1.14, ball(0.02, 10), li(0xff2f4e, 2.6), { off: 0.4 }); },
};
/* ---------- Namlular: +y'ye bakar, dönme noktası (0,-0.45) ---------- */
// r: geri tepme 0..1, c: şarj 0..1, q: kare
const GUN = {
  obsidian_arcane(k, r, c) { const V = li(0xa24bff, 1.6 + c * 4), y = -r * 0.14; k.add(disc(0.3, 0.12, 0.03), m("obs"), { y: -0.45 }); k.add(poly([[-0.15, -0.6], [0.15, -0.6], [0.1, 0.62], [-0.1, 0.62]], 0.2, 0.04), m("obs"), { y, z: 0.1 }); k.add(box(0.05, 0.85, 0.03, 0.01), V, { y: y + 0.12, z: 0.29 }); for (const h of [-0.18, 0.16, 0.52]) k.add(box(0.3 - (h + 0.2) * 0.1, 0.07, 0.24, 0.02), m("gold"), { y: y + h, z: 0.09 }); for (const q of [1, -1]) k.add(blade(1.1, 0.17, -q * 0.05, 0.1), m("gold"), { x: q * (0.21 + r * 0.05), y: -0.28 + y * 0.5, z: 0.12 }); k.add(crystal(0.07, 0.3, 6, 0.6), V, { y: y + 0.6, z: 0.2 }); },
  neon_core(k, r, c) { const C = li(0x27e6ff, 1.6 + c * 4), G = li(0xff3fb4, 2.4), y = -r * 0.14; k.add(plate(6, 0.32, 0.14, 0.03, H), m("dark"), { y: -0.45 }); k.add(box(0.5, 0.4, 0.2, 0.04), m("steel"), { y: -0.3 + y, z: 0.06 }); for (const q of [1, -1]) { k.add(poly([[-0.075, -0.3], [0.075, -0.3], [0.075, 0.85], [-0.02 * q - 0.03, 0.98], [-0.075, 0.85]], 0.2, 0.025), m("dark"), { x: q * 0.17, y: y - 0.05, z: 0.1 }); k.add(box(0.025, 0.95, 0.03, 0.006), G, { x: q * 0.19, y: y + 0.28, z: 0.29 }); for (let i = 0; i < 4; i++) k.add(box(0.17, 0.06, 0.23, 0.015), m("steel"), { x: q * 0.17, y: y - 0.02 + i * 0.23, z: 0.1 }); } k.add(box(0.1, 0.95, 0.06, 0.02), C, { y: y + 0.3, z: 0.1 }); },
  ancient_ink(k, r, c) { const y = -r * 0.15; k.add(disc(0.3, 0.12, 0.03), m("red"), { y: -0.45 }); const bam = (x, l, w) => { k.add(tube([[0, 0, 0], [0, l / 2, 0], [0, l, 0]], w), m("cut"), { x, y: y - 0.5, z: 0.18 }); for (let i = 1; i < 5; i++) k.add(torus(w * 1.02, 0.018).rotateX(H), m("bark"), { x, y: y - 0.5 + (l * i) / 4.4, z: 0.18 }); k.add(disc(w * 0.99, 0.02, 0).rotateX(-H), m("lacq"), { x, y: y - 0.5 + l, z: 0.18 }); k.add(torus(w * 0.8, 0.02).rotateX(H), li(0xff5a36, 0.4 + c * 5), { x, y: y - 0.5 + l + 0.01, z: 0.18 }); }; bam(-0.19, 1.2, 0.09); bam(0.19, 1.2, 0.09); bam(0, 1.42, 0.115); for (const h of [-0.25, 0.2]) { k.add(box(0.62, 0.1, 0.28, 0.03), m("red"), { y: y + h, z: 0.08 }); k.add(box(0.12, 0.13, 0.04, 0.01), m("gold"), { y: y + h, z: 0.35 }); } },
  ember(k, r, c) { const V = li(0xff5a14, 1.8 + c * 4), y = -r * 0.16; k.add(poly(ngon(9, 0.33), 0.14, 0.04), m("rock"), { y: -0.45 }); k.add(lathe([[0.001, 0], [0.26, 0], [0.29, 0.25], [0.2, 0.55], [0.19, 0.95], [0.26, 1.12], [0.25, 1.2], [0.15, 1.2], [0.14, 1.0], [0.001, 1.0]], 14).rotateX(-H), m("rockD"), { y: y - 0.55, z: 0.22 }); k.add(torus(0.17, 0.035).rotateX(H), V, { y: y + 0.63, z: 0.22 }); for (const h of [0.05, 0.28]) k.add(torus(0.215, 0.028).rotateX(H), V, { y: y + h - 0.05, z: 0.22 }); for (const q of [1, -1]) { k.add(tube([[q * 0.22, -0.3 + y, 0.25], [q * 0.44, 0.0 + y, 0.32], [q * 0.36, 0.42 + y, 0.4]], 0.075, 0.08), m("horn")); k.add(tube([[q * 0.17, 0.45 + y, 0.3], [q * 0.3, 0.65 + y, 0.36], [q * 0.17, 0.92 + y, 0.36]], 0.06, 0.08), m("horn")); } },
  winter(k, r, c) { const V = li(0x35b8ff, 0.8 + c * 2.5), y = -r * 0.16; k.add(plate(6, 0.31, 0.13, 0.03), m("iceD"), { y: -0.45 }); k.add(crystal(0.13, 1.4, 6, 0.4, 0.9), m("ice"), { y: y - 0.5, z: 0.22 }); k.add(box(0.03, 0.75, 0.03, 0.008), V, { y: y - 0.02, z: 0.34 }); for (const q of [1, -1]) { k.add(tube([[0, 0.02 + y, 0.2], [q * 0.32, 0.02 + y - r * 0.05, 0.22], [q * 0.56, -0.2 + y - r * 0.12, 0.22]], 0.06, 0.4), m("iceD")); for (const [px, py, l] of [[0.2, 0.05, 0.34], [0.36, 0, 0.28], [0.5, -0.13, 0.2]]) k.add(crystal(0.05, l, 6, 0.6), m("ice"), { x: q * px, y: py + y, z: 0.24, a: -q * 0.35 }); k.add(tube([[q * 0.56, -0.2 + y - r * 0.12, 0.24], [q * 0.28, -0.32 + r * 0.05, 0.24], [0, -0.42 + r * 0.12, 0.24]], 0.009), V); } k.add(ball(0.12, 16).scale(1, 1, 0.5), m("snow"), { y: y - 0.2, x: 0.05, z: 0.3 }); },
  grove(k, r, c) { const V = li(0x3dffb0, 1.4 + c * 4), y = -r * 0.08; k.add(disc(0.3, 0.14, 0.03), m("bark"), { y: -0.45 }); k.add(box(0.17, 1.15, 0.16, 0.04), m("cut"), { y: 0.0 + y, z: 0.1 }); k.add(box(0.05, 1.05, 0.03, 0.01), m("bark"), { y: 0.03 + y, z: 0.25 }); const f = r * 0.16; for (const q of [1, -1]) { k.add(tube([[0, 0.4 + y, 0.2], [q * 0.3, 0.42 + y - f * 0.4, 0.24], [q * 0.58, 0.16 + y - f, 0.24], [q * 0.66, 0.24 + y - f, 0.24]], 0.07, 0.35), m("bark")); k.add(tube([[q * 0.34, 0.4 + y - f * 0.4, 0.24], [q * 0.42, 0.55 + y - f * 0.4, 0.26], [q * 0.4, 0.68 + y - f * 0.4, 0.26]], 0.03, 0.2), m("bark")); k.add(tube([[q * 0.58, 0.16 + y - f, 0.27], [q * 0.3, -0.02 + (r ? 0.2 : -0.06), 0.27], [0, r ? 0.3 : -0.2, 0.27]], 0.011), m("leaf")); for (let i = 0; i < 3; i++) k.add(blade(0.17, 0.1, 0.03, 0.03, 0.01), m(i % 2 ? "leafG" : "leaf"), { x: q * (0.24 + i * 0.13), y: 0.36 + y - i * 0.07, z: 0.28, a: -q * (0.5 + i * 0.5) }); } if (r < 0.7) { k.add(box(0.035, 0.95, 0.035, 0.01), m("cut"), { y: 0.28, z: 0.28 }); k.add(crystal(0.075, 0.26, 4, 0.8, 0.7), V, { y: 0.72, z: 0.29 }); } for (const q of [1, -1]) k.add(ball(0.04, 12), V, { x: q * 0.1, y: -0.32, z: 0.26 }); },
  cosmos(k, r, c) { const V = li(0x8fb4ff, 1.5 + c * 5), y = -r * 0.15; k.add(disc(0.31, 0.12, 0.03), m("navy"), { y: -0.45 }); k.add(torus(0.3, 0.022), m("gold"), { y: -0.45, z: 0.12 }); k.add(lathe([[0.001, 0], [0.12, 0], [0.14, 0.08], [0.11, 0.1], [0.12, 0.45], [0.165, 0.47], [0.165, 0.88], [0.215, 0.9], [0.235, 1.4], [0.2, 1.42], [0.19, 1.3], [0.001, 1.3]], 32).rotateX(-H), m("navy"), { y: y - 0.55, z: 0.26 }); for (const [h, w] of [[-0.09, 0.17], [0.32, 0.215], [0.6, 0.232], [0.85, 0.238]]) k.add(torus(w, 0.024).rotateX(H), m("gold"), { y: y + h, z: 0.26 }); k.add(torus(0.2, 0.026).rotateX(H), V, { y: y + 0.885, z: 0.26 }); k.add(box(0.03, 0.34, 0.03, 0.008), V, { y: y + 0.1, z: 0.415 }); k.add(lathe([[0.001, 0], [0.04, 0], [0.04, 0.5], [0.055, 0.52], [0.055, 0.6], [0.001, 0.6]], 16).rotateX(-H), m("gold"), { x: 0.24, y: y - 0.2, z: 0.3 }); for (const q of [1, -1]) k.add(blade(0.3, 0.12, q * 0.12, 0.06), m("gold"), { x: q * 0.2, y: -0.35, z: 0.14, a: -q * 0.7 }); },
  brass(k, r, c, q0) { const V = li(0xff8a2a, 0.3 + c * 5), y = -r * 0.13; k.add(gear(12, 0.27, 0.33, 0.12, 0.012), m("iron"), { y: -0.45 }); k.add(box(0.46, 0.46, 0.3, 0.05), m("brass"), { y: -0.3 + y * 0.4, z: 0.06 }); for (const sx of [1, -1]) for (const sy of [-0.48, -0.12]) k.add(ball(0.026, 10), m("iron"), { x: sx * 0.18, y: sy + y * 0.4, z: 0.36 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + q0 * 0.35, x = Math.cos(a) * 0.12, z = 0.24 + Math.sin(a) * 0.12; k.add(lathe([[0.03, 0], [0.05, 0], [0.05, 1.0], [0.03, 1.0]], 14).rotateX(-H), m(i % 2 ? "iron" : "copper"), { x, y: y - 0.1, z }); k.add(disc(0.034, 0.01, 0).rotateX(-H), V, { x, y: y + 0.885, z }); } for (const h of [0.05, 0.42, 0.78]) k.add(lathe([[0.001, 0], [0.2, 0], [0.2, 0.07], [0.001, 0.07]], 28).rotateX(-H), m("brass"), { y: y + h, z: 0.24 }); for (const sx of [1, -1]) k.add(tube([[sx * 0.18, -0.4, 0.3], [sx * 0.34, -0.25, 0.3], [sx * 0.3, 0.05, 0.3], [sx * 0.19, 0.08 + y, 0.28]], 0.032), m("copper")); },
  moon(k, r, c) { const V = li(0xff2f4e, 1.4 + c * 4), y = -r * 0.1, f = r * 0.14; k.add(plate(8, 0.31, 0.13, 0.03), m("boneD"), { y: -0.45 }); k.add(poly([[-0.09, -0.62], [0.09, -0.62], [0.07, 0.5], [0, 0.62], [-0.07, 0.5]], 0.18, 0.035), m("wine"), { y, z: 0.1 }); k.add(box(0.03, 0.8, 0.03, 0.008), V, { y: y - 0.02, z: 0.27 }); for (const q of [1, -1]) { const p = [], o = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = -0.2 + t * 2.1, R = 0.55; p.push([q * (0.06 + R * Math.sin(a) * 0.95), 0.28 + y - f * t + R * (1 - Math.cos(a)) * 0.62 - 0.02]); const w = 0.17 * Math.sin(P * Math.min(1, 0.22 + t * 0.78)); o.push([p[i][0] - q * w * Math.cos(a) * 0.2 - q * w * 0.5, p[i][1] - w * Math.abs(Math.cos(a)) + w * 0.3]); } const s = [...p, ...o.reverse()]; k.add(poly(q > 0 ? s : s.reverse(), 0.1, 0.018), m("bone"), { z: 0.18 }); k.add(tube([[q * 0.56, 0.5 + y - f, 0.25], [q * 0.28, 0.12 + (r ? 0.12 : -0.05), 0.25], [0, r ? 0.3 : -0.15, 0.25]], 0.009), V); } if (r < 0.7) { k.add(box(0.04, 0.85, 0.04, 0.01), m("bone"), { y: 0.35, z: 0.27 }); k.add(blade(0.28, 0.16, 0, 0.07), m("silver"), { y: 0.68, z: 0.26 }); } k.add(ball(0.05, 14), V, { y: -0.3, z: 0.3 }); },
};
/** Namlu kareleri: 0 bekleme, 1–3 geri tepme, 4–5 şarj. */
const POSE = [[0, 0.15], [1, 1], [0.62, 0.5], [0.25, 0.2], [0, 0.5], [0, 1]];
export function build(id, part, n) {
  const k = new Kit(); seed(id.length * 977 + id.charCodeAt(1) * 31 + (part === "gun" ? 5 : 1));
  if (part === "body") BODY[id](k, n); else if (part === "rotor") ROTOR[id](k, n); else GUN[id](k, ...POSE[n], n);
  return { root: k.root, half: part === "body" ? 1.2 : part === "rotor" ? 1.36 : 1 };
}
