// Görevler, kale, hikâye, yarık ve tur sonu: gerçek Chrome'da tıklayarak. Kendi boş profilini kullanır.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const KEY = "son-muhur:1";
const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).save, KEY);
const click = async (act) => {
  await page.locator(`[data-act="${act}"]`).first().click();
  await page.waitForTimeout(250);
};
const open = async () => {
  await page.goto(pathToFileURL("dist/index.html").href);
  await page.waitForSelector('[data-act="start"]');
};
/** Kaydı değiştirip yeniden açar; sayfa kapanırken kendi kaydını yazmasın diye boş sayfadan geçer. */
const patch = async (change) => {
  const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
  const data = change(JSON.parse(raw));
  await page.addInitScript(([k, v, tag]) => {
    if (!sessionStorage.getItem(tag)) {
      sessionStorage.setItem(tag, "1");
      localStorage.setItem(k, v);
    }
  }, [KEY, JSON.stringify(data), "p" + Math.random()]);
  await open();
};

// Eski sürüm kaydı: yeni alanlar yokken de açılmalı.
await page.addInitScript((k) => {
  if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ schemaVersion: 9, save: { crystals: 50, best: 6, records: [6, 0, 0, 0, 0, 0] }, prefs: { mode: 0, speed: 2, sound: false }, options: {} }));
}, KEY);
await open();
await click("quests");
assert.equal(await page.locator(".lg-quest").count(), 3, "üç görev");
await click("tier2");
await click("swap0");
let s = await saved();
assert.equal(s.crystals, 50, "ilk değişim bedava, eski kristal korunur");
assert.equal(s.legend.quests.slots[0].tier, 2);

// Biten görevin ödülü bir kez alınır; beşinci görev sandık açar.
await patch((d) => {
  d.save.legend.quests.done = 4;
  d.save.legend.quests.slots[1].have = 1e6;
  d.save.legend.towers = { obsidian_arcane: 400 };
  d.save.legend.felled = { classic_0: 2 };
  d.save.legend.nemeses = [{ id: "classic_1", name: "Örümcek Kraliçe", losses: 1, wound: 0.2, wave: 10 }];
  d.save.campaign.completedStages.r1_s01 = { bestStars: [true, true, true], stars: 3, clears: 1 };
  return d;
});
const before = (await saved()).crystals;
await click("quests");
await click("quest1");
s = await saved();
assert.ok(s.crystals - before >= 150, "ödül ve sandık");
assert.equal(s.legend.quests.done, 5);
assert.ok(s.equipped.some((q) => q >= 0), "sandıktan ekipman");
await click("close");

// Kale: kademe ödülü, yol seçimi, asker ve kupa sekmeleri.
await click("castle");
await click("castleGift");
s = await saved();
assert.ok(s.legend.castle >= 1, "kademe ödülü");
await click("castle1");
await click("roadbobsidian_arcane");
assert.equal((await saved()).legend.paths.obsidian_arcane, "b");
await click("castle2");
assert.equal(await page.locator(".lg-focus").count(), 2, "iki asker");
await click("castle3");
assert.match(await page.locator(".lg-nemesis").innerText(), /Örümcek Kraliçe/);
await click("close");
await click("story");
assert.match(await page.locator(".panel").innerText(), /41 sayfa/);
assert.equal(await page.locator('.lg-strip [data-act="story"] .lg-dot').count(), 0, "okunan sayfanın rozeti silinir");
await click("story7");
assert.match(await page.locator(".panel").innerText(), /Bu kapıyı bin yıl tuttum/);
await click("close");

// Haftalık Yarık: kart görünür, tur açılır, yarıda kaydedilip sürdürülür.
await click("modes");
assert.equal(await page.locator('[data-act="mode6"]').count(), 0, "harita modu listede yok");
assert.equal(await page.locator(".lg-rift").count(), 1);
await click("mode7");
if (await page.locator('[data-act="close"]').count()) await click("close");
await click("start");
await page.locator("#stageHud .lg-ghost").waitFor({ state: "visible", timeout: 8000 });
await click("pause");
await click("suspend");
await click("resume");
await page.locator("#stageHud .lg-ghost").waitFor({ state: "visible", timeout: 8000 });

// Tur sonu: kule yıkılınca görevler, sıradaki açılım ve düğmeler görünür.
await click("pause");
await click("suspend");
await patch((d) => {
  for (const cp of [d.checkpoint, d.checkpoints?.standard]) if (cp) Object.assign(cp.fields ?? cp, { life: 0.01, barrier: 0 });
  return d;
});
await click("resume");
await page.locator(".panel.end").waitFor({ state: "visible", timeout: 45000 });
const end = await page.locator(".panel.end").innerText();
assert.match(end, /puan/);
assert.match(end, /Görevler/);
assert.match(end, /Sıradaki açılım/);
assert.equal(/undefined|NaN/.test(end), false, end);
const box = await page.locator(".lg-actions").boundingBox();
assert.ok(box.y + box.height <= 844, "düğmeler kaydırmadan görünür");
assert.deepEqual(errors, []);
await browser.close();
console.log("Quests, castle, story, rift and end screen OK");
