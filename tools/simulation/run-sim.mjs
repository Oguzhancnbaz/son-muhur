import { build } from "esbuild";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const quick = args.includes("--quick");
const seedsArg = args.find((a) => a.startsWith("--seeds="));
const BASE_SEEDS = quick
  ? 20
  : Math.max(10, Number(seedsArg?.split("=")[1] || 500));

const root = resolve(".");
const tmpOut = join(tmpdir(), `son-muhur-sim-${process.pid}.mjs`);

const entrySource = `
export { Game, fresh, cost, U, hpFor, goldFor, plan, W, T } from "./src/core/game";
export { connect, shrines } from "./src/core/shrines";
export { cards, combos, bosses } from "./src/core/relics";
export { SPECIALIZATIONS } from "./src/data/specializations";
export { FUSIONS } from "./src/data/fusions";
export { ELITE_AFFIXES } from "./src/data/elites";
export { BOSS_AI } from "./src/data/bossAI";
`;

await build({
  stdin: { contents: entrySource, resolveDir: root, loader: "ts" },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: tmpOut,
  logLevel: "silent",
});

let mod;
try {
  mod = await import(pathToFileURL(tmpOut).href);
} finally {
  rmSync(tmpOut, { force: true });
}

const { Game, fresh, cost, U, hpFor, goldFor, connect, bosses } = mod;

function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const PROFILES = [
  "beginner",
  "random",
  "auto",
  "shrine_active",
  "economy",
  "crit",
  "defense",
  "optimized",
];

const UPGRADE_WEIGHTS = {
  beginner: [0.9, 0.9, 0.14, 0.25, 1.5, 1.4],
  auto: [1.0, 1.0, 0.18, 0.32, 2.8, 2.5],
  shrine_active: [1.0, 1.0, 0.2, 0.35, 2.8, 2.6],
  economy: [0.9, 1.0, 0.18, 0.28, 2.4, 2.2],
  crit: [1.2, 1.05, 0.16, 0.68, 2.2, 2.4],
  defense: [0.95, 0.95, 0.22, 0.3, 2.2, 2.2],
  optimized: [1.15, 1.15, 0.2, 0.48, 3.0, 2.8],
};

const CARD_PRIORITY = {
  economy: new Set([5, 22, 9, 38, 39, 15, 12, 7]),
  crit: new Set([3, 18, 33, 20, 10, 0, 24, 21, 29, 36, 37]),
  defense: new Set([4, 6, 16, 17, 27, 13, 25, 32, 30]),
  optimized: new Set([0, 1, 3, 5, 7, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 26, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39]),
};

const SPEC_PREF = {
  economy: "alchemist",
  crit: "executioner",
  defense: "guardian",
  shrine_active: "soulbinder",
  optimized: "stormcaller",
};

function chooseCard(profile, offers, rng) {
  if (!offers.length) return -1;
  if (profile === "random") return offers[Math.floor(rng() * offers.length)];
  if (profile === "beginner" || profile === "auto") return offers[0];
  const pref = CARD_PRIORITY[profile];
  if (pref) {
    const match = offers.find((id) => pref.has(id));
    if (match !== undefined) return match;
  }
  return offers[0];
}

function chooseSpec(profile, offers, rng) {
  if (!offers.length) return "";
  if (profile === "random") return offers[Math.floor(rng() * offers.length)];
  const pref = SPEC_PREF[profile];
  if (pref && offers.includes(pref)) return pref;
  return offers[0];
}

function chooseShrinePath(profile, shrineIdx) {
  if (profile === "defense") return shrineIdx === 2 ? "a" : "b";
  if (profile === "crit") return "b";
  return "a";
}

function runOne({ profile, mode, heat, meta, gear, el, seed, maxWave }) {
  const s = fresh();
  s.levels.fill(meta);
  if (gear >= 0) s.equipped.fill(gear);
  const g = new Game(s);
  g.mode = mode;
  g.heat = heat;
  g.element = el;
  const rng = makeRng(seed);
  g.drawRandom = rng;
  g.start(false, seed);

  const buyCadence = profile === "beginner" ? 60 : profile === "auto" ? 24 : 18;
  const useShrines = ["shrine_active", "defense", "optimized"].includes(profile);
  const useUlt = ["shrine_active", "crit", "defense", "economy", "optimized"].includes(profile);
  const focusTreasure = profile === "optimized" || profile === "economy";

  let shrineIdx = 0;
  let shrineUses = 0;
  let pickedCards = [];
  const buyCounts = [0, 0, 0, 0, 0, 0];
  const maxFrames = 60 * (mode === 1 ? 1600 : 900);

  for (let i = 0; i < maxFrames && g.life && g.phase !== "won" && (!maxWave || g.wave <= maxWave); i++) {
    if (g.specOffers && g.specOffers.length) {
      const sp = chooseSpec(profile, g.specOffers, rng);
      if (typeof g.pickSpecialization === "function") g.pickSpecialization(sp);
    }
    if (g.spec && !g.specPath && g.specPathOffered && typeof g.pickSpecPath === "function") {
      g.pickSpecPath(profile === "crit" ? "b" : "a");
    }
    if (g.shrineUpgradeOffers && g.shrineUpgradeOffers.length && typeof g.pickShrinePath === "function") {
      const si = g.shrineUpgradeOffers[0];
      g.pickShrinePath(si, chooseShrinePath(profile, si));
    }
    if (g.offers.length) {
      const c = chooseCard(profile, g.offers, rng);
      if (c >= 0) {
        pickedCards.push(c);
        g.pick(c);
      }
    }
    if (i % buyCadence === 0 && g.phase !== "menu") {
      if (profile === "random") {
        const idx = Math.floor(rng() * U.length);
        if (g.buy(idx)) buyCounts[idx]++;
      } else {
        const w = UPGRADE_WEIGHTS[profile] || UPGRADE_WEIGHTS.auto;
        const sorted = U.map((u, k) => [
          k,
          g.levels[k] >= u.max ? Infinity : cost(u, g.levels[k]) / w[k],
        ]).sort((a, b) => a[1] - b[1]);
        if (g.buy(sorted[0][0])) {
          buyCounts[sorted[0][0]]++;
        } else if (g.canOvercharge) {
          if (profile === "defense" && g.life < g.max * 0.7 && typeof g.buyFortify === "function") {
            g.buyFortify();
          } else {
            g.buyOvercharge();
          }
        }
      }

      if (focusTreasure && g.phase === "battle") {
        const tr = g.mobs.active.find((b) => b.live && b.kind === "treasure");
        if (tr && typeof g.focusTarget === "function") g.focusTarget(tr.x, tr.y);
      }

      if (useShrines && g.phase === "battle" && g.link.cooldown <= 0 && g.mobs.active.length) {
        if (connect(g, shrineIdx++ % 3)) shrineUses++;
      }

      if (g.phase === "battle") {
        const bossTelegraph = g.mobs.active.some((b) => b.live && b.kind === "boss" && b.telegraph > 0);
        if (bossTelegraph && useShrines) {
          g.pulse();
        } else if (g.mobs.active.length > 0 && (g.mode === 2 || g.mobs.active.length > 5)) {
          g.pulse();
        }
        if (useUlt && typeof g.activateUltimate === "function" && g.specUltimateUnlocked && g.specUltCd <= 0 && g.mobs.active.length >= 2) {
          g.activateUltimate();
        }
      }
    }
    g.tick(1 / 60);
  }

  const rs = g.lastRunSummary;
  const spent = rs?.goldSpent || { upgrades: 0, overcharge: 0, fortify: 0, gamble: 0 };
  const goldSpentTotal = spent.upgrades + spent.overcharge + spent.fortify + spent.gamble;
  const totalDmg = Math.max(1, g.report.damage);
  const elDmg = rs?.elementDamage || 0;
  const fuDmg = rs?.fusionDamage || 0;
  const spDmg = rs?.specDamage || 0;
  const shDmg = rs?.shrineDamage || 0;
  const twDmg = Math.max(0, totalDmg - elDmg - fuDmg - spDmg - shDmg);
  const missedTr = g.analytics?.missedTreasures || 0;
  const caughtTr = g.report.jackpots || 0;
  const bossDeaths = g.phase === "lost" && g.boss ? g.bossIndex : -1;

  return {
    won: g.phase === "won",
    wave: g.wave,
    sec: g.clock,
    cr: g.earned,
    goldEarned: g.report.gold,
    goldSpent: goldSpentTotal,
    buyCounts,
    pickedCards,
    el,
    spec: g.spec || "none",
    bossDeaths,
    bossKillTimes: g.analytics?.bossKillTimes || {},
    shrineUses,
    dmg: { tower: twDmg, element: elDmg, fusion: fuDmg, spec: spDmg, shrine: shDmg },
    caughtTr,
    missedTr,
    fusions: (g.activeFusions || []).length,
  };
}

function summarize(label, runs) {
  const n = runs.length || 1;
  const wins = runs.filter((r) => r.won).length;
  const lost = runs.filter((r) => !r.won);
  const waveDeaths = {};
  const cardPicks = {};
  const elStats = Array.from({ length: 6 }, () => ({ n: 0, wins: 0 }));
  const specStats = {};
  const bossDeathCounts = {};
  const bossKillSums = {};
  const buyTotals = [0, 0, 0, 0, 0, 0];
  let sumDmg = { tower: 0, element: 0, fusion: 0, spec: 0, shrine: 0 };
  let caught = 0, missed = 0, fusionsSum = 0, secSum = 0, crSum = 0, goldESum = 0, goldSSum = 0, shrineSum = 0;

  for (const r of runs) {
    if (!r.won) waveDeaths[r.wave] = (waveDeaths[r.wave] || 0) + 1;
    for (const c of r.pickedCards) cardPicks[c] = (cardPicks[c] || 0) + 1;
    elStats[r.el].n++;
    if (r.won) elStats[r.el].wins++;
    specStats[r.spec] ??= { n: 0, wins: 0 };
    specStats[r.spec].n++;
    if (r.won) specStats[r.spec].wins++;
    if (r.bossDeaths >= 0) {
      const bn = bosses[r.bossDeaths] || `boss_${r.bossDeaths}`;
      bossDeathCounts[bn] = (bossDeathCounts[bn] || 0) + 1;
    }
    for (const [k, v] of Object.entries(r.bossKillTimes)) {
      bossKillSums[k] ??= { sum: 0, n: 0 };
      bossKillSums[k].sum += v;
      bossKillSums[k].n++;
    }
    for (let i = 0; i < 6; i++) buyTotals[i] += r.buyCounts[i];
    sumDmg.tower += r.dmg.tower;
    sumDmg.element += r.dmg.element;
    sumDmg.fusion += r.dmg.fusion;
    sumDmg.spec += r.dmg.spec;
    sumDmg.shrine += r.dmg.shrine;
    caught += r.caughtTr;
    missed += r.missedTr;
    fusionsSum += r.fusions;
    secSum += r.sec;
    crSum += r.cr;
    goldESum += r.goldEarned;
    goldSSum += r.goldSpent;
    shrineSum += r.shrineUses;
  }

  const dmgAll = Math.max(1, sumDmg.tower + sumDmg.element + sumDmg.fusion + sumDmg.spec + sumDmg.shrine);
  const topCards = Object.entries(cardPicks).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, cnt]) => ({ id: Number(id), rate: +(cnt / n).toFixed(2) }));
  const bossAvgKill = Object.fromEntries(Object.entries(bossKillSums).map(([k, v]) => [k, +(v.sum / v.n).toFixed(1)]));

  return {
    label,
    runs: n,
    winRate: +(wins / n).toFixed(3),
    avgWave: +(runs.reduce((a, r) => a + r.wave, 0) / n).toFixed(2),
    avgDeathWave: lost.length ? +(lost.reduce((a, r) => a + r.wave, 0) / lost.length).toFixed(2) : null,
    avgSec: +(secSum / n).toFixed(1),
    avgCrystals: Math.round(crSum / n),
    avgGoldEarned: Math.round(goldESum / n),
    avgGoldSpent: Math.round(goldSSum / n),
    avgShrineUses: +(shrineSum / n).toFixed(1),
    avgFusions: +(fusionsSum / n).toFixed(2),
    treasureCatchRate: caught + missed > 0 ? +(caught / (caught + missed)).toFixed(3) : null,
    caughtTr: caught,
    missedTr: missed,
    avgBuyCounts: buyTotals.map((x) => +(x / n).toFixed(1)),
    damageShare: {
      tower: +(sumDmg.tower / dmgAll).toFixed(3),
      element: +(sumDmg.element / dmgAll).toFixed(3),
      fusion: +(sumDmg.fusion / dmgAll).toFixed(3),
      spec: +(sumDmg.spec / dmgAll).toFixed(3),
      shrine: +(sumDmg.shrine / dmgAll).toFixed(3),
    },
    elementWinRate: elStats.map((e, i) => ({ el: i, runs: e.n, winRate: e.n ? +(e.wins / e.n).toFixed(2) : 0 })),
    specWinRate: Object.fromEntries(Object.entries(specStats).map(([k, v]) => [k, { n: v.n, winRate: +(v.wins / v.n).toFixed(2) }])),
    bossDeathCounts,
    bossAvgKill,
    topCards,
    waveDeaths,
  };
}

function runGroup(label, count, cfgFn) {
  const runs = [];
  for (let i = 0; i < count; i++) {
    const cfg = cfgFn(i);
    runs.push(runOne(cfg));
  }
  return summarize(label, runs);
}

const t0 = performance.now();
const groups = [];

// Allocate seeds cleanly across profiles & tiers while hitting >= BASE_SEEDS total runs!
const perProfile = Math.max(2, Math.floor(BASE_SEEDS / 16));
const perTier = Math.max(2, Math.floor(BASE_SEEDS / 20));
const perHeat = Math.max(2, Math.floor(BASE_SEEDS / 24));
const perMode = Math.max(2, Math.floor(BASE_SEEDS / 16));

// 1. 8 Profiles on Sefer (meta=0, gear=-1)
for (const profile of PROFILES) {
  groups.push(runGroup(`profile:${profile}|meta0|heat0|sefer`, perProfile, (i) => ({
    profile, mode: 0, heat: 0, meta: 0, gear: -1, el: i % 6, seed: 1000 + i * 31 + profile.length,
  })));
}

// 2. Meta Tiers with optimized & auto
const TIERS = [
  ["meta0", 0, -1],
  ["early", 2, 0],
  ["mid", 5, 2],
  ["late", 8, 3],
  ["max", 10, 5],
];
for (const [name, meta, gear] of TIERS) {
  groups.push(runGroup(`tier:${name}|optimized|heat0|sefer`, perTier, (i) => ({
    profile: "optimized", mode: 0, heat: 0, meta, gear, el: i % 6, seed: 2000 + i * 47 + meta * 7,
  })));
}

// 3. Heat 0..5 with late (meta=8, gear=3) optimized
for (let heat = 0; heat <= 5; heat++) {
  groups.push(runGroup(`heat:${heat}|late|optimized|sefer`, perHeat, (i) => ({
    profile: "optimized", mode: 0, heat, meta: 8, gear: 3, el: i % 6, seed: 3000 + i * 53 + heat * 13,
  })));
}

// 4. Modes: Çetin (4), Boss Akını (2) at meta0/mid/late, Sonsuz (1, cap W60)
groups.push(runGroup(`mode:cetin|meta0|optimized`, perMode, (i) => ({
  profile: "optimized", mode: 4, heat: 0, meta: 0, gear: -1, el: i % 6, seed: 4000 + i * 29,
})));
groups.push(runGroup(`mode:bossrush|meta0|optimized`, perMode, (i) => ({
  profile: "optimized", mode: 2, heat: 0, meta: 0, gear: -1, el: i % 6, seed: 5000 + i * 37,
})));
groups.push(runGroup(`mode:bossrush|late|optimized`, perMode, (i) => ({
  profile: "optimized", mode: 2, heat: 0, meta: 8, gear: 3, el: i % 6, seed: 5500 + i * 41,
})));
groups.push(runGroup(`mode:endless_w60|late|optimized`, Math.max(2, Math.floor(perMode / 2)), (i) => ({
  profile: "optimized", mode: 1, heat: 0, meta: 8, gear: 3, el: i % 6, seed: 6000 + i * 61, maxWave: 60,
})));

const totalRuns = groups.reduce((s, g) => s + g.runs, 0);

// === PHASE 9 PERFORMANCE BENCHMARK ===
const benchSave = fresh();
benchSave.levels.fill(8);
benchSave.equipped.fill(3);
const bg = new Game(benchSave);
bg.start(false, 9999);
bg.wave = 18;
bg.cards = new Set([0, 1, 2, 3, 12, 13, 14, 15, 18, 20, 21, 24, 29, 30, 31]);
bg.levels = [12, 12, 4, 8, 4, 4];
bg.spawn = 9999;
for (let i = 0; i < 325; i++) {
  const b = bg.enemy(i % 5 === 0 ? "tank" : i % 7 === 0 ? "splitter" : "swarm");
  b.max = b.hp = 1e6;
  const a = (i / 325) * Math.PI * 2;
  const r = 110 + (i % 10) * 24;
  b.x = Math.cos(a) * r;
  b.y = Math.sin(a) * r;
}
if (typeof bg.setSpeed === "function") bg.setSpeed(4);
const heapStartMB = +(process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(2);
const frameTimes = [];
for (let f = 0; f < 600; f++) {
  const s0 = performance.now();
  for (let sub = 0; sub < 4; sub++) {
    bg.tick(1 / 60);
    if (sub === 0 && bg.burst <= 0) bg.pulse();
  }
  frameTimes.push(performance.now() - s0);
  if (bg.mobs.active.length < 300) {
    for (let k = 0; k < 30; k++) {
      const b = bg.enemy("swarm");
      b.max = b.hp = 1e6;
    }
  }
}
const heapEndMB = +(process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(2);
frameTimes.sort((a, b) => a - b);
const avgMs = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
const p95Ms = frameTimes[Math.floor(frameTimes.length * 0.95)];
const p99Ms = frameTimes[Math.floor(frameTimes.length * 0.99)];

const endlessSafety = [500, 1000].map((w) => {
  const h = hpFor("boss", w);
  const gVal = goldFor("boss", w);
  const cVal = cost(U[0], w);
  return {
    wave: w,
    bossHp: h,
    bossGold: gVal,
    upgradeCost: cVal,
    finite: Number.isFinite(h) && Number.isFinite(gVal) && Number.isFinite(cVal) && !Number.isNaN(h),
  };
});

const benchmark = {
  enemiesSeeded: 325,
  frames: 600,
  speedMult: 4,
  avgFrameMs: +avgMs.toFixed(3),
  p95FrameMs: +p95Ms.toFixed(3),
  p99FrameMs: +p99Ms.toFixed(3),
  estSimFps: Math.round(1000 / Math.max(0.001, avgMs)),
  heapStartMB,
  heapEndMB,
  heapDeltaMB: +(heapEndMB - heapStartMB).toFixed(2),
  endlessSafety,
};

const elapsedSec = +((performance.now() - t0) / 1000).toFixed(2);
const report = { generatedAt: new Date().toISOString(), totalRuns, elapsedSec, groups, benchmark };

const outDir = resolve("tools/simulation/reports");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "v7-sim-report.json"), JSON.stringify(report, null, 2));

const csvHead = "label,runs,winRate,avgWave,avgDeathWave,avgSec,avgCrystals,avgGoldEarned,avgGoldSpent,avgShrineUses,avgFusions,treasureCatchRate,dmgTower,dmgElement,dmgFusion,dmgSpec,dmgShrine";
const csvRows = groups.map((g) => [
  g.label, g.runs, g.winRate, g.avgWave, g.avgDeathWave ?? "", g.avgSec, g.avgCrystals, g.avgGoldEarned, g.avgGoldSpent, g.avgShrineUses, g.avgFusions, g.treasureCatchRate ?? "",
  g.damageShare.tower, g.damageShare.element, g.damageShare.fusion, g.damageShare.spec, g.damageShare.shrine,
].join(","));
writeFileSync(join(outDir, "v7-sim-summary.csv"), [csvHead, ...csvRows].join("\n"));

const mdLines = [
  "# Son Mühür V7 Simülasyon & Benchmark Raporu",
  "",
  `- Toplam koşu: **${totalRuns}** | Süre: **${elapsedSec}s** | Tarih: ${report.generatedAt}`,
  "",
  "## Özet Tablo",
  "| Grup | Koşu | Zafer % | Ort. Dalga | Süre | Kristal | Sunak | Füzyon | Hazine % | Hasar (K/E/F/U/S) |",
  "|---|---:|---:|---:|---:|---:|---:|---:|---:|---|",
  ...groups.map((g) =>
    `| ${g.label} | ${g.runs} | ${(g.winRate * 100).toFixed(1)}% | ${g.avgWave} | ${g.avgSec}s | ${g.avgCrystals} | ${g.avgShrineUses} | ${g.avgFusions} | ${g.treasureCatchRate !== null ? (g.treasureCatchRate * 100).toFixed(0) + "%" : "—"} | ${Math.round(g.damageShare.tower*100)}/${Math.round(g.damageShare.element*100)}/${Math.round(g.damageShare.fusion*100)}/${Math.round(g.damageShare.spec*100)}/${Math.round(g.damageShare.shrine*100)} |`,
  ),
  "",
  "## Faz 9 Performans Benchmarkı (325+ düşman, 4× hız, 600 kare)",
  `- Ortalama kare: **${benchmark.avgFrameMs} ms** (p95: **${benchmark.p95FrameMs} ms**, p99: **${benchmark.p99FrameMs} ms**)`,
  `- Tahmini simülasyon kapasitesi: **${benchmark.estSimFps} FPS**`,
  `- Bellek (heapUsed): **${benchmark.heapStartMB} MB → ${benchmark.heapEndMB} MB** (Δ ${benchmark.heapDeltaMB} MB)`,
  `- Sonsuz Dalga 500/1000 sonlu kontrolü: ${endlessSafety.map((x) => `W${x.wave}=${x.finite ? "OK" : "FAIL"}`).join(", ")}`,
];
writeFileSync(join(outDir, "v7-sim-report.md"), mdLines.join("\n"));

console.log(`V7 simulation complete: ${totalRuns} runs in ${elapsedSec}s`);
console.log("Benchmark:", JSON.stringify(benchmark));
for (const g of groups) {
  console.log(`${g.label.padEnd(36)} n=${String(g.runs).padStart(3)} win=${(g.winRate*100).toFixed(1).padStart(5)}% avgW=${String(g.avgWave).padStart(5)} cr=${String(g.avgCrystals).padStart(4)} fus=${g.avgFusions} tr=${g.treasureCatchRate ?? "—"}`);
}
