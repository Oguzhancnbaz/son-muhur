import { build } from "esbuild";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const root = resolve(".");
const tmpBundle = join(tmpdir(), `son-muhur-v91-finals-${process.pid}.mjs`);

const entrySource = `
export { Game, fresh, U } from "./src/core/game";
export { connect } from "./src/core/shrines";
export { REALMS } from "./src/data/realms";
export { getStage } from "./src/data/stages";
export { ANCIENT_RELICS } from "./src/data/ancientRelics";
`;

await build({
  stdin: { contents: entrySource, resolveDir: root, loader: "ts" },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: tmpBundle,
  logLevel: "silent",
});

let mod;
try {
  mod = await import(pathToFileURL(tmpBundle).href);
} finally {
  rmSync(tmpBundle, { force: true });
}

const { Game, fresh, U, connect, REALMS, getStage, ANCIENT_RELICS } = mod;

function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const CARD_PREFS = new Set([
  0, 1, 3, 4, 5, 7, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 26, 27, 28,
  29, 30, 31, 32, 33, 34, 35, 38, 39,
]);

function runDeep(stageId, profile, seed) {
  const stage = getStage(stageId);
  const rng = makeRng(seed);
  const s = fresh();
  const isMax = profile === "maxed";
  // Realistic R7 player vs Maxed player
  s.levels.fill(isMax ? 10 : 8);
  s.equipped.fill(isMax ? 5 : 3);
  for (const r of REALMS) {
    s.campaign.realmMastery[r.id] = isMax ? 5 : 4;
  }
  // Mark prior realms completed so 3 relic slots are legitimately unlocked
  for (let i = 0; i < 6; i++) {
    const rs = REALMS[i].id;
    for (let st = 1; st <= 10; st++) {
      s.campaign.completedStages[`${rs}_s${String(st).padStart(2, "0")}`] = {
        stars: [true, true, st <= 7],
        bestSec: 120,
        bestHpPct: 80,
        clears: 1,
      };
    }
  }
  s.campaign.ownedRelics = ANCIENT_RELICS.map((r) => r.id);
  // Real synergy-enabled 3-relic loadouts
  s.campaign.equippedRelics = isMax
    ? ["final_seal_crown", "void_lens", "brass_repeater"] // syn_cosmic_sovereign + huge crit/boss
    : ["obsidian_prism", "guild_ledger", "brass_repeater"]; // realistic R7 optimized

  const g = new Game(s);
  g.drawRandom = rng;
  g.element = 0; // Fire baseline
  g.startStage(stageId, seed);
  g.setSpeed(1);

  const maxTicks = Math.ceil((stage.waves * 45 + 150) * 60);
  const w = [1.2, 1.2, 0.2, 0.5, 3.1, 2.9];
  let elapsedSec = 0;
  let bossSeen = false;
  let bossHpMinPct = 100;
  let bossIdSeen = "";
  let deathCause = "";
  let lastInterrupts = 0;

  for (let i = 0; i < maxTicks && g.life > 0 && g.phase !== "won" && g.phase !== "lost"; i++) {
    if (g.pendingCampaignEvent) {
      g.resolveCampaignEvent(0);
    }
    if (g.offers.length) {
      const pick = g.offers.find((id) => CARD_PREFS.has(id)) ?? g.offers[0];
      g.pick(pick);
    }
    if (g.specOffers.length) {
      const chosen = ["executioner", "stormcaller", "guardian"].find((id) => g.specOffers.includes(id)) || g.specOffers[0];
      g.pickSpecialization(chosen);
    }
    if (g.specPathOffered && !g.specPath) g.pickSpecPath("a");
    if (g.shrineUpgradeOffers.length) g.pickShrinePath(g.shrineUpgradeOffers[0], "a");

    if (i % 24 === 0 && (g.phase === "battle" || g.phase === "break")) {
      const sorted = U.map((u, k) => [k, g.levels[k] >= u.max ? Infinity : g.price(k) / w[k]]).sort((a, b) => a[1] - b[1]);
      if (sorted[0][1] < Infinity) g.buy(sorted[0][0]);
      if (g.canOvercharge && g.gold >= g.overchargeCost()) {
        if (g.life < g.max * 0.5 && g.gold >= g.fortifyCost()) g.buyFortify();
        else g.buyOvercharge();
      }
      if (g.phase === "battle") {
        const tGob = g.mobs.active.find((m) => m.live && m.kind === "treasure");
        if (tGob) g.focusTarget(tGob.x, tGob.y);
        else if (g.boss) g.focusTarget(g.boss.x, g.boss.y);

        if (g.mobs.active.length > 0 && g.link.cooldown <= 0 && g.link.remaining <= 0) {
          connect(g, g.boss ? 2 : i % 3);
        }
        const bossTel = g.boss && (g.boss.telegraph > 0 || g.boss.special < g.interruptWindow);
        if (g.burst <= 0 && (bossTel || (g.link.remaining > 0 && !g.link.echoed) || g.mobs.active.length >= 5 || g.boss)) {
          g.pulse();
        }
        if (g.specUltimateUnlocked && g.specUltCd <= 0 && (g.boss || g.mobs.active.length >= 5)) {
          g.activateUltimate();
        }
      }
    }

    if (g.boss && g.boss.live) {
      bossSeen = true;
      bossIdSeen = g.boss.v9BossId || stage.bossId || "";
      bossHpMinPct = Math.min(bossHpMinPct, Math.round((g.boss.hp / Math.max(1, g.boss.max)) * 100));
    }
    g.tick(1 / 60);
    elapsedSec = (i + 1) / 60;
    lastInterrupts = g.stageBossInterrupts;
  }

  const won = g.phase === "won";
  const stars = won && g.lastStageResult ? g.lastStageResult.stars : [false, false, false];
  deathCause = won ? "" : g.analytics.lastHitSource || "unknown";
  return {
    won,
    wave: won ? stage.waves : g.wave,
    sec: +(elapsedSec).toFixed(1),
    stars,
    bossSeen,
    bossIdSeen,
    bossHpMinPct: won ? 0 : bossHpMinPct,
    interrupts: lastInterrupts,
    fusions: g.activeFusions.length,
    spec: g.spec || "",
    oc: g.overchargeLevel,
    deathCause,
  };
}

const SEEDS = 100;
const combos = [
  { stageId: "r7_s10", profile: "optimized" },
  { stageId: "r7_s10", profile: "maxed" },
  { stageId: "r7_x02", profile: "optimized" },
  { stageId: "r7_x02", profile: "maxed" },
];

const summary = {};
for (const { stageId, profile } of combos) {
  const rows = [];
  for (let s = 0; s < SEEDS; s++) {
    rows.push(runDeep(stageId, profile, 9000 + s * 7919));
  }
  const wins = rows.filter((r) => r.won).length;
  const deathWaves = {};
  const deathCauses = {};
  for (const r of rows) {
    if (!r.won) {
      deathWaves[r.wave] = (deathWaves[r.wave] || 0) + 1;
      deathCauses[r.deathCause] = (deathCauses[r.deathCause] || 0) + 1;
    }
  }
  const s1 = rows.filter((r) => r.stars[0]).length;
  const s2 = rows.filter((r) => r.stars[1]).length;
  const s3 = rows.filter((r) => r.stars[2]).length;
  const reachedBoss = rows.filter((r) => r.bossSeen).length;
  const avgInterrupts = +(rows.reduce((a, r) => a + r.interrupts, 0) / SEEDS).toFixed(2);
  const avgBossMinHp = +(rows.reduce((a, r) => a + r.bossHpMinPct, 0) / SEEDS).toFixed(1);
  const avgWave = +(rows.reduce((a, r) => a + r.wave, 0) / SEEDS).toFixed(2);
  const avgSec = +(rows.reduce((a, r) => a + r.sec, 0) / SEEDS).toFixed(1);
  const avgOc = +(rows.reduce((a, r) => a + r.oc, 0) / SEEDS).toFixed(2);
  const avgFusions = +(rows.reduce((a, r) => a + r.fusions, 0) / SEEDS).toFixed(2);

  summary[`${stageId}:${profile}`] = {
    stageId,
    profile,
    runs: SEEDS,
    wins,
    winPct: +(wins / SEEDS * 100).toFixed(1),
    avgWave,
    avgSec,
    reachedBossPct: +(reachedBoss / SEEDS * 100).toFixed(1),
    avgBossMinHpPct: avgBossMinHp,
    avgInterrupts,
    avgOc,
    avgFusions,
    star1Pct: +(s1 / SEEDS * 100).toFixed(1),
    star2Pct: +(s2 / SEEDS * 100).toFixed(1),
    star3Pct: +(s3 / SEEDS * 100).toFixed(1),
    deathWaves,
    deathCauses: Object.entries(deathCauses).sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}

mkdirSync(resolve("tools/simulation/reports"), { recursive: true });
writeFileSync(resolve("tools/simulation/reports/v91-finals-400.json"), JSON.stringify(summary, null, 2));
console.log("[v91-finals] DONE (400 runs)");
console.log(JSON.stringify(summary, null, 2));
