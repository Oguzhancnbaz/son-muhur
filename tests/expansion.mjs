import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const br = await chromium.launch({ channel: "chrome" });
try {
  const p = await br.newPage({ viewport: { width: 1360, height: 800 } });
  p.setDefaultTimeout(6500);
  const err = [];
  p.on("pageerror", (e) => err.push(e.message));
  const click = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click();
  const shot = async (name) => {
    await p.waitForTimeout(450);
    await p.screenshot({ path: "../" + name + ".png" });
  };
  await p.goto(pathToFileURL("dist/index.html").href);
  await click("settings");
  await click("comfort");
  await p.locator(".dev-tools > summary").click();
  await click("dev");
  await shot("settings");
  await click("close");
  await click("workshop");
  await click("el3");
  await click("lookbody");
  await click("lookheart");
  await click("lookgun");
  await click("lookaura");
  await shot("forge");
  await click("close");
  await click("modes");
  await click("mode1");
  await shot("home17");
  await click("start");
  await p.waitForTimeout(900);
  for (const i of [3, 4, 5, 6, 7, 8, 2]) {
    await click("themes");
    await click("theme" + i);
    await p.waitForTimeout(690);
  }
  await shot("night17");
  await click("pause");
  await click("suspend");
  await p.reload();
  await click("resume");
  await p.waitForTimeout(340);
  assert.match(await p.locator("#power").innerText(), /Zehir/);
  assert.match(await p.locator("#wave").innerText(), /∞/);
  await click("pause");
  await click("exit");
  await click("menu");
  await click("meta");
  await click("branch2");
  await shot("economy");
  await click("close");
  await click("bag");
  await click("close");
  await click("medals");
  console.log(
    "All themes, comfort, loadout, modes, checkpoint, gear and talents",
    err,
  );
  assert.equal(err.length, 0);
} finally {
  await br.close();
}
