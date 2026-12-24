import type { RealmId } from "./realms";
import type { WaveModId } from "../core/expansion";

export interface CampaignEventEffects {
  goldDelta?: number;
  hpPctDelta?: number;
  barrierPct?: number;
  freeCard?: boolean;
  freeUpgrade?: boolean;
  damageBuffWaves?: number;
  rateBuffWaves?: number;
  spawnEliteBonus?: number;
  crystalBonus?: number;
  shrineCdReset?: boolean;
  nextWaveMod?: Exclude<WaveModId, "">;
}

export interface CampaignEventChoice {
  id: string;
  label: string;
  desc: string;
  riskTag: "güvenli" | "dengeli" | "riskli";
  effects: CampaignEventEffects;
}

export interface CampaignEventDef {
  id: string;
  title: string;
  story: string;
  icon: string;
  realms?: readonly RealmId[];
  choices: readonly [CampaignEventChoice, CampaignEventChoice, CampaignEventChoice];
}

export const CAMPAIGN_EVENTS: readonly CampaignEventDef[] = [
  {
    id: "mysterious_merchant",
    title: "Gizemli Tüccar",
    story: "Sislerin içinden ağır pelerinli bir gezgin beliriyor ve kadim parşömenler ile mühürlü bir kese uzatıyor.",
    icon: "coin",
    choices: [
      {
        id: "buy_card",
        label: "Kadim Parşömeni Al",
        desc: "-75 Altın · 1 rastgele kart kazan.",
        riskTag: "dengeli",
        effects: { goldDelta: -75, freeCard: true },
      },
      {
        id: "buy_upgrade",
        label: "Mühürlü Alet Takımı",
        desc: "-60 Altın · 1 ücretsiz kule yükseltmesi ve %15 bariyer.",
        riskTag: "güvenli",
        effects: { goldDelta: -60, freeUpgrade: true, barrierPct: 0.15 },
      },
      {
        id: "sell_relic_dust",
        label: "Kül Tozunu Sat",
        desc: "+110 Altın kazan, ancak sıradaki dalga Zırhlı Akın olur.",
        riskTag: "riskli",
        effects: { goldDelta: 110, nextWaveMod: "armored" },
      },
    ],
  },
  {
    id: "cursed_chest",
    title: "Lanetli Sandık",
    story: "Savaş alanının kenarında kara zincirlerle bağlı, mor ışık sızdıran bir sandık titreşiyor.",
    icon: "crystal",
    choices: [
      {
        id: "break_chains",
        label: "Zincirleri Kır",
        desc: "+25 Kristal ve +90 Altın · Sıradaki dalgada 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { crystalBonus: 25, goldDelta: 90, spawnEliteBonus: 1 },
      },
      {
        id: "drain_safely",
        label: "Özünü Dikkatle Çek",
        desc: "+10 Kristal ve sunak bekleme süreleri sıfırlanır.",
        riskTag: "güvenli",
        effects: { crystalBonus: 10, shrineCdReset: true },
      },
      {
        id: "blood_pact",
        label: "Kanla Mühürle",
        desc: "-%15 Can · 1 ücretsiz kart ve 2 dalga hasar artışı.",
        riskTag: "riskli",
        effects: { hpPctDelta: -0.15, freeCard: true, damageBuffWaves: 2 },
      },
    ],
  },
  {
    id: "wounded_sentinel",
    title: "Yaralı Muhafız",
    story: "Eski savunma birliğinden kalan bir nöbetçi diz çökmüş; zırhı parçalanmış ama elinde hâlâ yanan bir sancak tutuyor.",
    icon: "shield",
    choices: [
      {
        id: "share_supplies",
        label: "İksir Paylaş",
        desc: "-55 Altın · +%25 Can yenile ve %25 bariyer al.",
        riskTag: "güvenli",
        effects: { goldDelta: -55, hpPctDelta: 0.25, barrierPct: 0.25 },
      },
      {
        id: "rally_banner",
        label: "Sancağı Kuleye Dik",
        desc: "2 dalga boyunca hasar artışı ve %15 bariyer kazan.",
        riskTag: "dengeli",
        effects: { damageBuffWaves: 2, barrierPct: 0.15 },
      },
      {
        id: "salvage_gear",
        label: "Kırık Silahları Topla",
        desc: "+85 Altın ve 1 ücretsiz yükseltme, ancak sıradaki dalga Hız Fırtınası olur.",
        riskTag: "riskli",
        effects: { goldDelta: 85, freeUpgrade: true, nextWaveMod: "haste" },
      },
    ],
  },
  {
    id: "ancient_altar",
    title: "Kadim Sunak",
    story: "Toprağın altından yükselen üçgen sunak taşı, kuleyle aynı frekansta nabız atıyor.",
    icon: "pulse",
    choices: [
      {
        id: "offer_vitality",
        label: "Can Özü Sun",
        desc: "-%18 Can · 3 dalga hasar artışı ve sunak bekleme sıfırlaması.",
        riskTag: "riskli",
        effects: { hpPctDelta: -0.18, damageBuffWaves: 3, shrineCdReset: true },
      },
      {
        id: "channel_harmony",
        label: "Ahenk Kur",
        desc: "Sunak bekleme süreleri sıfırlanır ve +%15 Can yenilenir.",
        riskTag: "güvenli",
        effects: { shrineCdReset: true, hpPctDelta: 0.15 },
      },
      {
        id: "harvest_shards",
        label: "Sunak Parçalarını Sök",
        desc: "+20 Kristal · Sıradaki dalga Mühür Fırtınası olur.",
        riskTag: "dengeli",
        effects: { crystalBonus: 20, nextWaveMod: "storm" },
      },
    ],
  },
  {
    id: "lost_mage",
    title: "Kaybolmuş Büyücü",
    story: "Yarıkların arasında yolunu yitirmiş bir arkanist, kuleyi güçlendirebilecek iki tehlikeli tılsım öneriyor.",
    icon: "fast",
    choices: [
      {
        id: "arcane_overclock",
        label: "Zaman Hızlandırması",
        desc: "3 dalga atış hızı artışı, ancak sıradaki dalga Sürü Taşkını olur.",
        riskTag: "riskli",
        effects: { rateBuffWaves: 3, nextWaveMod: "surge" },
      },
      {
        id: "ward_dome",
        label: "Koruma Kubbesi",
        desc: "%30 Bariyer ve sunak bekleme sıfırlaması kazan.",
        riskTag: "güvenli",
        effects: { barrierPct: 0.3, shrineCdReset: true },
      },
      {
        id: "learn_sigil",
        label: "Tılsım Öğren",
        desc: "-50 Altın · 1 ücretsiz kart ve +8 Kristal.",
        riskTag: "dengeli",
        effects: { goldDelta: -50, freeCard: true, crystalBonus: 8 },
      },
    ],
  },
  {
    id: "dimensional_rift",
    title: "Boyutsal Yarık",
    story: "Gökyüzünde açılan dar bir çatlak, yakındaki enerjiyi hem içine çekiyor hem de ham kristal damlatıyor.",
    icon: "arrow",
    choices: [
      {
        id: "reach_inside",
        label: "Yarığın İçine Uzan",
        desc: "+30 Kristal · 1 ek elit düşman sahaya iner.",
        riskTag: "riskli",
        effects: { crystalBonus: 30, spawnEliteBonus: 1 },
      },
      {
        id: "stabilize_rift",
        label: "Yarığı Mühürle",
        desc: "+12 Kristal ve %20 bariyer kazan.",
        riskTag: "güvenli",
        effects: { crystalBonus: 12, barrierPct: 0.2 },
      },
      {
        id: "siphon_speed",
        label: "Akımı Kuleye Yönlendir",
        desc: "2 dalga atış hızı artışı ve 1 ücretsiz yükseltme.",
        riskTag: "dengeli",
        effects: { rateBuffWaves: 2, freeUpgrade: true },
      },
    ],
  },
  {
    id: "obsidian_monolith",
    title: "Obsidyen Dikilitaş",
    story: "Çatlak dikilitaşın yüzeyinde eski muhafızların oyduğu bir savaş yemini parlıyor.",
    icon: "crystal",
    realms: ["r1", "r7"],
    choices: [
      {
        id: "swear_oath",
        label: "Yemini Tekrarla",
        desc: "2 dalga hasar artışı ve %20 bariyer.",
        riskTag: "güvenli",
        effects: { damageBuffWaves: 2, barrierPct: 0.2 },
      },
      {
        id: "chip_obsidian",
        label: "Kristal Damarını Yont",
        desc: "+18 Kristal ve +60 Altın · Sıradaki dalga Zırhlı Akın olur.",
        riskTag: "dengeli",
        effects: { crystalBonus: 18, goldDelta: 60, nextWaveMod: "armored" },
      },
      {
        id: "shatter_stone",
        label: "Dikilitaşı Parçala",
        desc: "1 ücretsiz kart ve sunak sıfırlama · -%12 Can.",
        riskTag: "riskli",
        effects: { freeCard: true, shrineCdReset: true, hpPctDelta: -0.12 },
      },
    ],
  },
  {
    id: "spore_spring",
    title: "Zümrüt Pınar",
    story: "Zehirli köklerin ortasında hâlâ berrak akan dar bir su kaynağı parıldıyor.",
    icon: "tree",
    realms: ["r2", "r7"],
    choices: [
      {
        id: "drink_spring",
        label: "Pınardan Şifa Çek",
        desc: "+%30 Can yenile ve %15 bariyer kazan.",
        riskTag: "güvenli",
        effects: { hpPctDelta: 0.3, barrierPct: 0.15 },
      },
      {
        id: "brew_toxin",
        label: "Özü Mermilere Kat",
        desc: "3 dalga hasar artışı · -%10 Can.",
        riskTag: "dengeli",
        effects: { damageBuffWaves: 3, hpPctDelta: -0.1 },
      },
      {
        id: "distill_essence",
        label: "Pınarı Damıt",
        desc: "+16 Kristal ve +75 Altın · Sıradaki dalga Sürü Taşkını olur.",
        riskTag: "riskli",
        effects: { crystalBonus: 16, goldDelta: 75, nextWaveMod: "surge" },
      },
    ],
  },
  {
    id: "frozen_armory",
    title: "Donmuş Cephanelik",
    story: "Kalın buz tabakasının altında, eski kuzey garnizonuna ait kusursuz korunmuş silah sandıkları görünüyor.",
    icon: "blade",
    realms: ["r3", "r7"],
    choices: [
      {
        id: "thaw_weapons",
        label: "Buzu Erit ve Kuşan",
        desc: "1 ücretsiz yükseltme ve 2 dalga hasar artışı.",
        riskTag: "güvenli",
        effects: { freeUpgrade: true, damageBuffWaves: 2 },
      },
      {
        id: "claim_vault",
        label: "Garnizon Kasasını Aç",
        desc: "+130 Altın · Sıradaki dalgada 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { goldDelta: 130, spawnEliteBonus: 1 },
      },
      {
        id: "take_frost_shields",
        label: "Buz Siperlerini Al",
        desc: "%35 Bariyer ve +%10 Can.",
        riskTag: "güvenli",
        effects: { barrierPct: 0.35, hpPctDelta: 0.1 },
      },
    ],
  },
  {
    id: "lava_crucible",
    title: "Lav Pota Ocağı",
    story: "Kızgın çatlağın üstünde kurulu kadim pota hâlâ kor gibi yanıyor; içine atılan her şey güçle yeniden şekilleniyor.",
    icon: "blade",
    realms: ["r4", "r7"],
    choices: [
      {
        id: "temper_ammo",
        label: "Mermileri Tavla",
        desc: "-65 Altın · 3 dalga hasar artışı ve 1 ücretsiz yükseltme.",
        riskTag: "dengeli",
        effects: { goldDelta: -65, damageBuffWaves: 3, freeUpgrade: true },
      },
      {
        id: "smelt_slag",
        label: "Cüruftan Altın Süz",
        desc: "+125 Altın · Sıradaki dalga Hazine Akını olur.",
        riskTag: "dengeli",
        effects: { goldDelta: 125, nextWaveMod: "golden" },
      },
      {
        id: "stoke_inferno",
        label: "Fırını Körüklendir",
        desc: "1 ücretsiz kart ve +18 Kristal · -%16 Can.",
        riskTag: "riskli",
        effects: { freeCard: true, crystalBonus: 18, hpPctDelta: -0.16 },
      },
    ],
  },
  {
    id: "clockwork_workshop",
    title: "Otomat Atölyesi",
    story: "Sessizce dönen pirinç kollar, kuleye anında parça takabilecek durumda bekliyor.",
    icon: "settings",
    realms: ["r5", "r7"],
    choices: [
      {
        id: "install_gears",
        label: "Hız Dişlisi Tak",
        desc: "3 dalga atış hızı artışı ve 1 ücretsiz yükseltme.",
        riskTag: "güvenli",
        effects: { rateBuffWaves: 3, freeUpgrade: true },
      },
      {
        id: "overload_capacitor",
        label: "Kapasitörü Boşalt",
        desc: "Sunak sıfırlama, %25 bariyer ve +15 Kristal · Sıradaki dalga Hız Fırtınası.",
        riskTag: "dengeli",
        effects: {
          shrineCdReset: true,
          barrierPct: 0.25,
          crystalBonus: 15,
          nextWaveMod: "haste",
        },
      },
      {
        id: "dismantle_core",
        label: "Atölyeyi Sök",
        desc: "+145 Altın · 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { goldDelta: 145, spawnEliteBonus: 1 },
      },
    ],
  },
  {
    id: "void_mirror",
    title: "Boşluk Aynası",
    story: "Havada asılı duran karanlık ayna, kulenin daha güçlü bir yansımasını gösteriyor.",
    icon: "bounce",
    realms: ["r6", "r7"],
    choices: [
      {
        id: "echo_reflection",
        label: "Yansımayı Çağır",
        desc: "2 dalga hasar ve 2 dalga atış hızı artışı · -%14 Can.",
        riskTag: "riskli",
        effects: { damageBuffWaves: 2, rateBuffWaves: 2, hpPctDelta: -0.14 },
      },
      {
        id: "copy_blueprint",
        label: "Kalıbı Kopyala",
        desc: "1 ücretsiz kart kazan · Sıradaki dalga Mühür Fırtınası olur.",
        riskTag: "dengeli",
        effects: { freeCard: true, nextWaveMod: "storm" },
      },
      {
        id: "shatter_mirror",
        label: "Aynayı Kır",
        desc: "+22 Kristal ve %20 bariyer.",
        riskTag: "güvenli",
        effects: { crystalBonus: 22, barrierPct: 0.2 },
      },
    ],
  },
  {
    id: "smuggler_caravan",
    title: "Kaçakçı Kervanı",
    story: "Kuşatma hattından sızan cesur bir kervan, aceleyle yükünü elden çıkarmak istiyor.",
    icon: "coin",
    choices: [
      {
        id: "buy_crate",
        label: "Mühürlü Sandık Satın Al",
        desc: "-90 Altın · 1 ücretsiz kart ve 1 ücretsiz yükseltme.",
        riskTag: "dengeli",
        effects: { goldDelta: -90, freeCard: true, freeUpgrade: true },
      },
      {
        id: "collect_toll",
        label: "Geçiş Harcı Al",
        desc: "+95 Altın kazan.",
        riskTag: "güvenli",
        effects: { goldDelta: 95 },
      },
      {
        id: "escort_wagon",
        label: "Kervanı Koru",
        desc: "+140 Altın ve +15 Kristal · Sıradaki dalgada 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { goldDelta: 140, crystalBonus: 15, spawnEliteBonus: 1 },
      },
    ],
  },
  {
    id: "starfall_crater",
    title: "Yıldız Düşüşü Krateri",
    story: "Az önce düşen bir göktaşı hâlâ dumanlar çıkarıyor; çekirdeğinde saf kristal parlıyor.",
    icon: "crystal",
    choices: [
      {
        id: "mine_core",
        label: "Çekirdeği Çıkar",
        desc: "+26 Kristal · Sıradaki dalga Hazine Akını olur.",
        riskTag: "dengeli",
        effects: { crystalBonus: 26, nextWaveMod: "golden" },
      },
      {
        id: "absorb_pulse",
        label: "Yıldız Enerjisini Em",
        desc: "Sunak bekleme sıfırlaması ve 2 dalga atış hızı artışı.",
        riskTag: "güvenli",
        effects: { shrineCdReset: true, rateBuffWaves: 2 },
      },
      {
        id: "forge_meteor",
        label: "Göktaşı Zırhı Dök",
        desc: "%35 Bariyer ve 1 ücretsiz yükseltme · -50 Altın.",
        riskTag: "dengeli",
        effects: { barrierPct: 0.35, freeUpgrade: true, goldDelta: -50 },
      },
    ],
  },
  {
    id: "forgotten_library",
    title: "Unutulmuş Kütüphane",
    story: "Yıkık kemerlerin altında, eski mühür ustalarının taktik tomarları toz içinde duruyor.",
    icon: "theme",
    choices: [
      {
        id: "read_tactics",
        label: "Savaş Tomarını Oku",
        desc: "1 ücretsiz kart kazan.",
        riskTag: "güvenli",
        effects: { freeCard: true },
      },
      {
        id: "study_shrines",
        label: "Sunak Şemalarını İncele",
        desc: "Sunak bekleme sıfırlaması, +12 Kristal ve %15 bariyer.",
        riskTag: "güvenli",
        effects: { shrineCdReset: true, crystalBonus: 12, barrierPct: 0.15 },
      },
      {
        id: "unlock_forbidden",
        label: "Yasaklı Cildi Aç",
        desc: "3 dalga hasar artışı ve +20 Kristal · Sıradaki dalga Zırhlı Akın.",
        riskTag: "riskli",
        effects: {
          damageBuffWaves: 3,
          crystalBonus: 20,
          nextWaveMod: "armored",
        },
      },
    ],
  },
  {
    id: "abandoned_ballista",
    title: "Terk Edilmiş Mancınık",
    story: "Kırık bir kuşatma düzeneğinin yayları ve ağır okları hâlâ sağlam görünüyor.",
    icon: "multi",
    choices: [
      {
        id: "mount_springs",
        label: "Yayları Kuleye Bağla",
        desc: "3 dalga atış hızı artışı.",
        riskTag: "güvenli",
        effects: { rateBuffWaves: 3 },
      },
      {
        id: "strip_iron",
        label: "Demiri Erit",
        desc: "+105 Altın ve %15 bariyer.",
        riskTag: "güvenli",
        effects: { goldDelta: 105, barrierPct: 0.15 },
      },
      {
        id: "fire_barrage",
        label: "Ağır Salvo Hazırla",
        desc: "2 dalga hasar artışı ve 1 ücretsiz yükseltme · -40 Altın.",
        riskTag: "dengeli",
        effects: { damageBuffWaves: 2, freeUpgrade: true, goldDelta: -40 },
      },
    ],
  },
  {
    id: "wandering_alchemist",
    title: "Gezgin Simyacı",
    story: "Çantası fokurdayan şişelerle dolu bir simyacı, son karışımını denemek için gönüllü arıyor.",
    icon: "pulse",
    choices: [
      {
        id: "drink_elixir",
        label: "Altın İksiri İç",
        desc: "+%35 Can yenile ve 1 ücretsiz yükseltme · -70 Altın.",
        riskTag: "güvenli",
        effects: { hpPctDelta: 0.35, freeUpgrade: true, goldDelta: -70 },
      },
      {
        id: "volatile_flask",
        label: "Kararsız Karışımı Dene",
        desc: "3 dalga hasar ve 2 dalga hız artışı · -%18 Can.",
        riskTag: "riskli",
        effects: { damageBuffWaves: 3, rateBuffWaves: 2, hpPctDelta: -0.18 },
      },
      {
        id: "trade_herbs",
        label: "Kül ve Spor Takas Et",
        desc: "+90 Altın ve +10 Kristal.",
        riskTag: "güvenli",
        effects: { goldDelta: 90, crystalBonus: 10 },
      },
    ],
  },
  {
    id: "echoing_obelisk",
    title: "Yankılanan Dikilitaş",
    story: "Arenanın ötesinden gelen derin bir tını, kule taşlarında titreşim oluşturuyor.",
    icon: "bounce",
    choices: [
      {
        id: "amplify_echo",
        label: "Yankıyı Güçlendir",
        desc: "Sunak sıfırlama ve 2 dalga hasar artışı · Sıradaki dalga Mühür Fırtınası.",
        riskTag: "dengeli",
        effects: {
          shrineCdReset: true,
          damageBuffWaves: 2,
          nextWaveMod: "storm",
        },
      },
      {
        id: "calm_resonance",
        label: "Titreşimi Dindir",
        desc: "+%20 Can yenile ve %20 bariyer.",
        riskTag: "güvenli",
        effects: { hpPctDelta: 0.2, barrierPct: 0.2 },
      },
      {
        id: "draw_bounty",
        label: "Akını Üzerine Çek",
        desc: "+150 Altın ve +18 Kristal · 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { goldDelta: 150, crystalBonus: 18, spawnEliteBonus: 1 },
      },
    ],
  },
  {
    id: "field_medic",
    title: "Cephe Şifacısı",
    story: "Kuşatma hattında çalışan bir şifacı, kule onarımı ve bariyer kristali sunuyor.",
    icon: "tree",
    choices: [
      {
        id: "full_mend",
        label: "Kapsamlı Onarım",
        desc: "+%35 Can yenile.",
        riskTag: "güvenli",
        effects: { hpPctDelta: 0.35 },
      },
      {
        id: "crystal_shielding",
        label: "Bariyer Örgüsü",
        desc: "%40 Bariyer kazan · -45 Altın.",
        riskTag: "dengeli",
        effects: { barrierPct: 0.4, goldDelta: -45 },
      },
      {
        id: "donate_gold",
        label: "Cephe Sandığına Bağışla",
        desc: "-60 Altın · +22 Kristal ve sunak sıfırlama.",
        riskTag: "dengeli",
        effects: { goldDelta: -60, crystalBonus: 22, shrineCdReset: true },
      },
    ],
  },
  {
    id: "bounty_herald",
    title: "Ödül Habercisi",
    story: "Kraliyet ulakları yaklaşan tehlikeli bir komutanın başına yüksek ödül koyulduğunu duyuruyor.",
    icon: "crown",
    choices: [
      {
        id: "accept_contract",
        label: "Av Sözleşmesini İmzala",
        desc: "+160 Altın ve +20 Kristal · Sıradaki dalgada 1 ek elit belirir.",
        riskTag: "riskli",
        effects: { goldDelta: 160, crystalBonus: 20, spawnEliteBonus: 1 },
      },
      {
        id: "request_advance",
        label: "Avans Talep Et",
        desc: "+85 Altın ve 1 ücretsiz yükseltme · Sıradaki dalga Hız Fırtınası.",
        riskTag: "dengeli",
        effects: { goldDelta: 85, freeUpgrade: true, nextWaveMod: "haste" },
      },
      {
        id: "decline_politely",
        label: "Savunmaya Odaklan",
        desc: "%25 Bariyer ve +%15 Can.",
        riskTag: "güvenli",
        effects: { barrierPct: 0.25, hpPctDelta: 0.15 },
      },
    ],
  },
  {
    id: "sealed_reliquary",
    title: "Mühürlü Emanetlik",
    story: "Altın işlemeli küçük bir sandıkta eski bir muhafızın son duası ve parlayan rünler saklı.",
    icon: "crown",
    choices: [
      {
        id: "open_reliquary",
        label: "Rünleri Serbest Bırak",
        desc: "1 ücretsiz kart ve %20 bariyer.",
        riskTag: "güvenli",
        effects: { freeCard: true, barrierPct: 0.2 },
      },
      {
        id: "absorb_runes",
        label: "Rünleri Kuleye İşle",
        desc: "2 dalga hasar, 2 dalga atış hızı · -60 Altın.",
        riskTag: "dengeli",
        effects: { damageBuffWaves: 2, rateBuffWaves: 2, goldDelta: -60 },
      },
      {
        id: "claim_crystals",
        label: "Mühür Taşlarını Al",
        desc: "+24 Kristal · Sıradaki dalga Sürü Taşkını olur.",
        riskTag: "riskli",
        effects: { crystalBonus: 24, nextWaveMod: "surge" },
      },
    ],
  },
  {
    id: "convergence_beacon",
    title: "Yakınsama Feneri",
    story: "Altı krallığın ışığını tek noktada toplayan fener, kısa bir anlığına saf enerji akıtıyor.",
    icon: "pulse",
    realms: ["r6", "r7"],
    choices: [
      {
        id: "ignite_beacon",
        label: "Feneri Tam Güç Yak",
        desc: "3 dalga hasar, 3 dalga hız ve sunak sıfırlama · 1 ek elit belirir.",
        riskTag: "riskli",
        effects: {
          damageBuffWaves: 3,
          rateBuffWaves: 3,
          shrineCdReset: true,
          spawnEliteBonus: 1,
        },
      },
      {
        id: "shield_spire",
        label: "Işığı Bariyere Çevir",
        desc: "%45 Bariyer ve +%20 Can yenile.",
        riskTag: "güvenli",
        effects: { barrierPct: 0.45, hpPctDelta: 0.2 },
      },
      {
        id: "harvest_light",
        label: "Yakınsama Kristali Topla",
        desc: "+32 Kristal ve +100 Altın · Sıradaki dalga Hazine Akını.",
        riskTag: "dengeli",
        effects: {
          crystalBonus: 32,
          goldDelta: 100,
          nextWaveMod: "golden",
        },
      },
    ],
  },
];

const EVENT_BY_ID: Record<string, CampaignEventDef> = Object.fromEntries(
  CAMPAIGN_EVENTS.map((e) => [e.id, e]),
);

export function getCampaignEvent(id: string): CampaignEventDef | undefined {
  return EVENT_BY_ID[id];
}

export function pickCampaignEvent(
  realmId: RealmId,
  usedIds: readonly string[],
  rng: () => number,
): CampaignEventDef {
  const used = new Set(usedIds);
  const eligible = CAMPAIGN_EVENTS.filter(
    (e) => !used.has(e.id) && (!e.realms || e.realms.includes(realmId)),
  );
  const pool =
    eligible.length > 0
      ? eligible
      : CAMPAIGN_EVENTS.filter((e) => !e.realms || e.realms.includes(realmId));

  // Slightly favor realm-specific events when available
  const weighted: CampaignEventDef[] = [];
  for (const ev of pool) {
    weighted.push(ev);
    if (ev.realms && ev.realms.includes(realmId)) {
      weighted.push(ev);
    }
  }
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * weighted.length);
  return weighted[idx] ?? CAMPAIGN_EVENTS[0];
}
