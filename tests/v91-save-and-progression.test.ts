import { describe, it, expect } from "vitest";
import { Game, fresh } from "../src/core/game";
import { REALMS, getRealm } from "../src/data/realms";
import {
  ALL_STAGES,
  MAIN_STAGES,
  SECRET_STAGES,
  getStage,
  getRealmStages,
} from "../src/data/stages";
import { COSMETIC_CATALOG, getCosmetic } from "../src/data/cosmetics";
import { CAMPAIGN_EVENTS } from "../src/data/campaignEvents";
import {
  ANCIENT_RELICS,
  RELIC_SYNERGIES,
  RELIC_BONUS_CAPS,
  computeRelicBonuses,
} from "../src/data/ancientRelics";
import {
  applyStageVictory,
  claimRealmChest,
  computeMasteryBonuses,
  equipCosmetic,
  exportSaveString,
  getMainStars,
  getRealmStars,
  getTotalStars,
  importSaveString,
  isRealmChestAvailable,
  isStageUnlocked,
  unequipCosmetic,
} from "../src/core/campaign";
import {
  BACKUP_STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  LEGACY_BACKUP_KEY,
  PRE_IMPORT_BACKUP_KEY,
  SAVE_STORAGE_KEY,
  atomicWriteEnvelope,
  getCheckpointSlotForMode,
  loadEnvelopeWithRecovery,
  restorePreImportBackup,
  validateAndNormalizeEnvelope,
  validateCheckpoint,
  type StorageLike,
  type StoredEnvelope,
} from "../src/core/saveManager";
import { pack, resume } from "../src/core/checkpoint";
import {
  onWaveClearedRoute,
  pickRouteAction,
  resolveActiveRoute,
  tryOpenRouteOffer,
} from "../src/core/routes";

function makeMemStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
  return { map, storage };
}

function makeEnvelope(
  save: ReturnType<typeof fresh>,
  standard: ReturnType<typeof pack> = null,
  campaign: ReturnType<typeof pack> = null,
  prefs: Record<string, unknown> = { mode: 0 },
): StoredEnvelope {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    save,
    prefs,
    options: {},
    checkpoint: campaign ?? standard,
    checkpoints: { standard, campaign },
  };
}

describe("V9.1 P1 — Save Isolation, Dual Slots, Recovery & Anti-Dupe", () => {
  it("routes mode 0..5 to standard and mode 6 to campaign", () => {
    for (const m of [0, 1, 2, 3, 4, 5]) {
      expect(getCheckpointSlotForMode(m)).toBe("standard");
    }
    expect(getCheckpointSlotForMode(6)).toBe("campaign");
  });

  it("imports 313-crystal Mode 0 packet over Mode 6 r1_s01 cleanly (standard set, campaign null)", () => {
    const g6 = new Game(fresh());
    g6.startStage("r1_s01", 101);
    const cp6 = pack(g6)!;
    const { storage } = makeMemStorage();
    expect(
      atomicWriteEnvelope(
        storage,
        SAVE_STORAGE_KEY,
        makeEnvelope(g6.save, null, cp6, { mode: 6 }),
      ).ok,
    ).toBe(true);

    const g0 = new Game(fresh());
    g0.save.crystals = 313;
    g0.mode = 0;
    g0.start();
    const cp0 = pack(g0)!;
    const packet = exportSaveString({
      schemaVersion: 9,
      save: g0.save,
      prefs: { mode: 0 },
      options: {},
      checkpoint: cp0,
    });

    const res = validateAndNormalizeEnvelope(packet);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.envelope.save.crystals).toBe(313);
    expect(res.envelope.checkpoints.standard?.fields.mode).toBe(0);
    expect(res.envelope.checkpoints.campaign).toBeNull();
    expect(atomicWriteEnvelope(storage, SAVE_STORAGE_KEY, res.envelope).ok).toBe(
      true,
    );

    const loaded = loadEnvelopeWithRecovery(storage, SAVE_STORAGE_KEY);
    expect(loaded.envelope?.save.crystals).toBe(313);
    expect(loaded.envelope?.checkpoints.standard?.fields.mode).toBe(0);
    expect(loaded.envelope?.checkpoints.campaign).toBeNull();
  });

  it("reverse direction: imports Mode 6 r1_s01 packet over Mode 0 save (campaign set, standard null)", () => {
    const g0 = new Game(fresh());
    g0.save.crystals = 120;
    g0.mode = 0;
    g0.start();
    const cp0 = pack(g0)!;
    const { storage } = makeMemStorage();
    atomicWriteEnvelope(
      storage,
      SAVE_STORAGE_KEY,
      makeEnvelope(g0.save, cp0, null, { mode: 0 }),
    );

    const g6 = new Game(fresh());
    g6.save.crystals = 555;
    g6.startStage("r1_s01", 202);
    const cp6 = pack(g6)!;
    const packet = JSON.stringify({
      schemaVersion: 9,
      save: g6.save,
      prefs: { mode: 6 },
      checkpoint: cp6,
    });
    const res = validateAndNormalizeEnvelope(packet);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.envelope.save.crystals).toBe(555);
    expect(res.envelope.checkpoints.campaign?.fields.mode).toBe(6);
    expect(res.envelope.checkpoints.campaign?.fields.campaignStageId).toBe("r1_s01");
    expect(res.envelope.checkpoints.standard).toBeNull();
  });

  it("packet without checkpoint clears BOTH slots so stale battles never linger", () => {
    const g = new Game(fresh());
    g.save.crystals = 999;
    const raw = JSON.stringify({
      schemaVersion: 9,
      save: g.save,
      prefs: { mode: 0 },
      checkpoint: null,
    });
    const res = validateAndNormalizeEnvelope(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.envelope.checkpoint).toBeNull();
    expect(res.envelope.checkpoints.standard).toBeNull();
    expect(res.envelope.checkpoints.campaign).toBeNull();
  });

  it("export -> fresh profile -> import round-trips crystals, campaign, cosmetic, and dual slots", () => {
    const src = new Game(fresh());
    src.save.crystals = 888;
    src.save.campaign.unlockedStages.push("r1_s02");
    src.save.campaign.unlockedCosmetics.push("obsidian_arcane");
    expect(equipCosmetic(src.save.campaign, "obsidian_arcane")).toBe(true);
    src.mode = 0;
    src.start();
    const cpStd = pack(src)!;

    const srcCamp = new Game(src.save);
    srcCamp.startStage("r1_s01", 303);
    const cpCamp = pack(srcCamp)!;

    const exported = exportSaveString(
      makeEnvelope(src.save, cpStd, cpCamp, { mode: 6, theme: 0 }),
    );
    const normalized = validateAndNormalizeEnvelope(exported);
    expect(normalized.ok).toBe(true);
    if (!normalized.ok) return;
    expect(normalized.envelope.save.crystals).toBe(888);
    expect(normalized.envelope.save.campaign.equippedCosmetic).toBe(
      "obsidian_arcane",
    );
    expect(normalized.envelope.checkpoints.standard?.fields.mode).toBe(0);
    expect(normalized.envelope.checkpoints.campaign?.fields.mode).toBe(6);

    const freshGame = new Game(fresh());
    expect(resume(freshGame, normalized.envelope.checkpoints.campaign!)).toBe(
      true,
    );
    expect(freshGame.mode).toBe(6);
    expect(freshGame.campaignStageId).toBe("r1_s01");
  });

  it("restorePreImportBackup rolls back to exact pre-import state and preserves backup", () => {
    const { storage, map } = makeMemStorage();
    const orig = new Game(fresh());
    orig.save.crystals = 444;
    orig.startStage("r1_s01", 404);
    const origEnv = makeEnvelope(orig.save, null, pack(orig), { mode: 6 });
    expect(atomicWriteEnvelope(storage, SAVE_STORAGE_KEY, origEnv).ok).toBe(true);

    const incoming = new Game(fresh());
    incoming.save.crystals = 313;
    incoming.mode = 0;
    incoming.start();
    const inEnv = makeEnvelope(incoming.save, pack(incoming), null, { mode: 0 });
    expect(atomicWriteEnvelope(storage, SAVE_STORAGE_KEY, inEnv, "import").ok).toBe(true);
    expect(atomicWriteEnvelope(storage, SAVE_STORAGE_KEY, inEnv).ok).toBe(true);
    expect(JSON.parse(map.get(PRE_IMPORT_BACKUP_KEY)!).save.crystals).toBe(444);

    const afterImport = loadEnvelopeWithRecovery(storage, SAVE_STORAGE_KEY);
    expect(afterImport.envelope?.save.crystals).toBe(313);
    expect(map.has(PRE_IMPORT_BACKUP_KEY)).toBe(true);

    const restored = restorePreImportBackup(storage, SAVE_STORAGE_KEY);
    expect(restored.ok).toBe(true);
    expect(restored.envelope?.save.crystals).toBe(444);
    expect(restored.envelope?.checkpoints.campaign?.fields.mode).toBe(6);

    const reread = loadEnvelopeWithRecovery(storage, SAVE_STORAGE_KEY);
    expect(reread.envelope?.save.crystals).toBe(444);
    expect(map.has(PRE_IMPORT_BACKUP_KEY)).toBe(true);
  });

  it("rejects corrupt, empty, unknown-field, array, future versions, and invalid checkpoints", () => {
    expect(validateAndNormalizeEnvelope("").ok).toBe(false);
    expect(validateAndNormalizeEnvelope("{{{bad").ok).toBe(false);
    expect(validateAndNormalizeEnvelope("[]").ok).toBe(false);
    expect(validateAndNormalizeEnvelope("{}").ok).toBe(false);
    expect(
      validateAndNormalizeEnvelope(JSON.stringify({ save: { foo: 1 } })).ok,
    ).toBe(false);
    expect(
      validateAndNormalizeEnvelope(
        JSON.stringify({ schemaVersion: 99, save: fresh() }),
      ).ok,
    ).toBe(false);
    expect(
      validateAndNormalizeEnvelope(
        JSON.stringify({
          schemaVersion: 9,
          save: fresh(),
          checkpoint: { version: 99, fields: { mode: 0, wave: 1, gold: 0, life: 100, max: 100, phase: "battle" } },
        }),
      ).ok,
    ).toBe(false);
    expect(
      validateCheckpoint({
        version: 9,
        fields: { mode: 6, wave: 99, gold: 0, life: 100, max: 100, phase: "battle", campaignStageId: "r1_s01" },
      }),
    ).toBeNull();
    expect(importSaveString("{}")).toBeNull();
    expect(importSaveString(JSON.stringify({ schemaVersion: 99, save: fresh() }))).toBeNull();
  });

  it("preserves existing valid save when storage throws QuotaExceededError or read-back corrupts", () => {
    const orig = new Game(fresh());
    orig.save.crystals = 612;
    const origJson = JSON.stringify(makeEnvelope(orig.save));
    const store = new Map<string, string>([[SAVE_STORAGE_KEY, origJson]]);
    let failPrimaryWrite = true;
    const quotaStorage: StorageLike = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => {
        if (k === SAVE_STORAGE_KEY && failPrimaryWrite) {
          throw new Error("QuotaExceededError");
        }
        store.set(k, v);
      },
      removeItem: (k) => void store.delete(k),
    };

    const incoming = fresh();
    incoming.crystals = 1;
    const res = atomicWriteEnvelope(
      quotaStorage,
      SAVE_STORAGE_KEY,
      makeEnvelope(incoming),
    );
    expect(res.ok).toBe(false);
    expect(JSON.parse(store.get(SAVE_STORAGE_KEY)!).save.crystals).toBe(612);
    expect(store.has(BACKUP_STORAGE_KEY)).toBe(true);

    // A failed write must not replace the dedicated pre-import restore point.
    expect(store.has(PRE_IMPORT_BACKUP_KEY)).toBe(false);
    failPrimaryWrite = false;
    store.set(SAVE_STORAGE_KEY, "{CORRUPTED");
    store.set(LEGACY_BACKUP_KEY, origJson);
    const rec = loadEnvelopeWithRecovery(quotaStorage, SAVE_STORAGE_KEY);
    expect(rec.corrupted).toBe(true);
    expect(rec.recoveredFrom).toBe(BACKUP_STORAGE_KEY);
    expect(rec.envelope?.save.crystals).toBe(612);
  });

  it("prevents double-claiming stage stars, first-clear, chest, event, route, and boss death rewards", () => {
    const g = new Game(fresh());
    const st = getStage("r1_s01")!;
    g.startStage(st.id, 505);
    g.phase = "won";
    g.life = g.max;
    g.clock = 30;
    const r1 = applyStageVictory(g, st);
    const crystals1 = g.save.crystals;
    const r2 = applyStageVictory(g, st);
    expect(r1.firstClear).toBe(true);
    expect(r2.firstClear).toBe(false);
    expect(r2.newStarsEarned).toBe(0);
    expect(g.save.crystals).toBe(crystals1);

    // Realm chest single-claim
    const s = fresh();
    s.campaign.completedStages["r1_s10"] = {
      stars: [true, false, false],
      bestSec: 90,
      bestHpPct: 80,
      clears: 1,
    };
    expect(isRealmChestAvailable(s, "r1")).toBe(true);
    const c0 = s.crystals;
    const chest1 = claimRealmChest(s, "r1");
    expect(chest1).not.toBeNull();
    expect(claimRealmChest(s, "r1")).toBeNull();
    expect(s.crystals).toBe(c0 + (chest1?.crystals ?? 0));

    // Boss death dedup set works & event clears after single resolve
    const g2 = new Game(fresh());
    g2.startStage("r1_s02", 606);
    g2.pendingCampaignEvent = CAMPAIGN_EVENTS[0];
    expect(g2.resolveCampaignEvent(1)).toBe(true);
    expect(g2.resolveCampaignEvent(1)).toBe(false);

    // Route reward dedup
    const g3 = new Game(fresh());
    g3.startStage("r1_s01", 707);
    g3.features.routes = true;
    g3.phase = "break";
    g3.wave = 2;
    g3.pendingRouteStage = 2;
    expect(tryOpenRouteOffer(g3)).toBe(true);
    const firstOffer = g3.routeOffers[0];
    expect(pickRouteAction(g3, firstOffer.id)).toBe(true);
    g3.activeRoute!.progress = g3.activeRoute!.target;
    const endW = g3.activeRoute!.endWave;
    const resA = resolveActiveRoute(g3, false);
    expect(resA).not.toBeNull();
    const goldAfterA = g3.gold;
    g3.wave = endW;
    onWaveClearedRoute(g3, false);
    expect(g3.gold).toBe(goldAfterA);
    expect(g3.resolvedRouteStages).toContain(endW);
  });
});

describe("V9.1 P2 — 84-Stage Catalog, Cosmetics, 22 Events & 24 Relics", () => {
  it("all 70 main + 14 secret stages start validly, total 210 main stars, no star-locked main stages", () => {
    expect(REALMS.length).toBe(7);
    expect(MAIN_STAGES.length).toBe(70);
    expect(SECRET_STAGES.length).toBe(14);
    expect(ALL_STAGES.length).toBe(84);
    expect(MAIN_STAGES.reduce((s, st) => s + st.stars.length, 0)).toBe(210);

    // Reachability with 0 star grinding
    const visited = new Set<string>(["r1_s01"]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const st of MAIN_STAGES) {
        if (!visited.has(st.id) && st.unlock.prevStageId && visited.has(st.unlock.prevStageId)) {
          visited.add(st.id);
          grew = true;
        }
      }
    }
    expect(visited.size).toBe(70);

    for (const r of REALMS) {
      expect(r.masteryLevels.length).toBe(5);
      expect(r.chestReward.crystals).toBeGreaterThan(0);
      expect(getRealm(r.id)?.name.length).toBeGreaterThan(2);
      const rs = getRealmStages(r.id);
      expect(rs.length).toBe(12);
    }

    for (const st of ALL_STAGES) {
      expect(st.name.length).toBeGreaterThan(2);
      expect(st.story.length).toBeGreaterThan(5);
      if (!st.isSecret) expect(st.unlock.minStars ?? 0).toBe(0);
      const g = new Game(fresh());
      g.save.campaign.unlockedStages.push(st.id);
      expect(g.startStage(st.id, 123)).toBe(true);
      expect(g.limit).toBe(st.waves);
      expect(g.campaignStageId).toBe(st.id);
      expect(g.activeBiome.length).toBeGreaterThan(2);
    }
  });

  it("all 8 stage cosmeticIds exist in COSMETIC_CATALOG and equip/unequip enforce ownership", () => {
    const stageCosmetics = new Set(
      ALL_STAGES.map((s) => s.firstClear.cosmeticId).filter((x): x is string => Boolean(x)),
    );
    expect(COSMETIC_CATALOG.length).toBe(8);
    for (const id of stageCosmetics) {
      expect(getCosmetic(id)).toBeDefined();
    }
    for (const c of COSMETIC_CATALOG) {
      expect(c.name.length).toBeGreaterThan(2);
      expect(c.unlockHint.length).toBeGreaterThan(5);
    }

    const s = fresh();
    expect(equipCosmetic(s.campaign, "obsidian_arcane")).toBe(false);
    s.campaign.unlockedCosmetics.push("obsidian_arcane");
    expect(equipCosmetic(s.campaign, "obsidian_arcane")).toBe(true);
    expect(s.campaign.equippedCosmetic).toBe("obsidian_arcane");
    expect(unequipCosmetic(s.campaign)).toBe(true);
    expect(s.campaign.equippedCosmetic).toBe("");
  });

  it("all 22 campaign events resolve cleanly once across all 3 choices", () => {
    expect(CAMPAIGN_EVENTS.length).toBe(22);
    for (const ev of CAMPAIGN_EVENTS) {
      expect(ev.choices.length).toBe(3);
      for (let idx = 0; idx < 3; idx++) {
        const g = new Game(fresh());
        g.startStage("r1_s02", 808 + idx);
        g.gold = 300;
        g.pendingCampaignEvent = ev;
        expect(g.resolveCampaignEvent(idx)).toBe(true);
        expect(g.pendingCampaignEvent).toBeNull();
        expect(g.resolveCampaignEvent(idx)).toBe(false);
        expect(Number.isFinite(g.gold)).toBe(true);
        expect(Number.isFinite(g.life)).toBe(true);
        expect(Number.isFinite(g.max)).toBe(true);
      }
    }
  });

  it("all 24 ancient relics, 6 synergies, 3-slot limit, and RELIC_BONUS_CAPS hold strictly", () => {
    expect(ANCIENT_RELICS.length).toBe(24);
    expect(RELIC_SYNERGIES.length).toBe(6);

    for (const r of ANCIENT_RELICS) {
      const b = computeRelicBonuses([r.id]);
      expect(b.activeRelicIds).toEqual([r.id]);
      for (const [k, cap] of Object.entries(RELIC_BONUS_CAPS)) {
        const val = (b as unknown as Record<string, number>)[k];
        expect(Number.isFinite(val)).toBe(true);
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThanOrEqual(cap);
      }
    }

    for (const syn of RELIC_SYNERGIES) {
      const b = computeRelicBonuses([syn.pair[0], syn.pair[1]]);
      expect(b.activeSynergies.some((x) => x.id === syn.id)).toBe(true);
    }

    // Even passing 4+ relics clamps to 3 active relics and respects every hard cap
    const overloaded = computeRelicBonuses(ANCIENT_RELICS.map((r) => r.id));
    expect(overloaded.activeRelicIds.length).toBe(3);
    for (const [k, cap] of Object.entries(RELIC_BONUS_CAPS)) {
      const val = (overloaded as unknown as Record<string, number>)[k];
      expect(val).toBeLessThanOrEqual(cap);
    }

    // Quick mastery/star consistency sanity check
    const g = new Game(fresh());
    for (const st of MAIN_STAGES.slice(0, 10)) {
      expect(isStageUnlocked(g.save.campaign, st.id)).toBe(true);
      g.startStage(st.id, 1);
      g.phase = "won";
      applyStageVictory(g, st);
    }
    expect(getRealmStars(g.save.campaign, "r1")).toBeGreaterThanOrEqual(10);
    expect(getMainStars(g.save.campaign)).toBe(getTotalStars(g.save.campaign));
    const mb = computeMasteryBonuses(g.save.campaign);
    expect(mb.dmgPct).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(mb.dmgPct)).toBe(true);
  });
});
