import type { RealmId } from "./realms";

export type RelicCategory = "offense" | "defense" | "economy" | "special";

export interface RelicBonusValues {
  dmgPct: number;
  ratePct: number;
  critChance: number;
  critMult: number;
  bossDmgPct: number;
  hpPct: number;
  barrierPct: number;
  dmgReduce: number;
  waveHealPct: number;
  goldPct: number;
  crystalPct: number;
  upgradeDiscount: number;
  startGold: number;
  shrineCdReduce: number;
  burstCdReduce: number;
  rangePct: number;
  dotPct: number;
  feverGainPct: number;
}

export type PartialRelicBonus = Partial<RelicBonusValues>;

export interface AncientRelicDef {
  id: string;
  name: string;
  category: RelicCategory;
  icon: string;
  color: string;
  rarity: "nadir" | "destansı" | "efsanevi";
  desc: string;
  lore: string;
  sourceHint: string;
  realmId?: RealmId;
  bonuses: PartialRelicBonus;
}

export interface RelicSynergyDef {
  id: string;
  pair: readonly [string, string];
  name: string;
  desc: string;
  bonuses: PartialRelicBonus;
}

export interface RelicSlotUnlock {
  slot: 1 | 2 | 3;
  minStars: number;
  unlockRealmId: RealmId;
  desc: string;
}

export interface ComputedRelicBonuses extends RelicBonusValues {
  activeRelicIds: string[];
  activeSynergies: RelicSynergyDef[];
}

export const RELIC_SLOT_UNLOCKS: readonly RelicSlotUnlock[] = [
  {
    slot: 1,
    minStars: 0,
    unlockRealmId: "r1",
    desc: "Başlangıçtan itibaren açık",
  },
  {
    slot: 2,
    minStars: 25,
    unlockRealmId: "r3",
    desc: "25 Yıldız veya Buzul Kalesi'ne ulaşınca açılır",
  },
  {
    slot: 3,
    minStars: 75,
    unlockRealmId: "r5",
    desc: "75 Yıldız veya Kayıp Mekanik Şehir'e ulaşınca açılır",
  },
];

export const RELIC_BONUS_CAPS: Readonly<RelicBonusValues> = {
  dmgPct: 0.35,
  ratePct: 0.25,
  critChance: 0.18,
  critMult: 0.6,
  bossDmgPct: 0.35,
  hpPct: 0.35,
  barrierPct: 0.3,
  dmgReduce: 0.22,
  waveHealPct: 0.12,
  goldPct: 0.35,
  crystalPct: 0.3,
  upgradeDiscount: 0.2,
  startGold: 120,
  shrineCdReduce: 0.25,
  burstCdReduce: 0.25,
  rangePct: 0.2,
  dotPct: 0.35,
  feverGainPct: 0.3,
};

export const ANCIENT_RELICS: readonly AncientRelicDef[] = [
  // === OFFENSE (6) ===
  {
    id: "obsidian_prism",
    name: "Obsidyen Prizma",
    category: "offense",
    icon: "crystal",
    color: "#a855f7",
    rarity: "nadir",
    desc: "Kule hasarı +%10, kritik şansı +%4 artar.",
    lore: "İlk mührün mor parçasından yontulmuş keskin prizma.",
    sourceHint: "Obsidyen Harabeleri Sandığı",
    realmId: "r1",
    bonuses: { dmgPct: 0.1, critChance: 0.04 },
  },
  {
    id: "ember_core",
    name: "Kor Çekirdeği",
    category: "offense",
    icon: "blade",
    color: "#fb923c",
    rarity: "destansı",
    desc: "Hasar +%12 ve süreli hasarlar (yanma/zehir) +%18 artar.",
    lore: "Kül İmparatorluğu'nun hiç soğumayan ocağından alındı.",
    sourceHint: "Kül İmparatorluğu Sandığı",
    realmId: "r4",
    bonuses: { dmgPct: 0.12, dotPct: 0.18 },
  },
  {
    id: "viper_fang",
    name: "Zehirli Diş",
    category: "offense",
    icon: "crit",
    color: "#22c55e",
    rarity: "nadir",
    desc: "Süreli hasarlar +%20, atış hızı +%6 artar.",
    lore: "Koruluğun kadim avcısından geriye kalan zümrüt iğne.",
    sourceHint: "Zehirli Koruluk Gizli Bölümü",
    realmId: "r2",
    bonuses: { dotPct: 0.2, ratePct: 0.06 },
  },
  {
    id: "glacier_lance",
    name: "Buzul Mızrağı",
    category: "offense",
    icon: "arrow",
    color: "#38bdf8",
    rarity: "destansı",
    desc: "Boss ve elitlere karşı hasar +%16, kritik çarpanı +0,20 artar.",
    lore: "Donmuş kalenin en yüksek burcundan koparılan kırılmaz uç.",
    sourceHint: "Buzul Kalesi 10. Bölüm İlk Zafer",
    realmId: "r3",
    bonuses: { bossDmgPct: 0.16, critMult: 0.2 },
  },
  {
    id: "brass_repeater",
    name: "Pirinç Tekrarlayıcı",
    category: "offense",
    icon: "fast",
    color: "#facc15",
    rarity: "destansı",
    desc: "Atış hızı +%12, kule menzili +%6 artar.",
    lore: "Kayıp şehrin en hassas yay mekanizmasıyla kurulu tetik.",
    sourceHint: "Kayıp Mekanik Şehir 8. Bölüm İlk Zafer",
    realmId: "r5",
    bonuses: { ratePct: 0.12, rangePct: 0.06 },
  },
  {
    id: "eclipse_blade",
    name: "Tutulma Kılıcı",
    category: "offense",
    icon: "blade",
    color: "#e879f9",
    rarity: "efsanevi",
    desc: "Kritik şansı +%8, kritik çarpanı +0,30, boss hasarı +%10 artar.",
    lore: "Boşluk ışığıyla dövülmüş gölge kesici.",
    sourceHint: "Boşluk Tapınağı Gizli Bölümü",
    realmId: "r6",
    bonuses: { critChance: 0.08, critMult: 0.3, bossDmgPct: 0.1 },
  },

  // === DEFENSE (6) ===
  {
    id: "emerald_root",
    name: "Zümrüt Kök",
    category: "defense",
    icon: "tree",
    color: "#4ade80",
    rarity: "nadir",
    desc: "Azami can +%12, dalga sonu iyileşmesi +%4 artar.",
    lore: "Vebadan kurtarılmış son sağlıklı koruluk filizi.",
    sourceHint: "Zehirli Koruluk Sandığı",
    realmId: "r2",
    bonuses: { hpPct: 0.12, waveHealPct: 0.04 },
  },
  {
    id: "frost_aegis",
    name: "Buzul Kalkanı",
    category: "defense",
    icon: "shield",
    color: "#67e8f9",
    rarity: "destansı",
    desc: "Bariyer kapasitesi +%16, alınan hasar %6 azalır.",
    lore: "Buzul Kalesi muhafızlarının kırılmaz kristal siperi.",
    sourceHint: "Buzul Kalesi Sandığı",
    realmId: "r3",
    bonuses: { barrierPct: 0.16, dmgReduce: 0.06 },
  },
  {
    id: "ruin_bulwark",
    name: "Harabe Siperi",
    category: "defense",
    icon: "shield",
    color: "#94a3b8",
    rarity: "nadir",
    desc: "Azami can +%10, alınan hasar %5 azalır.",
    lore: "İlk savunma hattından çıkarılan mühürlü bazalt plaka.",
    sourceHint: "Obsidyen Harabeleri 5. Bölüm İlk Zafer",
    realmId: "r1",
    bonuses: { hpPct: 0.1, dmgReduce: 0.05 },
  },
  {
    id: "cinder_mantle",
    name: "Kül Pelerini",
    category: "defense",
    icon: "shield",
    color: "#f97316",
    rarity: "destansı",
    desc: "Bariyer +%12, alınan hasar %7 azalır.",
    lore: "Lav fırtınalarından geçen elçilerin yanmaz zırhı.",
    sourceHint: "Kül İmparatorluğu Gizli Bölümü",
    realmId: "r4",
    bonuses: { barrierPct: 0.12, dmgReduce: 0.07 },
  },
  {
    id: "aether_shell",
    name: "Eter Kabuğu",
    category: "defense",
    icon: "pulse",
    color: "#fbbf24",
    rarity: "destansı",
    desc: "Azami can +%14, bariyer +%10 artar.",
    lore: "Mekanik şehrin enerji kubbesini besleyen çekirdek kapsül.",
    sourceHint: "Kayıp Mekanik Şehir Gizli Bölümü",
    realmId: "r5",
    bonuses: { hpPct: 0.14, barrierPct: 0.1 },
  },
  {
    id: "sanctuary_heart",
    name: "Mabet Kalbi",
    category: "defense",
    icon: "crown",
    color: "#f5c56b",
    rarity: "efsanevi",
    desc: "Azami can +%15, dalga iyileşmesi +%6, alınan hasar %6 azalır.",
    lore: "Son Mühür'ün sarsılmaz kalbinden kopan kutsal taş.",
    sourceHint: "Son Mühür 5. Bölüm İlk Zafer",
    realmId: "r7",
    bonuses: { hpPct: 0.15, waveHealPct: 0.06, dmgReduce: 0.06 },
  },

  // === ECONOMY (6) ===
  {
    id: "merchant_seal",
    name: "Tüccar Mührü",
    category: "economy",
    icon: "coin",
    color: "#eab308",
    rarity: "nadir",
    desc: "Düşman altını +%14, başlangıç altını +40 artar.",
    lore: "Yedi krallığın ticaret loncalarının ortak damgası.",
    sourceHint: "Obsidyen Harabeleri Gizli Bölümü",
    realmId: "r1",
    bonuses: { goldPct: 0.14, startGold: 40 },
  },
  {
    id: "crystal_vial",
    name: "Kristal Şişe",
    category: "economy",
    icon: "crystal",
    color: "#2dd4bf",
    rarity: "nadir",
    desc: "Bölüm kristal kazancı +%14, altın +%6 artar.",
    lore: "Savaş alanında dağılan saf kristal tozunu toplar.",
    sourceHint: "Zehirli Koruluk 8. Bölüm İlk Zafer",
    realmId: "r2",
    bonuses: { crystalPct: 0.14, goldPct: 0.06 },
  },
  {
    id: "guild_ledger",
    name: "Lonca Defteri",
    category: "economy",
    icon: "coin",
    color: "#f59e0b",
    rarity: "destansı",
    desc: "Geçici yükseltmeler %10 ucuzlar, başlangıç altını +50 artar.",
    lore: "Kayıp mühendislerin malzeme tasarruf hesaplarını içerir.",
    sourceHint: "Buzul Kalesi Gizli Bölümü",
    realmId: "r3",
    bonuses: { upgradeDiscount: 0.1, startGold: 50 },
  },
  {
    id: "forge_tribute",
    name: "Ocak Haracı",
    category: "economy",
    icon: "coin",
    color: "#fb923c",
    rarity: "destansı",
    desc: "Altın kazancı +%16, geçici yükseltme indirimi %6 artar.",
    lore: "Kül İmparatorluğu'nun hazine dökümhanesinden kalma sikke.",
    sourceHint: "Kül İmparatorluğu 8. Bölüm İlk Zafer",
    realmId: "r4",
    bonuses: { goldPct: 0.16, upgradeDiscount: 0.06 },
  },
  {
    id: "chronos_gear",
    name: "Kronos Çarkı",
    category: "economy",
    icon: "settings",
    color: "#facc15",
    rarity: "destansı",
    desc: "Altın +%12, kristal +%12, yükseltme indirimi %6 artar.",
    lore: "Her dönüşte kayıp kaynakları yeniden işleyen pirinç dişli.",
    sourceHint: "Kayıp Mekanik Şehir Sandığı",
    realmId: "r5",
    bonuses: { goldPct: 0.12, crystalPct: 0.12, upgradeDiscount: 0.06 },
  },
  {
    id: "astral_vault",
    name: "Yıldız Kasası",
    category: "economy",
    icon: "crystal",
    color: "#c084fc",
    rarity: "efsanevi",
    desc: "Kristal kazancı +%18, başlangıç altını +65 artar.",
    lore: "Boşluk yarıklarından süzülen ham enerjiyi billurlaştırır.",
    sourceHint: "Son Mühür Gizli Bölümü",
    realmId: "r7",
    bonuses: { crystalPct: 0.18, startGold: 65 },
  },

  // === SPECIAL (6) ===
  {
    id: "shrine_bell",
    name: "Sunak Çanı",
    category: "special",
    icon: "pulse",
    color: "#818cf8",
    rarity: "nadir",
    desc: "Sunak bekleme süresi %12, Şok Dalgası beklemesi %8 kısalır.",
    lore: "Çalındığında üç sunak aynı anda titreşir.",
    sourceHint: "Obsidyen Harabeleri 10. Bölüm İlk Zafer",
    realmId: "r1",
    bonuses: { shrineCdReduce: 0.12, burstCdReduce: 0.08 },
  },
  {
    id: "spore_censer",
    name: "Spor Buhurdanı",
    category: "special",
    icon: "tree",
    color: "#34d399",
    rarity: "nadir",
    desc: "Taşkınlık dolumu +%15, süreli hasarlar +%12 artar.",
    lore: "Zehirli koruluğun özünü kontrollü buhara dönüştürür.",
    sourceHint: "Zehirli Koruluk 10. Bölüm İlk Zafer",
    realmId: "r2",
    bonuses: { feverGainPct: 0.15, dotPct: 0.12 },
  },
  {
    id: "horizon_astrolabe",
    name: "Ufuk Usturlabı",
    category: "special",
    icon: "range",
    color: "#60a5fa",
    rarity: "destansı",
    desc: "Kule menzili +%12, kritik şansı +%5 artar.",
    lore: "Buzul tepelerinde yıldız hizalamak için yapılmış nişangâh.",
    sourceHint: "Buzul Kalesi 8. Bölüm İlk Zafer",
    realmId: "r3",
    bonuses: { rangePct: 0.12, critChance: 0.05 },
  },
  {
    id: "void_lens",
    name: "Boşluk Merceği",
    category: "special",
    icon: "range",
    color: "#c084fc",
    rarity: "destansı",
    desc: "Şok Dalgası beklemesi %14 kısalır, menzil +%8, hasar +%6 artar.",
    lore: "Portalların ötesini gösteren çatlak kozmik cam.",
    sourceHint: "Boşluk Tapınağı Sandığı",
    realmId: "r6",
    bonuses: { burstCdReduce: 0.14, rangePct: 0.08, dmgPct: 0.06 },
  },
  {
    id: "fever_conduit",
    name: "Taşkınlık İletkeni",
    category: "special",
    icon: "fast",
    color: "#fb7185",
    rarity: "destansı",
    desc: "Taşkınlık dolumu +%18, atış hızı +%8 artar.",
    lore: "Kule öfkesini kesintisiz dalgalara dönüştüren akım bobini.",
    sourceHint: "Boşluk Tapınağı 8. Bölüm İlk Zafer",
    realmId: "r6",
    bonuses: { feverGainPct: 0.18, ratePct: 0.08 },
  },
  {
    id: "final_seal_crown",
    name: "Son Mühür Tacı",
    category: "special",
    icon: "crown",
    color: "#f5c56b",
    rarity: "efsanevi",
    desc: "Hasar +%10, can +%10, sunak beklemesi %10 kısalır, kristal +%10 artar.",
    lore: "Yedi krallığın mühür parçaları bu taçta yeniden bütünleşir.",
    sourceHint: "Son Mühür Kraliyet Sandığı",
    realmId: "r7",
    bonuses: {
      dmgPct: 0.1,
      hpPct: 0.1,
      shrineCdReduce: 0.1,
      crystalPct: 0.1,
    },
  },
];

export const RELIC_SYNERGIES: readonly RelicSynergyDef[] = [
  {
    id: "syn_obsidian_echo",
    pair: ["obsidian_prism", "shrine_bell"],
    name: "Obsidyen Rezonansı",
    desc: "Hasar +%6 ve Sunak beklemesi %6 daha kısalır.",
    bonuses: { dmgPct: 0.06, shrineCdReduce: 0.06 },
  },
  {
    id: "syn_living_blight",
    pair: ["emerald_root", "viper_fang"],
    name: "Yaşayan Veba",
    desc: "Süreli hasarlar +%10 ve dalga sonu iyileşmesi +%3 artar.",
    bonuses: { dotPct: 0.1, waveHealPct: 0.03 },
  },
  {
    id: "syn_glacier_fortress",
    pair: ["frost_aegis", "glacier_lance"],
    name: "Buzul Hisarı",
    desc: "Bariyer +%8 ve boss hasarı +%8 artar.",
    bonuses: { barrierPct: 0.08, bossDmgPct: 0.08 },
  },
  {
    id: "syn_molten_treasury",
    pair: ["ember_core", "forge_tribute"],
    name: "Erimiş Hazine",
    desc: "Altın +%8 ve hasar +%6 artar.",
    bonuses: { goldPct: 0.08, dmgPct: 0.06 },
  },
  {
    id: "syn_clockwork_precision",
    pair: ["brass_repeater", "chronos_gear"],
    name: "Kusursuz Dişli",
    desc: "Atış hızı +%6 ve yükseltme indirimi %5 artar.",
    bonuses: { ratePct: 0.06, upgradeDiscount: 0.05 },
  },
  {
    id: "syn_cosmic_sovereign",
    pair: ["void_lens", "final_seal_crown"],
    name: "Kozmik Egemenlik",
    desc: "Şok Dalgası beklemesi %8 kısalır, kristal +%8 ve kritik şansı +%4 artar.",
    bonuses: { burstCdReduce: 0.08, crystalPct: 0.08, critChance: 0.04 },
  },
];

const RELIC_BY_ID: Record<string, AncientRelicDef> = Object.fromEntries(
  ANCIENT_RELICS.map((r) => [r.id, r]),
);

export function getAncientRelic(id: string): AncientRelicDef | undefined {
  return RELIC_BY_ID[id];
}

function emptyBonuses(): RelicBonusValues {
  return {
    dmgPct: 0,
    ratePct: 0,
    critChance: 0,
    critMult: 0,
    bossDmgPct: 0,
    hpPct: 0,
    barrierPct: 0,
    dmgReduce: 0,
    waveHealPct: 0,
    goldPct: 0,
    crystalPct: 0,
    upgradeDiscount: 0,
    startGold: 0,
    shrineCdReduce: 0,
    burstCdReduce: 0,
    rangePct: 0,
    dotPct: 0,
    feverGainPct: 0,
  };
}

function addBonuses(target: RelicBonusValues, delta: PartialRelicBonus): void {
  if (delta.dmgPct) target.dmgPct += delta.dmgPct;
  if (delta.ratePct) target.ratePct += delta.ratePct;
  if (delta.critChance) target.critChance += delta.critChance;
  if (delta.critMult) target.critMult += delta.critMult;
  if (delta.bossDmgPct) target.bossDmgPct += delta.bossDmgPct;
  if (delta.hpPct) target.hpPct += delta.hpPct;
  if (delta.barrierPct) target.barrierPct += delta.barrierPct;
  if (delta.dmgReduce) target.dmgReduce += delta.dmgReduce;
  if (delta.waveHealPct) target.waveHealPct += delta.waveHealPct;
  if (delta.goldPct) target.goldPct += delta.goldPct;
  if (delta.crystalPct) target.crystalPct += delta.crystalPct;
  if (delta.upgradeDiscount) target.upgradeDiscount += delta.upgradeDiscount;
  if (delta.startGold) target.startGold += delta.startGold;
  if (delta.shrineCdReduce) target.shrineCdReduce += delta.shrineCdReduce;
  if (delta.burstCdReduce) target.burstCdReduce += delta.burstCdReduce;
  if (delta.rangePct) target.rangePct += delta.rangePct;
  if (delta.dotPct) target.dotPct += delta.dotPct;
  if (delta.feverGainPct) target.feverGainPct += delta.feverGainPct;
}

export function computeRelicBonuses(
  equippedIds: readonly string[],
): ComputedRelicBonuses {
  const uniqueIds: string[] = [];
  for (const id of equippedIds) {
    if (uniqueIds.length >= 3) break;
    if (RELIC_BY_ID[id] && !uniqueIds.includes(id)) {
      uniqueIds.push(id);
    }
  }

  const totals = emptyBonuses();
  for (const id of uniqueIds) {
    addBonuses(totals, RELIC_BY_ID[id].bonuses);
  }

  const activeSynergies: RelicSynergyDef[] = [];
  for (const syn of RELIC_SYNERGIES) {
    if (uniqueIds.includes(syn.pair[0]) && uniqueIds.includes(syn.pair[1])) {
      activeSynergies.push(syn);
      addBonuses(totals, syn.bonuses);
    }
  }

  // Hard caps to guarantee balanced progression and economy safety
  const capped: RelicBonusValues = {
    dmgPct: Math.min(RELIC_BONUS_CAPS.dmgPct, totals.dmgPct),
    ratePct: Math.min(RELIC_BONUS_CAPS.ratePct, totals.ratePct),
    critChance: Math.min(RELIC_BONUS_CAPS.critChance, totals.critChance),
    critMult: Math.min(RELIC_BONUS_CAPS.critMult, totals.critMult),
    bossDmgPct: Math.min(RELIC_BONUS_CAPS.bossDmgPct, totals.bossDmgPct),
    hpPct: Math.min(RELIC_BONUS_CAPS.hpPct, totals.hpPct),
    barrierPct: Math.min(RELIC_BONUS_CAPS.barrierPct, totals.barrierPct),
    dmgReduce: Math.min(RELIC_BONUS_CAPS.dmgReduce, totals.dmgReduce),
    waveHealPct: Math.min(RELIC_BONUS_CAPS.waveHealPct, totals.waveHealPct),
    goldPct: Math.min(RELIC_BONUS_CAPS.goldPct, totals.goldPct),
    crystalPct: Math.min(RELIC_BONUS_CAPS.crystalPct, totals.crystalPct),
    upgradeDiscount: Math.min(
      RELIC_BONUS_CAPS.upgradeDiscount,
      totals.upgradeDiscount,
    ),
    startGold: Math.min(RELIC_BONUS_CAPS.startGold, totals.startGold),
    shrineCdReduce: Math.min(
      RELIC_BONUS_CAPS.shrineCdReduce,
      totals.shrineCdReduce,
    ),
    burstCdReduce: Math.min(
      RELIC_BONUS_CAPS.burstCdReduce,
      totals.burstCdReduce,
    ),
    rangePct: Math.min(RELIC_BONUS_CAPS.rangePct, totals.rangePct),
    dotPct: Math.min(RELIC_BONUS_CAPS.dotPct, totals.dotPct),
    feverGainPct: Math.min(RELIC_BONUS_CAPS.feverGainPct, totals.feverGainPct),
  };

  return {
    ...capped,
    activeRelicIds: uniqueIds,
    activeSynergies,
  };
}
