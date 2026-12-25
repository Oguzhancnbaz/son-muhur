import { Texture } from "pixi.js";
import type { Save } from "../core/game";
import { castleOf } from "../core/castle";
import { handheld } from "../themes/options";

type Painter = {
  sprite(tex: Texture, x: number, y: number, w: number, h?: number, rot?: number, tint?: number, alpha?: number, add?: boolean): unknown;
};
const TAU = Math.PI * 2;
/** Kademeye göre onarılmış sur parçası; sıra, halkanın dengeli kapanması içindir. */
const REPAIRED = [0, 2, 3, 5, 6, 8, 8];
const ORDER = [2, 6, 3, 5, 1, 7, 4, 0];
const RADIUS = 134;

/** Tekrarlanabilir küçük rastgelelik: her açılışta aynı taşlar. */
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d", { willReadFrequently: handheld })!);
  return Texture.from(el, true);
}
function stone(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const l = 128 + noise(seed) * 62;
  c.fillStyle = `rgb(${l},${l - 2},${l + 5})`;
  c.beginPath();
  c.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 5);
  c.fill();
  c.fillStyle = "rgba(255,255,255,.28)";
  c.fillRect(x + 5, y + 3, w - 10, 3);
  c.fillStyle = "rgba(0,0,0,.32)";
  c.fillRect(x + 4, y + h - 7, w - 8, 4);
}
/** Üstten görünen sur: dışta mazgallar, ortada yürüyüş yolu, içte korkuluk. */
const wall = () =>
  canvas(384, 128, (c) => {
    c.fillStyle = "#17141f";
    c.beginPath();
    c.roundRect(4, 22, 376, 92, 8);
    c.fill();
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 8; i++) stone(c, 8 + i * 46 - (r ? 20 : 0) * (i ? 1 : 0), 52 + r * 26, i === 7 ? 46 : 46, 26, i + r * 9);
    for (let i = 0; i < 9; i++) stone(c, 6 + i * 41.5, 102, 41, 16, 40 + i);
    for (let i = 0; i < 6; i++) stone(c, 8 + i * 63, 10, 42, 42, 70 + i);
    for (let i = 0; i < 5; i++) stone(c, 50 + i * 63, 34, 21, 18, 90 + i);
  });
const rubble = () =>
  canvas(384, 128, (c) => {
    c.fillStyle = "rgba(14,12,20,.55)";
    c.beginPath();
    c.ellipse(192, 74, 180, 38, 0, 0, TAU);
    c.fill();
    for (let i = 0; i < 24; i++) {
      c.save();
      c.translate(24 + noise(i) * 336, 42 + noise(i + 50) * 62);
      c.rotate(noise(i + 90) * 3);
      const s = 16 + noise(i + 130) * 24;
      stone(c, -s / 2, -s / 2, s, s * 0.8, i + 170);
      c.restore();
    }
  });
/** Yuvarlak burç; tepesinde tema renginde sancak ayrıca çizilir. */
const bastion = () =>
  canvas(192, 192, (c) => {
    c.translate(96, 96);
    c.fillStyle = "#17141f";
    c.beginPath();
    c.arc(0, 0, 92, 0, TAU);
    c.fill();
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i / 12) * TAU);
      stone(c, -17, -90, 34, i % 2 ? 24 : 34, i + 300);
      c.restore();
    }
    for (let i = 0; i < 10; i++) {
      c.save();
      c.rotate((i / 10) * TAU);
      stone(c, -16, -56, 32, 28, i + 330);
      c.restore();
    }
    c.fillStyle = "#3a3547";
    c.beginPath();
    c.arc(0, 0, 28, 0, TAU);
    c.fill();
  });
let parts: { wall: Texture; rubble: Texture; bastion: Texture } | undefined;

export type CastleLook = {
  save: Save;
  art: Record<string, Texture>;
  /** Asker karesi; tema resmi hazır değilse boş. */
  soldier(kind: 0 | 1, walk: number): Texture | undefined;
  boss(index: number): Texture;
  primary: number;
  accent: number;
  /** Zemin koyuysa taşlar hafif kararır. */
  stone: number;
  time: number;
  glow: boolean;
  calm: boolean;
};
let cache: { save: Save; at: number; rank: number; cups: number[] } | undefined;
/** Kademe saniyede bir hesaplanır; her karede bütün kaydı dolaşmaz. */
function state(save: Save, time: number) {
  if (!cache || cache.save !== save || Math.abs(time - cache.at) > 1)
    cache = {
      save,
      at: time,
      rank: castleOf(save).rank,
      cups: Object.keys(save.legend.trophies).slice(0, 8).map((id) => (id.startsWith("classic_") ? Number(id.slice(8)) || 0 : id.length % 10)),
    };
  return cache;
}
/** Ana ekrandaki kale: surlar, burçlar, nöbetçiler ve boss kupaları. */
export function drawCastle(base: Painter, front: Painter, k: CastleLook) {
  parts ??= { wall: wall(), rubble: rubble(), bastion: bastion() };
  const { rank, cups } = state(k.save, k.time),
    { art, time, glow } = k,
    fixed = new Set(ORDER.slice(0, REPAIRED[rank])),
    side = 2 * RADIUS * Math.tan(Math.PI / 8);
  if (rank === 6) {
    base.sprite(art.flare, 0, 0, RADIUS * 2.9, RADIUS * 2.9, 0, 0xffc85a, 0.34, glow);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 2,
      x = Math.cos(a) * RADIUS,
      y = Math.sin(a) * RADIUS,
      ok = fixed.has(i);
    base.sprite(art.flare, x, y + 7, side * 1.25, 60, a + Math.PI / 2, 0x05040a, ok ? 0.6 : 0.3);
    base.sprite(ok ? parts.wall : parts.rubble, x, y, side * 1.03, 37, a + Math.PI / 2, k.stone, ok ? 1 : 0.8);
  }
  if (rank >= 3)
    for (let i = 0; i < 8; i++) {
      // Hisar: iki yan burç. Kale: köşeler. Başkent: bütün halka.
      if (rank === 3 ? i !== 1 && i !== 6 : rank === 4 ? i % 2 : false) continue;
      const a = (i / 8) * TAU + Math.PI / 2 + Math.PI / 8,
        r = RADIUS / Math.cos(Math.PI / 8),
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      base.sprite(art.flare, x, y + 6, 74, 74, 0, 0x05040a, 0.6);
      base.sprite(parts.bastion, x, y, 47, 47, 0, k.stone);
      const wave = k.calm ? 0 : Math.sin(time * 3 + i) * 0.12;
      base.sprite(Texture.WHITE, x + 10, y - 10, 19, 11, wave, k.primary, 1);
      base.sprite(Texture.WHITE, x, y - 8, 2.5, 22, 0, 0xe8dcc0, 1);
      base.sprite(art.flare, x, y, 40, 40, 0, k.accent, 0.4, glow);
    }
  // Kupalar surun iç yüzünde durur.
  cups.forEach((boss, n) => {
    const a = (ORDER[n] / 8) * TAU + Math.PI / 2,
      r = RADIUS - 2,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    base.sprite(art.flare, x, y, 60, 60, 0, 0xffcf6e, 0.5, glow);
    base.sprite(art.ring, x, y, 40, 40, 0, 0xffcf6e, 0.95);
    base.sprite(k.boss(boss), x, y, 36);
  });
  // Nöbetçiler onarılmış surda gidip gelir.
  if (rank >= 2) {
    const guards = Math.min(6, rank + (rank > 4 ? 0 : -1));
    for (let n = 0; n < guards; n++) {
      const cup = n < cups.length ? 0.5 : 0,
        seg = ORDER[n],
        a = (seg / 8) * TAU + Math.PI / 2,
        go = k.calm ? 0.3 : Math.sin(time * 0.32 + n * 1.9),
        along = cup ? 0.28 + 0.08 * go : 0.32 * go,
        dir = Math.cos(time * 0.32 + n * 1.9) >= 0 ? 1 : -1,
        kind = (n % 3 === 2 ? 1 : 0) as 0 | 1,
        tex = k.soldier(kind, k.calm ? 0 : time);
      if (!tex) continue;
      const x = Math.cos(a) * RADIUS - Math.sin(a) * along * side,
        y = Math.sin(a) * RADIUS + Math.cos(a) * along * side,
        size = kind ? 40 : 35;
      base.sprite(art.flare, x, y + 3, size, size, 0, 0x05040a, 0.55);
      base.sprite(tex, x, y, size, size, a + (k.calm ? Math.PI / 2 : dir > 0 ? Math.PI : 0));
    }
  }
  if (rank === 6)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + (k.calm ? 0 : time * 0.3);
      front.sprite(art.shard, Math.cos(a) * 92, Math.sin(a) * 92, 9, 21, a + Math.PI / 2, 0xffd36b, 0.95, glow);
    }
}
