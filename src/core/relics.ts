export const cards = [
  ["Keskin uç", "Hasar %25 artar.", "blade"],
  ["Hızlı kurma", "Atış hızı %22 artar.", "fast"],
  ["Kartal gözü", "Menzil 50 birim artar.", "range"],
  ["Şans taşı", "Kritik şansı 14 puan artar.", "crit"],
  ["Çelik kalp", "Azami can ve mevcut can %20 (+45) artar.", "shield"],
  ["Tüccar", "Her düşman 2 ek altın bırakır.", "coin"],
  ["Onarım", "Dalga sonunda 24 (+%10 azami can) yenile.", "tree"],
  ["Akıntı", "Şok dalgası 5 saniye erken dolar.", "pulse"],
  [
    "Hızlı ok",
    "Mermiler %60 hızlanır ve mesafeye göre +%25’e kadar ek hasar verir.",
    "multi",
  ],
  ["Mühimmat", "Tüm geçici yükseltmeler %18 ucuzlar.", "coin"],
  ["İnfaz", "Canı %30 altındaki düşmanlara %60 ek hasar.", "blade"],
  ["İlk kan", "Canı %85 üzerindeki düşmanlara %45 ek hasar.", "crit"],
  [
    "Kor",
    "Vuruşlar 2 sn boyunca her yarım saniye kule hasarının %15’ini yakar.",
    "pulse",
  ],
  ["Kırağı", "Vurulan düşman 2 saniye %40 yavaşlar.", "range"],
  ["Yıldırım", "Bir ek sekme kazan.", "bounce"],
  [
    "Zehir",
    "Vuruşlar 3 sn boyunca her yarım saniye azami canın %2’sini götürür.",
    "tree",
  ],
  ["Kan bağı", "Her öldürmede 2 (+%0,8 azami can) yenile.", "crystal"],
  [
    "Kalkan",
    "Şimdi ve her dalga başında 25 (+%12 azami can) bariyer al.",
    "shield",
  ],
  ["Acımasız", "Kritik çarpanı 2’den 3’e çıkar.", "crit"],
  ["Dev avcısı", "Tank ve boss’lara %50 ek hasar.", "blade"],
  ["Zırh delici", "Düşmanların doğal zırhını yok say.", "fast"],
  ["Yankı", "Her sekme %68 yerine %100 hasar verir.", "bounce"],
  ["Kasa", "Hemen 120 (+dalga × 18) altın kazan.", "coin"],
  ["Son direniş", "Can %50 altına inince atış hızı %65 artar.", "shield"],
  ["Çifte atış", "Her salvoda bir ek hedef vur.", "multi"],
  ["Zaman bükülmesi", "Tüm düşmanlar %25 daha yavaş ilerler.", "fast"],
  ["Kara delik", "Her 15 sn alanı vur ve düşmanları 2 sn dondur.", "pulse"],
  ["Anka", "Bir kez ölümcül darbede tam canla diril.", "tree"],
  ["Kıyamet", "Şok dalgası tüm alanı vurur ve hasarı ikiye katlanır.", "crit"],
  ["Üç diş", "İki ek sekme kazan.", "bounce"],
  [
    "Sunak Nabzı",
    "Sunak bağı 2 sn uzun sürer, bekleme süresi 3 sn kısalır.",
    "pulse",
  ],
  [
    "Yankı Odası",
    "Sunak yankısı %35 genişler ve %45 fazla hasar verir.",
    "bounce",
  ],
  [
    "Üçlü Ahenk",
    "Üçlü mühür 6 sn boyunca kule hasarını %35 artırır.",
    "crystal",
  ],
  [
    "Aşırı Kritik",
    "%100 üzeri kritik şansı süper kritik hasarına dönüşür.",
    "crit",
  ],
  [
    "Kıvılcım Halkası",
    "Şok dalgası vurduğu düşmanlara seçili element etkisini uygular.",
    "fast",
  ],
  [
    "Mühür Kırıcı",
    "Sunak yankısı boss yeteneğini keser ve bosslara %35 ek vurur.",
    "blade",
  ],
  ["Cam Topu", "Hasar %70 artar, ancak azami can %30 azalır.", "blade"],
  [
    "Kan Anlaşması",
    "Kritik çarpanı +1,5 artar, ancak dalga sonu iyileşme kapanır.",
    "crit",
  ],
  [
    "Altın Hırsı",
    "Düşmanlar %20 hızlanır, ancak %60 daha fazla altın bırakır.",
    "coin",
  ],
  [
    "Taşkınlık Çekirdeği",
    "Taşkınlık (Fever) %40 hızlı dolar ve 2 sn uzun sürer.",
    "pulse",
  ],
] as const;
export const combos: [number, number, string, string][] = [
  [13, 14, "Fırtına", "Yıldırım ve Kırağı vuruşları 0,55 sn dondurur."],
  [12, 15, "Simya", "Kor ve Zehir birlikte zırh öncesi %35 ek hasar verir."],
  [16, 17, "Kan zırhı", "Taşan iyileşme bariyer tavanına kadar bariyere dönüşür."],
  [
    18,
    21,
    "Kırılma",
    "Yankı ve Acımasız birlikte kritik şansına 15 puan ekler.",
  ],
  [30, 31, "Sonsuz Yankı", "Sunak yankısı şok dalgası süresini 3 sn kısaltır."],
  [30, 32, "Kutsal Üçgen", "Üçlü mühür tüm düşmanları 1,2 sn dondurur."],
  [
    10,
    33,
    "Mutlak İnfaz",
    "Canı %35 altındaki hedeflerde süper kritik hasarı %40 artar.",
  ],
  [
    7,
    34,
    "Fırtına Çekirdeği",
    "Şok dalgası her kullanımda 15 bariyer kazandırır.",
  ],
  [
    36,
    37,
    "Kıyamet Camı",
    "Süper kritik vuruşlar 90 birimdeki düşmanlara %30 alan hasarı sıçratır.",
  ],
  [
    38,
    39,
    "Altın Ateşi",
    "Taşkınlık sırasında her öldürme +3 altın ve +1 bariyer verir.",
  ],
];
export const bosses = [
  "Taş Muhafız",
  "Örümcek Kraliçe",
  "Ölü Kral",
  "Kadim Ejderha",
  "Boşluğun Gözü",
  "Karanlık Hükümdar",
  "Dişli Dev",
  "Ay Avcısı",
  "Buz Hanı",
  "Mühür Yiyen",
];
export const stats = () => ({
  damage: 0,
  taken: 0,
  shots: 0,
  crit: 0,
  pulses: 0,
  gold: 0,
  bosses: 0,
  record: 0,
  maxStreak: 0,
  fevers: 0,
  jackpots: 0,
  interest: 0,
  damageBy: {} as Record<string, number>,
});
export function cardTier(id: number): 0 | 1 | 2 {
  if (id === 30 || id === 38) return 0;
  if (id === 35 || id === 39) return 2;
  if ((id >= 31 && id <= 34) || id === 36 || id === 37) return 1;
  if (id < 12) return 0;
  if (id < 24) return 1;
  return 2;
}
export function elementCardHint(element: number, cardId: number): string {
  if (element === 0 && cardId === 12)
    return "Ateş uyumu: Yanma birikir ve +%35 güçlenir";
  if (element === 0 && cardId === 15)
    return "Ateş uyumu: Simya +%35 hasar verir";
  if (element === 1 && cardId === 13)
    return "Buz uyumu: Yavaşlatma %55 ve 3 sn olur";
  if (element === 1 && cardId === 14)
    return "Buz uyumu: Vuruşlar düşmanı dondurur";
  if (element === 2 && cardId === 21)
    return "Yıldırım uyumu: +1 sekme ve +%5 sekme hasarı";
  if (element === 3 && cardId === 15)
    return "Zehir uyumu: DoT birikir ve 4 sn sürer";
  if (element === 3 && cardId === 20)
    return "Zehir uyumu: +%20 zırh kırma hasarı";
  return "";
}
export function draft(
  held: Set<number>,
  rng: () => number,
  banned?: Set<number>,
  avoid?: readonly number[],
) {
  const all: number[] = [];
  const tiers: number[][] = [[], [], []];
  for (let i = 0; i < cards.length; i++) {
    if (!held.has(i) && !banned?.has(i)) {
      all.push(i);
      tiers[cardTier(i)].push(i);
    }
  }
  if (all.length <= 3) return all;
  const avoidSet = avoid && all.length >= 6 ? new Set(avoid) : undefined;
  const ids: number[] = [];
  while (ids.length < 3) {
    const roll = rng(),
      t = roll < 0.4 ? 0 : roll < 0.74 ? 1 : 2,
      tierPool = tiers[t].filter(
        (i) => !ids.includes(i) && (!avoidSet || !avoidSet.has(i)),
      ),
      fallbackTier = tiers[t].filter((i) => !ids.includes(i)),
      freshAll = all.filter(
        (i) => !ids.includes(i) && (!avoidSet || !avoidSet.has(i)),
      ),
      anyAll = all.filter((i) => !ids.includes(i)),
      pickFrom = tierPool.length
        ? tierPool
        : freshAll.length
          ? freshAll
          : fallbackTier.length
            ? fallbackTier
            : anyAll;
    if (!pickFrom.length) break;
    ids.push(pickFrom[Math.floor(rng() * pickFrom.length)]);
  }
  return ids;
}
