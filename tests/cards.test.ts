import { it, expect } from "vitest";
import { Game, fresh } from "../src/core/game";
import { cards, combos, draft } from "../src/core/relics";
it("40 distinct cards, 10 combos, one choice, no carryover", () => {
  expect(cards.length).toBe(40);
  expect(new Set(cards.map((c) => c[0])).size).toBe(40);
  expect(combos.length).toBe(10);
  expect(new Set(combos.map((c) => c[2])).size).toBe(10);
  for (let i = 0; i < 40; i++) {
    const g = new Game(fresh());
    g.start();
    g.offers = [i, (i + 1) % 40, (i + 2) % 40];
    g.tick(1 / 60);
    expect(g.clock).toBe(0);
    g.pick(i);
    g.pick((i + 1) % 40);
    expect(g.cards.size).toBe(1);
    const options = draft(g.cards, Math.random);
    expect(new Set(options).size).toBe(3);
    expect(options).not.toContain(i);
    for (let f = 0; f < 370; f++) g.tick(1 / 60);
    expect(Number.isFinite(g.report.damage)).toBe(true);
    g.start();
    expect(g.cards.size).toBe(0);
  }
});
it("v5 Boon & Curse cards (36..39) and Kiyamet Cami splash", () => {
  const g = new Game(fresh());
  g.start();
  const baseDmg = g.damage;
  const baseMax = g.max;
  g.offers = [36, 0, 1];
  g.pick(36);
  expect(g.damage).toBeCloseTo(baseDmg * 1.7, 3);
  expect(g.max).toBe(Math.max(40, Math.round(baseMax * 0.7)));

  // Card 37 disables wave-end healing
  const g37 = new Game(fresh());
  g37.start();
  g37.cards.add(37);
  g37.life = 50;
  g37.index = g37.order.length;
  g37.mobs.clear();
  g37.coins.clear();
  g37.shots.clear();
  g37.tick(1 / 60);
  expect(g37.life).toBe(50);

  // Card 38: +20% speed, +60% gold
  const g38 = new Game(fresh());
  g38.start();
  const baseMob = g38.enemy("tank");
  g38.cards.add(38);
  const fastMob = g38.enemy("tank");
  expect(fastMob.speed).toBeCloseTo(baseMob.speed * 1.2, 3);
  expect(fastMob.gold).toBe(Math.round(baseMob.gold * 1.6));

  // Kiyamet Cami (36+37) splashes 30% on superCrit within 90px
  const gc = new Game(fresh());
  gc.start();
  gc.spawn = 100;
  gc.fire = 10;
  gc.cards.add(36);
  gc.cards.add(37);
  const t1 = gc.enemy("tank");
  const t2 = gc.enemy("tank");
  Object.assign(t1, { x: 100, y: 0, hp: 500, max: 500 });
  Object.assign(t2, { x: 150, y: 0, hp: 500, max: 500 });
  gc.grid.rebuild(gc.mobs.active);
  const s = gc.shoot(70, 0, 0, 100, true, true);
  s.superCrit = true;
  gc.tick(0.1);
  expect(t1.hp).toBeLessThan(500);
  expect(t2.hp).toBeLessThan(500);
});
it("each boss activates its own ability", () => {
  for (const w of [5, 10, 15]) {
    const g = new Game(fresh());
    g.mode = 1; // Endless maps W5/10/15 to Boss 0/1/2
    g.start();
    g.wave = w;
    g.spawn = 100;
    g.fire = 10;
    g.graves = ["tank", "ranged"];
    const b = g.enemy("boss");
    b.special = 0;
    g.tick(1 / 60);
    if (w === 5) {
      expect(b.armor).toBeGreaterThan(0);
      const hp = b.hp;
      g.hit(b, 100);
      expect(b.hp).toBe(hp);
      expect(b.armor).toBe(Math.ceil(hp * 0.28) - 88);
      g.hit(b, b.armor + 100);
      expect(b.armor).toBe(0);
      expect(g.shots.active.length).toBe(1);
    }
    if (w === 10)
      expect(
        g.mobs.active.filter((c) => c.summon && c.kind === "swarm").length,
      ).toBe(3);
    if (w === 15) {
      expect(g.graves.length).toBe(0);
      expect(g.mobs.active.find((c) => c.kind === "tank")!.gold).toBe(0);
    }
  }
});
it("all four original combinations have gameplay effects", () => {
  const g = new Game(fresh());
  g.start();
  const b = g.enemy("swarm");
  b.hp = b.max = 100;
  g.cards = new Set([12, 15, 13, 14, 16, 17, 18, 21]);
  g.hit(b, 20);
  expect(b.hp).toBe(73);
  expect(b.freeze).toBeGreaterThan(0);
  expect(g.chance).toBeCloseTo(0.23);
  g.hit(b, 999);
  expect(g.barrier).toBe(3);
});
it("v4 Buz freezeResist, iceSalvo stamping, and scaled cards (4, 6, 8, 11, 16, 17, 22)", () => {
  // Buz boss freezeResist prevents perma-freeze & iceSalvo stamping
  const g = new Game(fresh());
  g.element = 1;
  g.start();
  g.spawn = 100;
  g.salvos = 4; // next shot is 5th salvo -> iceSalvo = true
  g.fire = 0;
  const boss = g.enemy("boss");
  Object.assign(boss, { x: 150, y: 0, hp: 5000, max: 5000, armor: 0, special: 99 });
  g.tick(1 / 60);
  expect(g.shots.active[0].iceSalvo).toBe(true);
  g.hit(boss, 10, false, false, true);
  expect(boss.freeze).toBeGreaterThan(0);
  expect(boss.freeze).toBeLessThanOrEqual(0.45);
  expect(boss.freezeResist).toBe(5.5);
  boss.freeze = 0;
  g.hit(boss, 10, false, false, true);
  expect(boss.freeze).toBe(0); // resisted

  // Non-salvo shot without Card 14 must NOT freeze
  const b2 = g.enemy("swarm");
  b2.hp = b2.max = 200;
  g.hit(b2, 10, false, false, false);
  expect(b2.freeze).toBe(0);
  expect(b2.slow).toBeGreaterThan(0);

  // Card 4: +20% + 45 max & current HP
  const s4 = new Game(fresh());
  s4.start();
  const baseMax = s4.max;
  s4.offers = [4, 0, 1];
  s4.pick(4);
  expect(s4.max).toBe(baseMax + Math.round(baseMax * 0.2) + 45);

  // Card 6: Onarım wave heal 24 + 10% max HP
  const s6 = new Game(fresh());
  s6.start();
  s6.cards.add(6);
  s6.life = 10;
  s6.index = s6.order.length;
  s6.mobs.clear();
  s6.coins.clear();
  s6.shots.clear();
  s6.tick(1 / 60);
  expect(s6.life).toBe(10 + 17 + 24 + Math.round(s6.max * 0.1));

  // Card 8: Hızlı ok scales damage with distance (up to +25%)
  const s8 = new Game(fresh());
  s8.start();
  s8.cards.add(8);
  const closeMob = s8.enemy("tank");
  const farMob = s8.enemy("tank");
  Object.assign(closeMob, { x: 10, y: 0, hp: 500, max: 500 });
  Object.assign(farMob, { x: s8.range, y: 0, hp: 500, max: 500 });
  s8.hit(closeMob, 100);
  s8.hit(farMob, 100);
  expect(500 - farMob.hp).toBeGreaterThan(500 - closeMob.hp);

  // Card 11: İlk kan >= 85% HP -> +45%
  const s11 = new Game(fresh());
  s11.start();
  s11.cards.add(11);
  const hi = s11.enemy("tank");
  const lo = s11.enemy("tank");
  Object.assign(hi, { hp: 860, max: 1000 });
  Object.assign(lo, { hp: 840, max: 1000 });
  s11.hit(hi, 100);
  s11.hit(lo, 100);
  expect(860 - hi.hp).toBeGreaterThan(840 - lo.hp);

  // Card 17: Kalkan 25 + 12% max HP
  const s17 = new Game(fresh());
  s17.start();
  s17.offers = [17, 0, 1];
  s17.pick(17);
  expect(s17.barrier).toBe(25 + Math.round(s17.max * 0.12));

  // Card 22: Kasa 120 + wave * 18
  const s22 = new Game(fresh());
  s22.start();
  s22.wave = 9;
  s22.offers = [22, 0, 1];
  s22.pick(22);
  expect(s22.gold).toBe(120 + 9 * 18);
});
it("element + card stacking and Wave 1 active element effects", () => {
  // Wave 1 active baseline powerTier
  const w1 = new Game(fresh());
  w1.element = 0;
  w1.start();
  expect(w1.rank).toBe(0);
  expect(w1.powerTier).toBe(0.5);
  expect(w1.chosenPower).toBe(0);

  // Fire + Kor stacks DoT duration (3s) and damage (1.35x synergy)
  const fireOnly = new Game(fresh());
  fireOnly.element = 0;
  fireOnly.start();
  fireOnly.spawn = 100;
  fireOnly.fire = 10;
  const fe = fireOnly.enemy("tank");
  Object.assign(fe, { x: 250, y: 0, hp: 1000, max: 1000 });
  fireOnly.hit(fe, 10);
  expect(fe.dot).toBe(2);
  fireOnly.tick(0.51);
  const fireDot = 1000 - 10 - fe.hp;

  const fireKor = new Game(fresh());
  fireKor.element = 0;
  fireKor.start();
  fireKor.spawn = 100;
  fireKor.fire = 10;
  fireKor.cards.add(12);
  const fk = fireKor.enemy("tank");
  Object.assign(fk, { x: 250, y: 0, hp: 1000, max: 1000 });
  fireKor.hit(fk, 10);
  expect(fk.dot).toBe(3);
  fireKor.tick(0.51);
  const fireKorDot = 1000 - 10 - fk.hp;
  expect(fireKorDot).toBeGreaterThan(fireDot);

  // Poison + Zehir stacks % max HP DoT & duration (4s)
  const pOnly = new Game(fresh());
  pOnly.element = 3;
  pOnly.start();
  pOnly.spawn = 100;
  pOnly.fire = 10;
  const pe = pOnly.enemy("tank");
  Object.assign(pe, { x: 250, y: 0, hp: 1000, max: 1000 });
  pOnly.hit(pe, 10);
  expect(pe.dot).toBe(3);
  pOnly.tick(0.51);
  const pDot = 1000 - 10 - pe.hp;

  const pZehir = new Game(fresh());
  pZehir.element = 3;
  pZehir.start();
  pZehir.spawn = 100;
  pZehir.fire = 10;
  pZehir.cards.add(15);
  const pz = pZehir.enemy("tank");
  Object.assign(pz, { x: 250, y: 0, hp: 1000, max: 1000 });
  pZehir.hit(pz, 10);
  expect(pz.dot).toBe(4);
  pZehir.tick(0.51);
  const pzDot = 1000 - 10 - pz.hp;
  expect(pzDot).toBeGreaterThan(pDot);

  // Poison + Zirh Delici adds +20% armor-shred bonus damage
  const pArmor = new Game(fresh());
  pArmor.element = 3;
  pArmor.start();
  const pa1 = pArmor.enemy("swarm");
  pa1.hp = pa1.max = 200;
  pArmor.hit(pa1, 20);
  const hpBase = pa1.hp;
  pArmor.cards.add(20);
  const pa2 = pArmor.enemy("swarm");
  pa2.hp = pa2.max = 200;
  pArmor.hit(pa2, 20);
  expect(200 - pa2.hp).toBe(Math.round((200 - hpBase) * 1.2));

  // Ice + Kiragi gives stronger slow (0.45x vs 0.6x) and 3s duration
  const ice = new Game(fresh());
  ice.element = 1;
  ice.start();
  ice.spawn = 100;
  ice.fire = 10;
  const ie = ice.enemy("swarm");
  Object.assign(ie, { x: 350, y: 0, speed: 100, slow: 3 });
  ice.tick(0.1);
  const iceMove = 350 - Math.hypot(ie.x, ie.y);
  ice.cards.add(13);
  ice.hit(ie, 1);
  expect(ie.slow).toBe(3);
  Object.assign(ie, { x: 350, y: 0 });
  ice.tick(0.1);
  const iceKiragiMove = 350 - Math.hypot(ie.x, ie.y);
  expect(iceKiragiMove).toBeLessThan(iceMove);

  // Ice + Yildirim triggers freeze synergy
  const iceBolt = new Game(fresh());
  iceBolt.element = 1;
  iceBolt.start();
  iceBolt.cards.add(14);
  const ib = iceBolt.enemy("swarm");
  iceBolt.hit(ib, 1);
  expect(ib.freeze).toBeGreaterThan(0);

  // Lightning + Yanki adds +1 ricochet and 1.2x bounce damage
  const lt = new Game(fresh());
  lt.element = 2;
  lt.start();
  const baseRicochet = lt.ricochet;
  lt.cards.add(21);
  expect(lt.ricochet).toBe(baseRicochet + 1);
  lt.spawn = 100;
  lt.fire = 10;
  const m1 = lt.enemy("tank");
  const m2 = lt.enemy("tank");
  Object.assign(m1, { x: 100, y: 0, hp: 500, max: 500 });
  Object.assign(m2, { x: 180, y: 0, hp: 500, max: 500 });
  lt.grid.rebuild(lt.mobs.active);
  const s = lt.shoot(70, 0, 0, 100, true);
  lt.tick(0.1);
  expect(m1.hp).toBeLessThan(500);
  expect(s.attack).toBeCloseTo(105, 1);

  // Lightning without Card 21 caps bounce mult <= 0.95 even at high rank
  const ltCap = new Game(fresh());
  ltCap.element = 2;
  ltCap.start();
  ltCap.wave = 25; // rank 3
  ltCap.spawn = 100;
  ltCap.fire = 10;
  const c1 = ltCap.enemy("tank");
  const c2 = ltCap.enemy("tank");
  Object.assign(c1, { x: 100, y: 0, hp: 5000, max: 5000 });
  Object.assign(c2, { x: 180, y: 0, hp: 5000, max: 5000 });
  ltCap.grid.rebuild(ltCap.mobs.active);
  const s2 = ltCap.shoot(70, 0, 0, 100, true);
  ltCap.tick(0.1);
  expect(s2.attack).toBeLessThanOrEqual(95.01);
});
it("v2 Poison boss cap, Dark execute/lifesteal, cardTier, and elementCardHint", async () => {
  const { cardTier, elementCardHint } = await import("../src/core/relics");
  expect(cardTier(30)).toBe(0);
  expect([31, 32, 33, 34].every((id) => cardTier(id) === 1)).toBe(true);
  expect(cardTier(35)).toBe(2);
  expect(elementCardHint(0, 12).length).toBeGreaterThan(0);
  expect(elementCardHint(1, 13).length).toBeGreaterThan(0);
  expect(elementCardHint(2, 21).length).toBeGreaterThan(0);
  expect(elementCardHint(3, 20).length).toBeGreaterThan(0);
  expect(elementCardHint(0, 5)).toBe("");

  // Poison boss DoT scales by 0.45x compared to regular enemy of same max HP
  const p = new Game(fresh());
  p.element = 3;
  p.start();
  p.cards.add(15);
  p.spawn = 100;
  p.fire = 10;
  const reg = p.enemy("tank");
  const boss = p.enemy("boss");
  Object.assign(reg, { x: 250, y: 0, hp: 10000, max: 10000, armor: 0, special: 99 });
  Object.assign(boss, { x: -250, y: 0, hp: 10000, max: 10000, armor: 0, special: 99 });
  p.hit(reg, 10);
  p.hit(boss, 10);
  p.tick(0.51);
  const regDot = 10000 - 10 - reg.hp;
  const bossDot = 10000 - 10 - boss.hp;
  expect(bossDot).toBeLessThan(regDot * 0.5);

  // Dark execute (< 0.35 HP) & lifesteal (+ max * 0.008)
  const dk = new Game(fresh());
  dk.element = 4;
  dk.start();
  dk.max = 500;
  dk.life = 100;
  const high = dk.enemy("tank");
  const low = dk.enemy("tank");
  Object.assign(high, { hp: 1000, max: 1000 });
  Object.assign(low, { hp: 300, max: 1000 }); // 30% < 35%
  dk.hit(high, 100);
  dk.hit(low, 100);
  expect(300 - low.hp).toBeGreaterThan(1000 - high.hp);
  dk.hit(low, 1000);
  const expectedHeal = Math.max(1, Math.round(dk.powerTier * dk.elemScale + 500 * 0.008));
  expect(dk.life).toBe(100 + expectedHeal);
});
it("super-crit overflow, Card 34, and Firtina Cekirdegi combo", () => {
  const s = fresh();
  s.levels[4] = 8; // boost crit chance
  const g = new Game(s);
  g.start();
  g.spawn = 100;
  g.levels[3] = 20; // push rawChance well above 1.0
  g.cards.add(3);
  g.cards.add(33);
  expect(g.rawChance).toBeGreaterThan(1);
  expect(g.chance).toBe(1);
  g.rand = () => 0; // force crit and superCrit
  const target = g.enemy("tank");
  Object.assign(target, { x: 150, y: 0, hp: 10000, max: 10000 });
  g.fire = 0;
  g.tick(1 / 60);
  const shot = g.shots.active[0];
  expect(shot.crit).toBe(true);
  // Card 33 adds +1.0 to crit mult on super-crit
  const multWith33 = shot.attack / g.damage;
  g.cards.add(10); // Combo 10 + 33: Mutlak Infaz (+0.4 below 35% HP)
  target.hp = 2000;
  g.shots.clear();
  g.fire = 0;
  g.tick(1 / 60);
  const multWithCombo = g.shots.active[0].attack / g.damage;
  expect(multWithCombo).toBeCloseTo(multWith33 + 0.4, 3);

  // Card 34 applies element effect on pulse; Combo 7 + 34 grants 15 barrier
  const p = new Game(fresh());
  p.element = 1;
  p.start();
  p.cards.add(7);
  p.cards.add(34);
  const e = p.enemy("swarm");
  Object.assign(e, { x: 80, y: 0, hp: 500, max: 500 });
  p.pulse();
  expect(e.slow).toBeGreaterThan(0);
  expect(p.barrier).toBe(15);
});
it("Boss Rush empty graves fallback and every-2-waves draft cadence", () => {
  const g = new Game(fresh());
  g.mode = 2;
  g.start();
  g.wave = 3; // difficulty 15 -> Boss #2 (Olu Kral)
  expect(g.bossIndex).toBe(2);
  g.graves = [];
  g.spawn = 100;
  g.fire = 10;
  const b = g.enemy("boss");
  b.special = 0;
  g.tick(1 / 60);
  const summons = g.mobs.active.filter((c) => c.summon && c.kind === "swarm");
  expect(summons.length).toBe(2);

  // Draft triggers every 2 waves in Boss Rush
  const dr = new Game(fresh());
  dr.mode = 2;
  dr.start();
  dr.wave = 2;
  dr.index = dr.order.length;
  dr.mobs.clear();
  dr.coins.clear();
  dr.shots.clear();
  dr.tick(1 / 60);
  expect(dr.offers.length).toBe(3);
  expect(dr.phase).toBe("break");
});
