import { build } from "esbuild";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const root = resolve(".");
const tmpBundle = join(tmpdir(), `son-muhur-v9-perf-${process.pid}.mjs`);

const entrySource = `
export { Game, fresh, U, cost, hpFor, goldFor } from "./src/core/game";
export { connect } from "./src/core/shrines";
export { pack, resume, migrateSave } from "./src/core/checkpoint";
export { REALMS } from "./src/data/realms";
export { MAIN_STAGES } from "./src/data/stages";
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

const { Game, fresh, U, hpFor, goldFor, cost, connect, pack, resume, REALMS, MAIN_STAGES } = mod;

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const avg = sum / Math.max(1, sorted.length);
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
  const low1Avg =
    sorted.slice(Math.max(0, Math.floor(sorted.length * 0.99))).reduce((a, b) => a + b, 0) /
    Math.max(1, sorted.length - Math.floor(sorted.length * 0.99));
  return {
    avgMs: +avg.toFixed(3),
    p95Ms: +p95.toFixed(3),
    p99Ms: +p99.toFixed(3),
    simFps: avg > 0 ? Math.round(1000 / avg) : 0,
    onePctLowFps: low1Avg > 0 ? Math.round(1000 / low1Avg) : 0,
  };
}

function benchEnemyLoad(count, frames = 220) {
  const s = fresh();
  s.levels.fill(8);
  s.equipped.fill(3);
  const g = new Game(s);
  g.startStage("r7_s10", 4242);
  g.setSpeed(4);
  g.levels = [18, 16, 6, 12, 4, 4];
  for (const id of [12, 13, 14, 15, 18, 20, 21, 24, 26, 28, 30, 31]) g.cards.add(id);
  g.syncFusions(true);
  g.spec = "stormcaller";
  g.specPath = "a";
  g.specUltimateUnlocked = true;

  const kinds = ["swarm", "tank", "ranged", "splitter", "shielder", "dasher"];
  const archs = ["healer", "bulwark", "stalker", "frost_warden", "gear_drone", "void_blink"];
  for (let i = 0; i < count; i++) {
    const b = g.enemy(kinds[i % kinds.length], false, false);
    b.archetype = archs[i % archs.length];
    b.max = b.hp = 1e8;
    const a = (i / count) * Math.PI * 2;
    const rad = 110 + (i % 7) * 28;
    b.x = Math.cos(a) * rad;
    b.y = Math.sin(a) * rad;
  }

  // Warmup
  for (let i = 0; i < 15; i++) g.tick(1 / 60);

  const heapStart = process.memoryUsage().heapUsed / (1024 * 1024);
  const samples = [];
  for (let f = 0; f < frames; f++) {
    const t0 = performance.now();
    for (let step = 0; step < 4; step++) g.tick(1 / 60);
    if (f % 45 === 0) g.pulse();
    if (f % 60 === 0 && g.link.cooldown <= 0) connect(g, f % 3);
    samples.push(performance.now() - t0);
  }
  const heapEnd = process.memoryUsage().heapUsed / (1024 * 1024);

  return {
    enemies: count,
    frames,
    speed: "4x",
    ...stats(samples),
    heapStartMb: +heapStart.toFixed(2),
    heapEndMb: +heapEnd.toFixed(2),
    heapDeltaMb: +(heapEnd - heapStart).toFixed(2),
  };
}

function benchBossFusion() {
  const s = fresh();
  s.levels.fill(10);
  s.equipped.fill(5);
  const g = new Game(s);
  g.startStage("r7_s10", 777);
  g.setSpeed(4);
  g.levels = [24, 20, 6, 12, 4, 4];
  for (const id of [0, 1, 3, 4, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 26, 28, 29, 30, 31, 33, 34, 36, 37, 38, 39]) {
    g.cards.add(id);
  }
  g.spec = "stormcaller";
  g.specPath = "a";
  g.specUltimateUnlocked = true;
  g.syncFusions(true);
  const boss = g.enemy("boss", false, false);
  boss.v9BossId = "rb_final_seal";
  boss.hp = boss.max = 2e6;
  for (let i = 0; i < 220; i++) {
    const b = g.enemy(i % 3 === 0 ? "tank" : "swarm", false, false);
    b.hp = b.max = 1e6;
    const a = (i / 220) * Math.PI * 2;
    b.x = Math.cos(a) * (120 + (i % 5) * 30);
    b.y = Math.sin(a) * (120 + (i % 5) * 30);
  }

  const heapStart = process.memoryUsage().heapUsed / (1024 * 1024);
  const samples = [];
  for (let f = 0; f < 240; f++) {
    const t0 = performance.now();
    if (f % 30 === 0 && g.specUltCd <= 0) g.activateUltimate();
    if (f % 35 === 0) g.pulse();
    if (f % 45 === 0 && g.link.cooldown <= 0) connect(g, (f / 45) % 3);
    for (let step = 0; step < 4; step++) g.tick(1 / 60);
    samples.push(performance.now() - t0);
  }
  const heapEnd = process.memoryUsage().heapUsed / (1024 * 1024);
  return {
    scenario: "Arkhon + 220 mobs + multi-fusion + ultimate",
    activeFusions: g.activeFusions.length,
    ...stats(samples),
    heapStartMb: +heapStart.toFixed(2),
    heapEndMb: +heapEnd.toFixed(2),
    heapDeltaMb: +(heapEnd - heapStart).toFixed(2),
  };
}

function benchTransitions() {
  const heapStart = process.memoryUsage().heapUsed / (1024 * 1024);
  const samples = [];
  const s = fresh();
  s.levels.fill(5);
  const g = new Game(s);
  const realmStages = REALMS.map((r) => MAIN_STAGES.find((st) => st.realmId === r.id && st.stageNumber === 5));
  for (let i = 0; i < 50; i++) {
    const st = realmStages[i % realmStages.length];
    const t0 = performance.now();
    g.startStage(st.id, 100 + i);
    for (let k = 0; k < 20; k++) g.tick(1 / 60);
    const cp = pack(g);
    const g2 = new Game(fresh());
    resume(g2, cp);
    g2.tick(1 / 60);
    g.resetV7State();
    samples.push(performance.now() - t0);
  }
  const heapEnd = process.memoryUsage().heapUsed / (1024 * 1024);
  return {
    transitions: 50,
    ...stats(samples),
    heapStartMb: +heapStart.toFixed(2),
    heapEndMb: +heapEnd.toFixed(2),
    heapDeltaMb: +(heapEnd - heapStart).toFixed(2),
  };
}

function checkEndlessBounds() {
  const checks = [500, 1000].map((w) => ({
    wave: w,
    bossHp: hpFor("boss", w),
    bossGold: goldFor("boss", w),
    upgradeCost: cost(U[0], Math.min(U[0].max, 24)),
    allFinite:
      Number.isFinite(hpFor("boss", w)) &&
      Number.isFinite(goldFor("boss", w)) &&
      Number.isFinite(cost(U[0], 24)),
  }));
  return checks;
}

const loadResults = [100, 200, 340, 500, 750].map((n) => benchEnemyLoad(n, n >= 500 ? 150 : 220));
const bossFusionResult = benchBossFusion();
const transitionResult = benchTransitions();
const endlessBounds = checkEndlessBounds();

const report = {
  timestamp: new Date().toISOString(),
  node: process.version,
  loadResults,
  bossFusionResult,
  transitionResult,
  endlessBounds,
};

mkdirSync(resolve("tools/simulation/reports"), { recursive: true });
writeFileSync(resolve("tools/simulation/reports/v9-perf.json"), JSON.stringify(report, null, 2));

const md = [
  "# Son Mühür V9 — Performans Benchmark Raporu",
  "",
  `- **Tarih:** ${report.timestamp}`,
  `- **Çalışma Ortamı:** Node ${report.node} (Headless 4× hız simülasyon çekirdeği)`,
  "",
  "## 1. Düşman Yoğunluğu Yük Testi (4× Hız)",
  "| Düşman | Kare | Ort. (ms) | p95 (ms) | p99 (ms) | Sim FPS | 1% Low FPS | Heap Baş (MB) | Heap Son (MB) | Δ Heap |",
  "|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  ...loadResults.map(
    (r) =>
      `| ${r.enemies} | ${r.frames} | ${r.avgMs} | ${r.p95Ms} | ${r.p99Ms} | ${r.simFps} | ${r.onePctLowFps} | ${r.heapStartMb} | ${r.heapEndMb} | ${r.heapDeltaMb >= 0 ? "+" : ""}${r.heapDeltaMb} |`,
  ),
  "",
  "## 2. Final Boss + Çoklu Füzyon Stres Testi",
  `- **Senaryo:** ${bossFusionResult.scenario} (${bossFusionResult.activeFusions} aktif füzyon)`,
  `- **Kare süresi:** Ort. \`${bossFusionResult.avgMs} ms\` · p95 \`${bossFusionResult.p95Ms} ms\` · p99 \`${bossFusionResult.p99Ms} ms\``,
  `- **Simülasyon FPS Kapasitesi:** \`${bossFusionResult.simFps} FPS\` (1% Low: \`${bossFusionResult.onePctLowFps} FPS\`)`,
  `- **Heap:** ${bossFusionResult.heapStartMb} MB → ${bossFusionResult.heapEndMb} MB (Δ ${bossFusionResult.heapDeltaMb >= 0 ? "+" : ""}${bossFusionResult.heapDeltaMb} MB)`,
  "",
  "## 3. 50 Ardışık Harita ↔ Savaş ↔ Checkpoint Geçişi",
  `- **Geçiş süresi:** Ort. \`${transitionResult.avgMs} ms\` · p95 \`${transitionResult.p95Ms} ms\` · p99 \`${transitionResult.p99Ms} ms\``,
  `- **Heap:** ${transitionResult.heapStartMb} MB → ${transitionResult.heapEndMb} MB (Δ ${transitionResult.heapDeltaMb >= 0 ? "+" : ""}${transitionResult.heapDeltaMb} MB)`,
  "",
  "## 4. Sonsuz Mod Taşma Güvenliği (Dalga 500 & 1000)",
  "| Dalga | Boss HP | Boss Altın | Yükseltme Maliyeti | Sonlu (Finite) |",
  "|---:|---:|---:|---:|:---:|",
  ...endlessBounds.map(
    (c) => `| ${c.wave} | ${c.bossHp.toLocaleString("tr-TR")} | ${c.bossGold} | ${c.upgradeCost.toLocaleString("tr-TR")} | ${c.allFinite ? "EVET" : "HAYIR"} |`,
  ),
  "",
  "## Notlar",
  "- Headless çekirdek simülasyonu PixiJS render katmanından bağımsız ölçülür; tarayıcı render FPS'i Playwright E2E raporu (`docs/V9_QA_REPORT.md`) ile birlikte değerlendirilmelidir.",
  "- `Grid.forEach()` ring buffer ve `Pool.get()` / `Body.reset()` sayesinde yüksek yoğunlukta bile kararlı bellek profili korunur.",
].join("\n");

writeFileSync(resolve("docs/V9_PERFORMANCE_REPORT.md"), md);
console.log("[v9-perf] DONE");
console.log(JSON.stringify(report, null, 2));
