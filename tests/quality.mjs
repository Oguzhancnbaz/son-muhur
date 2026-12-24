// Yavaş ekran kartı taklidi: çizim süresi piksel sayısıyla artar. Çözünürlük inmeli, elle seçilen kalite de uygulanmalı.
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.slow = 0;
    const next = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) =>
      next((t) => {
        const c = document.querySelector("canvas");
        const until = performance.now() + (window.slow * c.width * c.height) / (680 * 1320);
        while (performance.now() < until);
        f(t);
      });
  });
  await page.goto(pathToFileURL("dist/index.html").href);
  const act = (k) => page.evaluate((a) => document.querySelector(`[data-act="${a}"]`).click(), k);
  const width = () => page.evaluate(() => document.querySelector("canvas").width);
  const css = () => page.evaluate(() => document.querySelector("canvas").getBoundingClientRect().width);
  await act("start");
  const full = await width();
  await page.evaluate(() => (window.slow = 26));
  await page.waitForFunction((w) => document.querySelector("canvas").width < w * 0.9, full, { timeout: 15000 });
  assert(Math.abs((await css()) - 412) < 1, "tuval ekrandan kaydı: " + (await css()));
  await page.evaluate(() => (window.slow = 0));
  // Geri açılmayı tests/governor.test.ts sabit kare hızlarıyla denetler; burada bilgisayarın yüküne bağlı kalırdı.
  // Elle seçilen kalite de çözünürlüğü yönetir: Otomatik > Ekonomik > Yüksek.
  await act("settings");
  await act("quality");
  await page.waitForFunction((w) => document.querySelector("canvas").width < w * 0.8, full, { timeout: 5000 });
  await act("quality");
  await page.waitForFunction((w) => document.querySelector("canvas").width === w, full, { timeout: 5000 });
  assert(Math.abs((await css()) - 412) < 0.6, "tuval geri dönmedi: " + (await css()));
  assert.deepEqual(errors, []);
  console.log("Kalite yavaşlayınca iniyor, elle seçim uygulanıyor", full);
} finally {
  await browser.close();
}
