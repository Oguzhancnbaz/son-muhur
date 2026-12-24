import { MAX_LEVEL, TROOP_SKILL_LEVEL } from "../data/towerPowers";
import { Texture } from "pixi.js";
import { type Ally, troops } from "../core/allies";
import type { Soldier } from "../data/soldiers";
import { HIRE_TIME } from "../vfx/towerState";
type Painter = {
  sprite: (
    tex: Texture, x: number, y: number, w: number, h?: number,
    angle?: number, tint?: number, alpha?: number, add?: boolean,
  ) => unknown;
};
const FRIEND = 0x49ffdb;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Atış öncesi gerilme (−) ve atış anındaki hamle (+), gövde boyuna oranla. */
export function soldierPose(kind: 0 | 1, cooldown: number) {
  if (cooldown <= 0) return 0;
  const since = troops[kind].interval - cooldown,
    wind = kind ? 0.34 : 0.14,
    act = kind ? 0.34 : 0.2;
  // Okçu geri teper, ağır birlik öne atılır.
  if (since < act) return (kind ? 0.2 : -0.13) * (1 - since / act) ** 2;
  if (cooldown < wind) return (kind ? -0.12 : -0.04) * (1 - cooldown / wind);
  return 0;
}
export function drawSoldier(
  front: Painter, base: Painter, art: Record<string, Texture>, tex: Texture, unit: Ally, look: Soldier,
  hire: number, walk: number, strip: boolean, glow: boolean, calm: boolean, rank = 0,
) {
  const kind = unit.kind,
    span = (kind ? 88 : 80) + unit.level * 2,
    pose = soldierPose(kind, unit.cooldown) * (calm ? 0.4 : 1),
    dx = Math.cos(unit.angle),
    dy = Math.sin(unit.angle),
    x = unit.x + dx * pose * span,
    y = unit.y + dy * pose * span,
    u = clamp(hire / HIRE_TIME),
    m = calm ? 0 : 1 - u,
    fresh = unit.level === 1;
  base.sprite(art.flare, unit.x, unit.y + 4, span * 1.05, span * 0.95, 0, 0x05040a, 0.35);
  base.sprite(art.flare, unit.x, unit.y, span * 1.25, span * 1.25, 0, look.hue, 0.3, glow);
  // Dost halkası ve seviye taşları: düşmanla karışmasın, gücü bakınca okunsun.
  base.sprite(art.ring, unit.x, unit.y, span * 1.02, span * 1.02, 0, FRIEND, 0.75);
  for (let i = 0; i < unit.level; i++) {
    const a = Math.PI / 2 + (i - (unit.level - 1) / 2) * 0.36;
    front.sprite(art.shard, unit.x + Math.cos(a) * span * 0.53, unit.y + Math.sin(a) * span * 0.53, 6, 9, a + Math.PI / 2, FRIEND, 0.95);
  }
  // İşe alınınca gökten iner, seviye atlayınca kabarır.
  const grow = fresh ? 1 + 0.9 * m ** 3 : 1 + 0.28 * Math.sin(Math.PI * u) * (m ? 1 : 0),
    sway = strip ? 0 : 0.05 * Math.sin(walk * 0.3);
  front.sprite(tex, x, y, span * grow * (1 - pose * 0.35), span * grow * (1 + pose * 0.5), unit.angle + Math.PI / 2 + sway, 0xffffff, fresh ? 1 - m ** 2 : 1);
  // Ustalık: beşinci seviyede omuz rütbesi, onuncuda altın zırh.
  if (rank >= TROOP_SKILL_LEVEL) {
    const gold = rank >= MAX_LEVEL;
    if (gold) {
      front.sprite(tex, x, y, span * grow * 1.02, span * grow * 1.02, unit.angle + Math.PI / 2 + sway, 0xffa51e, 0.75 * (fresh ? 1 - m : 1), true);
      base.sprite(art.flare, unit.x, unit.y, span * 1.5, span * 1.5, 0, 0xffb52e, 0.5, glow);
      for (const k of [1.12, 1.16]) front.sprite(art.ring, unit.x, unit.y, span * k, span * k, calm ? 0 : walk * 0.05, 0xffcf6e, 1);
    }
    for (let i = 0; i < (gold ? 3 : 1); i++) {
      const a = Math.atan2(unit.y, unit.x) + (i - (gold ? 1 : 0)) * 0.4;
      front.sprite(art.shard, unit.x + Math.cos(a) * span * 0.6, unit.y + Math.sin(a) * span * 0.62, 15, 23, a + Math.PI / 2, 0xffcf6e, 1);
    }
  }
  if (m) {
    const d = span * (0.7 + 1.5 * (1 - m ** 3));
    front.sprite(art.ring, unit.x, unit.y, d, d, 0, look.hue, m, glow);
    front.sprite(art.flare, unit.x, unit.y - (fresh ? 34 * m : 0), fresh ? 26 : span, (fresh ? 150 : span) * m + 8, 0, look.hue, 0.8 * m, glow);
    if (!fresh)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + u * 2.4,
          r = span * (0.35 + 0.35 * u);
        front.sprite(art.shard, unit.x + Math.cos(a) * r, unit.y + Math.sin(a) * r - 14 * u, 7, 16, a + Math.PI / 2, look.hue, m, glow);
      }
  }
  const since = troops[kind].interval - unit.cooldown;
  if (unit.cooldown > 0 && since < 0.16) {
    const k = 1 - since / 0.16,
      r = span * 0.46,
      d = (kind ? 58 : 34) * k;
    front.sprite(art.flare, unit.x + dx * r, unit.y + dy * r, d, d, 0, look.hue, k, glow);
    if (kind) front.sprite(art.ring, unit.x + dx * r, unit.y + dy * r, 52 * (1.3 - k), 52 * (1.3 - k), 0, look.hue, k * 0.8, glow);
  }
}
/** Asker mermisi: şekli ve rengi temadan, hızı ve hasarı oyundan gelir. */
export function drawSoldierShot(front: Painter, base: Painter, art: Record<string, Texture>, shot: { x: number; y: number; angle: number; age: number }, look: Soldier, heavy: boolean, glow: boolean) {
  const { x, y, angle } = shot,
    dx = Math.cos(angle),
    dy = Math.sin(angle),
    k = heavy ? 1.55 : 1,
    turn = angle + Math.PI / 2,
    tail = (n: number, gap: number, w: number, h: number, tint: number, alpha: number, add: boolean) => {
      for (let i = 1; i <= n; i++) front.sprite(art.flare, x - dx * gap * i, y - dy * gap * i, w * (1 - i / (n + 1.5)), h * (1 - i / (n + 1.5)), turn, tint, alpha * (1 - i / (n + 1)), add);
    };
  if (look.shape !== "ink") base.sprite(art.flare, x, y, 64 * k, 64 * k, 0, look.hue, 0.32, glow);
  switch (look.shape) {
    case "arrow":
      front.sprite(Texture.WHITE, x - dx * 13, y - dy * 13, 26, 2, angle, look.hue, 0.75, glow);
      front.sprite(art.shard, x, y, 9 * k, 24 * k, turn, look.hue, 1);
      front.sprite(art.flare, x + dx * 6, y + dy * 6, 14 * k, 14 * k, 0, 0xffffff, 0.8, glow);
      break;
    case "beam":
      front.sprite(Texture.WHITE, x - dx * 12, y - dy * 12, 38 * k, 5 * k, angle, look.hue, 0.6, glow);
      front.sprite(Texture.WHITE, x - dx * 12, y - dy * 12, 34 * k, 2, angle, 0xffffff, 1);
      break;
    case "orb":
      tail(3, 8, 22 * k, 22 * k, look.hue, 0.6, glow);
      front.sprite(art.flare, x, y, 26 * k, 26 * k, 0, look.hue, 1, glow);
      front.sprite(art.ring, x, y, 18 * k, 18 * k, shot.age * 9, 0xffffff, 0.8, glow);
      break;
    case "rock":
      tail(4, 9, 20 * k, 20 * k, look.hue, 0.7, glow);
      front.sprite(art.shard, x, y, 13 * k, 13 * k, shot.age * 11, look.hue, 1);
      front.sprite(art.flare, x, y, 15 * k, 15 * k, 0, 0xfff0d0, 0.7, glow);
      break;
    case "ink":
      tail(4, 8, 20 * k, 20 * k, 0x0b0d13, 0.9, false);
      front.sprite(art.flare, x, y, 28 * k, 28 * k, 0, look.hue, 0.8, glow);
      front.sprite(art.flare, x, y, 21 * k, 21 * k, 0, 0x0b0d13, 1);
      front.sprite(art.flare, x, y, 21 * k, 21 * k, 0, 0x0b0d13, 1);
  }
}
