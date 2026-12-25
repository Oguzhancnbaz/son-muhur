import { chromium } from "@playwright/test";
import { build } from "esbuild";
import assert from "node:assert/strict";
const js = await build({
  stdin: {
    contents:
      'export {Sound} from "./src/audio/synth";export {settings} from "./src/themes/options"',
    resolveDir: process.cwd(),
  },
  define: { __THEMES__: "[]" },
  bundle: true,
  globalName: "mix",
  write: false,
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e.message));
  await page.addScriptTag({ content: js.outputFiles[0].text });
  const results = await page.evaluate(async () => {
    const stats = {};
    for (const key of "allyGuard:neon_core allyTank:neon_core allyGuard:ancient_ink allyTank:ancient_ink shot allyTank allyGuard impact critical kill coin upgrade fortify hurt burst nova resonance breakArmor wave warning fireBurst bossPhase bossDeath bossTelegraph uiClick star chest mapMove eventOpen hostile arc echo clear link end shieldAura draft interrupt overcharge fever jackpot interest boss relicEquip cosmeticEquip modifierHealing modifierPortal modifierSilence modifierHazard modifierReflect modifierPulse realmDiscover".split(
      " ",
    )) {
      const [name, id = "obsidian_arcane"] = key.split(":");
      const c = new OfflineAudioContext(2, 44100, 44100);
      const snd = new mix.Sound();
      snd.ctx = c;
      snd.use({ id, audio: { wave: "triangle", hz: 220 } });
      snd.play(name, 1, 165);
      const b = await c.startRendering();
      stats[key] = [0, 1].map((i) =>
        b.getChannelData(i).reduce((m, x) => Math.max(Math.abs(x), m), 0),
      );
    }
    return stats;
  });
  for (const [k, values] of Object.entries(results))
    assert(
      values.every((v) => v > 0.0001 && v < 0.99),
      k + " " + values,
    );
  assert(results.allyTank[1] > results.allyTank[0]);
  assert.equal(results.uiClick[0], results.uiClick[1]);
  console.log(Object.keys(results).length, "effects passed");
} finally {
  await browser.close();
}
