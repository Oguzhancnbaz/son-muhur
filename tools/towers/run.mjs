// Kule karelerini çizer: node tools/towers/run.mjs <klasör> [ışık=200] [tema,tema|all]
// Önce: npm i --no-save three@0.170 (MIT). Ardından python tools/towers/pack.py <klasör> ve python tools/make_webp.py
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const [, , dir, lights = "200", who = "all"] = process.argv;
const themes = "obsidian_arcane neon_core ancient_ink ember winter grove cosmos brass moon".split(" ");
const parts = { body: 4, rotor: 4, gun: 6 };
mkdirSync(dir, { recursive: true });
const { outputFiles } = await build({ entryPoints: [dirname(fileURLToPath(import.meta.url)) + "/render.js"], bundle: true, format: "iife", write: false });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--force_high_performance_gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  await page.setContent("<body></body>");
  await page.addScriptTag({ content: outputFiles[0].text });
  let n = 0;
  for (const id of who === "all" ? themes : who.split(","))
    for (const [part, count] of Object.entries(parts))
      for (let k = 0; k < count; k++, n++) {
        const r = await page.evaluate((a) => window.render(...a), [id, part, k, +lights]);
        writeFileSync(`${dir}/${id}-${part}-${k}.png`, Buffer.from(r.body, "base64"));
        writeFileSync(`${dir}/${id}-${part}glow-${k}.png`, Buffer.from(r.glow, "base64"));
      }
  console.log(n, "çizim");
} finally {
  await browser.close();
}
