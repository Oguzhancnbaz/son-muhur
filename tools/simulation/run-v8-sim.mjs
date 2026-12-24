import { build } from "esbuild";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir, availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const root = resolve(".");

function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const OPT_WEIGHTS = [1.15, 1.15, 0.2, 0.48, 3.0, 2.8];
const OPT_CARDS = new Set([
  0, 1, 3, 5, 7, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 26, 28, 29, 30,
  31, 32, 33, 34, 35, 36, 38, 39,
]);

function chooseCard(g, rng) {
  const offers = g.offers;
  if (!offers.length) return -1;
  // Prefer card that immediately unlocks a fusion via read-only getFusionHints!
  if (typeof g.getFusionHints === "function") {
    for (const id of offers) {
      const hints = g.getFusionHints(id);
      if (hints.some((h) => h.wouldUnlockNow)) return id;
    }
  }
  const match = offers.find((id) => OPT_CARDS.has(id));
  return match !== undefined ? match : offers[Math.floor(rng() * offers.length)];
}

function runOne(mod, cfg) {
  const { Game, fresh, cost, U, connect } = mod;
  const s = fresh();
  if (Array.isArray(cfg.levels)) {
    for (let i = 0; i < s.levels.length && i < cfg.levels.length; i++) {
      s.levels[i] = cfg.levels[i];
    }
  } else if (typeof cfg.meta === "number") {
    s.levels.fill(cfg.meta);
  }
  if (typeof cfg.gear === "number" && cfg.gear >= 0) {
    s.equipped.fill(cfg.gear);
  }
  const g = new Game(s);
  g.mode = cfg.mode ?? 0;
  g.heat = cfg.heat ?? 0;
  g.element = cfg.el ?? 0;
  g.features.routes = cfg.routePolicy !== "off";

  const rng = makeRng(cfg.seed);
  g.drawRandom = rng;

  let firstFusionWave = null;
  g.onEvent((ev) => {
    if (ev.type === "fusionUnlocked" && firstFusionWave === null) {
      firstFusionWave = g.wave;
    }
  });

  g.start(false, cfg.seed);
  if (g.activeFusions.length > 0 && firstFusionWave === null) {
    firstFusionWave = g.wave;
  }

  let shrineIdx = 0;
  const maxFrames = 60 * 900;

  for (let i = 0; i < maxFrames && g.life && g.phase !== "won"; i++) {
    // 1. Card draft
    if (g.offers.length) {
      const c = chooseCard(g, rng);
      if (c >= 0) g.pick(c);
    }
    // 2. Spec & path
    if (g.specOffers.length) {
      const pref = g.specOffers.includes("stormcaller")
        ? "stormcaller"
        : g.specOffers[0];
      g.pickSpecialization(pref);
    }
    if (g.spec && !g.specPath && g.specPathOffered) {
      g.pickSpecPath("a");
    }
    // 3. Shrine upgrade paths
    while (g.shrineUpgradeOffers.length) {
      const si = g.shrineUpgradeOffers[0];
      g.pickShrinePath(si, "a");
    }
    // 4. V8 Route selection (actually executed!)
    if (g.features.routes && g.routeOffers.length) {
      const targetKind = cfg.routePolicy === "risky" ? "risky" : "safe";
      const pick =
        g.routeOffers.find((o) => o.kind === targetKind) ?? g.routeOffers[0];
      g.pickRoute(pick.id);
    }

    if (i % 18 === 0 && g.phase !== "menu") {
      const sorted = U.map((u, k) => [
        k,
        g.levels[k] >= u.max
          ? Infinity
          : cost(u, g.levels[k]) / OPT_WEIGHTS[k],
      ]).sort((a, b) => a[1] - b[1]);
      if (!g.buy(sorted[0][0]) && g.canOvercharge) {
        if (
          g.activeRoute?.objective === "no_hp_loss_waves" &&
          g.barrier < g.maxBarrier * 0.5 &&
          g.gold >= g.fortifyCost()
        ) {
          g.buyFortify();
        } else {
          g.buyOvercharge();
        }
      }

      if (g.phase === "battle") {
        const tr = g.mobs.active.find((b) => b.live && b.kind === "treasure");
        if (tr) g.focusTarget(tr.x, tr.y);

        if (g.link.cooldown <= 0 && g.mobs.active.length) {
          connect(g, shrineIdx++ % 3);
        }

        const bossTelegraph = g.mobs.active.some(
          (b) => b.live && b.kind === "boss" && b.telegraph > 0,
        );
        const wantEcho =
          g.link.remaining > 0 &&
          !g.link.echoed &&
          (g.activeRoute?.objective === "shrine_echoes" ||
            g.activeRoute?.objective === "boss_interrupt");
        if (bossTelegraph) {
          if (g.link.remaining <= 0 && g.link.cooldown <= 0)
            connect(g, shrineIdx++ % 3);
          g.pulse();
        } else if (wantEcho && g.mobs.active.length > 0) {
          g.pulse();
        } else if (g.mobs.active.length > 0 && (g.mode === 2 || g.mobs.active.length > 5)) {
          g.pulse();
        }

        if (
          g.specUltimateUnlocked &&
          g.specUltCd <= 0 &&
          g.mobs.active.length >= 2
        ) {
          g.activateUltimate();
        }
      }
    }
    g.tick(1 / 60);
  }

  const routes = g.routeHistory || [];
  const routeWins = routes.filter((r) => r.success).length;
  const routeGold = routes.reduce((a, r) => a + r.grantedGold, 0);
  const routeCr = routes.reduce((a, r) => a + r.grantedCrystals, 0);

  return {
    won: g.phase === "won",
    wave: g.wave,
    sec: g.clock,
    cr: g.earned,
    fusions: g.activeFusions.length,
    firstFusionWave,
    routesTotal: routes.length,
    routeWins,
    routeGold,
    routeCr,
    routeByObj: routes.map((r) => ({ obj: r.objective, ok: r.success })),
  };
}

if (!isMainThread) {
  const { bundleUrl, tasks } = workerData;
  const mod = await import(bundleUrl);
  const results = tasks.map((t) => ({ id: t.id, res: runOne(mod, t.cfg) }));
  parentPort.postMessage(results);
} else {
  const args = process.argv.slice(2);
  const seedsArg = args.find((a) => a.startsWith("--seeds="));
  const tagArg = args.find((a) => a.startsWith("--tag="));
  const N = Math.max(10, Number(seedsArg?.split("=")[1] || 100));
  const TAG = tagArg?.split("=")[1] || "report";

  const tmpOut = join(tmpdir(), `son-muhur-v8-sim-${process.pid}.mjs`);
  const entrySource = `
export { Game, fresh, cost, U } from "./src/core/game";
export { connect } from "./src/core/shrines";
`;
  await build({
    stdin: { contents: entrySource, resolveDir: root, loader: "ts" },
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: tmpOut,
    logLevel: "silent",
  });
  const bundleUrl = pathToFileURL(tmpOut).href;

  // Deterministic shared seed list across ALL groups for exact matched-seed comparison
  const SEEDS = Array.from({ length: N }, (_, i) => 5000 + i * 37);

  const GROUPS = [];
  const addGroup = (name, cfgBase, count = N) => {
    GROUPS.push({ name, cfgBase, count });
  };

  // 1. Core matched-seed A/B/C: V7.1 baseline vs V8 Safe vs V8 Risky across meta0, early, mid
  const TIERS = [
    ["meta0", { meta: 0, gear: -1 }],
    ["early", { meta: 2, gear: 0 }],
    ["mid", { meta: 5, gear: 2 }],
  ];
  for (const [tierName, tierCfg] of TIERS) {
    for (const policy of ["off", "safe", "risky"]) {
      const label =
        policy === "off"
          ? `v7.1|${tierName}`
          : `v8_${policy}|${tierName}`;
      addGroup(label, { ...tierCfg, mode: 0, heat: 0, routePolicy: policy }, N);
    }
  }

  // 2. Meta jump ablation study (exact same N seeds, V7.1 baseline)
  const mkLevels = (idxs, lvl) => {
    const arr = Array(21).fill(0);
    for (const i of idxs) arr[i] = lvl;
    return arr;
  };
  addGroup("ablation|gear0_only", { levels: mkLevels([], 0), gear: 0, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|offense_meta2", { levels: mkLevels([0, 3, 4, 5, 6, 7, 8], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|defense_meta2", { levels: mkLevels([1, 9, 10, 11, 12, 13, 14], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|economy_meta2", { levels: mkLevels([2, 15, 16, 17, 18, 19, 20], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|all_meta2_no_gear", { meta: 2, gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|meta1_only_hp", { levels: mkLevels([1], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|meta16_startgold", { levels: mkLevels([16], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);
  addGroup("ablation|meta0_dmg_only", { levels: mkLevels([0], 2), gear: -1, mode: 0, heat: 0, routePolicy: "off" }, N);

  // 3. Guardrails: other modes & Heat 3/4 (40 seeds each)
  const G_N = Math.min(N, 40);
  addGroup("guard|cetin_meta0", { meta: 0, gear: -1, mode: 4, heat: 0, routePolicy: "off" }, G_N);
  addGroup("guard|bossrush_late", { meta: 8, gear: 3, mode: 2, heat: 0, routePolicy: "off" }, G_N);
  addGroup("guard|heat3_late", { meta: 8, gear: 3, mode: 0, heat: 3, routePolicy: "off" }, G_N);
  addGroup("guard|heat4_late", { meta: 8, gear: 3, mode: 0, heat: 4, routePolicy: "off" }, G_N);

  const allTasks = [];
  for (let gi = 0; gi < GROUPS.length; gi++) {
    const grp = GROUPS[gi];
    for (let i = 0; i < grp.count; i++) {
      allTasks.push({
        id: `${gi}:${i}`,
        gi,
        cfg: { ...grp.cfgBase, seed: SEEDS[i], el: i % 6 },
      });
    }
  }

  const t0 = performance.now();
  const numWorkers = Math.max(1, Math.min(8, (availableParallelism?.() ?? 4) - 1));
  const chunks = Array.from({ length: numWorkers }, () => []);
  for (let i = 0; i < allTasks.length; i++) {
    chunks[i % numWorkers].push(allTasks[i]);
  }

  const grouped = GROUPS.map(() => []);
  try {
    await Promise.all(
      chunks
        .filter((c) => c.length > 0)
        .map(
          (tasks) =>
            new Promise((res, rej) => {
              const w = new Worker(new URL(import.meta.url), {
                workerData: { bundleUrl, tasks },
              });
              w.on("message", (msgs) => {
                for (const m of msgs) {
                  const gi = Number(m.id.split(":")[0]);
                  grouped[gi].push(m.res);
                }
              });
              w.on("error", rej);
              w.on("exit", (code) =>
                code === 0 ? res() : rej(new Error(`Worker exit ${code}`)),
              );
            }),
        ),
    );
  } finally {
    rmSync(tmpOut, { force: true });
  }

  const summaries = GROUPS.map((grp, gi) => {
    const runs = grouped[gi];
    const n = runs.length;
    const wins = runs.filter((r) => r.won).length;
    const lost = runs.filter((r) => !r.won);
    const avgWave = +(runs.reduce((a, r) => a + r.wave, 0) / n).toFixed(2);
    const avgDeathWave = lost.length
      ? +(lost.reduce((a, r) => a + r.wave, 0) / lost.length).toFixed(2)
      : null;
    const avgSec = +(runs.reduce((a, r) => a + r.sec, 0) / n).toFixed(1);
    const avgCr = +(runs.reduce((a, r) => a + r.cr, 0) / n).toFixed(1);
    const crPerMin = +(avgCr / Math.max(0.01, avgSec / 60)).toFixed(1);
    const avgFusions = +(runs.reduce((a, r) => a + r.fusions, 0) / n).toFixed(2);
    const fWaves = runs
      .map((r) => r.firstFusionWave)
      .filter((w) => w !== null);
    const avgFirstFusionWave = fWaves.length
      ? +(fWaves.reduce((a, w) => a + w, 0) / fWaves.length).toFixed(2)
      : null;
    const routesTotal = runs.reduce((a, r) => a + r.routesTotal, 0);
    const routeWins = runs.reduce((a, r) => a + r.routeWins, 0);
    const routeSuccessRate =
      routesTotal > 0 ? +(routeWins / routesTotal).toFixed(3) : null;
    const avgRouteGold = +(
      runs.reduce((a, r) => a + r.routeGold, 0) / n
    ).toFixed(1);
    const avgRouteCr = +(
      runs.reduce((a, r) => a + r.routeCr, 0) / n
    ).toFixed(1);
    const byObj = {};
    for (const r of runs) {
      for (const o of r.routeByObj) {
        byObj[o.obj] ??= { n: 0, ok: 0 };
        byObj[o.obj].n++;
        if (o.ok) byObj[o.obj].ok++;
      }
    }
    return {
      label: grp.name,
      runs: n,
      winRate: +(wins / n).toFixed(3),
      avgWave,
      avgDeathWave,
      avgSec,
      avgCrystals: avgCr,
      crystalsPerMin: crPerMin,
      routeSuccessRate,
      routesTotal,
      avgRouteGold,
      avgRouteCr,
      avgFusions,
      avgFirstFusionWave,
      routeByObj: byObj,
    };
  });

  const elapsed = +((performance.now() - t0) / 1000).toFixed(2);
  const reportDir = resolve("tools/simulation/reports");
  mkdirSync(reportDir, { recursive: true });

  const baseName = TAG === "report" ? "v8-sim-report" : `v8-sim-${TAG}`;
  writeFileSync(
    join(reportDir, `${baseName}.json`),
    JSON.stringify(
      { generatedAt: new Date().toISOString(), seeds: N, totalRuns: allTasks.length, elapsedSec: elapsed, summaries },
      null,
      2,
    ),
  );

  const csvHeader = [
    "group", "runs", "winRate", "avgWave", "avgDeathWave", "avgSec",
    "avgCrystals", "crystalsPerMin", "routeSuccessRate", "avgRouteGold",
    "avgRouteCr", "avgFusions", "avgFirstFusionWave",
  ].join(",");
  const csvRows = summaries.map((s) =>
    [
      s.label, s.runs, s.winRate, s.avgWave, s.avgDeathWave ?? "",
      s.avgSec, s.avgCrystals, s.crystalsPerMin, s.routeSuccessRate ?? "",
      s.avgRouteGold, s.avgRouteCr, s.avgFusions, s.avgFirstFusionWave ?? "",
    ].join(","),
  );
  writeFileSync(
    join(reportDir, TAG === "report" ? "v8-sim-summary.csv" : `v8-sim-${TAG}.csv`),
    [csvHeader, ...csvRows].join("\n"),
  );

  const md = [
    `# Son Mühür V8 — Mühür Yolları Denge & Ablasyon Raporu (${TAG})`,
    "",
    `- Eşleşmiş seed sayısı: **${N}** | Toplam koşu: **${allTasks.length}** | Süre: **${elapsed}s** (${numWorkers} işçi) | Tarih: ${new Date().toISOString()}`,
    "",
    "## Özet Tablo",
    "| Grup | Koşu | Zafer % | Ölüm Dalga | Süre | Kr/dk | Rota Başarı % | Füzyon | İlk Füzyon W |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...summaries.map(
      (s) =>
        `| ${s.label} | ${s.runs} | ${(s.winRate * 100).toFixed(1)}% | ${s.avgDeathWave ?? "—"} | ${s.avgSec}s | ${s.crystalsPerMin} | ${s.routeSuccessRate === null ? "—" : (s.routeSuccessRate * 100).toFixed(1) + "%"} | ${s.avgFusions} | ${s.avgFirstFusionWave ?? "—"} |`,
    ),
    "",
  ].join("\n");
  writeFileSync(join(reportDir, `${baseName}.md`), md);

  console.log(`V8 sim (${TAG}) complete: ${allTasks.length} runs in ${elapsed}s (${numWorkers} workers)`);
  for (const s of summaries) {
    console.log(
      `${s.label.padEnd(26)} n=${String(s.runs).padStart(3)} win=${(s.winRate * 100).toFixed(1).padStart(5)}% deathW=${String(s.avgDeathWave ?? "-").padStart(5)} sec=${String(s.avgSec).padStart(5)} cr/m=${String(s.crystalsPerMin).padStart(5)} rt=${s.routeSuccessRate === null ? "  —  " : ((s.routeSuccessRate * 100).toFixed(1) + "%").padStart(5)} fus=${s.avgFusions.toFixed(2)} firstW=${s.avgFirstFusionWave ?? "-"}`,
    );
  }
}
