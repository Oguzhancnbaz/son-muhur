import { build } from "esbuild";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir, cpus } from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);

if (!isMainThread) {
  const { bundlePath, jobs } = workerData;
  const mod = await import(pathToFileURL(bundlePath).href);
  const {
    Game,
    fresh,
    cost,
    U,
    connect,
    ALL_STAGES,
    REALMS,
    ANCIENT_RELICS,
    getRelicSlotLimit,
    equipRelic,
    cards,
  } = mod;

  const stageById = new Map(ALL_STAGES.map((s) => [s.id, s]));
  const realmById = new Map(REALMS.map((r) => [r.id, r]));

  function makeRng(seed) {
    let state = (seed >>> 0) || 1;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  const UPGRADE_WEIGHTS = {
    beginner: [0.9, 0.9, 0.14, 0.25, 1.5, 1.4],
    random: [1, 1, 1, 1, 1, 1],
    offense: [1.35, 1.2, 0.18, 0.35, 3.0, 2.7],
    defense: [0.92, 0.95, 0.22, 0.28, 2.0, 2.0],
    economy: [0.95, 1.0, 0.18, 0.3, 2.4, 2.2],
    crit: [1.2, 1.05, 0.16, 0.72, 2.3, 2.4],
    shrine_master: [1.0, 1.05, 0.2, 0.34, 2.6, 2.6],
    fusion: [1.1, 1.1, 0.18, 0.4, 2.9, 2.8],
    optimized: [1.18, 1.18, 0.2, 0.5, 3.0, 2.9],
    maxed: [1.2, 1.2, 0.2, 0.52, 3.1, 2.9],
  };

  const CARD_PREFS = {
    offense: new Set([0, 1, 24, 21, 29, 10, 11, 19, 20, 36]),
    defense: new Set([4, 6, 16, 17, 27, 13, 25, 30, 32]),
    economy: new Set([5, 22, 9, 38, 39, 15, 12, 7]),
    crit: new Set([3, 18, 33, 20, 10, 0, 24, 21, 29, 36, 37]),
    shrine_master: new Set([30, 31, 32, 34, 35, 7, 28, 26, 13]),
    fusion: new Set([13, 14, 12, 15, 18, 20, 24, 21, 17, 4, 26, 28, 30, 31, 38, 39, 10, 16]),
    optimized: new Set([0, 1, 3, 5, 7, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 26, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39]),
    maxed: new Set([0, 1, 3, 5, 7, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 26, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39]),
  };

  const SPEC_PREFS = {
    offense: ["executioner", "stormcaller"],
    defense: ["guardian", "chronomancer"],
    economy: ["alchemist", "stormcaller"],
    crit: ["executioner", "stormcaller"],
    shrine_master: ["soulbinder", "chronomancer"],
    fusion: ["stormcaller", "alchemist", "executioner"],
    optimized: ["stormcaller", "executioner", "guardian"],
    maxed: ["executioner", "stormcaller", "alchemist"],
  };

  const RELIC_PREFS = {
    offense: ["obsidian_prism", "ember_core", "eclipse_blade"],
    defense: ["ruin_bulwark", "frost_aegis", "sanctuary_heart"],
    economy: ["merchant_seal", "guild_ledger", "astral_vault"],
    crit: ["obsidian_prism", "glacier_lance", "void_lens"],
    shrine_master: ["shrine_bell", "horizon_astrolabe", "fever_conduit"],
    fusion: ["fever_conduit", "viper_fang", "ember_core"],
    optimized: ["obsidian_prism", "guild_ledger", "brass_repeater"],
    maxed: ["final_seal_crown", "brass_repeater", "void_lens"],
  };

  function resolveMetaGear(profile, realmIdx) {
    if (profile === "maxed") return { meta: 10, gear: 5, mastery: 5 };
    if (profile === "beginner") {
      return {
        meta: Math.min(3, Math.floor(realmIdx * 0.5)),
        gear: realmIdx >= 3 ? 0 : -1,
        mastery: Math.min(2, realmIdx),
      };
    }
    if (profile === "random") {
      return {
        meta: Math.min(5, realmIdx),
        gear: realmIdx >= 2 ? Math.min(2, Math.floor(realmIdx / 2)) : -1,
        mastery: Math.min(3, realmIdx),
      };
    }
    const meta = [0, 1, 3, 4, 6, 7, 8][realmIdx] ?? 0;
    const gear = [-1, 0, 1, 2, 2, 3, 3][realmIdx] ?? -1;
    const mastery = Math.min(4, realmIdx);
    return { meta, gear, mastery };
  }

  function pickRelics(cs, profile, realmIdx) {
    if (profile === "beginner" || profile === "random") return [];
    const owned = [];
    // Grant a realistic subset of relics available up to this realm
    for (const r of ANCIENT_RELICS) {
      if (!r.realmId) continue;
      const ri = realmById.get(r.realmId)?.index ?? 0;
      if (ri <= realmIdx || profile === "maxed") owned.push(r.id);
    }
    cs.ownedRelics = owned;
    const limit = profile === "maxed" ? 3 : realmIdx >= 4 ? 3 : realmIdx >= 2 ? 2 : 1;
    const pref = RELIC_PREFS[profile] || [];
    const chosen = [];
    for (const id of pref) {
      if (chosen.length >= limit) break;
      if (owned.includes(id)) chosen.push(id);
    }
    for (const id of owned) {
      if (chosen.length >= limit) break;
      if (!chosen.includes(id)) chosen.push(id);
    }
    cs.equippedRelics = chosen.slice(0, getRelicSlotLimit(cs));
    if (cs.equippedRelics.length < limit) {
      cs.equippedRelics = chosen;
    }
    return cs.equippedRelics;
  }

  function chooseCard(profile, offers, rng, stage) {
    if (!offers.length) return -1;
    if (profile === "random") return offers[Math.floor(rng() * offers.length)];
    if (profile === "beginner") return offers[0];
    // For element_win or fusion stars, optimized honors stage objective
    if ((profile === "optimized" || profile === "maxed") && stage) {
      if (stage.stars.some((st) => st.kind === "fusion")) {
        const match = offers.find((id) => CARD_PREFS.fusion.has(id));
        if (match !== undefined) return match;
      }
    }
    const pref = CARD_PREFS[profile];
    if (pref) {
      const match = offers.find((id) => pref.has(id));
      if (match !== undefined) return match;
    }
    return offers[0];
  }

  function chooseElement(profile, stage, rng) {
    if (profile === "random") return Math.floor(rng() * 6);
    if (profile === "optimized" || profile === "maxed") {
      const elStar = stage.stars.find((s) => s.kind === "element_win" && s.elementIndex !== undefined);
      if (elStar) return elStar.elementIndex;
    }
    if (profile === "crit") return 5;
    if (profile === "economy") return 3;
    if (profile === "defense") return 1;
    if (profile === "shrine_master") return 2;
    return 0;
  }

  function runOne(stageId, profile, seed) {
    const stage = stageById.get(stageId);
    const realm = realmById.get(stage.realmId);
    const realmIdx = realm.index;
    const rng = makeRng(seed);
    const s = fresh();
    const { meta, gear, mastery } = resolveMetaGear(profile, realmIdx);
    s.levels.fill(meta);
    if (gear >= 0) s.equipped.fill(gear);
    for (let i = 0; i <= realmIdx; i++) {
      const rid = REALMS[i].id;
      s.campaign.realmMastery[rid] = mastery;
    }
    if (realmIdx >= 2) {
      // Simulate having unlocked 2nd/3rd relic slots realistically via earlier realm stars
      for (let i = 0; i < realmIdx; i++) {
        const rs = REALMS[i].id;
        for (let st = 1; st <= 10; st++) {
          const sid = `${rs}_s${String(st).padStart(2, "0")}`;
          s.campaign.completedStages[sid] = {
            stars: [true, true, st <= 6],
            bestSec: 120,
            bestHpPct: 80,
            clears: 1,
          };
        }
      }
    }
    const equippedRelics = pickRelics(s.campaign, profile, realmIdx);

    const g = new Game(s);
    g.drawRandom = rng;
    g.element = chooseElement(profile, stage, rng);
    g.startStage(stageId, seed);
    if (profile === "optimized" || profile === "maxed") {
      g.setSpeed(1); // keep baseline consistent interrupt window
    }

    const useShrines =
      profile === "shrine_master" ||
      profile === "fusion" ||
      profile === "optimized" ||
      profile === "maxed" ||
      (profile === "defense" && realmIdx >= 2);
    const useFocus = profile === "optimized" || profile === "maxed" || profile === "crit";
    const buyInterval = profile === "beginner" ? 48 : 24;
    const maxSec = stage.waves * 42 + 120;
    const maxTicks = Math.ceil(maxSec * 60);
    const pickedCards = [];
    let eventsResolved = 0;
    let shrinesUsed = 0;
    let elapsedSec = 0;
    let starCount = 0;

    for (let i = 0; i < maxTicks && g.life > 0 && g.phase !== "won" && g.phase !== "lost"; i++) {
      // Handle random campaign events
      if (g.pendingCampaignEvent) {
        const choices = g.pendingCampaignEvent.choices;
        let idx = 0;
        if (profile === "random") idx = Math.floor(rng() * choices.length);
        else if (profile === "defense") {
          const safe = choices.findIndex((c) => (c.effects.hpPctDelta || 0) >= 0 && (c.effects.barrierPct || 0) > 0);
          idx = safe >= 0 ? safe : 0;
        } else if (profile === "economy") {
          const rich = choices.findIndex((c) => (c.effects.goldDelta || 0) > 0 || (c.effects.crystalBonus || 0) > 0);
          idx = rich >= 0 ? rich : 0;
        }
        g.resolveCampaignEvent(idx);
        eventsResolved++;
      }

      // Handle card draft
      if (g.offers.length) {
        // Respect max_cards star objective only on optimized/maxed if safe
        const maxCardObj = stage.stars.find((st) => st.kind === "max_cards");
        if (
          (profile === "optimized" || profile === "maxed") &&
          maxCardObj &&
          g.cards.size >= maxCardObj.target
        ) {
          g.skipDraft();
        } else {
          const pick = chooseCard(profile, g.offers, rng, stage);
          if (pick >= 0) {
            g.pick(pick);
            pickedCards.push(pick);
          }
        }
      }

      // Handle specs & shrines non-blocking offers
      if (g.specOffers.length) {
        const pref = SPEC_PREFS[profile] || [];
        const chosen =
          profile === "random"
            ? g.specOffers[Math.floor(rng() * g.specOffers.length)]
            : pref.find((id) => g.specOffers.includes(id)) || g.specOffers[0];
        g.pickSpecialization(chosen);
      }
      if (g.specPathOffered && !g.specPath) {
        g.pickSpecPath(profile === "defense" ? "b" : profile === "random" ? (rng() < 0.5 ? "a" : "b") : "a");
      }
      if (g.shrineUpgradeOffers.length) {
        const idx = g.shrineUpgradeOffers[0];
        const path = profile === "defense" ? (idx === 2 ? "a" : "b") : profile === "random" ? (rng() < 0.5 ? "a" : "b") : "a";
        g.pickShrinePath(idx, path);
      }

      if (i % buyInterval === 0 && (g.phase === "battle" || g.phase === "break")) {
        // Upgrade buying
        if (profile === "random") {
          const avail = U.map((u, k) => (g.levels[k] < u.max && g.gold >= g.price(k) ? k : -1)).filter((k) => k >= 0);
          if (avail.length && rng() < 0.65) g.buy(avail[Math.floor(rng() * avail.length)]);
        } else {
          const w = UPGRADE_WEIGHTS[profile] || UPGRADE_WEIGHTS.offense;
          const sorted = U.map((u, k) => [
            k,
            g.levels[k] >= u.max ? Infinity : g.price(k) / w[k],
          ]).sort((a, b) => a[1] - b[1]);
          if (sorted[0][1] < Infinity) g.buy(sorted[0][0]);
        }

        // Overcharge / fortify sinks
        if (g.canOvercharge && g.gold >= g.overchargeCost()) {
          if (profile === "defense" && g.life < g.max * 0.65 && g.gold >= g.fortifyCost()) {
            g.buyFortify();
          } else if (profile !== "beginner" && profile !== "economy") {
            g.buyOvercharge();
          } else if (profile === "economy" && g.wave >= stage.waves - 2) {
            g.buyOvercharge();
          }
        }

        // Active focus (treasure goblin first, else boss)
        if (useFocus && g.phase === "battle") {
          const tGob = g.mobs.active.find((m) => m.live && m.kind === "treasure");
          if (tGob) g.focusTarget(tGob.x, tGob.y);
          else if (g.boss) g.focusTarget(g.boss.x, g.boss.y);
        }

        // Shrines + Echo / Interrupt
        if (useShrines && g.phase === "battle" && g.mobs.active.length > 0) {
          if (g.link.cooldown <= 0 && g.link.remaining <= 0) {
            const sIdx = g.boss ? 2 : i % 3;
            if (connect(g, sIdx)) shrinesUsed++;
          }
          const bossTel = g.boss && (g.boss.telegraph > 0 || g.boss.special < g.interruptWindow);
          if (g.burst <= 0 && (bossTel || (g.link.remaining > 0 && !g.link.echoed) || g.mobs.active.length >= 5 || g.boss)) {
            g.pulse();
          }
        } else if (profile !== "beginner" && g.phase === "battle" && g.burst <= 0 && (g.mobs.active.length >= 6 || g.boss)) {
          g.pulse();
        }

        // Ultimate
        if (g.specUltimateUnlocked && g.specUltCd <= 0 && g.phase === "battle" && (g.boss || g.mobs.active.length >= 5)) {
          g.activateUltimate();
        }
      }

      g.tick(1 / 60);
      elapsedSec = (i + 1) / 60;
    }

    const won = g.phase === "won";
    const stars = won && g.lastStageResult ? g.lastStageResult.stars : [false, false, false];
    starCount = Number(stars[0]) + Number(stars[1]) + Number(stars[2]);
    const elemDmg = g.analytics.elementDamage || 0;
    const fusionDmg = g.analytics.fusionDamage || 0;
    const specDmg = g.analytics.specDamage || 0;
    const shrineDmg = g.analytics.shrineDamage || 0;
    const towerDmg = Math.max(0, (g.report.damage || 0) - elemDmg - fusionDmg - specDmg - shrineDmg);
    const bossTimes = Object.values(g.analytics.bossKillTimes || {});

    return {
      stageId,
      realmId: stage.realmId,
      isSecret: stage.isSecret,
      profile,
      won,
      deathWave: won ? stage.waves : g.wave,
      sec: Math.round(elapsedSec * 10) / 10,
      crystals: g.earned,
      stars,
      starCount,
      bossKillSec: bossTimes.length ? bossTimes.reduce((a, b) => a + b, 0) / bossTimes.length : 0,
      pickedCards,
      fusionsCount: g.activeFusions.length,
      fusions: g.activeFusions,
      relicsCount: equippedRelics.length,
      equippedRelics,
      modifiers: stage.modifiers,
      goldEarned: g.stageGoldEarned,
      elitesKilled: g.stageElitesKilled,
      treasureCaught: g.report.jackpots,
      treasureMissed: g.analytics.missedTreasures,
      shrinesUsed,
      eventsResolved,
      spec: g.spec || "",
      dmgTower: Math.round(towerDmg),
      dmgElement: Math.round(elemDmg),
      dmgFusion: Math.round(fusionDmg),
      dmgSpec: Math.round(specDmg),
      dmgShrine: Math.round(shrineDmg),
    };
  }

  const results = [];
  for (const job of jobs) {
    results.push(runOne(job.stageId, job.profile, job.seed));
  }
  parentPort.postMessage(results);
} else {
  const t0 = Date.now();
  const args = process.argv.slice(2);
  const quick = args.includes("--quick");
  const tagArg = args.find((a) => a.startsWith("--tag="));
  const outArg = args.find((a) => a.startsWith("--out="));
  const seedsArg = args.find((a) => a.startsWith("--seeds="));
  const tag = tagArg ? tagArg.split("=")[1] : "before";
  const outPrefix = outArg ? outArg.split("=")[1] : `v9-sim-${tag}`;
  const seedsPerPair = quick ? 2 : Math.max(1, Number(seedsArg?.split("=")[1] || 12));

  const root = resolve(".");
  const tmpBundle = join(tmpdir(), `son-muhur-v9-sim-${process.pid}.mjs`);

  const entrySource = `
export { Game, fresh, cost, U } from "./src/core/game";
export { connect } from "./src/core/shrines";
export { cards } from "./src/core/relics";
export { REALMS } from "./src/data/realms";
export { ALL_STAGES, MAIN_STAGES, SECRET_STAGES } from "./src/data/stages";
export { ANCIENT_RELICS } from "./src/data/ancientRelics";
export { getRelicSlotLimit, equipRelic } from "./src/core/campaign";
`;

  await build({
    stdin: { contents: entrySource, resolveDir: root, loader: "ts" },
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: tmpBundle,
    logLevel: "silent",
  });

  const infoMod = await import(pathToFileURL(tmpBundle).href);
  const { ALL_STAGES, REALMS, cards } = infoMod;

  const PROFILES = [
    "beginner",
    "random",
    "offense",
    "defense",
    "economy",
    "crit",
    "shrine_master",
    "fusion",
    "optimized",
    "maxed",
  ];

  const stages = quick ? ALL_STAGES.filter((s) => !s.isSecret) : ALL_STAGES;
  const jobs = [];
  for (const stage of stages) {
    for (const profile of PROFILES) {
      for (let s = 0; s < seedsPerPair; s++) {
        jobs.push({
          stageId: stage.id,
          profile,
          seed: 1000 + s * 7919 + stage.stageNumber * 31 + (stage.isSecret ? 50000 : 0),
        });
      }
    }
  }

  const workerCount = Math.max(2, Math.min(8, Math.floor(cpus().length * 0.65)));
  const chunkSize = Math.ceil(jobs.length / workerCount);
  console.log(
    `[v9-sim] tag=${tag} totalRuns=${jobs.length} stages=${stages.length} profiles=${PROFILES.length} seeds=${seedsPerPair} workers=${workerCount}`,
  );

  const workerPromises = [];
  for (let w = 0; w < workerCount; w++) {
    const slice = jobs.slice(w * chunkSize, (w + 1) * chunkSize);
    if (!slice.length) continue;
    workerPromises.push(
      new Promise((res, rej) => {
        const worker = new Worker(__filename, {
          workerData: { bundlePath: tmpBundle, jobs: slice },
        });
        worker.once("message", res);
        worker.once("error", rej);
        worker.once("exit", (code) => {
          if (code !== 0) rej(new Error(`Worker exited ${code}`));
        });
      }),
    );
  }

  const allResults = [];
  try {
    const chunks = await Promise.all(workerPromises);
    for (const c of chunks) for (const r of c) allResults.push(r);
  } finally {
    rmSync(tmpBundle, { force: true });
  }

  // Aggregation
  const stageStats = {};
  const realmStats = {};
  const profileStats = {};
  const cardCounts = {};
  const fusionCounts = {};
  const specStats = {};
  const modStats = {};
  const relicStats = {};
  const globalDmg = { tower: 0, element: 0, fusion: 0, spec: 0, shrine: 0 };
  let totalWins = 0;
  let totalTreasureCaught = 0;
  let totalTreasureMissed = 0;
  let totalEvents = 0;
  let totalElites = 0;

  const ensureBucket = () => ({
    runs: 0,
    wins: 0,
    deathWaveSum: 0,
    secSum: 0,
    crSum: 0,
    s0: 0,
    s1: 0,
    s2: 0,
    threeStar: 0,
    bossKillSum: 0,
    bossKillN: 0,
    fusionsSum: 0,
    relicsSum: 0,
    tCaught: 0,
    tMissed: 0,
  });

  const addTo = (b, r) => {
    b.runs++;
    if (r.won) b.wins++;
    b.deathWaveSum += r.deathWave;
    b.secSum += r.sec;
    b.crSum += r.crystals;
    if (r.stars[0]) b.s0++;
    if (r.stars[1]) b.s1++;
    if (r.stars[2]) b.s2++;
    if (r.starCount === 3) b.threeStar++;
    if (r.bossKillSec > 0) {
      b.bossKillSum += r.bossKillSec;
      b.bossKillN++;
    }
    b.fusionsSum += r.fusionsCount;
    b.relicsSum += r.relicsCount;
    b.tCaught += r.treasureCaught;
    b.tMissed += r.treasureMissed;
  };

  const optByStage = {};
  const begByStage = {};
  const maxByStage = {};

  for (const r of allResults) {
    if (r.won) totalWins++;
    totalTreasureCaught += r.treasureCaught;
    totalTreasureMissed += r.treasureMissed;
    totalEvents += r.eventsResolved;
    totalElites += r.elitesKilled;
    globalDmg.tower += r.dmgTower;
    globalDmg.element += r.dmgElement;
    globalDmg.fusion += r.dmgFusion;
    globalDmg.spec += r.dmgSpec;
    globalDmg.shrine += r.dmgShrine;

    stageStats[r.stageId] ??= ensureBucket();
    addTo(stageStats[r.stageId], r);

    realmStats[r.realmId] ??= ensureBucket();
    addTo(realmStats[r.realmId], r);

    profileStats[r.profile] ??= ensureBucket();
    addTo(profileStats[r.profile], r);

    if (r.profile === "optimized") {
      optByStage[r.stageId] ??= ensureBucket();
      addTo(optByStage[r.stageId], r);
    } else if (r.profile === "beginner") {
      begByStage[r.stageId] ??= ensureBucket();
      addTo(begByStage[r.stageId], r);
    } else if (r.profile === "maxed") {
      maxByStage[r.stageId] ??= ensureBucket();
      addTo(maxByStage[r.stageId], r);
    }

    for (const cid of r.pickedCards) cardCounts[cid] = (cardCounts[cid] || 0) + 1;
    for (const fid of r.fusions) fusionCounts[fid] = (fusionCounts[fid] || 0) + 1;
    if (r.spec) {
      specStats[r.spec] ??= { runs: 0, wins: 0 };
      specStats[r.spec].runs++;
      if (r.won) specStats[r.spec].wins++;
    }
    for (const mid of r.modifiers || []) {
      modStats[mid] ??= { runs: 0, wins: 0, waveSum: 0 };
      modStats[mid].runs++;
      if (r.won) modStats[mid].wins++;
      modStats[mid].waveSum += r.deathWave;
    }
    for (const rid of r.equippedRelics || []) {
      relicStats[rid] ??= { runs: 0, wins: 0 };
      relicStats[rid].runs++;
      if (r.won) relicStats[rid].wins++;
    }
  }

  const fmt = (b) => ({
    runs: b.runs,
    winRate: +(b.wins / Math.max(1, b.runs) * 100).toFixed(1),
    avgWave: +(b.deathWaveSum / Math.max(1, b.runs)).toFixed(2),
    avgSec: +(b.secSum / Math.max(1, b.runs)).toFixed(1),
    crPerMin: +((b.crSum / Math.max(1, b.secSum)) * 60).toFixed(1),
    star1Pct: +(b.s0 / Math.max(1, b.runs) * 100).toFixed(1),
    star2Pct: +(b.s1 / Math.max(1, b.runs) * 100).toFixed(1),
    star3Pct: +(b.s2 / Math.max(1, b.runs) * 100).toFixed(1),
    threeStarPct: +(b.threeStar / Math.max(1, b.runs) * 100).toFixed(1),
    avgBossKillSec: b.bossKillN ? +(b.bossKillSum / b.bossKillN).toFixed(1) : 0,
    avgFusions: +(b.fusionsSum / Math.max(1, b.runs)).toFixed(2),
    avgRelics: +(b.relicsSum / Math.max(1, b.runs)).toFixed(2),
    treasureCatchPct:
      b.tCaught + b.tMissed > 0
        ? +(b.tCaught / (b.tCaught + b.tMissed) * 100).toFixed(1)
        : 0,
  });

  const tooHard = [];
  const tooEasy = [];
  const unreachableStars = [];

  const goldLimitStages = [];
  let mainStarsReachable = 0;
  let secretStarsReachable = 0;
  for (const st of stages) {
    const o = optByStage[st.id];
    const b = begByStage[st.id];
    const m = maxByStage[st.id];
    const all = stageStats[st.id];
    if (o && o.wins / o.runs < 0.5) {
      tooHard.push({ id: st.id, name: st.name, optWinPct: +(o.wins / o.runs * 100).toFixed(1), maxWinPct: m ? +(m.wins / m.runs * 100).toFixed(1) : 0 });
    }
    if (b && !st.isSecret && st.realmId !== "r1" && st.realmId !== "r2" && b.wins / b.runs > 0.95) {
      tooEasy.push({ id: st.id, name: st.name, begWinPct: +(b.wins / b.runs * 100).toFixed(1) });
    }
    if (all) {
      for (let i = 0; i < 3; i++) {
        const key = i === 0 ? "s0" : i === 1 ? "s1" : "s2";
        if (all[key] > 0) {
          if (st.isSecret) secretStarsReachable++;
          else mainStarsReachable++;
        } else {
          unreachableStars.push({ id: st.id, name: st.name, star: i + 1, objective: st.stars[i].label, kind: st.stars[i].kind, target: st.stars[i].target });
        }
        if (st.stars[i].kind === "gold_limit") {
          goldLimitStages.push({
            id: st.id,
            name: st.name,
            star: i + 1,
            target: st.stars[i].target,
            hitPct: +(all[key] / Math.max(1, all.runs) * 100).toFixed(1),
            optHitPct: o ? +(o[key] / Math.max(1, o.runs) * 100).toFixed(1) : 0,
            winPct: +(all.wins / Math.max(1, all.runs) * 100).toFixed(1),
          });
        }
      }
    }
  }

  const dmgTotal = Math.max(1, globalDmg.tower + globalDmg.element + globalDmg.fusion + globalDmg.spec + globalDmg.shrine);
  const dmgPct = Object.fromEntries(
    Object.entries(globalDmg).map(([k, v]) => [k, +(v / dmgTotal * 100).toFixed(2)]),
  );

  const report = {
    tag,
    timestamp: new Date().toISOString(),
    elapsedSec: +((Date.now() - t0) / 1000).toFixed(2),
    totalRuns: allResults.length,
    stagesTested: stages.length,
    profiles: PROFILES.length,
    seedsPerPair,
    globalWinRate: +(totalWins / Math.max(1, allResults.length) * 100).toFixed(2),
    treasureCatchPct:
      totalTreasureCaught + totalTreasureMissed > 0
        ? +(totalTreasureCaught / (totalTreasureCaught + totalTreasureMissed) * 100).toFixed(1)
        : 0,
    totalEventsResolved: totalEvents,
    totalElitesKilled: totalElites,
    damageSharePct: dmgPct,
    byRealm: Object.fromEntries(Object.entries(realmStats).map(([k, v]) => [k, fmt(v)])),
    byProfile: Object.fromEntries(Object.entries(profileStats).map(([k, v]) => [k, fmt(v)])),
    bySpec: Object.fromEntries(
      Object.entries(specStats).map(([k, v]) => [k, { runs: v.runs, winRate: +(v.wins / Math.max(1, v.runs) * 100).toFixed(1) }]),
    ),
    byModifier: Object.fromEntries(
      Object.entries(modStats).map(([k, v]) => [k, { runs: v.runs, winRate: +(v.wins / Math.max(1, v.runs) * 100).toFixed(1), avgWave: +(v.waveSum / Math.max(1, v.runs)).toFixed(2) }]),
    ),
    byRelic: Object.fromEntries(
      Object.entries(relicStats).map(([k, v]) => [k, { runs: v.runs, winRate: +(v.wins / Math.max(1, v.runs) * 100).toFixed(1) }]),
    ),
    starReachability: { mainStarsReachable, mainTotal: 210, secretStarsReachable, secretTotal: 42 },
    goldLimitStages,
    topCards: Object.entries(cardCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([id, count]) => ({ id: Number(id), name: cards[Number(id)]?.[0] || id, count })),
    fusionActivations: Object.entries(fusionCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ id, count, pctOfRuns: +(count / allResults.length * 100).toFixed(2) })),
    flags: { tooHard, tooEasy, unreachableStars },
    byStage: Object.fromEntries(Object.entries(stageStats).map(([k, v]) => [k, fmt(v)])),
  };

  mkdirSync(resolve("tools/simulation/reports"), { recursive: true });
  writeFileSync(resolve(`tools/simulation/reports/${outPrefix}.json`), JSON.stringify(report, null, 2));

  const mdLines = [
    `# Son Mühür V9 — Simülasyon Raporu (${tag})`,
    "",
    `- **Toplam Koşu:** ${report.totalRuns.toLocaleString("tr-TR")} (${report.stagesTested} bölüm × ${report.profiles} profil × ${report.seedsPerPair} seed)`,
    `- **Süre:** ${report.elapsedSec} sn (${workerCount} worker)`,
    `- **Genel Zafer Oranı:** %${report.globalWinRate}`,
    `- **Hazine Goblini Yakalama:** %${report.treasureCatchPct} (${totalTreasureCaught}/${totalTreasureCaught + totalTreasureMissed})`,
    `- **Toplam Çözülen Olay:** ${totalEvents} · **Kesilen Elit:** ${totalElites}`,
    `- **Hasar Dağılımı:** Kule %${dmgPct.tower} · Element %${dmgPct.element} · Füzyon %${dmgPct.fusion} · Uzmanlık %${dmgPct.spec} · Sunak %${dmgPct.shrine}`,
    "",
    "## Krallık Özeti",
    "| Krallık | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 3★ % | Ort. Boss (sn) | Ort. Füzyon |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...REALMS.filter((r) => report.byRealm[r.id]).map((r) => {
      const b = report.byRealm[r.id];
      return `| ${r.id} · ${r.name} | ${b.runs} | %${b.winRate} | ${b.avgWave} | ${b.avgSec} | ${b.crPerMin} | %${b.threeStarPct} | ${b.avgBossKillSec} | ${b.avgFusions} |`;
    }),
    "",
    "## Profil Özeti",
    "| Profil | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 2★ % | 3★ % | Ort. Emanet | Ort. Füzyon |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...PROFILES.filter((p) => report.byProfile[p]).map((p) => {
      const b = report.byProfile[p];
      return `| \`${p}\` | ${b.runs} | %${b.winRate} | ${b.avgWave} | ${b.avgSec} | ${b.crPerMin} | %${b.star2Pct} | %${b.threeStarPct} | ${b.avgRelics} | ${b.avgFusions} |`;
    }),
    "",
    "## Uzmanlık Başarı Oranları",
    "| Uzmanlık | Seçim | Zafer % |",
    "|---|---:|---:|",
    ...Object.entries(report.bySpec).sort((a, b) => b[1].winRate - a[1].winRate).map(([k, v]) => `| \`${k}\` | ${v.runs} | %${v.winRate} |`),
    "",
    "## Füzyon Aktivasyonları",
    "| Füzyon | Tetiklenme | Koşu Oranı % |",
    "|---|---:|---:|",
    ...report.fusionActivations.map((f) => `| \`${f.id}\` | ${f.count} | %${f.pctOfRuns} |`),
    "",
    `## Dengesizlik Uyarıları`,
    `- **Çok Zor (optimized < %50):** ${tooHard.length}`,
    ...tooHard.slice(0, 20).map((x) => `  - \`${x.id}\` ${x.name}: opt %${x.optWinPct}, max %${x.maxWinPct}`),
    `- **Çok Kolay (beginner > %95, r3–r7):** ${tooEasy.length}`,
    ...tooEasy.slice(0, 20).map((x) => `  - \`${x.id}\` ${x.name}: beg %${x.begWinPct}`),
    `- **Ulaşılamayan Yıldız Görevi (%0):** ${unreachableStars.length}`,
    ...unreachableStars.slice(0, 30).map((x) => `  - \`${x.id}\` ★${x.star}: ${x.objective} (\`${x.kind}\` target=${x.target})`),
  ];

  writeFileSync(resolve(`tools/simulation/reports/${outPrefix}.md`), mdLines.join("\n"));
  console.log(
    `[v9-sim] DONE in ${report.elapsedSec}s | runs=${report.totalRuns} | win=${report.globalWinRate}% | tooHard=${tooHard.length} | tooEasy=${tooEasy.length} | unreachableStars=${unreachableStars.length}`,
  );
}
