import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
  ],
});
const p = await browser.newPage({ viewport: { width: 1360, height: 800 } });
p.on("pageerror", (e) =>
  console.error("ERROR", e.message, e.stack?.slice(0, 350)),
);
p.on("console", (m) => {
  if (m.type() !== "debug") console.log(m.text().slice(0, 450));
});
p.setDefaultTimeout(6500);
async function shot(name, ms = 700) {
  await p.waitForTimeout(ms);
  await p.screenshot({ path: "../" + name + ".png", timeout: 12000 });
}
const click = async (k) =>
  p
    .locator('[data-act="' + k + '"]')
    .first()
    .click();
try {
  await p.goto(pathToFileURL("dist/index.html").href);
  await shot("menu", 1350);
  console.log(await p.locator("body").innerText());
  await click("start");
  await shot("game", 6600);
  await p.waitForSelector('[data-act="buy0"]:enabled', { timeout: 30000 });
  await click("buy0");
  await click("pulse");
  await click("themes");
  await click("theme1");
  await shot("neon", 1600);
  await click("settings");
  await p.locator(".dev-tools > summary").click();
  await click("dev");
  await click("close");
  await click("themes");
  await click("theme2");
  await shot("ink", 1450);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await click("pause");
  await click("exit");
  await click("menu");
  await shot("m_menu");
} finally {
  await browser.close();
}
