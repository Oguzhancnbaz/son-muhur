// Telefon grafik belleğini geri aldığında (WebGL bağlam kaybı) oyun durmalı, sahneyi geri getirmeli, getiremezse yeniden yükleme önermeli.
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
async function open() {
  const context = await browser.newContext({ viewport: { width: 360, height: 673 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.canvases = [];
    window.blocked = false;
    const create = Document.prototype.createElement;
    Document.prototype.createElement = function (n, ...r) {
      const e = create.call(this, n, ...r);
      if (n === "canvas") canvases.push(e);
      return e;
    };
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...r) {
      if (blocked && /^webg/.test(type)) return null;
      const c = get.call(this, type, ...r);
      if (type === "webgl2" && c && this.id === "world") window.gl = c;
      return c;
    };
  });
  await page.goto(pathToFileURL("dist/index.html").href);
  await page.locator('[data-act="start"]:visible').first().tap({ timeout: 30000 });
  await page.waitForFunction(() => +document.getElementById("gold").textContent > 0, null, { timeout: 30000 });
  return page;
}
const lose = (page) => page.evaluate(() => (window.ext = gl.getExtension("WEBGL_lose_context")).loseContext());
const left = (page) => page.evaluate(() => document.getElementById("wave").parentElement.textContent);
/** Tuvalin ortasında çizim var mı: sahne düz renkse kaybolmuştur. */
const drawn = async (page) => (await page.screenshot({ clip: { x: 60, y: 230, width: 240, height: 200 } })).length;
const veil = (page) => page.locator("#veil");
try {
  await Promise.all([
    (async () => {
      const page = await open();
      const mb = await page.evaluate(() => canvases.reduce((t, c) => t + c.width * c.height * 4, 0) / 1048576);
      assert(mb < 30, "telefonda hazırlanan çizimler çok büyük: " + mb.toFixed(0) + " MB");
      const before = await drawn(page);
      await lose(page);
      await veil(page).waitFor({ timeout: 3000 });
      const frozen = await left(page);
      await page.waitForTimeout(700);
      assert.equal(await left(page), frozen, "görüntü yokken oyun ilerledi");
      await page.evaluate(() => ext.restoreContext());
      await veil(page).waitFor({ state: "detached", timeout: 5000 });
      await page.waitForTimeout(600);
      assert((await drawn(page)) > before * 0.4, "geri verilen bağlamda sahne çizilmedi");
      console.log("Bağlam geri verildi: oyun bekledi, sahne geldi.", mb.toFixed(0) + " MB çizim");
    })(),
    (async () => {
      const page = await open();
      const before = await drawn(page);
      await lose(page);
      await veil(page).waitFor({ timeout: 3000 });
      await veil(page).waitFor({ state: "detached", timeout: 12000 });
      await page.waitForTimeout(800);
      assert((await drawn(page)) > before * 0.4, "yeni tuvalde sahne çizilmedi");
      assert.equal(await page.locator("canvas#world").count(), 1);
      const old = await left(page);
      await page.waitForFunction((t) => document.getElementById("wave").parentElement.textContent !== t, old, { timeout: 8000 });
      console.log("Bağlam geri verilmedi: yeni tuval kuruldu, oyun sürdü.");
    })(),
    (async () => {
      const page = await open();
      await page.waitForTimeout(1500);
      await page.evaluate(() => (blocked = true));
      await lose(page);
      const again = page.locator('#veil button:visible');
      await again.waitFor({ timeout: 25000 });
      await again.tap();
      await page.locator('[data-act="resume"]:visible').first().waitFor({ timeout: 30000 });
      console.log("Grafik kapalı kaldı: yeniden yükleme önerildi, kayıt duruyor.");
    })(),
  ]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
