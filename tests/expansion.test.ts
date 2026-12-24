import { it, expect } from "vitest";
import { Game, fresh, plan, hpFor } from "../src/core/game";
import { pack, resume } from "../src/core/checkpoint";
import { metaIcons, medalDefs, gearPerks, themeUnlockInfo, heatLevels } from "../src/core/expansion";
it("same checkpoint produces same battle and preserves cards", () => {
  const a = new Game(fresh());
  a.start();
  a.cards.add(14);
  for (let i = 0; i < 181; i++) a.tick(1 / 60);
  const b = new Game(fresh());
  resume(b, JSON.parse(JSON.stringify(pack(a))));
  for (let i = 0; i < 300; i++) {
    a.tick(1 / 60);
    b.tick(1 / 60);
  }
  expect(b.report).toEqual(a.report);
  expect(b.cards.has(14)).toBe(true);
  expect(b.gold).toBe(a.gold);
});
it("endless is bounded and training cannot grant rewards", () => {
  const g = new Game(fresh());
  g.mode = 5;
  g.start();
  g.drop();
  g.reward(300);
  expect(g.save).toEqual(fresh());
  expect(plan(500).length).toBeLessThanOrEqual(321);
  g.mode = 1;
  g.start();
  g.wave = 50;
  g.index = g.order.length;
  g.tick(1 / 60);
  g.offers = [];
  expect(g.pickSeal(g.sealOffers[0])).toBe(true);
  g.next();
  expect(g.wave).toBe(51);
});
it("boss rush, daily, hardcore and gear", () => {
  const g = new Game(fresh());
  g.mode = 2;
  g.start();
  expect(g.order).toEqual(["boss"]);
  g.drop();
  expect(g.save.equipped.some((x) => x >= 0)).toBe(true);
  g.save.levels.fill(3);
  g.mode = 4;
  g.start();
  expect(g.damage).toBe(14);
  expect(g.max).toBe(155);
  g.mode = 3;
  g.start();
  const x = g.roll();
  g.start();
  expect(g.roll()).toBe(x);
});
it("all element ranks and boss specials stay finite", () => {
  for (let i = 0; i < 10; i++) {
    const g = new Game(fresh());
    g.mode = 1; // Endless exposes all 10 bosses
    g.element = i % 6;
    g.start();
    g.wave = (i + 1) * 5;
    expect(g.bossIndex).toBe(i);
    const b = g.enemy("boss");
    b.special = 0;
    g.tick(1 / 60);
    expect(b.special).toBeGreaterThan(0);
    expect(g.chosenPower).toBe(i % 6);
  }
});
it("metaIcons covers all 21 meta upgrades", () => {
  expect(metaIcons.length).toBe(21);
  expect(metaIcons.every((k) => typeof k === "string" && k.length > 0)).toBe(true);
  expect(medalDefs.length).toBe(8);
  expect(gearPerks.length).toBe(3);
});
it("Hardcore scaling, Boss Rush economy, and gear perks", () => {
  // Normal vs Hardcore (Mode 4) enemy HP (0.72x) & attack (0.85x)
  const norm = new Game(fresh());
  norm.start();
  const ne = norm.enemy("tank");
  const hc = new Game(fresh());
  hc.mode = 4;
  hc.start();
  expect(hc.damage).toBe(14);
  expect(hc.max).toBe(155);
  expect(hc.range).toBe(242);
  const he = hc.enemy("tank");
  expect(he.max).toBe(ne.max);
  expect(he.attack).toBe(ne.attack);

  // Boss Rush (Mode 2): starting gold 420, difficulty = round(wave*2.1), bossIndex = (wave-1)%10, prize 320 + wave * 135
  const br = new Game(fresh());
  br.mode = 2;
  br.start();
  expect(br.gold).toBe(420);
  expect(br.difficulty).toBe(Math.max(1, Math.round(1 * 2.1)));
  expect(br.bossIndex).toBe(0);
  const normD2 = new Game(fresh());
  normD2.start();
  normD2.wave = br.difficulty;
  const nBoss = normD2.enemy("boss");
  const brBoss = br.enemy("boss");
  expect(brBoss.max).toBe(Math.round(nBoss.max * 0.95));
  expect(Math.abs(brBoss.attack - nBoss.attack * 0.88)).toBeLessThanOrEqual(1);
  br.mobs.clear();
  br.index = br.order.length;
  br.coins.clear();
  br.shots.clear();
  br.tick(1 / 60);
  expect(br.gold).toBe(420 + 320 + 1 * 135 + 70); // includes capped W1 Compound Interest
  expect(br.offers.length).toBe(3);

  // Endless post-21 HP scaling uses 1.075^n
  const hp21 = hpFor("swarm", 21);
  const hp31 = hpFor("swarm", 31);
  expect(hp31 / hp21).toBeCloseTo(1.075 ** 10, 1);

  // Gear perks 0, 1, 2
  const s0 = fresh();
  s0.equipped[0] = 0;
  s0.perk = 0;
  const g0 = new Game(s0);
  g0.start();
  expect(g0.hasGearPerk(0)).toBe(true);
  expect(g0.hasGearPerk(1)).toBe(false);

  const s1 = fresh();
  s1.equipped[0] = 0;
  s1.perk = 1;
  const g1 = new Game(s1);
  g1.start();
  expect(g1.hasGearPerk(1)).toBe(true);
  const baseCap = Math.max(80, Math.ceil(g1.max * 0.45));
  expect(g1.maxBarrier).toBe(Math.max(80, Math.ceil(g1.max * 0.45 * 1.15)));
  expect(g1.maxBarrier).toBeGreaterThanOrEqual(baseCap);
  const hp0 = g1.life;
  g1.hurt(100);
  expect(hp0 - g1.life).toBe(92);

  const s2 = fresh();
  s2.equipped[0] = 0;
  s2.perk = 2;
  const g2 = new Game(s2);
  g2.start();
  expect(g2.hasGearPerk(2)).toBe(true);
  expect(g2.rerolls).toBe(1);
});
it("themeUnlockInfo enforces v5 20-wave milestones and keeps ancient_ink at 250", () => {
  const s = fresh();
  s.best = 20;
  expect(themeUnlockInfo("obsidian_arcane", [], s).unlocked).toBe(true);
  expect(themeUnlockInfo("neon_core", [], s).unlocked).toBe(true);
  const ink = themeUnlockInfo("ancient_ink", [], s);
  expect(ink.unlocked).toBe(true);
  expect(ink.crystalCost).toBe(250);
  expect(themeUnlockInfo("ember", [], s).unlocked).toBe(true);
  expect(themeUnlockInfo("winter", [], s).unlocked).toBe(true);
  // Wave 20 alone must NOT auto-unlock mode-tied themes
  expect(themeUnlockInfo("moon", [], s).unlocked).toBe(false);
  expect(themeUnlockInfo("grove", [], s).unlocked).toBe(false);
  expect(themeUnlockInfo("brass", [], s).unlocked).toBe(false);
  expect(themeUnlockInfo("cosmos", [], s).unlocked).toBe(false);
  // Mode milestones unlock each theme
  s.daily = 1;
  s.records[2] = 5;
  s.records[4] = 15;
  s.records[1] = 35;
  expect(themeUnlockInfo("moon", [], s).unlocked).toBe(true);
  expect(themeUnlockInfo("grove", [], s).unlocked).toBe(true);
  expect(themeUnlockInfo("brass", [], s).unlocked).toBe(true);
  expect(themeUnlockInfo("cosmos", [], s).unlocked).toBe(true);
  // ancient_ink stays 250 crystals when locked at W8
  const sLocked = fresh();
  expect(themeUnlockInfo("ancient_ink", [], sLocked)).toEqual({
    unlocked: false,
    requirementText: "8. dalga",
    crystalCost: 250,
  });
});
it("heatLevels ascension scaling and maxHeat unlock on Sefer W20 win", () => {
  expect(heatLevels.length).toBe(6);
  const norm = new Game(fresh());
  norm.heat = 0;
  norm.start();
  const baseMob = norm.enemy("tank");
  const heated = new Game(fresh());
  heated.heat = 3;
  heated.start();
  const hm = heated.enemy("tank");
  expect(hm.max).toBe(Math.round(baseMob.max * 2.7));
  expect(Math.abs(hm.attack - baseMob.attack * 1.8)).toBeLessThanOrEqual(1);
  expect(hm.speed).toBeCloseTo(baseMob.speed * 1.32, 3);
  expect(hm.armor).toBe(Math.ceil(hm.max * 0.15));
  // Winning Sefer at heat 0 unlocks maxHeat = 1
  const win = new Game(fresh());
  win.mode = 0;
  win.heat = 0;
  win.start();
  win.wave = 20;
  win.finish(true);
  expect(win.save.maxHeat).toBe(1);
});
