import { it, expect } from "vitest";
import { Game, fresh } from "../src/core/game";
import { advanceLink, connect, shrines } from "../src/core/shrines";
import { pack, resume } from "../src/core/checkpoint";
function scene(i: number) {
  const g = new Game(fresh());
  g.start();
  const target = g.enemy("tank");
  Object.assign(target, {
    x: shrines[i].x * 0.75,
    y: shrines[i].y * 0.75,
    hp: 500,
    max: 500,
  });
  g.grid.rebuild(g.mobs.active);
  expect(connect(g, i)).toBe(true);
  return { g, target };
}
it("chains from a target on the line, ignores a distant target", () => {
  const { g, target } = scene(0);
  const b = g.enemy("tank"),
    far = g.enemy("tank");
  Object.assign(b, { x: target.x, y: target.y - 75 });
  Object.assign(far, { x: 340, y: 0 });
  g.grid.rebuild(g.mobs.active);
  advanceLink(g, 0.05);
  expect(target.hp).toBeLessThan(500);
  expect(b.hp).toBeLessThan(b.max);
  expect(far.hp).toBe(far.max);
});
it("sun burns, cooldown forbids overlap and alternating vents heat", () => {
  const { g, target } = scene(1);
  advanceLink(g, 0.05);
  expect(target.embers).toBe(4);
  expect(connect(g, 2)).toBe(false);
  g.link.cooldown = 0;
  connect(g, 1);
  expect(g.link.strength).toBe(0.7);
  g.link.cooldown = 0;
  connect(g, 0);
  expect(g.link.strength).toBe(1);
});
it("moon echo freezes, persists, cannot double trigger", () => {
  const { g, target } = scene(2);
  advanceLink(g, 0.05);
  expect(target.slow).toBe(2);
  g.pulse();
  expect(target.freeze).toBeGreaterThan(0);
  expect(g.link.echoes).toBe(1);
  const next = new Game(fresh());
  resume(next, structuredClone(pack(g)!));
  expect(next.link).toEqual(g.link);
  next.burst = 0;
  next.pulse();
  expect(next.link.echoes).toBe(1);
  next.start();
  expect(next.link.index).toBe(-1);
});
it("link expires and silence prevents activation", () => {
  const { g } = scene(1);
  for (let i = 0; i < 80; i++) advanceLink(g, 0.05);
  g.pulse();
  expect(g.link.echoes).toBe(0);
  g.silence = 1;
  g.link.cooldown = 0;
  expect(connect(g, 1)).toBe(false);
});
it("three distinct shrines restore a capped barrier and consume the marks", () => {
  const { g } = scene(0);
  const use = (i: number) => {
    g.link.cooldown = 0;
    expect(connect(g, i)).toBe(true);
  };
  use(0);
  use(1);
  expect(g.link.sets).toBe(0);
  use(2);
  expect(g.link.sets).toBe(1);
  expect(g.link.marks).toBe(0);
  expect(g.barrier).toBe(Math.ceil(g.max * 0.12));
  g.barrier = 79;
  use(1);
  use(0);
  use(2);
  expect(g.barrier).toBe(80);
});
it("dynamic maxBarrier scales with max HP", () => {
  const g = new Game(fresh());
  g.start();
  expect(g.max).toBe(155);
  expect(g.maxBarrier).toBe(80);
  g.max = 400;
  expect(g.maxBarrier).toBe(Math.ceil(400 * 0.45));
});
it("Cards 30, 31, 32, 35, baseline boss interrupt, and combos", () => {
  // Card 30: +2s duration, -3s cooldown
  const g = new Game(fresh());
  g.start();
  g.cards.add(30);
  expect(connect(g, 0)).toBe(true);
  expect(g.link.remaining).toBe(6);
  expect(g.link.cooldown).toBe(9);

  // Card 31: 1.35x echoRadius and 1.45x damage + Combo Sonsuz Yanki (30+31: burst - 3)
  const a = scene(1);
  const b = scene(1);
  b.g.cards.add(30);
  b.g.cards.add(31);
  a.g.pulse();
  b.g.pulse();
  expect(b.target.hp).toBeLessThan(a.target.hp);
  // Pulse sets burst=12 (no card 7); Sonsuz Yanki reduces it by 3 -> 9
  expect(b.g.burst).toBe(9);

  // Card 32: Uclu Ahenk resonanceBuff + Combo Kutsal Ucgen (30+32: freeze all 1.2s)
  const c = scene(0);
  c.g.cards.add(30);
  c.g.cards.add(32);
  const baseDmg = c.g.damage;
  c.g.link.cooldown = 0;
  connect(c.g, 1);
  c.g.link.cooldown = 0;
  connect(c.g, 2);
  expect(c.g.resonanceBuff).toBe(6);
  expect(c.g.damage).toBeCloseTo(baseDmg * 1.35);
  expect(c.target.freeze).toBe(1.2);
  c.g.tick(1);
  expect(c.g.resonanceBuff).toBeCloseTo(5, 2);

  // Baseline boss counterplay (interrupt on special < 1.15)
  const bc = scene(0);
  const boss = bc.g.enemy("boss");
  Object.assign(boss, {
    x: shrines[0].x,
    y: shrines[0].y,
    hp: 5000,
    max: 5000,
    special: 0.9,
  });
  let interrupted = 0;
  bc.g.signal = (sig) => {
    if (sig === "interrupt") interrupted++;
  };
  bc.g.pulse();
  expect(interrupted).toBe(1);
  expect(boss.special).toBeCloseTo(3.5, 2);
  expect(boss.interruptCd).toBe(9.0);
  // Back-to-back interrupt blocked by interruptCd
  boss.special = 0.5;
  bc.g.burst = 0;
  bc.g.link.echoed = false;
  bc.g.link.remaining = 2;
  bc.g.pulse();
  expect(interrupted).toBe(1);

  // Baseline does NOT interrupt when special >= 1.15, Card 35 DOES interrupt anytime
  const noInt = scene(0);
  const b2 = noInt.g.enemy("boss");
  Object.assign(b2, {
    x: shrines[0].x,
    y: shrines[0].y,
    hp: 5000,
    max: 5000,
    special: 2.5,
  });
  let intNoCard = 0;
  noInt.g.signal = (sig) => {
    if (sig === "interrupt") intNoCard++;
  };
  noInt.g.pulse();
  expect(intNoCard).toBe(0);

  const c35 = scene(0);
  c35.g.cards.add(35);
  const b3 = c35.g.enemy("boss");
  Object.assign(b3, {
    x: shrines[0].x,
    y: shrines[0].y,
    hp: 5000,
    max: 5000,
    special: 2.5,
  });
  let intWithCard = 0;
  c35.g.signal = (sig) => {
    if (sig === "interrupt") intWithCard++;
  };
  c35.g.pulse();
  expect(intWithCard).toBe(1);
  expect(b3.special).toBeCloseTo(5.1, 2);

  // Echo scales with fire rate and crit boost
  const slow = scene(0);
  const fast = scene(0);
  fast.g.levels[1] = 10;
  fast.g.levels[3] = 8;
  const slowTarget = slow.g.enemy("tank");
  const fastTarget = fast.g.enemy("tank");
  Object.assign(slowTarget, { x: shrines[0].x, y: shrines[0].y, hp: 5000, max: 5000 });
  Object.assign(fastTarget, { x: shrines[0].x, y: shrines[0].y, hp: 5000, max: 5000 });
  slow.g.pulse();
  fast.g.pulse();
  expect(5000 - fastTarget.hp).toBeGreaterThan(5000 - slowTarget.hp);

  // Moon echo boss freeze respects freezeResist (falls back to slow)
  const mn = scene(2);
  const mb = mn.g.enemy("boss");
  Object.assign(mb, { x: shrines[2].x, y: shrines[2].y, hp: 5000, max: 5000, special: 99 });
  mn.g.pulse();
  expect(mb.freeze).toBeGreaterThan(0);
  expect(mb.freezeResist).toBe(5.5);
  mb.freeze = 0;
  mb.slow = 0;
  mn.g.burst = 0;
  mn.g.link.echoed = false;
  mn.g.link.remaining = 2;
  mn.g.pulse();
  expect(mb.freeze).toBe(0);
  expect(mb.slow).toBeGreaterThanOrEqual(2.5);

  // Gear perk 0 boosts shrine strike damage by 1.15x
  const pBase = scene(0);
  const sPerk = fresh();
  sPerk.equipped[1] = 0; // shield slot so tower damage stat stays unchanged
  sPerk.perk = 0;
  const pBoost = new Game(sPerk);
  pBoost.start();
  const tBoost = pBoost.enemy("tank");
  Object.assign(tBoost, {
    x: shrines[0].x * 0.75,
    y: shrines[0].y * 0.75,
    hp: 500,
    max: 500,
  });
  pBoost.grid.rebuild(pBoost.mobs.active);
  expect(connect(pBoost, 0)).toBe(true);
  advanceLink(pBase.g, 0.05);
  advanceLink(pBoost, 0.05);
  expect(500 - tBoost.hp).toBeGreaterThan(500 - pBase.target.hp);

  // Storm wave modifier reduces shrine cooldown by 0.7x (min 1)
  const st = new Game(fresh());
  st.start();
  st.waveMod = "storm";
  expect(connect(st, 0)).toBe(true);
  expect(st.link.cooldown).toBeCloseTo(12 * 0.7, 3);
});
