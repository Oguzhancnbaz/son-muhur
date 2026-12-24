import { describe, expect, it, vi } from "vitest";
import { Game, fresh } from "../src/core/game";
import { pack } from "../src/core/checkpoint";
import { LoopGuard } from "../src/core/loopGuard";
import { SPEEDS, nextSpeed, normalizeSpeed } from "../src/core/speeds";
import { Motion } from "../src/rendering/motion";
import { DEATH, STRIKE, WINDUP, attackPose, newPiece, pieceDeath, wholeDeath } from "../src/rendering/pose";
import { Effects } from "../src/vfx/fx";
import type { Kind } from "../src/entities";

const battle = () => {
  const g = new Game(fresh());
  g.start(false, 5);
  g.phase = "battle";
  return g;
};

describe("speeds", () => {
  it("offers only 1x, 1.5x and 2x and maps old saves onto them", () => {
    expect(SPEEDS).toEqual([1, 1.5, 2]);
    expect([0.5, 0.75, 1, 1.5, 2, 3, 4].map(normalizeSpeed)).toEqual([1, 1, 1, 1.5, 2, 2, 2]);
    expect([undefined, null, "x", NaN].map(normalizeSpeed)).toEqual([1, 1, 1, 1]);
    expect([1, 1.5, 2].map(nextSpeed)).toEqual([1.5, 2, 1]);
  });
});

describe("motion", () => {
  it("draws bodies between two steps and puts everything back", () => {
    const g = battle(),
      m = new Motion(),
      b = g.enemy("tank");
    Object.assign(b, { x: 0, y: 300, angle: 0 });
    for (let i = 0; i < 5; i++) g.tick(1 / 60);
    const from = b.y,
      fromAge = b.age;
    m.snapshot(g);
    g.tick(1 / 60);
    const to = b.y,
      saved = JSON.stringify(pack(g));
    expect(to).not.toBe(from);
    m.alpha = 0.25;
    m.apply(g);
    expect(b.y).toBeCloseTo(from + (to - from) * 0.25, 6);
    expect(b.age).toBeCloseTo(fromAge + 0.25 / 60, 6);
    m.restore(g);
    expect(b.y).toBe(to);
    expect(JSON.stringify(pack(g))).toBe(saved);
  });
  it("does not slide recycled or teleported bodies, nor stale snapshots", () => {
    const g = battle(),
      m = new Motion(),
      b = g.enemy("tank"),
      c = g.enemy("swarm");
    Object.assign(b, { x: 0, y: 300, age: 2 });
    Object.assign(c, { x: 0, y: 300, age: 2 });
    m.snapshot(g);
    g.clock += 1 / 60;
    Object.assign(b, { x: 20, y: 300, age: 0 });
    Object.assign(c, { x: 200, y: 300, age: 2.1 });
    m.alpha = 0.5;
    m.apply(g);
    expect([b.x, c.x]).toEqual([20, 200]);
    m.restore(g);
    b.age = 3;
    g.clock += 5;
    m.apply(g);
    expect(b.x).toBe(20);
  });
});

describe("poses", () => {
  it("pulls back, lunges and settles without jumps", () => {
    const cool = 3.7,
      at = (t: number) => attackPose(t, cool).reach;
    expect(at(2)).toBe(0);
    expect(at(0.01)).toBeLessThan(-0.35);
    expect(at(cool - 0.09)).toBeGreaterThan(0.5);
    expect(Math.abs(at(WINDUP))).toBeLessThan(0.01);
    expect(at(cool)).toBeCloseTo(at(0), 5);
    expect(Math.abs(at(cool - STRIKE + 0.001))).toBeLessThan(0.02);
    expect(at(Infinity)).toBe(0);
  });
  it("ends every death fully faded with finite numbers", () => {
    for (const kind of Object.keys(DEATH) as Kind[]) {
      const n = DEATH[kind].cut;
      for (const u of [0, 0.3, 0.7, 1])
        for (let i = 0; i < n * n; i++) {
          const p = n > 1 ? pieceDeath(kind, u, i, n, 7, newPiece()) : wholeDeath(kind, u, 1, newPiece());
          expect(Object.values(p).every(Number.isFinite)).toBe(true);
          if (u === 0) expect(p.alpha).toBe(1);
          if (u === 1) expect(p.alpha).toBe(0);
        }
    }
  });
});

describe("death effects", () => {
  it("keeps the fallen body's look, caps crowds and skips the load test", () => {
    const g = battle(),
      fx = new Effects(),
      corpses = () => fx.pool.active.filter((f) => f.type === "corpse");
    for (let i = 0; i < 80; i++) {
      const b = g.enemy("swarm");
      b.angle = 1.25;
      fx.event(g, "kill", b);
    }
    expect(corpses()).toHaveLength(36);
    expect(corpses()[0]).toMatchObject({ kind: "swarm", angle: 1.25, boss: -1 });
    const boss = g.enemy("boss");
    fx.event(g, "kill", boss);
    expect(corpses().at(-1)).toMatchObject({ kind: "boss", boss: g.bossIndex });
    expect(fx.bossFalling).toBe(true);
    fx.update(0.5, g, false);
    expect(fx.bossFalling).toBe(true);
    fx.update(0.9, g, false);
    expect(fx.bossFalling).toBe(false);
    for (let i = 0; i < 130; i++) fx.update(1 / 60, g, false);
    expect(corpses()).toHaveLength(0);
    expect(fx.corpses).toBe(0);
    g.stress = true;
    fx.event(g, "kill", g.enemy("swarm"));
    expect(corpses()).toHaveLength(0);
  });
  it("collapses the tower only while the run is lost", () => {
    const g = battle(),
      fx = new Effects();
    g.phase = "won";
    fx.event(g, "end");
    expect(fx.fall).toBe(0);
    g.phase = "lost";
    fx.event(g, "end");
    fx.update(0.5, g, false);
    expect(fx.fall).toBeGreaterThan(0.5);
    g.start(false, 5);
    fx.update(1 / 60, g, false);
    expect(fx.fall).toBe(0);
  });
});

describe("loop guard", () => {
  const boom = () => {
    throw new Error("x");
  };
  it("survives one bad step and recovers", () => {
    const log = vi.fn(),
      stuck = vi.fn(),
      guard = new LoopGuard(log, stuck);
    expect(guard.run(boom)).toBe(false);
    expect(guard.failing).toBe(true);
    for (let i = 0; i < 60; i++) expect(guard.run(() => {})).toBe(true);
    expect(guard.failing).toBe(false);
    expect(log).toHaveBeenCalledTimes(1);
    expect(stuck).not.toHaveBeenCalled();
  });
  it("reports a repeating fault once and blocks saving until a fresh start", () => {
    const log = vi.fn(),
      stuck = vi.fn(),
      guard = new LoopGuard(log, stuck);
    for (let i = 0; i < 50; i++) guard.run(boom);
    expect(stuck).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(3);
    for (let i = 0; i < 200; i++) guard.run(() => {});
    expect(guard.failing).toBe(true);
    guard.reset();
    expect(guard.failing).toBe(false);
  });
});

it("eases Boss rush without touching the first bosses", () => {
  const g = battle();
  g.mode = 2;
  const at = (wave: number) => {
    g.wave = wave;
    return [g.modeHP, g.modeAttack];
  };
  expect(at(1)).toEqual([0.95, 0.88]);
  expect(at(3)).toEqual([0.95, 0.88]);
  expect(at(6)[0]).toBeCloseTo(0.95 * 0.88 ** 3);
  expect(at(10)).toEqual(at(8));
  g.mode = 0;
  expect(at(6)).toEqual([1, 1]);
});
