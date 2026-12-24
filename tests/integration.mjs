import { chromium } from "@playwright/test";
import { preview } from "vite";
import { execFileSync } from "node:child_process";
import { mkdtempSync, cpSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
const tmp = mkdtempSync(resolve(".clip-test-"));
const site = join(tmp, "site");
cpSync("dist", site, { recursive: true, filter: src => !/obsidian_arcane[\\/](splitter|shielder|dasher|treasure|tower|towerglow|rotor|turret|heart|storm|sun|moon|swarm|ring|tank|ranged|boss\d+)$/.test(src) });
const server = await preview({
  build: { outDir: site },
  preview: { host: "127.0.0.1", port: 4279 },
});
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.loaded = [];
    window.soldiers = [];
    // Temanın iki askeri her zaman yüklenir; test yalnızca eklediği videoları sayar.
    addEventListener("atlas-ready", (e) => (/^ally[01]$/.test(e.detail.key) ? window.soldiers : window.loaded).push(e.detail));
  });
  await p.goto(server.resolvedUrls.local[0]);
  const click = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .click();
  await click("start");
  await p.waitForTimeout(550);
  assert.deepEqual(await p.evaluate(() => window.loaded), []);
  assert.deepEqual((await p.evaluate(() => window.soldiers)).map((x) => x.key + ":" + x.frames).sort(), ["ally0:8", "ally1:8"]);
  for (const [mode, color, path, count] of [
    ["chroma", "0x00FF00", "themes/obsidian_arcane/swarm", 8],
    ["additive", "black", "shared/vfx/impact", 12],
  ]) {
    const clip = join(tmp, mode + ".mp4");
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=c=" + color + ":s=180x180:r=24:d=1",
      "-vf",
      "drawbox=x=48:y=42:w=82:h=85:color=purple:t=fill",
      clip,
    ]);
    execFileSync("python", [
      "tools/video_to_spritesheet.py",
      clip,
      "--out",
      join(site, "assets", path),
      "--mode",
      mode,
      "--size",
      "128",
      "--start",
      "0",
      "--end",
      "1",
      "--fps",
      "24",
      "--frames",
      String(count),
      "--play-fps",
      "12",
      ...(mode === "additive" ? ["--neutral"] : []),
    ]);
  }
  await p.waitForFunction(() => window.loaded.length === 2, null, {
    timeout: 32000,
  });
  const clips = await p.evaluate(() => window.loaded);
  console.log("Loaded during battle:", clips);
  assert.deepEqual(
    clips.map((c) => c.frames).sort((a, b) => a - b),
    [8, 12],
  );
  await click("themes");
  await click("theme1");
  await p.waitForTimeout(960);
  await p.reload();
  await p.waitForSelector('[data-act="start"]');
  assert.equal(
    await p.evaluate(() => document.documentElement.dataset.theme),
    "neon_core",
  );
  assert.match(await p.locator("footer").innerText(), /1/);
  await p.evaluate(() => {
    const key = "son-muhur:1",
      s = JSON.parse(localStorage.getItem(key));
    s.save.crystals = 260;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await p.reload();
  await click("meta");
  await click("meta0");
  await click("close");
  await click("themes");
  await click("unlock2");
  await click("theme2");
  await p.reload();
  await p.waitForSelector('[data-act="start"]');
  const { save, prefs } = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("son-muhur:1")),
  );
  assert.equal(save.crystals, 0);
  assert.equal(save.levels[0], 1);
  assert.equal(prefs.theme, 2);
  const offline = await browser.newPage();
  await offline.goto(
    (await import("node:url")).pathToFileURL(join(site, "index.html")).href,
  );
  await offline.locator("[data-act=settings]").click();
  await offline.locator(".dev-tools > summary").click();
  await offline.locator(".dev-tools details > summary").click();
  await offline.selectOption("#slotPick", "swarm");
  await offline
    .locator("#atlasFiles")
    .setInputFiles(
      ["sheet.png", "atlas.json"].map((n) =>
        join(site, "assets/themes/obsidian_arcane/swarm", n),
      ),
    );
  await offline.waitForFunction(
    () =>
      document.querySelector("#atlasResult")?.textContent.includes("yüklendi"),
    null,
    { timeout: 6000 },
  );
  console.log("Offline atlas import passed");
  await offline.close();
  assert.deepEqual(errors, []);
  console.log("Theme, wave, upgrade, purchase and crystal persistence passed");
} finally {
  await browser.close();
  await server.close();
  rmSync(tmp, { recursive: true, force: true });
}
