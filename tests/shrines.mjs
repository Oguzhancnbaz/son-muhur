import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.addInitScript(() => {
    window.keys = [];
    addEventListener("atlas-ready", (e) => window.keys.push(e.detail.key));
  });
  const click = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click();
  await p.goto(pathToFileURL(process.argv[2] || "dist/index.html").href);
  await p.waitForFunction(() =>
    ["heart", "tower", "turret", "sun", "moon", "storm"].every((k) =>
      window.keys.includes(k),
    ),
  );
  await p.screenshot({ path: "../newhome.png" });
  await click("start");
  await p.waitForTimeout(2500);
  await click("shrine0");
  await p.waitForTimeout(400);
  await p.screenshot({ path: "../newbattle.png" });
  await p.keyboard.press("Space");
  await p.waitForTimeout(210);
  await p.screenshot({ path: "../echo.png" });
  await click("pause");
  await click("suspend");
  const link = await p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("son-muhur:1")).checkpoint.fields.link,
  );
  console.log(link);
  assert.equal(link.echoes, 1);
  await p.reload();
  await click("resume");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(650);
  await p.screenshot({ path: "../newmobile.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
