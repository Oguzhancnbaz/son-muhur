import { it, expect } from "vitest";
import { Game, fresh, hpFor } from "../src/core/game";
import { pack, resume } from "../src/core/checkpoint";
import { applyIncursion, incursionAt } from "../src/core/incursions";
import { getActiveBossMeta } from "../src/core/campaign";
import { getV9Archetype } from "../src/data/v9Enemies";
import { REALMS } from "../src/data/realms";
import { SEAL, SEAL_MAX, SEALS, sealDraft } from "../src/core/seals";
import { validateCheckpoint } from "../src/core/saveManager";
import { EVOLUTION_WAVES, plan } from "../src/core/game";
it("supports a slower clock", () => {
  const g = new Game(fresh());
  g.setSpeed(0.75);
  expect(g.gameSpeed).toBe(0.75);
});
it("extends both weapon tracks only in endless mode", () => {
  const g = new Game(fresh());
  g.start();
  g.gold = 50000;
  g.levels[0] = 24;
  g.levels[1] = 20;
  expect(g.buy(0)).toBe(false);
  expect(g.buy(1)).toBe(false);
  g.mode = 1;
  const d = g.damage,
    r = g.rate;
  expect(g.price(0)).toBeLessThan(1000);
  expect(g.buy(0)).toBe(true);
  expect(g.buy(1)).toBe(true);
  expect(g.damage).toBeGreaterThan(d);
  expect(g.rate).toBeGreaterThan(r);
});
it("hires, moves, fires, persists, and resets both allies", () => {
  const g = new Game(fresh());
  g.start();
  g.gold = 0;
  expect(g.hire(0)).toBe(false);
  g.gold = 240;
  expect(g.hire(0)).toBe(true);
  expect(g.hire(1)).toBe(true);
  expect(g.gold).toBe(0);
  const positions = g.allies.map((a) => a.x);
  const e = g.enemy("swarm");
  e.x = 0;
  e.y = 100;
  e.hp = 1e6;
  for (let i = 0; i < 15; i++) g.tick(1 / 60);
  for (const a of g.allies) {
    expect(a.x).not.toBe(positions[a.kind]);
    expect(a.cooldown).toBeGreaterThan(0);
  }
  const next = new Game(fresh());
  expect(resume(next, pack(g))).toBeTruthy();
  expect(next.allies).toEqual(g.allies);
  next.start();
  expect(next.allies).toEqual([]);
});
it("damages a cluster with a tank while the tower is idle", () => {
  const g = new Game(fresh());
  g.start();
  g.gold = 175;
  g.fire = 10;
  g.hire(1);
  const targets = [g.enemy("swarm"), g.enemy("swarm")];
  targets.forEach((b, i) => {
    b.x = -160;
    b.y = i * 32;
    b.hp = b.max = 500;
    b.speed = 0;
  });
  for (let i = 0; i < 25; i++) g.tick(1 / 60);
  expect(targets[0].hp).toBeLessThan(500);
  expect(targets[1].hp).toBeLessThan(500);
});
it("converts extra endless fire levels into damage after 40", () => {
  const g = new Game(fresh());
  g.mode = 1;
  g.start();
  g.gold = 50000;
  g.levels[1] = 40;
  const damage = g.damage,
    rate = g.rate;
  expect(g.buy(1)).toBe(true);
  expect(g.rate).toBe(rate);
  expect(g.damage).toBeGreaterThan(damage);
});
const spawnAt = (mode: number, wave: number) => {
  const g = new Game(fresh());
  g.start();
  g.mode = mode;
  g.wave = wave;
  g.waveMod = "";
  return { g, b: g.enemy("tank") };
};
it("scales enemies with unlimited weapons only in endless mode", () => {
  const early = spawnAt(1, 20),
    late = spawnAt(1, 56);
  expect(early.b.max).toBe(hpFor("tank", 20));
  expect(late.b.max / hpFor("tank", 56)).toBeCloseTo(1.07 ** 30, 2);
  for (const mode of [0, 4, 5]) {
    const other = spawnAt(mode, 56);
    expect(other.b.max).toBe(hpFor("tank", 56));
    expect(other.b.attack).toBeGreaterThan(late.b.attack);
    expect(spawnAt(mode, 20).b.attack).toBe(early.b.attack);
  }
  // Günlük düz bir çarpan taşır, dalgayla büyümez.
  for (const wave of [5, 12, 56])
    expect(spawnAt(3, wave).b.max / hpFor("tank", wave)).toBeCloseTo(1.25, 1);
  expect(late.b.attack).toBeGreaterThan(early.b.attack);
});
it("keeps endless scaling finite and rising in very long runs", () => {
  let hp = 0,
    attack = 0;
  for (const wave of [20, 30, 50, 100, 200]) {
    const { b } = spawnAt(1, wave);
    expect(b.max).toBeGreaterThan(hp);
    expect(b.attack).toBeGreaterThan(attack);
    hp = b.max;
    attack = b.attack;
  }
  const { b } = spawnAt(1, 1000);
  expect(Number.isFinite(b.max) && Number.isFinite(b.attack)).toBe(true);
});
it("keeps a grid result intact through long hit chains", () => {
  const g = new Game(fresh());
  g.start();
  const a = g.enemy("swarm"),
    b = g.enemy("swarm");
  Object.assign(a, { x: 100, y: 0 });
  Object.assign(b, { x: -100, y: 0 });
  g.grid.rebuild(g.mobs.active);
  const outer = g.grid.query(100, 0, 50);
  for (let i = 0; i < 20; i++) g.grid.query(-100, 0, 50);
  expect(outer).toEqual([a]);
});
it("sends a different realm every ten endless waves, and only there", () => {
  for (const mode of [0, 2, 3, 4, 5, 6]) expect(incursionAt(mode, 40)).toBeNull();
  expect(incursionAt(1, 20)).toBeNull();
  REALMS.forEach((realm, i) => {
    expect(incursionAt(1, 21 + i * 10)?.realm.id).toBe(realm.id);
    expect(incursionAt(1, 30 + i * 10)).toMatchObject({ step: 10 });
  });
  expect(incursionAt(1, 91)?.realm.id).toBe("r1");
  for (let wave = 21; wave <= 100; wave++) {
    const order = plan(wave),
      size = order.length,
      inc = incursionAt(1, wave)!;
    const kinds = applyIncursion(order, inc);
    expect([order.length, kinds.length]).toEqual([size, size]);
    kinds.forEach((id, i) => {
      if (!id) return;
      if (order[i] === "boss") expect(id).toBe(inc.realm.bossId);
      else expect(getV9Archetype(id)?.baseKind).toBe(order[i]);
    });
    expect(kinds.includes(inc.realm.bossId)).toBe(wave % 10 === 0);
    expect(kinds.includes(inc.realm.eliteGuardianId)).toBe([3, 7].includes(wave % 10));
  }
});
it("plays a realm boss wave in endless and restores it from a save", () => {
  const g = new Game(fresh());
  g.mode = 1;
  g.start();
  const seen: string[] = [];
  g.onEvent((e) => { if (e.type === "incursionStarted") seen.push(e.realmId); });
  g.wave = 39;
  g.offers = [];
  g.next();
  expect(g.wave).toBe(40);
  expect(seen).toEqual(["r2"]);
  expect(g.activeBiome).toBe("grove");
  g.life = g.max = 1e9;
  const next = new Game(fresh());
  expect(resume(next, JSON.parse(JSON.stringify(pack(g))))).toBeTruthy();
  for (const run of [g, next]) {
    const types = new Set<string>();
    for (let i = 0; i < 60 * 14 && !run.boss; i++) {
      run.tick(1 / 60);
      for (const b of run.mobs.active) if (b.live && b.archetype) types.add(b.archetype);
    }
    expect(types.size).toBeGreaterThan(1);
    expect(run.boss?.v9BossId).toBe("rb_grove");
    expect(getActiveBossMeta(run, run.boss).id).toBe("rb_grove");
  }
  g.start();
  expect(g.activeBiome).toBe("");
});
it("keeps special enemies aligned when a treasure goblin joins the wave", () => {
  const g = new Game(fresh());
  g.mode = 1;
  g.start();
  g.wave = 21;
  g.rand = () => 0.1;
  g.lastTreasureWave = -10;
  g.next();
  const { order, stageOrderArchetypes: ids } = g as unknown as {
    order: string[];
    stageOrderArchetypes: string[];
  };
  expect(order).toContain("treasure");
  ids.forEach((id, i) => {
    if (id) expect(getV9Archetype(id)?.baseKind).toBe(order[i]);
  });
});
it("survives a stored save: every field keeps its type and a boss can die", () => {
  for (const mode of [0, 1, 2, 4]) {
    const g = new Game(fresh());
    g.mode = mode;
    g.start();
    g.wave = 39;
    g.offers = [];
    g.next();
    g.life = g.max = 1e9;
    for (let i = 0; i < 60 * 14 && !g.boss; i++) g.tick(1 / 60);
    const next = new Game(fresh());
    expect(resume(next, JSON.parse(JSON.stringify(pack(g))))).toBeTruthy();
    const type = (v: unknown) => (v === null ? "null" : Object.prototype.toString.call(v));
    for (const [key, value] of Object.entries(g))
      expect([key, type((next as any)[key])]).toEqual([key, type(value)]);
    const boss = next.boss!,
      before = next.report.bosses;
    boss.armor = 0;
    next.hit(boss, 1e12, false, true);
    expect(boss.live).toBe(false);
    expect(next.report.bosses).toBe(before + 1);
    expect(() => next.start()).not.toThrow();
  }
});
const endless = (wave: number, mode = 1) => {
  const g = new Game(fresh());
  g.mode = mode;
  g.start();
  g.wave = wave;
  return g;
};
const clearWave = (g: Game) => {
  g.phase = "battle";
  g.life = g.max;
  g.order = [];
  g.index = 0;
  g.mobs.clear();
  g.coins.clear();
  g.shots.clear();
  g.tick(1 / 60);
};
it("offers the beaten realm's seal after its boss, only in endless", () => {
  for (const [wave, id] of [[30, "r1"], [40, "r2"], [100, "r1"]] as const) {
    const g = endless(wave);
    clearWave(g);
    expect(g.sealOffers[0]).toBe(id);
    expect(new Set(g.sealOffers).size).toBe(3);
    g.offers = [];
    g.next();
    expect(g.wave).toBe(wave);
    expect(g.pickSeal("r9" as never)).toBe(false);
    expect(g.pickSeal(id)).toBe(true);
    expect(g.sealLevel(id)).toBe(1);
    g.next();
    expect(g.wave).toBe(wave + 1);
  }
  for (const [wave, mode] of [[20, 1], [32, 1], [35, 1], [30, 5]] as const) {
    const g = endless(wave, mode);
    clearWave(g);
    expect(g.sealOffers).toEqual([]);
  }
});
it("applies each seal's gain and cost", () => {
  const g = endless(50),
    take = (id: (typeof SEALS)[number]["id"]) => {
      g.sealOffers = [id];
      expect(g.pickSeal(id)).toBe(true);
    };
  const damage = g.damage;
  let rate = g.rate;
  take("r1");
  expect(g.damage / damage).toBeCloseTo(1 + SEAL.damage);
  expect(g.rate / rate).toBeCloseTo(1 - SEAL.damageRateCost);
  rate = g.rate;
  g.max = 10000;
  const barrier = g.maxBarrier;
  take("r5");
  expect(g.rate / rate).toBeCloseTo(1 + SEAL.rate);
  expect(g.maxBarrier / barrier).toBeCloseTo(1 - SEAL.rateBarrierCost, 2);
  g.life = 5000;
  take("r7");
  const grown = Math.round(10000 * (1 + SEAL.life));
  expect([g.max, g.life]).toEqual([grown, grown - 5000]);
  g.life = g.max;
  take("r4");
  const cut = Math.round(grown * (1 - SEAL.critLifeCost));
  expect([g.max, g.life]).toEqual([cut, cut]);
  g.rand = () => 0.5;
  const speed = g.enemy("tank").speed;
  take("r3");
  expect(g.enemy("tank").speed / speed).toBeCloseTo(1 - SEAL.slow);
  const dealt = (kind: "boss" | "tank") => {
    const b = g.enemy(kind);
    b.armor = 0;
    b.hp = b.max = 1e9;
    g.hit(b, 1000);
    return 1e9 - b.hp;
  };
  const boss = dealt("boss"),
    tank = dealt("tank");
  take("r6");
  expect(dealt("boss") / boss).toBeCloseTo(1 + SEAL.boss, 2);
  expect(dealt("tank")).toBeCloseTo(tank);
});
it("replaces the empty deck with seals and sells extra ones", () => {
  const g = endless(76);
  for (let i = 0; i < 38; i++) g.cards.add(i);
  clearWave(g);
  expect(g.offers).toEqual([]);
  expect(g.sealOffers.length).toBe(3);
  g.pickSeal(g.sealOffers[0]);
  expect(g.canGamble).toBe(true);
  const cost = g.sealCost();
  g.gold = cost - 1;
  expect(g.buyGamble()).toBe(false);
  g.gold = cost;
  expect(g.buyGamble()).toBe(true);
  expect([g.gold, g.sealsBought, g.sealOffers.length]).toEqual([0, 1, 3]);
  expect(g.sealCost()).toBeGreaterThan(cost);
  g.pickSeal(g.sealOffers[0]);
  for (const s of SEALS) g.seals[s.id] = SEAL_MAX;
  expect(g.canGamble).toBe(false);
  expect(sealDraft(g.seals, () => 0.99, "r1")).toEqual([]);
  g.start();
  expect([g.seals, g.sealOffers, g.sealsBought]).toEqual([{}, [], 0]);
});
it("keeps seals and an open choice in the save, and rejects broken ones", () => {
  const g = endless(30);
  g.seals = { r3: 2 };
  clearWave(g);
  g.sealsBought = 4;
  const raw = JSON.parse(JSON.stringify(pack(g)));
  expect(validateCheckpoint(raw)).toBeTruthy();
  const next = new Game(fresh());
  expect(resume(next, raw)).toBeTruthy();
  expect([next.seals, next.sealOffers, next.sealsBought]).toEqual([{ r3: 2 }, g.sealOffers, 4]);
  const old = structuredClone(raw);
  for (const k of ["seals", "sealOffers", "sealsBought"]) delete old.fields[k];
  expect(validateCheckpoint(old)).toBeTruthy();
  expect(resume(next, old)).toBeTruthy();
  expect([next.seals, next.sealOffers, next.sealsBought]).toEqual([{}, [], 0]);
  for (const bad of [{ seals: { r3: 99 } }, { seals: [] }, { seals: { x: 1 } }, { sealOffers: ["zz"] }]) {
    const broken = structuredClone(raw);
    Object.assign(broken.fields, bad);
    expect(validateCheckpoint(broken)).toBeNull();
  }
});
it("grows the tower at each evolution, outside the campaign", () => {
  for (const mode of [0, 1, 4]) {
    const g = endless(1, mode),
      base = g.max,
      seen: number[] = [];
    for (let wave = 1; wave < 20; wave++) {
      g.offers = [];
      g.phase = "battle";
      const before = g.max;
      g.next();
      if (g.max !== before) seen.push(g.wave);
    }
    expect(seen).toEqual([...EVOLUTION_WAVES]);
    expect(g.max).toBe(base + 3 * g.evolutionLife);
    g.start();
    expect(g.max).toBe(base);
  }
  const map = new Game(fresh());
  expect(map.startStage("r1_s01")).toBe(true);
  expect(map.evolutionLife).toBe(0);
});
it("never lets one full boss volley fell a healthy tower at wave 15", () => {
  const volley = (mode: number) => {
    const g = endless(15, mode);
    g.mobs.clear();
    const boss = g.enemy("boss");
    Object.assign(boss, { x: 100, y: 0, timer: 0, special: 1e9, slow: 0 });
    g.shots.clear();
    g.tick(1 / 60);
    const shots = g.shots.active.filter((s) => s.live && !s.friendly);
    return { attack: boss.attack, total: shots.reduce((a, s) => a + s.attack, 0), shots: shots.length };
  };
  const v = volley(0);
  expect(v.shots).toBe(3);
  expect(v.total).toBeLessThan(v.attack * 1.85);
  const g = endless(1, 0);
  expect(v.total).toBeLessThan(g.max + 3 * g.evolutionLife);
});
