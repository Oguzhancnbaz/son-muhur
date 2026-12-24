import { expect, it } from "vitest";
import { Game, fresh } from "../src/core/game";
import { SOLDIERS } from "../src/data/soldiers";
import { soldierPose } from "../src/rendering/soldiers";
import { arriveOf, gunPose, hitOffset, liftOf } from "../src/rendering/towerFx";
import { EVOLVE_TIME, TowerState } from "../src/vfx/towerState";

const start = () => {
  const g = new Game(fresh());
  g.start(false, 5);
  g.phase = "battle";
  g.offers = [];
  g.gold = 9999;
  const s = new TowerState();
  s.update(0.016, g);
  return { g, s };
};

it("every tower theme fields its own two soldiers with short bar names", () => {
  const all = Object.values(SOLDIERS).flat();
  expect(Object.keys(SOLDIERS)).toHaveLength(9);
  expect(new Set(all.map((x) => x.name)).size).toBe(18);
  for (const x of all) expect(x.short.length).toBeLessThanOrEqual(8);
});

it("tower feels the hit from the side it came from", () => {
  const { g, s } = start();
  const b = g.enemy("tank");
  Object.assign(b, { x: 0, y: 40 });
  s.event(g, "hurt", 20);
  expect(s.hitAngle).toBeCloseTo(Math.PI / 2);
  // Yakındaki düşmandan önce kuleye değen mermi sayılır.
  const p = g.shoot(-20, 0, 0, 5, false);
  Object.assign(p, { x: -20, y: 0 });
  s.event(g, "hurt", 20);
  expect(Math.abs(s.hitAngle)).toBeCloseTo(Math.PI);
  expect(hitOffset(0, 1)).toBeLessThan(0);
  expect(hitOffset(1, 1)).toBe(0);
});

it("evolution, upgrade and hire animations start only for the thing that changed", () => {
  const { g, s } = start();
  g.wave = 4;
  s.event(g, "wave");
  expect(s.evolve).toBe(0);
  s.update(0.5, g);
  g.wave = 5;
  s.event(g, "wave");
  expect(s.evolve).toBeCloseTo(0.5);
  g.levels[3]++;
  s.event(g, "upgrade");
  expect([s.upgrade, s.upgradeIndex]).toEqual([0, 3]);
  s.update(0.2, g);
  g.hire(1);
  s.event(g, "upgrade");
  expect(s.hire[1]).toBe(0);
  expect(s.hire[0]).toBeGreaterThan(1);
  expect(s.upgrade).toBeCloseTo(0.2);
});

it("shockwave charge follows the cooldown and nothing leaks into a new run", () => {
  const { g, s } = start();
  g.burst = 10;
  s.event(g, "burst");
  s.update(0.016, g);
  expect(s.charge).toBe(0);
  g.burst = 5;
  s.update(0.016, g);
  expect(s.charge).toBeCloseTo(0.5);
  g.burst = 0;
  s.update(0.016, g);
  expect([s.charge, s.ready]).toEqual([1, 0]);
  s.event(g, "hurt", 5);
  s.event(g, "shot");
  g.clock = 50;
  s.update(0.016, g);
  g.clock = 0;
  s.update(0.016, g);
  expect(s.hit).toBeGreaterThan(9);
  expect(s.heat).toBe(0);
});

it("poses return to rest", () => {
  expect(soldierPose(0, 0)).toBe(0);
  expect(soldierPose(1, 0)).toBe(0);
  expect(soldierPose(0, 0.57)).toBeLessThan(0);
  expect(soldierPose(1, 1.6)).toBeGreaterThan(0);
  expect(liftOf(EVOLVE_TIME)).toBe(0);
  expect(arriveOf(EVOLVE_TIME)).toBe(0);
  expect(arriveOf(0)).toBeCloseTo(1);
});
it("walks the barrel through recoil, rest and charge between two shots", () => {
  const seen: number[] = [];
  for (let c = 1; c > 0; c -= 0.01) if (seen.at(-1) !== gunPose(c)) seen.push(gunPose(c));
  expect(seen).toEqual([1, 2, 3, 0, 4, 5]);
  expect(gunPose(0)).toBe(0);
});
