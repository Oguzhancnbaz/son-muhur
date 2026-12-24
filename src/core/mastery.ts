import type { Game } from "./game";
import type { Body } from "../entities";
import { legacyOn, track, type LegendSave } from "./legend";
import {
  MAX_LEVEL, ROAD_LEVEL, SWIFT_LEVEL, TOWER_POWERS, TROOP_SKILL_LEVEL, type PowerStats,
} from "../data/towerPowers";
import { soldiersOf } from "../data/soldiers";

/** Bir sonraki seviyenin bedeli seviye başına aynı miktarda artar. */
const TOWER_STEP = 30;
const TROOP_STEP = 14;
/** Tek turda tam deneyim sınırı: tek uzun Sonsuz turu ustalığı bitirmesin. */
const TOWER_RUN = 120;
const TROOP_RUN = 100;
export type Rank = { level: number; into: number; need: number };
function rankOf(xp: number, step: number): Rank {
  let level = 1,
    into = Math.max(0, xp);
  while (level < MAX_LEVEL && into >= step * level) into -= step * level++;
  return { level, into: level >= MAX_LEVEL ? 0 : into, need: level >= MAX_LEVEL ? 0 : step * level };
}
export const towerRank = (l: LegendSave, id: string) => rankOf(l.towers[id] ?? 0, TOWER_STEP);
export const troopRank = (l: LegendSave, id: string, kind: 0 | 1) =>
  rankOf(l.troops[id]?.[kind] ?? 0, TROOP_STEP);

const EMPTY: PowerStats = {
  every: 0, damage: 0, radius: 0, targets: 0, slow: 0, drag: 0, freeze: 0, burn: 0, mark: 0, heal: 0,
  might: 0, spill: 0, root: 0, ramp: 0, keep: 0, arc: 0, collapse: 0, reload: 0, under: 0, fury: 0, feast: 0,
};
export const powerScale = (level: number) => 1 + 0.06 * (level - 1);
/** Kulenin her seviyede kalıcı kazandığı hasar payı; usta kulede %18. */
export const towerMight = (level: number) => 0.02 * (level - 1);
/** Seviye ve seçilen yolla birlikte geçerli değerler. */
export function powerStats(l: LegendSave, id: string): PowerStats | null {
  const def = TOWER_POWERS[id];
  if (!def) return null;
  const { level } = towerRank(l, id),
    road = level >= ROAD_LEVEL ? l.paths[id] : undefined,
    s = { ...EMPTY, ...def.stats, ...(road ? def.roads[road].stats : {}) },
    k = powerScale(level);
  s.might = towerMight(level);
  s.damage *= k;
  s.heal *= k;
  s.ramp *= k;
  s.fury *= k;
  s.feast *= k;
  if (level >= SWIFT_LEVEL) s.every *= 0.8;
  return s;
}
/** Turda geçerli yetenek; eşit şartlı modlarda ve kulesiz turlarda yoktur. */
function active(g: Game) {
  if (!g.towerId || !legacyOn(g)) return null;
  g.powerCache ??= powerStats(g.save.legend, g.towerId);
  return g.powerCache;
}
export const towerRate = (g: Game) => {
  const s = active(g);
  return s?.ramp ? 1 + s.ramp * g.powerHeat : 1;
};
export const towerFury = (g: Game) => {
  const s = active(g);
  if (!s) return 1;
  return (1 + s.might) * (s.fury && g.life < g.max * s.under ? 1 + s.fury : 1);
};

function show(g: Game, x: number, y: number, radius: number) {
  g.emit({ type: "towerPower", tower: g.towerId, x, y, radius });
}
function blast(g: Game, x: number, y: number, s: PowerStats, power = 1) {
  const r = Math.max(24, s.radius);
  for (const b of [...g.grid.query(x, y, r)]) {
    if (!b.live || Math.hypot(b.x - x, b.y - y) > r + b.r) continue;
    if (s.slow) b.slow = Math.max(b.slow, s.slow);
    if (s.drag) b.dilation = Math.max(b.dilation, s.drag);
    if (s.mark) b.marked = Math.max(b.marked, s.mark);
    if (s.freeze) g.applyFreeze(b, s.freeze);
    if (s.burn) {
      b.embers = Math.max(b.embers, Math.round(s.burn * 2));
      b.scorch = Math.max(b.scorch, g.damage * 0.12);
    }
    if (s.damage) g.hit(b, g.damage * s.damage * power, false, true);
  }
  show(g, x, y, r);
}
const inRange = (g: Game) =>
  g.mobs.active.filter((b) => b.live && b.kind !== "treasure" && b.burrow <= 0 && Math.hypot(b.x, b.y) <= g.range + b.r);

function release(g: Game, s: PowerStats) {
  const def = TOWER_POWERS[g.towerId];
  if (s.heal) {
    const gain = Math.max(1, Math.round(g.max * s.heal)),
      room = g.max - g.life;
    g.life = Math.min(g.max, g.life + gain);
    if (s.spill && gain > room) g.barrier = Math.min(g.maxBarrier, g.barrier + gain - Math.max(0, room));
    if (s.root)
      for (const b of inRange(g).sort((a, c) => Math.hypot(a.x, a.y) - Math.hypot(c.x, c.y)).slice(0, s.root)) {
        b.slow = Math.max(b.slow, s.slow);
        show(g, b.x, b.y, 34);
      }
    show(g, 0, 0, 62);
    return true;
  }
  if (def.at === "tower") {
    blast(g, 0, 0, s);
    return true;
  }
  const foes = inRange(g);
  if (!foes.length) return false;
  if (def.at === "random") {
    // En sağlamlara düşer: rastgele sayı akışına dokunmaz, tekrarlanabilir kalır.
    for (const b of foes.sort((a, c) => c.hp - a.hp || a.id - c.id).slice(0, s.targets)) blast(g, b.x, b.y, s);
    return true;
  }
  let best = foes[0],
    most = -1;
  for (const b of foes.slice(0, 60)) {
    const n = g.grid.query(b.x, b.y, s.radius).length;
    if (n > most) {
      most = n;
      best = b;
    }
  }
  blast(g, best.x, best.y, s);
  if (s.collapse) g.powerWell = { x: best.x, y: best.y, left: 2.5 };
  return true;
}
export function tickTower(g: Game, dt: number) {
  const s = active(g);
  if (!s) return;
  const def = TOWER_POWERS[g.towerId];
  if (g.powerWell && (g.powerWell.left -= dt) <= 0) {
    const { x, y } = g.powerWell;
    g.powerWell = null;
    blast(g, x, y, { ...s, drag: 0 }, 2);
  }
  if (def.trigger === "ramp") {
    const busy = g.clock - g.powerShot < 0.9;
    if (busy) g.powerHeat = Math.min(1, g.powerHeat + dt / s.every);
    else if (!s.keep) g.powerHeat = Math.max(0, g.powerHeat - dt * 0.7);
    return;
  }
  if (def.trigger === "crit") g.powerTimer += dt;
  if (def.trigger !== "time") return;
  g.powerTimer += dt;
  if (g.powerTimer < s.every) return;
  if (g.mobs.active.some((b) => b.live) && release(g, s)) g.powerTimer = 0;
}
/** Kulenin her atışında çağrılır. */
export function towerSalvo(g: Game, first: Body) {
  const s = active(g);
  if (!s) return;
  const def = TOWER_POWERS[g.towerId];
  g.powerShot = g.clock;
  if (def.trigger === "ramp" && s.arc && g.powerHeat >= 1) {
    if (++g.powerCount < 10) return;
    g.powerCount = 0;
    for (const b of inRange(g).slice(0, s.arc)) {
      g.hit(b, g.damage * s.damage, false, true);
      show(g, b.x, b.y, 30);
    }
    return;
  }
  if (def.trigger !== "salvo" || ++g.powerCount < s.every) return;
  g.powerCount = 0;
  if (g.towerId !== "brass") return blast(g, first.x, first.y, s);
  const target = inRange(g).sort((a, b) => b.hp - a.hp || a.id - b.id)[0] ?? first,
    angle = Math.atan2(target.y, target.x),
    shot = g.shoot(Math.cos(angle) * 30, Math.sin(angle) * 30, angle, g.damage * s.damage, true);
  shot.target = target.id;
  shot.bounce = 0;
  shot.source = "steam";
  if (s.reload) for (const a of g.allies) a.cooldown = 0;
  show(g, Math.cos(angle) * 44, Math.sin(angle) * 44, 30);
}
/** Kule mermisi isabet edince: kritik mürekkebi ve gülle şarapneli. */
export function towerImpact(g: Game, p: Body, b: Body) {
  const s = active(g);
  if (!s) return;
  if (p.source === "steam") {
    if (s.radius) blast(g, b.x, b.y, { ...s, damage: s.damage * 0.4 });
  } else if (p.crit && !p.source && TOWER_POWERS[g.towerId].trigger === "crit" && g.powerTimer >= s.every) {
    g.powerTimer = 0;
    blast(g, b.x, b.y, s);
  }
}
export function towerKill(g: Game) {
  const s = active(g);
  if (s?.feast && g.life < g.max * s.under)
    g.life = Math.min(g.max, g.life + Math.max(1, Math.round(g.max * s.feast)));
}

/* ------------------------------------------------------------- Askerler */

const kindOf = (source: string): 0 | 1 => (source === "allyTank" ? 1 : 0);
export function troopLevel(g: Game, kind: 0 | 1) {
  return g.towerId && legacyOn(g) ? troopRank(g.save.legend, g.towerId, kind).level : 1;
}
const shapeOf = (g: Game, kind: 0 | 1) => soldiersOf(g.towerId)[kind].shape;
export const troopPower = (level: number) => 1 + 0.03 * (level - 1);
/** Asker ateş ederken: ustalık hasarı ve yetenekleri mermiye işler. Dönen değer bekleme çarpanıdır. */
export function troopShot(g: Game, kind: 0 | 1, shot: Body, enemy: Body) {
  const level = troopLevel(g, kind),
    n = ++g.troopShots[kind];
  shot.attack *= troopPower(level);
  if (level >= TROOP_SKILL_LEVEL) {
    const shape = shapeOf(g, kind);
    if (shape === "arrow") shot.bounce = 1;
    if (shape === "beam" && (enemy.kind === "boss" || enemy.elite)) shot.attack *= 1.3;
    if (shape === "rock" && n % 4 === 0) shot.damageTag = "stun";
  }
  return level >= MAX_LEVEL && n % 5 === 0 ? 0.2 : 1;
}
export function troopImpact(g: Game, p: Body, b: Body) {
  const kind = kindOf(p.source),
    skilled = troopLevel(g, kind) >= TROOP_SKILL_LEVEL,
    shape = shapeOf(g, kind);
  if (skilled && b.live) {
    if (shape === "ink") b.slow = Math.max(b.slow, 1.2);
    if (shape === "rock" && p.damageTag === "stun") g.applyFreeze(b, 0.4);
  }
  if (!b.live) troopKill(g, kind);
  return skilled && shape === "orb" ? 78 : 52;
}
export function troopKill(g: Game, kind: 0 | 1) {
  track(g, "troopKills");
  gainTroop(g, kind, 1);
}
function gainTroop(g: Game, kind: 0 | 1, n: number) {
  if (!g.towerId || !legacyOn(g) || g.practice) return;
  if (g.troopGain[kind] >= TROOP_RUN) n >>= 1;
  if (!n) return;
  const l = g.save.legend,
    pair = (l.troops[g.towerId] ??= [0, 0]),
    before = troopRank(l, g.towerId, kind).level;
  pair[kind] += n;
  g.troopGain[kind] += n;
  const { level } = troopRank(l, g.towerId, kind);
  if (level > before) g.emit({ type: "masteryUp", tower: g.towerId, kind, level });
}
/** Dalga sonunda kule ve savaşan askerler deneyim kazanır. */
export function waveMastery(g: Game, boss: boolean) {
  if (!g.towerId || !legacyOn(g) || g.practice) return;
  const l = g.save.legend,
    before = towerRank(l, g.towerId).level,
    earned = 2 + Math.min(12, Math.floor(g.difficulty / 3)) + (boss ? 5 : 0),
    gain = g.towerGain >= TOWER_RUN ? Math.ceil(earned / 4) : earned;
  l.towers[g.towerId] = (l.towers[g.towerId] ?? 0) + gain;
  g.towerGain += gain;
  const { level } = towerRank(l, g.towerId);
  if (level > before) {
    g.powerCache = null;
    g.emit({ type: "masteryUp", tower: g.towerId, kind: -1, level });
  }
  for (const a of g.allies) gainTroop(g, a.kind, 2);
}
export function chooseRoad(g: Game, id: string, road: "a" | "b") {
  if (!TOWER_POWERS[id] || towerRank(g.save.legend, id).level < ROAD_LEVEL) return false;
  g.save.legend.paths[id] = road;
  g.powerCache = null;
  return true;
}
