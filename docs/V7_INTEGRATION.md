# SON MÜHÜR — V7 GAMEPLAY & SYSTEMS INTEGRATION CONTRACT

**Sürüm:** V7.1 (Temel: V6.1)  
**Tarih:** 2026-12-22  
**Amaç:** Codex'in görsel/UI/VFX/audio katmanlarını sıfır tahminle, tip güvenli ve geriye uyumlu biçimde V7 çekirdek motoruna entegre etmesi için tam teknik sözleşme.

> **KRİTİK PARALEL GELİŞTİRME GARANTİSİ:** Bu güncellemede `src/ui/`, `src/rendering/`, `src/vfx/`, `src/audio/`, `src/themes/`, `public/assets/`, `index.html`, `vite.config.ts`, `outputs/` ve `dist/` dizinlerine **hiç dokunulmamıştır**. Yeni seçim sistemleri varsayılan olarak **non-blocking** (`blockOnSpecOffer: false`, `blockOnShrineOffer: false`) çalışır; mevcut oynanabilir sürüm UI entegrasyonu yapılmadan önce de kilitlenmeden çalışmaya devam eder.

---

## 1. Değiştirilen ve Eklenen Dosyalar

### Yeni Eklenen Dosyalar
| Dosya | Sorumluluk |
| :--- | :--- |
| `src/data/specializations.ts` | 6 Kule Uzmanlığı, 12 geliştirme yolu (`a`/`b`), 6 nihai yetenek, 36 element sinerjisi, `SPEC_THRESHOLDS` |
| `src/data/fusions.ts` | 10 Efsanevi Kart Füzyonu (kart ID `0..39` ve element `0..5` uyumlu) + `evaluateActiveFusions()` |
| `src/data/elites.ts` | 10 Elit Düşman Affix'i, 5 uyumsuz çift, `eliteChance()`, `secondAffixChance()`, `rollEliteAffixes()` |
| `src/data/bossAI.ts` | 10 Boss × 3 aşama (`100% / 70% / 35%`), telgraf süreleri, enrage, minyon limitleri, karşı oynama ipuçları |
| `src/data/shrineUpgrades.ts` | 3 Sunak × 2 geliştirme yolu (`chain`/`stun`, `burn`/`blast`, `freeze`/`dilation`), XP eşikleri `[3, 8, 15]`, Üçlü Mühür kademeleri |
| `src/core/events.ts` | Tip güvenli `V7Event` (18 olay), `V7EventListener`, `V7FeatureFlags`, `defaultV7Flags()` |
| `src/core/analytics.ts` | Son 10 sn hasar kaydı, DPS tepe/ortalama, harcama dağılımı, boss öldürme süresi, 20-koşu sınırı (`MAX_RUN_HISTORY`), veriye dayalı ölüm danışmanı (`generateRunAdvice`) |
| `src/core/v7Systems.ts` | Uzmanlık, Füzyon (sonsuz döngü korumalı), Elit, Boss AI, Sonsuz mod taşma koruması (`MAX_VAL = 1e12`, `safeNum`, `safeInt`) |
| `tests/v7.test.ts` | Faz 1 regresyonları + Faz 3–8 birim/entegrasyon testleri (11 test grubu) |
| `tools/simulation/run-sim.mjs` | 8 profil × çoklu meta/Heat/mod 500–2000+ seed simülatörü + Faz 9 performans benchmarkı |
| `tools/simulation/reports/*` | `v7-sim-report.json`, `v7-sim-summary.csv`, `v7-sim-report.md` |
| `docs/V7_INTEGRATION.md` | Bu sözleşme dokümanı |

### Güncellenen Mevcut Dosyalar
| Dosya | Özet Değişiklik |
| :--- | :--- |
| `src/entities/index.ts` | `Body` V7 alanları + `Body.reset()` (Object Pooling temizliği), `Pool.get()` otomatik `reset()` |
| `src/core/grid.ts` | 8 yuvalı sıfır-tahsisli halka tamponu (`query()`) + sıcak döngüler için `forEach()` |
| `src/core/checkpoint.ts` | `SAVE_VERSION = 7`, `CHECKPOINT_VERSION = 7`, `migrateSave(raw)`, eski kayıt/checkpoint güvenli yükleme |
| `src/core/relics.ts` | `draft(held, rng, banned?, avoid?)` — yeniden çekmede tekrar önleme + geçersiz kombinasyon koruması |
| `src/core/shrines.ts` | Sunak XP & 6 geliştirme yolu, hız uyumlu kesme penceresi (`interruptWindow`), genişletilmiş Üçlü Mühür |
| `src/core/game.ts` | Faz 1 hata düzeltmeleri (12/12) + Faz 3–8 motor entegrasyonu + non-blocking UI API'leri |
| `src/core/expansion.ts` | Güncel V7.1 Heat 1–5 nitel mekanik açıklamaları |
| `src/data/balance.json` | Simülasyon verisine dayalı V7.1 orta/geç dalga & Hazine Goblini kalibrasyonu |
| `tests/game.test.ts` | Hazine Goblini yeni erişilebilir yörünge (`r = 238`) güncellemesi |
| `tests/expansion.test.ts` | Güncel V7.1 Heat 3 ölçek doğrulaması |

---

## 2. Yeni Sistemler Özeti

1. **Faz 1 Hata Düzeltmeleri:**
   - **Heat 3+ boss sayacı:** `b.special` artık `dt * 1.33` ile hızlanmaz; cooldown doğrudan `bossCooldown(base)` ile `%25` kısalır ve `b.special` 1:1 gerçek kalan oyun saniyesini gösterir.
   - **2×–4× hız kesme penceresi:** `g.setSpeed(speed)` ile `g.interruptWindow` (`1.15s` @ 1× → `2.30s` @ 4×) ve boss telgraf penceresi (`b.telegraph > 0`) insan tepkisine uyarlandı.
   - **Hazine Goblini:** Yörünge `r = 238` (temel menzil `242` içinde — Click-to-Focus ile Dalga 4'ten itibaren vurulabilir), `hp = 125`, `speed = 78`, kaçışında `analytics.missedTreasures++` + `treasureMissed` olayı.
   - **Object Pooling & Spatial Grid:** `Body.reset()` her havuz çekişinde tüm alanları sıfırlar; `Grid` sıcak döngülerde sıfır geçici dizi tahsis eder (`forEach` + 8-slot ring buffer).
   - **Sonsuz Mod Taşma Koruması:** Tüm maliyet, HP, hasar ve altın hesapları `MAX_VAL = 1e12` ile sınırlı (`safeNum`/`safeInt`); W500 ve W1000'de sıfır `NaN`/`Infinity`.
2. **Kule Uzmanlıkları (Faz 3):** Dalga 5 boss → 3 rastgele uzmanlıktan seçim, Dalga 10 boss → 2 yol (`a`/`b`), Dalga 15 boss → Nihai yetenek. Koşu sonunda sıfırlanır.
3. **Efsanevi Kart Füzyonları (Faz 4):** 10 füzyon, gerçek kart/element/uzmanlık kombinasyonlarıyla otomatik açılır; `fusionDepth` rekürsiyon koruması, bireysel bekleme süresi ve saniye başı tetiklenme tavanıyla sonsuz zincir engellenir.
4. **Elit Düşman & 10 Affix (Faz 5):** İlk 4 dalgada çıkmaz; Dalga 5+ ve Heat ile artar; en fazla 2 uyumlu affix; ek altın ve kristal ödülü verir.
5. **Gelişmiş Boss Yapay Zekâsı (Faz 6):** 10 boss × 3 faz (`<70%`, `<35%`), enrage, telgraf penceresi, Sunak Yankısı ile kesilebilir saldırılar ve kontrollü minyon limitleri.
6. **Gelişmiş Sunak Sistemi (Faz 7):** 3 sunak kullanım/yankı ile XP kazanır (`[3, 8, 15]`), seviye atlayınca 2 yoldan biri seçilebilir; Üçlü Mühür kademeli güçlenir.
7. **Koşu Analizi & Danışman (Faz 8):** Son 10 sn hasar dağılımı, ölüm sebebi, DPS tepe/ortalama, boss öldürme süreleri, 20-koşu geçmişi ve veriye dayalı Türkçe öneri.

---

## 3. Yeni TypeScript Tipleri

```ts
// src/data/specializations.ts
export type SpecId = "executioner" | "stormcaller" | "guardian" | "chronomancer" | "alchemist" | "soulbinder";
export type SpecPathId = "a" | "b";
export interface SpecializationDef { ... }

// src/data/fusions.ts
export type FusionId =
  | "polar_storm" | "inferno_plague" | "godspear" | "bullet_tempest"
  | "mirror_citadel" | "supernova" | "crimson_harvest" | "eternal_echo"
  | "golden_apocalypse" | "soul_legion";
export interface FusionDef { ... }

// src/data/elites.ts
export type EliteAffixId =
  | "berserker" | "vampiric" | "regenerating" | "explosive" | "commander"
  | "spectral" | "splitting" | "arcane_ward" | "siegebreaker" | "time_thief";
export interface EliteAffixDef { ... }

// src/data/bossAI.ts
export interface BossPhaseDef { phase: 1 | 2 | 3; hpThreshold: number; cooldownMult: number; attackMult: number; speedMult: number; skillName: string; telegraphSec: number; counterplayHint: string; }
export interface BossAIDef { index: number; name: string; baseCooldown: number; enrageSec: number; maxSummons: number; phases: [BossPhaseDef, BossPhaseDef, BossPhaseDef]; counterplaySummary: string; }

// src/data/shrineUpgrades.ts
export type ShrinePathId = "a" | "b";
export interface ShrineUpgradeTrack { shrineIndex: 0 | 1 | 2; shrineName: string; xpThresholds: [number, number, number]; paths: [ShrinePathDef, ShrinePathDef]; }

// src/core/events.ts
export interface V7FeatureFlags { specializations: boolean; fusions: boolean; elites: boolean; bossAI: boolean; shrineUpgrades: boolean; analytics: boolean; blockOnSpecOffer: boolean; blockOnShrineOffer: boolean; }
export type V7Event = ...; // 18 ayrıştırılmış (discriminated union) olay tipi
export type V7EventListener = (event: V7Event) => void;

// src/core/analytics.ts
export interface RunSummary { ... }
export interface RunAnalyticsState { ... }
export interface GoldSpendBreakdown { upgrades: number; overcharge: number; fortify: number; gamble: number; }
```

---

## 4. Event İsimleri ve Payload Örnekleri

Abonelik: `const off = g.onEvent((ev) => { ... });` (Mevcut `g.signal` tamamen korunmuştur.)

| Olay (`ev.type`) | Payload Örneği |
| :--- | :--- |
| `specOffer` | `{ type: "specOffer", wave: 5, stage: "unlock", options: ["executioner", "stormcaller", "guardian"] }` |
| `specChosen` | `{ type: "specChosen", spec: "executioner", stage: "upgrade", path: "a" }` |
| `specUltimate` | `{ type: "specUltimate", spec: "stormcaller", x: 0, y: 0, value: 1420 }` |
| `fusionUnlocked` | `{ type: "fusionUnlocked", fusion: "polar_storm", name: "polar_storm" }` |
| `fusionTrigger` | `{ type: "fusionTrigger", fusion: "polar_storm", vfxEvent: "fusion_polar_storm", x: 110, y: -42, radius: 110, damage: 380 }` |
| `eliteSpawn` | `{ type: "eliteSpawn", id: 42, kind: "tank", affixes: ["berserker", "arcane_ward"], x: 371, y: 0 }` |
| `eliteAbility` | `{ type: "eliteAbility", id: 42, affix: "explosive", x: 64, y: 12, value: 48 }` |
| `eliteDefeated` | `{ type: "eliteDefeated", id: 42, affixes: ["berserker"], x: 64, y: 12, bonusGold: 18 }` |
| `bossEnter` | `{ type: "bossEnter", bossIndex: 0, name: "Taş Muhafız", hp: 2450, wave: 5 }` |
| `bossPhaseChange` | `{ type: "bossPhaseChange", bossIndex: 0, name: "Taş Muhafız", phase: 2, hpRatio: 0.69, skillName: "Sismik Çöküş" }` |
| `bossTelegraph` | `{ type: "bossTelegraph", bossIndex: 0, name: "Taş Muhafız", phase: 2, skillName: "Sismik Çöküş", duration: 1.7, x: 132, y: 0 }` |
| `bossInterrupt` | `{ type: "bossInterrupt", bossIndex: 0, name: "Taş Muhafız", skillName: "Sismik Çöküş", x: 132, y: 0, bonusDamage: 320 }` |
| `bossEnrage` | `{ type: "bossEnrage", bossIndex: 0, name: "Taş Muhafız", elapsed: 45.0 }` |
| `bossDefeated` | `{ type: "bossDefeated", bossIndex: 0, name: "Taş Muhafız", killTime: 18.4, wave: 5 }` |
| `shrineLevelUp` | `{ type: "shrineLevelUp", shrineIndex: 0, level: 1, offerAvailable: true }` |
| `shrinePathChosen` | `{ type: "shrinePathChosen", shrineIndex: 0, path: "a" }` |
| `treasureMissed` | `{ type: "treasureMissed", wave: 6, x: -238, y: 12 }` |
| `runAnalyzed` | `{ type: "runAnalyzed", won: false, wave: 15, deathCause: "ranged", advice: "Son 10 saniyede hasarın %64'ünü menzilli düşmanlardan aldın..." }` |

---

## 5. UI'ın Okuyacağı Alanlar

- **`g.getV7State()`** — Tek seferde güvenli snapshot döndürür:
  - `spec`: `{ spec, specPath, ultimateUnlocked, ultimateCooldown, ultimateActive, offers, pathOffered, soulStacks }`
  - `activeFusions: FusionId[]`
  - `shrineXp: [number, number, number]`
  - `shrineLevels: [number, number, number]`
  - `shrinePaths: [ShrinePathId | "", ShrinePathId | "", ShrinePathId | ""]`
  - `shrineUpgradeOffers: (0 | 1 | 2)[]`
  - `lastRunSummary: RunSummary | null`
  - `runHistory: RunSummary[]` (en fazla 20 kayıt)
  - `gameSpeed: number`
- **`g.boss`** (veya `g.mobs.active` içindeki her `Body`):
  - Boss alanları: `b.bossPhase` (`1 | 2 | 3`), `b.telegraph`, `b.telegraphMax`, `b.telegraphSkill`, `b.enraged`, `b.special` (1:1 gerçek kalan saniye).
  - Elit alanları: `b.elite`, `b.affixes` (`string[]`), `b.spectralActive`, `b.commanderBuff > 0`, `b.brittle > 0`, `b.dilation > 0`.
- **`g.interruptWindow`:** Aktif oyun hızına göre güncel kesme penceresi (sn).

---

## 6. UI'ın Çağıracağı Fonksiyonlar

| Metod | Parametreler | Dönüş | Açıklama |
| :--- | :--- | :--- | :--- |
| `g.onEvent(fn)` | `V7EventListener` | `() => void` | V7 olay aboneliği + abonelik iptali |
| `g.setSpeed(speed)` | `1 \| 2 \| 3 \| 4` | `void` | UI hız değiştiğinde çağrılmalı (boss kesme penceresini günceller) |
| `g.pickSpecialization(id)` | `SpecId` | `boolean` | Dalga 5 uzmanlık teklifini seçer |
| `g.pickSpecPath(path)` | `"a" \| "b"` | `boolean` | Dalga 10 geliştirme yolunu seçer |
| `g.activateUltimate()` | — | `boolean` | Dalga 15 nihai yeteneğini tetikler (`specUltCd <= 0` ise) |
| `g.pickShrinePath(idx, path)` | `0 \| 1 \| 2`, `"a" \| "b"` | `boolean` | Seviye atlayan sunak için geliştirme yolunu seçer |
| `g.getSpecState()` | — | Snapshot | Uzmanlık HUD/modal durumu |
| `g.getV7State()` | — | Snapshot | Tüm V7 UI/analiz durumu |
| `migrateSave(raw)` | `unknown` | `Save` | `localStorage` yüklemesinde eski kayıtları V7'ye güvenle taşır |

---

## 7. Yeni Uzmanlık ve Efsanevi Füzyon Kimlikleri

### 6 Kule Uzmanlığı (`src/data/specializations.ts`)
| ID | İsim | Yol A (`a`) | Yol B (`b`) | Nihai Yetenek (W15) | CD |
| :--- | :--- | :--- | :--- | :--- |---:|
| `executioner` | İnfazcı | Giyotin Çizgisi | Avcının İzi | Son Hüküm (`final_verdict`) | 18s |
| `stormcaller` | Fırtına Efendisi | Gök Gürültüsü Ağı | Fırtına Gözü | Kasırga İnişi (`tempest_descent`) | 16s |
| `guardian` | Muhafız | Yansıtıcı Kale | Sarsılmaz Aegis | Hisar Kubbesi (`citadel_dome`) | 20s |
| `chronomancer` | Zaman Bükücü | Geri Sarım | Hızlandırılmış Çağ | Zaman Durması (`time_dilation`) | 19s |
| `alchemist` | Simyacı | Veba Kazanı | Altın Dönüşümü | Büyük Dönüşüm (`transmutation`) | 21s |
| `soulbinder` | Ruh Çağıran | Ruh Lejyonu | Yankı Rezonansı | Ruh Hasadı (`soul_harvest`) | 17s |

### 10 Efsanevi Kart Füzyonu (`src/data/fusions.ts`)
| ID | İsim | Açılma Koşulu | CD | Yarıçap | VFX Event |
| :--- | :--- | :--- |---:|---:| :--- |
| `polar_storm` | Kutup Fırtınası | `(Buz \| Kart 13)` + `(Yıldırım \| Kart 14)` | 1.4s | 110 | `fusion_polar_storm` |
| `inferno_plague` | Cehennem Salgını | `(Ateş \| Kart 12)` + `(Zehir \| Kart 15)` | 0.9s | 120 | `fusion_inferno_plague` |
| `godspear` | Tanrı Mızrağı | `Kart 20` + `(Kart 18 \| Kart 33)` | 1.2s | 56 | `fusion_godspear` |
| `bullet_tempest` | Mermi Kasırgası | `Kart 24` + `(Kart 21 \| Kart 29)` | 1.6s | 170 | `fusion_bullet_tempest` |
| `mirror_citadel` | Ayna Kalesi | `Kart 17` + `(Kart 4 \| Kart 16 \| guardian)` | 1.5s | 145 | `fusion_mirror_citadel` |
| `supernova` | Süpernova | `Kart 26` + `(Kart 28 \| Kart 34)` | 6.0s | 260 | `fusion_supernova` |
| `crimson_harvest` | Kanlı Hasat | `Kart 10` + `(Kart 16 \| Karanlık)` | 0.8s | 95 | `fusion_crimson_harvest` |
| `eternal_echo` | Ebedi Yankı | `Kart 30` + `(Kart 31 \| Kart 7)` | 4.5s | 220 | `fusion_eternal_echo` |
| `golden_apocalypse` | Altın Kıyamet | `Kart 38` + `(Kart 5 \| 22 \| 39 \| alchemist)` | 1.1s | 130 | `fusion_golden_apocalypse` |
| `soul_legion` | Ruh Ordusu | `(soulbinder \| Kart 27 \| Karanlık)` + `(Kart 39 \| 23 \| 11)` | 2.2s | 190 | `fusion_soul_legion` |

---

## 8. Boss Saldırı ve Aşama Bilgileri (`src/data/bossAI.ts`)

Tüm 10 boss (`0..9`):
- **Aşama 1 (`100%–70%`):** Temel bekleme süresi ve saldırı.
- **Aşama 2 (`<70%`):** `bossPhaseChange(phase: 2)` — hızlanmış cooldown (`0.84–0.88×`), güçlenmiş saldırı (`1.12–1.20×`), yeni yetenek adı.
- **Aşama 3 (`<35%`):** `bossPhaseChange(phase: 3)` — yoğun faz (`0.70–0.78×` cd, `1.24–1.40×` saldırı).
- **Telgraf & Kesme:** Yetenek dolmadan son `1.5–2.1 sn` içinde `bossTelegraph` yayınlanır ve `b.telegraph > 0` olur. Bu pencerede Sunak Yankısı (`Space`) saldırıyı keser (`bossInterrupt`), bonus hasar vurur ve zırhı çatlatır.
- **Enrage:** `42–50 sn` içinde ölmezse `bossEnrage` tetiklenir (`+25%` saldırı/hız).
- **Minyon Limiti:** Her boss için `maxSummons` (`4–8`) tavanı korunur.

---

## 9. Elit Düşman Nitelikleri (`src/data/elites.ts`)

- **Kural:** Dalga 1–4'te `eliteChance = 0`. Dalga 5+ ve Heat ile artar (tavan `%35`). En fazla 2 affix; `splitter` üzerinde `splitting` yasak.
- **Uyumsuz Çiftler:** `vampiric+regenerating`, `spectral+arcane_ward`, `splitting+explosive`, `berserker+time_thief`, `commander+splitting`.

| Affix ID | İsim | Renk | VFX Key | Etki Özeti |
| :--- | :--- | :--- | :--- | :--- |
| `berserker` | Öfkeli | `#ff4d4d` | `affix_berserker` | Can <%50 iken hız & saldırı +%40 |
| `vampiric` | Vampir | `#c0266c` | `affix_vampiric` | Verdiği hasarın %120'si kadar can yeniler |
| `regenerating` | Yenilenen | `#4ade80` | `affix_regenerating` | Hasar almazsa saniyede +%4 azami can |
| `explosive` | Patlayıcı | `#ff8c24` | `affix_explosive` | Ölünce yakındaki kuleye şok patlaması |
| `commander` | Komutan | `#facc15` | `affix_commander` | 110 birimdeki dostlara +%18 hız/saldırı |
| `spectral` | Hayalet | `#93c5fd` | `affix_spectral` | Periyodik faz kayması / hasar azaltma |
| `splitting` | Bölünen | `#2dd4bf` | `affix_splitting` | Ölünce 2 küçük minyon üretir |
| `arcane_ward` | Büyü Kalkanlı | `#a78bfa` | `affix_arcane_ward` | +%35 büyü zırhı + ilk donma bağışıklığı |
| `siegebreaker` | Kuşatmacı | `#fb7185` | `affix_siegebreaker` | Bariyere +%50 hasar |
| `time_thief` | Zaman Hırsızı | `#67e8f9` | `affix_time_thief` | Kuleye vurunca Şok süresini +1.5 sn uzatır |

---

## 10. Görsel Efekt Gereksinimleri (Codex VFX Haritası)

Codex aşağıdaki olay/anahtarları `src/vfx/fx.ts` ve `src/rendering/world.ts` içine bağlayabilir:
- **Boss Olayları:** `bossEnter`, `bossPhaseChange`, `bossTelegraph` (dairesel dolum/uyarı halkası — `b.telegraph / b.telegraphMax`), `bossInterrupt` (şok kırılma patlaması), `bossEnrage` (kırmızı aura), `bossDefeated`.
- **Füzyon VFX (`fusionTrigger.vfxEvent`):** `fusion_polar_storm`, `fusion_inferno_plague`, `fusion_godspear`, `fusion_bullet_tempest`, `fusion_mirror_citadel`, `fusion_supernova`, `fusion_crimson_harvest`, `fusion_eternal_echo`, `fusion_golden_apocalypse`, `fusion_soul_legion`.
- **Uzmanlık VFX:** `spec_*`, `ult_final_verdict`, `ult_tempest_descent`, `ult_citadel_dome`, `ult_time_dilation`, `ult_transmutation`, `ult_soul_harvest`.
- **Sunak Yolu VFX:** `shrine_bolt_chain`, `shrine_bolt_stun`, `shrine_sun_burn`, `shrine_sun_blast`, `shrine_moon_freeze`, `shrine_moon_dilation`.
- **Elit Görsel İşaretleri:** `b.elite === true` iken `b.affixes` içindeki renk (`ELITE_AFFIXES.colorHex`) ile halka/rozet çiz; `b.spectralActive` iken yarı saydamlık uygula; `b.commanderBuff > 0` iken hafif altın aura.

---

## 11. Yeni Kayıt ve Checkpoint Formatı

- `SAVE_VERSION = 7`, `CHECKPOINT_VERSION = 7`.
- `Save` yapısına yalnızca `runHistory: RunSummary[]` (max **20** öğe, `appendRunHistory` ile sınırlı) eklendi. Tüm eski alanlar (`crystals`, `best`, `levels`, `bag`, `equipped`, `records`, `daily`, `owned`, `kills`, `claimed`, `perk`, `maxHeat`) birebir korundu.
- **Eski Kayıt Yükleme:** `gameUI.ts` açılışta `save = migrateSave(JSON.parse(raw))` çağırarak v1–v6 kayıtlarını veri kaybı olmadan V7'ye yükseltebilir.
- **Checkpoint:** `pack(g)` `version: 7` ile tüm V7 alanlarını kaydeder; `resume(g, cp)` önce `g.resetV7State()` çalıştırıp ardından kayıtlı alanları ve `syncFusions(true)` durumunu geri yükler.

---

## 12. Bilinen Sorunlar ve Kısıtlar

1. **Paralel Codex Değişikliği (`src/rendering/world.ts:1128`):** `tsc --noEmit` çalıştırıldığında Codex'in aktif üzerinde çalıştığı `src/rendering/world.ts(1128,24)` satırında `Property 'magic' does not exist on type 'Sanctum'` hatası görülmektedir. Paralel kural gereği `src/rendering/` tarafına dokunulmamıştır; Codex'in `Sanctum` tipini eşitlemesi gerekir. `src/core/`, `src/entities/`, `src/data/` ve `tests/` içinde **0 TypeScript hatası** vardır.
2. **Non-Blocking Seçimler:** `features.blockOnSpecOffer` ve `features.blockOnShrineOffer` varsayılan `false` değerindedir. Codex UI modallarını eklediğinde bunları `true` yapabilir veya HUD üzerinden canlı seçim (non-blocking toast/dock) sunabilir.
3. **Mevcut UI Hız Senkronu:** `gameUI.ts` hız düğmesinde `g.setSpeed(speed)` çağrısı henüz eklenmemiştir (Codex entegrasyon listesinde yer alır).

---

## 13. Denge Simülasyonu ve Performans Benchmark Sonuçları

Tam raporlar: `tools/simulation/reports/v7-sim-report.md`, `v7-sim-report.json`, `v7-sim-summary.csv`.

### 601 Koşuluk V7.1 Kalibre Simülasyon Özeti (`--seeds=500`, 170.1 sn)
| Grup | Koşu | Zafer % | Ort. Dalga | Ort. Kristal | Ort. Füzyon | Hazine Yakalama |
| :--- |---:|---:|---:|---:|---:|---:|
| `beginner` (`meta0`) | 31 | 6.5% | 14.77 | 284 | 0.58 | 90.5% |
| `random` (`meta0`) | 31 | 0.0% | 13.65 | 245 | 0.48 | 71.4% |
| `auto` (`meta0`, pasif) | 31 | 16.1% | 16.48 | 359 | 0.87 | 98.6% |
| `economy` (`meta0`) | 31 | 19.4% | 16.06 | 341 | 1.03 | 100.0% |
| `shrine_active` (`meta0`) | 31 | 22.6% | 17.94 | 415 | 1.03 | 100.0% |
| `crit` (`meta0`) | 31 | 25.8% | 16.77 | 381 | 1.06 | 92.3% |
| `defense` (`meta0`) | 31 | 32.3% | 17.39 | 396 | 0.71 | 95.0% |
| `tier:meta0` (`optimized`) | 25 | 20.0% | 16.00 | 337 | 0.84 | 100.0% |
| `tier:early` (`meta2`) | 25 | 88.0% | 20.00 | 592 | 1.68 | 100.0% |
| `tier:mid` / `late` / `max` | 25 ea | 100.0% | 20.00 | 682–895 | 1.12–1.48 | 100.0% |
| `Heat 0 / 1 / 2` (`late`) | 20 ea | 100.0% | 20.00 | 740–1296 | 1.30–1.80 | 100.0% |
| `Heat 3` (`late`) | 20 | **70.0%** | 20.00 | 1542 | 1.45 | 100.0% |
| `Heat 4` (`late`) | 20 | **20.0%** | 18.95 | 1738 | 1.50 | 100.0% |
| `Heat 5` (`late`) | 20 | **0.0%** | 16.00 | 1497 | 0.80 | 100.0% |
| `Çetin` (`meta0`) | 31 | 6.5% | 15.35 | 301 | 1.10 | 100.0% |
| `Boss Akını` (`meta0` / `late`) | 31 ea | 0.0% / 100.0% | 6.13 / 10.00 | 166 / 507 | 0.55 / 1.23 | — |
| `Sonsuz` (`late`, W60 sınırı) | 15 | *(hayatta kalma)* | 47.13 | 3082 | 6.47 | 100.0% |

### Faz 9 Performans Benchmarkı (325 eş zamanlı düşman, 4× hız, 600 kare)
- **Ortalama kare süresi:** `0.295 ms` (**p95:** `2.502 ms`, **p99:** `5.259 ms`)
- **Tahmini simülasyon kapasitesi:** `3,396 FPS` (60 FPS hedefinin >50× üstünde)
- **Bellek (`heapUsed`):** `61.99 MB → 25.59 MB` (`Δ -36.4 MB` — bellek sızıntısı yok)
- **Sonsuz Mod Taşma Kontrolü:** Dalga 500 ve Dalga 1000 %100 sonlu (`bossHp: 79,665,882,978`, `upgradeCost: 1,000,000,000,000`, sıfır `NaN`/`Infinity`).

---

## 14. Codex'in Yapması Gereken Entegrasyonlar

1. **Kayıt Yükleme:** `src/ui/gameUI.ts` başlangıcında `migrateSave()` ile kayıt yüklemesini sarmala.
2. **Hız Senkronu:** `act("speed")` içinde `g.setSpeed(speed)` çağır (2×/3×/4× boss kesme penceresi otomatik genişler).
3. **Olay Dinleyicisi:** `g.onEvent((ev) => ...)` bağlayarak `bossTelegraph`, `bossPhaseChange`, `bossInterrupt`, `bossEnrage`, `fusionUnlocked`, `fusionTrigger`, `specOffer`, `shrineLevelUp`, `eliteSpawn` görsel/ses tepkilerini tetikle.
4. **Uzmanlık UI:** `g.specOffers.length > 0` olduğunda 3 uzmanlık kartı sun (`g.pickSpecialization(id)`), `g.specPathOffered` olduğunda 2 yol sun (`g.pickSpecPath("a" | "b")`), `g.specUltimateUnlocked` olduğunda HUD'da Nihai Yetenek düğmesi göster (`g.activateUltimate()`). İsteğe bağlı olarak `g.features.blockOnSpecOffer = true` aç.
5. **Sunak Geliştirme UI:** `g.shrineUpgradeOffers` boş değilken ilgili sunak düğmesinde parıltı/seçim açıp `g.pickShrinePath(idx, "a" | "b")` çağır.
6. **Boss Telgraf & Faz Barı:** `#boss` HUD'unda `boss.bossPhase`, `boss.telegraph / boss.telegraphMax` ve `boss.telegraphSkill` göster.
7. **Elit İşaretçileri:** `world.ts` düşman çiziminde `b.elite` / `b.affixes` renk halkalarını ve `b.spectralActive` saydamlığını bağla.
8. **Tur Sonu Analiz & Geçmiş:** `g.lastRunSummary` içinden `last10sDamageBy`, `deathCause`, `peakDps`, `avgDps`, `bossKillTimes`, `advice` ve `save.runHistory` (son 20 koşu) ekranını bağla.
9. **Sanctum Tip Düzeltmesi:** `src/rendering/world.ts:1128` (`Sanctum.magic`) tip uyuşmazlığını çöz ve nihai `vite build` / `outputs/Son-Muhur.html` paketini üret.
