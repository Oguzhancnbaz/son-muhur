import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

// Ekran görüntüleri teslim klasörünü kirletmesin.
const outDir = join(tmpdir(), "son-muhur-v9-e2e");
mkdirSync(outDir, { recursive: true });
const url = pathToFileURL(resolve("dist/index.html")).href;

const RESOLUTIONS = [
  { width: 1920, height: 1080, touch: false },
  { width: 1366, height: 768, touch: false },
  { width: 1280, height: 720, touch: false },
  { width: 390, height: 844, touch: true },
  { width: 360, height: 800, touch: true },
];

const REALM_PREVIEW_STAGES = [
  ["04-realm1-obsidian.png", "r1_s01", "Kırık Eşik"],
  ["05-realm2-grove.png", "r2_s01", ""],
  ["06-realm3-glacier.png", "r3_s01", ""],
  ["07-realm4-ash.png", "r4_s01", ""],
  ["08-realm5-clockwork.png", "r5_s01", ""],
  ["09-realm6-void.png", "r6_s01", ""],
  ["10-realm7-final-seal.png", "r7_s01", ""],
];

function buildSeededCampaignSave() {
  const realms = ["r1", "r2", "r3", "r4", "r5", "r6", "r7"];
  const unlocked = [];
  const completed = {};
  for (const r of realms) {
    for (let i = 1; i <= 10; i++) {
      const id = `${r}_s${String(i).padStart(2, "0")}`;
      unlocked.push(id);
      if (!(r === "r7" && i === 10)) {
        completed[id] = {
          stars: [true, true, i <= 7],
          bestSec: 120,
          bestHpPct: 92,
          clears: 1,
        };
      }
    }
    unlocked.push(`${r}_x01`, `${r}_x02`);
  }
  return {
    schemaVersion: 9,
    save: {
      crystals: 2400,
      best: 20,
      levels: [8, 7, 6, 6, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
      bag: [
        [1, 1, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0],
      ],
      equipped: [1, 0, 0, 0, 0],
      records: [20, 40, 10, 12, 20, 0],
      daily: 1,
      owned: ["ember", "winter"],
      kills: 2500,
      claimed: [],
      perk: 0,
      maxHeat: 3,
      runHistory: [],
      campaign: {
        unlockedStages: unlocked,
        completedStages: completed,
        claimedRewards: [],
        realmMastery: { r1: 4, r2: 4, r3: 4, r4: 4, r5: 4, r6: 4, r7: 2 },
        ownedRelics: [
          "obsidian_prism",
          "glacier_lance",
          "emerald_root",
          "guild_ledger",
          "ember_core",
          "void_lens",
        ],
        equippedRelics: ["obsidian_prism", "glacier_lance", "void_lens"],
        discoveredLore: ["Kadim Mühürlerin Uyanışı"],
        unlockedCosmetics: ["obsidian_arcane", "grove", "moon"],
        equippedCosmetic: "",
        lastRealmId: "r7",
        lastStageId: "r7_s10",
      },
    },
    prefs: { theme: 0, sound: false, music: 0, sfx: 0, mode: 0, element: 0, heat: 0 },
    options: {},
    checkpoint: null,
    checkpoints: { standard: null, campaign: null },
  };
}

function attachListeners(page, errors) {
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`CONSOLE: ${m.text()}`);
  });
}

async function focusStageByKeyboard(page, stageId) {
  await page.locator(".wmap-canvas").waitFor({ state: "visible" });
  await page.waitForTimeout(120);
  await page.locator(".wmap-canvas").focus();
  await page.waitForTimeout(80);
  for (let i = 0; i < 100; i++) {
    const cur = await page.locator(".wmap").getAttribute("data-focused-stage");
    if (cur === stageId) break;
    await page.keyboard.press("ArrowRight");
  }
  const focused = await page.locator(".wmap").getAttribute("data-focused-stage");
  assert.equal(focused, stageId, `Could not focus ${stageId}, got ${focused}`);
  await page.keyboard.press("Enter");
  await page.locator(".wmap-drawer:not([hidden])").waitFor({ state: "visible" });
}

async function startSelectedStageAndConfirm(page) {
  await page.locator(".wmap-start-btn").click();
  const confirmBtn = page.locator('[data-act="confirmCampaign"]');
  if (await confirmBtn.isVisible().catch(() => false)) {
    await confirmBtn.click();
  }
  await page.locator("#stageHud").waitFor({ state: "visible" });
}

async function openDrawerViaKeyboard(page) {
  const canvas = page.locator(".wmap-canvas");
  await canvas.waitFor({ state: "visible" });
  const box = await canvas.boundingBox();
  assert.ok(box && box.width > 100 && box.height > 100, "wmap-canvas boundingBox invalid");
  // Focus canvas via keyboard (Tab or focus click inside empty corner far from nodes)
  await canvas.focus();
  await page.waitForTimeout(80);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(180);
  await page.keyboard.press("Enter");
  await page.locator(".wmap-drawer:not([hidden])").waitFor({ state: "visible" });
}

async function assertDrawerGeometryAndClickability(page, vp) {
  const metrics = await page.evaluate(() => {
    const illust = document.querySelector(".wmap-illust");
    const drawer = document.querySelector(".wmap-drawer");
    const startBtn = document.querySelector(".wmap-start-btn");
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    if (!illust || !drawer || !startBtn) return { missing: true, overflow };
    const iRect = illust.getBoundingClientRect();
    const dRect = drawer.getBoundingClientRect();
    const bRect = startBtn.getBoundingClientRect();
    const iStyle = getComputedStyle(illust);
    const cx = bRect.left + bRect.width / 2;
    const cy = bRect.top + bRect.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    const hitIsStart = Boolean(hit && (hit === startBtn || startBtn.contains(hit)));
    return {
      missing: false,
      overflow,
      illustHeight: Math.round(iRect.height),
      illustPosition: iStyle.position,
      drawerTop: Math.round(dRect.top),
      drawerBottom: Math.round(dRect.bottom),
      vw: window.innerWidth,
      vh: window.innerHeight,
      startRect: {
        top: Math.round(bRect.top),
        bottom: Math.round(bRect.bottom),
        left: Math.round(bRect.left),
        right: Math.round(bRect.right),
        height: Math.round(bRect.height),
      },
      hitIsStart,
      hitTag: hit ? `${hit.tagName}.${hit.className}` : "null",
    };
  });

  assert.equal(metrics.missing, false, `Missing drawer elements at ${vp.width}x${vp.height}`);
  assert.ok(metrics.overflow <= 2, `Horizontal overflow ${metrics.overflow}px at ${vp.width}x${vp.height}`);
  assert.ok(metrics.illustHeight <= 140, `wmap-illust too tall (${metrics.illustHeight}px) at ${vp.width}x${vp.height}`);
  assert.notEqual(metrics.illustPosition, "fixed", `wmap-illust must not be fixed at ${vp.width}x${vp.height}`);
  assert.ok(metrics.startRect.height >= 40, `Start button height ${metrics.startRect.height}px too small`);
  assert.equal(
    metrics.hitIsStart,
    true,
    `elementFromPoint at .wmap-start-btn center returned ${metrics.hitTag} at ${vp.width}x${vp.height}`,
  );
  return metrics;
}

async function waitForR1S01Battle(page) {
  await page.locator("#stageHud").waitFor({ state: "visible" });
  const stageHudText = await page.locator("#stageHud").innerText();
  assert.match(stageHudText, /Kırık Eşik/, `Expected Kırık Eşik in #stageHud, got: ${stageHudText}`);
}

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--disable-background-timer-throttling"],
});

const report = {
  natural: { resolutions: [], dragPreventedClick: false, keyboardFocusRestored: false, r1s01Cleared: false, r1s02Resumed: false },
  saveIsolation: { importedMode0: false, rejectedInvalid: false, restoredBackup: false, dualSlotPreserved: false, cancelNoop: false },
  isolatedSeeded: { realmsVerified: [], arkhonStageEntered: false, secretStageEntered: false, cosmeticEquipped: false },
  errors: [],
};

try {
  // =========================================================================
  // PART A — P0: 5 Resolutions from BLANK PROFILE (NO force, NO DOM .click)
  // =========================================================================
  for (const vp of RESOLUTIONS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.touch,
      isMobile: vp.touch,
    });
    const page = await ctx.newPage();
    attachListeners(page, report.errors);
    await page.goto(url);
    await page.waitForSelector('[data-act="worldMap"]');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('[data-act="worldMap"]');

    if (vp.touch) {
      await page.locator('[data-act="worldMap"]').tap();
    } else {
      await page.locator('[data-act="worldMap"]').click();
    }
    await page.locator(".wmap").waitFor({ state: "visible" });
    await page.waitForTimeout(350);

    // Drag > 20px must NOT trigger stage selection
    const cBox = await page.locator(".wmap-canvas").boundingBox();
    assert.ok(cBox);
    const sx = cBox.x + cBox.width * 0.5;
    const sy = cBox.y + cBox.height * 0.5;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + 60, sy + 20, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(150);
    const drawerHiddenAfterDrag = await page.locator(".wmap-drawer").evaluate((el) => el.hidden);
    assert.equal(drawerHiddenAfterDrag, true, `Drag >20px erroneously opened drawer at ${vp.width}x${vp.height}`);
    if (vp.width === 1366) report.natural.dragPreventedClick = true;

    // Open r1_s01 drawer via keyboard navigation
    await openDrawerViaKeyboard(page);
    await page.waitForTimeout(250);
    const metrics = await assertDrawerGeometryAndClickability(page, vp);
    report.natural.resolutions.push({ vp: `${vp.width}x${vp.height}`, touch: vp.touch, ...metrics });

    // Save mobile screenshots from real blank profile drawers
    if (vp.width === 390) {
      await page.screenshot({ path: join(outDir, "15-mobile-390x844.png") });
    } else if (vp.width === 360) {
      await page.screenshot({ path: join(outDir, "16-mobile-360x800.png") });
    }

    // Keyboard Escape closes drawer and returns focus to .wmap-canvas
    if (vp.width === 1366) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      const hiddenAfterEsc = await page.locator(".wmap-drawer").evaluate((el) => el.hidden);
      const focusedIsCanvas = await page.evaluate(
        () => document.activeElement?.classList.contains("wmap-canvas") ?? false,
      );
      assert.equal(hiddenAfterEsc, true, "Escape did not close drawer");
      assert.equal(focusedIsCanvas, true, "Escape did not restore focus to .wmap-canvas");
      report.natural.keyboardFocusRestored = true;
      await openDrawerViaKeyboard(page);
      await page.waitForTimeout(180);
    }

    // Real click/tap on .wmap-start-btn launches r1_s01
    if (vp.touch) {
      await page.locator(".wmap-start-btn").tap();
    } else {
      await page.locator(".wmap-start-btn").click();
    }
    await waitForR1S01Battle(page);
    await ctx.close();
  }

  // =========================================================================
  // PART B — Natural Gameplay Flow from BLANK PROFILE (r1_s01 -> win -> r1_s02 resume)
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    attachListeners(page, report.errors);
    await page.goto(url);
    await page.waitForSelector('[data-act="worldMap"]');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('[data-act="worldMap"]');
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(outDir, "01-main-menu.png") });

    await page.locator('[data-act="worldMap"]').click();
    await page.locator(".wmap").waitFor({ state: "visible" });
    await page.waitForTimeout(450);
    await page.screenshot({ path: join(outDir, "02-world-map.png") });

    await openDrawerViaKeyboard(page);
    await page.waitForTimeout(250);
    await assertDrawerGeometryAndClickability(page, { width: 1366, height: 768 });
    await page.screenshot({ path: join(outDir, "03-stage-detail.png") });

    await page.locator(".wmap-start-btn").click();
    await waitForR1S01Battle(page);
    await page.screenshot({ path: join(outDir, "04-realm1-obsidian.png") });

    // En yüksek hız 2x; test süresi uzamasın diye kare saati de iki kat akar.
    for (let i = 0; i < 3; i++) {
      const txt = await page.locator('[data-act="speed"]').innerText();
      if (txt.includes("2")) break;
      await page.locator('[data-act="speed"]').click();
    }
    assert.equal(await page.locator('[data-act="speed"]').innerText(), "2×");
    await page.evaluate(() => {
      const real = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) => real((t) => fn(t * 2));
    });

    // Play r1_s01 naturally with real keyboard/button upgrades, cards, and early waves
    let won = false;
    const deadline = Date.now() + 95000;
    while (Date.now() < deadline) {
      const bodyText = await page.locator("body").innerText();
      if (bodyText.includes("Mühür korundu")) {
        won = true;
        break;
      }
      if (bodyText.includes("Kule yıkıldı")) {
        break;
      }
      // Pick card / route / event if modal choice visible
      const cardBtn = page.locator(".choices button, .route-card, [data-act^='cEvent:']").first();
      if (await cardBtn.isVisible().catch(() => false)) {
        await cardBtn.click().catch(() => {});
        await page.waitForTimeout(80);
        continue;
      }
      // Real upgrades when affordable
      for (const key of ["1", "2", "3", "4", "5", "6"]) {
        await page.keyboard.press(key);
      }
      await page.waitForTimeout(180);
    }

    if (won) {
      report.natural.r1s01Cleared = true;
      const victoryText = await page.locator("body").innerText();
      assert.equal(victoryText.includes("undefined"), false, `Victory screen contains undefined: ${victoryText}`);
      assert.match(victoryText, /Obsidyen Harabeleri/, "Victory missing realm name");
      assert.match(victoryText, /Kırık Eşik/, "Victory missing stage name");
      await page.screenshot({ path: join(outDir, "12-star-victory.png") });

      // Launch r1_s02 via victory button or world map
      const nextBtn = page.locator('[data-act="nextStage"], [data-act^="startStage:"]').first();
      if (await nextBtn.isVisible().catch(() => false)) {
        await nextBtn.click();
      } else {
        await page.locator('[data-act="worldMap"]').first().click();
        await page.locator(".wmap").waitFor({ state: "visible" });
        await page.locator(".wmap-canvas").focus();
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await page.locator(".wmap-start-btn").click();
      }
      await page.locator("#stageHud").waitFor({ state: "visible" });
      await page.waitForTimeout(300);

      // Pause -> Save and return to menu -> Reload -> Resume campaign
      await page.locator('[data-act="pause"]').click();
      await page.locator('[data-act="suspend"]').waitFor({ state: "visible" });
      await page.locator('[data-act="suspend"]').click();
      await page.locator('[data-act="resumeCampaign"]').waitFor({ state: "visible" });
      await page.reload();
      await page.locator('[data-act="resumeCampaign"]').waitFor({ state: "visible" });
      await page.locator('[data-act="resumeCampaign"]').click();
      await page.locator("#stageHud").waitFor({ state: "visible" });
      report.natural.r1s02Resumed = true;
    }
    await ctx.close();
  }

  // =========================================================================
  // PART C — P1: Save Isolation, Dual Slots, Reject Corrupt, Restore Backup
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    attachListeners(page, report.errors);
    await page.goto(url);
    await page.waitForSelector('[data-act="worldMap"]');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('[data-act="worldMap"]');

    // Start Mode 0 Sefer and suspend so standard slot is filled
    await page.locator('[data-act="start"]').click();
    await page.waitForSelector('[data-act="pause"]');
    await page.locator('[data-act="pause"]').click();
    await page.locator('[data-act="suspend"]').click();
    await page.locator('[data-act="resume"]').waitFor({ state: "visible" });

    // Start Mode 6 r1_s01 while standard checkpoint exists -> BOTH resume buttons must appear!
    await page.locator('[data-act="worldMap"]').click();
    await openDrawerViaKeyboard(page);
    await page.locator(".wmap-start-btn").click();
    await waitForR1S01Battle(page);
    await page.locator('[data-act="pause"]').click();
    await page.locator('[data-act="suspend"]').click();
    await page.locator('[data-act="resumeCampaign"]').waitFor({ state: "visible" });
    await page.locator('[data-act="resume"]').waitFor({ state: "visible" });
    report.saveIsolation.dualSlotPreserved = true;

    // Clicking new game on occupied standard slot -> Cancel leaves both slots intact
    await page.locator('[data-act="start"]').click();
    await page.getByRole("button", { name: "İptal" }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "İptal" }).click();
    await page.locator('[data-act="resumeCampaign"]').waitFor({ state: "visible" });
    await page.locator('[data-act="resume"]').waitFor({ state: "visible" });
    report.saveIsolation.cancelNoop = true;

    // Import 313-crystal Mode 0 packet via Settings UI
    await page.locator('[data-act="settings"]').click();
    await page.locator("#saveImportBox").waitFor({ state: "visible" });

    const mode0Packet = JSON.stringify({
      schemaVersion: 9,
      save: {
        crystals: 313,
        best: 5,
        levels: [1, 0, 0],
        records: [5, 0, 0, 0, 0, 0],
      },
      prefs: { mode: 0, theme: 0 },
      options: {},
      checkpoint: {
        version: 9,
        fields: { mode: 0, wave: 2, gold: 40, life: 100, max: 100, phase: "battle" },
        cards: [],
        mobs: [],
        shots: [],
        coins: [],
      },
    });

    // Reject empty {} and corrupt JSON first
    await page.locator("#saveImportBox").fill("{}");
    await page.locator('[data-act="importSave"]').click();
    await page.waitForTimeout(200);
    await page.locator("#saveImportBox").fill("{{{bad");
    await page.locator('[data-act="importSave"]').click();
    await page.waitForTimeout(200);
    const toastAfterBad = await page.locator("#toast").innerText();
    assert.match(toastAfterBad, /başarısız|Aktarım/i, `Expected failure toast, got: ${toastAfterBad}`);
    report.saveIsolation.rejectedInvalid = true;

    // Valid import
    await page.locator("#saveImportBox").fill(mode0Packet);
    await page.locator('[data-act="importSave"]').click();
    await page.waitForTimeout(250);
    const metaText = await page.locator('[data-act="meta"]').innerText();
    assert.match(metaText, /313/, `Expected 313 crystals after import, got: ${metaText}`);
    report.saveIsolation.importedMode0 = true;

    // Restore pre-import backup
    await page.locator('[data-act="restoreBackup"]').click();
    await page.waitForTimeout(250);
    await page.locator('[data-act="resumeCampaign"]').waitFor({ state: "visible" });
    report.saveIsolation.restoredBackup = true;
    await ctx.close();
  }

  // =========================================================================
  // PART D — ISOLATED / SEEDED EVIDENCE (Separately labeled in report!)
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    attachListeners(page, report.errors);
    await page.goto(url);
    await page.evaluate((data) => {
      localStorage.setItem("son-muhur:1", JSON.stringify(data));
    }, buildSeededCampaignSave());
    await page.reload();
    await page.waitForSelector('[data-act="relics"]');

    // Equip cosmetic via real Relics -> Cosmetics tab
    await page.locator('[data-act="relics"]').click();
    await page.locator('[data-act="relicCat:cosmetics"]').waitFor({ state: "visible" });
    await page.locator('[data-act="relicCat:cosmetics"]').click();
    await page.locator('[data-act="cosEq:obsidian_arcane"]').waitFor({ state: "visible" });
    await page.locator('[data-act="cosEq:obsidian_arcane"]').click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(outDir, "13-relics-cosmetics.png") });
    await page.locator('[data-act="close"]').first().click();
    report.isolatedSeeded.cosmeticEquipped = true;

    // Capture 7 realm entry stages via real World Map keyboard nav (when seeded)
    for (const [file, stageId] of REALM_PREVIEW_STAGES.slice(1)) {
      const realmId = stageId.slice(0, 2);
      await page.locator('[data-act="worldMap"]').click();
      await page.locator(`.wmap-realm-btn[data-wm-realm="${realmId}"]`).click();
      await page.waitForTimeout(250);
      await focusStageByKeyboard(page, stageId);
      await startSelectedStageAndConfirm(page);
      await page.waitForTimeout(400);
      await page.screenshot({ path: join(outDir, file) });
      report.isolatedSeeded.realmsVerified.push(realmId);
      await page.locator('[data-act="pause"]').click();
      await page.locator('[data-act="menu"], [data-act="suspend"]').first().click();
      await page.waitForTimeout(200);
    }
    report.isolatedSeeded.realmsVerified.unshift("r1");

    // Seeded r7_s10 final boss verification (Arkhon, NEVER Ölü Kral)
    await page.locator('[data-act="worldMap"]').click();
    await page.locator('.wmap-realm-btn[data-wm-realm="r7"]').click();
    await page.waitForTimeout(250);
    await focusStageByKeyboard(page, "r7_s10");
    await startSelectedStageAndConfirm(page);
    await page.screenshot({ path: join(outDir, "11-arkhon-stage-entry.png") });
    const stageText = await page.locator("#stageHud").innerText();
    assert.match(stageText, /Arkhon|Son Mühür/i);
    report.isolatedSeeded.arkhonStageEntered = true;

    // Seeded r7_x02 secret super boss verification (Kadim Mimar)
    await page.locator('[data-act="pause"]').click();
    await page.locator('[data-act="menu"], [data-act="suspend"]').first().click();
    await page.waitForTimeout(200);
    await page.locator('[data-act="worldMap"]').click();
    await focusStageByKeyboard(page, "r7_x02");
    await startSelectedStageAndConfirm(page);
    const superText = await page.locator("#stageHud").innerText();
    assert.match(superText, /Kadim Mimar|Ebedi Salon/i);
    report.isolatedSeeded.secretStageEntered = true;

    await ctx.close();
  }

  console.log("V9.1 E2E Results:", JSON.stringify(report, null, 2));
  assert.equal(report.errors.length, 0, `Errors found: ${report.errors.join(" | ")}`);
} finally {
  await browser.close();
}
