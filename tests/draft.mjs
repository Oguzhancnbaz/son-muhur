import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1260, height: 760 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    let t = performance.now();
    window.requestAnimationFrame = (fn) =>
      raf((now) => {
        if (
          fn.name === "frame" ||
          fn.toString().includes("0.08") ||
          fn.toString().includes(".08,") ||
          // Döngü: önce sıradaki kareyi ister, adımı hata korumasında çalıştırır.
          /requestAnimationFrame\([\s\S]*\.run\(/.test(fn.toString())
        ) {
          t += 79;
          fn(t);
        } else fn(now);
      });
  });
  await p.goto(pathToFileURL("dist/index.html").href);
  const click = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click();
  await click("start");
  await click("speed");
  await p.waitForSelector(".choices", { timeout: 51000 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: "../cards.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(450);
  await p.screenshot({ path: "../cards_mobile.png" });
  await p.keyboard.press("1");
  await p.locator("#deck button").first().waitFor();
  await p.setViewportSize({ width: 1260, height: 760 });
  for (const i of [0, 0, 1, 1, 0])
    await p.evaluate(
      (i) => document.querySelector("[data-act=buy" + i + "]").click(),
      i,
    );
  await p.waitForSelector(".choices", { timeout: 29000 });
  await p.keyboard.press("1");
  await p.waitForSelector("#boss strong", { timeout: 29000 });
  await p.screenshot({ path: "../boss.png" });
  await click("pause");
  await p.waitForTimeout(420);
  await p.screenshot({ path: "../pause.png" });
  assert.deepEqual(errors, []);
  console.log("Draft and boss UI OK");
} finally {
  await browser.close();
}
