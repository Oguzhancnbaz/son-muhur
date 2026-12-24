import { describe, it, expect } from "vitest";
import { Game, fresh, U } from "../src/core/game";
import { getStage } from "../src/data/stages";
import { evaluateStageStars } from "../src/core/campaign";
import { getV9Boss } from "../src/data/v9Enemies";
import { pack, resume, importSaveString } from "../src/core/checkpoint";
import { tryOpenRouteOffer } from "../src/core/routes";
import type { V7Event } from "../src/core/events";

// Helper: start a stage with optional owned+equipped relics
function startWithRelics(stageId: string, relicIds: string[], seed = 4242) {
  const s = fresh();
  s.campaign.unlockedStages = [...new Set(["r1_s01", "r3_s01", "r5_s01", stageId])];
  s.campaign.ownedRelics = [...relicIds];
  s.campaign.equippedRelics = [...relicIds];
  const g = new Game(s);
  g.startStage(stageId, seed);
  return g;
}

describe("V9.1 P1 — gold_limit (9 bölüm)", () => {
  const GOLD_LIMIT_STAGES: [string, number][] = [
    ["r1_s07", 450],
    ["r2_s09", 700],
    ["r3_s07", 900],
    ["r4_s04", 1100],
    ["r5_s06", 1350],
    ["r6_s07", 1600],
    ["r7_s07", 2000],
    ["r1_x01", 750],
    ["r3_x02", 1150],
  ];

  for (const [stageId, target] of GOLD_LIMIT_STAGES) {
    it(`${stageId} (hedef ${target}): target-1 fail, target pass, target+1 pass`, () => {
      const stage = getStage(stageId)!;
      const starIdx = stage.stars.findIndex((s) => s.kind === "gold_limit");
      expect(starIdx).toBeGreaterThanOrEqual(0);
      expect(stage.stars[starIdx].target).toBe(target);

      const g = new Game(fresh());
      g.startStage(stageId, 100);
      g.phase = "won";

      // target - 1 -> FAIL
      g.report.gold = target - 1;
      g.stageGoldSpent = 0;
      expect(evaluateStageStars(g, stage)[starIdx]).toBe(false);

      // target -> PASS
      g.report.gold = target;
      g.stageGoldSpent = 0;
      expect(evaluateStageStars(g, stage)[starIdx]).toBe(true);

      // target + 1 -> PASS
      g.report.gold = target + 1;
      g.stageGoldSpent = 0;
      expect(evaluateStageStars(g, stage)[starIdx]).toBe(true);
    });
  }

  it("r1_s07: 0 earned / 0 spent must FAIL; 1600 earned / 600 spent must PASS; starting gold excluded", () => {
    const stage = getStage("r1_s07")!;
    const starIdx = stage.stars.findIndex((s) => s.kind === "gold_limit");

    // Equip guild_ledger (+50 startGold) — must NOT count toward earned gold
    const g = startWithRelics("r1_s07", ["guild_ledger"], 101);
    g.phase = "won";
    expect(g.gold).toBe(50);
    expect(g.report.gold).toBe(0);
    g.stageGoldSpent = 0;
    expect(evaluateStageStars(g, stage)[starIdx]).toBe(false);

    // 1600 earned and 600 spent (> 450) -> MUST PASS
    g.report.gold = 1600;
    g.stageGoldSpent = 600;
    expect(evaluateStageStars(g, stage)[starIdx]).toBe(true);
  });
});

describe("V9.1 P1 — Ancient Relics Real Gameplay Effects", () => {
  it("guild_ledger grants +50 startGold AND 10% discount on price(0..2) matching buy() deduction", () => {
    const base = startWithRelics("r1_s01", [], 100);
    const led = startWithRelics("r1_s01", ["guild_ledger"], 100);

    expect(led.gold).toBe(base.gold + 50);
    for (const i of [0, 1, 2]) {
      expect(led.price(i)).toBeLessThan(base.price(i));
      expect(led.price(i)).toBe(Math.ceil(U[i].cost * 0.9));
    }

    const before = led.gold;
    const expectedPrice = led.price(0);
    expect(led.buy(0)).toBe(true);
    expect(before - led.gold).toBe(expectedPrice);
  });

  it("critMult & bossDmgPct (glacier_lance) visibly increase boss crit damage", () => {
    const base = startWithRelics("r1_s10", [], 200);
    const rel = startWithRelics("r1_s10", ["glacier_lance"], 200);
    base.spawn = 100;
    rel.spawn = 100;
    base.fire = 10;
    rel.fire = 10;

    const b0 = base.enemy("boss");
    const b1 = rel.enemy("boss");
    Object.assign(b0, { hp: 50000, max: 50000, armor: 0, special: 99 });
    Object.assign(b1, { hp: 50000, max: 50000, armor: 0, special: 99 });

    base.hit(b0, 100, true);
    rel.hit(b1, 100, true);
    const d0 = 50000 - b0.hp;
    const d1 = 50000 - b1.hp;
    expect(d1).toBeGreaterThan(d0);
  });

  it("waveHealPct (emerald_root) increases wave-end heal", () => {
    const base = startWithRelics("r1_s01", [], 300);
    const rel = startWithRelics("r1_s01", ["emerald_root"], 300);
    for (const g of [base, rel]) {
      g.life = 10;
      g.index = g.order.length;
      g.mobs.clear();
      g.coins.clear();
      g.shots.clear();
      g.tick(1 / 60);
    }
    expect(rel.life).toBeGreaterThan(base.life);
  });

  it("goldPct (merchant_seal) increases enemy gold drop", () => {
    const base = startWithRelics("r1_s01", [], 400);
    const rel = startWithRelics("r1_s01", ["merchant_seal"], 400);
    const m0 = base.enemy("tank");
    const m1 = rel.enemy("tank");
    expect(m1.gold).toBeGreaterThan(m0.gold);
  });

  it("dotPct (viper_fang) increases burn/poison DoT tick damage", () => {
    const base = startWithRelics("r1_s01", [], 500);
    const rel = startWithRelics("r1_s01", ["viper_fang"], 500);
    for (const g of [base, rel]) {
      g.element = 0; // Fire
      g.spawn = 100;
      g.fire = 10;
    }
    const m0 = base.enemy("tank");
    const m1 = rel.enemy("tank");
    Object.assign(m0, { x: 250, y: 0, hp: 2000, max: 2000 });
    Object.assign(m1, { x: 250, y: 0, hp: 2000, max: 2000 });
    base.hit(m0, 10);
    rel.hit(m1, 10);
    base.tick(0.55);
    rel.tick(0.55);
    expect(2000 - 10 - m1.hp).toBeGreaterThan(2000 - 10 - m0.hp);
  });

  it("feverGainPct (fever_conduit) increases feverCharge gained per kill", () => {
    const base = startWithRelics("r1_s01", [], 600);
    const rel = startWithRelics("r1_s01", ["fever_conduit"], 600);
    const m0 = base.enemy("swarm");
    const m1 = rel.enemy("swarm");
    base.hit(m0, 999);
    rel.hit(m1, 999);
    expect(rel.feverCharge).toBeGreaterThan(base.feverCharge);
  });
});

describe("V9.1 P1 — 8 Unwired Modifier Fields (Same-Seed Effect Checks)", () => {
  function runWithMod(modId: string, seed = 777, seconds = 18) {
    const g = new Game(fresh());
    g.startStage("r1_s03", seed);
    g.activeModifiers = modId ? [modId as any] : [];
    // Refresh modifier aggregate if helper exists by re-starting on stage with mod or simulating waves
    return g;
  }

  it("eliteBonus (double_elite) spawns more elites", () => {
    const a = runWithMod("", 701);
    const b = runWithMod("double_elite", 701);
    a.wave = 5;
    b.wave = 5;
    let ea = 0, eb = 0;
    for (let i = 0; i < 60; i++) {
      if (a.enemy("tank", false, true).affixes.length) ea++;
      if (b.enemy("tank", false, true).affixes.length) eb++;
    }
    expect(eb).toBeGreaterThan(ea);
  });

  it("reflectPct (mirror_foes) reflects damage to tower without infinite recursion", () => {
    const a = runWithMod("", 702);
    const b = runWithMod("mirror_foes", 702);
    for (const g of [a, b]) {
      const m = g.enemy("tank");
      Object.assign(m, { hp: 5000, max: 5000 });
      g.hit(m, 400);
    }
    expect(b.report.taken).toBeGreaterThan(a.report.taken);
    expect(Number.isFinite(b.life)).toBe(true);
  });

  it("silencePulse (silent_shrines) periodically silences tower/shrines", () => {
    const g = runWithMod("silent_shrines", 703);
    let sawSilence = false;
    for (let i = 0; i < 60 * 25; i++) {
      g.tick(1 / 60);
      if (g.silence > 0) {
        sawSilence = true;
        break;
      }
    }
    expect(sawSilence).toBe(true);
  });

  it("portalWaves (chaotic_portals) spawns extra portal enemies", () => {
    const a = runWithMod("", 704);
    const b = runWithMod("chaotic_portals", 704);
    a.spawn = 999;
    b.spawn = 999;
    for (let i = 0; i < 60 * 20; i++) {
      a.tick(1 / 60);
      b.tick(1 / 60);
    }
    expect(b.mobs.active.length).toBeGreaterThan(a.mobs.active.length);
  });

  it("healingZone (sacred_grounds) periodically heals tower", () => {
    const a = runWithMod("", 705);
    const b = runWithMod("sacred_grounds", 705);
    a.life = 50;
    b.life = 50;
    a.spawn = 999;
    b.spawn = 999;
    for (let i = 0; i < 60 * 15; i++) {
      a.tick(1 / 60);
      b.tick(1 / 60);
    }
    expect(b.life).toBeGreaterThan(a.life);
  });

  it("heatBuildup (ember_heat) escalates enemy strength over time", () => {
    const a = runWithMod("", 706);
    const b = runWithMod("ember_heat", 706);
    for (const g of [a, b]) {
      g.spawn = 999;
      for (let i = 0; i < 60 * 25; i++) g.tick(1 / 60);
    }
    const ma = a.enemy("tank");
    const mb = b.enemy("tank");
    expect(mb.attack > ma.attack || mb.max > ma.max || mb.speed > ma.speed).toBe(true);
  });

  it("dotMult (toxic_spores) boosts DoT tick damage", () => {
    const a = runWithMod("", 707);
    const b = runWithMod("toxic_spores", 707);
    for (const g of [a, b]) {
      g.element = 0;
      g.spawn = 999;
      g.fire = 99;
    }
    const m0 = a.enemy("tank");
    const m1 = b.enemy("tank");
    Object.assign(m0, { x: 250, y: 0, hp: 2000, max: 2000 });
    Object.assign(m1, { x: 250, y: 0, hp: 2000, max: 2000 });
    a.hit(m0, 10);
    b.hit(m1, 10);
    a.tick(0.55);
    b.tick(0.55);
    expect(2000 - 10 - m1.hp).toBeGreaterThan(2000 - 10 - m0.hp);
  });

  it("periodicHazard (volcanic_eruption) periodically damages tower", () => {
    const g = runWithMod("volcanic_eruption", 708);
    g.spawn = 999;
    for (let i = 0; i < 60 * 20; i++) g.tick(1 / 60);
    expect(g.report.taken).toBeGreaterThan(0);
  });
});

describe("V9.1 P1 — Boss Identity (v9BossId)", () => {
  const EXPECTED_BOSSES: [string, string, string][] = [
    ["r1_s10", "rb_obsidian", "Malakor"],
    ["r2_s10", "rb_grove", "Sylvara"],
    ["r3_s10", "rb_glacier", "Borealis"],
    ["r4_s10", "rb_ash", "Ignivar"],
    ["r5_s10", "rb_clockwork", "Chronos-IX"],
    ["r6_s10", "rb_void", "Xylaroth"],
    ["r7_s10", "rb_final_seal", "Arkhon"],
    ["r7_x02", "sb_eternal_architect", "Kadim Mimar"],
  ];

  for (const [stageId, bossId, bossName] of EXPECTED_BOSSES) {
    it(`${stageId} spawns ${bossName} (${bossId}), never misidentified`, () => {
      const g = new Game(fresh());
      const events: V7Event[] = [];
      g.onEvent((e) => events.push(e));
      g.startStage(stageId, 555);
      // Spawn via real wave-spawn path at final boss wave
      g.wave = g.limit;
      g.order = ["boss"];
      g.index = 0;
      g.spawn = 0;
      g.tick(1 / 60);
      const boss = g.mobs.active.find((b) => b.live && b.kind === "boss")!;
      expect(boss).toBeDefined();
      expect(boss.v9BossId).toBe(bossId);
      const enter = events.find((e) => e.type === "bossEnter") as
        | { type: "bossEnter"; name: string }
        | undefined;
      expect(enter).toBeDefined();
      expect(enter!.name).toContain(bossName);
      expect(enter!.name).not.toContain("Ölü Kral");
      expect(getV9Boss(bossId)?.name).toContain(bossName);
    });
  }
});

describe("V9.1 P1 — Save Isolation, Validation & Checkpoint Slots", () => {
  it("importing 313-crystal mode=0 save over mode=6 r1_s01 loads mode=0 and rejects corrupt/future/empty JSON", () => {
    const g6 = new Game(fresh());
    g6.startStage("r1_s01", 111);
    const cp6 = pack(g6)!;
    expect(cp6.fields.mode).toBe(6);

    const g0 = new Game(fresh());
    g0.save.crystals = 313;
    g0.start();
    const cp0 = pack(g0)!;
    expect(cp0.fields.mode).toBe(0);

    // Import mode=0 packet WITH its checkpoint
    const packet = JSON.stringify({
      schemaVersion: 9,
      save: g0.save,
      prefs: {},
      checkpoint: cp0,
    });
    const parsed = importSaveString(packet) as any;
    expect(parsed).not.toBeNull();
    expect(parsed.save.crystals).toBe(313);
    expect(parsed.checkpoint.fields.mode).toBe(0);

    // Must reject empty {}, corrupt JSON, and future schemaVersion 99
    expect(importSaveString("{}")).toBeNull();
    expect(importSaveString("{{{bad")).toBeNull();
    expect(
      importSaveString(JSON.stringify({ schemaVersion: 99, save: fresh() })),
    ).toBeNull();

    // Packet WITHOUT checkpoint must NOT keep old campaign battle alive
    const noCpPacket = JSON.stringify({
      schemaVersion: 9,
      save: g0.save,
      prefs: {},
      checkpoint: null,
    });
    const parsedNoCp = importSaveString(noCpPacket) as any;
    expect(parsedNoCp).not.toBeNull();
    expect(parsedNoCp.checkpoint ?? null).toBeNull();
    expect(resume(g6, parsedNoCp.checkpoint)).toBe(false);
  });
});

describe("V9.1 P2 — Mode 6 Routes & Cosmetics", () => {
  it("opens Mode 6 routes scaled to stage length, never on final wave, keeps Mode 0 [5,10,15]", () => {
    // Mode 0 unchanged: offers at wave 5, NOT wave 2
    const m0 = new Game(fresh());
    m0.mode = 0;
    m0.features.routes = true;
    m0.start();
    m0.phase = "break";
    m0.wave = 2;
    m0.pendingRouteStage = 2;
    expect(tryOpenRouteOffer(m0)).toBe(false);
    m0.wave = 5;
    m0.pendingRouteStage = 5;
    expect(tryOpenRouteOffer(m0)).toBe(true);

    // Mode 6 short 5-wave stage (r1_s01): offers at wave 2, NEVER at wave 5
    const m6 = new Game(fresh());
    m6.startStage("r1_s01", 888);
    m6.features.routes = true;
    expect(m6.limit).toBe(5);
    m6.phase = "break";
    m6.wave = 2;
    m6.pendingRouteStage = 2;
    expect(tryOpenRouteOffer(m6)).toBe(true);
    m6.routeOffers = [];
    m6.activeRoute = null;
    m6.wave = 5;
    m6.pendingRouteStage = 5;
    expect(tryOpenRouteOffer(m6)).toBe(false);
  });

  it("fresh campaign save supports equippedCosmetic persistence field", () => {
    const g = new Game(fresh());
    expect("equippedCosmetic" in g.save.campaign).toBe(true);
  });
});
