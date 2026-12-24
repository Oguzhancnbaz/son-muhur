export type RealmId = "r1" | "r2" | "r3" | "r4" | "r5" | "r6" | "r7";

export type BiomeKey =
  | "obsidian"
  | "grove"
  | "glacier"
  | "ash"
  | "clockwork"
  | "void"
  | "final_seal";

export type LandmarkKind =
  | "volcano"
  | "torch"
  | "cloud"
  | "river"
  | "crystal"
  | "gear"
  | "portal"
  | "ruin"
  | "tree"
  | "spire";

export type MasteryStatKind = "dmg" | "hp" | "gold" | "crystal" | "barrier";

export type MasteryRequirementType =
  | "discover"
  | "clear_3"
  | "defeat_elite"
  | "defeat_boss"
  | "all_stars";

export interface RealmPalette {
  bg: string;
  ground: string;
  accent: string;
  glow: string;
  hazard: string;
  fog: string;
  path: string;
}

export interface RealmMapRegion {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface RealmLandmark {
  kind: LandmarkKind;
  x: number;
  y: number;
  scale: number;
  label?: string;
}

export interface RealmMasteryLevel {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  requirementType: MasteryRequirementType;
  requirementText: string;
  stat: MasteryStatKind;
  bonusValue: number;
  bonusText: string;
  crystalReward: number;
}

export interface RealmChestReward {
  crystals: number;
  relicId: string;
  title: string;
}

export interface RealmDef {
  id: RealmId;
  index: number;
  name: string;
  subtitle: string;
  lore: string;
  biomeKey: BiomeKey;
  recommendedThemeId: string;
  palette: RealmPalette;
  mapRegion: RealmMapRegion;
  landmarks: readonly RealmLandmark[];
  bossId: string;
  eliteGuardianId: string;
  secretStageIds: readonly [string, string];
  masteryLevels: readonly [
    RealmMasteryLevel,
    RealmMasteryLevel,
    RealmMasteryLevel,
    RealmMasteryLevel,
    RealmMasteryLevel,
  ];
  chestReward: RealmChestReward;
}

export const REALM_IDS: readonly RealmId[] = [
  "r1",
  "r2",
  "r3",
  "r4",
  "r5",
  "r6",
  "r7",
];

export const REALMS: readonly RealmDef[] = [
  {
    id: "r1",
    index: 0,
    name: "Obsidyen Harabeleri",
    subtitle: "İlk Mühür'ün Kırıldığı Kadim Sınır",
    lore: "Yüzyıllar önce mühür taşı ilk kez burada çatladı. Mor kristal damarlarıyla örülü yıkık kuleler, uyanan gölgelerin dünyaya sızdığı eşik oldu.",
    biomeKey: "obsidian",
    recommendedThemeId: "obsidian_arcane",
    palette: {
      bg: "#0e0b18",
      ground: "#1a152b",
      accent: "#a86bff",
      glow: "#d59eff",
      hazard: "#7e22ce",
      fog: "#25193f",
      path: "#493769",
    },
    mapRegion: { cx: 290, cy: 860, rx: 225, ry: 215 },
    landmarks: [
      { kind: "ruin", x: 145, y: 970, scale: 1.05, label: "Eski Gözcü Kapısı" },
      { kind: "crystal", x: 245, y: 815, scale: 1.15, label: "Mor Damar Yarığı" },
      { kind: "torch", x: 345, y: 925, scale: 0.9 },
      { kind: "spire", x: 435, y: 745, scale: 1.2, label: "Kırık Obelisk" },
      { kind: "ruin", x: 190, y: 710, scale: 0.85 },
    ],
    bossId: "rb_obsidian",
    eliteGuardianId: "obsidian_crusher",
    secretStageIds: ["r1_x01", "r1_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Harabe Kâşifi",
        requirementType: "discover",
        requirementText: "Obsidyen Harabeleri'ni keşfet",
        stat: "gold",
        bonusValue: 0.01,
        bonusText: "+%1 Altın",
        crystalReward: 20,
      },
      {
        level: 2,
        title: "Eşik Savunucusu",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "hp",
        bonusValue: 0.01,
        bonusText: "+%1 Azami Can",
        crystalReward: 35,
      },
      {
        level: 3,
        title: "Kırıcı Avcısı",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Obsidyen Ezen'i yen",
        stat: "dmg",
        bonusValue: 0.01,
        bonusText: "+%1 Hasar",
        crystalReward: 55,
      },
      {
        level: 4,
        title: "İlk Mühür Bekçisi",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "barrier",
        bonusValue: 0.015,
        bonusText: "+%1,5 Bariyer",
        crystalReward: 85,
      },
      {
        level: 5,
        title: "Obsidyen Üstadı",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 140,
      },
    ],
    chestReward: {
      crystals: 120,
      relicId: "obsidian_prism",
      title: "Obsidyen Harabe Sandığı",
    },
  },
  {
    id: "r2",
    index: 1,
    name: "Zehirli Koruluk",
    subtitle: "Köklerin Altında Soluyan Veba",
    lore: "Bir zamanlar kutsal şifa ormanı olan koruluk, toprağa sızan karanlık özle dönüştü. Dev kökler ve yeşil spor bulutları, yaralı düşmanları bile yeniden ayağa kaldırır.",
    biomeKey: "grove",
    recommendedThemeId: "grove",
    palette: {
      bg: "#091510",
      ground: "#12261c",
      accent: "#4ade80",
      glow: "#86efac",
      hazard: "#16a34a",
      fog: "#153827",
      path: "#31543f",
    },
    mapRegion: { cx: 345, cy: 335, rx: 230, ry: 205 },
    landmarks: [
      { kind: "tree", x: 180, y: 420, scale: 1.25, label: "Kadim Kök Kemeri" },
      { kind: "river", x: 295, y: 315, scale: 1.15, label: "Zehirli Dere" },
      { kind: "tree", x: 420, y: 215, scale: 1.1 },
      { kind: "cloud", x: 475, y: 365, scale: 0.95, label: "Spor Bataklığı" },
      { kind: "ruin", x: 240, y: 205, scale: 0.9 },
    ],
    bossId: "rb_grove",
    eliteGuardianId: "blight_matriarch",
    secretStageIds: ["r2_x01", "r2_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Koruluk İzci",
        requirementType: "discover",
        requirementText: "Zehirli Koruluk'u keşfet",
        stat: "hp",
        bonusValue: 0.01,
        bonusText: "+%1 Azami Can",
        crystalReward: 25,
      },
      {
        level: 2,
        title: "Spor Temizleyici",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "gold",
        bonusValue: 0.01,
        bonusText: "+%1 Altın",
        crystalReward: 40,
      },
      {
        level: 3,
        title: "Ana Kök Kıran",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Veba Ana'yı yen",
        stat: "dmg",
        bonusValue: 0.015,
        bonusText: "+%1,5 Hasar",
        crystalReward: 65,
      },
      {
        level: 4,
        title: "Veba Söndüren",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "hp",
        bonusValue: 0.015,
        bonusText: "+%1,5 Azami Can",
        crystalReward: 100,
      },
      {
        level: 5,
        title: "Koruluk Hâkimi",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 160,
      },
    ],
    chestReward: {
      crystals: 150,
      relicId: "emerald_root",
      title: "Zehirli Koruluk Sandığı",
    },
  },
  {
    id: "r3",
    index: 2,
    name: "Buzul Kalesi",
    subtitle: "Sonsuz Ayazın Kırılmaz Hisarı",
    lore: "Kuzey zirvelerine oyulmuş donmuş burçlarda zaman bile yavaşlar. Buz zırhıyla yürüyen muhafızlar yavaşlatma büyülerine direnir ve kuleyi tipinin içine hapseder.",
    biomeKey: "glacier",
    recommendedThemeId: "winter",
    palette: {
      bg: "#091522",
      ground: "#12273c",
      accent: "#67e8f9",
      glow: "#a5f3fc",
      hazard: "#0284c7",
      fog: "#1a3b58",
      path: "#3d6b8e",
    },
    mapRegion: { cx: 880, cy: 235, rx: 245, ry: 180 },
    landmarks: [
      { kind: "crystal", x: 705, y: 270, scale: 1.15, label: "Ayaz Geçidi" },
      { kind: "cloud", x: 855, y: 145, scale: 1.2, label: "Kuzey Tipisi" },
      { kind: "spire", x: 985, y: 205, scale: 1.25, label: "Buzul Burcu" },
      { kind: "river", x: 810, y: 335, scale: 1.0, label: "Donmuş Yarık" },
      { kind: "crystal", x: 1075, y: 275, scale: 0.95 },
    ],
    bossId: "rb_glacier",
    eliteGuardianId: "glacier_colossus",
    secretStageIds: ["r3_x01", "r3_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Ayaz Yolcusu",
        requirementType: "discover",
        requirementText: "Buzul Kalesi'ni keşfet",
        stat: "barrier",
        bonusValue: 0.01,
        bonusText: "+%1 Bariyer",
        crystalReward: 30,
      },
      {
        level: 2,
        title: "Kırağı Yaran",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "dmg",
        bonusValue: 0.01,
        bonusText: "+%1 Hasar",
        crystalReward: 50,
      },
      {
        level: 3,
        title: "Dev Buzkıran",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Buzul Devi'ni yen",
        stat: "barrier",
        bonusValue: 0.015,
        bonusText: "+%1,5 Bariyer",
        crystalReward: 75,
      },
      {
        level: 4,
        title: "Kale Fatihi",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "dmg",
        bonusValue: 0.015,
        bonusText: "+%1,5 Hasar",
        crystalReward: 120,
      },
      {
        level: 5,
        title: "Mutlak Sıfır Üstadı",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 185,
      },
    ],
    chestReward: {
      crystals: 180,
      relicId: "frost_aegis",
      title: "Buzul Kalesi Sandığı",
    },
  },
  {
    id: "r4",
    index: 3,
    name: "Kül İmparatorluğu",
    subtitle: "Lav Yarıklarının Alevli Tahtı",
    lore: "Çökmüş ateş krallığının külleri hâlâ sönmedi. Yükselen ısı dalgaları ve ölümünde patlayan kor varlıklar, savunmanın tek bir an bile gevşemesine izin vermez.",
    biomeKey: "ash",
    recommendedThemeId: "ember",
    palette: {
      bg: "#1b0d09",
      ground: "#2f1710",
      accent: "#fb923c",
      glow: "#fdba74",
      hazard: "#dc2626",
      fog: "#431a10",
      path: "#6e3320",
    },
    mapRegion: { cx: 1465, cy: 255, rx: 245, ry: 185 },
    landmarks: [
      { kind: "volcano", x: 1365, y: 175, scale: 1.3, label: "Kül Dağı" },
      { kind: "torch", x: 1295, y: 315, scale: 1.0 },
      { kind: "river", x: 1495, y: 325, scale: 1.1, label: "Lav Nehri" },
      { kind: "volcano", x: 1625, y: 205, scale: 1.15, label: "Kor Çukuru" },
      { kind: "ruin", x: 1585, y: 355, scale: 0.95 },
    ],
    bossId: "rb_ash",
    eliteGuardianId: "magma_juggernaut",
    secretStageIds: ["r4_x01", "r4_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Kül Yürüyücüsü",
        requirementType: "discover",
        requirementText: "Kül İmparatorluğu'nu keşfet",
        stat: "dmg",
        bonusValue: 0.01,
        bonusText: "+%1 Hasar",
        crystalReward: 35,
      },
      {
        level: 2,
        title: "Kor Söndüren",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "gold",
        bonusValue: 0.015,
        bonusText: "+%1,5 Altın",
        crystalReward: 55,
      },
      {
        level: 3,
        title: "Magma Yıkan",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Magma Ezicisi'ni yen",
        stat: "hp",
        bonusValue: 0.015,
        bonusText: "+%1,5 Azami Can",
        crystalReward: 85,
      },
      {
        level: 4,
        title: "İmparatorluk Kıran",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "dmg",
        bonusValue: 0.02,
        bonusText: "+%2 Hasar",
        crystalReward: 140,
      },
      {
        level: 5,
        title: "Kül ve Alev Üstadı",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 210,
      },
    ],
    chestReward: {
      crystals: 210,
      relicId: "ember_core",
      title: "Kül İmparatorluğu Sandığı",
    },
  },
  {
    id: "r5",
    index: 4,
    name: "Kayıp Mekanik Şehir",
    subtitle: "Durmayan Çarkların Pirinç Labirenti",
    lore: "Kadim mühendislerin inşa ettiği altın şehir, efendileri yok olduktan sonra bile kendi kendine işlemeyi sürdürdü. Enerji kalkanlı otomatlar ve aşırı yüklenen devreler her dalgada tempo değiştirir.",
    biomeKey: "clockwork",
    recommendedThemeId: "brass",
    palette: {
      bg: "#17120a",
      ground: "#282013",
      accent: "#facc15",
      glow: "#fde047",
      hazard: "#d97706",
      fog: "#3a2c16",
      path: "#6b542b",
    },
    mapRegion: { cx: 1875, cy: 600, rx: 215, ry: 225 },
    landmarks: [
      { kind: "gear", x: 1755, y: 470, scale: 1.25, label: "Büyük Saat Çarkı" },
      { kind: "spire", x: 1965, y: 485, scale: 1.1, label: "Eter İletkeni" },
      { kind: "gear", x: 1920, y: 695, scale: 1.2, label: "Pirinç Dökümhane" },
      { kind: "torch", x: 1765, y: 715, scale: 0.9 },
      { kind: "gear", x: 2025, y: 600, scale: 0.95 },
    ],
    bossId: "rb_clockwork",
    eliteGuardianId: "aether_automaton",
    secretStageIds: ["r5_x01", "r5_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Çark Kâşifi",
        requirementType: "discover",
        requirementText: "Kayıp Mekanik Şehir'i keşfet",
        stat: "gold",
        bonusValue: 0.015,
        bonusText: "+%1,5 Altın",
        crystalReward: 40,
      },
      {
        level: 2,
        title: "Devre Bozucu",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "barrier",
        bonusValue: 0.015,
        bonusText: "+%1,5 Bariyer",
        crystalReward: 65,
      },
      {
        level: 3,
        title: "Otomat Sökücü",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Eter Otomatı'nı yen",
        stat: "dmg",
        bonusValue: 0.015,
        bonusText: "+%1,5 Hasar",
        crystalReward: 100,
      },
      {
        level: 4,
        title: "Baş Mühendis Avcısı",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "gold",
        bonusValue: 0.02,
        bonusText: "+%2 Altın",
        crystalReward: 165,
      },
      {
        level: 5,
        title: "Zaman Çarkı Üstadı",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 240,
      },
    ],
    chestReward: {
      crystals: 240,
      relicId: "chronos_gear",
      title: "Mekanik Şehir Sandığı",
    },
  },
  {
    id: "r6",
    index: 5,
    name: "Boşluk Tapınağı",
    subtitle: "Yıldızların Arasındaki Kırık Eşik",
    lore: "Gerçekliğin ince kabuğunun yırtıldığı bu kozmik mabette yön kavramı bükülür. Portallardan süzülen ve aniden yan açılara ışınlanan varlıklar savunmanın tüm kör noktalarını sınar.",
    biomeKey: "void",
    recommendedThemeId: "cosmos",
    palette: {
      bg: "#09081a",
      ground: "#151233",
      accent: "#c084fc",
      glow: "#e879f9",
      hazard: "#9333ea",
      fog: "#24194d",
      path: "#49377e",
    },
    mapRegion: { cx: 1510, cy: 955, rx: 245, ry: 175 },
    landmarks: [
      { kind: "portal", x: 1675, y: 895, scale: 1.25, label: "Kuzey Yarığı" },
      { kind: "spire", x: 1515, y: 845, scale: 1.15, label: "Yıldız Sütunu" },
      { kind: "portal", x: 1360, y: 970, scale: 1.2, label: "Boşluk Aynası" },
      { kind: "crystal", x: 1615, y: 1045, scale: 0.95 },
      { kind: "cloud", x: 1435, y: 1065, scale: 1.05 },
    ],
    bossId: "rb_void",
    eliteGuardianId: "rift_archon",
    secretStageIds: ["r6_x01", "r6_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Yarık Gözcüsü",
        requirementType: "discover",
        requirementText: "Boşluk Tapınağı'nı keşfet",
        stat: "crystal",
        bonusValue: 0.015,
        bonusText: "+%1,5 Kristal",
        crystalReward: 45,
      },
      {
        level: 2,
        title: "Boyut Sabitleyici",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "dmg",
        bonusValue: 0.015,
        bonusText: "+%1,5 Hasar",
        crystalReward: 75,
      },
      {
        level: 3,
        title: "Yarık Hükümdarı Avcısı",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Yarık Arkonu'nu yen",
        stat: "barrier",
        bonusValue: 0.02,
        bonusText: "+%2 Bariyer",
        crystalReward: 115,
      },
      {
        level: 4,
        title: "Boşluk Susturucu",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Krallık Boss'unu yen",
        stat: "hp",
        bonusValue: 0.02,
        bonusText: "+%2 Azami Can",
        crystalReward: 190,
      },
      {
        level: 5,
        title: "Kozmik Mühür Üstadı",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 270,
      },
    ],
    chestReward: {
      crystals: 280,
      relicId: "void_lens",
      title: "Boşluk Tapınağı Sandığı",
    },
  },
  {
    id: "r7",
    index: 6,
    name: "Son Mühür",
    subtitle: "Altı Krallığın Yakınsadığı Kalp",
    lore: "Obsidyen, koruluk, buzul, kül, çark ve boşluk burada tek bir gerçeklik kırılmasında birleşir. Son Mühür'ün Yiyicisi uyanırken, tüm seferin kaderi bu son mabette yazılır.",
    biomeKey: "final_seal",
    recommendedThemeId: "moon",
    palette: {
      bg: "#0d0a16",
      ground: "#1d162e",
      accent: "#f5c56b",
      glow: "#fef08a",
      hazard: "#e11d48",
      fog: "#2e1f47",
      path: "#6e5332",
    },
    mapRegion: { cx: 940, cy: 690, rx: 255, ry: 205 },
    landmarks: [
      { kind: "portal", x: 765, y: 720, scale: 1.15, label: "Altı Eşik Kapısı" },
      { kind: "spire", x: 940, y: 565, scale: 1.35, label: "Kadim Mühür Kulesi" },
      { kind: "crystal", x: 1110, y: 695, scale: 1.2, label: "Yakınsama Çekirdeği" },
      { kind: "torch", x: 860, y: 825, scale: 1.05 },
      { kind: "portal", x: 1025, y: 815, scale: 1.1 },
    ],
    bossId: "rb_final_seal",
    eliteGuardianId: "seal_breaker",
    secretStageIds: ["r7_x01", "r7_x02"],
    masteryLevels: [
      {
        level: 1,
        title: "Son Eşik Tanığı",
        requirementType: "discover",
        requirementText: "Son Mühür diyarını keşfet",
        stat: "dmg",
        bonusValue: 0.015,
        bonusText: "+%1,5 Hasar",
        crystalReward: 60,
      },
      {
        level: 2,
        title: "Yakınsama Muhafızı",
        requirementType: "clear_3",
        requirementText: "İlk 3 bölümü tamamla",
        stat: "hp",
        bonusValue: 0.02,
        bonusText: "+%2 Azami Can",
        crystalReward: 95,
      },
      {
        level: 3,
        title: "Mühür Kıran Avcısı",
        requirementType: "defeat_elite",
        requirementText: "5. bölümdeki Mühür Kıran'ı yen",
        stat: "barrier",
        bonusValue: 0.02,
        bonusText: "+%2 Bariyer",
        crystalReward: 140,
      },
      {
        level: 4,
        title: "Son Mühür'ün Kurtarıcısı",
        requirementType: "defeat_boss",
        requirementText: "10. bölümdeki Arkhon'u yen",
        stat: "dmg",
        bonusValue: 0.02,
        bonusText: "+%2 Hasar",
        crystalReward: 250,
      },
      {
        level: 5,
        title: "Kadim Krallıklar Efsanesi",
        requirementType: "all_stars",
        requirementText: "Bu krallıktaki 30 ana yıldızın tümünü kazan",
        stat: "crystal",
        bonusValue: 0.02,
        bonusText: "+%2 Kristal",
        crystalReward: 350,
      },
    ],
    chestReward: {
      crystals: 360,
      relicId: "final_seal_crown",
      title: "Son Mühür Kraliyet Sandığı",
    },
  },
];

const REALM_BY_ID: Record<string, RealmDef> = Object.fromEntries(
  REALMS.map((r) => [r.id, r]),
);

export function getRealm(id: string): RealmDef | undefined {
  return REALM_BY_ID[id];
}
