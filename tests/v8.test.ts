import { it, expect } from "vitest";
import { Game, fresh } from "../src/core/game";
import { pack, resume, migrateSave } from "../src/core/checkpoint";
import { connect, shrines } from "../src/core/shrines";
import { cards } from "../src/core/relics";
import { FUSIONS, evaluateActiveFusions } from "../src/data/fusions";
import { getRouteFamilyFromId } from "../src/data/routes";
import type { V7Event } from "../src/core/events";

function clearCurrentWave(g: Game) {
  g.index = g.order.length;
  g.mobs.clear();
  g.coins.clear();
  g.shots.clear();
  g.tick(1 / 60);
}

it("routes feature flag defaults false and never blocks wave flow when disabled", () => {
  const g = new Game(fresh());
  expect(g.features.routes).toBe(false);
  g.start(false, 4242);
  g.wave = 5;
  clearCurrentWave(g);
  expect(g.phase).toBe("break");
  expect(g.routeOffers.length).toBe(0);
  g.delay = 0.01;
  g.tick(0.05);
  expect(g.wave).toBe(6);
  expect(g.phase).toBe("battle");
});

it("selection order after W5/W10/W15, wave ranges, non-repeating risky offers, and no offer on W20", () => {
  const g = new Game(fresh());
  g.features.routes = true;
  const events: V7Event[] = [];
  g.onEvent((ev) => events.push(ev));
  g.start(false, 7777);

  const riskyFamilies: string[] = [];

  // Stage 1: Wave 5 -> must wait for specOffers and shrineUpgradeOffers first
  g.wave = 5;
  g.specOffers = ["executioner", "stormcaller", "guardian"];
  g.shrineLevels[0] = 1;
  g.shrineUpgradeOffers = [0];
  clearCurrentWave(g);
  expect(g.phase).toBe("break");
  expect(g.routeOffers.length).toBe(0); // blocked by spec + shrine offers

  // Pick spec -> still waiting for shrine upgrade
  expect(g.pickSpecialization("stormcaller")).toBe(true);
  expect(g.routeOffers.length).toBe(0);

  // Pick shrine path -> NOW routeOffers opens!
  expect(g.pickShrinePath(0, "a")).toBe(true);
  expect(g.routeOffers.length).toBe(2);
  expect(g.routeOffers[0].kind).toBe("safe");
  expect(g.routeOffers[1].kind).toBe("risky");
  expect(g.routeOffers[0].startWave).toBe(6);
  expect(g.routeOffers[0].endWave).toBe(10);
  riskyFamilies.push(getRouteFamilyFromId(g.routeOffers[1].id)!);

  // While routeOffers is pending, tick & next() wait without advancing to W6
  const delayBefore = g.delay;
  g.tick(5);
  expect(g.delay).toBe(delayBefore);
  g.next();
  expect(g.wave).toBe(5);

  // Pick safe route -> advances cleanly
  expect(g.pickRoute(g.routeOffers[0].id)).toBe(true);
  expect(g.routeOffers.length).toBe(0);
  expect(g.activeRoute?.startWave).toBe(6);
  expect(g.activeRoute?.endWave).toBe(10);

  // Complete W6..W10
  for (let w = 6; w <= 10; w++) {
    g.next();
    expect(g.wave).toBe(w);
    if (w === 10) {
      g.specPathOffered = true;
    }
    clearCurrentWave(g);
    if (w < 10 && g.offers.length) g.pick(g.offers[0]);
  }

  // Stage 1 route resolved on W10 clear; Stage 2 waiting for W10 card draft + spec path!
  expect(g.routeHistory.length).toBe(1);
  expect(g.routeHistory[0].success).toBe(true);
  expect(g.routeHistory[0].grantedGold).toBe(g.routeHistory[0].rewardGold);
  expect(g.routeHistory[0].grantedCrystals).toBeGreaterThan(0);
  expect(g.activeRoute).toBeNull();
  expect(g.offers.length).toBe(3); // W10 card draft
  expect(g.routeOffers.length).toBe(0);

  g.pick(g.offers[0]);
  expect(g.routeOffers.length).toBe(0); // still waiting for specPathOffered
  expect(g.pickSpecPath("a")).toBe(true);
  expect(g.routeOffers.length).toBe(2);
  expect(g.routeOffers[0].startWave).toBe(11);
  expect(g.routeOffers[0].endWave).toBe(15);
  riskyFamilies.push(getRouteFamilyFromId(g.routeOffers[1].id)!);

  expect(g.pickRoute(g.routeOffers[0].id)).toBe(true);

  // Complete W11..W15
  for (let w = 11; w <= 15; w++) {
    g.next();
    clearCurrentWave(g);
    if (g.offers.length) g.pick(g.offers[0]);
  }
  expect(g.routeHistory.length).toBe(2);
  expect(g.routeOffers.length).toBe(2);
  expect(g.routeOffers[0].startWave).toBe(16);
  expect(g.routeOffers[0].endWave).toBe(20);
  riskyFamilies.push(getRouteFamilyFromId(g.routeOffers[1].id)!);

  // All 3 risky contract families across the 3 stages must be strictly distinct!
  expect(new Set(riskyFamilies).size).toBe(3);

  // Pick Stage 3 safe route and complete W16..W20
  expect(g.pickRoute(g.routeOffers[0].id)).toBe(true);
  const crBeforeW20 = g.save.crystals;
  for (let w = 16; w <= 20; w++) {
    g.next();
    clearCurrentWave(g);
    if (w < 20 && g.offers.length) g.pick(g.offers[0]);
  }

  // W20 won: Stage 3 resolved ONCE before RunSummary & permanent save, NO new route offer opened!
  expect(g.phase).toBe("won");
  expect(g.routeOffers.length).toBe(0);
  expect(g.activeRoute).toBeNull();
  expect(g.routeHistory.length).toBe(3);
  expect(g.routeHistory[2].endWave).toBe(20);
  expect(g.routeHistory[2].success).toBe(true);
  expect(g.lastRunSummary?.routeHistory?.length).toBe(3);
  expect(g.save.runHistory[g.save.runHistory.length - 1].routeHistory?.length).toBe(3);
  expect(g.save.crystals).toBeGreaterThan(crBeforeW20 + g.routeHistory[2].grantedCrystals);

  // Ensure routeResolved emitted exactly 3 times (no double reward)
  expect(events.filter((e) => e.type === "routeResolved").length).toBe(3);
});

it("double-click, invalid id, failure without clawback, 4x speed, restart, and non-Sefer modes", () => {
  // Double-click & invalid ID
  const g = new Game(fresh());
  g.features.routes = true;
  g.start(false, 1234);
  g.wave = 5;
  clearCurrentWave(g);
  expect(g.routeOffers.length).toBe(2);
  expect(g.pickRoute("nonexistent_route")).toBe(false);
  const risky = g.routeOffers[1];
  expect(g.pickRoute(risky.id)).toBe(true);
  expect(g.pickRoute(risky.id)).toBe(false); // double-click rejected
  expect(g.pickRoute(g.routeOffers[0]?.id ?? "safe_w6_10")).toBe(false);

  // Risky failure: no extra reward, existing gold NOT deducted
  g.gold = 500;
  g.setSpeed(4);
  for (let w = 6; w <= 10; w++) {
    g.next();
    // Force HP loss on every wave so unscathed fails; don't use shrines or kill elites
    g.waveHpLost = true;
    clearCurrentWave(g);
    if (g.offers.length) g.pick(g.offers[0]);
  }
  expect(g.routeHistory.length).toBe(1);
  expect(g.routeHistory[0].success).toBe(false);
  expect(g.routeHistory[0].grantedGold).toBe(0);
  expect(g.routeHistory[0].grantedCrystals).toBe(0);
  expect(g.gold).toBeGreaterThanOrEqual(500);

  // Defeat while active route resolves once as failed
  if (g.routeOffers.length) g.pickRoute(g.routeOffers[0].id);
  g.next();
  g.finish(false);
  expect(g.routeHistory.length).toBe(2);
  expect(g.routeHistory[1].success).toBe(false);
  expect(g.routeHistory[1].grantedGold).toBe(0);

  // Restart clears all route state cleanly
  g.start(false, 1234);
  expect(g.routeOffers.length).toBe(0);
  expect(g.activeRoute).toBeNull();
  expect(g.routeHistory.length).toBe(0);

  // Non-Sefer modes (1=Endless, 2=Boss Rush, 3=Daily, 4=Hardcore, 5=Practice) never open routes
  for (const mode of [1, 2, 3, 4, 5]) {
    const m = new Game(fresh());
    m.features.routes = true;
    m.mode = mode;
    m.start(false, 999);
    m.wave = 5;
    clearCurrentWave(m);
    expect(m.routeOffers.length).toBe(0);
  }
});

it("unscathed barrier vs heal rules, shrine echo & boss interrupt progress, and reachability filter", () => {
  // Reachability filter: elites=false & bossAI=false excludes hunter_pact & breaker_pact
  for (let seed = 1; seed <= 20; seed++) {
    const gf = new Game(fresh());
    gf.features.routes = true;
    gf.features.elites = false;
    gf.features.bossAI = false;
    gf.start(false, seed * 97);
    gf.wave = 5;
    clearCurrentWave(gf);
    const risky = gf.routeOffers[1];
    expect(["shrine_echoes", "no_hp_loss_waves"]).toContain(risky.objective);
  }

  // Barrier absorption does NOT break unscathed; HP loss + heal STILL breaks unscathed
  const g = new Game(fresh());
  g.features.routes = true;
  const progressEvents: V7Event[] = [];
  g.onEvent((ev) => {
    if (ev.type === "routeProgress") progressEvents.push(ev);
  });
  g.start(false, 505);
  g.activeRoute = {
    id: "unscathed_pact_w6_10",
    name: "Kusursuz Savunma",
    description: "test",
    kind: "risky",
    startWave: 6,
    endWave: 10,
    objective: "no_hp_loss_waves",
    target: 2,
    rewardGold: 160,
    rewardCrystals: 19,
    progress: 0,
    resolved: false,
  };
  g.wave = 5;
  g.next(); // Wave 6
  g.barrier = 50;
  g.hurt(20, "swarm"); // fully absorbed by barrier -> waveHpLost stays false
  expect(g.waveHpLost).toBe(false);
  clearCurrentWave(g);
  expect(g.activeRoute?.progress).toBe(1);
  expect(progressEvents.length).toBe(1);
  if (g.offers.length) g.pick(g.offers[0]);

  g.next(); // Wave 7
  g.barrier = 0;
  g.hurt(10, "swarm"); // hits tower HP
  g.life = g.max; // healing back does NOT clear waveHpLost!
  expect(g.waveHpLost).toBe(true);
  clearCurrentWave(g);
  expect(g.activeRoute?.progress).toBe(1); // unchanged
  expect(progressEvents.length).toBe(1); // NO duplicate event when value didn't change!

  // Shrine Echo & Boss Interrupt progress
  const ge = new Game(fresh());
  ge.features.routes = true;
  ge.start(false, 808);
  ge.wave = 10;
  ge.activeRoute = {
    id: "breaker_pact_w6_10",
    name: "Mühür Kırıcı Sözleşmesi",
    description: "test",
    kind: "risky",
    startWave: 6,
    endWave: 10,
    objective: "boss_interrupt",
    target: 1,
    rewardGold: 165,
    rewardCrystals: 20,
    progress: 0,
    resolved: false,
  };
  const boss = ge.enemy("boss");
  Object.assign(boss, { x: shrines[0].x, y: shrines[0].y, hp: 5000, max: 5000, special: 0.8 });
  connect(ge, 0);
  ge.pulse();
  expect(ge.activeRoute.progress).toBe(1);
});

it("checkpoint resume preserves route state, prevents double-reward and pre-V8 retroactive offers", () => {
  // 1. V8 checkpoint preserves pending offer and active progress without double reward
  const a = new Game(fresh());
  a.features.routes = true;
  a.start(false, 31337);
  a.wave = 5;
  clearCurrentWave(a);
  expect(a.routeOffers.length).toBe(2);

  const cpOffer = structuredClone(pack(a)!);
  const b = new Game(fresh());
  b.features.routes = true;
  resume(b, cpOffer);
  expect(b.routeOffers).toEqual(a.routeOffers);
  expect(b.pickRoute(b.routeOffers[0].id)).toBe(true);

  for (let w = 6; w <= 9; w++) {
    b.next();
    clearCurrentWave(b);
    if (b.offers.length) b.pick(b.offers[0]);
  }
  expect(b.activeRoute?.progress).toBe(4);
  const cpMid = structuredClone(pack(b)!);
  const c = new Game(fresh());
  c.features.routes = true;
  resume(c, cpMid);
  expect(c.activeRoute?.progress).toBe(4);
  c.next(); // Wave 10
  clearCurrentWave(c);
  expect(c.routeHistory.length).toBe(1);
  expect(c.routeHistory[0].success).toBe(true);

  // 2. Pre-V8 checkpoint (version 7) resumed at W7 does NOT retroactively offer W5 route
  const oldGame = new Game(fresh());
  oldGame.start(false, 909);
  oldGame.wave = 7;
  const oldCp = structuredClone(pack(oldGame)!);
  (oldCp as { version: number }).version = 7;
  const loaded = new Game(fresh());
  loaded.features.routes = true;
  resume(loaded, oldCp);
  expect(loaded.routeOffers.length).toBe(0);
  expect(loaded.offeredRouteStages).toContain(5);
  expect(loaded.offeredRouteStages).not.toContain(10);

  // 3. Old save migration preserves fields and adds routeHistory to old runHistory entries
  const legacySave = {
    crystals: 120,
    best: 12,
    runHistory: [{ wave: 12, won: false }],
  };
  const migrated = migrateSave(legacySave);
  expect(migrated.crystals).toBe(120);
  expect(migrated.runHistory[0].routeHistory).toEqual([]);
});

it("determinism and RNG isolation: routes never alter enemy waves or card drafts", () => {
  const mk = (routesOn: boolean) => {
    const g = new Game(fresh());
    g.features.routes = routesOn;
    let s = 4242;
    g.drawRandom = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.start(false, 4242);
    const waveOrders: string[][] = [ [...g.order] ];
    const drafts: number[][] = [];
    for (let w = 1; w <= 10; w++) {
      clearCurrentWave(g);
      if (g.offers.length) {
        drafts.push([...g.offers]);
        g.pick(g.offers[0]);
      }
      if (g.routeOffers.length) {
        g.pickRoute(g.routeOffers[0].id);
      }
      if (w < 10) {
        g.next();
        waveOrders.push([...g.order]);
      }
    }
    return { waveOrders, drafts, routeOffersW5: g.routeHistory[0]?.id };
  };

  const offRun = mk(false);
  const onRunA = mk(true);
  const onRunB = mk(true);

  expect(onRunA.waveOrders).toEqual(offRun.waveOrders);
  expect(onRunA.drafts).toEqual(offRun.drafts);
  expect(onRunA.routeOffersW5).toBe(onRunB.routeOffersW5);
});

it("getFusionHints is pure, zero-RNG, and 100% consistent with real fusion activation across all cards", () => {
  const setups: { element: number; spec: "" | "guardian" | "alchemist" | "soulbinder"; held: number[] }[] = [
    { element: 0, spec: "", held: [] },
    { element: 1, spec: "", held: [10, 20, 24] },
    { element: 4, spec: "soulbinder", held: [17, 26, 30, 38] },
    { element: 2, spec: "alchemist", held: [12, 13, 18, 21] },
    { element: 5, spec: "guardian", held: [7, 16, 34, 39] },
  ];

  for (const setup of setups) {
    const g = new Game(fresh());
    g.element = setup.element;
    g.start(false, 12345);
    g.spec = setup.spec;
    for (const id of setup.held) g.cards.add(id);
    g.syncFusions(true);

    const seedBefore = g.seed;
    let rngCalls = 0;
    g.drawRandom = () => {
      rngCalls++;
      return 0.5;
    };

    const baseActive = new Set(evaluateActiveFusions(g.cards, g.chosenPower, g.spec));
    const baseHints = g.getFusionHints();
    expect(baseHints.length).toBe(FUSIONS.length);
    for (const h of baseHints) {
      expect(h.active).toBe(baseActive.has(h.id));
      expect(h.wouldUnlockNow).toBe(false);
      expect(h.candidateSatisfies.length).toBe(0);
    }

    for (let cid = 0; cid < cards.length; cid++) {
      const cardsBefore = new Set(g.cards);
      const activeBefore = [...g.activeFusions];
      const hints = g.getFusionHints(cid);

      // Must be strictly read-only & zero-RNG
      expect(g.seed).toBe(seedBefore);
      expect(rngCalls).toBe(0);
      expect(g.cards).toEqual(cardsBefore);
      expect(g.activeFusions).toEqual(activeBefore);

      const predictedNew = hints
        .filter((h) => h.wouldUnlockNow)
        .map((h) => h.id)
        .sort();

      // Compare against real activation in a clone
      const simCards = new Set(cardsBefore);
      simCards.add(cid);
      const actualAfter = evaluateActiveFusions(simCards, g.chosenPower, g.spec);
      const actualNew = actualAfter
        .filter((fid) => !baseActive.has(fid))
        .sort();

      expect(predictedNew).toEqual(actualNew);
    }
  }
});
