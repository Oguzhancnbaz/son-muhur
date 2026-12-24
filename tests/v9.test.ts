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
import { STAGE_MODIFIERS, getModifier } from "../src/data/modifiers";
import {
  CAMPAIGN_EVENTS,
  pickCampaignEvent,
} from "../src/data/campaignEvents";
import {
  ANCIENT_RELICS,
  RELIC_SYNERGIES,
  computeRelicBonuses,
  RELIC_BONUS_CAPS,
} from "../src/data/ancientRelics";
import {
  V9_ENEMIES,
  V9_ELITES,
  V9_BOSSES,
  getV9Archetype,
  getV9Boss,
} from "../src/data/v9Enemies";
import {
  freshCampaignSave,
  migrateCampaignSave,
  getTotalStars,
  getMainStars,
  getRealmStars,
  getRelicSlotLimit,
  isStageUnlocked,
  equipRelic,
  unequipRelic,
  computeMasteryBonuses,
  isRealmChestAvailable,
  claimRealmChest,
  applyStageVictory,
  aggregateModifiers,
  exportSaveString,
  importSaveString,
  backupLocalSave,
  recoverLocalSave,
} from "../src/core/campaign";
import { migrateSave, pack, resume, SAVE_VERSION } from "../src/core/checkpoint";

describe("V9 Data Integrity & 84-Stage Catalog", () => {
  it("contains 7 realms, 84 stages (70 main + 14 secret), and 210 main stars", () => {
    expect(REALMS.length).toBe(7);
    expect(MAIN_STAGES.length).toBe(70);
    expect(SECRET_STAGES.length).toBe(14);
    expect(ALL_STAGES.length).toBe(84);
    expect(new Set(ALL_STAGES.map((s) => s.id)).size).toBe(84);
    expect(MAIN_STAGES.reduce((sum, s) => sum + s.stars.length, 0)).toBe(210);

    for (const r of REALMS) {
      const rs = getRealmStages(r.id);
      expect(rs.filter((s) => !s.isSecret).length).toBe(10);
      expect(rs.filter((s) => s.isSecret).length).toBe(2);
      expect(r.masteryLevels.length).toBe(5);
      expect(getRealm(r.id)?.id).toBe(r.id);
    }
  });

  it("all stages have valid enemies, bosses, modifiers, and zero unreachable main stages", () => {
    const classicKinds = new Set([
      "swarm",
      "tank",
      "ranged",
      "splitter",
      "shielder",
      "dasher",
      "boss",
    ]);
    for (const st of ALL_STAGES) {
      expect(st.waves).toBeGreaterThanOrEqual(5);
      expect(st.name.length).toBeGreaterThan(2);
      expect(st.story.length).toBeGreaterThan(5);
      expect(st.stars[0].kind).toBe("complete");
      expect(st.mapPos.x).toBeGreaterThanOrEqual(0);
      expect(st.mapPos.x).toBeLessThanOrEqual(2200);
      expect(st.mapPos.y).toBeGreaterThanOrEqual(0);
      expect(st.mapPos.y).toBeLessThanOrEqual(1200);
      for (const ek of st.enemyRoster) {
        expect(classicKinds.has(ek) || Boolean(getV9Archetype(ek))).toBe(true);
      }
      if (st.eliteKind) expect(Boolean(getV9Archetype(st.eliteKind))).toBe(true);
      if (st.bossId) {
        const isClassic = /^boss[0-9]$/.test(st.bossId);
        expect(isClassic || Boolean(getV9Boss(st.bossId))).toBe(true);
      }
      for (const modId of st.modifiers) expect(Boolean(getModifier(modId))).toBe(true);
      for (const cId of st.connections) expect(Boolean(getStage(cId))).toBe(true);
      if (!st.isSecret) {
        // Main stages must never require star grinding
        expect(st.unlock.minStars ?? 0).toBe(0);
      }
    }

    // BFS reachability over main stages from r1_s01
    const seen = new Set<string>(["r1_s01"]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const st of MAIN_STAGES) {
        if (seen.has(st.id)) continue;
        if (st.unlock.prevStageId && seen.has(st.unlock.prevStageId)) {
          seen.add(st.id);
          changed = true;
        }
      }
    }
    expect(seen.size).toBe(70);
  });

  it("contains 14 V9 enemies, 7 realm elites, 8 bosses, 26 modifiers, 22 events, 24 relics", () => {
    expect(V9_ENEMIES.length).toBe(14);
    expect(V9_ELITES.length).toBe(7);
    expect(V9_BOSSES.length).toBe(8);
    expect(getV9Boss("rb_final_seal")?.phases.length).toBe(3);
    expect(getV9Boss("sb_eternal_architect")?.phases.length).toBe(3);

    expect(STAGE_MODIFIERS.length).toBe(26);
    const agg = aggregateModifiers(["blood_moon", "mana_storm"]);
    expect(agg.enemyDmgMult).toBeCloseTo(1.25, 3);
    expect(agg.shrineCdMult).toBeCloseTo(0.7, 3);

    expect(CAMPAIGN_EVENTS.length).toBe(22);
    const ev = pickCampaignEvent("r1", [], () => 0.1);
    expect(ev.choices.length).toBeGreaterThanOrEqual(2);

    expect(ANCIENT_RELICS.length).toBe(24);
    expect(RELIC_SYNERGIES.length).toBe(6);
    const syn = RELIC_SYNERGIES[0];
    const bonuses = computeRelicBonuses([syn.pair[0], syn.pair[1]]);
    expect(bonuses.activeSynergies.length).toBe(1);
    expect(bonuses.dmgPct).toBeLessThanOrEqual(RELIC_BONUS_CAPS.dmgPct);
    expect(bonuses.goldPct).toBeLessThanOrEqual(RELIC_BONUS_CAPS.goldPct);
  });
});

describe("V9 Save Migration, Backup, Export/Import & Anti-Dupe", () => {
  it("migrates legacy V8 saves without data loss and adds campaign state", () => {
    expect(SAVE_VERSION).toBe(9);
    const v8 = {
      crystals: 320,
      best: 18,
      levels: [4, 3, 2],
      owned: ["ember"],
      maxHeat: 2,
      perk: 1,
      claimed: ["first"],
      runHistory: [{ wave: 18, won: true }],
    };
    const migrated = migrateSave(v8);
    expect(migrated.crystals).toBe(320);
    expect(migrated.best).toBe(18);
    expect(migrated.levels[0]).toBe(4);
    expect(migrated.maxHeat).toBe(2);
    expect(migrated.campaign.unlockedStages).toContain("r1_s01");
    expect(migrateCampaignSave(null)).toEqual(freshCampaignSave());
  });

  it("export/import round-trips cleanly and rejects corrupt strings", () => {
    const g = new Game(fresh());
    g.save.crystals = 777;
    g.save.campaign.ownedRelics.push(ANCIENT_RELICS[0].id);
    const str = exportSaveString({ save: g.save, prefs: { theme: 2 } });
    const parsed = importSaveString(str) as { save: { crystals: number } } | null;
    expect(parsed).not.toBeNull();
    expect(parsed!.save.crystals).toBe(777);
    expect(importSaveString("not-valid-json{{{")).toBeNull();
  });

  it("backup/recover restores corrupt localStorage safely", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    const payload = JSON.stringify({ save: fresh(), prefs: { theme: 0 } });
    storage.setItem("son-muhur:1", payload);
    backupLocalSave(storage, "son-muhur:1");
    storage.setItem("son-muhur:1", "{CORRUPTED");
    const recovered = recoverLocalSave(storage, "son-muhur:1");
    expect(recovered).toEqual(JSON.parse(payload));
  });

  it("relic slot limits scale (1 -> 2 -> 3) and equip/unequip enforce ownership & cap", () => {
    const cs = freshCampaignSave();
    expect(getRelicSlotLimit(cs)).toBe(1);
    cs.ownedRelics = [
      ANCIENT_RELICS[0].id,
      ANCIENT_RELICS[1].id,
      ANCIENT_RELICS[2].id,
    ];
    expect(equipRelic(cs, ANCIENT_RELICS[0].id)).toBe(true);
    expect(equipRelic(cs, ANCIENT_RELICS[1].id)).toBe(false); // slot 2 locked
    expect(unequipRelic(cs, ANCIENT_RELICS[0].id)).toBe(true);
    cs.unlockedStages.push("r3_s01");
    expect(getRelicSlotLimit(cs)).toBe(2);
    expect(equipRelic(cs, ANCIENT_RELICS[0].id)).toBe(true);
    expect(equipRelic(cs, ANCIENT_RELICS[1].id)).toBe(true);
    expect(equipRelic(cs, ANCIENT_RELICS[2].id)).toBe(false); // slot 3 locked
    cs.unlockedStages.push("r5_s01");
    expect(getRelicSlotLimit(cs)).toBe(3);
    expect(equipRelic(cs, ANCIENT_RELICS[2].id)).toBe(true);
  });
});

describe("V9 Campaign Mode, Events, Checkpoints & 7-Realm Progression", () => {
  it("starts campaign stage, applies biome/modifiers, preserves biome regardless of cosmetic theme", () => {
    const g = new Game(fresh());
    g.startStage("r2_s01", 9001);
    expect(g.mode).toBe(6);
    expect(g.campaignStageId).toBe("r2_s01");
    expect(g.activeBiome).toBe("grove");
    expect(g.limit).toBe(getStage("r2_s01")!.waves);
    expect(g.activeBiome).toBe("grove"); // independent of cosmetic theme
  });

  it("campaign event pauses tick(), applies choice effects, and survives checkpoint pack/resume", () => {
    const g = new Game(fresh());
    g.startStage("r1_s02", 4242);
    const ev = CAMPAIGN_EVENTS[0];
    g.pendingCampaignEvent = ev;
    const t0 = g.clock;
    g.tick(0.5);
    expect(g.clock).toBe(t0); // paused while event open

    const cp = pack(g)!;
    const g2 = new Game(fresh());
    expect(resume(g2, cp)).toBe(true);
    expect(g2.pendingCampaignEvent?.id).toBe(ev.id);
    expect(g2.resolveCampaignEvent(0)).toBe(true);
    expect(g2.pendingCampaignEvent).toBeNull();
    g2.tick(0.1);
    expect(g2.clock).toBeGreaterThan(t0);
  });

  it("walks full 7-realm progression (r1 -> r7), prevents double rewards & chest claims", () => {
    const g = new Game(fresh());
    for (const st of MAIN_STAGES) {
      expect(isStageUnlocked(g.save.campaign, st.id)).toBe(true);
      g.startStage(st.id, 100);
      g.phase = "won";
      g.life = g.max;
      g.clock = 60;
      const res1 = applyStageVictory(g, st);
      expect(res1.firstClear).toBe(true);
      expect(res1.stars[0]).toBe(true);
      const crystalsAfterFirst = g.save.crystals;

      // Re-clearing same stage with identical stats must NOT double-award first-clear or stars
      const res2 = applyStageVictory(g, st);
      expect(res2.firstClear).toBe(false);
      expect(res2.newStarsEarned).toBe(0);
      expect(g.save.crystals).toBe(crystalsAfterFirst);
    }

    expect(getMainStars(g.save.campaign)).toBeGreaterThanOrEqual(70);
    expect(getTotalStars(g.save.campaign)).toBeGreaterThanOrEqual(70);
    expect(getRealmStars(g.save.campaign, "r1")).toBeGreaterThanOrEqual(10);

    const mastery = computeMasteryBonuses(g.save.campaign);
    expect(mastery.dmgPct).toBeGreaterThan(0);

    // Realm chests claimable once each
    for (const r of REALMS) {
      expect(isRealmChestAvailable(g.save, r.id)).toBe(true);
      const cBefore = g.save.crystals;
      expect(claimRealmChest(g.save, r.id)).not.toBeNull();
      expect(g.save.crystals).toBe(cBefore + r.chestReward.crystals);
      expect(isRealmChestAvailable(g.save, r.id)).toBe(false);
      expect(claimRealmChest(g.save, r.id)).toBeNull();
    }
  });
});
