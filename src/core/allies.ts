import type { Game } from "./game";
import { troopShot } from "./mastery";
export type Ally = {
  kind: 0 | 1;
  level: number;
  x: number;
  y: number;
  angle: number;
  cooldown: number;
};
export const troops = [
  {
    name: "Muhafız",
    price: 65,
    reach: 168,
    speed: 88,
    interval: 0.58,
    power: 0.42,
  },
  {
    name: "Tank",
    price: 175,
    reach: 218,
    speed: 52,
    interval: 1.65,
    power: 1.75,
  },
] as const;
const excluded: number[] = [];
export function patrol(g: Game, dt: number) {
  for (const a of g.allies) {
    const t = troops[a.kind];
    const orbit = g.clock * (a.kind ? 0.34 : 0.57) + Math.PI * a.kind;
    const enemy = g.nearest(a.x, a.y, t.reach + 85, excluded);
    let x = Math.cos(orbit) * (a.kind ? 114 : 144),
      y = Math.sin(orbit) * (a.kind ? 114 : 144);
    if (enemy) {
      a.angle = Math.atan2(enemy.y - a.y, enemy.x - a.x);
      const offset = a.angle + Math.sin(orbit) * 0.54;
      x = enemy.x - Math.cos(offset) * t.reach * 0.55;
      y = enemy.y - Math.sin(offset) * t.reach * 0.55;
    } else a.angle = Math.atan2(y - a.y, x - a.x);
    const step = Math.min(
      1,
      (t.speed * dt) / Math.max(0.01, Math.hypot(x - a.x, y - a.y)),
    );
    a.x += (x - a.x) * step;
    a.y += (y - a.y) * step;
    const radius = Math.hypot(a.x, a.y);
    if (radius > 0) {
      const scale = Math.min(190, Math.max(88, radius)) / radius;
      a.x *= scale;
      a.y *= scale;
    }
    a.cooldown = Math.max(0, a.cooldown - dt);
    if (
      enemy &&
      !a.cooldown &&
      Math.hypot(enemy.x - a.x, enemy.y - a.y) <= t.reach
    ) {
      const shot = g.shoot(
        a.x,
        a.y,
        a.angle,
        g.damage * t.power * (1 + 0.45 * (a.level - 1)),
        true,
      );
      shot.target = enemy.id;
      shot.bounce = 0;
      shot.source = a.kind ? "allyTank" : "allyGuard";
      g.signal(a.kind ? "allyTank" : "allyGuard",shot);
      a.cooldown = t.interval * troopShot(g, a.kind, shot, enemy);
    }
  }
}
