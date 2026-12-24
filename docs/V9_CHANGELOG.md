# SON MÜHÜR V9 — KADİM KRALLIKLAR DEĞİŞİKLİK GÜNLÜĞÜ

**Sürüm:** V9.0 (Kadim Krallıklar)  
**Tarih:** 2026-12-22  
**Nihai Paket:** `outputs/Son-Muhur.html` (tek dosya, tamamen çevrimdışı)

---

## Yeni Ana Özellikler

### 1. 7 Krallık, 84 Bölüm & 210 Yıldız (Hikâye Modu — `mode = 6`)
- **7 Özgün Krallık (`src/data/realms.ts`):** Obsidyen Harabeleri, Zehirli Koruluk, Buzul Kalesi, Kül İmparatorluğu, Kayıp Mekanik Şehir, Boşluk Tapınağı, Son Mühür.
- **84 Veri Odaklı Bölüm (`src/data/stages.ts`):** 70 ana bölüm (`r1_s01..r7_s10`) + 14 gizli bölüm (`r1_x01..r7_x02`). 5–20 dalga arası dinamik uzunluk, yüzde ölçekli uzmanlık eşikleri (`%25 / %50 / %75`).
- **210 Ana Yıldız:** Her ana bölümde 3 bağımsız görev; yıldızlar farklı denemelerde birikir, asla kaybolmaz, aynı ödül ikinci kez verilmez. Ana ilerleme yıldız kasma zorunluluğuna bağlı değildir.

### 2. Yaşayan İnteraktif Dünya Haritası (`src/ui/worldMap.ts`, `worldMap.css`)
- `2200×1200` Canvas harita: 7 organik krallık adası, keşif sisi (`fog of war`), 10 animasyonlu arazi yapısı (volkan, meşale, bulut, nehir, kristal, dişli, portal, harabe, ağaç, kule), akan ışıklı Bezier yollar, kesikli gizli geçitler, oyuncu işareti, fare/tekerlek/dokunmatik pan & zoom, 7 krallık hızlı geçiş çubuğu.
- Zengin Bölüm Detay Paneli: Prosedürel özgün bölüm illüstrasyonu, hikâye, dalga/güç/rekor, boss önizlemesi & karşı oynama ipucu, düşman/modifiyer rozetleri, 3 yıldız görevi, ilk tamamlama ödülleri ve "Savaşa Başla".

### 3. Yeni Savaş Mekanikleri, Düşmanlar & Bosslar
- **14 Yeni Normal Düşman + 7 Krallık Eliti (`src/data/v9Enemies.ts`, `src/core/campaign.ts`):** Şifacı, Yanılsama Gölgesi, Siper Taşıyıcı, Sis Avcısı (görünmezlik), Tünel Kazıcı, Kül Doğuran, Çağırıcı Rahip, Sunak Sülüğü, Mermi Kırıcı, Hız Totemi, Buzul Bekçisi, Spor Taşıyıcı, Dişli Dron, Boşluk Gezgini.
- **7 Krallık Boss'u + 1 Gizli Süper Boss:** Malakor, Sylvara, Borealis, Ignivar, Chronos-IX, Xylaroth, **Arkhon (Son Mühür'ün Yiyicisi — özgün 6 krallık birleşimli final)** ve gizli süper boss **Kadim Mimar (`r7_x02`)**. Her biri 3 aşamalı, telgraflı, kesilebilir ve rehber kayıtlı.
- **26 Bölüm Modifiyeri (`src/data/modifiers.ts`), Dinamik Arena Özellikleri (`portal`, `power_zone`, `hazard_ground`, `ancient_pylon`, `resource_node`) ve 22 Bölüm İçi Rastlantısal Olay (`src/data/campaignEvents.ts`).**

### 4. Kadim Emanetler & Krallık Ustalığı
- **24 Kadim Emanet (`src/data/ancientRelics.ts`):** 4 kategori (Saldırı, Savunma, Ekonomi, Özel), 1–3 yuva, 6 sinerji çifti ve sert ekonomik tavanlar.
- **Krallık Ustalığı (`src/data/realms.ts`):** Her krallıkta 5 ustalık kademesi + kontrollü kalıcı bonuslar + tek seferlik Krallık Sandığı.

### 5. Temadan Bağımsız Biyom Görselleri & Dinamik Ses
- **Biyom Katmanı (`src/rendering/biomeLayer.ts`, `world.ts`, `fx.ts`):** 7 biyomun zemini, atmosferi ve dinamik arena öğeleri kozmetik temadan ayrıldı; savaşta tema değişse bile bölüm mekaniği bozulmaz. Göz konforu & Antik Mürekkep korumalı, 240+ düşmanda adaptif efekt kısıcı.
- **Ses & Müzik (`src/audio/score.ts`, `synth.ts`):** Dünya haritası müziği, 7 biyom ambiyans katmanı, Final Boss geçişi, master limiter ve 10 yeni SFX (`star`, `chest`, `realmDiscover`, `bossTelegraph`, `bossPhase`, `bossDeath`, `relicEquip`, `eventOpen`, `uiClick`, `mapMove`).

### 6. Kayıt Sistemi (`SAVE_VERSION = 9`), Kalibrasyon & Doğrulama
- Otomatik V1–V8 → V9 kayıt taşıma, dışa/içe aktarma, yerel yedekleme ve bozuk kayıt kurtarma (`src/core/checkpoint.ts`, `gameUI.ts`).
- 20.160 otomatik koşu (10.080 önce + 10.080 sonra) ile krallık zorluk eğrisi ve boss kesme süresi (`interruptCd 9s → 4s`, boss HP `2.8–3.5×`) kalibre edildi (`15 → 0` çok kolay bölüm, `210/210` ulaşılabilir ana yıldız).
- **66/66** Vitest, **0** TS hatası, **5/5** mevcut E2E + **5 çözünürlüklü** Playwright V9 E2E, Intel UHD Graphics 340 düşman **98.5 FPS** (`p95: 14 ms`).
