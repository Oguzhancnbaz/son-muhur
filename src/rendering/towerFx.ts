import { Texture } from "pixi.js";
import type { Game } from "../core/game";
import { EVOLVE_TIME, SHOT_TIME, UPGRADE_TIME, type TowerState } from "../vfx/towerState";
import { hues } from "../core/expansion";
import { handheld } from "../themes/options";
type Painter = {
  sprite: (
    tex: Texture, x: number, y: number, w: number, h?: number,
    angle?: number, tint?: number, alpha?: number, add?: boolean,
  ) => { tint: number };
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out3 = (v: number) => 1 - (1 - v) ** 3;
const TAU = Math.PI * 2;
/** Namlu ucunun kule merkezine uzaklığı. */
const MUZZLE = 82;
const mix = (a: number, b: number, k: number) => {
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s;
  return c(16) | c(8) | c(0);
};
/** Kulenin darbeyle geri itilmesi (birim). */
export function hitOffset(age: number, power: number) {
  if (age > 0.6) return 0;
  return -(3 + 5 * power) * Math.exp(-9 * age) * Math.cos(24 * age);
}
/** Evrimde taşların merkezden açılma payı; 0 yerinde. */
export function liftOf(age: number) {
  const u = age / EVOLVE_TIME;
  return u >= 0.6 || u < 0 ? 0 : 0.55 * Math.sin((Math.PI * u) / 0.6) ** 0.8;
}
/** Yeni parçaların dışarıdan gelip yerine oturması: 1 uzakta, 0 yerinde. */
export function arriveOf(age: number) {
  const u = clamp((age / EVOLVE_TIME - 0.3) / 0.38);
  return u >= 1 ? 0 : 1 - (1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2);
}
export const barrelTint = (heat: number, element: number) =>
  mix(0xffffff, element === 0 ? 0xff7a48 : element === 1 ? 0xa9e4ff : element === 4 ? 0x9a7bd0 : 0xffffff, heat * 0.75);
export const damageOf = (g: Game) => {
  const r = g.life / Math.max(1, g.max);
  return { crack: clamp((0.62 - r) / 0.2), ruin: clamp((0.34 - r) / 0.16) };
};

function crackCanvas(seed: number, arms: number) {
  const el = document.createElement("canvas");
  el.width = el.height = 256;
  const c = el.getContext("2d", { willReadFrequently: handheld })!;
  let s = seed;
  const rnd = () => (s = Math.imul(s, 16807) >>> 0) / 4294967296;
  c.translate(128, 128);
  c.lineCap = c.lineJoin = "round";
  const run = (x: number, y: number, a: number, len: number, w: number) => {
    const pts = [[x, y]];
    for (let d = 0; d < len; d += 9) {
      a += (rnd() - 0.5) * 1.15;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      pts.push([x, y]);
      if (w > 1.6 && rnd() < 0.3) run(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), len * 0.3, w * 0.5);
    }
    // Koyu yarık, alt kenarında ince ışık: taşta derinlik verir.
    for (const [dx, col, k] of [[1.3, "#d9c9ff66", 0.55], [0, "#07050c", 1]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px + dx, py + dx) : c.moveTo(px + dx, py + dx)));
      c.stroke();
    }
  };
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU + rnd() * 0.7,
      r = 112 - rnd() * 12;
    run(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI, 48 + rnd() * 26, 3.6);
  }
  return Texture.from(el, true);
}
let cracks: Texture[] | undefined;

/** Taş gövdenin üstüne: çatlaklar, şok dalgası rünleri. Namludan önce çizilir. */
export function drawBody(top: Painter, art: Record<string, Texture>, g: Game, s: TowerState, time: number, size: number, tint: number, glow: boolean, pips: boolean) {
  const { crack, ruin } = damageOf(g);
  if (crack || ruin) cracks ??= [crackCanvas(4021, 5), crackCanvas(977, 9)];
  if (crack) top.sprite(cracks![0], 0, 0, size, size, 0.4, 0xffffff, crack);
  if (ruin) {
    top.sprite(cracks![1], 0, 0, size, size, 2.1, 0xffffff, ruin);
    // Titreyen iç ışık: kule zor dayanıyor.
    const flick = 0.5 + 0.5 * Math.sin(time * 13) * Math.sin(time * 7.3);
    top.sprite(art.flare, 0, 0, size * 1.1, size * 1.1, 0, 0xff4436, 0.34 * ruin * flick, glow);
  }
  if (g.phase !== "battle" && g.phase !== "break") return;
  const flash = s.ready < 0.5 ? 1 - s.ready / 0.5 : 0,
    full = s.charge >= 1,
    lit = s.charge * 8;
  if (pips)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2,
        on = clamp(lit - i),
        r = size * 0.44,
        d = 9 + 5 * flash + (full ? Math.sin(time * 4 - i * 0.8) : 0);
      top.sprite(art.shard, Math.cos(a) * r, Math.sin(a) * r, d, d * 1.25, a + Math.PI / 2, on ? tint : 0x2a2536, 0.45 + 0.55 * on);
      if (on) top.sprite(art.flare, Math.cos(a) * r, Math.sin(a) * r, 24 + 20 * flash, 24 + 20 * flash, 0, tint, 0.4 * on + 0.4 * flash, glow);
    }
  if (flash) top.sprite(art.ring, 0, 0, size * (1 + 0.35 * (1 - flash)), size * (1 + 0.35 * (1 - flash)), 0, tint, flash * 0.9, glow);
}

/** Atış döngüsünden namlu karesi: 1–3 geri tepme, 0 bekleme, 4–5 şarj. `cycle` atışta 1'dir, sıfıra iner. */
export const gunPose = (cycle: number) =>
  cycle > 0.86 ? 1 : cycle > 0.74 ? 2 : cycle > 0.62 ? 3 : cycle > 0.34 || cycle <= 0 ? 0 : cycle > 0.14 ? 4 : 5;
/** Elemente göre namlu ateşi. */
export function drawMuzzle(p: Painter, art: Record<string, Texture>, element: number, age: number, aim: number, time: number, glow: boolean, rank: number) {
  const u = age / SHOT_TIME;
  if (u >= 1) return;
  const m = 1 - u,
    hue = hues[element],
    k = 1.35 + rank * 0.14,
    at = (r: number, side = 0) => [Math.cos(aim) * r - Math.sin(aim) * side, Math.sin(aim) * r + Math.cos(aim) * side] as const,
    [x, y] = at(MUZZLE);
  if (element === 0) {
    // Alev dili öne uzar.
    const [fx, fy] = at(MUZZLE + 14 * k * out3(u));
    p.sprite(art.flare, fx, fy, 34 * k, 84 * k * (0.5 + m * 0.5), aim + Math.PI / 2, hue, m, glow);
    p.sprite(art.flare, x, y, 30 * k, 30 * k, 0, 0xfff0b0, m, glow);
  } else if (element === 1) {
    for (let i = -1; i <= 1; i++) {
      const [fx, fy] = at(MUZZLE + 6 + 26 * out3(u), i * (7 + 16 * u));
      p.sprite(art.flare, fx, fy, 44 + 34 * u, 44 + 34 * u, 0, 0xcdf1ff, 0.6 * m, glow);
      p.sprite(art.shard, fx, fy, 9 * m + 2, 24 * m + 3, aim + i * 0.6 + Math.PI / 2, 0xeafcff, m);
    }
  } else if (element === 2) {
    // Kristalden namluya kırık ark; her karede yer değiştirir.
    for (const side of [-1, 1]) {
      let [px, py] = at(12);
      const step = Math.floor(time * 45) + side * 7;
      for (let i = 1; i <= 5; i++) {
        const wob = i === 5 ? 0 : side * 9 * Math.abs(Math.sin(step * 3.1 + i * 2.3)),
          [nx, ny] = at(12 + ((MUZZLE - 12) * i) / 5, wob),
          len = Math.hypot(nx - px, ny - py);
        p.sprite(Texture.WHITE, (px + nx) / 2, (py + ny) / 2, len, 3, Math.atan2(ny - py, nx - px), 0xfff6b8, m, glow);
        px = nx;
        py = ny;
      }
    }
    p.sprite(art.flare, x, y, 42 * k, 42 * k, 0, hue, m, glow);
  } else if (element === 3) {
    for (let i = 0; i < 3; i++) {
      const [fx, fy] = at(MUZZLE - i * 15, (i % 2 ? 1 : -1) * 5);
      p.sprite(art.flare, fx, fy + 20 * u * u * (1 + i * 0.3), 20 - i * 3, 26 + 12 * u, 0, hue, m, glow);
    }
    p.sprite(art.flare, x, y, 34 * k, 34 * k, 0, 0xb8ff7d, 0.7 * m, glow);
  } else if (element === 4) {
    // Işık içe çekilir, ortası kararır.
    const d = 74 * k * (1 - out3(u)) + 8;
    p.sprite(art.ring, x, y, d, d, -time * 5, hue, 0.95 * u + 0.2, glow);
    p.sprite(art.flare, x, y, 36 * m, 36 * m, 0, 0x12061f, m);
    p.sprite(art.flare, x, y, 26, 26, 0, hue, m, glow);
  } else {
    const d = 22 + 52 * k * out3(u);
    p.sprite(art.halo, x, y, d, d, time, hue, m, glow);
    for (const a of [0, Math.PI / 2]) p.sprite(art.flare, x, y, 12, 78 * k * m + 10, aim + a, 0xfffbe2, m, glow);
  }
}

/** Yükseltmenin kuledeki karşılığı: hangi yolu aldığın bakınca anlaşılır. */
export function drawUpgrade(p: Painter, base: Painter, art: Record<string, Texture>, g: Game, s: TowerState, aim: number, tint: number, glow: boolean) {
  const u = s.upgrade / UPGRADE_TIME;
  if (u >= 1) return;
  const m = 1 - u,
    e = out3(u);
  const at = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
  switch (s.upgradeIndex) {
    case 0: {
      const [x, y] = at(aim, 14 + 76 * e);
      p.sprite(art.flare, x, y, 46, 46, 0, 0xffd27a, m, glow);
      p.sprite(art.flare, x * 0.7, y * 0.7, 30, 70, aim + Math.PI / 2, 0xff9d4d, 0.8 * m, glow);
      break;
    }
    case 1:
      for (let i = 0; i < 8; i++) {
        const [x, y] = at((i / 8) * TAU + e * TAU, 74);
        p.sprite(art.shard, x, y, 9, 24, (i / 8) * TAU + e * TAU, tint, m * (0.3 + 0.7 * (i / 8)), glow);
      }
      break;
    case 2: {
      const d = 150 + (g.range * 2 - 150) * e;
      base.sprite(art.ring, 0, 0, d, d, 0, tint, m, glow);
      break;
    }
    case 3:
      for (let i = 0; i < 4; i++)
        p.sprite(art.flare, 0, 0, 12 + 8 * m, 40 + 150 * e, (i * Math.PI) / 4 + u * 0.5, 0xfff0c0, m, glow);
      break;
    case 4:
      for (let i = -2; i <= 2; i++) {
        const [x, y] = at(aim + i * 0.3, 40 + 62 * e);
        p.sprite(art.flare, x, y, 14, 44, aim + i * 0.3 + Math.PI / 2, tint, m, glow);
      }
      break;
    default:
      for (let i = 0; i < 3; i++) {
        const a = aim + (i * TAU) / 3 + u * 2,
          [x, y] = at(a, 58 + 34 * Math.abs(Math.sin(u * Math.PI * 2.5)));
        p.sprite(art.shard, x, y, 12, 26, a + Math.PI / 2, tint, m, glow);
        p.sprite(art.flare, x, y, 28, 28, 0, tint, 0.6 * m, glow);
      }
  }
}

/** Evrim: ışık sütunları, yerine oturma patlaması. Taşların kalkışını çağıran çizer. */
export function drawEvolve(p: Painter, base: Painter, art: Record<string, Texture>, age: number, tint: number, accent: number, glow: boolean) {
  const u = age / EVOLVE_TIME;
  if (u >= 1) return;
  const rise = Math.sin(Math.PI * clamp(u / 0.6)),
    snap = u > 0.56 ? 1 - (u - 0.56) / 0.44 : 0;
  base.sprite(art.flare, 0, 0, 260 + 90 * rise, 260 + 90 * rise, 0, tint, 0.55 * rise, glow);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + u * 1.6,
      r = 118 * (1 - clamp(u / 0.55) ** 2) + 18;
    if (u < 0.55) p.sprite(art.shard, Math.cos(a) * r, Math.sin(a) * r, 8, 26, a + Math.PI / 2, accent, rise, glow);
  }
  if (!snap) return;
  const e = out3(1 - snap);
  p.sprite(art.ring, 0, 0, 120 + 260 * e, 120 + 260 * e, 0, accent, snap, glow);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2,
      r = 60 + 85 * e;
    p.sprite(art.flare, Math.cos(a) * r, Math.sin(a) * r, 13, 82 * snap + 8, a + Math.PI / 2, tint, snap, glow);
  }
  p.sprite(art.flare, 0, 0, 180 * snap, 180 * snap, 0, 0xfff4d8, snap * 0.85, glow);
}

/** Ağır hasarda yükselen duman; namlunun üstünde kalır ama merkezi kapatmaz. */
export function drawSmoke(p: Painter, art: Record<string, Texture>, ruin: number, time: number) {
  for (let i = 0; i < 7; i++) {
    const u = (time * 0.42 + i / 7) % 1,
      a = i * 2.4 + 0.6,
      x = Math.cos(a) * 46 + 14 * Math.sin(time + i) * u,
      y = Math.sin(a) * 40 - 58 * u,
      d = 34 + 58 * u;
    p.sprite(art.flare, x, y, d, d, 0, i % 2 ? 0x5d5566 : 0x37313f, 0.6 * ruin * Math.sin(Math.PI * u));
  }
}
