export const modes = [
  "Sefer",
  "Sonsuz",
  "Boss akını",
  "Günlük",
  "Çetin",
  "Serbest",
  "Kadim Krallıklar",
  "Haftalık Yarık",
];
export const modeHints = [
  "20 hızlı dalga ve 4 boss (6–8 dk)",
  "Sınır yok • 20. dalgadan sonra krallıklar saldırır, boss'ları mühür bırakır",
  "10 boss • Artan altın ödülü ve her bossta 1 kart",
  "12 dalga • Günlük sabit dizilim, ilk zafer +60 kristal",
  "20 dalga • Kalıcı bonus ve ekipman kapalı",
  "Sınırsız altın • İlerleme kaydedilmez",
  "Dünya haritasından oynanır",
  "Herkese aynı 30 dalga • Kendi hayaletinle yarış, kalıcı güçler kapalı",
];
export const elements = [
  [
    "Ateş",
    "Kor alevi",
    "Meteor",
    "Cehennem",
    "Dalga 1'den aktif: yanma ve 5. salvoda alan hasarı (kademeyle güçlenir)",
  ],
  [
    "Buz",
    "Ayaz",
    "Buzul",
    "Mutlak sıfır",
    "Dalga 1'den aktif: yavaşlatma ve dönemsel dondurma (kademeyle güçlenir)",
  ],
  [
    "Yıldırım",
    "Kıvılcım",
    "Şimşek",
    "Fırtına",
    "Dalga 1'den aktif: ek sekme ve zincirleme hasar (kademeyle güçlenir)",
  ],
  [
    "Zehir",
    "Diken",
    "Veba",
    "Çürüme",
    "Dalga 1'den aktif: süreli zehir ve zırh aşındırma (kademeyle güçlenir)",
  ],
  [
    "Karanlık",
    "Gölge",
    "Tutulma",
    "Boşluk",
    "Dalga 1'den aktif: can emme ve zayıf hedeflere infaz (kademeyle güçlenir)",
  ],
  [
    "Işık",
    "Şafak",
    "Hale",
    "Güneş",
    "Dalga 1'den aktif: kritik şansı ve dalga başı bariyer (kademeyle güçlenir)",
  ],
];
export const hues = [
  0xff7234, 0x85e6ff, 0xffd755, 0x7cdf78, 0xb28bfe, 0xffefb6,
];
export const slots = ["Silah", "Zırh", "Kristal", "Rün", "Tılsım"];
export const traits = ["Hasar", "Can", "Atış hızı", "Altın", "Kritik şansı"];
export const grades = [
  "Sıradan",
  "Gelişmiş",
  "Nadir",
  "Destansı",
  "Efsanevi",
  "Mitik",
];
export const gearValue = (slot: number, tier: number) =>
  tier < 0 ? 0 : [0.06, 0.1, 0.04, 0.06, 0.02][slot] * (tier + 1);
export const paths = [
  [0, 3, 4, 5, 6, 7, 8],
  [1, 9, 10, 11, 12, 13, 14],
  [2, 15, 16, 17, 18, 19, 20],
];
export const metaIcons: string[] = [
  "blade",
  "shield",
  "coin",
  "fast",
  "range",
  "crit",
  "range",
  "pulse",
  "blade",
  "shield",
  "tree",
  "shield",
  "crystal",
  "crown",
  "pulse",
  "crystal",
  "coin",
  "coin",
  "crown",
  "coin",
  "arrow",
];
export const effects = [
  "hasar",
  "can",
  "altın",
  "atış hızı",
  "kritik şansı",
  "kritik çarpanı",
  "menzil",
  "element hasarı",
  "boss hasarı",
  "hasar azaltma",
  "dalga iyileşmesi",
  "bariyer",
  "öldürme başına can",
  "ölümden dönüş şansı",
  "sn bekleme indirimi",
  "kristal",
  "ilk altın",
  "indirim",
  "üst kalite ihtimali",
  "dalga altını",
  "kart yenileme",
];
export const targets = ["En yakın", "En güçlü", "En zayıf", "Boss önceliği"];
export const gearBag = () => slots.map(() => grades.map(() => 0));
export const dailySeed = () =>
  Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
export const medalDefs = [
  { id: "first", name: "İlk savunma", target: 1, reward: 15, stat: "kills" },
  { id: "slayer", name: "Sürü avcısı", target: 1000, reward: 60, stat: "kills" },
  { id: "master", name: "Mühür ustası", target: 20, reward: 120, stat: "best" },
  { id: "endless", name: "Sonsuz yol", target: 35, reward: 100, stat: "rec1" },
  { id: "bossrush", name: "Taht avcısı", target: 10, reward: 100, stat: "rec2" },
  { id: "daily", name: "Günlük zafer", target: 1, reward: 40, stat: "daily" },
  { id: "hardcore", name: "Çetin sınav", target: 15, reward: 120, stat: "rec4" },
  { id: "geared", name: "Tam teçhizat", target: 5, reward: 50, stat: "geared" },
] as const;
export const gearPerks = [
  { name: "Mühür Odağı", desc: "Sunak ve yankı hasarı +%15 artar" },
  { name: "Demir İrade", desc: "Azami bariyer +%15, alınan hasar %8 azalır" },
  { name: "Hazine Avcısı", desc: "Düşman altını +%12 artar, +1 kart yenileme" },
] as const;
export type WaveModId = "" | "haste" | "armored" | "surge" | "storm" | "golden";
export const waveModifiers: Record<
  Exclude<WaveModId, "">,
  { id: Exclude<WaveModId, "">; name: string; desc: string }
> = {
  haste: {
    id: "haste",
    name: "Hız Fırtınası",
    desc: "Düşman hızı +%22 · Altın +%20",
  },
  armored: {
    id: "armored",
    name: "Zırhlı Akın",
    desc: "Düşmanlara %15 zırh · Altın +%25",
  },
  surge: {
    id: "surge",
    name: "Sürü Taşkını",
    desc: "+%25 düşman, -%15 can · +2 kristal",
  },
  storm: {
    id: "storm",
    name: "Mühür Fırtınası",
    desc: "Sunak ve Şok beklemesi %30 kısa · Düşman canı +%12",
  },
  golden: {
    id: "golden",
    name: "Hazine Akını",
    desc: "Altın +%40 · Düşman saldırısı +%15",
  },
};
export const heatLevels = [
  { level: 0, name: "Standart", desc: "Temel zorluk" },
  {
    level: 1,
    name: "Mühür I",
    desc: "+%40 can · +%12 hız · +%20 hasar · +%25 kristal",
  },
  {
    level: 2,
    name: "Mühür II",
    desc: "+%95 can · +%22 hız · +%45 hasar · Dalga 3'ten düzenleyici · +%50 kristal",
  },
  {
    level: 3,
    name: "Mühür III",
    desc: "+%170 can · +%32 hız · +%80 hasar · %15 erken zırh · Boss -%25 cd · +%75 kristal",
  },
  {
    level: 4,
    name: "Mühür IV",
    desc: "+%280 can · +%42 hız · +%125 hasar · Faiz yarılanır · Yükseltme +%20 · +%100 kristal",
  },
  {
    level: 5,
    name: "Mühür V",
    desc: "+%420 can · +%52 hız · +%185 hasar · +%25 sürü · Güçlü Final Boss · +%125 kristal",
  },
] as const;
export function themeUnlockInfo(
  id: string,
  fallbackRule: string[],
  save: { best: number; records: number[]; daily: number; owned: string[] },
): { unlocked: boolean; requirementText: string; crystalCost: number } {
  if (id === "obsidian_arcane" || id === "neon_core")
    return { unlocked: true, requirementText: "", crystalCost: 0 };
  const owned = save.owned.includes(id);
  const rules: Record<string, [boolean, string, number]> = {
    ancient_ink: [save.best >= 8, "8. dalga", 250],
    ember: [save.best >= 14, "14. dalga", 500],
    winter: [save.best >= 20, "20. dalga", 750],
    moon: [save.daily > 0, "Günlük zafer", 650],
    grove: [(save.records[2] || 0) >= 5, "Boss akını 5", 750],
    brass: [(save.records[4] || 0) >= 15, "Çetin 15. dalga", 850],
    cosmos: [(save.records[1] || 0) >= 35, "Sonsuz 35. dalga", 950],
  };
  if (rules[id]) {
    const [ok, requirementText, crystalCost] = rules[id];
    return { unlocked: owned || ok, requirementText, crystalCost };
  }
  if (fallbackRule.includes("free"))
    return { unlocked: true, requirementText: "", crystalCost: 0 };
  const waveToken = fallbackRule.find((r) => r.startsWith("wave:"));
  const crystalToken = fallbackRule.find((r) => r.startsWith("crystal:"));
  const waveReq = waveToken ? Number(waveToken.slice(5)) || 0 : 0;
  const crystalCost = crystalToken ? Number(crystalToken.slice(8)) || 0 : 0;
  const requirements: string[] = [];
  if (waveReq > 0) requirements.push(`${waveReq}. dalga`);
  if (!waveReq && crystalCost > 0) requirements.push(`${crystalCost} kristal`);
  return {
    unlocked: owned || (waveReq > 0 && save.best >= waveReq),
    requirementText: requirements.join(" / "),
    crystalCost,
  };
}
