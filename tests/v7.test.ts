import { describe, it, expect } from "vitest";
import { Game, fresh, hpFor, goldFor, cost, U } from "../src/core/game";
import { connect, echo, advanceLink } from "../src/core/shrines";
import { pack, resume, migrateSave } from "../src/core/checkpoint";
import { SPECIALIZATIONS, getSpec } from "../src/data/specializations";
import { FUSIONS, evaluateActiveFusions } from "../src/data/fusions";
import {
  ELITE_AFFIXES,
  eliteChance,
  rollEliteAffixes,
  INCOMPATIBLE_AFFIX_PAIRS,
} from "../src/data/elites";
import { BOSS_AI, getBossAI } from "../src/data/bossAI";
import { SHRINE_UPGRADES } from "../src/data/shrineUpgrades";
import {
  appendRunHistory,
  generateRunAdvice,
  MAX_RUN_HISTORY,
  type RunSummary,
} from "../src/core/analytics";
import type { V7Event } from "../src/core/events";

describe("V7 Phase 1 Regressions", () => {
  it("Heat 3+ uses bossCooldown(base) with 1:1 dt tick and speed-adjusted interruptWindow", () => {
    const g0 = new Game(fresh());
    g0.heat = 0;
    g0.start();
    const g3 = new Game(fresh());
    g3.heat = 3;
    g3.start();
    expect(g3.bossCooldown(4.0)).toBeCloseTo(3.0, 3);
    expect(g0.bossCooldown(4.0)).toBeCloseTo(4.0, 3);

    const b = g3.enemy("boss");
    b.special = 3.0;
    g3.tick(1.0);
    expect(b.special).toBeCloseTo(2.0, 2); // 1:1 real game seconds (no dt*1.33 drift)

    g0.setSpeed(1);
    expect(g0.interruptWindow).toBeCloseTo(1.15, 3);
    g0.setSpeed(2);
    expect(g0.interruptWindow).toBeGreaterThan(1.15);
    g0.setSpeed(4);
    expect(g0.interruptWindow).toBeCloseTo(2.3, 2);
  });

  it("Treasure goblin spawns at r=238 (in range) and emits treasureMissed on escape", () => {
    const g = new Game(fresh());
    g.start();
    g.spawn = 100;
    g.fire = 100;
    const events: V7Event[] = [];
    g.onEvent((e) => events.push(e));
    const tr = g.enemy("treasure");
    expect(Math.hypot(tr.x, tr.y)).toBeCloseTo(238, 0);
    expect(Math.hypot(tr.x, tr.y)).toBeLessThanOrEqual(g.range);
    g.tick(9.1);
    expect(tr.live).toBe(false);
    expect(g.analytics.missedTreasures).toBe(1);
    expect(events.some((e) => e.type === "treasureMissed")).toBe(true);
  });

  it("Body.reset clears recycled pool state and Grid.query supports 8-deep re-entrancy + forEach", () => {
    const g = new Game(fresh());
    g.start();
    const b = g.enemy("tank");
    b.affixes = ["berserker"];
    b.telegraph = 1.5;
    b.freezeResist = 4;
    b.live = false;
    g.mobs.sweep();
    const reused = g.enemy("swarm");
    expect(reused).toBe(b);
    expect(reused.affixes.length).toBe(0);
    expect(reused.telegraph).toBe(0);
    expect(reused.freezeResist).toBe(0);

    // 8-deep nested Grid.query
    const targets = [];
    for (let i = 0; i < 8; i++) {
      const m = g.enemy("swarm");
      m.x = i * 20;
      m.y = 0;
      targets.push(m);
    }
    g.grid.rebuild(g.mobs.active);
    const seen: ReturnType<typeof g.grid.query>[] = [];
    for (let i = 0; i < 8; i++) seen.push(g.grid.query(i * 20, 0, 12));
    for (let i = 0; i < 8; i++) {
      expect(seen[i]).toContain(targets[i]);
    }
    let forEachCount = 0;
    g.grid.forEach(40, 0, 100, () => forEachCount++);
    expect(forEachCount).toBeGreaterThanOrEqual(5);
  });

  it("Ban/Reroll/Skip avoid duplicates and Endless W500/W1000 stay finite", () => {
    const g = new Game(fresh());
    g.start();
    g.rerolls = 2;
    g.offers = [0, 1, 2];
    const prev = [...g.offers];
    g.reroll();
    expect(g.offers.length).toBe(3);
    expect(g.offers.every((id) => !prev.includes(id))).toBe(true);

    g.banCard(g.offers[0]);
    expect(g.banned.length).toBe(1);
    expect(g.skipDraft()).toBeGreaterThan(0);

    // Deterministic runSeed
    const a = new Game(fresh());
    const b = new Game(fresh());
    a.start(false, 123456);
    b.start(false, 123456);
    for (let i = 0; i < 120; i++) {
      a.tick(1 / 60);
      b.tick(1 / 60);
    }
    expect(a.seed).toBe(b.seed);
    expect(a.kills).toBe(b.kills);
    expect(a.bossOrder).toEqual(b.bossOrder);

    // Integer hurt() telemetry
    const ih = new Game(fresh());
    ih.start();
    ih.hurt(13.7);
    expect(Number.isInteger(ih.report.taken)).toBe(true);
    expect(Number.isInteger(ih.life)).toBe(true);

    // Endless W500 & W1000 finite safety
    for (const w of [500, 1000]) {
      expect(Number.isFinite(hpFor("boss", w))).toBe(true);
      expect(Number.isFinite(goldFor("boss", w))).toBe(true);
      expect(Number.isFinite(cost(U[0], w))).toBe(true);
      expect(Number.isNaN(hpFor("swarm", w))).toBe(false);
    }
  });

  it("migrateSave preserves legacy saves and resume cleanly handles old checkpoints", () => {
    const legacy = { crystals: 42.9, best: 12, levels: [3, 2], owned: ["ember"] };
    const migrated = migrateSave(legacy);
    expect(migrated.crystals).toBe(42);
    expect(migrated.best).toBe(12);
    expect(migrated.levels[0]).toBe(3);
    expect(migrated.runHistory).toEqual([]);
    expect(migrated.maxHeat).toBe(0);

    const g = new Game(fresh());
    g.start();
    g.spec = "executioner";
    const cp = pack(g)!;
    // Strip V7 fields to mimic a v6 checkpoint
    delete (cp.fields as Record<string, unknown>).spec;
    delete (cp.fields as Record<string, unknown>).activeFusions;
    expect(resume(g, cp)).toBe(true);
    expect(g.spec).toBe("");
    expect(g.activeFusions).toEqual([]);
  });
});

describe("V7 Phases 3–8 Systems", () => {
  it("Specializations: 6 defs, non-blocking offers at W5/W10/W15, and ultimate cast", () => {
    expect(SPECIALIZATIONS.length).toBe(6);
    for (const s of SPECIALIZATIONS) {
      expect(getSpec(s.id)?.id).toBe(s.id);
      expect(s.paths.length).toBe(2);
    }
    const g = new Game(fresh());
    g.start();
    expect(g.features.blockOnSpecOffer).toBe(false);
    const events: V7Event[] = [];
    g.onEvent((e) => events.push(e));
    // W5 boss defeat triggers spec unlock offer
    g.wave = 5;
    const b5 = g.enemy("boss");
    g.hit(b5, 9999999);
    expect(g.specOffers.length).toBe(3);
    expect(events.some((e) => e.type === "specOffer" && e.stage === "unlock")).toBe(true);

    // Non-blocking: clearing spec offer not required for tick()
    const picked = g.specOffers[0];
    expect(g.pickSpecialization(picked)).toBe(true);
    expect(g.spec).toBe(picked);

    // W10 boss defeat triggers path offer
    g.wave = 10;
    const b10 = g.enemy("boss");
    g.hit(b10, 9999999);
    expect(g.specPathOffered).toBe(true);
    expect(g.pickSpecPath("a")).toBe(true);
    expect(g.specPath).toBe("a");

    // W15 boss defeat unlocks ultimate
    g.wave = 15;
    const b15 = g.enemy("boss");
    g.hit(b15, 9999999);
    expect(g.specUltimateUnlocked).toBe(true);
    const m = g.enemy("tank");
    Object.assign(m, { x: 100, y: 0, hp: 500, max: 500 });
    expect(g.activateUltimate()).toBe(true);
    expect(g.specUltCd).toBeGreaterThan(0);
  });

  it("Fusions: 10 defs evaluate deterministically and trigger with recursion guard", () => {
    expect(FUSIONS.length).toBe(10);
    const active = evaluateActiveFusions(new Set([13, 14, 18, 20]), 1, "");
    expect(active).toContain("polar_storm");
    expect(active).toContain("godspear");

    const g = new Game(fresh());
    g.start();
    g.element = 1;
    g.cards = new Set([13, 14, 18, 20]);
    g.syncFusions(false);
    expect(g.activeFusions).toContain("polar_storm");
    expect(g.activeFusions).toContain("godspear");

    const events: V7Event[] = [];
    g.onEvent((e) => events.push(e));
    const t = g.enemy("tank");
    Object.assign(t, { x: 100, y: 0, hp: 1000, max: 1000, slow: 2 });
    g.grid.rebuild(g.mobs.active);
    g.hit(t, 100, true);
    expect(events.some((e) => e.type === "fusionTrigger")).toBe(true);
  });

  it("Elites: 10 affixes, 0% on W1-4, incompatible pair guard, max 2 affixes, live spawn", () => {
    expect(ELITE_AFFIXES.length).toBe(10);
    for (let w = 1; w <= 4; w++) expect(eliteChance(w, 5)).toBe(0);
    let s = 42;
    const rng = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 300; i++) {
      const aff = rollEliteAffixes("splitter", 18, 5, rng);
      expect(aff.length).toBeLessThanOrEqual(2);
      expect(aff).not.toContain("splitting");
      if (aff.length === 2) {
        const bad = INCOMPATIBLE_AFFIX_PAIRS.some(
          ([a, b]) => (a === aff[0] && b === aff[1]) || (a === aff[1] && b === aff[0]),
        );
        expect(bad).toBe(false);
      }
    }

    const g = new Game(fresh());
    g.start();
    const events: V7Event[] = [];
    g.onEvent((e) => events.push(e));
    const elite = g.spawnElite("tank", ["berserker", "commander"]);
    expect(elite.affixes).toEqual(["berserker", "commander"]);
    expect(events.some((e) => e.type === "eliteSpawn")).toBe(true);
    g.hit(elite, 99999);
    expect(events.some((e) => e.type === "eliteDefeated")).toBe(true);
  });

  it("Boss AI: 10 bosses, 3 phases, telegraph, interrupt, enrage, and all 6 events", () => {
    expect(BOSS_AI.length).toBe(10);
    expect(getBossAI(9).name).toBe("Mühür Yiyen");

    const g = new Game(fresh());
    g.mode = 1;
    g.start();
    g.wave = 5;
    g.spawn = 100;
    g.fire = 100;
    const evTypes = new Set<string>();
    g.onEvent((e) => evTypes.add(e.type));

    const b = g.enemy("boss");
    expect(evTypes.has("bossEnter")).toBe(true);
    b.special = 1.0;
    g.tick(1 / 60);
    expect(evTypes.has("bossTelegraph")).toBe(true);
    expect(b.telegraph).toBeGreaterThan(0);

    // Interrupt via Echo
    Object.assign(b, { x: -214, y: 96 });
    connect(g, 0);
    echo(g);
    expect(evTypes.has("bossInterrupt")).toBe(true);

    // Phase 2 & 3 transitions
    b.hp = Math.floor(b.max * 0.65);
    g.tick(1 / 60);
    expect(b.bossPhase).toBe(2);
    expect(evTypes.has("bossPhaseChange")).toBe(true);
    b.hp = Math.floor(b.max * 0.25);
    g.tick(1 / 60);
    expect(b.bossPhase).toBe(3);

    // Enrage
    b.bossAliveTime = getBossAI(0).enrageSec + 1;
    g.tick(1 / 60);
    expect(b.enraged).toBe(true);
    expect(evTypes.has("bossEnrage")).toBe(true);

    // Defeat
    g.hit(b, 9999999);
    expect(evTypes.has("bossDefeated")).toBe(true);
  });

  it("Shrine upgrades: 3 tracks x 2 paths, XP thresholds, and Triple Seal scaling", () => {
    expect(SHRINE_UPGRADES.length).toBe(3);
    const g = new Game(fresh());
    g.start();
    g.spawn = 100;
    g.fire = 100;
    const t = g.enemy("tank");
    Object.assign(t, { x: -160, y: 72, hp: 5000, max: 5000 });
    g.grid.rebuild(g.mobs.active);
    connect(g, 0);
    echo(g); // 1 + 2 = 3 XP -> level 1!
    expect(g.shrineLevels[0]).toBe(1);
    expect(g.shrineUpgradeOffers).toContain(0);
    expect(g.pickShrinePath(0, "a")).toBe(true);
    expect(g.shrinePaths[0]).toBe("a");
    advanceLink(g, 0.05);
    expect(t.hp).toBeLessThan(5000);
  });

  it("Analytics: history capped at 20 and death advisor produces data-driven advice", () => {
    let hist: RunSummary[] = [];
    for (let i = 0; i < 25; i++) {
      hist = appendRunHistory(hist, {
        id: i, timestamp: i, mode: 0, heat: 0, element: 0, spec: "", specPath: "",
        won: false, wave: 5, duration: 60, kills: 50, crystals: 20, goldEarned: 100,
        goldSpent: { upgrades: 50, overcharge: 0, fortify: 0, gamble: 0 },
        totalDamage: 500, elementDamage: 0, fusionDamage: 0, specDamage: 0, shrineDamage: 0,
        critRate: 0.1, peakDps: 50, avgDps: 20, topThreat: "ranged", deathCause: "ranged",
        last10sDamageBy: { ranged: 100 }, topCard: "", topShrine: "", bossKillTimes: {},
        missedTreasures: 0, jackpots: 0, fevers: 0, maxStreak: 5, fusionsUnlocked: [],
        advice: null, deltaFromPrev: null,
      });
    }
    expect(hist.length).toBe(MAX_RUN_HISTORY);
    const advice = generateRunAdvice({
      won: false,
      last10s: { ranged: 120, swarm: 30 },
      shrineUses: 0,
      wave: 8,
      missedTreasures: 0,
      critRate: 0.1,
    });
    expect(advice).toBeTruthy();
    expect(advice).toContain("menzilli");
  });
});
