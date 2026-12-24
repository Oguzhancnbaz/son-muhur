import type { Kind } from "../entities";

export type V9EnemyId =
  | "healer"
  | "decoy"
  | "bulwark"
  | "stalker"
  | "burrower"
  | "phoenix_imp"
  | "summoner"
  | "shrine_leech"
  | "interceptor"
  | "haste_totem"
  | "frost_warden"
  | "spore_bearer"
  | "gear_drone"
  | "void_blink";

export type V9EliteId =
  | "obsidian_crusher"
  | "blight_matriarch"
  | "glacier_colossus"
  | "magma_juggernaut"
  | "aether_automaton"
  | "rift_archon"
  | "seal_breaker";

export type V9BossId =
  | "rb_obsidian"
  | "rb_grove"
  | "rb_glacier"
  | "rb_ash"
  | "rb_clockwork"
  | "rb_void"
  | "rb_final_seal"
  | "sb_eternal_architect";

export type V9Silhouette =
  | "crystal"
  | "hex"
  | "diamond"
  | "crescent"
  | "gear"
  | "eye"
  | "crown"
  | "serpent";

export interface V9EnemyDef {
  id: V9EnemyId | V9EliteId;
  name: string;
  role: string;
  lore: string;
  baseKind: Kind;
  hpMult: number;
  dmgMult: number;
  spdMult: number;
  goldMult: number;
  armorPct: number;
  range: number;
  colorHex: string;
  silhouette: V9Silhouette;
  realmId: string;
  isElite?: boolean;
}

export interface V9BossPhaseDef {
  phase: 1 | 2 | 3;
  hpThreshold: number;
  skillName: string;
  telegraphSec: number;
  cooldownMult: number;
  attackMult: number;
  speedMult: number;
  pattern: string;
  counterplay: string;
  vfxKey: string;
}

export interface V9BossDef {
  id: V9BossId;
  name: string;
  title: string;
  realmId: string;
  lore: string;
  isSecret?: boolean;
  baseKind: "boss";
  hpMult: number;
  dmgMult: number;
  spdMult: number;
  goldMult: number;
  armorPct: number;
  range: number;
  baseCooldown: number;
  enrageSec: number;
  maxSummons: number;
  colorHex: string;
  accentHex: string;
  silhouette: V9Silhouette;
  enterVfx: string;
  phaseVfx: string;
  deathVfx: string;
  rewardCrystals: number;
  rewardRelicId?: string;
  phases: [V9BossPhaseDef, V9BossPhaseDef, V9BossPhaseDef];
}

export const V9_ENEMIES: readonly V9EnemyDef[] = [
  {
    id: "healer",
    name: "Şifacı Acolyte",
    role: "Yakındaki müttefikleri düzenli olarak iyileştirir.",
    lore: "Zehirli koruluğun özünü yara kapatmaya çeviren sessiz bir keşiş.",
    baseKind: "ranged",
    hpMult: 1.15,
    dmgMult: 0.7,
    spdMult: 0.9,
    goldMult: 1.35,
    armorPct: 0,
    range: 195,
    colorHex: "#5ef2a5",
    silhouette: "crescent",
    realmId: "r2",
  },
  {
    id: "decoy",
    name: "Yanılsama Gölgesi",
    role: "Kule hedeflemesini yanıltan kırılgan bir sahte klon bırakır.",
    lore: "Obsidyen aynalarından doğan, ışığı ikiye büken bir hayalet.",
    baseKind: "swarm",
    hpMult: 0.95,
    dmgMult: 0.85,
    spdMult: 1.18,
    goldMult: 1.2,
    armorPct: 0,
    range: 0,
    colorHex: "#b388ff",
    silhouette: "diamond",
    realmId: "r1",
  },
  {
    id: "bulwark",
    name: "Siper Taşıyıcı",
    role: "Önünde zırhlı kalkan projeksiyonu taşır ve darbeleri soğurur.",
    lore: "Kayıp surların bekçileri gibi ağır levha zırhla ilerler.",
    baseKind: "tank",
    hpMult: 1.35,
    dmgMult: 0.95,
    spdMult: 0.82,
    goldMult: 1.4,
    armorPct: 0.32,
    range: 0,
    colorHex: "#94a3b8",
    silhouette: "hex",
    realmId: "r1",
  },
  {
    id: "stalker",
    name: "Sis Avcısı",
    role: "Dönemsel olarak görünmez olur; menzil daralmadan önce yakalanmalıdır.",
    lore: "Gri sis perdesinde yalnızca gözlerinin izi kalır.",
    baseKind: "dasher",
    hpMult: 0.92,
    dmgMult: 1.25,
    spdMult: 1.2,
    goldMult: 1.45,
    armorPct: 0,
    range: 0,
    colorHex: "#64748b",
    silhouette: "serpent",
    realmId: "r2",
  },
  {
    id: "burrower",
    name: "Tünel Kazıcı",
    role: "Yeraltından geçerek kuleye yaklaştığında yüzeye fırlar.",
    lore: "Kül altındaki tünellerde kule temelini dinleyen zırhlı yaratık.",
    baseKind: "swarm",
    hpMult: 1.25,
    dmgMult: 1.15,
    spdMult: 1.05,
    goldMult: 1.35,
    armorPct: 0.12,
    range: 0,
    colorHex: "#d97706",
    silhouette: "serpent",
    realmId: "r4",
  },
  {
    id: "phoenix_imp",
    name: "Kül Doğuran",
    role: "Öldüğünde iki hızlı kor yavrusuna dönüşerek baskıyı sürdürür.",
    lore: "Söndüğünü sandığın anda kıvılcımlardan yeniden dirilir.",
    baseKind: "splitter",
    hpMult: 1.05,
    dmgMult: 1.1,
    spdMult: 1.12,
    goldMult: 1.3,
    armorPct: 0,
    range: 0,
    colorHex: "#ff6b35",
    silhouette: "crystal",
    realmId: "r4",
  },
  {
    id: "summoner",
    name: "Çağırıcı Rahip",
    role: "Savaş sırasında düzenli aralıklarla minyon çağırır.",
    lore: "Eski rünleri ters okuyarak yırtıklardan sürü çeker.",
    baseKind: "ranged",
    hpMult: 1.3,
    dmgMult: 0.85,
    spdMult: 0.84,
    goldMult: 1.6,
    armorPct: 0.08,
    range: 205,
    colorHex: "#a855f7",
    silhouette: "eye",
    realmId: "r6",
  },
  {
    id: "shrine_leech",
    name: "Sunak Sülüğü",
    role: "Hayattayken sunak bekleme süresinin dolmasını yavaşlatır.",
    lore: "Sunakların saf enerjisini emerek mühür bağlarını zayıflatır.",
    baseKind: "ranged",
    hpMult: 1.2,
    dmgMult: 0.8,
    spdMult: 0.92,
    goldMult: 1.55,
    armorPct: 0.05,
    range: 190,
    colorHex: "#38bdf8",
    silhouette: "diamond",
    realmId: "r6",
  },
  {
    id: "interceptor",
    name: "Mermi Kırıcı",
    role: "Periyodik olarak kuleye ait bir mermiyi havada engeller.",
    lore: "Dönen manyetik levhalarıyla gelen atışların yönünü saptırır.",
    baseKind: "shielder",
    hpMult: 1.15,
    dmgMult: 0.9,
    spdMult: 1.0,
    goldMult: 1.45,
    armorPct: 0.18,
    range: 0,
    colorHex: "#f59e0b",
    silhouette: "gear",
    realmId: "r5",
  },
  {
    id: "haste_totem",
    name: "Hız Totemi",
    role: "Çevresindeki düşmanlara geçici hareket hızı artışı verir.",
    lore: "Mekanik çarkların ritmini tüm orduya yayan rezonans kulesi.",
    baseKind: "shielder",
    hpMult: 1.22,
    dmgMult: 0.72,
    spdMult: 0.78,
    goldMult: 1.5,
    armorPct: 0.1,
    range: 0,
    colorHex: "#22d3ee",
    silhouette: "hex",
    realmId: "r5",
  },
  {
    id: "frost_warden",
    name: "Buzul Bekçisi",
    role: "Yavaşlatmaya dirençlidir ve kalın buz zırhı taşır.",
    lore: "Buzul Kalesi'nin donmayan çekirdeğinden oyulmuş muhafız.",
    baseKind: "tank",
    hpMult: 1.4,
    dmgMult: 1.05,
    spdMult: 0.95,
    goldMult: 1.45,
    armorPct: 0.28,
    range: 0,
    colorHex: "#7dd3fc",
    silhouette: "crystal",
    realmId: "r3",
  },
  {
    id: "spore_bearer",
    name: "Spor Taşıyıcı",
    role: "Öldüğünde yakındaki dostlarını iyileştiren zehirli sis bırakır.",
    lore: "Gövdesindeki keseler parçalandığında koruluk yeniden canlanır.",
    baseKind: "swarm",
    hpMult: 1.18,
    dmgMult: 0.9,
    spdMult: 0.96,
    goldMult: 1.35,
    armorPct: 0.05,
    range: 0,
    colorHex: "#84cc16",
    silhouette: "hex",
    realmId: "r2",
  },
  {
    id: "gear_drone",
    name: "Dişli Dron",
    role: "Enerji kalkanı taşır ve düşük canda aşırı yüklenip hızlanır.",
    lore: "Mimarın yarım bıraktığı otonom devriye birimleri.",
    baseKind: "dasher",
    hpMult: 1.1,
    dmgMult: 1.15,
    spdMult: 1.1,
    goldMult: 1.4,
    armorPct: 0.2,
    range: 0,
    colorHex: "#eab308",
    silhouette: "gear",
    realmId: "r5",
  },
  {
    id: "void_blink",
    name: "Boşluk Gezgini",
    role: "Kısa aralıklarla yan açılara ışınlanarak ateşi dağıtır.",
    lore: "Tek bir çizgide yürümeyi reddeden boyutsal gölge.",
    baseKind: "dasher",
    hpMult: 1.05,
    dmgMult: 1.2,
    spdMult: 1.08,
    goldMult: 1.5,
    armorPct: 0.06,
    range: 0,
    colorHex: "#c084fc",
    silhouette: "crescent",
    realmId: "r6",
  },
];

export const V9_ELITES: readonly V9EnemyDef[] = [
  {
    id: "obsidian_crusher",
    name: "Obsidyen Kıran",
    role: "Ağır zırhlı mor kristal muhafızı; kırıldığında sarsıntı bırakır.",
    lore: "Obsidyen Harabeleri'nin mühürlü kapılarını koruyan ilk sınav.",
    baseKind: "tank",
    hpMult: 2.8,
    dmgMult: 1.65,
    spdMult: 0.88,
    goldMult: 3.2,
    armorPct: 0.3,
    range: 0,
    colorHex: "#9333ea",
    silhouette: "crystal",
    realmId: "r1",
    isElite: true,
  },
  {
    id: "blight_matriarch",
    name: "Çürüme Anası",
    role: "Etrafındaki sürüye sürekli yenilenme ve spor desteği sağlar.",
    lore: "Koruluğun köklerini tek bir nabızda zehirleyebilen kadim varlık.",
    baseKind: "shielder",
    hpMult: 2.9,
    dmgMult: 1.55,
    spdMult: 0.9,
    goldMult: 3.4,
    armorPct: 0.16,
    range: 0,
    colorHex: "#22c55e",
    silhouette: "crescent",
    realmId: "r2",
    isElite: true,
  },
  {
    id: "glacier_colossus",
    name: "Buzul Devi",
    role: "Yavaşlatma dirençli, kalın buz zırhıyla yürüyen dev.",
    lore: "Kuzeyin donmuş nöbetçisi; ateşe bile ağır karşılık verir.",
    baseKind: "tank",
    hpMult: 3.2,
    dmgMult: 1.75,
    spdMult: 0.82,
    goldMult: 3.6,
    armorPct: 0.36,
    range: 0,
    colorHex: "#38bdf8",
    silhouette: "hex",
    realmId: "r3",
    isElite: true,
  },
  {
    id: "magma_juggernaut",
    name: "Magma Yıkıcısı",
    role: "Yaklaştıkça aşırı ısınan, ölünce kor yavruları salan zırhlı dev.",
    lore: "Kül İmparatorluğu'nun fırınlarından fırlamış yürüyen yanardağ.",
    baseKind: "splitter",
    hpMult: 3.1,
    dmgMult: 1.9,
    spdMult: 0.92,
    goldMult: 3.8,
    armorPct: 0.24,
    range: 0,
    colorHex: "#f97316",
    silhouette: "diamond",
    realmId: "r4",
    isElite: true,
  },
  {
    id: "aether_automaton",
    name: "Eter Otomatonu",
    role: "Mermi engelleme ve enerji kalkanıyla korunan mekanik bekçi.",
    lore: "Kayıp Mekanik Şehir'in kalbinde hâlâ dönen kusursuz dişli.",
    baseKind: "shielder",
    hpMult: 3.25,
    dmgMult: 1.8,
    spdMult: 0.95,
    goldMult: 4.0,
    armorPct: 0.3,
    range: 0,
    colorHex: "#fbbf24",
    silhouette: "gear",
    realmId: "r5",
    isElite: true,
  },
  {
    id: "rift_archon",
    name: "Yarık Arkhonu",
    role: "Işınlanarak minyon çağıran boyutlararası büyücü.",
    lore: "Boşluk Tapınağı'nın duvarlarını bir perde gibi aralar.",
    baseKind: "ranged",
    hpMult: 3.1,
    dmgMult: 2.0,
    spdMult: 1.0,
    goldMult: 4.2,
    armorPct: 0.18,
    range: 200,
    colorHex: "#a855f7",
    silhouette: "eye",
    realmId: "r6",
    isElite: true,
  },
  {
    id: "seal_breaker",
    name: "Mühür Parçalayıcı",
    role: "Sunak enerjisini emip yüksek baskı kuran Son Mühür muhafızı.",
    lore: "Altı krallığın çatlaklarından sızan saf yıkım iradesi.",
    baseKind: "tank",
    hpMult: 3.6,
    dmgMult: 2.15,
    spdMult: 0.98,
    goldMult: 4.6,
    armorPct: 0.32,
    range: 0,
    colorHex: "#f43f5e",
    silhouette: "crown",
    realmId: "r7",
    isElite: true,
  },
];

export const V9_BOSSES: readonly V9BossDef[] = [
  {
    id: "rb_obsidian",
    name: "Malakor",
    title: "Obsidyen Bekçisi",
    realmId: "r1",
    lore: "İlk mühür taşlarının altında uyanan kristal muhafız. Zırhını kırana kadar her darbe yankılanır.",
    baseKind: "boss",
    hpMult: 1.15,
    dmgMult: 1.0,
    spdMult: 0.95,
    goldMult: 1.5,
    armorPct: 0.25,
    range: 140,
    baseCooldown: 5.0,
    enrageSec: 46,
    maxSummons: 4,
    colorHex: "#7c3aed",
    accentHex: "#c4b5fd",
    silhouette: "crystal",
    enterVfx: "boss_enter_obsidian",
    phaseVfx: "boss_phase_obsidian",
    deathVfx: "boss_death_obsidian",
    rewardCrystals: 28,
    rewardRelicId: "rel_obsidian_shard",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Kristal Mızrağı",
        telegraphSec: 1.9,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "volley_3",
        counterplay: "Telgraf parladığında Sunak Yankısı ile ağır atışı kes.",
        vfxKey: "vfx_obs_lance",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Yanılsama Aynası",
        telegraphSec: 1.8,
        cooldownMult: 0.86,
        attackMult: 1.15,
        speedMult: 1.06,
        pattern: "summon_decoy",
        counterplay: "Sahte gölgeleri alan hasarıyla temizleyip gerçek Malakor'a odaklan.",
        vfxKey: "vfx_obs_mirror",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Obsidyen Çöküşü",
        telegraphSec: 1.6,
        cooldownMult: 0.74,
        attackMult: 1.3,
        speedMult: 1.12,
        pattern: "armor_volley",
        counterplay: "Zırh yenilemesinde Zırh Delici ve Yıldırım Yankısı kullan.",
        vfxKey: "vfx_obs_collapse",
      },
    ],
  },
  {
    id: "rb_grove",
    name: "Sylvara",
    title: "Zehirli Kök Ana",
    realmId: "r2",
    lore: "Bir zamanlar kutsal bir orman koruyucusuydun; şimdi zehirli sporlarla tüm vadiyi nefessiz bırakıyor.",
    baseKind: "boss",
    hpMult: 1.25,
    dmgMult: 1.05,
    spdMult: 0.96,
    goldMult: 1.65,
    armorPct: 0.14,
    range: 145,
    baseCooldown: 4.8,
    enrageSec: 46,
    maxSummons: 7,
    colorHex: "#16a34a",
    accentHex: "#86efac",
    silhouette: "crescent",
    enterVfx: "boss_enter_grove",
    phaseVfx: "boss_phase_grove",
    deathVfx: "boss_death_grove",
    rewardCrystals: 34,
    rewardRelicId: "rel_emerald_sap",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Spor Yağmuru",
        telegraphSec: 1.9,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "summon_spore",
        counterplay: "Spor taşıyıcılarını Ana'dan uzakta patlat.",
        vfxKey: "vfx_grove_spore",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Kök Yenilenmesi",
        telegraphSec: 1.8,
        cooldownMult: 0.85,
        attackMult: 1.16,
        speedMult: 1.08,
        pattern: "heal_wave",
        counterplay: "Şifacı yardımcıları önce indirip iyileşmeyi kes.",
        vfxKey: "vfx_grove_regen",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Veba Baharı",
        telegraphSec: 1.6,
        cooldownMult: 0.74,
        attackMult: 1.32,
        speedMult: 1.14,
        pattern: "toxic_volley",
        counterplay: "Güneş sunağı yanmasıyla zırhsız çekirdeğini hızla erit.",
        vfxKey: "vfx_grove_bloom",
      },
    ],
  },
  {
    id: "rb_glacier",
    name: "Borealis",
    title: "Buzul Kralı",
    realmId: "r3",
    lore: "Kışın ta kendisi; yavaşlatmaları hiçe sayar, ateşin ve şokun önünde bile dimdik durur.",
    baseKind: "boss",
    hpMult: 1.38,
    dmgMult: 1.12,
    spdMult: 0.9,
    goldMult: 1.75,
    armorPct: 0.32,
    range: 138,
    baseCooldown: 5.2,
    enrageSec: 48,
    maxSummons: 5,
    colorHex: "#0284c7",
    accentHex: "#bae6fd",
    silhouette: "crown",
    enterVfx: "boss_enter_glacier",
    phaseVfx: "boss_phase_glacier",
    deathVfx: "boss_death_glacier",
    rewardCrystals: 40,
    rewardRelicId: "rel_permafrost_core",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Ayaz Kalkanı",
        telegraphSec: 2.0,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "armor_boost",
        counterplay: "Buz zırhını Zehir ve kritik vuruşlarla aşındır.",
        vfxKey: "vfx_glacier_shield",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Kutup Tipisi",
        telegraphSec: 1.8,
        cooldownMult: 0.85,
        attackMult: 1.18,
        speedMult: 1.08,
        pattern: "chill_tower",
        counterplay: "Kule yavaşlamadan önce Şok Dalgasını ateşle.",
        vfxKey: "vfx_glacier_storm",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Mutlak Sıfır",
        telegraphSec: 1.6,
        cooldownMult: 0.73,
        attackMult: 1.34,
        speedMult: 1.14,
        pattern: "volley_7",
        counterplay: "Telgraf anında Sunak Yankısı ile dondurma dalgasını boz.",
        vfxKey: "vfx_glacier_zero",
      },
    ],
  },
  {
    id: "rb_ash",
    name: "Ignivar",
    title: "Kül Ejderi",
    realmId: "r4",
    lore: "Yanardağ çatlaklarında büyümüş antik ejder. Nefesi arenayı korla doldurur.",
    baseKind: "boss",
    hpMult: 1.48,
    dmgMult: 1.2,
    spdMult: 1.0,
    goldMult: 1.85,
    armorPct: 0.2,
    range: 150,
    baseCooldown: 4.5,
    enrageSec: 46,
    maxSummons: 6,
    colorHex: "#ea580c",
    accentHex: "#fdba74",
    silhouette: "serpent",
    enterVfx: "boss_enter_ash",
    phaseVfx: "boss_phase_ash",
    deathVfx: "boss_death_ash",
    rewardCrystals: 46,
    rewardRelicId: "rel_ember_heart",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Magma Yelpazesi",
        telegraphSec: 1.9,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "volley_5",
        counterplay: "Alev salvosundan önce bariyer biriktir veya yankıyla kes.",
        vfxKey: "vfx_ash_fan",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Kül Doğumu",
        telegraphSec: 1.8,
        cooldownMult: 0.84,
        attackMult: 1.2,
        speedMult: 1.1,
        pattern: "summon_phoenix",
        counterplay: "Kül Doğuran yavrularını alan hasarıyla aynı anda söndür.",
        vfxKey: "vfx_ash_phoenix",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Kaldera Patlaması",
        telegraphSec: 1.5,
        cooldownMult: 0.72,
        attackMult: 1.38,
        speedMult: 1.16,
        pattern: "volley_7_heat",
        counterplay: "Taşkınlık ve Nihai yeteneği 3. aşama için sakla.",
        vfxKey: "vfx_ash_caldera",
      },
    ],
  },
  {
    id: "rb_clockwork",
    name: "Chronos-IX",
    title: "Kayıp Mimarın Çarkı",
    realmId: "r5",
    lore: "Zamanı dişlilere kilitleyen kusursuz savaş makinesi. Her aşırı yükte daha hızlı döner.",
    baseKind: "boss",
    hpMult: 1.6,
    dmgMult: 1.24,
    spdMult: 0.98,
    goldMult: 1.95,
    armorPct: 0.28,
    range: 148,
    baseCooldown: 4.6,
    enrageSec: 47,
    maxSummons: 6,
    colorHex: "#ca8a04",
    accentHex: "#fef08a",
    silhouette: "gear",
    enterVfx: "boss_enter_clockwork",
    phaseVfx: "boss_phase_clockwork",
    deathVfx: "boss_death_clockwork",
    rewardCrystals: 52,
    rewardRelicId: "rel_golden_cog",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Dron Dalgası",
        telegraphSec: 1.9,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "summon_drone",
        counterplay: "Mermi kıran ve hız totemi desteklerini erken yok et.",
        vfxKey: "vfx_clock_drones",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Pirinç Bariyer",
        telegraphSec: 1.8,
        cooldownMult: 0.84,
        attackMult: 1.18,
        speedMult: 1.08,
        pattern: "armor_volley",
        counterplay: "Zırh fazında yüksek atış hızı ve çoklu atışa geç.",
        vfxKey: "vfx_clock_barrier",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Aşırı Yük",
        telegraphSec: 1.5,
        cooldownMult: 0.7,
        attackMult: 1.38,
        speedMult: 1.18,
        pattern: "overdrive_volley",
        counterplay: "Ay sunağı zaman yavaşlatması çarkın hızını kırar.",
        vfxKey: "vfx_clock_overdrive",
      },
    ],
  },
  {
    id: "rb_void",
    name: "Xylaroth",
    title: "Boşluk Dokuyucusu",
    realmId: "r6",
    lore: "Uzayı katlayıp saldırı açılarını değiştiren kadim göz. Sessizliği en güçlü silahıdır.",
    baseKind: "boss",
    hpMult: 1.72,
    dmgMult: 1.3,
    spdMult: 1.04,
    goldMult: 2.1,
    armorPct: 0.18,
    range: 158,
    baseCooldown: 4.4,
    enrageSec: 48,
    maxSummons: 6,
    colorHex: "#7e22ce",
    accentHex: "#f0abfc",
    silhouette: "eye",
    enterVfx: "boss_enter_void",
    phaseVfx: "boss_phase_void",
    deathVfx: "boss_death_void",
    rewardCrystals: 60,
    rewardRelicId: "rel_void_lens",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Boyut Sıçrayışı",
        telegraphSec: 1.8,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "blink_shot",
        counterplay: "Işınlanma sonrası hızlıca yeniden tıkla ve odakla.",
        vfxKey: "vfx_void_blink",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Sessiz Mühür",
        telegraphSec: 1.9,
        cooldownMult: 0.84,
        attackMult: 1.2,
        speedMult: 1.1,
        pattern: "silence_pulse",
        counterplay: "Susturma öncesi Şok Dalgası ve Sunak bağını kullan.",
        vfxKey: "vfx_void_silence",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Yıldız Yutucu",
        telegraphSec: 1.5,
        cooldownMult: 0.72,
        attackMult: 1.4,
        speedMult: 1.18,
        pattern: "summon_void",
        counterplay: "Sunak sülüklerini temizleyip Üçlü Mühür ile baskıyı kır.",
        vfxKey: "vfx_void_devour",
      },
    ],
  },
  {
    id: "rb_final_seal",
    name: "Arkhon",
    title: "Son Mühür'ün Yiyicisi",
    realmId: "r7",
    lore: "Altı krallığın enerjisini tek bir kırık taçta birleştiren son tehdit. Gerçekliği üç kez büker.",
    baseKind: "boss",
    hpMult: 2.05,
    dmgMult: 1.42,
    spdMult: 1.05,
    goldMult: 2.5,
    armorPct: 0.25,
    range: 155,
    baseCooldown: 4.2,
    enrageSec: 58,
    maxSummons: 8,
    colorHex: "#be123c",
    accentHex: "#fde68a",
    silhouette: "crown",
    enterVfx: "boss_enter_final",
    phaseVfx: "boss_phase_final",
    deathVfx: "boss_death_final",
    rewardCrystals: 95,
    rewardRelicId: "rel_final_signet",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Kırık Taç Salvosu",
        telegraphSec: 2.0,
        cooldownMult: 1.0,
        attackMult: 1.0,
        speedMult: 1.0,
        pattern: "convergence_1",
        counterplay: "Obsidyen ve Buzul fazlarında zırhı hızlıca parçalayıp erken üstünlük kur.",
        vfxKey: "vfx_final_crown",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Çifte Krallık Dalgası",
        telegraphSec: 1.8,
        cooldownMult: 0.84,
        attackMult: 1.22,
        speedMult: 1.1,
        pattern: "convergence_2",
        counterplay: "Kül ve Mekanik çağrıları temizlerken Susturma telgrafını yankıyla kes.",
        vfxKey: "vfx_final_rift",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Son Gerçeklik Çöküşü",
        telegraphSec: 1.6,
        cooldownMult: 0.72,
        attackMult: 1.42,
        speedMult: 1.18,
        pattern: "convergence_3",
        counterplay: "Tüm füzyonlar, Nihai yetenek ve Taşkınlık'ı aynı anda açarak bitir.",
        vfxKey: "vfx_final_collapse",
      },
    ],
  },
  {
    id: "sb_eternal_architect",
    name: "Kadim Mimar",
    title: "Sonsuz Planın Efendisi",
    realmId: "r7",
    lore: "Yedi krallığı çizen ve mühürleri ilk kez döven gizli varlık. Yalnızca gerçek ustaların karşısına çıkar.",
    isSecret: true,
    baseKind: "boss",
    hpMult: 2.45,
    dmgMult: 1.55,
    spdMult: 1.08,
    goldMult: 3.2,
    armorPct: 0.3,
    range: 162,
    baseCooldown: 3.9,
    enrageSec: 65,
    maxSummons: 8,
    colorHex: "#f59e0b",
    accentHex: "#ffffff",
    silhouette: "hex",
    enterVfx: "boss_enter_architect",
    phaseVfx: "boss_phase_architect",
    deathVfx: "boss_death_architect",
    rewardCrystals: 140,
    rewardRelicId: "rel_architect_compass",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        skillName: "Altın Geometri",
        telegraphSec: 1.9,
        cooldownMult: 0.96,
        attackMult: 1.05,
        speedMult: 1.02,
        pattern: "architect_1",
        counterplay: "Kalkanlı dronları ve 5'li hassas atışı yüksek hareket kontrolüyle karşıla.",
        vfxKey: "vfx_arch_geo",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        skillName: "Kırılan Zaman Çizgisi",
        telegraphSec: 1.7,
        cooldownMult: 0.82,
        attackMult: 1.24,
        speedMult: 1.12,
        pattern: "architect_2",
        counterplay: "Sürekli ışınlanma ve susturma arasında Sunak Yankısı'nı hazır tut.",
        vfxKey: "vfx_arch_time",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        skillName: "Yeni Yaratılış",
        telegraphSec: 1.5,
        cooldownMult: 0.68,
        attackMult: 1.48,
        speedMult: 1.2,
        pattern: "architect_3",
        counterplay: "Tüm emanet sinerjileri ve Üçlü Mühür III+ ile mührü tamamla.",
        vfxKey: "vfx_arch_genesis",
      },
    ],
  },
];

const ENEMY_MAP = new Map<string, V9EnemyDef>();
for (const e of V9_ENEMIES) ENEMY_MAP.set(e.id, e);
const ELITE_MAP = new Map<string, V9EnemyDef>();
for (const e of V9_ELITES) ELITE_MAP.set(e.id, e);
const BOSS_MAP = new Map<string, V9BossDef>();
for (const b of V9_BOSSES) BOSS_MAP.set(b.id, b);

export function getV9Enemy(id: string): V9EnemyDef | undefined {
  return ENEMY_MAP.get(id);
}

export function getV9Elite(id: string): V9EnemyDef | undefined {
  return ELITE_MAP.get(id);
}

export function getV9Archetype(id: string): V9EnemyDef | undefined {
  return ENEMY_MAP.get(id) ?? ELITE_MAP.get(id);
}

export function getV9Boss(id: string): V9BossDef | undefined {
  return BOSS_MAP.get(id);
}
