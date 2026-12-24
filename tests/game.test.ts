import { it, expect } from "vitest";
import {
  Game,
  fresh,
  plan,
  W,
  hpFor,
  goldFor,
  cost,
  U,
  EVOLUTION_WAVES,
} from "../src/core/game";
import { pack, resume } from "../src/core/checkpoint";
import { connect } from "../src/core/shrines";
import { draft } from "../src/core/relics";
it("15 waves and bosses", () => {
  for (let w = 1; w <= W.total; w++) {
    const a = plan(w);
    expect(a.filter((k) => k === "boss").length).toBe(Number(w % 5 === 0));
    if (w >= W.splitterStart) expect(a).toContain("splitter");
    if (w >= W.shielderStart) expect(a).toContain("shielder");
    if (w >= W.dasherStart) expect(a).toContain("dasher");
    console.log(
      [
        w,
        ...["swarm", "tank", "ranged", "splitter", "shielder", "dasher", "boss"].map(
          (k) => a.filter((x) => x === k).length,
        ),
        hpFor("swarm", w),
        a.reduce((n, k) => n + goldFor(k, w), 0),
      ].join("|"),
    );
  }
});
it("new enemies exercise split, shield, and dash behaviors", () => {
  // Splitter splits into 2 swarm children on death, children do not re-split
  const g = new Game(fresh());
  g.start();
  g.spawn = 100;
  g.fire = 10;
  const s = g.enemy("splitter");
  Object.assign(s, { x: 180, y: 0, hp: 10, max: 100 });
  g.hit(s, 50);
  const children = g.mobs.active.filter((b) => b.live && b.splitChild);
  expect(children.length).toBe(2);
  expect(children.every((c) => c.kind === "swarm" && c.max === 45)).toBe(true);
  g.hit(children[0], 100);
  g.mobs.sweep();
  expect(g.mobs.active.filter((b) => b.live && b.splitChild).length).toBe(1);

  // Shielder shields nearby allies and respects 30% armor cap
  const g2 = new Game(fresh());
  g2.start();
  g2.spawn = 100;
  g2.fire = 10;
  const sh = g2.enemy("shielder");
  const ally = g2.enemy("tank");
  const far = g2.enemy("tank");
  Object.assign(sh, { x: 220, y: 0, shieldTimer: 0.01 });
  Object.assign(ally, { x: 260, y: 0, hp: 100, max: 100, armor: 0 });
  Object.assign(far, { x: -260, y: 0, hp: 100, max: 100, armor: 0 });
  g2.grid.rebuild(g2.mobs.active);
  g2.tick(1 / 60);
  expect(ally.armor).toBe(15);
  expect(far.armor).toBe(0);
  const shSignals: string[] = [];
  g2.signal = (sig) => shSignals.push(sig);
  sh.shieldTimer = 0.01;
  g2.tick(1 / 60);
  sh.shieldTimer = 0.01;
  g2.tick(1 / 60);
  expect(ally.armor).toBe(30);
  expect(shSignals).toContain("shieldAura");
  expect(shSignals).not.toContain("warning");

  // Fire 5th salvo emits fireBurst (not warning)
  const gf = new Game(fresh());
  gf.element = 0;
  gf.start();
  gf.spawn = 100;
  const fSigs: string[] = [];
  gf.signal = (sig) => fSigs.push(sig);
  const ft = gf.enemy("tank");
  Object.assign(ft, { x: 150, y: 0, hp: 500, max: 500 });
  gf.salvos = 4;
  gf.fire = 0;
  gf.tick(1 / 60);
  expect(fSigs).toContain("fireBurst");
  expect(fSigs).not.toContain("warning");

  // Dasher surges forward at 2.3x speed during dashBurst
  const g3 = new Game(fresh());
  g3.start();
  g3.spawn = 100;
  g3.fire = 10;
  const d = g3.enemy("dasher");
  Object.assign(d, { x: 350, y: 0, speed: 50, dashTimer: 10, dashBurst: 0 });
  g3.tick(0.1);
  const normalDist = 350 - Math.hypot(d.x, d.y);
  d.x = 350;
  d.y = 0;
  d.dashTimer = 0.01;
  g3.tick(0.1);
  const dashDist = 350 - Math.hypot(d.x, d.y);
  expect(d.dashBurst).toBeGreaterThan(0);
  expect(dashDist).toBeGreaterThan(normalDist * 2.1);
});
it("directional wave spawning and dynamic spawn radius", () => {
  const g = new Game(fresh());
  g.start();
  g.wave = 3;
  g.next(); // wave 4 -> directionalWave = true
  expect(g.directionalWave).toBe(true);
  g.cards.add(2); // +50 range
  g.levels[2] = 6; // extra range
  const minSpawn = Math.max(371, g.range + 45);
  let inside = 0;
  for (let i = 0; i < 120; i++) {
    const e = g.enemy("swarm");
    const r = Math.hypot(e.x, e.y);
    expect(r).toBeGreaterThanOrEqual(minSpawn - 1);
    const ang = Math.atan2(e.y, e.x);
    const diff = Math.abs(Math.atan2(Math.sin(ang - g.waveAngle), Math.cos(ang - g.waveAngle)));
    if (diff <= 0.7) inside++;
  }
  expect(inside).toBeGreaterThan(50);

  // Boss Rush disables directional waves
  const br = new Game(fresh());
  br.mode = 2;
  br.start();
  br.wave = 3;
  br.next();
  expect(br.directionalWave).toBe(false);
});
it("overcharge gold sink rules, scaling, and healing", () => {
  const g = new Game(fresh());
  g.start();
  g.gold = 5000;
  expect(g.canOvercharge).toBe(false);
  expect(g.buyOvercharge()).toBe(false);

  // Unlocks at wave >= 14
  g.wave = 13;
  expect(g.canOvercharge).toBe(false);
  g.wave = 14;
  expect(g.canOvercharge).toBe(true);
  const baseDmg = g.damage;
  const c0 = g.overchargeCost();
  g.life = g.max - 50;
  expect(g.buyOvercharge()).toBe(true);
  expect(g.overchargeLevel).toBe(1);
  expect(g.gold).toBe(5000 - c0);
  expect(g.life).toBe(g.max - 25);
  expect(g.damage).toBeCloseTo(baseDmg * 1.08);
  expect(g.overchargeCost()).toBeGreaterThan(c0);

  // Also unlocks with Hasar maxed, Atış hızı maxed, or >= 2 maxed upgrades before wave 14
  const g2 = new Game(fresh());
  g2.start();
  g2.levels[0] = U[0].max;
  expect(g2.wave).toBe(1);
  expect(g2.canOvercharge).toBe(true);
  g2.levels[0] = 0;
  g2.levels[1] = U[1].max;
  expect(g2.canOvercharge).toBe(true);
  g2.levels[1] = 0;
  g2.levels[2] = U[2].max;
  expect(g2.canOvercharge).toBe(false);
  g2.levels[3] = U[3].max;
  expect(g2.canOvercharge).toBe(true);

  // Training mode does not deduct gold
  const tr = new Game(fresh());
  tr.mode = 5;
  tr.start();
  tr.wave = 14;
  const startGold = tr.gold;
  expect(tr.buyOvercharge()).toBe(true);
  expect(tr.gold).toBe(startGold);
});
it("splitter children survive the exact shockwave that kills their parent", () => {
  const g = new Game(fresh());
  g.start();
  g.spawn = 100;
  g.fire = 10;
  const s = g.enemy("splitter");
  Object.assign(s, { x: 80, y: 0, hp: 1, max: 100 });
  g.pulse();
  const children = g.mobs.active.filter((b) => b.live && b.splitChild);
  expect(children.length).toBe(2);
});
it("click-to-focus, early wave skip bonus, fortify and gamble sinks", () => {
  const g = new Game(fresh());
  g.start();
  g.spawn = 100;
  const near = g.enemy("swarm");
  const far = g.enemy("tank");
  Object.assign(near, { x: 80, y: 0, hp: 50, max: 50 });
  Object.assign(far, { x: 200, y: 0, hp: 500, max: 500 });
  expect(g.nearest(0, 0, g.range, [])).toBe(near);
  expect(g.focusTarget(205, 5)).toBe(true);
  expect(g.focusId).toBe(far.id);
  expect(g.nearest(0, 0, g.range, [])).toBe(far);
  expect(g.focusTarget(-300, -300)).toBe(false);
  expect(g.focusId).toBe(0);

  // Early wave skip bonus gold & cooldown reduction
  g.phase = "break";
  g.delay = 4;
  g.burst = 6;
  g.link.cooldown = 6;
  const preview = g.skipBonusPreview();
  expect(preview).toBeGreaterThan(0);
  const goldBefore = g.gold;
  g.next();
  expect(g.lastSkipBonus).toBe(preview);
  expect(g.gold).toBe(goldBefore + preview);
  expect(g.burst).toBeCloseTo(4, 2);
  expect(g.link.cooldown).toBeCloseTo(4, 2);

  // Fortify & Gamble sinks (buyFortify emits "fortify", NOT "overcharge")
  g.wave = 30;
  g.gold = 2000;
  g.life = g.max - 60;
  g.barrier = 0;
  const fortSigs: string[] = [];
  g.signal = (sig) => fortSigs.push(sig);
  const fc = g.fortifyCost();
  expect(g.buyFortify()).toBe(true);
  expect(fortSigs).toContain("fortify");
  expect(fortSigs).not.toContain("overcharge");
  expect(g.gold).toBe(2000 - fc);
  expect(g.barrier).toBe(45);
  expect(g.life).toBe(g.max - 15);

  expect(g.canGamble).toBe(true);
  const gc = g.gambleCost();
  const goldPre = g.gold;
  expect(g.buyGamble()).toBe(true);
  expect(g.gold).toBe(goldPre - gc);
  expect(g.gambleLevel).toBe(1);
  expect(g.offers.length).toBe(3);
});
it("wave modifiers trigger deterministically, persist in checkpoint, and apply exact effects", () => {
  // Trigger rules: W7+, wave % 5 !== 0, wave % 2 === 1, never in Boss Rush
  const g = new Game(fresh());
  g.start();
  for (let w = 1; w <= 20; w++) {
    g.wave = w - 1;
    g.phase = "battle";
    g.next();
    if (w >= 7 && w % 5 !== 0 && w % 2 === 1) {
      expect(["haste", "armored", "surge", "storm", "golden"]).toContain(g.waveMod);
    } else {
      expect(g.waveMod).toBe("");
    }
  }
  const br = new Game(fresh());
  br.mode = 2;
  br.start();
  br.wave = 6;
  br.next(); // wave 7 in Boss Rush -> no mod
  expect(br.waveMod).toBe("");

  // Determinism with seed + checkpoint pack/resume preserves waveMod
  const a = new Game(fresh());
  a.start();
  a.seed = 4242;
  a.wave = 6;
  a.next();
  const b = new Game(fresh());
  b.start();
  b.seed = 4242;
  b.wave = 6;
  b.next();
  expect(b.waveMod).toBe(a.waveMod);
  const c = new Game(fresh());
  resume(c, structuredClone(pack(a)!));
  expect(c.waveMod).toBe(a.waveMod);

  // Baseline stats at W7 with no waveMod
  const base = new Game(fresh());
  base.start();
  base.wave = 7;
  base.waveMod = "";
  const baseMob = base.enemy("tank");

  // haste: speed * 1.22, gold * 1.2
  base.waveMod = "haste";
  const hm = base.enemy("tank");
  expect(hm.speed).toBeCloseTo(baseMob.speed * 1.22, 4);
  expect(hm.gold).toBe(Math.round(baseMob.gold * 1.2));

  // armored: +15% max armor on non-summons (skip summons), gold * 1.25
  base.waveMod = "armored";
  const am = base.enemy("tank");
  const amSummon = base.enemy("tank", true);
  expect(am.armor).toBe(Math.ceil(am.max * 0.15));
  expect(amSummon.armor).toBe(0);
  expect(am.gold).toBe(Math.round(baseMob.gold * 1.25));

  // surge: +25% swarms, HP * 0.85, +2 crystals on wave clear
  const sg = new Game(fresh());
  sg.start();
  const basePlanLen = plan(7).length;
  sg.wave = 6;
  const origRand = sg.rand.bind(sg);
  sg.rand = () => 0.45; // picks index 2 ("surge")
  sg.next();
  sg.rand = origRand;
  expect(sg.waveMod).toBe("surge");
  expect(sg.order.length).toBe(basePlanLen + Math.round(basePlanLen * 0.25));
  const sm = sg.enemy("tank");
  expect(sm.max).toBe(Math.max(1, Math.round(baseMob.max * 0.85)));
  const crBefore = sg.save.crystals;
  sg.index = sg.order.length;
  sg.mobs.clear();
  sg.coins.clear();
  sg.shots.clear();
  sg.tick(1 / 60);
  const expectedClear = W.crystalBase + Math.floor(7 / W.crystalInterval) + 2;
  expect(sg.save.crystals - crBefore).toBe(expectedClear);

  // storm: HP * 1.12, pulse burst cooldown * 0.7
  const st = new Game(fresh());
  st.start();
  st.wave = 7;
  st.waveMod = "storm";
  const stm = st.enemy("tank");
  expect(stm.max).toBe(Math.round(baseMob.max * 1.12));
  st.pulse();
  expect(st.burst).toBeCloseTo(12 * 0.7, 3);

  // golden: gold * 1.4, attack * 1.15
  base.waveMod = "golden";
  const gm = base.enemy("tank");
  expect(gm.gold).toBe(Math.round(baseMob.gold * 1.4));
  expect(gm.attack).toBeGreaterThan(baseMob.attack);
  expect(Math.abs(gm.attack - baseMob.attack * 1.15)).toBeLessThanOrEqual(1);
});
it("v5 Fever Mode, Treasure Goblin, Compound Interest, and damageBy telemetry", () => {
  // Kill streak & Fever Mode + Altın Ateşi (38+39)
  const g = new Game(fresh());
  g.start();
  g.spawn = 100;
  g.fire = 10;
  g.cards.add(38);
  g.cards.add(39);
  const baseDmg = g.damage;
  const baseRate = g.rate;
  g.feverCharge = 99.5;
  g.burst = 10;
  g.link.cooldown = 10;
  const mob = g.enemy("swarm");
  Object.assign(mob, { x: 100, y: 0, hp: 10, max: 10 });
  g.hit(mob, 50);
  expect(g.fever).toBe(8); // 6s base + 2s Card 39
  expect(g.report.fevers).toBe(1);
  expect(g.damage).toBeCloseTo(baseDmg * 1.35, 3);
  expect(g.rate).toBeCloseTo(baseRate * 1.55, 3);
  const b0 = g.burst;
  const c0 = g.link.cooldown;
  g.tick(1);
  expect(g.burst).toBeCloseTo(b0 - 2, 2); // 2x recharge during Fever
  expect(g.link.cooldown).toBeCloseTo(c0 - 2, 2);
  // Altın Ateşi kill bonus during Fever (+3 gold, +1 barrier)
  const goldBefore = g.gold;
  const barBefore = g.barrier;
  const m2 = g.enemy("swarm");
  Object.assign(m2, { x: 300, y: 0, hp: 10, max: 10 });
  g.hit(m2, 50);
  expect(g.gold).toBe(goldBefore + 3);
  expect(g.barrier).toBe(barBefore + 1);

  // Golden Treasure Goblin flee & jackpot kill
  const tr = new Game(fresh());
  tr.start();
  tr.spawn = 100;
  tr.fire = 10;
  const gob = tr.enemy("treasure");
  expect(gob.fleeTimer).toBe(9.0);
  expect(Math.hypot(gob.x, gob.y)).toBeCloseTo(238, 0);
  tr.tick(9.1);
  expect(gob.live).toBe(false);

  const tr2 = new Game(fresh());
  tr2.start();
  tr2.wave = 5;
  tr2.burst = 10;
  const cr0 = tr2.save.crystals;
  const gob2 = tr2.enemy("treasure");
  Object.assign(gob2, { x: 200, y: 0, hp: 20, max: 52 });
  let jackpotCount = 0;
  tr2.signal = (sig) => { if (sig === "jackpot") jackpotCount++; };
  tr2.hit(gob2, 100);
  expect(jackpotCount).toBe(1);
  expect(tr2.report.jackpots).toBe(1);
  expect(tr2.burst).toBe(0);
  expect(tr2.save.crystals - cr0).toBe(8);
  expect(tr2.coins.active.reduce((a, c) => a + c.gold, 0)).toBe(65 + 5 * 14);

  // Compound Interest (10%, capped at 60 + wave * 10)
  const ci = new Game(fresh());
  ci.start();
  ci.wave = 4;
  ci.gold = 5000;
  ci.index = ci.order.length;
  ci.mobs.clear();
  ci.coins.clear();
  ci.shots.clear();
  ci.tick(1 / 60);
  expect(ci.lastInterest).toBe(60 + 4 * 10);
  expect(ci.report.interest).toBe(100);

  // Threat telemetry (damageBy)
  const th = new Game(fresh());
  th.start();
  th.hurt(15, "tank");
  th.hurt(25, "tank");
  th.hurt(10, "ranged");
  expect(th.report.damageBy["tank"]).toBe(40);
  expect(th.report.damageBy["ranged"]).toBe(10);
});
it("v6 systems: Heat 1-5, break freeze, fever death-gold, freezeResist, Grid re-entrancy, boss pool, skip/ban, previewReward", () => {
  // EVOLUTION_WAVES
  expect(EVOLUTION_WAVES).toEqual([4, 9, 15]);

  // Grid.query re-entrancy: nested query does not overwrite outer result
  const gGrid = new Game(fresh());
  gGrid.start();
  const ga = gGrid.enemy("swarm");
  const gb = gGrid.enemy("swarm");
  Object.assign(ga, { x: 100, y: 0 });
  Object.assign(gb, { x: -100, y: 0 });
  gGrid.grid.rebuild(gGrid.mobs.active);
  const outer = gGrid.grid.query(100, 0, 50);
  const inner = gGrid.grid.query(-100, 0, 50);
  expect(outer).not.toBe(inner);
  expect(outer).toContain(ga);
  expect(inner).toContain(gb);

  // break phase freezes streakTimer, fever, resonanceBuff while cooldowns still tick
  const gBr = new Game(fresh());
  gBr.start();
  gBr.phase = "break";
  gBr.delay = 3;
  gBr.streak = 5;
  gBr.streakTimer = 2.0;
  gBr.fever = 4.0;
  gBr.resonanceBuff = 3.0;
  gBr.burst = 5.0;
  gBr.link.cooldown = 5.0;
  gBr.tick(1.0);
  expect(gBr.streakTimer).toBe(2.0);
  expect(gBr.fever).toBe(4.0);
  expect(gBr.resonanceBuff).toBe(3.0);
  expect(gBr.burst).toBeCloseTo(4.0, 2);
  expect(gBr.link.cooldown).toBeCloseTo(4.0, 2);

  // Fever 2x gold applies at death time (even on enemy spawned before Fever)
  const gFev = new Game(fresh());
  gFev.start();
  const preMob = gFev.enemy("tank");
  const baseGold = preMob.gold;
  gFev.fever = 5.0;
  gFev.hit(preMob, 9999);
  expect(gFev.coins.active.reduce((a, c) => a + c.gold, 0)).toBe(baseGold * 2);

  // Kara delik (Card 26) & Kutsal Üçgen (30+32) respect boss freezeResist
  const gFr = new Game(fresh());
  gFr.start();
  gFr.spawn = 100;
  gFr.fire = 10;
  gFr.cards.add(26);
  const bossFr = gFr.enemy("boss");
  Object.assign(bossFr, { x: 150, y: 0, hp: 50000, max: 50000, armor: 0, special: 99 });
  gFr.nova = 0.01;
  gFr.tick(0.02);
  expect(bossFr.freeze).toBeGreaterThan(0);
  expect(bossFr.freezeResist).toBeGreaterThan(5.4);
  bossFr.freeze = 0;
  gFr.cards.add(30);
  gFr.cards.add(32);
  connect(gFr, 0);
  gFr.link.cooldown = 0;
  connect(gFr, 1);
  gFr.link.cooldown = 0;
  connect(gFr, 2);
  expect(bossFr.freeze).toBe(0); // resisted

  // Heat 2+ early waveMod from W3; Heat 4+ cost * 1.15 & halved interest cap; Heat 5 extra enemies
  const h2 = new Game(fresh());
  h2.heat = 2;
  h2.start();
  h2.wave = 2;
  h2.phase = "battle";
  h2.next(); // wave 3
  expect(["haste", "armored", "surge", "storm", "golden"]).toContain(h2.waveMod);

  const h0 = new Game(fresh());
  h0.start();
  const h4 = new Game(fresh());
  h4.heat = 4;
  h4.start();
  expect(h4.price(0)).toBe(Math.ceil(h0.price(0) * 1.2));
  h4.wave = 4;
  h4.gold = 5000;
  h4.index = h4.order.length;
  h4.mobs.clear();
  h4.coins.clear();
  h4.shots.clear();
  h4.tick(1 / 60);
  expect(h4.lastInterest).toBe(Math.floor((60 + 4 * 10) * 0.5));

  const h5 = new Game(fresh());
  h5.heat = 5;
  h5.start();
  h5.wave = 5;
  h5.next(); // wave 6 -> +20% extra enemies
  expect(h5.order.length).toBeGreaterThan(plan(6).length);

  // 10-boss pool deterministic selection
  const b1 = new Game(fresh());
  b1.start();
  expect(b1.bossOrder.length).toBe(4);
  expect([0, 1, 2]).toContain(b1.bossOrder[0]);
  expect([3, 4, 6]).toContain(b1.bossOrder[1]);
  expect([5, 7, 8]).toContain(b1.bossOrder[2]);
  expect(b1.bossOrder[3]).toBe(9);

  // previewReward & reward return actual crystals (0 in practice, +25%/heat)
  const rp = new Game(fresh());
  rp.mode = 5;
  rp.start();
  expect(rp.previewReward(10)).toBe(0);
  expect(rp.reward(10)).toBe(0);
  const rh = new Game(fresh());
  rh.heat = 2;
  rh.start();
  expect(rh.previewReward(8)).toBe(Math.round(8 * 1.5));
  expect(rh.reward(8)).toBe(Math.round(8 * 1.5));

  // skipDraft & banCard + draft(..., banned)
  const gd = new Game(fresh());
  gd.start();
  gd.wave = 4;
  gd.offers = [0, 1, 2];
  const goldBefore = gd.gold;
  const skipped = gd.skipDraft();
  expect(skipped).toBe(80 + 4 * 12);
  expect(gd.gold).toBe(goldBefore + skipped);
  expect(gd.offers.length).toBe(0);

  gd.offers = [5, 6, 7];
  expect(gd.banCard(5)).toBe(true);
  expect(gd.banned).toContain(5);
  expect(gd.bansLeft).toBe(0);
  expect(gd.banCard(6)).toBe(false);
  const pool = draft(new Set(), Math.random, new Set([5]));
  expect(pool).not.toContain(5);
});
it("run simulations", () => {
  for (const l of [-1, 0, 3, 5, 8]) {
    const s = fresh();
    s.levels.fill(Math.max(l, 0));
    const g = new Game(s);
    let state = 712;
    g.drawRandom = () => (state = (state * 16807) % 2147483647) / 2147483647;
    g.start();
    for (let i = 0; i < 60 * 1200 && g.life && g.phase !== "won"; i++) {
      if (i % 24 === 0 && l >= 0) {
        const sorted = U.map((u, k) => [
          k,
          g.levels[k] >= u.max
            ? Infinity
            : cost(u, g.levels[k]) / [1, 1, 0.18, 0.32, 2.8, 2.5][k],
        ]).sort((a, b) => a[1] - b[1]);
        if (!g.buy(sorted[0][0]) && g.canOvercharge) g.buyOvercharge();
        if (g.mobs.active.length > 5) g.pulse();
      }
      if (g.offers.length) g.pick(g.offers[0]);
      g.tick(1 / 60);
    }
    console.log("run", l, g.phase, "W" + g.wave, Math.round(g.clock) + "s", g.kills + "k", g.earned + "cr", "fev:" + g.report.fevers, "jp:" + g.report.jackpots, "int:" + g.report.interest, "oc:" + g.overchargeLevel);
    expect(["won", "lost"]).toContain(g.phase);
    if (l === -1) expect(g.phase).toBe("lost");
    if (l === 0) expect(g.wave).toBeGreaterThanOrEqual(14);
    if (l >= 3) {
      expect(g.phase).toBe("won");
      expect(g.report.bosses).toBe(4);
    }
  }
}, 20000);
it("pool reuse and independent run", () => {
  const g = new Game(fresh());
  g.start();
  const b = g.enemy("tank");
  g.hit(b, 1000);
  g.mobs.sweep();
  expect(g.enemy("swarm")).toBe(b);
  g.save.crystals = 10;
  g.gold = 90;
  g.start();
  expect(g.gold).toBe(0);
  expect(g.save.crystals).toBe(10);
});
