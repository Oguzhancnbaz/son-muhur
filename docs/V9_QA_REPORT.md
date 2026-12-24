# Son Mühür V9 — Kadim Krallıklar QA Raporu

Tarih: 2026-12-22
Durum: **ONAYLANDI (Yeşil)** — 66/66 birim test, 0 TS hatası, V9 5-çözünürlük E2E ve mevcut regresyon testleri doğrulandı.

## 1. Birim & Entegrasyon Testleri (`vitest run`)
- **Toplam**: **66/66 PASS** (8 test dosyası)
  - `tests/v9.test.ts` (10/10): 7 krallık, 84 bölüm (70 ana + 14 gizli, 210 ana yıldız), BFS erişilebilirlik (sıfır kilitli ana bölüm), 14 V9 düşman, 7 elit, 8 yeni boss (3 aşama), 26 modifiyer, 22 bölüm içi olay, 24 Kadim Emanet + 6 sinerji + yuva/bonus limitleri, V8→V9 kayıt taşıma, export/import, bozuk kayıt yedekten kurtarma, çift ödül/sandık engeli, biyomun kozmetik temadan bağımsızlığı, checkpoint uyumu, 7-krallık zincirleme ilerleme.
  - `tests/v8.test.ts` (7/7), `tests/v7.test.ts` (11/11), `tests/game.test.ts` (11/11), `tests/cards.test.ts` (9/9), `tests/expansion.test.ts` (8/8), `tests/shrines.test.ts` (7/7), `tests/score.test.ts` (3/3).
- **TypeScript (`tsc --noEmit`)**: Exit **0** (sıfır hata).
- **Üretim Derlemesi (`vite build`)**: `dist/index.html` (**63,020.62 kB**, 992 modül).

## 2. Playwright E2E Doğrulaması
- **`tests/v9-e2e.mjs` (5 çözünürlük: `1920×1080`, `1366×768`, `1280×720`, `390×844`, `360×800`)**:
  - `errors`: **`[]`** (sıfır console/page error)
  - `overflowIssues`: **`[]`** (tüm 5 çözünürlükte yatay taşma yok)
  - Gerçek tarayıcı render FPS (SwiftShader headless `1366×768`): Menü **145 FPS**, Savaş **78 FPS**.
  - Türkçe karakterler ve tüm V9 panelleri (`Dünya Haritası`, `Kadim Emanetler`, `Krallık Ustalığı`, `Ayarlar`, `Savaş`) doğrulandı.
- **Mevcut E2E Regresyon Paketleri**:
  - `tests/smoke.mjs`: **PASS**
  - `tests/draft.mjs`: **PASS**
  - `tests/expansion.mjs`: **PASS**
  - `tests/integration.mjs`: **PASS** (`swarm 8, impact 12` hot-reload, offline atlas import, theme/wave/upgrade/purchase/crystal persistence passed).
  - `tests/load.mjs` (**Intel UHD Graphics Direct3D11, 340 düşman**): **PASS** — **98.5 FPS** ort. (`p95: 14 ms`), `final 139 FPS`, bellek sabit **`116 MB`** (sıfır sızıntı), hata **`[]`**.

## 3. QA Sırasında Yakalanan & Çözülen Gerçek Hatalar
1. **Dünya Haritası `.wmap-realms` üst üste binme hatası (`src/ui/worldMap.css`)**: Global `style.css` içindeki `header, footer { position: absolute; top: 4vh; }` ve `nav button { width: 43px; }` kuralları 7-krallık çubuğunu başlığın üstüne bindirip tıklamaları engelliyordu. `@ux-frontend` yüksek özgüllüklü overrides ile düzeltti; `02-world-map.png`, `03-stage-detail.png`, `15-mobile-390x844.png`, `16-mobile-360x800.png` üzerinde görsel olarak doğrulandı.
2. **Settings çift `<summary>` regresyonu (`src/ui/gameUI.ts`)**: Yeni "Kayıt Yedekle / İçe Aktar" bölümü `<details><summary>` kullandığı için `tests/integration.mjs`'in `locator("summary")` seçicisi strict-mode hatası verdi. `<div class="v9-save-io-box">` ile değiştirildi.
3. **Campaign boss kesme & `boss_interrupt` yıldız erişilebilirliği** (`@balance-architect` #102 raporu): `r3..r7` zorluk eğrisi, `2.8×`/`3.5×` boss HP, Campaign `interruptCd = 4.0s` ve ulaşılabilir `boss_interrupt` hedefleri uygulandı.

## 4. Görsel İnceleme & Küçük Cila Notları (`outputs/V9-Previews/`)
- `01-main-menu.png`: Çok net, yüksek kontrast, `Dünya Haritası ★ X / 210` primary CTA mükemmel.
- `02-world-map.png` / `03-stage-detail.png`: 7-krallık çubuğu, ada çizimleri, gizli geçitler, yıldızlar ve alt bar temiz.
- `13-ancient-relics.png` / `14-final-victory.png` (`Krallık Ustalığı`): Kart hiyerarşisi, nadirlik renkleri, kategori sekmeleri, sandık ve hikâye bölümü çok okunaklı.
- `15-mobile-390x844.png` / `16-mobile-360x800.png`: Sıfır taşma, rahat dokunmatik boşluk, yatay kaydırılabilir krallık çubuğu temiz.
- *Minör opsiyonel cila*: Bariyer aktifken (`+6 ◆ 229 / 229 · SV. 1`) üst-sol can rozetinde `SV.` metni `1`'den ayrı satıra kırılıyor (`white-space: nowrap` veya hafif genişlik artışı ile tek satırda kalabilir).
