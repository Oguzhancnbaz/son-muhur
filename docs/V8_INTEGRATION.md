# SON MÜHÜR V8 — MÜHÜR YOLLARI ENTEGRASYON SÖZLEŞMESİ

**Sürüm:** V8.0 (Temel: V7.1)  
**Tarih:** 2026-12-22  
**Kapsam:** Yalnızca standart 20 dalgalık **Sefer** (`mode === 0`) modunda **Mühür Yolları (Seal Routes)** ve tüm modlarda salt okunur **Füzyon İpuçları (`getFusionHints`)**.

> **PARALEL GELİŞTİRME GARANTİSİ:** `src/ui/`, `src/rendering/`, `src/vfx/`, `src/audio/`, `src/themes/`, `public/`, `index.html`, paket dosyaları, `dist/` ve `outputs/` değiştirilmemiştir.  
> **`g.features.routes` varsayılan olarak `false`'tur.** Kapalıyken dalga akışı kilitlenmez ve V7.1 davranışı birebir korunur. Codex arayüzü bağladığında `g.features.routes = true` yaparak sistemi etkinleştirir.

---

## 1. TypeScript Tipleri ve API Sözleşmesi

### Rota Tipleri (`src/data/routes.ts`)
```ts
export type RouteKind = "safe" | "risky";

export type RouteObjective =
  | "survive"
  | "shrine_echoes"
  | "boss_interrupt"
  | "no_hp_loss_waves"
  | "elite_kills";

export interface RouteOffer {
  id: string;
  name: string;
  description: string;
  kind: RouteKind;
  startWave: number;
  endWave: number;
  objective: RouteObjective;
  target: number;
  rewardGold: number;
  rewardCrystals: number;
}

export interface ActiveRoute extends RouteOffer {
  progress: number;
  resolved: boolean;
}

export interface RouteResult {
  id: string;
  name: string;
  description: string;
  kind: RouteKind;
  startWave: number;
  endWave: number;
  objective: RouteObjective;
  target: number;
  progress: number;
  success: boolean;
  rewardGold: number;
  rewardCrystals: number;
  grantedGold: number;
  grantedCrystals: number;
}
```

### Füzyon İpucu Tipleri (`src/data/fusions.ts`)
```ts
export interface FusionConditionState {
  clauseId: string;
  label: string;
  met: boolean;
  candidateSatisfies: boolean;
}

export interface FusionHint {
  id: FusionId;
  name: string;
  enName: string;
  desc: string;
  active: boolean;
  metConditions: string[];
  missingConditions: string[];
  candidateSatisfies: string[];
  wouldUnlockNow: boolean;
  clauses: FusionConditionState[];
}
```

### `Game` Üzerindeki V8 Alanları ve Metodları (`src/core/game.ts`)
| Üye | Tip | Açıklama |
| :--- | :--- | :--- |
| `g.features.routes` | `boolean` (varsayılan `false`) | Mühür Yolları özellik bayrağı. `false` iken teklif açılmaz, dalga akışı bloklanmaz. |
| `g.routeOffers` | `RouteOffer[]` | Bekleyen rota seçenekleri (boş veya `[güvenli, riskli]` 2 seçenek). |
| `g.activeRoute` | `ActiveRoute \| null` | Aktif 5 dalgalık sözleşme ve anlık ilerlemesi (`progress`). |
| `g.routeHistory` | `RouteResult[]` | Koşu içinde tamamlanan veya başarısız olan rotaların kesin sonuçları. |
| `g.pickRoute(id: string)` | `boolean` | Bekleyen tekliften seçimi uygular. Geçersiz ID, boş teklif veya çift tıklamada `false` döner. |
| `g.getFusionHints(cardId?: number)` | `FusionHint[]` | Salt okunur, yan etkisiz, RNG tüketmeyen füzyon durum ve aday kart tahmini. |
| `g.getV7State()` | Snapshot | Geriye uyumlu şekilde `routeOffers`, `activeRoute`, `routeHistory` alanlarını da içerir. |
| `g.lastRunSummary?.routeHistory` | `RouteResult[] \| undefined` | Tur özetinde saklanan koşu rota geçmişi (eski V7 kayıt uyumluluğu için opsiyonel; `buildRunSummary()` daima dizi üretir). |

---

## 2. Türkçe Örnek Veri

### Örnek `g.routeOffers` (5. Dalga Sonrası — Dalga 6–10 İçin)
```json
[
  {
    "id": "safe_w6_10",
    "name": "Güvenli Mühür Yolu",
    "description": "6–10. dalgaları tamamla. Ek risk yok, sabit ganimet kazan.",
    "kind": "safe",
    "startWave": 6,
    "endWave": 10,
    "objective": "survive",
    "target": 5,
    "rewardGold": 75,
    "rewardCrystals": 8
  },
  {
    "id": "echo_pact_w6_10",
    "name": "Yankı Yemini",
    "description": "6–10. dalgalarda en az 2 başarılı Sunak Yankısı (en az 1 düşmana vuran) tetikle. Başarısızlıkta ek ödül verilmez.",
    "kind": "risky",
    "startWave": 6,
    "endWave": 10,
    "objective": "shrine_echoes",
    "target": 2,
    "rewardGold": 150,
    "rewardCrystals": 18
  }
]
```

### Örnek Riskli Sözleşme Havuzu (`src/data/routes.ts`)
| Sözleşme | Objective | Kural & Kalkan/İyileşme Tanımı | Eleme Kuralı |
| :--- | :--- | :--- | :--- |
| **Yankı Yemini** (`echo_pact`) | `shrine_echoes` | Sunak Yankısı en az 1 canlı düşmana isabet ettiğinde `+1` ilerler. | Her zaman erişilebilir (`mode === 0`). |
| **Mühür Kırıcı Sözleşmesi** (`breaker_pact`) | `boss_interrupt` | Aşama sonu boss'unun (`W10 / W15 / W20`) telgraf/kesme penceresini Sunak Yankısı ile kesince tamamlanır. | `features.bossAI === false` ise elenir. |
| **Kusursuz Savunma** (`unscathed_pact`) | `no_hp_loss_waves` | Bir dalgada **kule canı (`g.life`) hiç azalmazsa** dalga sonunda `+1` ilerler. **Bariyerin tamamen emdiği hasar can kaybı sayılmaz.** Dalga içinde can kaybettikten sonra iyileşmek o dalgayı kurtarmaz. | Her zaman erişilebilir. |
| **Elit Avı** (`hunter_pact`) | `elite_kills` | Aşama aralığında `b.elite === true` olan düşman öldürüldüğünde `+1` ilerler. | `features.elites === false` ise elenir. |

> **Tekrarsızlık Kuralı:** 3 aşamada (W5, W10, W15 sonrası) aynı riskli sözleşme ailesi (`echo_pact`, `breaker_pact`, `unscathed_pact`, `hunter_pact`) asla tekrar önerilmez.  
> **Risk Kuralı:** Riskli yol seçildiğinde güvenli yol ödülünden vazgeçilir. Başarısızlıkta ek ödül verilmez (`grantedGold: 0, grantedCrystals: 0`), ancak oyuncunun kazanmış olduğu altın veya kristal asla geri alınmaz.

---

## 3. Seçim Sırası ve Olay Akışı

### Aşama Bazlı Seçim Sırası (`mode === 0`, `features.routes === true`)
1. **Dalga 5, 10 veya 15 tamamlandığında (`phase = "break"`):**
   - Önce varsa **Kart Draftı** (`g.offers`, ör. W10) tamamlanır.
   - Ardından varsa **Uzmanlık / Yol Seçimi** (`g.specOffers` W5, `g.specPathOffered` W10) tamamlanır.
   - Ardından varsa **Sunak Geliştirme Seçimi** (`g.shrineUpgradeOffers`) tamamlanır.
   - Yukarıdaki tüm bekleyen seçimler boşaldığı anda `g.routeOffers` açılır ve `routeOffered` olayı yayınlanır.
   - `g.routeOffers.length > 0` iken dalga arası sayacı (`delay`) ve `g.next()` bekletilir.
2. **Oyuncu `g.pickRoute(id)` çağırdığında:**
   - `g.activeRoute` oluşturulur, `g.routeOffers` boşaltılır, `routeChosen` olayı yayınlanır ve sonraki dalga devam eder.
3. **Sözleşme aktifken (`startWave..endWave`):**
   - İlerleme yalnızca `progress` gerçekte arttığında `routeProgress` olayını üretir (aynı değerde tekrar tetiklenmez).
4. **Sözleşme bitişinde (`endWave` tamamlandığında — W10, W15 veya W20):**
   - **Dalga 20 dahil:** Son boss ve dalga temizlendiğinde `activeRoute` **tur özeti (`RunSummary`) ve `finish(true)` kalıcı kaydından ÖNCE tam bir kez** sonuçlandırılır; başarıda `rewardGold` ve `reward(rewardCrystals)` verilir, `routeResolved` yayınlanır.
   - **Dalga 20'de yeni rota teklifi açılmaz.**
   - **Yenilgi (`finish(false)`) durumunda:** Aktif rota hâlâ çözülmemişse `success: false, grantedGold: 0, grantedCrystals: 0` ile bir kez kapatılır ve `routeResolved` yayınlanır.

### Yeni `V7Event` Olayları (`src/core/events.ts`)
| Olay (`ev.type`) | Ne Zaman Üretilir | Payload |
| :--- | :--- | :--- |
| `routeOffered` | 2 seçenek açıldığında (yalnızca 1 kez) | `{ type: "routeOffered", wave: number, offers: RouteOffer[] }` |
| `routeChosen` | Geçerli `pickRoute(id)` çağrısında | `{ type: "routeChosen", route: ActiveRoute }` |
| `routeProgress` | `activeRoute.progress` değeri gerçekten değiştiğinde | `{ type: "routeProgress", id: string, objective: RouteObjective, progress: number, target: number, completed: boolean }` |
| `routeResolved` | Rota `endWave` bitiminde veya yenilgide tam 1 kez çözülünce | `{ type: "routeResolved", result: RouteResult }` |

---

## 4. Örnek Kullanım (Codex UI Entegrasyonu)

```ts
// 1. UI hazır olduğunda özellik bayrağını aç
g.features.routes = true;

// 2. Olaylara abone ol (veya ekran yeniden açıldığında doğrudan state oku)
const off = g.onEvent((ev) => {
  if (ev.type === "routeOffered") renderRouteModal(ev.offers);
  if (ev.type === "routeChosen") renderActiveRouteBadge(ev.route);
  if (ev.type === "routeProgress") updateRouteProgressBar(ev.progress, ev.target);
  if (ev.type === "routeResolved") showRouteResultToast(ev.result);
});

// UI reload / yeniden açılma senaryosu — doğrudan state'ten oku:
if (g.routeOffers.length > 0) renderRouteModal(g.routeOffers);
else if (g.activeRoute) renderActiveRouteBadge(g.activeRoute);

// 3. Seçim anı (çift tıklama ve geçersiz ID güvenlidir)
const ok = g.pickRoute(selectedOffer.id);

// 4. Draft ekranında aday kart için füzyon tahmini (tamamen salt okunur)
for (const cardId of g.offers) {
  const hints = g.getFusionHints(cardId);
  const unlocks = hints.filter((h) => h.wouldUnlockNow);
  const advances = hints.filter((h) => !h.active && !h.wouldUnlockNow && h.candidateSatisfies.length > 0);
  renderCardFusionBadges(cardId, unlocks, advances);
}
```

---

## 5. Determinizm, Kayıt ve Doğruluk Kuralları
- **Ayrık Rota RNG'si:** Rota teklifleri `(runSeed, stage)` üzerinden saf deterministik hash ile seçilir; `g.rand()` veya `g.roll()` akışını **asla tüketmez**. Aynı seed + aynı girdiler aynı rota tekliflerini üretir ve temel düşman/kart rastgeleliği V7.1 ile birebir aynı kalır.
- **Kayıt & Checkpoint:** `CHECKPOINT_VERSION = 8`, `SAVE_VERSION = 7` (aynı kayıt anahtarı korunur). Eski v1–v7.1 checkpoint'ler `resume()` ile yüklendiğinde geçmiş dalgalar için geriye dönük teklif açılmaz; bekleyen teklif, aktif rota, ilerleme, kullanılan riskli sözleşme aileleri ve geçmiş tam olarak korunur.
- **Çift Ödül Koruması:** `activeRoute.resolved` bayrağı ve `resolvedRouteStages` kaydı; çift tıklama, 4× hız, yeniden yükleme veya yeniden başlatmada aynı aşamanın iki kez ödüllendirilmesini engeller.

---

## 6. Denge Ölçümü ve Doğrulama Özeti

- **Testler:** `npm.cmd test` → **56/56 PASS** (7 test dosyası; yeni `tests/v8.test.ts` 7/7 dahil).
- **TypeScript:** `.\node_modules\.bin\tsc.cmd --noEmit` → **0 hata (exit 0)** (hem core hem paralel UI/rendering katmanı temiz).
- **Simülasyon Raporları (V7 raporları korundu):**
  - Ayar öncesi: `tools/simulation/reports/v8-sim-before.{json,csv,md}` (1.860 koşu)
  - Ayar sonrası: `tools/simulation/reports/v8-sim-report.{json,md}`, `tools/simulation/reports/v8-sim-summary.csv` (1.860 koşu)

### Eşleşmiş 100-Seed Karşılaştırma (Ayar Öncesi → Ayar Sonrası)
Uygulanan en küçük veri temelli ayar (`src/data/balance.json` yalnızca 4 meta adımı + `hit()` çift boss ölümü re-entrancy düzeltmesi):
- `meta[0]` Saldırı `0.06 → 0.045`, `meta[1]` Savunma `0.10 → 0.075`, `meta[2]` Ekonomi `0.07 → 0.05`, `meta[3]` Seri ateş `0.025 → 0.02`.

| Grup (`n=100`) | Önce Zafer % | Sonra Zafer % | Ölüm Dalga | Süre | Kr/dk | Rota Başarı % | Füzyon | İlk Füzyon W |
| :--- |---:|---:|---:|---:|---:|---:|---:|---:|
| `v7.1\|meta0` | 20.0% | **20.0%** | 16.05 | 360.5s | 61.0 | — | 1.78 | 6.83 |
| `v8_safe\|meta0` | 24.0% | **26.0%** | 16.22 | 368.6s | 66.0 | 69.8% | 1.87 | 6.72 |
| `v8_risky\|meta0` | 23.0% | **23.0%** | 16.49 | 371.0s | 68.3 | 56.5% | 1.89 | 7.15 |
| `v7.1\|early` | 78.0% | **73.0%** | 19.44 | 416.9s | 82.2 | — | 2.38 | 8.29 |
| `v8_safe\|early` | 82.0% | **72.0%** | 19.29 | 416.1s | 87.1 | 90.5% | 2.43 | 8.38 |
| `v8_risky\|early` | 86.0% | **72.0%** | 18.75 | 412.1s | 89.2 | 63.1% | 2.36 | 8.21 |
| `v7.1\|mid` | 100.0% | **100.0%** | — | 407.3s | 101.2 | — | 2.40 | 8.54 |
| `v8_safe\|mid` | 100.0% | **100.0%** | — | 407.6s | 107.5 | 100.0% | 2.40 | 8.54 |
| `v8_risky\|mid` | 100.0% | **100.0%** | — | 406.9s | 111.7 | 69.7% | 2.40 | 8.54 |

### Meta Sıçrama İzolasyonu (100 Seed, Ayar Öncesi → Sonrası)
`meta0` (%20) → `early` (%78→%73) sıçramasının ana kaynağı tek bir düğüm değil, 21 meta düğümünün (özellikle **Saldırı dalı** `%20→%43/45` ve 3 ana dalın çarpımsal birikimi `all_meta2_no_gear: %71→%64`) aynı anda seviye 2'ye çıkmasıdır. İlk seviyeler hâlâ net hissedilir (`meta0_dmg_only` %27, `meta1_only_hp` %29, `economy_meta2` %32, `defense_meta2` %33, `gear0_only` %31).

### Diğer Modlar & Heat Korumaları (`n=40`)
- `Çetin meta0`: **%27.5** | `Boss Akını late`: **%100.0** | `Heat 3 late`: **%67.5** | `Heat 4 late`: **%27.5**.
