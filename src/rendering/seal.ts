import { Texture } from "pixi.js";
import type { Game } from "../core/game";
import { handheld, settings } from "../themes/options";
import type { Theme } from "../themes/theme";
const tau = 2 * Math.PI;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const crests: Record<string, [number, number]> = {
  executioner: [0xff6259, 3],
  guardian: [0x77dfff, 6],
  stormcaller: [0xf8d360, 5],
  chronomancer: [0x7bffcd, 4],
  alchemist: [0xbffa7e, 7],
  soulbinder: [0xd499ff, 8],
};
interface Paint {
  sprite(
    tex: Texture,
    x: number,
    y: number,
    w: number,
    h: number,
    rotate: number,
    color: number,
    alpha: number,
    add: boolean,
  ): unknown;
}
const cache = new Map<string, Texture>();
function motif(style: string) {
  const cached = cache.get(style);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  const size = handheld ? 512 : 768;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: handheld })!;
  ctx.scale(size / 768, size / 768);
  ctx.translate(384, 384);
  ctx.strokeStyle = ctx.fillStyle = "#fff";
  ctx.lineCap = "round";
  let seed = 98;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 12; j++) {
    ctx.rotate(tau / 12);
    ctx.save();
    if (style === "ink") {
      for (let i = 0; i < 17; i++) {
        ctx.globalAlpha = 0.04 + rnd() * 0.42;
        ctx.lineWidth = rnd() * 6;
        ctx.beginPath();
        ctx.arc(0, 0, 286 + rnd() * 30, j * 0.7, j * 0.7 + 0.18 + rnd() * 0.6);
        ctx.stroke();
      }
      for (let i = 0; i < 19; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 124 - 62, 260 + rnd() * 95, rnd() ** 3 * 7, 0, tau);
        ctx.fill();
      }
    } else if (style === "grid") {
      for (let i = -1; i <= 1; i++) {
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(18 * i, 190);
        ctx.lineTo(18 * i, 256);
        ctx.lineTo(i * 43, 281);
        ctx.lineTo(i * 43, 342);
        ctx.stroke();
        ctx.fillRect(i * 43 - 3, 342, 6, 6);
      }
    } else {
      let x = 0,
        y = 145 + rnd() * 60;
      for (let i = 0; i < 11; i++) {
        ctx.lineWidth = (12 - i) * 0.42;
        ctx.beginPath();
        ctx.moveTo(x, y);
        x += rnd() * 38 - 19;
        y += 10 + rnd() * 7;
        ctx.lineTo(x, y);
        ctx.stroke();
        if (i === 4 || i === 7) {
          ctx.lineWidth = 1.5;
          ctx.lineTo(x + 31, y + 7);
          ctx.lineTo(x + 42, y + 31);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  const out = Texture.from(canvas, true);
  cache.set(style, out);
  return out;
}
export function landscape(
  base: Paint,
  art: Record<string, Texture>,
  theme: Theme,
  g: Game,
  time: number,
) {
  const ink = theme.vfx.pattern === "paper" || theme.id === "ancient_ink",
    grid = theme.id === "neon_core";
  const calm = motion.matches || settings.comfort || ink;
  const t = calm ? 0 : time;
  const accent = parseInt(theme.vfx.accent.slice(1), 16);
  const color = ink
    ? 0x301c20
    : grid
      ? 0x49efff
      : parseInt(theme.vfx.primary.slice(1), 16);
  const wave = Math.min(20, g.wave);
  base.sprite(
    motif(ink ? "ink" : grid ? "grid" : "rift"),
    0,
    0,
    1060,
    1060,
    0,
    color,
    ink ? 0.19 : 0.12 + wave * 0.009 + 0.04 * Math.sin(t * 1.6),
    !ink,
  );
  if (!g.stress && !calm) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + t * 0.064,
        r = 396 + Math.sin(t * 0.4 + i) * 39;
      const d = grid ? 112 : 345;
      base.sprite(
        art.flare,
        Math.cos(a) * r,
        Math.sin(a) * r,
        d,
        grid ? 4 : 142,
        a + Math.PI / 2,
        color,
        0.12 + 0.05 * Math.cos(t + i),
        true,
      );
    }
  }
  const step =
    wave >= 20 ? 4 : wave >= 15 ? 3 : wave >= 10 ? 2 : wave >= 5 ? 1 : 0;
  if (!step) return;
  const [tint, count] = crests[g.spec ?? ""] ?? [accent, 4];
  const size = 135 + step * 13;
  base.sprite(art.halo, 0, 0, size, size, -t * 0.24, tint, 0.64, !ink);
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count + t * (step >= 2 ? 0.32 : 0),
      r = 62 + step * 6 + Math.sin(t * 2) * 3;
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    base.sprite(
      art.shard,
      x,
      y,
      step + 10,
      16 + step * 5,
      a + Math.PI / 2,
      tint,
      0.94,
      !ink,
    );
    if (step >= 3) base.sprite(art.flare, x, y, 39, 39, 0, tint, 0.53, !ink);
    if (step === 4)
      base.sprite(
        art.shard,
        x * 1.24,
        y * 1.24,
        9,
        22,
        a + Math.PI / 2,
        0xffe1a2,
        1,
        !ink,
      );
  }
}
