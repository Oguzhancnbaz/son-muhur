import { Texture } from "pixi.js";
import { TOWER_POWERS } from "../data/towerPowers";

type Painter = {
  sprite(tex: Texture, x: number, y: number, w: number, h?: number, rot?: number, tint?: number, alpha?: number, add?: boolean): unknown;
};
type Art = Record<string, Texture>;
const TAU = Math.PI * 2;
/** Her kule yeteneğinin gösterim süresi. */
export const POWER_TIME: Record<string, number> = { cosmos: 2.5, winter: 0.9, ancient_ink: 0.8, ember: 0.7 };

/** Kule yeteneğinin sahadaki izi. `d` etki çapı, `u` ömrün oranı (0-1). Halka gerçek etki alanını gösterir. */
export function drawPower(front: Painter, base: Painter, art: Art, tower: string, x: number, y: number, d: number, u: number, glow: boolean, calm: boolean) {
  const hue = TOWER_POWERS[tower]?.hue ?? 0xffffff,
    fade = 1 - u,
    open = 1 - (1 - u) ** 3,
    spin = calm ? 0 : u,
    ring = (k: number, alpha: number, tint = hue) => front.sprite(art.ring, x, y, d * k, d * k, spin * 2, tint, alpha, glow),
    spokes = (n: number, near: number, far: number, w: number, h: number, tint = hue, turn = 0) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + turn,
          r = (d / 2) * (near + (far - near) * open);
        front.sprite(art.shard, x + Math.cos(a) * r, y + Math.sin(a) * r, w, h, a + Math.PI / 2, tint, fade, glow);
      }
    };
  switch (tower) {
    case "ember": {
      // Kor gökten iner, sonra patlar.
      const fall = Math.min(1, u / 0.35);
      if (fall < 1) {
        front.sprite(art.flare, x, y - 150 * (1 - fall), 24, 96, 0, hue, 0.95, glow);
        front.sprite(art.flare, x, y - 150 * (1 - fall), 20, 20, 0, 0xfff1c4, 1, glow);
        base.sprite(art.ring, x, y, d * (1.4 - 0.4 * fall), d * (1.4 - 0.4 * fall), 0, hue, 0.5 * fall);
        return;
      }
      const k = (u - 0.35) / 0.65;
      front.sprite(art.flare, x, y, d * (0.8 + k), d * (0.8 + k), 0, hue, 1 - k, glow);
      front.sprite(art.ring, x, y, d * (0.5 + 0.5 * k), d * (0.5 + 0.5 * k), 0, 0xffd08a, 1 - k, glow);
      return;
    }
    case "winter":
      ring(open, 0.9 * fade);
      ring(open * 0.93, 0.5 * fade, 0xffffff);
      spokes(calm ? 8 : 20, 0.2, 1, 9, 30, 0xdff2ff);
      return;
    case "grove":
      base.sprite(art.flare, x, y, d * 1.6, d * 1.6, 0, hue, 0.5 * fade, glow);
      ring(0.6 + 0.6 * open, 0.8 * fade);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4,
          r = d * 0.36;
        front.sprite(art.shard, x + Math.cos(a) * r, y + Math.sin(a) * r - 34 * open, 9, 15, a + spin * 2, 0xc9f58f, fade, glow);
      }
      return;
    case "cosmos": {
      // Kuyu: halkalar içe akar, etki süresi boyunca yerde kalır.
      const hold = Math.min(1, u * 6) * Math.min(1, fade * 3);
      base.sprite(art.flare, x, y, d * 1.1, d * 1.1, 0, 0x080414, 0.75 * hold);
      for (let i = 0; i < 3; i++) {
        const k = 1 - ((u * 2.5 + i / 3) % 1);
        base.sprite(art.ring, x, y, d * k, d * k, -spin * 6, hue, hold * (1 - k * 0.4), glow);
      }
      front.sprite(art.ring, x, y, d, d, 0, hue, 0.55 * hold, glow);
      return;
    }
    case "ancient_ink":
      // Leke koyu kalır; açık zeminde de okunur.
      base.sprite(art.flare, x, y, d * (0.7 + 0.5 * open), d * (0.6 + 0.5 * open), 0.4, 0x120c0a, 0.85 * fade);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3,
          r = d * (0.2 + 0.3 * open) * (0.7 + (i % 3) * 0.25);
        base.sprite(art.flare, x + Math.cos(a) * r, y + Math.sin(a) * r, 26 - (i % 3) * 6, 20, a, 0x120c0a, 0.9 * fade);
      }
      front.sprite(art.ring, x, y, d * open, d * open, 0, 0x9c3f45, 0.5 * fade);
      return;
    case "neon_core": {
      // Gökten düşen kırık şimşek.
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        front.sprite(Texture.WHITE, x, y - 18 - i * 36, 11, 41, side * 0.44, hue, 0.4 * fade, glow);
        front.sprite(Texture.WHITE, x, y - 18 - i * 36, 4, 41, side * 0.44, 0xffffff, fade, glow);
      }
      front.sprite(art.flare, x, y, 74 * fade + 20, 74 * fade + 20, 0, hue, fade, glow);
      return;
    }
    case "brass":
      front.sprite(art.flare, x, y, d * (0.7 + open * 0.6), d * (0.7 + open * 0.6), 0, hue, fade, glow);
      ring(0.4 + 0.6 * open, fade);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + 0.5,
          r = d * 0.42 * open;
        front.sprite(art.flare, x + Math.cos(a) * r, y + Math.sin(a) * r - 16 * open, 30 + 26 * open, 30 + 26 * open, 0, 0xe9e2d4, 0.4 * fade);
      }
      return;
    case "moon":
      ring(0.5 + 0.7 * open, fade);
      front.sprite(art.flare, x, y, d * 1.2, d * 1.2, 0, hue, 0.45 * fade, glow);
      return;
    default:
      // Rün: yerde sekizgen açılır, ışınlar dışarı savrulur.
      base.sprite(art.flare, x, y, d * 1.1, d * 1.1, 0, hue, 0.6 * fade, glow);
      ring(0.3 + 0.7 * open, fade);
      ring(0.62 * open, 0.7 * fade, 0xffffff);
      spokes(8, 0.25, 0.9, 7, 24);
  }
}
