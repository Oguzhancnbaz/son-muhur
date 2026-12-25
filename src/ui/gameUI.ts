import {choose,pendingChoice,choiceView,buildInfo} from "./progression";
import {getSpec} from "../data/specializations";
import {FUSIONS} from "../data/fusions";
import {tabs,book,history as runLog,threatBars,who,reportCard,safe} from "./journal";
import {BOSS_AI} from "../data/bossAI";
import {ELITE_AFFIXES} from "../data/elites";
import {
  migrateSave,
  pack,
  resume,
  type Checkpoint,
  type CheckpointSlots,
  type StoredEnvelope,
  CURRENT_SCHEMA_VERSION,
  atomicWriteEnvelope,
  getCheckpointSlotForMode,
  loadEnvelopeWithRecovery,
  restorePreImportBackup,
  validateAndNormalizeEnvelope,
} from "../core/checkpoint";
import { INCURSION_LENGTH, incursionAt } from "../core/incursions";
import { getAllCosmetics, getCosmetic } from "../data/cosmetics";
import {trackNames} from "../audio/score";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/cinzel/latin-ext-700.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-ext-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-ext-600.css";
import "./style.css";
import "./cards.css";
import "./expansion.css";
import "./v7.css";
import "./v8.css";
import "./v9.css";
import { WorldMapView, type WorldMapState } from "./worldMap";
import { REALMS, getRealm, type RealmId } from "../data/realms";
import { ALL_STAGES, getStage } from "../data/stages";
import { getModifier } from "../data/modifiers";
import {
  ANCIENT_RELICS,
  RELIC_SLOT_UNLOCKS,
  getAncientRelic,
  type RelicCategory,
} from "../data/ancientRelics";
import {
  claimRealmChest,
  computeMasteryBonuses,
  equipCosmetic,
  equipRelic,
  exportSaveString,
  getActiveBossMeta,
  getActiveRelicBonuses,
  getMainStars,
  getRealmStars,
  getRelicSlotLimit,
  getTotalStars,
  isRealmChestAvailable,
  isStageUnlocked,
  migrateCampaignSave,
  unequipCosmetic,
  unequipRelic,
} from "../core/campaign";
import {cardArt,preview,foresight,routeStatus} from "./paths";
import {adapt, relief, renderScale} from "../themes/options";
import { settings as opt, looks, type Option } from "../themes/options";
import {
  modes,
  modeHints,
  elements,
  hues,
  slots,
  traits,
  grades,
  gearValue,
  paths,
  effects,
  targets,
  metaIcons,
  medalDefs,
  gearPerks,
  themeUnlockInfo,
  waveModifiers,
  heatLevels,
  dailySeed,
} from "../core/expansion";
import {
  cards,
  combos,
  bosses,
  cardTier,
  elementCardHint,
} from "../core/relics";
import { animate } from "animejs";
import {
  Game,
  fresh,
  cost,
  U,
  D,
  T,
  W,
  EVOLUTION_WAVES,
} from "../core/game";
import { Effects } from "../vfx/fx";
import { shrines, connect } from "../core/shrines";
import { World, scanShared } from "../rendering/world";
import { camera, fieldZoom, follow } from "../rendering/camera";
import { themes, apply, manifests } from "../themes/theme";
import { Sound } from "../audio/synth";
import { icon as I } from "./icons";
import { nextSpeed, normalizeSpeed } from "../core/speeds";
import { LoopGuard } from "../core/loopGuard";
import { BOSS_PANEL, FALL_PANEL } from "../rendering/pose";
import {
  castleView,
  endView,
  menuStrip,
  questView,
  readChapter,
  riftCard,
  riftHud,
  STORY_TABS,
  storyView,
} from "./legend";
import {
  claimQuest,
  questAt,
  readyQuests,
  setQuestTier,
  swapPrice,
  swapQuest,
  type PowerPath,
  type Tier,
} from "../core/legend";
import { POWER_TIME } from "../rendering/powerFx";
import { chooseRoad, towerRank } from "../core/mastery";
import { castleOf, CASTLE, claimCastle } from "../core/castle";
import { nemesisOf, nemesisTitle } from "../core/nemesis";
import { RIFT_MODE } from "../core/rift";
import { MAX_LEVEL, ROAD_LEVEL, TOWER_POWERS } from "../data/towerPowers";
import { BOSS_LINES, NEMESIS_LINES } from "../data/story";
const $ = (id: string) => document.getElementById(id)!;
const ui = $("ui"),
  layer = $("layer"),
  key = "son-muhur:1";
const save = fresh(),
  prefs = {
    speed: 1,
    mode: 0,
    element: 0,
    target: 0,
    theme: 0,
    sound: true,
    track: "auto",
    shake: true,
    heat: 0,
    tips: [] as string[],
  };
let checkpoints: CheckpointSlots = { standard: null, campaign: null },
  importingLock = false,
  pendingCampaignStageLaunch: string | null = null,
  branch = 0,
  slot = 0,
  relicFilter: "all" | RelicCategory | "cosmetics" = "all",
  masteryRealm: RealmId = "r1",
  castleTab = 0,
  towerFocus = "",
  storyTab = 0,
  worldMap: WorldMapView | null = null,
  mapHost: HTMLElement | null = null;
let durable = true;
function buildEnvelope(activeMode?: number, inRun = false): StoredEnvelope {
  const cp =
    inRun && typeof activeMode === "number"
      ? checkpoints[getCheckpointSlotForMode(activeMode)]
      : checkpoints.campaign ?? checkpoints.standard;
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    save,
    prefs: { ...prefs },
    options: { ...opt },
    checkpoint: cp ?? null,
    checkpoints: {
      standard: checkpoints.standard,
      campaign: checkpoints.campaign,
    },
  };
}
function applyEnvelopeToRuntime(env: StoredEnvelope) {
  Object.assign(save, migrateSave(env.save));
  save.campaign = migrateCampaignSave(save.campaign);
  save.levels = D.meta.map((_, i) => save.levels[i] || 0);
  save.claimed = Array.isArray(save.claimed) ? save.claimed : [];
  save.perk = save.perk ?? 0;
  save.maxHeat = save.maxHeat ?? 0;
  if (env.prefs && typeof env.prefs === "object") {
    Object.assign(prefs, env.prefs);
    prefs.speed = normalizeSpeed(prefs.speed);
    prefs.tips = Array.isArray(prefs.tips) ? prefs.tips.filter((t) => typeof t === "string").slice(0, 16) : [];
  }
  prefs.heat = Math.min(save.maxHeat, Math.max(0, Number(prefs.heat) || 0));
  if (env.options && typeof env.options === "object") {
    Object.assign(opt, env.options);
    if(!("ambience" in env.options))opt.ambience=Math.min(35,opt.music);
    if(!("interfaceVolume" in env.options))opt.interfaceVolume=Math.min(48,opt.volume);
  }
  checkpoints = {
    standard: env.checkpoints?.standard ? structuredClone(env.checkpoints.standard) : null,
    campaign: env.checkpoints?.campaign ? structuredClone(env.checkpoints.campaign) : null,
  };
}
try {
  const loaded = loadEnvelopeWithRecovery(localStorage, key);
  if (loaded.envelope) {
    applyEnvelopeToRuntime(loaded.envelope);
    if (loaded.recoveredFrom) {
      atomicWriteEnvelope(localStorage, key, buildEnvelope(), "autosave");
    }
  } else {
    save.campaign = migrateCampaignSave(save.campaign);
    save.levels = D.meta.map((_, i) => save.levels[i] || 0);
  }
} catch {
  durable = false;
}
function store() {
  if (importingLock) return;
  try {
    const res = atomicWriteEnvelope(
      localStorage,
      key,
      buildEnvelope(g.mode, g.phase !== "menu"),
      "autosave",
    );
    durable = res.ok;
  } catch {
    durable = false;
  }
}
const g = new Game(save, store),
  fx = new Effects(),
  world = new World(),
  sound = new Sound();
g.features.routes=true;
g.onEvent((ev) => {
  if (ev.type === "starEarned") {
    sound.play("star", ev.starIndex + 1);
    fx.event(g, "star");
    toast("★ Yıldız • " + ev.label);
  } else if (ev.type === "bossTelegraph") {
    sound.play("bossTelegraph");
  } else if (ev.type === "bossPhaseChange") {
    sound.play("bossPhase");
    fx.event(g, "bossPhase");
  } else if (ev.type === "bossDefeated") {
    sound.play("bossDeath");
    fx.event(g, "bossDeath");
  } else if (ev.type === "realmUnlocked") {
    sound.play("realmDiscover");
    fx.event(g, "realmDiscover");
    toast("🌍 Yeni Krallık • " + ev.name);
  } else if (ev.type === "incursionStarted") {
    sound.play("realmDiscover");
    fx.event(g, "realmDiscover");
    sound.setBiome(g.activeBiome);
    toast("Krallık Akını • " + ev.name);
  } else if (ev.type === "arenaFeaturePulse") {
    fx.event(g, "arenaFeature", undefined, ev.radius);
  } else if (ev.type === "chestClaimed") {
    sound.play("chest");
    fx.event(g, "chest");
  } else if (ev.type === "campaignEventOffered") {
    if (!modal && (g.phase === "battle" || g.phase === "break")) {
      panel("campaignEvent");
      sound.play("eventOpen");
    }
  } else if (ev.type === "modifierPulse") {
    const kind = ev.kind;
    fx.event(g, kind, undefined, ev.radius);
    if (kind === "hazard") sound.play("modifierHazard");
    else if (kind === "silence") {
      sound.play("modifierSilence");
      toast("🔇 Sessiz Nabız • Sunaklar geçici olarak susturuldu");
    } else if (kind === "portal") sound.play("modifierPortal");
    else if (kind === "healing") sound.play("modifierHealing");
    else if (kind === "reflect") sound.play("modifierReflect");
  }
});
let active = 0,
  coaching = false,
  modal = "",
  dev = false,
  speed = 1,
  fps = 60,
  debug = false,
  notice = 0,
  paused = false,
  falling = 0,
  toastActive = false,
  toastCurrent = "";
const toastQueue: string[] = [];
const TOAST_MAX = 5;
const skills = ["blade", "fast", "range", "crit", "multi", "bounce"];
const coin = I("coin"),
  crystal = I("crystal");
const labels = [
  "Vuruş başına hasar",
  "Saniyedeki atış",
  "Saldırı yarıçapı",
  "İki kat hasar şansı",
  "Aynı anda vurulan hedef",
  "Ek hedefe sıçrama",
];
const guard = new LoopGuard(
  (e) => console.error(e),
  () => {
    if (g.phase === "battle" || g.phase === "break") panel("pause");
    toast("Beklenmeyen bir hata oluştu. Ana menüye dönüp son kayıttan devam et");
  },
);
/** Görüntü yokken geçen görünür süre ve yapılan kurtarma denemesi. */
const outage = { time: 0, tries: 0, busy: false };
const REVIVE_AT = [1.5, 4, 8];
/** Cihaz grafikleri kapattıysa oyunu bekletir, sahneyi geri getirmeyi dener. Oyun sürebilirse yanlış döner. */
function blackout(dt: number) {
  let veil = document.getElementById("veil");
  if (!world.lost) {
    if (veil) {
      veil.remove();
      outage.time = outage.tries = 0;
    }
    return false;
  }
  if (!veil) {
    snapshot();
    veil = document.createElement("div");
    veil.id = "veil";
    veil.setAttribute("role", "status");
    veil.innerHTML = "<p>Görüntü yenileniyor…</p>";
    document.body.append(veil);
  }
  outage.time += dt;
  if (outage.busy || outage.tries > REVIVE_AT.length) return true;
  if (outage.tries === REVIVE_AT.length) {
    outage.tries++;
    veil.innerHTML =
      "<p>Telefon oyunun görüntüsünü kapattı.</p><small>İlerlemen kayıtlı. Yeniden yükledikten sonra Devam et ile sürdürebilirsin.</small><button>Yeniden yükle</button>";
    veil.querySelector("button")!.onclick = () => location.reload();
  } else if (outage.time >= REVIVE_AT[outage.tries]) {
    outage.tries++;
    outage.busy = true;
    world
      .revive()
      .catch((e) => console.warn("Görüntü geri getirilemedi", e))
      .finally(() => (outage.busy = false));
  }
  return true;
}
function snapshot() {
  if (importingLock || guard.failing) return;
  if (!g.practice && ["battle", "break"].includes(g.phase)) {
    const packed = pack(g);
    if (packed) {
      checkpoints[getCheckpointSlotForMode(g.mode)] = structuredClone(packed);
      store();
    }
  }
}
function visual() {
  document.documentElement.style.setProperty(
    "--brightness",
    String(opt.brightness / 100),
  );
  document.documentElement.classList.toggle("quiet", opt.comfort);
}
function ranges() {
  return Object.entries({
    brightness: "Parlaklık",
    bloom: "Işık halesi",
    density: "Parçacıklar",
    flash: "Vuruş parlaması",
    shake: "Sarsıntı",
    volume: "Savaş efektleri",
    interfaceVolume: "Arayüz ve ödüller",
    ambience: "Ortam sesi",
    music: "Müzik",
  })
    .map(
      ([k, v]) =>
        '<label class="slider">' +
        v +
        '<input type="range" min="' +
        (k === "brightness" ? 45 : 0) +
        '" max="100" value="' +
        opt[k as Option] +
        '" data-range="' +
        k +
        '"><output>' +
        opt[k as Option] +
        "%</output></label>",
    )
    .join("");
}
function lootName(str: string) {
  const [i, t] = str.split("-").map(Number);
  return grades[t] + " " + slots[i];
}
function summary() {
  const r = g.report;
  const topThreat = Object.entries(r.damageBy || {}).sort(
    (a, b) => b[1] - a[1],
  )[0];
  const entries: Record<string, number | string> = {
    Süre: Math.floor(g.clock / 60) + " dk " + Math.floor(g.clock % 60) + " sn",
    "Toplam hasar": r.damage,
    "Alınan hasar": r.taken,
    "Atılan mermi": r.shots,
    "Kritik vuruş": r.crit,
    "En yüksek vuruş": r.record,
    "En yüksek seri": r.maxStreak,
    Taşkınlık: r.fevers,
    "Altın Hazine": r.jackpots,
    "Kasa faizi": r.interest,
    "Sunak bağı": g.link.uses,
    Yankı: g.link.echoes,
    "Üçlü mühür": g.link.sets,
    "Şok dalgası": r.pulses,
    "Altın geliri": r.gold,
    Boss: r.bosses,
    Öldürme: g.kills,
  };
  if (topThreat)
    entries["En büyük tehdit"] = who(topThreat[0]) + " (" + topThreat[1] + ")";
  let modeLabel = modes[g.mode] ?? "Kadim Krallıklar";
  if (g.mode === 6) {
    const st = g.campaignStageId ? getStage(g.campaignStageId) : undefined;
    const rl = st ? getRealm(st.realmId) : undefined;
    modeLabel = st && rl ? `${rl.name} · ${st.name}` : st ? st.name : "Kadim Krallıklar";
  }
  return (
    "<p>" +
    safe(modeLabel) +
    " · " +
    elements[g.element][g.rank] +
    " · " +
    targets[g.priority] +
    "</p>" +
    (g.loot.length
      ? "<small>Ganimet • " + g.loot.map(lootName).join(" · ") + "</small>"
      : "") +
    buildInfo(g) + '<div class="results">' +
    Object.entries(entries)
      .map(([k, v]) => "<div>" + k + "<b>" + v + "</b></div>")
      .join("") +
    "</div>" +
    (g.cards.size
      ? '<div class="owned"><small>Kartlar • ' +
        g.cards.size +
        " / " +
        cards.length +
        "</small></div>"
      : "") +
    Array.from(g.cards)
      .map(
        (i) =>
          '<div class="owned">' +
          I(cards[i][2]) +
          "<b>" +
          cards[i][0] +
          "</b> " +
          cards[i][1] +
          "</div>",
      )
      .join("") +
    combos
      .filter(([a, b]) => g.has(a) && g.has(b))
      .map((c) => '<div class="owned">✦ ' + c[2] + " · " + c[3] + "</div>")
      .join("")
  );
}
function medalProgress(stat: (typeof medalDefs)[number]["stat"]) {
  if (stat === "kills") return save.kills;
  if (stat === "best") return save.best;
  if (stat === "rec1") return save.records[1];
  if (stat === "rec2") return save.records[2];
  if (stat === "daily") return Number(!!save.daily);
  if (stat === "rec4") return save.records[4];
  return save.equipped.filter((x) => x >= 0).length;
}
function draftView() {
  return (
    '<div class="desc">DALGA ' +
    g.wave +
    ' TAMAMLANDI &nbsp; ◆ &nbsp; TUR BOYUNCA GEÇERLİ</div><div class="choices">' +
    g.offers
      .map((id, i) => {
        const [name, desc] = cards[id],
          tier = cardTier(id);
        const pairs = combos
          .filter(([a, b]) => a === id || b === id)
          .sort((p1, p2) => {
            const a1 = g.has(p1[0] === id ? p1[1] : p1[0]) ? 1 : 0;
            const a2 = g.has(p2[0] === id ? p2[1] : p2[0]) ? 1 : 0;
            return a2 - a1;
          });
        const hints: string[] = [];
        for (const pair of pairs) {
          const other = pair[0] === id ? pair[1] : pair[0];
          hints.push(
            g.has(other)
              ? "✦ " + pair[2] + " etkinleşir! " + pair[3]
              : "Eşleşme · " + cards[other][0] + " + " + name + " → " + pair[2],
          );
        }
        const elemHint = elementCardHint(g.element, id);
        if (elemHint) hints.push("◆ " + elemHint);
        const hint = hints.join("<br>");
        return btn(
          "pick" + id,
          cardArt(id)+"<small>" +
            ["NADİR", "DESTANSI", "EFSANEVİ"][tier] +
            "</small><strong>" +
            name +
            "</strong><span>" +
            desc +
            "</span>" + preview(g,id) + foresight(g,id) + "<aside>" +
            hint +
            "</aside><b>" +
            (i + 1) +
            " &nbsp; SEÇ</b>",
          "",
          "relic painted t" + tier,
        );
      })
      .join("") +
    "</div>"
  );
}
const bossSkills = [
  "Kaya darbesi",
  "Yavru sürüsü",
  "Diriliş",
  "Alev konisi",
  "Sessizlik",
  "Faz saldırısı",
  "Kalkan",
  "Işınlanma",
  "Donma",
  "Mühür kırma",
];
const panelTitle: Record<string, string> = {
  bestiary: "Mühür rehberi",
  archive:"Sefer geçmişi",
  routePick:"Mühür Yolları",specPick:"Uzmanlığını seç",pathPick:"Uzmanlığını geliştir",altarPick:"Sunağını güçlendir",sealPick:"Krallık Mührü",
  medals: "Başarımlar",
  workshop: "Kule atölyesi",
  bag: "Ekipman",
  modes: "Oyun modu",
  reset: "Devam Eden Sefer Var",
  resetCampaign: "Devam Eden Bölüm Var",
  draft: "Bir güç seç",
  themes: "Mühürler",
  settings: "Ayarlar",
  meta: "Kalıcı gelişim",
  pause: "Oyun duraklatıldı",
  exit: "Turu bırak?",
  end: "Tur sonu",
  relics: "Kadim Emanetler",
  mastery: "Krallık Ustalığı",
  quests: "Görev Panosu",
  castle: "Kalen",
  story: "Hikâye Kitabı",
  campaignEvent: "Yolculuk Olayı",
};
function buildWorldMapState(): WorldMapState {
  const cs = (save.campaign = migrateCampaignSave(save.campaign));
  const unlocked = ALL_STAGES.filter((s) => isStageUnlocked(cs, s.id)).map(
    (s) => s.id,
  );
  return {
    unlockedStages: unlocked,
    completedStages: cs.completedStages,
    claimedRewards: cs.claimedRewards,
    realmMastery: cs.realmMastery,
    lastRealmId: cs.lastRealmId,
    lastStageId: cs.lastStageId,
    totalStars: getTotalStars(cs),
    crystals: save.crystals,
    equippedRelicCount: cs.equippedRelics.length,
    relicSlotLimit: getRelicSlotLimit(cs),
  };
}
function closeWorldMap() {
  if (worldMap) {
    worldMap.destroy();
    worldMap = null;
  }
  if (mapHost) {
    mapHost.remove();
    mapHost = null;
  }
}
function openWorldMap(focusRealm?: RealmId) {
  panel("");
  paused = false;
  closeWorldMap();
  const cs = (save.campaign = migrateCampaignSave(save.campaign));
  mapHost = document.createElement("div");
  mapHost.id = "worldMapHost";
  document.body.appendChild(mapHost);
  const realmId = (focusRealm ?? cs.lastRealmId ?? "r1") as RealmId;
  masteryRealm = realmId;
  worldMap = new WorldMapView(mapHost, buildWorldMapState(), {
    onStartStage(stageId) {
      sound.play("uiClick");
      launchCampaignStage(stageId);
    },
    onClose() {
      sound.play("uiClick");
      closeWorldMap();
      menu();
    },
    onOpenRelics() {
      sound.play("uiClick");
      panel("relics");
    },
    onOpenMastery(rid) {
      sound.play("uiClick");
      masteryRealm = rid;
      panel("mastery");
    },
    onClaimChest(rid) {
      const reward = claimRealmChest(save, rid);
      if (reward) {
        sound.play("chest");
        fx.event(g, "chest");
        store();
        const rel = getAncientRelic(reward.relicId);
        toast(
          "✦ " +
            reward.title +
            " • +" +
            reward.crystals +
            " kristal" +
            (rel ? " • " + rel.name : ""),
        );
        worldMap?.updateState(buildWorldMapState());
      }
    },
  });
  if (focusRealm) worldMap.focusRealm(focusRealm, true);
  sound.setBiome(getRealm(realmId)?.biomeKey ?? "obsidian");
}
function launchCampaignStage(stageId: string, confirmed = false) {
  if (!confirmed && checkpoints.campaign) {
    pendingCampaignStageLaunch = stageId;
    return panel("resetCampaign");
  }
  pendingCampaignStageLaunch = null;
  closeWorldMap();
  paused = false;
  modal = "";
  layer.innerHTML = "";
  fx.pool.clear();
  clearToasts();
  g.priority = prefs.target;
  g.element = prefs.element;
  g.features.routes = true;
  g.towerId = themes[prefs.theme].id;
  if (!g.startStage(stageId)) {
    toast("Bölüm başlatılamadı");
    return menu();
  }
  sound.setBiome(g.activeBiome);
  snapshot();
  hud();
}
function formatBonusSummary(b: Record<string, number>) {
  const labelsMap: Record<string, [string, boolean]> = {
    dmgPct: ["Hasar", true],
    ratePct: ["Hız", true],
    critChance: ["Kritik", true],
    critMult: ["Krit.Çarp", true],
    bossDmgPct: ["Boss", true],
    hpPct: ["Can", true],
    barrierPct: ["Bariyer", true],
    dmgReduce: ["Zırh", true],
    waveHealPct: ["Onarım", true],
    goldPct: ["Altın", true],
    crystalPct: ["Kristal", true],
    upgradeDiscount: ["İndirim", true],
    startGold: ["İlk Altın", false],
    shrineCdReduce: ["Sunak Hız", true],
    burstCdReduce: ["Şok Hız", true],
    rangePct: ["Menzil", true],
    dotPct: ["DoT", true],
    feverGainPct: ["Taşkınlık", true],
  };
  return Object.entries(b)
    .filter(([k, v]) => labelsMap[k] && v > 0)
    .map(([k, v]) => {
      const [name, pct] = labelsMap[k];
      return `${name} +${pct ? "%" + Math.round(v * 100) : Math.round(v)}`;
    })
    .join(" · ");
}
function clearToasts() {
  toastQueue.length = 0;
  toastActive = false;
  toastCurrent = "";
  clearTimeout(notice);
  notice = 0;
  const el = document.getElementById("toast");
  if (el) el.classList.remove("on");
}
function showNextToast() {
  const el = document.getElementById("toast");
  const next = toastQueue.shift();
  if (!next || !el) {
    toastActive = false;
    toastCurrent = "";
    if (el) el.classList.remove("on");
    return;
  }
  toastActive = true;
  toastCurrent = next;
  el.innerHTML = next;
  el.classList.add("on");
  clearTimeout(notice);
  const ms = toastQueue.length > 0 ? 1500 : 1900;
  notice = window.setTimeout(() => {
    if (toastQueue.length > 0) {
      el.classList.remove("on");
      notice = window.setTimeout(showNextToast, reduced.matches ? 0 : 90);
    } else {
      toastActive = false;
      toastCurrent = "";
      el.classList.remove("on");
    }
  }, ms);
}
function toast(s: string) {
  if (!s) return;
  if (toastActive && (s === toastCurrent || s === toastQueue[toastQueue.length - 1]))
    return;
  if (!toastActive) {
    toastQueue.push(s);
    showNextToast();
    return;
  }
  if (toastQueue.length < TOAST_MAX) toastQueue.push(s);
}
function open(i: number) {
  return themeUnlockInfo(themes[i].id, themes[i].unlockRule, save).unlocked;
}
function theme(i: number) {
  if (!open(i) && !dev) return;
  active = i;
  if (open(i)) prefs.theme = i;
  apply(themes[i]);
  world.change(themes[i]);
  sound.use(themes[i]);
  store();
}
/** Asker düğmesinin resmi ve açıklaması etkin temayı izler. */
function dressTroop(button: HTMLButtonElement, kind: 0 | 1) {
  const id = themes[active].id,
    path = themes[active].assets["ally" + kind],
    sheet = path && embedded["./assets/themes/" + id + "/" + path]?.png,
    icon = button.querySelector("i")!;
  button.dataset.theme = id;
  button.title = soldiersOf(id)[kind].name + (kind ? " • Alan hasarı" : " • Seri atış") + " • Tur boyunca savaşır";
  icon.style.backgroundImage = `url(${sheet || (kind ? tankIcon : guardIcon)})`;
  // Atlas 4×2 karedir; ilk kare gösterilir.
  icon.style.backgroundSize = sheet ? "400% 200%" : "contain";
}
function toolbar() {
  return (
    "<nav>" +
    btn("themes", I("theme"), "Tema seç") +
    btn("sound", I(prefs.sound ? "sound" : "mute"), "Ses") +
    btn("settings", I("settings"), "Ayarlar") +
    (g.phase === "menu"
      ? ""
      : btn("speed", speedLabel(), "Hız") +
        btn("pause", I("pause"), "Duraklat")) +
    "</nav>"
  );
}
function btn(id: string, s: string, title = "", cls = "") {
  return (
    '<button data-act="' +
    id +
    '" class="' +
    cls +
    '" ' +
    (title ? 'aria-label="' + title + '" title="' + title + '"' : "") +
    ">" +
    s +
    "</button>"
  );
}
function menu() {
  modal = "";
  paused = false;
  layer.innerHTML = "";
  g.phase = "menu";
  g.stress = false;
  fx.pool.clear();
  fx.shake = 0;
  clearToasts();
  const campCp = checkpoints.campaign;
  const stdCp = checkpoints.standard;
  const campStageId = campCp
    ? String((campCp.fields as Record<string, unknown>).campaignStageId || (campCp.fields as Record<string, unknown>).activeStageId || "")
    : "";
  const campStageName = campStageId ? getStage(campStageId)?.name ?? "Bölüm" : "Bölüm";
  const stdModeIdx = stdCp ? Number((stdCp.fields as Record<string, unknown>).mode ?? 0) : 0;
  const stdModeName = modes[stdModeIdx] ?? "Sefer";
  const continueBtns =
    (campCp
      ? btn(
          "resumeCampaign",
          I("play") +
            `Krallığa Devam Et · ${safe(campStageName)} · Dalga ${Number(campCp.fields.wave)}`,
          "",
          "primary",
        )
      : "") +
    (stdCp
      ? btn(
          "resume",
          I("play") +
            `${safe(stdModeName)} Devam Et · Dalga ${Number(stdCp.fields.wave)}`,
          "",
          campCp ? "" : "primary",
        )
      : "");
  const hasStd = !!stdCp;
  ui.innerHTML = `<section class="menu">
 <header><div class="brand">${I("pulse")} <span>V9.2 · KADİM KRALLIKLAR</span></div>${toolbar()}</header>
 <div class="hero"><div class="orn"><i></i>${I("crystal")}<i></i></div>
 <h1><span>Son</span> Mühür</h1>
 <p>Yedi krallık, seksen dört bölüm, üç sunak.</p>
 <div class="duo">${btn("modes", I("blade") + modes[prefs.mode])}${btn("workshop", I("pulse") + elements[prefs.element][0])}</div>
 <div class="actions">${btn("worldMap", I("theme") + '<span>Dünya Haritası</span><span class="wmap-star-badge">★ ' + getMainStars(save.campaign) + " / 210</span>", "", "primary btn-wmap")}${continueBtns}${btn("start", I("play") + (hasStd ? "Yeni tur" : "Savunmaya başla") + I("arrow"), "", hasStd || campCp ? "" : "primary")}<div class="duo">${btn("meta", I("tree") + "Gelişim " + save.crystals)}${btn("bag", I("shield") + "Ekipman")}</div><div class="menu-v9-strip">${btn("relics", I("crown") + "Emanetler")}${btn("mastery", I("tree") + "Krallıklar", "Krallık ustalığı")}</div>${menuStrip(save)}</div>
 </div>
 <button class="realm" data-act="themes" aria-label="Tema seç"><i></i><span>${themes[active].name}</span><i></i></button>
 <footer>${btn("medals", I("crown") + " Rekor " + (save.best || "—"))}${btn("bestiary", I("blade") + "<span>Rehber</span>", "Mühür rehberi")}${btn("themes", "<em></em>Temalar" + I("theme"))}</footer></section>`;
  if (!durable) toast("Tarayıcı kaydı kapalı • İlerleme geçici");
}
import { embedded } from "../rendering/atlas";
const portrait =
  embedded["./assets/themes/obsidian_arcane/portrait/atlas.json"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const coarse = matchMedia("(pointer: coarse)");
let portraitTime = 0;
function mountPortrait() {
  if (!portrait) return;
  const node = document.createElement("span");
  node.id = "sentinel";
  node.setAttribute("aria-hidden", "true");
  node.style.backgroundImage = 'url("' + portrait.png + '")';
  $("wave").before(node);
  portraitTime = 0;
}
const speedLabel=()=>String(speed).replace(".",",")+"×";
import guardIcon from "../rendering/art/scout.webp";
import tankIcon from "../rendering/art/tank.webp";
import {soldiersOf} from "../data/soldiers";
import "./troops.css";
import "./hud.css";
import { shortNumber } from "../core/numbers";
import { isNewcomer, learned, nextTip } from "./coach";
import { keepAwake } from "./awake";
import { guideView, promptIcon } from "./keys";
function hud() {
  guard.reset();
  coaching = isNewcomer(save.best, save.levels);
  speed=g.stress?1:normalizeSpeed(prefs.speed);
  g.setSpeed(speed);
  ui.innerHTML = `<section class="hud">
 <header><div class="health">${I("shield")}<div><strong id="hp"></strong><div class="track"><i id="bar"></i></div></div></div>
 <div class="wave"><strong id="wave"></strong><div class="track"><i id="progress"></i></div><small id="left"></small></div>
 ${toolbar()}</header>
 <div class="funds"><b>${coin}<span id="gold"></span></b><b>${crystal}<span id="bank"></span></b>
 <div class="troops"><button class="troop" data-act="hire0" ><i></i><span><span id="ally0"></span><em id="coin0"></em></span></button>
 <button class="troop" data-act="hire1" ><i></i><span><span id="ally1"></span><em id="coin1"></em></span></button></div></div>
 <div class="dock"><div class="abilities">${U.map((u, i) => btn("buy" + i, `<small>${i + 1}</small>${I(skills[i])}<span>${u.name}</span><b id="val${i}"></b><div>${coin}<span id="cost${i}"></span></div>`, labels[i], "upgrade")).join("")}</div>
 ${btn("pulse", I("pulse") + '<span id="pulse"></span><small>BOŞLUK</small>', "Şok dalgası", "ultimate")}
 <div class="sinks" id="sinks" hidden>
 <button data-act="overcharge" id="overcharge" class="sink" aria-label="Aşırı Yük" title="Aşırı Yük (+%8 hasar, +25 can)"><small>7</small>${I("crystal")}<span>Aşırı Yük</span><b id="ocLvl"></b><div>${coin}<span id="ocCost"></span></div></button>
 <button data-act="fortify" id="fortify" class="sink" aria-label="Takviye" title="Takviye (+45 bariyer, +45 can)"><small>8</small>${I("shield")}<span>Takviye</span><b id="ftLvl"></b><div>${coin}<span id="ftCost"></span></div></button>
 <button data-act="gamble" id="gamble" class="sink" aria-label="Ek Kart" title="Ek Kart (3 kart seçimi aç)"><small>9</small>${I("crown")}<span id="gmName">Ek Kart</span><b id="gmLvl"></b><div>${coin}<span id="gmCost"></span></div></button>
 </div></div>
 <div id="shrines">${shrines.map((node, i) => btn("shrine" + i, '<span id="stone' + i + '"></span>', node.shortcut + " · " + node.name + " · " + node.skill, "shrine")).join("")}</div>
 <button id="power" data-act="targetHud" aria-label="Hedef önceliğini değiştir" title="Hedef önceliğini değiştir (Tab)"></button><button id="specSkill" data-act="specSkill" hidden></button><div id="stageHud" hidden></div><div id="boss" hidden></div><div id="omen" aria-live="polite"></div><div id="pathHud" hidden></div><div id="hunt" hidden></div><div id="deck"></div><div id="between"></div><div id="coach" role="status" hidden></div><div id="stats"></div></section>`;
  mountPortrait();
  update();
}
function set(id: string, value: number | string) {
  const e = $(id);
  if (e && e.textContent !== String(value)) e.textContent = String(value);
}
// Dar düğmelerde altı haneli fiyat taşar.
const sinkPrice = (v: number) => shortNumber(v, 100000, " ");
/** Dar ekranda üst yazılar kısalır; satır kayınca komşusunun altında kalıyordu. */
const tight = () => innerWidth <= 660 || innerHeight <= 450;
/** Yeni oyuncuya sırası gelen tek ipucu; yapılan iş bir daha anlatılmaz. */
function coach() {
  const box = $("coach");
  if (!box) return;
  if (coaching) {
    const done = learned(g).filter((id) => !prefs.tips.includes(id));
    if (done.length) {
      prefs.tips = [...prefs.tips, ...done];
      store();
    }
  }
  const tip = coaching && !modal ? nextTip(g, prefs.tips) : null;
  box.hidden = !tip;
  if (box.dataset.act !== (tip?.act ?? "")) {
    box.dataset.act = tip?.act ?? "";
    if (tip) box.innerHTML = promptIcon(tip.act, coarse.matches) + "<span>" + (coarse.matches ? tip.text : tip.text.replace("dokun", "tıkla")) + "</span>";
    ui.querySelectorAll(".coached").forEach((el) => el.classList.remove("coached"));
    if (tip && tip.id !== "shrine") ui.querySelector(`[data-act="${tip.act}"]`)?.classList.add("coached");
  }
}
/** Sunak düğmeleri sahadaki taşların üstünde kalır; kamera kayarken her karede çağrılır. */
function placeShrines() {
  const scale = fieldZoom(innerWidth, innerHeight);
  shrines.forEach((node, i) => {
    const el = $("stone" + i)?.parentElement;
    if (!el) return;
    el.style.left = "calc(50% + " + node.x * scale + "px)";
    el.style.top = "calc(50% + " + node.y * scale + "px)";
    el.style.setProperty("--diam", Math.max(42, scale * 68) + "px");
  });
}
let shown: Game["phase"] = "menu";
function moveCamera(dt: number) {
  if (g.phase !== "menu") {
    const before = camera.k;
    follow(g.range, dt, innerWidth, innerHeight, shown === "menu" || reduced.matches || opt.comfort);
    if (camera.k !== before) placeShrines();
  }
  shown = g.phase;
}
function update() {
  if (g.phase === "menu") return;
  placeShrines();
  coach();
  const small = tight();
  const l = g.link;
  const compactShrine = coarse.matches || innerWidth <= 660;
  const waveOneHint =
    g.phase === "battle" &&
    g.wave === 1 &&
    !l.uses &&
    l.cooldown <= 0 &&
    g.silence <= 0;
  shrines.forEach((node, i) => {
    const el = $("stone" + i).parentElement as HTMLButtonElement;
    const on = l.index === i && l.remaining > 0;
    el.style.setProperty("--gem", "#" + node.color.toString(16));
    el.disabled = g.phase !== "battle" || l.cooldown > 0 || g.silence > 0;
    el.classList.toggle("lit", on);
    el.classList.toggle("marked", !!(l.marks & (1 << i)));
    el.classList.toggle("hint", coaching ? $("coach").dataset.act === "shrine0" : waveOneHint);
    const mark =
      g.silence > 0
        ? "Kilitli"
        : on
          ? (g.burst <= 0 && !l.echoed ? "Şok! " : "") +
            Math.ceil(l.remaining) +
            "s"
          : l.cooldown > 0
            ? Math.ceil(l.cooldown) + "s"
            : node.skill + (l.index === i ? " • %70" : "");
    set("stone" + i, (compactShrine ? mark : node.shortcut + " · " + mark)+(g.shrineLevels[i]?" ◆"+g.shrineLevels[i]:""));
  });
  const face = $("sentinel");
  if (face && active === 0) {
    const index =
      reduced.matches || g.boss ? 0 : Math.floor(portraitTime * 8) % 8;
    face.style.backgroundPosition =
      (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
    face.hidden = !!g.boss;
  }
  const stageHud = $("stageHud");
  if (g.mode === 6 && g.campaignStageId) {
    const st = getStage(g.campaignStageId);
    if (st) {
      stageHud.hidden = false;
      const silSec = g.shrineSilenceTimer > 0 ? Math.ceil(g.shrineSilenceTimer) : 0;
      const heatPct = g.stageHeatStack > 0.05 ? Math.round(g.stageHeatStack * 100) : 0;
      const sig = st.id + "|" + g.activeModifiers.join(",") + "|" + silSec + "|" + heatPct;
      if (stageHud.dataset.sig !== sig) {
        stageHud.dataset.sig = sig;
        const modHtml = g.activeModifiers
          .map((mid) => {
            const m = getModifier(mid);
            return m
              ? `<span class="stage-pill mod" style="--mc:${m.color}" title="${safe(m.desc)}"><span class="mdot"></span>${safe(m.name)}</span>`
              : "";
          })
          .join("");
        const statusHtml =
          (silSec > 0 ? `<span class="stage-pill mod" style="--mc:#94a3b8">🔇 Sessiz ${silSec} sn</span>` : "") +
          (heatPct > 0 ? `<span class="stage-pill mod" style="--mc:#fb923c">🔥 Isı %${heatPct}</span>` : "");
        stageHud.innerHTML = `<span class="stage-pill">${safe(st.name)}</span>${modHtml}${statusHtml}`;
      }
    } else stageHud.hidden = true;
  } else {
    const inc = incursionAt(g.mode, g.wave);
    stageHud.hidden = !inc && g.mode !== RIFT_MODE;
    if (g.mode === RIFT_MODE) {
      const html = riftHud(g);
      if (stageHud.dataset.sig !== html) {
        stageHud.dataset.sig = html;
        stageHud.innerHTML = html;
      }
    }
    const sig = inc ? inc.realm.id + "|" + inc.step : "";
    if (inc && stageHud.dataset.sig !== sig) {
      stageHud.dataset.sig = sig;
      stageHud.innerHTML = `<span class="stage-pill mod" style="--mc:${inc.realm.palette.accent}"><span class="mdot"></span>${safe(inc.realm.name)} · ${inc.step} / ${INCURSION_LENGTH}</span>`;
    }
  }
  const boss = g.boss,
    info = $("boss");
  info.hidden = !boss;
  const skill=$("specSkill") as HTMLButtonElement;
  const special=getSpec(g.spec);
  skill.hidden=!special;
  if(special){
    skill.disabled=!g.specUltimateUnlocked || g.specUltCd>0 || g.phase!=="battle";
    skill.title=special.ultimate.desc;
    set("specSkill",g.specUltimateUnlocked?special.ultimate.name+(g.specUltCd>0?" · "+Math.ceil(g.specUltCd)+" sn":" · R"):special.name+" · "+(g.specPath?"15. dalga":"10. dalga"));
  }
  routeStatus(g,$("pathHud"));
  const hunt=$("hunt");
  const treasure=g.mobs.active.find(b=>b.live&&b.kind==="treasure");
  hunt.hidden=!treasure;
  if(treasure) set("hunt","Hazine · "+Math.ceil(treasure.fleeTimer)+" sn"+(Math.hypot(treasure.x,treasure.y)>g.range?" · Menzil dışı":""));
  document.querySelector(".hud")?.classList.toggle("is-fever",g.fever>0);
  info.classList.toggle("danger",!!boss && (boss.telegraph>0||boss.special<g.interruptWindow));
  if (boss) {
    if (!info.firstElementChild)
      info.innerHTML =
        '<strong id="bname"></strong><div class="track"><i id="blife"></i></div><small id="bwarn"></small><span id="bossCast" aria-hidden="true"></span>';
    const cast = $("bossCast");
    cast.hidden = !(boss.telegraph > 0 && boss.telegraphMax > 0);
    if (!cast.hidden) cast.style.transform = "scaleX(" + Math.min(1, boss.telegraph / boss.telegraphMax) + ")";
    const bm = getActiveBossMeta(g, boss);
    const phaseNum = boss.bossPhase || 1;
    const phaseSkill =
      bm.phases[phaseNum - 1]?.skillName ??
      bm.currentPhaseSkill ??
      BOSS_AI[bm.atlasBossIndex]?.phases[phaseNum - 1]?.skillName ??
      bossSkills[bm.atlasBossIndex];
    set("bname", (boss.nemesis ? nemesisTitle(boss.nemesis) + " " : "") + bm.name + " · " + phaseNum + ". evre" + (boss.enraged ? " · ÖFKELİ" : "") + " · " + shortNumber(boss.hp, 100000, " ") + " / " + shortNumber(boss.max, 100000, " "));
    $("bname").classList.toggle("nemesis-name", boss.nemesis > 0);
    $("blife").style.width = (boss.hp / boss.max) * 100 + "%";
    set(
      "bwarn",
      (boss.armor ? "Zırh " + boss.armor + " · " : "") +
        phaseSkill +
        " • " +
        (Math.max(0, boss.special) / speed).toFixed(1) +
        " sn",
    );
  }
  stageHud.style.top = boss && !stageHud.hidden ? (info.offsetTop + info.offsetHeight + 7) + "px" : "";
  if ($("deck").dataset.n !== String(g.cards.size)) {
    $("deck").dataset.n = String(g.cards.size);
    const list = Array.from(g.cards);
    const more =
      list.length > 4
        ? '<span class="deck-more" title="' +
          list.length +
          " / " +
          cards.length +
          ' kart">+' +
          (list.length - 4) +
          "</span>"
        : "";
    $("deck").innerHTML =
      list
        .slice(-4)
        .map((i) =>
          btn("pause", I(cards[i][2]), cards[i][0] + " • " + cards[i][1]),
        )
        .join("") + more;
  }
  set(
    "hp",
    (g.barrier ? "+" + g.barrier + " ◆ " : "") +
      Math.ceil(g.life) +
      (small ? (g.barrier ? "" : " / " + g.max) : " / " + g.max + "  •  SV. " + (1 + g.stage)),
  );
  $("bar").style.width = (g.life / g.max) * 100 + "%";
  set(
    "wave",
    g.stress
      ? "YÜK TESTİ"
      : "DALGA " + g.wave + " / " + (isFinite(g.limit) ? g.limit : "∞"),
  );
  $("progress").style.width = g.stress
    ? "100%"
    : (100 * (g.index - g.mobs.active.filter((b) => !b.summon).length)) /
        g.order.length +
      "%";
  const feverStatus =
    g.fever > 0
      ? " · 🔥 " + Math.ceil(g.fever) + " sn"
      : g.streak >= 3
        ? " · ×" + g.streak + " · %" + Math.floor(g.feverCharge)
        : "";
  set(
    "left",
    (g.stress
      ? g.mobs.active.length + " düşman"
      : Math.max(0, g.order.length - g.index + g.mobs.active.length) +
        (small ? " düşman" : " düşman kaldı") +
        (g.waveMod ? " · " + waveModifiers[g.waveMod].name : "")) + (small && g.waveMod && g.fever <= 0 ? "" : feverStatus),
  );
  set(
    "power",
    elements[g.element][g.rank] + " • " + targets[g.priority] + " ↻",
  );
  set("gold", shortNumber(g.gold, 100000, " "));
  set("bank", shortNumber(save.crystals, 100000, " "));
  for(const kind of [0,1] as const){
    const a=g.allies.find(a=>a.kind===kind),cost=g.troopPrice(kind);
    set("ally"+kind,soldiersOf(themes[active].id)[kind].short+(a?" "+a.level:"")+"\n"+(isFinite(cost)?(a?"↑ ":"+ ")+shortNumber(cost, 100000, " "):"TAM"));
    set("coin"+kind,isFinite(cost)?" altın":"");
    const button=$("ally"+kind).closest("button") as HTMLButtonElement;
    button.disabled=g.gold<cost;
    if(button.dataset.theme!==themes[active].id)dressTroop(button,kind);
  }
  const vals = [
    g.damage < 10000 ? g.damage.toFixed(1) : shortNumber(Math.round(g.damage), 10000, " "),
    g.rate.toFixed(1) + "/sn",
    g.range,
    "%" + Math.round(g.rawChance * 100) + (g.rawChance > 1 ? "+" : ""),
    1 + g.extra,
    g.ricochet,
  ];
  U.forEach((u, i) => {
    const c = g.price(i),
      max = g.levels[i] >= g.limitForUpgrade(i);
    if(i!==1 || g.mode!==1 || g.levels[1]<40)set("val" + i, vals[i]);
    set("cost" + i, max ? "TAM" : shortNumber(c, 100000, " "));
    const el = ui.querySelectorAll<HTMLButtonElement>(".upgrade")[i];
    if(g.mode===1 && i<2){
      const caption=el.querySelector("small")!;
      const label="Sv "+g.levels[i];
      if(caption.textContent!==label)caption.textContent=label;
      if(i===1 && g.levels[1]>=40){
        const caption=el.querySelector("span")!;
        if(caption.textContent!=="Atış gücü"){
          caption.textContent="Atış gücü";
          el.title="Her seviyede +%6 vuruş hasarı";
          el.setAttribute("aria-label",el.title);
        }
        set("val1","×"+Math.pow(1.06,g.levels[1]-40).toFixed(2));
      }
    }
    el.disabled = max || g.gold < c;
  });
  $("val3").classList.toggle("super-crit", g.rawChance > 1);
  const can = g.burst <= 0 && g.silence <= 0 && g.phase === "battle";
  const echoReady = l.remaining > 0 && !l.echoed && g.burst <= 0 && g.silence <= 0 && g.phase === "battle";
  set(
    "pulse",
    g.silence > 0
      ? "Kilitli"
      : echoReady
        ? "YANKI!"
        : can
          ? "Şok dalgası"
          : g.burst > 0
            ? Math.ceil(g.burst) + " sn"
            : "Bekle",
  );
  const pulseBtn = ui.querySelector<HTMLButtonElement>(".ultimate")!;
  pulseBtn.disabled = !can;
  pulseBtn.classList.toggle("echo-ready", echoReady);
  const sinks = $("sinks");
  const ocOpen = g.canOvercharge;
  sinks.hidden = !ocOpen;
  if (ocOpen) {
    const oc = $("overcharge") as HTMLButtonElement;
    const ocCost = g.overchargeCost();
    set("ocLvl", "SV." + g.overchargeLevel);
    set("ocCost", sinkPrice(ocCost));
    oc.disabled = g.gold < ocCost;
    const ft = $("fortify") as HTMLButtonElement;
    const ftCost = g.fortifyCost();
    set("ftLvl", "SV." + g.fortifyLevel);
    set("ftCost", sinkPrice(ftCost));
    ft.disabled = g.gold < ftCost;
    const gm = $("gamble") as HTMLButtonElement;
    const gmOpen = g.canGamble;
    gm.hidden = !gmOpen;
    if (gmOpen) {
      const sealSale = g.gambleIsSeal;
      const gmCost = sealSale ? g.sealCost() : g.gambleCost();
      set("gmName", sealSale ? "Ek Mühür" : "Ek Kart");
      const gmTitle = sealSale ? "Ek Mühür (3 mühürden birini seç)" : "Ek Kart (3 kart seçimi aç)";
      if (gm.title !== gmTitle) {
        gm.title = gmTitle;
        gm.setAttribute("aria-label", sealSale ? "Ek Mühür" : "Ek Kart");
      }
      set("gmLvl", "SV." + (sealSale ? g.sealsBought : g.gambleLevel));
      set("gmCost", sinkPrice(gmCost));
      gm.disabled = g.gold < gmCost;
    }
  }
  if (g.phase === "break") {
    if (!$("skip"))
      $("between").innerHTML = btn(
        "next",
        '<span id="skip"></span>' + I("arrow"),
      );
    const bonus = g.skipBonusPreview();
    set(
      "skip",
      "Sonraki dalga • " +
        Math.ceil(g.delay) +
        " sn" +
        (bonus ? " (+" + bonus + " altın)" : ""),
    );
  } else if ($("skip")) $("between").innerHTML = "";
  set(
    "stats",
    debug || g.stress
      ? Math.round(fps) +
          " FPS  /  " +
          g.mobs.active.length +
          " düşman  /  " +
          g.shots.active.length +
          " mermi  /  " +
          fx.pool.active.length +
          " efekt  /  %" +
          Math.round(renderScale() * 100) +
          " çözünürlük" +
          (world.losses ? "  /  " + world.losses + " görüntü kaybı" : "")
      : "",
  );
}
function start(stress = false) {
  paused = false;
  modal = "";
  layer.innerHTML = "";
  fx.pool.clear();
  clearToasts();
  g.mode = stress ? 0 : prefs.mode;
  g.heat =
    !stress && prefs.mode === 0
      ? Math.min(save.maxHeat ?? 0, prefs.heat || 0)
      : 0;
  g.priority = prefs.target;
  g.element = prefs.element;
  g.features.routes=!stress;
  g.towerId = stress ? "" : themes[prefs.theme].id;
  coaching = !stress && isNewcomer(save.best, save.levels);
  g.start(stress);
  snapshot();
  hud();
}
/** Ayrıntılı savaş raporu: hedeflerin altında, isteyen açar. */
const runDetails = () =>
  '<details class="guide"><summary>Savaş raporu</summary>' +
  (g.lastRunSummary ? reportCard(g.lastRunSummary) : threatBars(g.report.damageBy ?? {}, "Alınan hasar")) +
  summary() + "</details>";
/** Aynı paneli kaydırma yerini bozmadan tazeler. */
function refresh() {
  const at = layer.querySelector(".panel")?.scrollTop ?? 0;
  panel(modal);
  const next = layer.querySelector(".panel");
  if (next) next.scrollTop = at;
}
/** Beşinci görevin sandığı: en zayıf yuvaya bir üst kalite ekipman. */
function chestGear() {
  const i = save.equipped.indexOf(Math.min(...save.equipped)),
    quality = Math.min(3, save.equipped[i] + 1);
  save.bag[i][quality]++;
  save.equipped[i] = Math.max(save.equipped[i], quality);
  return i + "-" + quality;
}
function legendAct(k: string) {
  const at = Number(k.slice(-1));
  if (/^quest\d$/.test(k)) {
    const won = claimQuest(save.legend, at);
    if (!won) return true;
    save.crystals += won.crystals;
    const gear = won.chest ? " • Sandık: " + lootName(chestGear()) : "";
    sound.play(won.chest ? "chest" : "star", 1);
    toast("✦ +" + won.crystals + " kristal" + gear);
  } else if (/^swap\d$/.test(k)) {
    const day = dailySeed(),
      price = swapPrice(save.legend, day);
    if (save.crystals < price || !swapQuest(save.legend, at, day)) return true;
    save.crystals -= price;
  } else if (/^tier\d$/.test(k)) setQuestTier(save.legend, at as Tier);
  else if (/^castle\d$/.test(k)) castleTab = at;
  else if (k === "castleGift") {
    const gain = claimCastle(save);
    if (!gain) return true;
    sound.play("chest");
    toast(CASTLE[save.legend.castle].name + " • +" + gain + " kristal");
  } else if (/^tw\d$/.test(k)) towerFocus = themes[at].id;
  else if (/^road[ab]/.test(k)) {
    if (!chooseRoad(g, k.slice(5), k[4] as PowerPath)) return true;
    sound.play("upgrade");
  } else if (/^story\d$/.test(k)) {
    storyTab = Math.min(STORY_TABS - 1, at);
    panel("story");
    return true;
  } else return false;
  store();
  if (g.phase === "menu" && modal !== "end") {
    const was = modal;
    menu();
    modal = was;
    panel(was);
  } else refresh();
  return true;
}
const isChoice=(id:string)=>["specPick","pathPick","altarPick","routePick","sealPick"].includes(id);
function panel(id: string) {
  modal = id;
  paused = isChoice(id)||["pause", "exit", "draft"].includes(id);
  if (id === "draft") clearToasts();
  layer.innerHTML = "";
  if (!id) return;
  let body = "",
    title = panelTitle[id];
  if(isChoice(id))body=choiceView(g,id);
  if (id === "draft")
    body =
      draftView() + '<div class="draft-actions">' +
      (g.rerolls ? btn("reroll", "Kartları yenile · " + g.rerolls) : "") +
      btn("skipDraft", "Altın için atla · +" + g.skipDraftGold() + " altın") +
      '</div>' + (g.bansLeft > 0
        ? '<div class="ban-list">' + g.offers
            .map((oid) =>
              btn(
                "ban" + oid,
                "Yasakla · " + cards[oid][0], "Kalan yasak hakkı " + g.bansLeft,
              ),
            )
            .join("") + "</div>"
        : "");
  if(id==="archive") body=runLog(save.runHistory??[]);
  if(/^journal[1-5]$/.test(id)){ title="Mühür rehberi"; body=book(Number(id.slice(-1))); }
  if (id === "bestiary") {
    title = "Mühür rehberi · "+themes[active].name;
    const bossPoolWave = [5, 5, 5, 10, 10, 15, 10, 15, 15, 20];
    const roster = [
      active === 0 ? "Obsidyen Goblin" : "Sürü Goblini",
      "Zırhlı Tank",
      "Kuşatmacı",
      "Bölücü",
      "Kalkanlı",
      "Atılgan",
      "Hazine Goblini",
      ...bosses,
    ];
    const waves = [
      1,
      W.tankStart,
      W.rangedStart,
      W.splitterStart,
      W.shielderStart,
      W.dasherStart,
      4,
      ...bosses.map((_, i) =>
        prefs.mode === 0 || prefs.mode === 4
          ? bossPoolWave[i]
          : prefs.mode === 2 ? i+1 : (i + 1) * W.bossEvery,
      ),
    ];
    const skills = [
      "Hızlı sürü",
      "Zırhlı öncü",
      "Menzilli atış",
      "Ölünce 2’ye bölünür",
      "Dostlara zırh verir",
      "Hızlı ileri atılım",
      "Dış yörüngede kaçar · dev ödül",
      ...bossSkills,
    ];
    const keys = [
      "swarm",
      "tank",
      "ranged",
      "splitter",
      "shielder",
      "dasher",
      "treasure",
    ];
    body =
      tabs(0)+'<div class="codex-grid">' +
      roster
        .map((name, i) => {
          const key = keys[i] ?? "boss" + (i - keys.length);
          return (
            "<article><small>DALGA " +
            waves[i] +
            '</small><div data-creature="' +
            key +
            '"></div><strong>' +
            name +
            "</strong><span>" +
            skills[i] +
            "</span></article>"
          );
        })
        .join("") +
      "</div>";
  }
  if (id === "medals") {
    const claimed = (save.claimed ??= []);
    body = medalDefs
      .map((m) => {
        const v = medalProgress(m.stat);
        const done = v >= m.target;
        const got = claimed.includes(m.id);
        return (
          '<div class="owned medal-row">' +
          I(done ? "crown" : "lock") +
          "<span>" +
          m.name +
          " · " +
          Math.min(v, m.target) +
          " / " +
          m.target +
          "</span>" +
          (got
            ? '<em class="claimed-tag">Alındı</em>'
            : done
              ? btn(
                  "claim" + m.id,
                  "Ödül Al • +" + m.reward + " " + crystal,
                  "",
                  "pay claim-btn",
                )
              : '<small class="reward-hint">+' +
                m.reward +
                " " +
                crystal +
                "</small>") +
          "</div>"
        );
      })
      .join("");
  }
  if (id === "reset")
    body =
      "<p>Devam eden bir Sefer savaşın var. Yeni bir tur başlatırsan bu yuvadaki geçici savaş ilerlemesi silinir; Krallıklar ilerlemen ve kalıcı kazanımların korunur.</p>" +
      btn("resume", "Mevcut Sefere Devam Et", "", "primary") +
      btn("confirm", "Yeni Tur Başlat") +
      btn("close", "İptal");
  if (id === "resetCampaign") {
    const campCp = checkpoints.campaign;
    const prevId = campCp
      ? String((campCp.fields as Record<string, unknown>).campaignStageId || (campCp.fields as Record<string, unknown>).activeStageId || "")
      : "";
    const prevName = prevId ? getStage(prevId)?.name ?? "Bölüm" : "Bölüm";
    const prevWave = campCp ? Number(campCp.fields.wave) : 1;
    const nextName = pendingCampaignStageLaunch ? getStage(pendingCampaignStageLaunch)?.name ?? "Yeni Bölüm" : "Yeni Bölüm";
    body =
      `<p><strong>${safe(prevName)} · Dalga ${prevWave}</strong> bölümünde devam eden bir savaşın var. <strong>${safe(nextName)}</strong> bölümünü başlatırsan bu yuvadaki geçici savaşın yerine geçer; Sefer kaydın ve tüm yıldızların korunur.</p>` +
      btn("resumeCampaign", "Devam Eden Bölüme Dön", "", "primary") +
      btn("confirmCampaign", "Yeni Bölüme Başla") +
      btn("cancelCampaign", "İptal");
  }
  if (id === "modes") {
    body = modes
      .map((m, i) =>
        i === 6 ? "" : btn(
          "mode" + i,
          "<div>" +
            m +
            "<small>" +
            modeHints[i] +
            "</small></div><span>" +
            (prefs.mode === i ? "Seçili" : i === RIFT_MODE ? "Haftalık" : "En iyi " + save.records[i]) +
            "</span>",
          "",
          "row " + (prefs.mode === i ? "selected" : ""),
        ),
      )
      .join("") + riftCard(save);
    if ((save.maxHeat ?? 0) > 0) {
      const curHeat = Math.min(save.maxHeat ?? 0, prefs.heat || 0);
      const h = heatLevels[curHeat] ?? heatLevels[0];
      body += btn(
        "heat",
        "<div>Mühür Derecesi: " +
          h.name +
          "<small>" +
          h.desc +
          "</small></div><span>" +
          curHeat +
          " / " +
          save.maxHeat +
          " ›</span>",
        "",
        "row" + (curHeat > 0 ? " selected" : ""),
      );
    }
  }
  if (id === "workshop") {
    const e = elements[prefs.element];
    body =
      '<div class="elements">' +
      elements
        .map(([name], i) =>
          btn(
            "el" + i,
            '<b style="color:#' + hues[i].toString(16) + '">◆</b> ' + name,
            "",
            prefs.element === i ? "selected" : "",
          ),
        )
        .join("") +
      "</div><p>" +
      e[4] +
      "</p><small>" +
      EVOLUTION_WAVES[0] +
      " · " +
      e[1] +
      " → " +
      EVOLUTION_WAVES[1] +
      " · " +
      e[2] +
      " → " +
      EVOLUTION_WAVES[2] +
      " · " +
      e[3] +
      "</small>" +
      Object.entries(looks)
        .map(([k, values], i) =>
          btn(
            "look" + k,
            ["Gövde", "Kristal", "Taret", "Mermi", "Aura"][i] +
              "<span>" +
              values[Number(opt[k as Option])] +
              " ›</span>",
            "",
            "row",
          ),
        )
        .join("") +
      btn(
        "target",
        "Hedef önceliği<span>" + targets[prefs.target] + " ›</span>",
        "",
        "row",
      ) +
      btn("close", "Tamam", "", "primary");
  }
  if (id === "bag") {
    body =
      '<p>Boss sandıklarından çıkan en güçlü parça otomatik takılır. Üç aynı parçayı birleştirerek kaliteyi artır.</p><div class="elements">' +
      slots
        .map((s, i) => btn("slot" + i, s, "", i === slot ? "selected" : ""))
        .join("") +
      "</div><p>" +
      traits[slot] +
      " +%" +
      Math.round(gearValue(slot, save.equipped[slot]) * 100) +
      "</p>" +
      grades
        .map((r, i) =>
          btn(
            "merge" + i,
            r +
              " × " +
              save.bag[slot][i] +
              "<span>" +
              (i === save.equipped[slot] ? "◆ " : "") +
              (save.bag[slot][i] >= 3 && i < 5
                ? "Birleştir"
                : "+" + Math.round(gearValue(slot, i) * 100) + "%") +
              "</span>",
            "",
            "row",
          ),
        )
        .join("");
    const curPerk = save.perk ?? 0;
    const anyGear = save.equipped.some((x) => x >= 0);
    body +=
      '<p class="subhead">Ekipman Özelliği' +
      (anyGear ? "" : " (1 parça takıldığında etkinleşir)") +
      "</p>" +
      gearPerks
        .map((p, i) =>
          btn(
            "perk" + i,
            "<div>" +
              p.name +
              "<small>" +
              p.desc +
              "</small></div><span>" +
              (curPerk === i ? "◆ Etkin" : "Seç") +
              "</span>",
            "",
            "row" + (curPerk === i ? " selected" : ""),
          ),
        )
        .join("");
    const unlockedCosCount = (save.campaign?.unlockedCosmetics ?? []).length;
    const eqCosName = save.campaign?.equippedCosmetic
      ? getCosmetic(save.campaign.equippedCosmetic)?.name ?? ""
      : "";
    body +=
      '<p class="subhead">Kule Kozmetikleri</p>' +
      btn(
        "openCosmetics",
        "<div>Kozmetik Görünümler<small>" +
          (eqCosName
            ? "Kuşanılı: " + safe(eqCosName)
            : "Açılan: " + unlockedCosCount + " / " + getAllCosmetics().length) +
          "</small></div><span>Aç ›</span>",
        "",
        "row",
      );
  }
  if (id === "quests") body = questView(save, dailySeed());
  if (id === "castle")
    body = castleView(save, castleTab, towerFocus, themes[prefs.theme].id, (tid) => open(themes.findIndex((t) => t.id === tid)));
  if (id === "story") {
    body = storyView(save, storyTab);
    if (readChapter(save, storyTab)) {
      store();
      const strip = document.querySelector(".lg-strip");
      if (strip) strip.outerHTML = menuStrip(save);
    }
  }
  if (id === "themes") {
    body =
      (g.phase === "menu" ? "<p>Her kulenin kendi yeteneği, askerleri ve ustalığı var.</p>" : "<p>Görünüm değişirken savaş devam eder. Yetenek, tura başladığın kulede kalır.</p>") +
      themes
        .map((t, i) => {
          const info = themeUnlockInfo(t.id, t.unlockRule, save);
          const locked = !info.unlocked;
          return (
            btn(
              "theme" + i,
              '<em style="--primary:' +
                t.vfx.primary +
                ";--accent:" +
                t.vfx.accent +
                '"></em>' +
                "<div>" + t.name + "<small>" + TOWER_POWERS[t.id].name + " · Sv " + towerRank(save.legend, t.id).level + "</small></div>" +
                "<span>" +
                (locked && !dev
                  ? I("lock") + " " + info.requirementText
                  : i === active
                    ? "Seçili"
                    : locked
                      ? "Önizle"
                      : I("arrow")) +
                "</span>",
              "",
              "row " + (active === i ? "selected" : ""),
            ) +
            (locked && !dev
              ? btn(
                  "unlock" + i,
                  crystal +
                    info.crystalCost +
                    " kristalle aç • Bakiye " +
                    save.crystals,
                  "",
                  "pay",
                )
              : "")
          );
        })
        .join("");
  }
  if (id === "settings") {
    body = [
      ["sound", "Tüm sesler", prefs.sound],
      ["comfort", "Göz konforu", opt.comfort],
      ["numbers", "Hasar sayıları", opt.numbers],
    ]
      .map(([k, v, b]) =>
        btn(
          k as string,
          v + "<span>" + (b ? "Açık" : "Kapalı") + "</span>",
          "",
          "row",
        ),
      )
      .join("");
    const choices = {auto: "Otomatik · Dalgaya göre", ...trackNames, off: "Kapalı"};
    body = '<label class="music-select">Müzik seçimi<select id="musicPick">' +
      Object.entries(choices).map(([id,title]) =>
        '<option value="'+id+'"'+(prefs.track===id?' selected':'')+'>'+title+'</option>'
      ).join("") + '</select></label><div class="score-credit">Eşik · Son Mühür / A Heroic Journey · Cattus</div>' + btn("quality","Grafik kalitesi · "+["Otomatik","Ekonomik","Yüksek"][opt.quality],"","row") + ranges() + body;
    const tools =
      btn("debug", "Performans göstergesi<span>" + (debug ? "Açık" : "Kapalı") + "</span>", "", "row") +
      btn("dev", "Önizleme / Dev Unlock<span>" + (dev ? "Açık" : "Kapalı") + "</span>", "", "row");
    let atlasForm = "";
    if (g.phase === "menu")
      atlasForm =
        '<details><summary>Flow atlası ekle</summary><p>Etkin temada bir yuva seç. atlas.json ve sheet.png dosyalarını birlikte aç. Bu seçim sekme kapanana kadar geçerli.</p><select id="slotPick">' +
        Object.keys(themes[active].assets)
          .map((k) => "<option>" + k + "</option>")
          .join("") +
        '</select><input id="atlasFiles" type="file" multiple accept=".png,.json"><p id="atlasResult"></p></details>';
    body +=
      '<div class="v9-save-io-box"><h4 class="v9-save-title">Kayıt Yedekle / İçe Aktar</h4><div class="v9-save-io">' +
      btn("exportSave", "Kaydı Dışa Aktar", "", "pay") +
      btn("importSave", "Kaydı İçe Aktar", "", "pay") +
      btn("restoreBackup", "Önceki Yedeğe Dön", "", "row") +
      '</div><textarea id="saveImportBox" class="v9-import-area" placeholder="Dışa aktarılan JSON kaydını buraya yapıştır..."></textarea></div>';
    body +=
      "<p>Savaş sırasında ayarlar oyunu durdurmaz.</p>";
    body +=
      `<details class="dev-tools"${dev || debug ? " open" : ""}><summary>Geliştirici araçları</summary>` +
      tools +
      (g.phase === "menu" && dev ? btn("stress", "340 düşmanla yük testi", "", "row") : "") +
      atlasForm +
      "</details>";
  }
  if (id === "relics") {
    const cs = (save.campaign = migrateCampaignSave(save.campaign));
    const slotLimit = getRelicSlotLimit(cs);
    const activeBonus = getActiveRelicBonuses(cs);
    const cats: ["all" | RelicCategory | "cosmetics", string][] = [
      ["all", "Tümü"],
      ["offense", "Saldırı"],
      ["defense", "Savunma"],
      ["economy", "Ekonomi"],
      ["special", "Özel"],
      ["cosmetics", "Kozmetikler"],
    ];
    if (relicFilter === "cosmetics") {
      const allCos = getAllCosmetics();
      const activeCos = cs.equippedCosmetic ? getCosmetic(cs.equippedCosmetic) : undefined;
      body =
        `<div class="v9-tabs">${cats.map(([ck, label]) => btn("relicCat:" + ck, label, "", relicFilter === ck ? "selected" : "")).join("")}</div>` +
        `<div class="v9-summary"><strong>Kule Kozmetikleri</strong> · Açılan: ${cs.unlockedCosmetics.length} / ${allCos.length}<br>` +
        (activeCos
          ? `Kuşanılı: <strong>${safe(activeCos.name)}</strong> (${safe(activeCos.description)})`
          : "Kuşanılı kozmetik yok — kozmetikler yalnızca görsel etki sağlar, istatistikleri değiştirmez.") +
        `</div><div class="v9-relic-grid">` +
        allCos
          .map((cos) => {
            const owned = cs.unlockedCosmetics.includes(cos.id);
            const eq = cs.equippedCosmetic === cos.id;
            return (
              `<article class="v9-relic-card ${eq ? "equipped" : owned ? "" : "locked"}" style="--rc:${cos.towerAccent}">` +
              `<div class="v9-relic-head"><span class="v9-cos-swatch" style="background:${cos.towerAccent};box-shadow:0 0 0 2px ${cos.ringColor}"></span><strong>${safe(cos.name)}</strong><small>${eq ? "ETKİN" : owned ? "AÇIK" : "KİLİTLİ"}</small></div>` +
              `<p>${safe(cos.description)}</p>` +
              `<span class="v9-hint">${owned ? "Görsel kule halesi ve rün aksanı" : "Kaynak: " + safe(cos.unlockHint)}</span>` +
              (eq
                ? btn("cosUn", "Çıkar")
                : owned
                  ? btn("cosEq:" + cos.id, "Kuşan", "", "primary")
                  : "") +
              `</article>`
            );
          })
          .join("") +
        `</div>`;
    } else {
    const bonusText = formatBonusSummary(
      activeBonus as unknown as Record<string, number>,
    );
    const filtered = ANCIENT_RELICS.filter(
      (r) => relicFilter === "all" || r.category === relicFilter,
    ).sort((a, b) => {
      const ae = cs.equippedRelics.includes(a.id) ? 2 : cs.ownedRelics.includes(a.id) ? 1 : 0;
      const be = cs.equippedRelics.includes(b.id) ? 2 : cs.ownedRelics.includes(b.id) ? 1 : 0;
      return be - ae;
    });
    const nextSlot = RELIC_SLOT_UNLOCKS.find((u) => u.slot === slotLimit + 1);
    body =
      `<div class="v9-tabs">${cats.map(([ck, label]) => btn("relicCat:" + ck, label, "", relicFilter === ck ? "selected" : "")).join("")}</div>` +
      `<div class="v9-summary"><strong>Aktif Yuvalar: ${cs.equippedRelics.length} / ${slotLimit}</strong>` +
      (nextSlot ? ` · Sonraki yuva: ${safe(nextSlot.desc)}` : " · Tüm yuvalar açık!") +
      (bonusText ? `<br>${safe(bonusText)}` : "<br>Henüz kuşanılmış emanet yok.") +
      (activeBonus.activeSynergies.length
        ? `<div class="v9-syn-list">${activeBonus.activeSynergies.map((sy) => `<span class="v9-syn">✦ ${safe(sy.name)}: ${safe(sy.desc)}</span>`).join("")}</div>`
        : "") +
      `</div><div class="v9-relic-grid">` +
      filtered
        .map((rel) => {
          const owned = cs.ownedRelics.includes(rel.id);
          const eq = cs.equippedRelics.includes(rel.id);
          return (
            `<article class="v9-relic-card ${eq ? "equipped" : owned ? "" : "locked"}" style="--rc:${rel.color}">` +
            `<div class="v9-relic-head">${I(rel.icon)}<strong>${safe(rel.name)}</strong><small>${safe(rel.rarity)}</small></div>` +
            `<p>${safe(rel.desc)}</p>` +
            `<span class="v9-hint">${owned ? safe(rel.lore) : "Kaynak: " + safe(rel.sourceHint)}</span>` +
            (eq
              ? btn("relicUn:" + rel.id, "Çıkar")
              : owned
                ? `<button data-act="relicEq:${rel.id}" ${cs.equippedRelics.length >= slotLimit ? "disabled" : ""}>Kuşan</button>`
                : "") +
            `</article>`
          );
        })
        .join("") +
      `</div>`;
    }
  }
  if (id === "mastery") {
    const cs = (save.campaign = migrateCampaignSave(save.campaign));
    const realm = getRealm(masteryRealm) ?? REALMS[0];
    const rStars = getRealmStars(cs, realm.id);
    const rLvl = cs.realmMastery[realm.id] ?? 0;
    const totals = computeMasteryBonuses(cs);
    const chestReady = isRealmChestAvailable(save, realm.id);
    body =
      `<div class="v9-tabs">${REALMS.map((r) => btn("mRealm:" + r.id, r.name.split(" ")[0], r.name, realm.id === r.id ? "selected" : "")).join("")}</div>` +
      `<div class="v9-summary"><strong>${safe(realm.name)}</strong> · ${rStars} / 30 yıldız · Ustalık ${rLvl} / 5<br>${safe(realm.lore)}<br><strong>Toplam Ustalık Bonusu:</strong> ${safe(formatBonusSummary(totals as unknown as Record<string, number>) || "Henüz aktif değil")}</div>` +
      (chestReady
        ? btn("claimChest:" + realm.id, I("coin") + `Krallık Sandığını Aç · +${realm.chestReward.crystals} kristal`, "", "primary")
        : "") +
      `<div class="v9-mast-list">` +
      realm.masteryLevels
        .map((ml) => {
          const done = rLvl >= ml.level;
          return (
            `<div class="v9-mast-row ${done ? "done" : ""}">` +
            `<div><strong>${done ? "◆" : "◇"} Seviye ${ml.level} · ${safe(ml.title)}</strong><small>${safe(ml.requirementText)}</small></div>` +
            `<div class="v9-mast-bonus">${safe(ml.bonusText)}<br>+${ml.crystalReward} ${crystal}</div></div>`
          );
        })
        .join("") +
      `</div>` +
      (cs.discoveredLore.length
        ? `<div class="v9-summary"><strong>Açılan Hikâye Kayıtları (${cs.discoveredLore.length})</strong><div class="v9-lore-list">${cs.discoveredLore.map((lt) => `<span class="v9-lore-item">📜 ${safe(lt)}</span>`).join("")}</div></div>`
        : "");
  }
  if (id === "campaignEvent" && g.pendingCampaignEvent) {
    const ev = g.pendingCampaignEvent;
    title = ev.title;
    body =
      `<p class="v9-event-text">${safe(ev.story)}</p>` +
      `<div class="v9-event-choices">` +
      ev.choices
        .map((ch, idx) =>
          btn(
            "cEvent:" + idx,
            `<strong>${idx + 1}. ${safe(ch.label)}</strong><small>${safe(ch.desc)}</small>`,
            "",
            "v9-event-choice",
          ),
        )
        .join("") +
      `</div>`;
  }
  if(id==="medals" && save.runHistory?.length)body=btn("archive","Sefer geçmişi · "+save.runHistory.length,"","row")+body;
  if (id === "meta") {
    body =
      "<p>" +
      crystal +
      " " +
      save.crystals +
      " kristal · Bonuslar her turda geçerli.</p>" +
      '<div class="elements">' +
      paths
        .map((p, j) =>
          btn("branch" + j, D.meta[j].name, "", branch === j ? "selected" : ""),
        )
        .join("") +
      "</div>" +
      paths[branch]
        .map((i, j) => {
          const u = D.meta[i];
          const l = save.levels[i],
            c = cost(u, l),
            locked = Boolean(j && save.levels[branch] < j);
          const stat =
            "+" +
            ([6, 10, 11, 12, 14, 16, 19, 20].includes(i)
              ? u.step
              : "%" + (u.step * 100).toLocaleString("tr-TR",{maximumFractionDigits:2})) +
            " " +
            effects[i];
          return btn(
            "meta" + i,
            I(metaIcons[i]) +
              "<div>" +
              u.name +
              " · " +
              l +
              "/" +
              u.max +
              "<small>" +
              (locked ? stat + " · Ana dal " + j + " gerekli" : stat) +
              "</small></div><span>" +
              (locked ? I("lock") : "") +
              crystal +
              (l >= u.max ? "TAM" : c) +
              "</span>",
            "",
            "row" + (locked ? " locked" : ""),
          );
        })
        .join("");
  }
  if (id === "pause")
    body =
      btn("close", "Devam et", "", "primary") +
      btn("target", "Hedef · " + targets[g.priority] + " ›") +
      (g.practice ? "" : btn("suspend", "Kaydet ve menüye dön")) +
      (g.activeRoute?'<div class="analysis-note"><strong>'+safe(g.activeRoute.name)+' · '+Number(g.activeRoute.progress)+'/'+Number(g.activeRoute.target)+'</strong><p>'+safe(g.activeRoute.description)+'</p>Ödül · '+Number(g.activeRoute.rewardGold)+' altın ve '+Number(g.activeRoute.rewardCrystals)+' kristal</div>':'')+
      guideView(coarse.matches) +
      summary() +
      btn("exit", "Turu bırak");
  if (id === "exit")
    body =
      "<p>Altın ve geçici yükseltmeler silinecek. Kazandığın kristaller sende kalır.</p>" +
      btn("menu", "Ana menüye dön", "", "primary") +
      btn("pause", "Geri");
  if (id === "end") {
    title = g.phase === "won" ? "Mühür korundu" : "Kule yıkıldı";
    if (g.mode === 6 && g.campaignStageId) {
      const st = getStage(g.campaignStageId);
      const res = g.lastStageResult;
      const nextId =
        g.phase === "won" && st && !st.isSecret && st.stageNumber < 10
          ? `${st.realmId}_s${String(st.stageNumber + 1).padStart(2, "0")}`
          : g.phase === "won" && st && !st.isSecret && st.stageNumber === 10
            ? res?.unlockedNextStages.find((x) => x.endsWith("_s01"))
            : undefined;
      const starsHtml =
        g.phase === "won" && res
          ? `<div class="v9-victory-stars">${res.stars.map((lit) => `<span class="v9-vstar ${lit ? "lit" : ""}">${lit ? "★" : "☆"}</span>`).join("")}</div>`
          : "";
      const rel = res?.relicUnlocked
        ? getAncientRelic(res.relicUnlocked)
        : undefined;
      const cos = res?.cosmeticUnlocked
        ? getCosmetic(res.cosmeticUnlocked)
        : undefined;
      const rewardBox =
        g.phase === "won" && res
          ? `<div class="v9-reward-box"><strong>${res.firstClear ? "İlk Tamamlama Ödülleri" : "Bölüm Tamamlandı"}</strong><br>+${res.crystalsAwarded} kristal` +
            (res.newStarsEarned ? ` · +${res.newStarsEarned} yeni yıldız` : "") +
            (rel ? `<br>✦ Yeni Emanet: ${safe(rel.name)}` : "") +
            (cos ? `<br>🎨 Yeni Kozmetik: ${safe(cos.name)}` : "") +
            (res.loreUnlocked ? `<br>📜 Hikâye: ${safe(res.loreUnlocked)}` : "") +
            (res.realmUnlocked
              ? `<br>🌍 Yeni Krallık Açıldı: ${safe(getRealm(res.realmUnlocked)?.name ?? res.realmUnlocked)}`
              : "") +
            `</div>`
          : "";
      body =
        (st ? `<p class="lg-place">${safe(getRealm(st.realmId)?.name ?? "")} · ${safe(st.name)}</p>` : "") +
        starsHtml +
        `<div class="runline"><div>Dalga<b>${g.wave} / ${g.limit}</b></div><div>Düşman<b>${g.kills}</b></div><div>Kristal<b>+${g.earned}</b></div></div>` +
        rewardBox +
        endView(g, dailySeed()) + '<div class="lg-actions">' +
        (nextId && isStageUnlocked(save.campaign, nextId)
          ? btn("nextStage:" + nextId, "Sonraki Bölüm", "", "primary")
          : "") +
        btn("worldMap", "Dünya Haritası", "", g.phase === "won" && nextId ? "" : "primary") +
        btn("retryStage:" + g.campaignStageId, g.phase === "won" ? "Tekrar Oyna" : "Tekrar Dene") +
        btn("menu", "Ana menü") + "</div>" + runDetails();
    } else {
      body =
        '<div class="runline"><div>Dalga<b>'+g.wave+' / '+(isFinite(g.limit)?g.limit:"∞")+'</b></div><div>Düşman<b>'+g.kills+'</b></div><div>Kristal<b>+'+g.earned+'</b></div></div>' +
        endView(g, dailySeed()) +
        '<div class="lg-actions">' + btn("start", "Tekrar oyna", "", "primary") +
        btn("menu", "Ana menü") + "</div>" + runDetails();
    }
  }
  layer.innerHTML =
    '<div class="overlay ' +
    (["themes", "settings"].includes(id) && g.phase !== "menu" ? "quick" : "") +
    '"><section class="panel ' +
    (isChoice(id)?"draft "+id:id) +
    '"><div class="heading"><h2>' +
    title +
    "</h2>" +
    (id === "end" || id === "draft" || id === "campaignEvent" || isChoice(id) ? "" : btn("close", I("close"), "Kapat")) +
    "</div>" +
    body +
    "</section></div>";
  if (id === "bestiary") {
    layer.querySelectorAll<HTMLElement>("[data-creature]").forEach((node) => {
      const asset =
        embedded[
          "./assets/themes/"+themes[active].id+"/" +
            node.dataset.creature +
            "/atlas.json"
        ];
      if (!asset) {
        const fb: Record<string, [string, string, string]> = {
          splitter: ["multi", "#52e5c0", "#1d7a69"],
          shielder: ["shield", "#ffd86e", "#3b6fa8"],
          dasher: ["fast", "#ff6d5a", "#8c2330"],
          treasure: ["coin", "#ffd95a", "#8f6510"],
        };
        const spec = fb[node.dataset.creature || ""];
        if (spec) {
          node.classList.add("codex-fallback");
          node.style.setProperty("--cre-color", spec[1]);
          node.style.setProperty("--cre-glow", spec[2]);
          node.innerHTML = I(spec[0]);
        }
        return;
      }
      const { meta, frames } = asset.json as { meta: { fps: number }, frames:Record<string,unknown> };
        const count=Object.keys(frames).length;
        if(count===4)node.style.backgroundSize="400% 100%";
      node.style.backgroundImage = 'url("' + asset.png + '")';
      if (!reduced.matches)
        node.animate(
          Array.from({ length: count }, (_, i) => ({
            offset: i / count,
            backgroundPosition:
              ((i % 4) * 100) / 3 + "% " + (i < 4 ? 0 : 100) + "%",
            easing: "steps(1,end)",
          })),
          { duration: count*1000 / meta.fps, iterations: Infinity },
        );
    });
  }
  animate(layer.querySelector(".panel")!, {
    opacity: [0, 1],
    y: [12, 0],
    duration: 185,
    ease: "outQuad",
  });
}
function act(k: string) {
  if (!k || falling) return;
  if(isChoice(modal)){
    if(/^evolve[0-2]$/.test(k)&&choose(g,modal,Number(k.slice(-1)))){
      panel("");snapshot();update();sound.play("upgrade");
    }
    return;
  }
  if(k==="quality"){relief.set(false);opt.quality=(opt.quality+1)%3;store();return panel("settings");}
  if(k==="specSkill"){
    if(!modal && g.activateUltimate()){ snapshot(); update(); }
    return;
  }
  if (modal === "draft") {
    if (k === "reroll") {
      g.reroll();
      snapshot();
      panel("draft");
      return;
    }
    if (k === "skipDraft") {
      const gain = g.skipDraft();
      if (gain > 0) {
        panel("");
        toast("Kart atlandı • +" + gain + " altın");
        snapshot();
        update();
      }
      return;
    }
    if (k.startsWith("ban")) {
      const id = Number(k.slice(3));
      if (g.banCard(id)) {
        toast("Kart yasaklandı • " + cards[id][0]);
        panel(g.offers.length ? "draft" : "");
        snapshot();
        update();
      }
      return;
    }
    if (k.startsWith("pick") && g.offers.includes(+k.slice(4))) {
      const id = +k.slice(4);
      g.pick(id);
      snapshot();
      panel("");
      toast("✦ " + cards[id][0]);
      update();
    }
    return;
  }
  sound.unlock();
  if (legendAct(k)) return;
  if (k === "suspend") {
    snapshot();
    return menu();
  }
  if (k === "resume" || k === "resumeCampaign") {
    const slotKey = k === "resumeCampaign" ? "campaign" : "standard";
    const cp = checkpoints[slotKey] ?? (k === "resume" ? checkpoints.campaign : null);
    if (!cp) return toast("Devam edilecek kayıt bulunamadı");
    if (!resume(g, structuredClone(cp))) return toast("Kayıt okunamadı");
    g.towerId ||= themes[prefs.theme].id;
    closeWorldMap();
    g.features.routes = true;
    paused = false;
    modal = "";
    layer.innerHTML = "";
    if (g.activeBiome) sound.setBiome(g.activeBiome);
    hud();
    if (g.offers.length) panel("draft");
    else if (g.pendingCampaignEvent) panel("campaignEvent");
    else {
      const pending = pendingChoice(g);
      if (pending) panel(pending);
    }
    return;
  }
  if (k === "start" && checkpoints.standard && g.phase === "menu" && prefs.mode !== 5)
    return panel("reset");
  if (k === "confirm") {
    checkpoints.standard = null;
    store();
    return start();
  }
  if (k === "confirmCampaign") {
    const targetStage = pendingCampaignStageLaunch;
    pendingCampaignStageLaunch = null;
    checkpoints.campaign = null;
    store();
    if (targetStage) return launchCampaignStage(targetStage, true);
    return panel("");
  }
  if (k === "cancelCampaign") {
    pendingCampaignStageLaunch = null;
    return panel("");
  }
  if (k === "start" || k === "stress") return start(k === "stress");
  if (k === "numbers" || k === "comfort") {
    if (k === "numbers") opt.numbers = !opt.numbers;
    else {
      opt.comfort = !opt.comfort;
      Object.assign(
        opt,
        opt.comfort
          ? {
              brightness: 79,
              bloom: 0,
              density: 22,
              shake: 0,
              flash: 0,
              numbers: false,
            }
          : {
              brightness: 92,
              bloom: 55,
              density: 65,
              shake: 35,
              flash: 30,
              numbers: true,
            },
      );
    }
    visual();
    store();
    return panel("settings");
  }
  if (k.startsWith("mode") && k !== "modes") {
    prefs.mode = Number(k.slice(4));
    store();
    return menu();
  }
  if (k.startsWith("el")) {
    prefs.element = Number(k.slice(2));
    store();
    return panel("workshop");
  }
  if (k.startsWith("look")) {
    const field = k.slice(4) as keyof typeof looks;
    (opt as any)[field] = (Number(opt[field]) + 1) % looks[field]!.length;
    store();
    return panel("workshop");
  }
  if (k === "targetHud") {
    g.priority = (g.priority + 1) % targets.length;
    prefs.target = g.priority;
    store();
    update();
    toast("Hedef • " + targets[g.priority]);
    return;
  }
  if (k === "target") {
    prefs.target =
      ((modal === "pause" ? g.priority : prefs.target) + 1) % targets.length;
    g.priority = prefs.target;
    store();
    return panel(modal);
  }
  if (k.startsWith("branch")) {
    branch = +k[6];
    return panel("meta");
  }
  if (k.startsWith("slot")) {
    slot = +k[4];
    return panel("bag");
  }
  if (k.startsWith("perk")) {
    save.perk = Number(k.slice(4));
    store();
    sound.play("upgrade");
    return panel("bag");
  }
  if (k.startsWith("claim")) {
    const id = k.slice(5);
    const m = medalDefs.find((d) => d.id === id);
    const claimed = (save.claimed ??= []);
    if (!m || claimed.includes(id) || medalProgress(m.stat) < m.target) return;
    save.crystals += m.reward;
    claimed.push(id);
    store();
    sound.play("upgrade");
    toast("✦ " + m.name + " • +" + m.reward + " kristal");
    return panel("medals");
  }
  if (k.startsWith("merge")) {
    const i = +k[5],
      bag = save.bag[slot];
    if (i < 5 && bag[i] >= 3) {
      bag[i] -= 3;
      bag[i + 1]++;
      save.equipped[slot] = Math.max(save.equipped[slot], i + 1);
      store();
      sound.play("upgrade");
      panel("bag");
    }
    return;
  }
  if (k === "worldMap") {
    sound.play("uiClick");
    return openWorldMap();
  }
  if (k.startsWith("nextStage:") || k.startsWith("retryStage:")) {
    const sid = k.split(":")[1];
    sound.play("uiClick");
    return launchCampaignStage(sid, true);
  }
  if (k === "openCosmetics") {
    relicFilter = "cosmetics";
    return panel("relics");
  }
  if (k.startsWith("relicCat:")) {
    relicFilter = k.slice(9) as "all" | RelicCategory | "cosmetics";
    return panel("relics");
  }
  if (k.startsWith("cosEq:")) {
    const cid = k.slice(6);
    if (equipCosmetic(save.campaign, cid)) {
      sound.play("cosmeticEquip");
      fx.event(g, "cosmeticEquip");
      store();
      toast("✦ Kozmetik kuşanıldı · " + (getCosmetic(cid)?.name ?? cid));
      return panel("relics");
    }
    return toast("Kozmetik açılamadı");
  }
  if (k === "cosUn") {
    if (unequipCosmetic(save.campaign)) {
      sound.play("uiClick");
      store();
      toast("Kozmetik çıkarıldı");
      return panel("relics");
    }
    return;
  }
  if (k.startsWith("relicEq:")) {
    const rid = k.slice(8);
    if (equipRelic(save.campaign, rid)) {
      sound.play("relicEquip");
      store();
      worldMap?.updateState(buildWorldMapState());
      return panel("relics");
    }
    return toast("Emanet yuvası dolu");
  }
  if (k.startsWith("relicUn:")) {
    const rid = k.slice(8);
    if (unequipRelic(save.campaign, rid)) {
      sound.play("uiClick");
      store();
      worldMap?.updateState(buildWorldMapState());
      return panel("relics");
    }
    return;
  }
  if (k.startsWith("mRealm:")) {
    masteryRealm = k.slice(7) as RealmId;
    return panel("mastery");
  }
  if (k.startsWith("claimChest:")) {
    const rid = k.slice(11) as RealmId;
    const reward = claimRealmChest(save, rid);
    if (reward) {
      sound.play("chest");
      fx.event(g, "chest");
      store();
      toast("✦ " + reward.title + " • +" + reward.crystals + " kristal");
      worldMap?.updateState(buildWorldMapState());
      return panel("mastery");
    }
    return;
  }
  if (k.startsWith("cEvent:")) {
    const idx = Number(k.slice(7));
    const ev = g.pendingCampaignEvent;
    const label = ev?.choices[idx]?.label ?? "";
    if (g.resolveCampaignEvent(idx)) {
      panel("");
      if (label) toast("✦ " + label);
      snapshot();
      update();
    }
    return;
  }
  if (k === "exportSave") {
    if (!g.practice && ["battle", "break"].includes(g.phase)) {
      snapshot();
    }
    const dataStr = exportSaveString(buildEnvelope(g.mode, g.phase !== "menu"));
    const box = document.getElementById("saveImportBox") as HTMLTextAreaElement | null;
    if (box) box.value = dataStr;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(dataStr).catch(() => {});
    }
    toast("Kayıt dışa aktarıldı");
    return;
  }
  if (k === "importSave") {
    const box = document.getElementById("saveImportBox") as HTMLTextAreaElement | null;
    const rawText = box ? box.value.trim() : "";
    const validated = validateAndNormalizeEnvelope(rawText);
    if (!validated.ok) return toast("Aktarım başarısız • " + validated.error);
    importingLock = true;
    try {
      const written = atomicWriteEnvelope(localStorage, key, validated.envelope, "import");
      if (!written.ok) {
        return toast("Kayıt yazılamadı • " + (written.error ?? "Eski kayıt korundu"));
      }
      applyEnvelopeToRuntime(validated.envelope);
      if (g.phase !== "menu") {
        g.phase = "menu";
        g.stress = false;
        paused = false;
      }
      closeWorldMap();
      active = themes[prefs.theme] && open(prefs.theme) ? prefs.theme : 0;
      apply(themes[active]);
      world.change(themes[active]);
      sound.enabled = prefs.sound;
      sound.use(themes[active]);
      visual();
      sound.play("upgrade");
      toast("Kayıt başarıyla içe aktarıldı");
      menu();
      return panel("settings");
    } finally {
      importingLock = false;
    }
  }
  if (k === "restoreBackup") {
    importingLock = true;
    try {
      const restored = restorePreImportBackup(localStorage, key);
      if (!restored.ok || !restored.envelope) {
        return toast("Geri yüklenecek yedek bulunamadı");
      }
      applyEnvelopeToRuntime(restored.envelope);
      if (g.phase !== "menu") {
        g.phase = "menu";
        g.stress = false;
        paused = false;
      }
      closeWorldMap();
      active = themes[prefs.theme] && open(prefs.theme) ? prefs.theme : 0;
      apply(themes[active]);
      world.change(themes[active]);
      sound.enabled = prefs.sound;
      sound.use(themes[active]);
      visual();
      sound.play("upgrade");
      toast("Önceki yedek geri yüklendi");
      menu();
      return panel("settings");
    } finally {
      importingLock = false;
    }
  }
  if (k === "menu") {
    if (!g.practice) {
      checkpoints[getCheckpointSlotForMode(g.mode)] = null;
      store();
    }
    closeWorldMap();
    return menu();
  }
  if (k === "close") return panel("");
  if (k.startsWith("shrine")) {
    if (!modal && connect(g, Number(k.slice(6)))) {
      update();
      snapshot();
    }
    return;
  }
  if (k === "pulse") return g.pulse();
  if (k === "overcharge") {
    if (g.buyOvercharge()) update();
    return;
  }
  if (k === "fortify") {
    if (g.buyFortify()) update();
    return;
  }
  if (k === "gamble") {
    if (g.buyGamble()) update();
    return;
  }
  if (k === "next" && g.phase === "break") {
    g.next();
    if (g.lastSkipBonus > 0)
      toast("Erken çağrı • +" + g.lastSkipBonus + " altın");
    update();
    return;
  }
  if (k === "heat") {
    const cap = Math.max(0, save.maxHeat ?? 0);
    prefs.heat = cap > 0 ? ((prefs.heat || 0) + 1) % (cap + 1) : 0;
    store();
    return panel("modes");
  }
  if (k === "speed") {
    speed = nextSpeed(speed);
    prefs.speed=speed;
    store();
    g.setSpeed(speed);
    setSpeed();
    return;
  }
  if(k==="hire0"||k==="hire1"){
    const kind=k==="hire0"?0:1;
    if(g.hire(kind)){
      toast(soldiersOf(themes[active].id)[kind].name+" • Seviye "+g.allies.find(a=>a.kind===kind)!.level);
      update();
    }
    return;
  }
  if (k.startsWith("buy")) {
    g.buy(+k[3]);
    update();
    return;
  }
  if (/^theme\d/.test(k)) {
    const i = +k[5];
    if (open(i) || dev) {
      theme(i);
      panel("");
      if (g.phase === "menu") menu();
      toast(themes[i].name + (g.phase !== "menu" && g.towerId && g.towerId !== themes[i].id ? " görünümü • Yetenek değişmez" : ""));
    } else toast("Gerekli dalgaya ulaş veya kristalle aç");
    return;
  }
  if (k.startsWith("unlock")) {
    const i = +k[6],
      t = themes[i],
      info = themeUnlockInfo(t.id, t.unlockRule, save),
      c = info.crystalCost;
    if (save.crystals >= c && !info.unlocked) {
      save.crystals -= c;
      save.owned.push(t.id);
      store();
      sound.play("upgrade");
      panel("themes");
    } else toast("Yeterli kristal yok");
    return;
  }
  if (/^meta\d/.test(k)) {
    const i = Number(k.slice(4)),
      u = D.meta[i],
      c = cost(u, save.levels[i]);
    if (paths[branch].indexOf(i) > save.levels[branch])
      return toast("Önce ana dalı yükselt");
    if (save.crystals >= c && save.levels[i] < u.max) {
      save.crystals -= c;
      save.levels[i]++;
      store();
      menu();
      panel("meta");
      sound.play("upgrade");
    } else toast("Yükseltme yapılamıyor");
    return;
  }
  if (["sound", "shake", "dev", "debug"].includes(k)) {
    if (k === "sound") {
      sound.enabled = prefs.sound = !prefs.sound;
      if (sound.enabled) sound.unlock();
      sound.use(themes[active]);
      sound.play("upgrade");
    }
    if (k === "shake") prefs.shake = !prefs.shake;
    if (k === "dev") {
      dev = !dev;
      if (!dev && !open(active)) theme(prefs.theme);
    }
    if (k === "debug") debug = !debug;
    const was = modal;
    store();
    if (g.phase === "menu") menu();
    else hud();
    panel(was);
    return;
  }
  panel(k);
}
function setSpeed() {
  ui.querySelector('[data-act="speed"]')!.textContent = speedLabel();
}
g.onEvent((e) => {
  if (e.type === "towerPower" && !g.stress) fx.add("power", e.x, e.y, e.radius * 2, POWER_TIME[e.tower] ?? 0.6, 0, 0, 0, e.tower);
  if (e.type === "questDone") {
    const q = questAt(save.legend, e.slot);
    sound.play("star", 2);
    toast("Görev bitti • " + q.def.text(q.goal, elements[q.element][0]));
  }
  if (e.type === "masteryUp") {
    const who = e.kind < 0 ? themes.find((t) => t.id === e.tower)?.name : soldiersOf(e.tower)[e.kind as 0 | 1].name;
    sound.play("star", 1);
    toast(who + (e.level >= MAX_LEVEL ? " artık usta" : " • Ustalık " + e.level) + (e.kind < 0 && e.level === ROAD_LEVEL ? " • Yol seçimi Kale'de açıldı" : ""));
  }
  if (e.type === "nemesis" && e.kind === "felled") sound.play("chest");
});
g.onEvent(e=>{
  if(e.type==="routeResolved")toast(e.result.success?e.result.name+" · +"+e.result.grantedGold+" altın · +"+e.result.grantedCrystals+" kristal":"Yol tamamlanamadı · "+e.result.name);
  if (!opt.comfort && !reduced.matches && fx.pool.active.length < 3850) {
    if (e.type==="bossInterrupt") fx.sparks(e.x,e.y,20,1);
    if (e.type==="eliteSpawn") fx.sparks(e.x,e.y,5,1);
  }
  if(e.type==="fusionUnlocked")toast("Füzyon · "+(FUSIONS.find(f=>f.id===e.fusion)?.name??e.name));
  if(e.type==="bossEnrage")toast(e.name+" öfkelendi");
  if(e.type==="bossPhaseChange")toast(e.phase+". evre · "+e.skillName);
  if(e.type==="specChosen"&&e.stage==="ultimate")toast("Nihai yetenek hazır · R");
  if(e.type==="treasureMissed")toast("Hazine Goblini kaçtı");
  if(e.type==="shrineLevelUp")toast(shrines[e.shrineIndex].name+" · Seviye "+e.level);
  if(e.type==="specUltimate"||e.type==="fusionTrigger"){
    const fusion=e.type==="fusionTrigger";
    if(!opt.comfort&&!reduced.matches&&fx.pool.active.length<3850){
      fx.add("sigil",e.x,e.y,fusion?Math.max(70,Math.min(420,e.radius*2)):295,fusion?.48:.8,1,0,0,fusion?e.fusion:e.spec);
      fx.sparks(e.x,e.y,fusion?9:25,1);
    }
    if(!fusion)sound.play("overcharge");
  }
  if(e.type==="eliteDefeated" && !opt.comfort)fx.sparks(e.x,e.y,9,1);
});
// Boss dağılırken ekranı kapatan paneller bekler; simülasyon zaten seçimde durur.
const bossFalling = () => fx.bossFalling && !reduced.matches;
g.signal = (s, b, n, crit) => {
  if (
    ["draft", "clear", "wave"].includes(s) ||
    (s === "kill" && b?.kind === "boss")
  )
    queueMicrotask(snapshot);
  if(s==="allyGuard"||s==="allyTank"){
    sound.play(s,1,b?.x);
    return;
  }
  fx.event(g, s, b, n, crit);
  const pitch =
    s === "kill" || s === "coin"
      ? [1, 1.125, 1.25, 1.5, 1.667, 2.0][
          Math.min(5, Math.floor(g.streak / 3))
        ]
      : 1;
  if (s !== "end" || prefs.track !== "auto" || !opt.music) sound.play(s==="impact" && crit ? "critical" : s, s==="boss" ? (g.wave===20?.68:.84+.04*(g.bossIndex%6)) : pitch,b?.x);
  if (s === "fever")
    toast("🔥 TAŞKINLIK! +%55 hız · +%35 hasar · 2× altın");
  if (s === "jackpot")
    toast(
      "🎰 HAZİNE! +" +
        (65 + g.wave * 14) +
        " altın" +
        (n && n > 0 ? " · +" + n + " kristal" : "") +
        " · Şok hazır!",
    );
  if (s === "interest") toast("💰 Kasa faizi • +" + n + " altın");
  if (s === "link")
    toast(
      shrines[g.link.index].name +
        " bağı • " +
        (g.link.strength < 1
          ? "%70 güç"
          : Math.ceil(g.link.remaining) + " saniye") +
        (g.burst <= 0 ? " • Yankı için Boşluk" : ""),
    );
  if (s === "resonance")
    toast("Üçlü mühür • " + (n ? "+" + n + " bariyer" : "Bariyer dolu"));
  if (s === "echo") toast(shrines[g.link.index].name + " yankısı");
  if (s === "overcharge")
    toast("⚡ Aşırı Yük SV." + g.overchargeLevel + " • +25 can");
  if (s === "fortify") {
    sound.play("upgrade");
    toast("Takviye SV." + g.fortifyLevel + " • +45 bariyer & can");
  }
  if (s === "interrupt") toast("✦ Yetenek kesildi!");
  if (s === "draft" && !bossFalling()) panel("draft");
  if(s==="boss"){
    const omen=$("omen");
    if(omen&&!opt.comfort&&!reduced.matches){
      const bm = getActiveBossMeta(g, b), foe = nemesisOf(g, b);
      const asset=embedded["./assets/themes/"+themes[active].id+"/boss"+bm.atlasBossIndex+"/atlas.json"];
      const final=(g.mode===0&&g.wave===20)||bm.id==="rb_final_seal"||bm.id==="sb_eternal_architect";
      omen.innerHTML='<div class="encounter'+(final?" final":"")+'"><small>'+(foe?"EZELİ DÜŞMAN":final?"SON MÜHÜR":"DALGA "+g.wave)+' &nbsp; ◆ &nbsp; '+safe(bm.currentPhaseSkill)+' </small><strong>'+(foe?nemesisTitle(foe.losses)+" ":"")+safe(bm.name)+'</strong><q>'+(foe?NEMESIS_LINES[(foe.losses-1)%NEMESIS_LINES.length]:BOSS_LINES[bm.id]?.enter??"")+'</q></div>';
      if(asset){
        const face=document.createElement("div");
        face.className="boss-face";
        face.style.backgroundImage='url("'+asset.png+'")';
        const frames=Object.keys((asset.json as {frames:Record<string,unknown>}).frames).length;
        face.style.backgroundSize="400% "+(frames===4?"100%":"200%");
        omen.firstElementChild!.prepend(face);
        face.animate(Array.from({length:frames},(_,i)=>({offset:i/frames,backgroundPosition:(i%4*100/3)+"% "+(i<4?0:100)+"%",easing:"steps(1,end)"})),{duration:720,iterations:3});
      }
      omen.firstElementChild!.addEventListener("animationend",e=>{if(e.target===e.currentTarget)(e.target as Element).remove()},{once:true});
    }
  }
  if (s === "breakArmor") toast("Zırh parçalandı");
  if (s === "kill" && b?.kind === "boss") {
    $("omen")?.replaceChildren();
    if(!opt.comfort&&!reduced.matches){
      fx.add("sigil",b.x,b.y,328,.92,1,0,0,"golden_apocalypse");
      fx.sparks(b.x,b.y,42,1);
      g.freeze=Math.max(g.freeze,.065);
    }
  }
  if (s === "kill" && b?.kind === "boss" && !g.practice) {
    const bm = getActiveBossMeta(g, b);
    const lastLoot = g.loot.at(-1);
    toast(
      "✦ " +
        bm.name +
        (lastLoot ? " • " + lootName(lastLoot) : "") +
        (n && n > 0 ? " +" + n + " kristal" : ""),
    );
  }
  if (s === "wave") {
    const mod = g.waveMod ? waveModifiers[g.waveMod] : null;
    const modText = mod ? " • " + mod.name + " (" + mod.desc + ")" : "";
    toast(
      g.stress
        ? "Yük testi • Kayıt kapalı"
        : (g.wave === 8 && g.mode !== 2 && !g.practice
            ? "Dalga 8 • Gece Mürekkebi açıldı"
            : g.difficulty % 5 === 0
              ? "Dalga " + g.wave + " • Mini-boss"
              : g.wave === 1 && !coaching
                ? "Bir sunağa dokun • Şok dalgasıyla yankı oluştur"
                : g.wave === 2
                  ? "Üç farklı sunak • +%12 bariyer"
                  : "Dalga " + g.wave) + modText,
    );
  }
  if (s === "wave" && (EVOLUTION_WAVES as readonly number[]).includes(g.difficulty))
    toast("Evrim • " + elements[g.element][g.rank] + (g.evolutionLife ? " • Azami can +" + g.evolutionLife : ""));
  if (s === "wave" && !g.practice) {
    const unlockId =
      g.mode !== 2 && g.wave === 14
        ? "ember"
        : g.mode !== 2 && g.wave === 20
          ? "winter"
          : g.mode === 4 && g.wave === 15
            ? "brass"
            : g.mode === 1 && g.wave === 35
              ? "cosmos"
              : g.mode === 2 && g.wave === 5
                ? "grove"
                : "";
    const unlocked = unlockId
      ? themes.find((t) => t.id === unlockId)
      : undefined;
    if (unlocked) toast("Tema açıldı • " + unlocked.name);
  }
  if (s === "clear" && !g.practice && n && n > 0)
    toast("Dalga tamamlandı • +" + n + " kristal");
  if (s === "end") {
    if (!g.practice) {
      checkpoints[getCheckpointSlotForMode(g.mode)] = null;
      store();
    }
    window.clearTimeout(falling);
    falling = 0;
    const phase = g.phase,
      wait = phase === "lost" ? FALL_PANEL : bossFalling() ? BOSS_PANEL : 0;
    if (!wait || g.stress || reduced.matches) return panel("end");
    // Yıkılış görünsün diye sonuç ekranı kısa süre bekler; bu arada girdi alınmaz.
    if (modal) panel("");
    paused = false;
    falling = window.setTimeout(() => {
      falling = 0;
      if (g.phase === phase) panel("end");
    }, wait * 1000);
  }
};
async function main() {
  visual();
  await manifests();
  document.addEventListener("change", async (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === "musicPick") {
      prefs.track=el.value;
      sound.unlock();
      store();
      return;
    }
    if (el.id !== "atlasFiles" || !el.files) return;
    const res = $("atlasResult"),
      slot = ($("slotPick") as HTMLSelectElement).value;
    res.textContent = (await world.current.atlas.attach(
      themes[active],
      slot,
      Array.from(el.files),
    ))
      ? "Atlas yüklendi • " + slot
      : "Yuva dolu veya atlas okunamadı.";
  });
  document.addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.dataset.range) return;
    const k = input.dataset.range;
    (opt as any)[k] = Number(input.value);
    input.nextElementSibling!.textContent = input.value + "%";
    if(k==="volume"||k==="interfaceVolume"){
      sound.unlock();
      sound.updateMix();
      sound.play(k==="volume"?"shot":"uiClick");
    }
    visual();
    store();
  });
  window.addEventListener("pagehide", snapshot);
  window.setInterval(snapshot, 4000);
  active = themes[prefs.theme] && open(prefs.theme) ? prefs.theme : 0;
  apply(themes[active]);
  sound.enabled = prefs.sound;
  sound.use(themes[active]);
  await world.init(themes[active]);
  menu();
  $("load").remove();
  document.addEventListener("click", (e) => {
    const el = e.target as HTMLElement;
    if (
      el.classList.contains("overlay") &&
      modal !== "end" &&
      modal !== "campaignEvent" &&
      !isChoice(modal) && modal !== "draft"
    )
      panel("");
    else if (el.id === "world" && g.phase === "battle" && !modal) {
      const zoom = fieldZoom(innerWidth, innerHeight);
      const wx = (e.clientX - innerWidth / 2) / zoom;
      const wy = (e.clientY - innerHeight / 2) / zoom;
      if (g.focusTarget(wx, wy, 1 / camera.k)) {
        const target=g.mobs.active.find(m=>m.id===g.focusId);
        toast(target?.elite ? target.affixes.map(id=>ELITE_AFFIXES.find(def=>def.id===id)?.name).join(" · ") : "Odaklandı");
      }
    } else act(el.closest("button")?.dataset.act ?? "");
  });
  document.addEventListener("keydown", (e) => {
    if (e.repeat || falling) return;
    if(isChoice(modal)){
      if(/^[1-3]$/.test(e.key))act("evolve"+(+e.key-1));
      return;
    }
    if (modal === "end") {
      if (e.key === "Enter" || e.key.toLowerCase() === "r") {
        if (g.mode === 6 && g.campaignStageId) act("retryStage:" + g.campaignStageId);
        else act("start");
      }
      return;
    }
    if (modal === "draft") {
      const option = g.offers[+e.key - 1];
      if (option !== undefined) act("pick" + option);
      return;
    }
    if (e.key === "Escape") {
      if (worldMap && !modal) return;
      if (modal === "campaignEvent") return;
      if (modal) panel("");
      else if (g.phase !== "menu") panel("pause");
      return;
    }
    if (modal) return;
    if (e.key.toLowerCase() === "t") return act("themes");
    if (g.phase === "menu") return;
    if (e.key === "Tab") {
      e.preventDefault();
      act("targetHud");
      return;
    }
    const rune = shrines.findIndex((n) => n.shortcut === e.key.toUpperCase());
    if (rune >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey)
      return act("shrine" + rune);
    if (e.code==="KeyR") return act("specSkill");
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.code === "KeyA") return act("hire0");
      if (e.code === "KeyS") return act("hire1");
      if (e.code === "KeyN") return act("next");
    }
    if (e.code === "Space") {
      e.preventDefault();
      act("pulse");
    }
    if (+e.key >= 1 && +e.key <= 6) act("buy" + (+e.key - 1));
    if (e.key === "7") act("overcharge");
    if (e.key === "8") act("fortify");
    if (e.key === "9") act("gamble");
    if (e.key.toLowerCase() === "p") panel("pause");
  });
  document.addEventListener("visibilitychange", () => {
    sound.updateMix();
    if (document.hidden) snapshot();
    if (
      document.hidden &&
      !g.offers.length && !isChoice(modal) &&
      ["battle", "break"].includes(g.phase)
    )
      panel("pause");
  });
  if (location.protocol !== "file:")
    window.setInterval(() => {
      if (!document.hidden) {
        world.current.atlas.scan(themes[active]);
        scanShared();
      }
    }, 8000);
  let prev = performance.now(),
    acc = 0,
    uiTime = 0;
  window.setInterval(
    () => keepAwake(coarse.matches && !paused && !document.hidden && (g.phase === "battle" || g.phase === "break")),
    1000,
  );
  function frame(now: number) {
    // Sıradaki kare önce istenir: tek bir hata oyunu dondurmasın.
    requestAnimationFrame(frame);
    if (!guard.run(() => step(now))) {
      acc = 0;
      world.motion.clear();
    }
  }
  function step(now: number) {
    const dt = Math.max(0, Math.min(0.08, (now - prev) / 1000));
    prev = now;
    if (blackout(dt)) {
      acc = 0;
      return;
    }
    if (dt > 0) fps += 0.06 * (1 / dt - fps);
    if (!paused) {
      portraitTime += dt;
      if (g.freeze > 0) g.freeze -= dt;
      else {
        acc += dt * speed;
        while (acc >= 1 / 60) {
          world.motion.snapshot(g);
          g.tick(1 / 60);
          acc -= 1 / 60;
          if(paused || g.pendingCampaignEvent || g.routeOffers.length || g.offers.length || g.sealOffers.length || g.specOffers.length || g.specPathOffered || (g.phase==="break"&&g.shrineUpgradeOffers.length)){acc=0;world.motion.clear();break;}
          if (g.freeze > 0) break;
        }
      }
      world.motion.alpha = acc * 60;
      fx.update(dt, g, true);
    }
    if(!modal && !bossFalling() && g.offers.length && (g.phase==="battle"||g.phase==="break"))panel("draft");
    if(!modal && !bossFalling() && !g.offers.length && (g.phase==="battle"||g.phase==="break")){
      if(g.pendingCampaignEvent){ panel("campaignEvent"); sound.play("eventOpen"); snapshot(); }
      else {
        const pending=pendingChoice(g);
        if(pending){ panel(pending);snapshot(); }
      }
    }
    if(sound.ctx){
      const boss=g.boss;
      const syncPhase = worldMap ? "map" : g.phase;
      const syncBiome = g.mode === 6 ? g.activeBiome : g.mode === 1 && g.activeBiome && g.phase !== "menu" && !worldMap ? g.activeBiome : worldMap ? (getRealm(masteryRealm)?.biomeKey ?? "obsidian") : undefined;
      sound.score.sync(sound.ctx,prefs.track,syncPhase,g.wave,!!boss,g.mobs.active.length,paused || document.hidden || !sound.enabled,boss?.bossPhase??0,g.fever>0,syncBiome,boss?.v9BossId==="rb_final_seal"||boss?.v9BossId==="sb_eternal_architect");
    }
    adapt(dt,paused||document.hidden||g.phase==="menu");
    moveCamera(dt);
    world.render(g, fx, dt);
    uiTime += dt;
    if (uiTime > 0.08) {
      update();
      uiTime = 0;
    }
  }
  requestAnimationFrame(frame);
}
export function boot() {
  main().catch((e) => {
    console.error(e);
    $("load").textContent =
      "Oyun başlatılamadı. WebGL desteğini kontrol et. " + e.message;
  });
}
