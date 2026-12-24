import { expect, it } from "vitest";
import { Game, fresh } from "../src/core/game";
import { pack } from "../src/core/checkpoint";
import { validateCheckpoint } from "../src/core/saveManager";
import { tickBossAI } from "../src/core/v7Systems";
import { tryOpenRouteOffer } from "../src/core/routes";
import { ALL_STAGES } from "../src/data/stages";
import { V9_BOSSES } from "../src/data/v9Enemies";

it("rejects malformed entity rows and invalid card IDs before restore", () => {
  const g = new Game(fresh());
  g.startStage("r1_s01", 4);
  const cp = pack(g)!;
  expect(validateCheckpoint(cp)).toBeTruthy();
  for (const k of ["mobs","shots","coins"]) {
    expect(validateCheckpoint({...cp,[k]:[null]})).toBeNull();
    expect(validateCheckpoint({...cp,[k]:[{}]})).toBeNull();
  }
  expect(validateCheckpoint({...cp,cards:[999]})).toBeNull();
});

it("uses each campaign boss's own warning and duration in all 24 phases", () => {
  for (const def of V9_BOSSES) {
    const stage = ALL_STAGES.find(s => s.bossId === def.id)!;
    const g = new Game(fresh());
    g.startStage(stage.id, 51);
    g.wave = stage.waves;
    const b = g.enemy("boss", false, false, def.id);
    for (const p of def.phases) {
      b.hp = b.max * (p.hpThreshold - 0.01);
      b.special = 0.25;
      tickBossAI(g, b, 1/60);
      expect(b.telegraphSkill).toBe(p.skillName);
      expect(b.telegraphMax).toBe(p.telegraphSec);
    }
  }
});

it("never offers an elite hunt without scheduled elites in the tutorial", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const g = new Game(fresh());
    g.features.routes = true;
    g.startStage("r1_s01", seed);
    g.phase = "break";
    g.wave = g.pendingRouteStage = 2;
    expect(tryOpenRouteOffer(g)).toBe(true);
    expect(g.routeOffers.some(r=>r.objective==="elite_kills")).toBe(false);
  }
});
