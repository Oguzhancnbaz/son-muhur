// Savaş göstergeleri hiçbir ekran boyutunda üst üste binmez; ilk tur ipuçları sırayla çıkar ve bir daha görünmez.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { rmSync } from "node:fs";
const bundle = `.hud-${process.pid}.mjs`;
await build({
  stdin: { contents: `export { Game, fresh } from "./src/core/game"; export { pack } from "./src/core/checkpoint";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: bundle, logLevel: "error",
});
let core;
try {
  core = await import(pathToFileURL(bundle).href);
} finally {
  rmSync(bundle);
}
const { Game, fresh, pack } = core;
/** Boss, kartlar, askerler, uzmanlık ve büyük sayılar aynı anda ekranda. */
function crowded() {
  const save = fresh();
  save.levels.fill(6);
  save.best = 30;
  save.crystals = 5155000;
  const g = new Game(save);
  g.start(false, 7);
  for (let i = 0; i < 60 * 900 && !(g.wave >= 15 && g.boss); i++) {
    if (g.specOffers.length) g.pickSpecialization(g.specOffers[0]);
    if (g.spec && !g.specPath && g.specPathOffered) g.pickSpecPath("a");
    if (g.shrineUpgradeOffers.length) g.pickShrinePath(g.shrineUpgradeOffers[0], "a");
    if (g.offers.length) g.pick(g.offers[0]);
    if (i % 20 === 0) {
      g.hire(0);
      g.hire(1);
      g.buy(i % 6);
      g.pulse();
    }
    g.life = g.max;
    g.tick(1 / 60);
  }
  assert(g.boss, "boss sahnesi kurulamadı");
  g.gold = 1690300;
  g.barrier = 132;
  return g;
}
const g = crowded(),
  cp = pack(g);
const stored = JSON.stringify({ schemaVersion: 9, save: g.save, prefs: { mode: 0, speed: 1, sound: false }, options: {}, checkpoint: cp, checkpoints: { standard: cp, campaign: null } });
const url = pathToFileURL("dist/index.html").href;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  const context = await browser.newContext({ hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((v) => localStorage.setItem("son-muhur:1", v), stored);
  await page.goto(url);
  await page.locator('[data-act="resume"]').first().click();
  await page.waitForSelector("#boss:not([hidden])");
  await page.keyboard.press("p");
  await page.waitForTimeout(500);
  for (const [width, height] of [[320, 640], [360, 740], [390, 844], [430, 932], [740, 360], [844, 390], [673, 841], [768, 1024], [820, 1180], [900, 600], [1024, 768], [1100, 700], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(350);
    // Yazı yeni genişliğe göre yenilenmeden ölçme.
    await page.waitForFunction((small) => document.getElementById("hp").textContent.includes("/") !== small, width <= 660 || height <= 450, { timeout: 5000 });
    const bad = await page.evaluate(() => {
      const names = ["header .health", "header .wave", "header nav", ".funds b:nth-child(1)", ".funds b:nth-child(2)", "[data-act=hire0]", "[data-act=hire1]", "#power", "#deck", "#specSkill", "#boss", ".abilities", ".ultimate", "#sinks"];
      const list = names.map((n) => [n, document.querySelector(".hud " + n)]).filter(([, e]) => e?.checkVisibility()).map(([n, e]) => [n, e.getBoundingClientRect(), e]);
      const out = [];
      list.forEach(([n, a, e], i) => {
        if (a.right > innerWidth + 1 || a.left < -1 || a.bottom > innerHeight + 1) out.push(n + " ekrandan taşıyor");
        for (const [m, b] of list.slice(i + 1))
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(n + " ile " + m);
        for (const t of e.querySelectorAll("strong, small")) {
          const r = t.getBoundingClientRect();
          if (r.width && getComputedStyle(t).overflow === "visible" && (r.right > a.right + 1 || t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).display !== "inline")) out.push(n + " yazısı taşıyor: " + t.textContent);
        }
      });
      return out;
    });
    assert.deepEqual(bad, [], `${width}x${height}`);
  }
  await context.close();
  // Klavye: ipucu tuşu gösterir, A asker alır, N sonraki dalgayı çağırır, rehber simgelidir.
  const keyboard = (async () => {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    await page.locator('[data-act="start"]:visible').first().click();
    await page.waitForFunction(() => !document.querySelector("#coach").hidden, null, { timeout: 40000 });
    assert(await page.locator("#coach .key svg").count());
    await page.locator('[data-act="speed"]:visible').first().click();
    await page.locator('[data-act="speed"]:visible').first().click();
    await page.locator('[data-act="next"]:visible').first().waitFor({ timeout: 60000 });
    await page.keyboard.press("n");
    await page.locator('[data-act="next"]:visible').first().waitFor({ state: "hidden", timeout: 1500 });
    const text = (id) => page.evaluate((i) => document.getElementById(i).textContent, id);
    const before = await text("ally0");
    await page.waitForFunction(() => +document.getElementById("gold").textContent >= 65, null, { timeout: 60000 });
    await page.keyboard.press("a");
    await page.waitForFunction((b) => document.getElementById("ally0").textContent !== b, before, { timeout: 5000 });
    await page.keyboard.press("Escape");
    await page.locator(".howto > summary").click();
    assert.equal(await page.locator(".howto .key svg").count(), 15);
    await page.context().close();
  })();
  keyboard.catch(() => {});
  const novice = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  novice.on("pageerror", (e) => errors.push(e.message));
  await novice.goto(url);
  await novice.locator('[data-act="start"]:visible').first().click();
  const seen = [];
  for (const until = Date.now() + 75000; Date.now() < until && seen.length < 3; ) {
    const act = await novice.evaluate(() => (document.querySelector("#coach").hidden ? "" : document.querySelector("#coach").dataset.act));
    if (act) {
      assert(!seen.includes(act), "ipucu yinelendi: " + act);
      seen.push(act);
      await novice.evaluate((a) => document.querySelector(`[data-act="${a}"]`).click(), act);
      await novice.waitForFunction((a) => document.querySelector("#coach").dataset.act !== a, act);
    }
    await novice.waitForTimeout(150);
  }
  assert.equal(seen.length, 3, "görülen ipuçları: " + seen);
  assert(seen.includes("shrine0") && seen.some((a) => a.startsWith("buy")));
  const tips = await novice.evaluate(() => JSON.parse(localStorage.getItem("son-muhur:1")).prefs.tips);
  assert(tips.length >= 3);
  await keyboard;
  assert.deepEqual(errors, []);
  console.log("Göstergeler on dört boyutta ayrı, ipuçları:", seen.join(", "));
} finally {
  await browser.close();
}
