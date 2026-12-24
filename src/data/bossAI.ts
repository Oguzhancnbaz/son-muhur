export interface BossPhaseDef {
  phase: 1 | 2 | 3;
  hpThreshold: number;
  cooldownMult: number;
  attackMult: number;
  speedMult: number;
  skillName: string;
  telegraphSec: number;
  counterplayHint: string;
}

export interface BossAIDef {
  index: number;
  name: string;
  baseCooldown: number;
  enrageSec: number;
  maxSummons: number;
  phases: [BossPhaseDef, BossPhaseDef, BossPhaseDef];
  counterplaySummary: string;
}

export const BOSS_AI: readonly BossAIDef[] = [
  {
    index: 0,
    name: "Taş Muhafız",
    baseCooldown: 5.0,
    enrageSec: 45,
    maxSummons: 4,
    counterplaySummary:
      "Ağır kaya atışlarını Sunak Yankısı ile kes; zırh kırılınca savunmasız kalır.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Kaya Mızrağı",
        telegraphSec: 1.8,
        counterplayHint: "Telgraf parladığında Şok Dalgası ile zırhı çatlat.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.85,
        attackMult: 1.15,
        speedMult: 1.05,
        skillName: "Sismik Çöküş",
        telegraphSec: 1.7,
        counterplayHint: "Bariyer hazırlayıp çift kaya salvosunu yankıyla kes.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.72,
        attackMult: 1.3,
        speedMult: 1.12,
        skillName: "Granit Öfkesi",
        telegraphSec: 1.6,
        counterplayHint: "Kısa telgraf öncesi hızla infaz hasarına odaklan.",
      },
    ],
  },
  {
    index: 1,
    name: "Örümcek Kraliçe",
    baseCooldown: 4.2,
    enrageSec: 42,
    maxSummons: 8,
    counterplaySummary:
      "Yavru sürüsü sınırda tutulur; zincirleme ve alan hasarıyla yumurtlamayı temizle.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Yavru Çağrısı",
        telegraphSec: 1.9,
        counterplayHint: "Yavruları Taşkınlık barını doldurmak için kullan.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.88,
        attackMult: 1.12,
        speedMult: 1.1,
        skillName: "Ağ Püskürtme",
        telegraphSec: 1.7,
        counterplayHint: "Sunak bağını çağrı anında açıp yavruları tek seferde sil.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.76,
        attackMult: 1.24,
        speedMult: 1.18,
        skillName: "Kraliçe Sürüsü",
        telegraphSec: 1.5,
        counterplayHint: "Şok Dalgasını en yoğun yavru anına sakla.",
      },
    ],
  },
  {
    index: 2,
    name: "Ölü Kral",
    baseCooldown: 5.5,
    enrageSec: 48,
    maxSummons: 6,
    counterplaySummary:
      "Mezar çağrıları zayıftır ancak birikirse kuleyi boğar; çağrı telgrafını kes.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Mezar Uyanışı",
        telegraphSec: 2.0,
        counterplayHint: "İlk mezar dalgasını yüksek menzille erken erit.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.84,
        attackMult: 1.16,
        speedMult: 1.06,
        skillName: "Kralın Laneti",
        telegraphSec: 1.8,
        counterplayHint: "Lanetten önce Ay/Buz yavaşlatmasıyla baskıyı düşür.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.72,
        attackMult: 1.32,
        speedMult: 1.14,
        skillName: "Kemik Tahtı",
        telegraphSec: 1.6,
        counterplayHint: "Boss'a tıklayıp odakla; çağrılar yerine doğrudan Kral'ı bitir.",
      },
    ],
  },
  {
    index: 3,
    name: "Kadim Ejderha",
    baseCooldown: 4.0,
    enrageSec: 45,
    maxSummons: 4,
    counterplaySummary:
      "Yelpaze alev salvosunun açılışı uzundur; Yankı ile kesmek büyük hasar fırsatı verir.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Kor Yelpazesi",
        telegraphSec: 1.9,
        counterplayHint: "7'li salvo çıkmadan önce Sunak Yankısı'nı tetikle.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.86,
        attackMult: 1.18,
        speedMult: 1.08,
        skillName: "Gökyüzü Nefesi",
        telegraphSec: 1.7,
        counterplayHint: "Takviye/Bariyer açıp nefes dalgasını soğur.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.74,
        attackMult: 1.35,
        speedMult: 1.15,
        skillName: "Ejder Kıyameti",
        telegraphSec: 1.5,
        counterplayHint: "Nihai yetenek ve Taşkınlık'ı 3. aşamaya sakla.",
      },
    ],
  },
  {
    index: 4,
    name: "Boşluğun Gözü",
    baseCooldown: 6.0,
    enrageSec: 46,
    maxSummons: 4,
    counterplaySummary:
      "Susturma ışınını önlemek için göz açılırken kesme penceresini yakala.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Sessiz Bakış",
        telegraphSec: 2.1,
        counterplayHint: "Susturma gelmeden önce Şok Dalgasını harca.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.85,
        attackMult: 1.15,
        speedMult: 1.08,
        skillName: "Körlük Dalgası",
        telegraphSec: 1.9,
        counterplayHint: "Kule susturulduğunda otomatik atış devam eder; panik yapma.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.73,
        attackMult: 1.3,
        speedMult: 1.15,
        skillName: "Boşluk Çekimi",
        telegraphSec: 1.6,
        counterplayHint: "Aşırı kritik ve tek hedef odağıyla hızla düşür.",
      },
    ],
  },
  {
    index: 5,
    name: "Karanlık Hükümdar",
    baseCooldown: 4.0,
    enrageSec: 48,
    maxSummons: 6,
    counterplaySummary:
      "Zırh, salvo ve susturma arasında döngüye girer; her aşamanın temposuna göre tepki ver.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Kara Zırh",
        telegraphSec: 1.9,
        counterplayHint: "Zırh yenilenirken zırh delici veya yankı hasarı uygula.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.86,
        attackMult: 1.2,
        speedMult: 1.08,
        skillName: "Gölge Mızrakları",
        telegraphSec: 1.7,
        counterplayHint: "5'li salvo öncesi bariyeri yüksek tut.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.74,
        attackMult: 1.38,
        speedMult: 1.16,
        skillName: "Hükümdar Fermanı",
        telegraphSec: 1.5,
        counterplayHint: "Susturma ve salvoyu birlikte kesmek için Yankı sakla.",
      },
    ],
  },
  {
    index: 6,
    name: "Dişli Dev",
    baseCooldown: 5.0,
    enrageSec: 45,
    maxSummons: 5,
    counterplaySummary:
      "Düzenli zırh tazeleyen ağır mekanik boss; sürekli DoT ve zırh aşındırma en etkilisi.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Çelik Kaplama",
        telegraphSec: 2.0,
        counterplayHint: "Zırh halkası yanarken Zehir/Kor etkilerini üstünde tut.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.84,
        attackMult: 1.18,
        speedMult: 1.06,
        skillName: "Piston Barajı",
        telegraphSec: 1.8,
        counterplayHint: "3'lü ağır mermileri bariyerle karşıla.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.7,
        attackMult: 1.35,
        speedMult: 1.12,
        skillName: "Aşırı Basınç",
        telegraphSec: 1.6,
        counterplayHint: "Çarklar hızlanınca Nihai yetenekle zırhı patlat.",
      },
    ],
  },
  {
    index: 7,
    name: "Ay Avcısı",
    baseCooldown: 3.0,
    enrageSec: 42,
    maxSummons: 4,
    counterplaySummary:
      "Karşı tarafa ışınlanıp ani atış yapar; telgraf parladığında kamerayı ve odağı koru.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Gölge Sıçrayışı",
        telegraphSec: 1.7,
        counterplayHint: "Işınlanma sonrası ilk atışı hızla karşıla.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.88,
        attackMult: 1.15,
        speedMult: 1.12,
        skillName: "Çift Hilal",
        telegraphSec: 1.6,
        counterplayHint: "Buz veya Zaman Bükücü yavaşlatması ışınlanma sıklığını azaltır.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.78,
        attackMult: 1.3,
        speedMult: 1.2,
        skillName: "Kanlı Dolunay",
        telegraphSec: 1.5,
        counterplayHint: "Kısa aralıkta yüksek patlama hasarıyla bitir.",
      },
    ],
  },
  {
    index: 8,
    name: "Buz Hanı",
    baseCooldown: 5.0,
    enrageSec: 46,
    maxSummons: 5,
    counterplaySummary:
      "Kule ateşini ve Şok süresini yavaşlatır; Taşkınlık ve Sunak bağlarını zamanında aç.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Ayaz Zinciri",
        telegraphSec: 2.0,
        counterplayHint: "Şok süresini uzatmadan önce Şok Dalgasını kullan.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.85,
        attackMult: 1.16,
        speedMult: 1.08,
        skillName: "Kırağı Duvarı",
        telegraphSec: 1.8,
        counterplayHint: "Kule yavaşladığında Sunak hasarına güven.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.74,
        attackMult: 1.32,
        speedMult: 1.15,
        skillName: "Mutlak Kış",
        telegraphSec: 1.6,
        counterplayHint: "Taşkınlık'ı soğuk dalgaya karşı sakla.",
      },
    ],
  },
  {
    index: 9,
    name: "Mühür Yiyen",
    baseCooldown: 3.5,
    enrageSec: 50,
    maxSummons: 6,
    counterplaySummary:
      "Final bossu: salvo, zırh, susturma ve Heat 5 zırhlı çağrıları birleştirir; tüm araçlarını aşama 3'e sakla.",
    phases: [
      {
        phase: 1,
        hpThreshold: 1,
        cooldownMult: 1,
        attackMult: 1,
        speedMult: 1,
        skillName: "Mühür Sökme",
        telegraphSec: 2.0,
        counterplayHint: "İlk zırhı açtığı anda Üçlü Mühür ile yanıt ver.",
      },
      {
        phase: 2,
        hpThreshold: 0.7,
        cooldownMult: 0.84,
        attackMult: 1.2,
        speedMult: 1.1,
        skillName: "Yıkım Dalgası",
        telegraphSec: 1.8,
        counterplayHint: "Susturma öncesi Şok ve Takviye'yi etkinleştir.",
      },
      {
        phase: 3,
        hpThreshold: 0.35,
        cooldownMult: 0.7,
        attackMult: 1.4,
        speedMult: 1.18,
        skillName: "Son Çöküş",
        telegraphSec: 1.5,
        counterplayHint: "Tüm füzyon, Nihai yetenek ve Taşkınlık'ı aynı anda boşalt.",
      },
    ],
  },
];

export function getBossAI(index: number): BossAIDef {
  const safe = ((Math.floor(index) % BOSS_AI.length) + BOSS_AI.length) % BOSS_AI.length;
  return BOSS_AI[safe];
}
