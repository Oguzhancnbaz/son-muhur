# SON MÜHÜR V9 — KADİM KRALLIKLAR MİMARİ BELGESİ

**Sürüm:** V9.0 (Kadim Krallıklar)  
**Mimari Temel:** V8.0 (TypeScript + Vite Singlefile + PixiJS v8 + WebAudio + Anime.js)

---

## 1. Üst Düzey Katman Mimarisi

```
src/
├── data/                  # Veri odaklı içerik tanımları (sıfır DOM/render bağımlılığı)
│   ├── balance.json       # Çekirdek kule, dalga, yükseltme, meta ve ekonomi parametreleri
│   ├── realms.ts          # 7 Kadim Krallık (biyom, palet, harita bölgesi, yapılar, ustalık, sandık)
│   ├── stages.ts          # 84 Bölüm (70 ana + 14 gizli, 210 ana yıldız, harita düğümleri)
│   ├── modifiers.ts       # 26 Savaş Modifiyeri (yapılandırılmış etki parametreleri)
│   ├── campaignEvents.ts  # 22 Bölüm İçi Rastlantısal Olay (3'er risk/ödül seçimi)
│   ├── ancientRelics.ts   # 24 Kadim Emanet (4 kategori, 6 sinerji çifti, sert tavanlar)
│   ├── v9Enemies.ts       # 14 yeni normal düşman, 7 elit, 7 krallık boss'u + 1 gizli süper boss
│   ├── specializations.ts # 6 Kule Uzmanlığı (V7)
│   ├── fusions.ts         # 10 Efsanevi Kart Füzyonu + tek kaynaklı getFusionHints (V7/V8)
│   ├── elites.ts          # 10 Elit Affix + uyumsuz çift matrisi (V7)
│   ├── bossAI.ts          # 10 klasik boss 3 aşamalı AI (V7)
│   ├── routes.ts          # Mühür Yolları sözleşmeleri (V8)
│   └── shrineUpgrades.ts  # 3 sunak × 2 yol (V7)
├── entities/
│   └── index.ts           # Object Pool + Body.reset() (V1–V9 tüm durum alanları sıfırlanır)
├── core/
│   ├── game.ts            # Çekirdek 60 Hz simülasyon motoru (Mod 0–5 + Mod 6 Hikâye)
│   ├── campaign.ts        # Hikâye modu kuralları, yıldız değerlendirme, ustalık, emanet, V9 düşman/boss AI
│   ├── checkpoint.ts      # V9 kayıt taşıma (V1–V8 → V9), içe/dışa aktarma, yerel yedekleme/kurtarma
│   ├── events.ts          # Tip güvenli olay veriyolu (29 olay tipi: V7 + V8 + V9)
│   ├── grid.ts            # 8-yuvalı sıfır-tahsisli Spatial Hash Grid + forEach
│   ├── shrines.ts         # Sunak Q/W/E, Yankı, XP ve Üçlü Mühür
│   ├── routes.ts          # Sefer Mühür Yolları akışı
│   ├── v7Systems.ts       # Uzmanlık, Füzyon, Elit ve sonsuz taşma korumaları
│   └── analytics.ts       # Son 10 sn hasar, DPS, 20-koşu geçmişi ve ölüm danışmanı
├── rendering/
│   ├── biomeLayer.ts      # Kozmetik temadan bağımsız 7 biyom zemini + dinamik arena özellikleri
│   ├── world.ts           # PixiJS v8 sahne, V9 düşman/boss silüetleri, telgraf, adaptif yük
│   ├── sanctum.ts / seal.ts / atlas.ts
├── vfx/
│   └── fx.ts              # Adaptif parçacık havuzu, göz konforu uyumlu efektler
├── audio/
│   ├── score.ts           # Orkestral müzik motoru + Dünya Haritası müziği + 7 biyom ambiyansı + limiter
│   └── synth.ts           # Kanal kısıcı (throttle) ve ses tavanlı dinamik SFX motoru
└── ui/
    ├── worldMap.ts / worldMap.css # Yaşayan 2200×1200 interaktif Dünya Haritası + Bölüm Detay Paneli
    ├── gameUI.ts / v9.css # Ana menü, Emanetler, Ustalık, Olay modalı, Kayıt I/O, HUD
    └── progression.ts / journal.ts / paths.ts
```

---

## 2. Biyom ve Kozmetik Tema Ayrımı

- **Biyom (`g.activeBiome`):** Bölümün bulunduğu krallıktan gelir (`obsidian`, `grove`, `glacier`, `ash`, `clockwork`, `void`, `final_seal`). Zemin dokusu, çevresel animasyonlar, dinamik arena özelliği, biyom ambiyans sesi ve bölüm mekanikleri biyoma bağlıdır.
- **Kozmetik Tema (`themes[active]`):** Oyuncunun seçtiği görsel stil (`Antik Mürekkep`, `Obsidyen`, vb.). Savaş ortasında tema değiştirildiğinde yalnızca görsel palet/sprite stili güncellenir; bölümün mekanikleri, düşman istatistikleri, biyom kuralları ve ilerleme **değişmez**.

---

## 3. Yüzde Ölçekli İlerleme (Kısa vs Uzun Bölümler)

5–20 dalga arasında değişen 84 bölümde V7/V8 sistemleri dalga sayısına orantılı ölçeklenir:
- Uzmanlık seçimi: `Math.max(2, Math.round(limit * 0.25))`
- Uzmanlık yolu: `Math.max(4, Math.round(limit * 0.50))`
- Nihai yetenek: `Math.max(6, Math.round(limit * 0.75))`
- Kart draftı ve bölüm içi rastlantısal olaylar (`stage.eventWaves`) bölüm akışını kesintiye uğratmadan belirli eşiklerde açılır.
