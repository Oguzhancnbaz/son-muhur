# SON MÜHÜR V9 — KADİM KRALLIKLAR İÇERİK KATALOĞU

Bu katalog `src/data/realms.ts`, `src/data/stages.ts`, `src/data/modifiers.ts`, `src/data/campaignEvents.ts` ve `src/data/ancientRelics.ts` modüllerindeki tüm V9 sefer içeriğinin kesin envanteridir.

## Özet Sayılar

| Kategori | Adet | Not |
| --- | ---: | --- |
| Kadim Krallıklar (Biyomlar) | **7** | Temadan bağımsız 7 biyom, her birinde 5 ustalık seviyesi ve 1 krallık sandığı |
| Ana Sefer Bölümleri | **70** | 7 krallık × 10 bölüm (`r1_s01` – `r7_s10`), yıldız engeli olmadan doğrusal ilerleme |
| Gizli Bölümler | **14** | 7 krallık × 2 gizli bölüm (`r1_x01` – `r7_x02`), `r7_x02` gizli süper boss içerir |
| Toplam Oynanabilir Bölüm | **84** | `2200 × 1200` Dünya Haritası üzerinde bağlantılı yerleşim |
| Ana Yıldız Hedefleri | **210** | Her bölümde 3 özgün yıldız (+42 gizli bölüm yıldızı = 252 toplam) |
| Savaş Modifiyerleri | **26** | Tüm 26 modifiyer en az bir bölümde aktif olarak kullanılır |
| Bölüm İçi Rastgele Olaylar | **22** | Her olayda 3 somut risk/ödül seçimi (sıfır yer tutucu) |
| Kadim Emanetler | **24** | 4 kategoride 6'şar emanet + 6 sinerji çifti, sert üst sınır korumalı |

---

## 1. Yedi Kadim Krallık (`src/data/realms.ts`)

### 1. Obsidyen Harabeleri (`r1` · Biyom: `obsidian`)
- **Alt Başlık:** İlk Mühür'ün Kırıldığı Kadim Sınır
- **Hikâye:** Yüzyıllar önce mühür taşı ilk kez burada çatladı. Mor kristal damarlarıyla örülü yıkık kuleler, uyanan gölgelerin dünyaya sızdığı eşik oldu.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `obsidian_arcane`
- **Elit Muhafız / Krallık Boss'u:** `obsidian_crusher` / `rb_obsidian`
- **Gizli Bölümler:** `r1_x01`, `r1_x02`
- **Krallık Sandığı:** Obsidyen Harabe Sandığı — **120 Kristal** + **Obsidyen Prizma** (`obsidian_prism`)
- **Harita Bölgesi:** Merkez `(290, 860)`, Yarıçap `(225, 215)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Harabe Kâşifi | Obsidyen Harabeleri'ni keşfet | +%1 Altın | +20 |
| 2 | Eşik Savunucusu | İlk 3 bölümü tamamla | +%1 Azami Can | +35 |
| 3 | Kırıcı Avcısı | 5. bölümdeki Obsidyen Ezen'i yen | +%1 Hasar | +55 |
| 4 | İlk Mühür Bekçisi | 10. bölümdeki Krallık Boss'unu yen | +%1,5 Bariyer | +85 |
| 5 | Obsidyen Üstadı | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +140 |

### 2. Zehirli Koruluk (`r2` · Biyom: `grove`)
- **Alt Başlık:** Köklerin Altında Soluyan Veba
- **Hikâye:** Bir zamanlar kutsal şifa ormanı olan koruluk, toprağa sızan karanlık özle dönüştü. Dev kökler ve yeşil spor bulutları, yaralı düşmanları bile yeniden ayağa kaldırır.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `grove`
- **Elit Muhafız / Krallık Boss'u:** `blight_matriarch` / `rb_grove`
- **Gizli Bölümler:** `r2_x01`, `r2_x02`
- **Krallık Sandığı:** Zehirli Koruluk Sandığı — **150 Kristal** + **Zümrüt Kök** (`emerald_root`)
- **Harita Bölgesi:** Merkez `(345, 335)`, Yarıçap `(230, 205)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Koruluk İzci | Zehirli Koruluk'u keşfet | +%1 Azami Can | +25 |
| 2 | Spor Temizleyici | İlk 3 bölümü tamamla | +%1 Altın | +40 |
| 3 | Ana Kök Kıran | 5. bölümdeki Veba Ana'yı yen | +%1,5 Hasar | +65 |
| 4 | Veba Söndüren | 10. bölümdeki Krallık Boss'unu yen | +%1,5 Azami Can | +100 |
| 5 | Koruluk Hâkimi | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +160 |

### 3. Buzul Kalesi (`r3` · Biyom: `glacier`)
- **Alt Başlık:** Sonsuz Ayazın Kırılmaz Hisarı
- **Hikâye:** Kuzey zirvelerine oyulmuş donmuş burçlarda zaman bile yavaşlar. Buz zırhıyla yürüyen muhafızlar yavaşlatma büyülerine direnir ve kuleyi tipinin içine hapseder.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `winter`
- **Elit Muhafız / Krallık Boss'u:** `glacier_colossus` / `rb_glacier`
- **Gizli Bölümler:** `r3_x01`, `r3_x02`
- **Krallık Sandığı:** Buzul Kalesi Sandığı — **180 Kristal** + **Buzul Kalkanı** (`frost_aegis`)
- **Harita Bölgesi:** Merkez `(880, 235)`, Yarıçap `(245, 180)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Ayaz Yolcusu | Buzul Kalesi'ni keşfet | +%1 Bariyer | +30 |
| 2 | Kırağı Yaran | İlk 3 bölümü tamamla | +%1 Hasar | +50 |
| 3 | Dev Buzkıran | 5. bölümdeki Buzul Devi'ni yen | +%1,5 Bariyer | +75 |
| 4 | Kale Fatihi | 10. bölümdeki Krallık Boss'unu yen | +%1,5 Hasar | +120 |
| 5 | Mutlak Sıfır Üstadı | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +185 |

### 4. Kül İmparatorluğu (`r4` · Biyom: `ash`)
- **Alt Başlık:** Lav Yarıklarının Alevli Tahtı
- **Hikâye:** Çökmüş ateş krallığının külleri hâlâ sönmedi. Yükselen ısı dalgaları ve ölümünde patlayan kor varlıklar, savunmanın tek bir an bile gevşemesine izin vermez.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `ember`
- **Elit Muhafız / Krallık Boss'u:** `magma_juggernaut` / `rb_ash`
- **Gizli Bölümler:** `r4_x01`, `r4_x02`
- **Krallık Sandığı:** Kül İmparatorluğu Sandığı — **210 Kristal** + **Kor Çekirdeği** (`ember_core`)
- **Harita Bölgesi:** Merkez `(1465, 255)`, Yarıçap `(245, 185)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Kül Yürüyücüsü | Kül İmparatorluğu'nu keşfet | +%1 Hasar | +35 |
| 2 | Kor Söndüren | İlk 3 bölümü tamamla | +%1,5 Altın | +55 |
| 3 | Magma Yıkan | 5. bölümdeki Magma Ezicisi'ni yen | +%1,5 Azami Can | +85 |
| 4 | İmparatorluk Kıran | 10. bölümdeki Krallık Boss'unu yen | +%2 Hasar | +140 |
| 5 | Kül ve Alev Üstadı | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +210 |

### 5. Kayıp Mekanik Şehir (`r5` · Biyom: `clockwork`)
- **Alt Başlık:** Durmayan Çarkların Pirinç Labirenti
- **Hikâye:** Kadim mühendislerin inşa ettiği altın şehir, efendileri yok olduktan sonra bile kendi kendine işlemeyi sürdürdü. Enerji kalkanlı otomatlar ve aşırı yüklenen devreler her dalgada tempo değiştirir.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `brass`
- **Elit Muhafız / Krallık Boss'u:** `aether_automaton` / `rb_clockwork`
- **Gizli Bölümler:** `r5_x01`, `r5_x02`
- **Krallık Sandığı:** Mekanik Şehir Sandığı — **240 Kristal** + **Kronos Çarkı** (`chronos_gear`)
- **Harita Bölgesi:** Merkez `(1875, 600)`, Yarıçap `(215, 225)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Çark Kâşifi | Kayıp Mekanik Şehir'i keşfet | +%1,5 Altın | +40 |
| 2 | Devre Bozucu | İlk 3 bölümü tamamla | +%1,5 Bariyer | +65 |
| 3 | Otomat Sökücü | 5. bölümdeki Eter Otomatı'nı yen | +%1,5 Hasar | +100 |
| 4 | Baş Mühendis Avcısı | 10. bölümdeki Krallık Boss'unu yen | +%2 Altın | +165 |
| 5 | Zaman Çarkı Üstadı | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +240 |

### 6. Boşluk Tapınağı (`r6` · Biyom: `void`)
- **Alt Başlık:** Yıldızların Arasındaki Kırık Eşik
- **Hikâye:** Gerçekliğin ince kabuğunun yırtıldığı bu kozmik mabette yön kavramı bükülür. Portallardan süzülen ve aniden yan açılara ışınlanan varlıklar savunmanın tüm kör noktalarını sınar.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `cosmos`
- **Elit Muhafız / Krallık Boss'u:** `rift_archon` / `rb_void`
- **Gizli Bölümler:** `r6_x01`, `r6_x02`
- **Krallık Sandığı:** Boşluk Tapınağı Sandığı — **280 Kristal** + **Boşluk Merceği** (`void_lens`)
- **Harita Bölgesi:** Merkez `(1510, 955)`, Yarıçap `(245, 175)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Yarık Gözcüsü | Boşluk Tapınağı'nı keşfet | +%1,5 Kristal | +45 |
| 2 | Boyut Sabitleyici | İlk 3 bölümü tamamla | +%1,5 Hasar | +75 |
| 3 | Yarık Hükümdarı Avcısı | 5. bölümdeki Yarık Arkonu'nu yen | +%2 Bariyer | +115 |
| 4 | Boşluk Susturucu | 10. bölümdeki Krallık Boss'unu yen | +%2 Azami Can | +190 |
| 5 | Kozmik Mühür Üstadı | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +270 |

### 7. Son Mühür (`r7` · Biyom: `final_seal`)
- **Alt Başlık:** Altı Krallığın Yakınsadığı Kalp
- **Hikâye:** Obsidyen, koruluk, buzul, kül, çark ve boşluk burada tek bir gerçeklik kırılmasında birleşir. Son Mühür'ün Yiyicisi uyanırken, tüm seferin kaderi bu son mabette yazılır.
- **Önerilen Kozmetik Tema (yalnızca görsel öneri):** `moon`
- **Elit Muhafız / Krallık Boss'u:** `seal_breaker` / `rb_final_seal`
- **Gizli Bölümler:** `r7_x01`, `r7_x02`
- **Krallık Sandığı:** Son Mühür Kraliyet Sandığı — **360 Kristal** + **Son Mühür Tacı** (`final_seal_crown`)
- **Harita Bölgesi:** Merkez `(940, 690)`, Yarıçap `(255, 205)` · 5 yer imi

| Ustalık | Unvan | Koşul | Kalıcı Bonus | Kristal |
| :---: | --- | --- | --- | ---: |
| 1 | Son Eşik Tanığı | Son Mühür diyarını keşfet | +%1,5 Hasar | +60 |
| 2 | Yakınsama Muhafızı | İlk 3 bölümü tamamla | +%2 Azami Can | +95 |
| 3 | Mühür Kıran Avcısı | 5. bölümdeki Mühür Kıran'ı yen | +%2 Bariyer | +140 |
| 4 | Son Mühür'ün Kurtarıcısı | 10. bölümdeki Arkhon'u yen | +%2 Hasar | +250 |
| 5 | Kadim Krallıklar Efsanesi | Bu krallıktaki 30 ana yıldızın tümünü kazan | +%2 Kristal | +350 |

---

## 2. 84 Sefer Bölümü (`src/data/stages.ts`)

Ana sefer bölümleri yalnızca bir önceki ana bölümün tamamlanmasını ister (yıldız kasma duvarı yoktur). Gizli bölümler komşu bölüm + toplam yıldız eşiğiyle açılır.

### Obsidyen Harabeleri (`r1`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r1_s01` | Eğitim | **Kırık Eşik** | 5 | 0.55 | 50 | — | Yok | Yok | Bölümü %85+ canla bitir / En az 3 dalgada hiç can kaybetme | +20 kr |
| `r1_s02` | Eğitim | **Mor Damar Yolu** | 6 | 0.62 | 65 | — | Yok | Obsidyen Damarı | En az 12 kritik vuruş yap / Bölümü %80+ canla bitir | +22 kr |
| `r1_s03` | Eğitim | **Yankı Avlusu** | 7 | 0.70 | 80 | — | Obsidyen Yankısı | Yankı Sütunu | En az 2 Sunak Yankısı tetikle / 165 saniyeden kısa sürede bitir | +25 kr |
| `r1_s04` | Normal | **Siper Geçidi** | 8 | 0.78 | 95 | — | Demir Falanks | Kadim Nişan Çemberi | En az 20 kritik vuruş yap / En az 5 dalgada hiç can kaybetme | +28 kr |
| `r1_s05` | Elit | **Kırıcının Meydanı** | 12 | 0.88 | 115 | Elit:`obsidian_crusher` | Çifte Elit | Mühür Direği | En az 2 elit düşman yen / Bölümü %75+ canla bitir | +45 kr · Emanet: Harabe Siperi |
| `r1_s06` | Normal | **Gölge Sütunları** | 9 | 0.92 | 130 | — | Karanlık Sis | Çatlak Obsidyen | En az 3 Sunak Yankısı tetikle / En fazla 4 kart alarak kazan | +32 kr |
| `r1_s07` | Normal | **Sisli Siperler** | 10 | 0.98 | 145 | — | Hızlı Yürüyüş, Altın Yağmuru | Terk Edilmiş Kasa | En az 450 altın topla / En az 6 dalgada hiç can kaybetme | +35 kr |
| `r1_s08` | Elit | **Taş Muhafız Kemeri** | 13 | 1.05 | 165 | Elit:`obsidian_crusher` + Boss:`boss0` | Kanlı Ay | Mühür Odağı | Boss yeteneğini en az 1 kez kes / En az 2 elit düşman yen | +48 kr |
| `r1_s09` | Normal | **Çatlak Obelisk Yokuşu** | 10 | 1.10 | 180 | — | Mana Fırtınası | Kırık Obelisk | En az 4 Sunak Yankısı tetikle / Bölümü %70+ canla bitir | +40 kr |
| `r1_s10` | Boss | **Obsidyen Tahtı** | 15 | 1.15 | 205 | Elit:`obsidian_crusher` + Boss:`rb_obsidian` | Obsidyen Yankısı, Kristal Taşkını | İlk Mühür Sunağı | Boss'u 55 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +80 kr · Emanet: Sunak Çanı · Tema: `obsidian_arcane` |
| `r1_x01` | Gizli | **Gizli Mahzen: Altın Damarı** | 10 | 1.05 | 155 | — | Altın Yağmuru, Hızlı Yürüyüş | Eski Lonca Kasası | En az 750 altın topla / 190 saniyeden kısa sürede bitir | +55 kr |
| `r1_x02` | Gizli | **Kırık Çan Kulesi** | 12 | 1.25 | 225 | Elit:`obsidian_crusher` + Boss:`boss6` | Kanlı Ay, Obsidyen Yankısı | Çatlak Çan | Boss'u 50 saniye içinde yen / Bölümü %75+ canla bitir | +75 kr · Emanet: Tüccar Mührü |

### Zehirli Koruluk (`r2`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r2_s01` | Normal | **Kök Sınırı** | 9 | 1.18 | 220 | — | Zehirli Sporlar | Spor Yatağı | Bölümü %80+ canla bitir / En az 25 kritik vuruş yap | +40 kr |
| `r2_s02` | Normal | **Yeraltı Kökleri** | 9 | 1.24 | 235 | — | Hızlı Yürüyüş | Berrak Kök Halkası | En az 5 dalgada hiç can kaybetme / 200 saniyeden kısa sürede bitir | +42 kr |
| `r2_s03` | Normal | **Zümrüt Bataklık** | 10 | 1.30 | 250 | — | Kutsal Topraklar | Reçine Çukuru | Zehir elementiyle kazan / Bölümü %75+ canla bitir | +45 kr |
| `r2_s04` | Normal | **Sülük Deresi** | 10 | 1.37 | 265 | — | Sessiz Sunaklar | Arınma Taşı | En az 3 Sunak Yankısı tetikle / En az 30 kritik vuruş yap | +48 kr |
| `r2_s05` | Elit | **Veba Ana'nın Kovuğu** | 12 | 1.44 | 285 | Elit:`blight_matriarch` | Zehirli Sporlar, Çifte Elit | Veba Çekirdeği | En az 2 elit düşman yen / Bölümü %75+ canla bitir | +60 kr |
| `r2_s06` | Normal | **Gölge Dalları** | 10 | 1.50 | 300 | — | Karanlık Sis, Arkan Çılgınlık | Güneş Sızıntısı | En az 6 dalgada hiç can kaybetme / En fazla 5 kart alarak kazan | +50 kr |
| `r2_s07` | Normal | **Dikenli Geçit** | 11 | 1.56 | 318 | — | Aynalı Düşmanlar, Sunak Bereketi | Şifa Kökü | Bölümü %80+ canla bitir / En az 1 Füzyon sinerjisi aç | +54 kr |
| `r2_s08` | Elit | **Örümcek Kraliçe Yuvası** | 13 | 1.63 | 335 | Elit:`blight_matriarch` + Boss:`boss1` | Ödül Avı | Zümrüt Öz Damarı | Boss'u 50 saniye içinde yen / En az 2 elit düşman yen | +70 kr · Emanet: Kristal Şişe |
| `r2_s09` | Normal | **Soluyan Orman** | 11 | 1.69 | 355 | — | Zehirli Sporlar, Altın Yağmuru | Boğucu Batak | En az 700 altın topla / En az 40 kritik vuruş yap | +58 kr |
| `r2_s10` | Boss | **Kadim Ağacın Kalbi** | 16 | 1.75 | 380 | Elit:`blight_matriarch` + Boss:`rb_grove` | Zehirli Sporlar, Kutsal Topraklar | İlk Filiz Sunağı | Boss'u 60 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +100 kr · Emanet: Spor Buhurdanı · Tema: `grove` |
| `r2_x01` | Gizli | **Unutulmuş Kök Tapınağı** | 11 | 1.55 | 310 | — | Zehirli Sporlar, Sunak Bereketi | Arı Kök Sunağı | En az 5 Sunak Yankısı tetikle / En az 6 dalgada hiç can kaybetme | +70 kr |
| `r2_x02` | Gizli | **Zümrüt Engerek İni** | 12 | 1.85 | 410 | Elit:`blight_matriarch` + Boss:`boss7` | Kırılgan Cephe, Zehirli Sporlar | Zehirli İn | Boss'u 55 saniye içinde yen / En az 45 kritik vuruş yap | +95 kr · Emanet: Zehirli Diş |

### Buzul Kalesi (`r3`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r3_s01` | Normal | **Ayaz Köprüsü** | 10 | 1.80 | 400 | — | Buzul Zırhı | Donmuş Zemin | Bölümü %80+ canla bitir / En az 35 kritik vuruş yap | +56 kr |
| `r3_s02` | Normal | **Kırağı Kuleleri** | 10 | 1.87 | 420 | — | Buzul Çağı | Isı Meşalesi | Ateş elementiyle kazan / En az 6 dalgada hiç can kaybetme | +58 kr |
| `r3_s03` | Normal | **Kristal Yarık** | 10 | 1.94 | 440 | — | Demir Falanks | Saf Buz Kristali | En az 4 Sunak Yankısı tetikle / 220 saniyeden kısa sürede bitir | +60 kr |
| `r3_s04` | Normal | **Tipi Avlusu** | 11 | 2.02 | 460 | — | Karanlık Sis, Zaman Kırılması | Rüzgâr Kırıcı | En az 45 kritik vuruş yap / Bölümü %75+ canla bitir | +62 kr |
| `r3_s05` | Elit | **Buzul Devi'nin Burcu** | 13 | 2.10 | 485 | Elit:`glacier_colossus` | Buzul Çağı, Çifte Elit | Kırılma Noktası | En az 3 elit düşman yen / Bölümü %75+ canla bitir | +78 kr |
| `r3_s06` | Normal | **Donmuş Aynalar** | 11 | 2.17 | 505 | — | Aynalı Düşmanlar, Mana Fırtınası | Buz Prizması | En az 1 Füzyon sinerjisi aç / En az 7 dalgada hiç can kaybetme | +65 kr |
| `r3_s07` | Normal | **Kuzey Cephaneliği** | 11 | 2.24 | 525 | — | Altın Yağmuru, Buzul Zırhı | Garnizon Sandığı | En az 900 altın topla / En fazla 5 kart alarak kazan | +68 kr |
| `r3_s08` | Elit | **Buzul Kraliyet Köprüsü** | 14 | 2.31 | 550 | Elit:`glacier_colossus` + Boss:`boss2` | Kanlı Ay, Buzul Çağı | Ayaz Fırtınası | Boss yeteneğini en az 1 kez kes / En az 3 elit düşman yen | +88 kr · Emanet: Ufuk Usturlabı |
| `r3_s09` | Normal | **Sonsuz Kırağı Merdiveni** | 12 | 2.38 | 575 | — | Kristal Taşkını, Buzul Zırhı | Yıldız Hizası | En az 5 Sunak Yankısı tetikle / Bölümü %75+ canla bitir | +72 kr |
| `r3_s10` | Boss | **Mutlak Sıfır Tahtı** | 17 | 2.45 | 605 | Elit:`glacier_colossus` + Boss:`rb_glacier` | Buzul Çağı, Mana Fırtınası | Kuzey Mühür Taşı | Boss'u 65 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +125 kr · Emanet: Buzul Mızrağı · Tema: `winter` |
| `r3_x01` | Gizli | **Donmuş Gözlemevi** | 12 | 2.25 | 530 | — | Aynalı Düşmanlar, Buzul Çağı | Kutup Merceği | En az 60 kritik vuruş yap / Bölümü %75+ canla bitir | +90 kr |
| `r3_x02` | Gizli | **Kuzey Lonca Kasası** | 13 | 2.60 | 640 | Elit:`glacier_colossus` + Boss:`boss8` | Ödül Avı, Buzul Zırhı | Buzul Kasası | En az 1150 altın topla / En az 3 elit düşman yen | +120 kr · Emanet: Lonca Defteri |

### Kül İmparatorluğu (`r4`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r4_s01` | Normal | **Kül Sınırı** | 10 | 2.52 | 625 | — | Kor Isısı | Lav Çatlağı | Bölümü %75+ canla bitir / En az 50 kritik vuruş yap | +70 kr |
| `r4_s02` | Normal | **Hız Totemleri Vadisi** | 10 | 2.60 | 645 | — | Hızlı Yürüyüş, Volkanik Patlama | Kor Ocağı | Buz elementiyle kazan / 230 saniyeden kısa sürede bitir | +72 kr |
| `r4_s03` | Normal | **Magma Tünelleri** | 11 | 2.68 | 665 | — | Kırılgan Cephe | Magma Gayzeri | En az 6 dalgada hiç can kaybetme / En az 4 Sunak Yankısı tetikle | +75 kr |
| `r4_s04` | Normal | **Dökümhane Avlusu** | 11 | 2.76 | 690 | — | Altın Yağmuru, Kor Isısı | Erimiş Hazine Kanalı | En az 1100 altın topla / En az 1 Füzyon sinerjisi aç | +78 kr |
| `r4_s05` | Elit | **Magma Ezicisinin Çukuru** | 13 | 2.84 | 715 | Elit:`magma_juggernaut` | Volkanik Patlama, Çifte Elit | Lav Havuzu | En az 3 elit düşman yen / Bölümü %75+ canla bitir | +95 kr |
| `r4_s06` | Normal | **Kül Fırtınası Köprüsü** | 11 | 2.92 | 740 | — | Zaman Kırılması, Kanlı Ay | Kül Paratoneri | En az 60 kritik vuruş yap / En az 7 dalgada hiç can kaybetme | +80 kr |
| `r4_s07` | Normal | **Kızgın Sütunlar** | 12 | 3.00 | 765 | — | Arkan Çılgınlık, Kor Isısı | Kızgın Nişan | En az 5 Sunak Yankısı tetikle / En fazla 5 kart alarak kazan | +84 kr |
| `r4_s08` | Elit | **Ateş Lordunun Kapısı** | 14 | 3.08 | 790 | Elit:`magma_juggernaut` + Boss:`boss3` | Ödül Avı, Volkanik Patlama | İmparatorluk Hazinesi | Boss'u 55 saniye içinde yen / En az 3 elit düşman yen | +105 kr · Emanet: Ocak Haracı |
| `r4_s09` | Normal | **Obsidyen Lav Yolu** | 12 | 3.16 | 815 | — | Kor Isısı, Kristal Taşkını | Krater Kenarı | En az 1 Füzyon sinerjisi aç / Bölümü %70+ canla bitir | +90 kr |
| `r4_s10` | Boss | **Kül İmparatoru'nun Krateri** | 18 | 3.25 | 850 | Elit:`magma_juggernaut` + Boss:`rb_ash` | Volkanik Patlama, Kor Isısı | Soğutma Rünü | Boss'u 70 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +150 kr · Tema: `ember` |
| `r4_x01` | Gizli | **Körüklenen Ocak** | 12 | 3.00 | 770 | — | Kor Isısı, Zaman Kırılması | Alev Fırını | 225 saniyeden kısa sürede bitir / En az 1 Füzyon sinerjisi aç | +110 kr |
| `r4_x02` | Gizli | **Yanmaz Elçi Mezarı** | 14 | 3.40 | 890 | Elit:`magma_juggernaut` + Boss:`boss3` | Volkanik Patlama, Kanlı Ay | Kül Anıtı | Boss yeteneğini en az 1 kez kes / Bölümü %75+ canla bitir | +145 kr · Emanet: Kül Pelerini |

### Kayıp Mekanik Şehir (`r5`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r5_s01` | Normal | **Pirinç Kapı** | 11 | 3.34 | 875 | — | Çark Aşırı Yükü | Senkron Çarkı | Bölümü %75+ canla bitir / En az 65 kritik vuruş yap | +88 kr |
| `r5_s02` | Normal | **Saat Kulesi Bulvarı** | 11 | 3.43 | 900 | — | Zaman Kırılması | Sarkaç Sütunu | Yıldırım elementiyle kazan / 235 saniyeden kısa sürede bitir | +92 kr |
| `r5_s03` | Normal | **Eter İletkenleri** | 11 | 3.52 | 925 | — | Demir Falanks, Mana Fırtınası | Eter Kondansatörü | En az 5 Sunak Yankısı tetikle / En az 7 dalgada hiç can kaybetme | +95 kr |
| `r5_s04` | Normal | **Yansıma Laboratuvarı** | 12 | 3.61 | 950 | — | Aynalı Düşmanlar, Çark Aşırı Yükü | Kalibrasyon Merceği | En az 70 kritik vuruş yap / Bölümü %75+ canla bitir | +98 kr |
| `r5_s05` | Elit | **Eter Otomatı Dökümü** | 14 | 3.70 | 980 | Elit:`aether_automaton` | Çifte Elit, Çark Aşırı Yükü | Sigorta Kulesi | En az 3 elit düşman yen / En az 1 Füzyon sinerjisi aç | +118 kr |
| `r5_s06` | Normal | **Sessiz Dişli Odası** | 12 | 3.79 | 1005 | — | Sessiz Sunaklar, Altın Yağmuru | Altın Dişli Presi | En az 1350 altın topla / Bölümü %75+ canla bitir | +102 kr |
| `r5_s07` | Normal | **Buhar Türbinleri** | 12 | 3.88 | 1030 | — | Kor Isısı, Arkan Çılgınlık | Basınç Valfi | En az 6 Sunak Yankısı tetikle / En fazla 6 kart alarak kazan | +106 kr |
| `r5_s08` | Elit | **Büyük Saat Meydanı** | 15 | 3.97 | 1060 | Elit:`aether_automaton` + Boss:`boss4` | Ödül Avı, Çark Aşırı Yükü | Ana Zemberek | Boss yeteneğini en az 1 kez kes / En az 3 elit düşman yen | +130 kr · Emanet: Pirinç Tekrarlayıcı |
| `r5_s09` | Normal | **Çekirdek Asansörü** | 12 | 4.06 | 1090 | — | Zaman Kırılması, Kristal Taşkını | Aşırı Yük Bobini | En az 7 dalgada hiç can kaybetme / En az 80 kritik vuruş yap | +112 kr |
| `r5_s10` | Boss | **Baş Çark Tapınağı** | 18 | 4.15 | 1130 | Elit:`aether_automaton` + Boss:`rb_clockwork` | Çark Aşırı Yükü, Mana Fırtınası | Zaman Kilit Taşı | Boss'u 72 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +175 kr · Tema: `brass` |
| `r5_x01` | Gizli | **Sarkaç Test Odası** | 13 | 3.85 | 1020 | — | Çark Aşırı Yükü, Zaman Kırılması | Hassas Dişli Odası | En az 85 kritik vuruş yap / En az 7 dalgada hiç can kaybetme | +135 kr |
| `r5_x02` | Gizli | **Eter Kubbesi Çekirdeği** | 14 | 4.35 | 1180 | Elit:`aether_automaton` + Boss:`boss4` | Demir Falanks, Çifte Elit | Eter Kubbe Jeneratörü | Boss'u 65 saniye içinde yen / En az 4 elit düşman yen | +170 kr · Emanet: Eter Kabuğu |

### Boşluk Tapınağı (`r6`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r6_s01` | Normal | **Yırtık Eşik** | 11 | 4.25 | 1160 | — | Boşluk Bükülmesi | Kozmik Yarık | Bölümü %75+ canla bitir / En az 75 kritik vuruş yap | +110 kr |
| `r6_s02` | Normal | **Portal Galerisi** | 11 | 4.35 | 1190 | — | Kaotik Portallar | Çifte Portal | Karanlık elementiyle kazan / 245 saniyeden kısa sürede bitir | +114 kr |
| `r6_s03` | Normal | **Yıldız Aynası** | 12 | 4.45 | 1220 | — | Aynalı Düşmanlar, Boşluk Bükülmesi | Astral Odak | En az 1 Füzyon sinerjisi aç / En az 7 dalgada hiç can kaybetme | +118 kr |
| `r6_s04` | Normal | **Sessiz Yıldız Geçidi** | 12 | 4.55 | 1255 | — | Sessiz Sunaklar, Kaotik Portallar | Sessizlik Kıran | En az 5 Sunak Yankısı tetikle / Bölümü %75+ canla bitir | +122 kr |
| `r6_s05` | Elit | **Yarık Arkonu'nun Mihrabı** | 14 | 4.65 | 1290 | Elit:`rift_archon` | Çifte Elit, Boşluk Bükülmesi | Arkon Yarığı | En az 3 elit düşman yen / En az 85 kritik vuruş yap | +145 kr |
| `r6_s06` | Normal | **Kırık Zaman Çemberi** | 12 | 4.75 | 1320 | — | Zaman Kırılması, Kanlı Ay | Zaman Yavaşlatıcı | En az 7 dalgada hiç can kaybetme / En fazla 6 kart alarak kazan | +128 kr |
| `r6_s07` | Normal | **Astral Hazine Yarığı** | 12 | 4.85 | 1355 | — | Altın Yağmuru, Kristal Taşkını | Yıldız Kuyusu | En az 1600 altın topla / En az 6 Sunak Yankısı tetikle | +135 kr |
| `r6_s08` | Elit | **Gölge İmparatoru'nun Eşiği** | 15 | 4.95 | 1390 | Elit:`rift_archon` + Boss:`boss5` | Kaotik Portallar, Ödül Avı | İmparator Yarığı | Boss'u 65 saniye içinde yen / En az 4 elit düşman yen | +160 kr · Emanet: Taşkınlık İletkeni |
| `r6_s09` | Normal | **Sonsuzluk Köprüsü** | 12 | 5.05 | 1430 | — | Boşluk Bükülmesi, Arkan Çılgınlık | Yıldız Çapası | En az 2 Füzyon sinerjisi aç / Bölümü %75+ canla bitir | +142 kr |
| `r6_s10` | Boss | **Boşluk Mabedi** | 19 | 5.15 | 1480 | Elit:`rift_archon` + Boss:`rb_void` | Kaotik Portallar, Boşluk Bükülmesi | Kozmik Kalp | Boss'u 78 saniye içinde yen / Boss yeteneğini en az 1 kez kes | +210 kr · Tema: `cosmos` |
| `r6_x01` | Gizli | **Yıldızlararası Çatlak** | 14 | 4.85 | 1360 | — | Kaotik Portallar, Kristal Taşkını | Yıldız Çatlağı | En az 6 Sunak Yankısı tetikle / En az 2 Füzyon sinerjisi aç | +165 kr |
| `r6_x02` | Gizli | **Tutulma Kılıcı Mabedi** | 15 | 5.35 | 1540 | Elit:`rift_archon` + Boss:`boss5` | Boşluk Bükülmesi, Kanlı Ay, Aynalı Düşmanlar | Tutulma Çemberi | Boss'u 68 saniye içinde yen / En az 100 kritik vuruş yap | +205 kr · Emanet: Tutulma Kılıcı |

### Son Mühür (`r7`) — 10 Ana + 2 Gizli Bölüm

| ID | Tür | Bölüm Adı | Dalga | Zorluk | Güç | Elit / Boss | Modifiyerler | Arena Özelliği | Yıldız 2 & 3 | İlk Zafer |
| --- | :---: | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |
| `r7_s01` | Normal | **Altı Eşik Kapısı** | 11 | 5.28 | 1520 | — | Mühür Yakınsaması | İlk Üçlü Sütun | Bölümü %75+ canla bitir / En az 90 kritik vuruş yap | +140 kr |
| `r7_s02` | Normal | **Kül ve Çark Kavşağı** | 11 | 5.40 | 1560 | — | Kor Isısı, Çark Aşırı Yükü | Aşırı Yük Çatlağı | Işık elementiyle kazan / 255 saniyeden kısa sürede bitir | +145 kr |
| `r7_s03` | Normal | **Kırık Gerçeklik Koridoru** | 12 | 5.52 | 1600 | — | Kaotik Portallar, Karanlık Sis | Gerçeklik Çatlağı | En az 6 Sunak Yankısı tetikle / En az 7 dalgada hiç can kaybetme | +150 kr |
| `r7_s04` | Normal | **Mühürlü Kütüphane Avlusu** | 12 | 5.65 | 1645 | — | Mana Fırtınası, Demir Falanks | Kadim Bilgelik Çemberi | En az 2 Füzyon sinerjisi aç / Bölümü %75+ canla bitir | +155 kr |
| `r7_s05` | Elit | **Mühür Kıran'ın Meydanı** | 15 | 5.78 | 1690 | Elit:`seal_breaker` | Çifte Elit, Mühür Yakınsaması | Mabet Kalbi Taşı | En az 4 elit düşman yen / Bölümü %75+ canla bitir | +185 kr · Emanet: Mabet Kalbi |
| `r7_s06` | Normal | **Yansıyan Kırık Ayna** | 12 | 5.90 | 1735 | — | Aynalı Düşmanlar, Sunak Bereketi | Altın Reflektör | En az 100 kritik vuruş yap / En az 7 dalgada hiç can kaybetme | +165 kr |
| `r7_s07` | Normal | **Yakınsama Hazinesi** | 12 | 6.02 | 1785 | — | Altın Yağmuru, Zaman Kırılması, Kanlı Ay | Kadim Hazine Çekirdeği | En az 2000 altın topla / En fazla 6 kart alarak kazan | +172 kr |
| `r7_s08` | Elit | **Yıkım Habercileri** | 16 | 6.14 | 1840 | Elit:`seal_breaker` + Boss:`boss9` | Mühür Yakınsaması, Ödül Avı | Ejder Yarığı | Boss'u 75 saniye içinde yen / En az 4 elit düşman yen | +205 kr |
| `r7_s09` | Normal | **Altı Mühür'ün Çemberi** | 12 | 6.26 | 1900 | — | Kristal Taşkını, Arkan Çılgınlık | Altı Krallık Odağı | En az 7 Sunak Yankısı tetikle / Bölümü %75+ canla bitir | +190 kr |
| `r7_s10` | Boss | **Son Mühür: Arkhon'un Tahtı** | 20 | 6.40 | 2000 | Elit:`seal_breaker` + Boss:`rb_final_seal` | Mühür Yakınsaması, Mana Fırtınası | Son Mühür Çekirdeği | Arkhon'u 90 saniye içinde yen / Arkhon yeteneğini en az 2 kez kes | +350 kr · Tema: `moon` |
| `r7_x01` | Gizli | **Altı Krallık Arenası** | 15 | 6.00 | 1800 | Elit:`seal_breaker` | Çifte Elit, Ödül Avı, Mana Fırtınası | Şampiyonlar Çemberi | En az 5 elit düşman yen / Bölümü %75+ canla bitir | +230 kr |
| `r7_x02` | Gizli | **Kadim Mimar'ın Ebedi Salonu** | 16 | 6.80 | 2200 | Elit:`seal_breaker` + Boss:`sb_eternal_architect` | Mühür Yakınsaması, Kaotik Portallar, Kristal Taşkını | Ebedi Mimarlık Çekirdeği | Kadim Mimar'ı 95 saniye içinde yen / Kadim Mimar yeteneğini en az 2 kez kes | +400 kr · Emanet: Yıldız Kasası · Tema: `ancient_ink` |

---

## 3. 26 Savaş Modifiyeri (`src/data/modifiers.ts`)

| # | ID | Ad | Açıklama | Efekt Bayrakları |
| ---: | --- | --- | --- | --- |
| 1 | `blood_moon` | **Kanlı Ay** | Düşman saldırısı +%25, hızı +%10 artar; kazanılan altın +%20, kristal +%15 yükselir. | `enemyDmgMult:1.25`, `enemySpdMult:1.1`, `goldMult:1.2`, `crystalMult:1.15` |
| 2 | `mana_storm` | **Mana Fırtınası** | Sunak ve Şok Dalgası bekleme süreleri %30 kısalır; düşman canı +%18 artar. | `shrineCdMult:0.7`, `burstCdMult:0.7`, `enemyHpMult:1.18` |
| 3 | `ice_age` | **Buzul Çağı** | Düşmanlar yavaşlatmaya %45 direnç kazanır ve %15 daha dayanıklı olur; kristal +%15 artar. | `slowResist:0.45`, `enemyHpMult:1.15`, `crystalMult:1.15` |
| 4 | `double_elite` | **Çifte Elit** | Elit dalgalarda ek elit düşman belirir; ödül altını +%25 ve kristal +%20 artar. | `eliteBonus:1`, `goldMult:1.25`, `crystalMult:1.2` |
| 5 | `dark_mist` | **Karanlık Sis** | Görüş daralır ve kule menzili %14 azalır; düşmanlar %18 daha fazla altın bırakır. | `towerRangeMult:0.86`, `goldMult:1.18` |
| 6 | `gold_rain` | **Altın Yağmuru** | Tüm düşmanlar %35 daha fazla altın bırakır, ancak %12 daha hızlı ilerler. | `goldMult:1.35`, `enemySpdMult:1.12` |
| 7 | `volcanic_eruption` | **Volkanik Patlama** | Arenada dönemsel lav patlamaları oluşur; süreli hasarlar +%25 güçlenir, kristal +%15 artar. | `periodicHazard:true`, `dotMult:1.25`, `crystalMult:1.15` |
| 8 | `mirror_foes` | **Aynalı Düşmanlar** | Düşmanlar alınan hasarın %8'ini kuleye yansıtır; buna karşılık %20 ek altın bırakır. | `reflectPct:0.08`, `goldMult:1.2` |
| 9 | `time_fracture` | **Zaman Kırılması** | Kule atış hızı +%22 ve düşman hareket hızı +%22 artar; tempo hızlanır. | `towerRateMult:1.22`, `enemySpdMult:1.22` |
| 10 | `silent_shrines` | **Sessiz Sunaklar** | Dönemsel susturma nabızları sunak beklemesini %25 uzatır; kristal kazancı +%25 artar. | `silencePulse:true`, `shrineCdMult:1.25`, `crystalMult:1.25` |
| 11 | `chaotic_portals` | **Kaotik Portallar** | Dalga ortasında açılan portallardan yan açılardan akın gelir; altın +%20, kristal +%15 artar. | `portalWaves:true`, `goldMult:1.2`, `crystalMult:1.15` |
| 12 | `sacred_grounds` | **Kutsal Topraklar** | Kule çevresindeki kutsal alan dönemsel iyileşme sağlar; düşman canı +%15 artar. | `healingZone:true`, `enemyHpMult:1.15` |
| 13 | `obsidian_resonance` | **Obsidyen Yankısı** | Mor kristaller Şok Dalgası süresini %20 kısaltır; düşman hasarı +%12 yükselir. | `burstCdMult:0.8`, `enemyDmgMult:1.12` |
| 14 | `toxic_spores` | **Zehirli Sporlar** | Zehir ve yakma etkileri %35 daha güçlü işler; düşman canı +%14 artar. | `dotMult:1.35`, `enemyHpMult:1.14` |
| 15 | `frost_armor` | **Buzul Zırhı** | Düşmanlar +%20 can ve %30 yavaşlatma direnci taşır; ancak %10 daha yavaş yürür. | `enemyHpMult:1.2`, `slowResist:0.3`, `enemySpdMult:0.9` |
| 16 | `ember_heat` | **Kor Isısı** | Savaş uzadıkça artan ısı hem kule atış hızını (+%15) hem düşman hasarını (+%18) yükseltir. | `heatBuildup:true`, `towerRateMult:1.15`, `enemyDmgMult:1.18` |
| 17 | `clockwork_overdrive` | **Çark Aşırı Yükü** | Mekanik ritim atış hızını +%18 ve menzili +%8 artırır; düşman canı +%18 büyür. | `towerRateMult:1.18`, `towerRangeMult:1.08`, `enemyHpMult:1.18` |
| 18 | `void_warp` | **Boşluk Bükülmesi** | Portallar ve ani hızlanmalar düşman hızını +%15 artırır; Şok Dalgası %18 daha çabuk dolar. | `portalWaves:true`, `enemySpdMult:1.15`, `burstCdMult:0.82` |
| 19 | `seal_convergence` | **Mühür Yakınsaması** | Altı krallığın gücü çakışır: düşman canı +%22, hasarı +%15; kristal ödülü +%30 artar. | `enemyHpMult:1.22`, `enemyDmgMult:1.15`, `crystalMult:1.3`, `periodicHazard:true` |
| 20 | `crystal_surge` | **Kristal Taşkını** | Bölüm kristal kazancı +%30 artar; düşmanlar %16 daha yüksek canla gelir. | `crystalMult:1.3`, `enemyHpMult:1.16` |
| 21 | `rapid_march` | **Hızlı Yürüyüş** | Düşmanlar %20 daha hızlı hücum eder, ancak canları %10 daha düşüktür. | `enemySpdMult:1.2`, `enemyHpMult:0.9` |
| 22 | `iron_phalanx` | **Demir Falanks** | Düşman canı +%26 yükselir, hareket hızı %12 düşer; altın kazancı +%18 artar. | `enemyHpMult:1.26`, `enemySpdMult:0.88`, `goldMult:1.18` |
| 23 | `arcane_frenzy` | **Arkan Çılgınlık** | Sunak bekleme süresi %22 kısalır ve süreli hasarlar +%20 artar; düşman hasarı +%15 yükselir. | `shrineCdMult:0.78`, `dotMult:1.2`, `enemyDmgMult:1.15` |
| 24 | `bounty_hunt` | **Ödül Avı** | Ek elit hedefler sahaya iner; yenilen her düşman %28 daha fazla altın bırakır. | `eliteBonus:1`, `goldMult:1.28` |
| 25 | `glass_battlefield` | **Kırılgan Cephe** | Düşman canı %18 azalır, ancak saldırıları %35 daha yıkıcı hale gelir. | `enemyHpMult:0.82`, `enemyDmgMult:1.35` |
| 26 | `shrine_blessing` | **Sunak Bereketi** | Sunak beklemesi %20 kısalır ve kule alanı can yeniler; ek elit düşmanlar belirir. | `shrineCdMult:0.8`, `healingZone:true`, `eliteBonus:1` |

---

## 4. 22 Bölüm İçi Olay (`src/data/campaignEvents.ts`)

| # | ID | Başlık | Krallık | Seçenekler |
| ---: | --- | --- | --- | --- |
| 1 | `mysterious_merchant` | **Gizemli Tüccar** | Evrensel | **Kadim Parşömeni Al** (dengeli): -75 Altın · 1 rastgele kart kazan. <br> **Mühürlü Alet Takımı** (güvenli): -60 Altın · 1 ücretsiz kule yükseltmesi ve %15 bariyer. <br> **Kül Tozunu Sat** (riskli): +110 Altın kazan, ancak sıradaki dalga Zırhlı Akın olur. |
| 2 | `cursed_chest` | **Lanetli Sandık** | Evrensel | **Zincirleri Kır** (riskli): +25 Kristal ve +90 Altın · Sıradaki dalgada 1 ek elit belirir. <br> **Özünü Dikkatle Çek** (güvenli): +10 Kristal ve sunak bekleme süreleri sıfırlanır. <br> **Kanla Mühürle** (riskli): -%15 Can · 1 ücretsiz kart ve 2 dalga hasar artışı. |
| 3 | `wounded_sentinel` | **Yaralı Muhafız** | Evrensel | **İksir Paylaş** (güvenli): -55 Altın · +%25 Can yenile ve %25 bariyer al. <br> **Sancağı Kuleye Dik** (dengeli): 2 dalga boyunca hasar artışı ve %15 bariyer kazan. <br> **Kırık Silahları Topla** (riskli): +85 Altın ve 1 ücretsiz yükseltme, ancak sıradaki dalga Hız Fırtınası olur. |
| 4 | `ancient_altar` | **Kadim Sunak** | Evrensel | **Can Özü Sun** (riskli): -%18 Can · 3 dalga hasar artışı ve sunak bekleme sıfırlaması. <br> **Ahenk Kur** (güvenli): Sunak bekleme süreleri sıfırlanır ve +%15 Can yenilenir. <br> **Sunak Parçalarını Sök** (dengeli): +20 Kristal · Sıradaki dalga Mühür Fırtınası olur. |
| 5 | `lost_mage` | **Kaybolmuş Büyücü** | Evrensel | **Zaman Hızlandırması** (riskli): 3 dalga atış hızı artışı, ancak sıradaki dalga Sürü Taşkını olur. <br> **Koruma Kubbesi** (güvenli): %30 Bariyer ve sunak bekleme sıfırlaması kazan. <br> **Tılsım Öğren** (dengeli): -50 Altın · 1 ücretsiz kart ve +8 Kristal. |
| 6 | `dimensional_rift` | **Boyutsal Yarık** | Evrensel | **Yarığın İçine Uzan** (riskli): +30 Kristal · 1 ek elit düşman sahaya iner. <br> **Yarığı Mühürle** (güvenli): +12 Kristal ve %20 bariyer kazan. <br> **Akımı Kuleye Yönlendir** (dengeli): 2 dalga atış hızı artışı ve 1 ücretsiz yükseltme. |
| 7 | `obsidian_monolith` | **Obsidyen Dikilitaş** | `r1`, `r7` | **Yemini Tekrarla** (güvenli): 2 dalga hasar artışı ve %20 bariyer. <br> **Kristal Damarını Yont** (dengeli): +18 Kristal ve +60 Altın · Sıradaki dalga Zırhlı Akın olur. <br> **Dikilitaşı Parçala** (riskli): 1 ücretsiz kart ve sunak sıfırlama · -%12 Can. |
| 8 | `spore_spring` | **Zümrüt Pınar** | `r2`, `r7` | **Pınardan Şifa Çek** (güvenli): +%30 Can yenile ve %15 bariyer kazan. <br> **Özü Mermilere Kat** (dengeli): 3 dalga hasar artışı · -%10 Can. <br> **Pınarı Damıt** (riskli): +16 Kristal ve +75 Altın · Sıradaki dalga Sürü Taşkını olur. |
| 9 | `frozen_armory` | **Donmuş Cephanelik** | `r3`, `r7` | **Buzu Erit ve Kuşan** (güvenli): 1 ücretsiz yükseltme ve 2 dalga hasar artışı. <br> **Garnizon Kasasını Aç** (riskli): +130 Altın · Sıradaki dalgada 1 ek elit belirir. <br> **Buz Siperlerini Al** (güvenli): %35 Bariyer ve +%10 Can. |
| 10 | `lava_crucible` | **Lav Pota Ocağı** | `r4`, `r7` | **Mermileri Tavla** (dengeli): -65 Altın · 3 dalga hasar artışı ve 1 ücretsiz yükseltme. <br> **Cüruftan Altın Süz** (dengeli): +125 Altın · Sıradaki dalga Hazine Akını olur. <br> **Fırını Körüklendir** (riskli): 1 ücretsiz kart ve +18 Kristal · -%16 Can. |
| 11 | `clockwork_workshop` | **Otomat Atölyesi** | `r5`, `r7` | **Hız Dişlisi Tak** (güvenli): 3 dalga atış hızı artışı ve 1 ücretsiz yükseltme. <br> **Kapasitörü Boşalt** (dengeli): Sunak sıfırlama, %25 bariyer ve +15 Kristal · Sıradaki dalga Hız Fırtınası. <br> **Atölyeyi Sök** (riskli): +145 Altın · 1 ek elit belirir. |
| 12 | `void_mirror` | **Boşluk Aynası** | `r6`, `r7` | **Yansımayı Çağır** (riskli): 2 dalga hasar ve 2 dalga atış hızı artışı · -%14 Can. <br> **Kalıbı Kopyala** (dengeli): 1 ücretsiz kart kazan · Sıradaki dalga Mühür Fırtınası olur. <br> **Aynayı Kır** (güvenli): +22 Kristal ve %20 bariyer. |
| 13 | `smuggler_caravan` | **Kaçakçı Kervanı** | Evrensel | **Mühürlü Sandık Satın Al** (dengeli): -90 Altın · 1 ücretsiz kart ve 1 ücretsiz yükseltme. <br> **Geçiş Harcı Al** (güvenli): +95 Altın kazan. <br> **Kervanı Koru** (riskli): +140 Altın ve +15 Kristal · Sıradaki dalgada 1 ek elit belirir. |
| 14 | `starfall_crater` | **Yıldız Düşüşü Krateri** | Evrensel | **Çekirdeği Çıkar** (dengeli): +26 Kristal · Sıradaki dalga Hazine Akını olur. <br> **Yıldız Enerjisini Em** (güvenli): Sunak bekleme sıfırlaması ve 2 dalga atış hızı artışı. <br> **Göktaşı Zırhı Dök** (dengeli): %35 Bariyer ve 1 ücretsiz yükseltme · -50 Altın. |
| 15 | `forgotten_library` | **Unutulmuş Kütüphane** | Evrensel | **Savaş Tomarını Oku** (güvenli): 1 ücretsiz kart kazan. <br> **Sunak Şemalarını İncele** (güvenli): Sunak bekleme sıfırlaması, +12 Kristal ve %15 bariyer. <br> **Yasaklı Cildi Aç** (riskli): 3 dalga hasar artışı ve +20 Kristal · Sıradaki dalga Zırhlı Akın. |
| 16 | `abandoned_ballista` | **Terk Edilmiş Mancınık** | Evrensel | **Yayları Kuleye Bağla** (güvenli): 3 dalga atış hızı artışı. <br> **Demiri Erit** (güvenli): +105 Altın ve %15 bariyer. <br> **Ağır Salvo Hazırla** (dengeli): 2 dalga hasar artışı ve 1 ücretsiz yükseltme · -40 Altın. |
| 17 | `wandering_alchemist` | **Gezgin Simyacı** | Evrensel | **Altın İksiri İç** (güvenli): +%35 Can yenile ve 1 ücretsiz yükseltme · -70 Altın. <br> **Kararsız Karışımı Dene** (riskli): 3 dalga hasar ve 2 dalga hız artışı · -%18 Can. <br> **Kül ve Spor Takas Et** (güvenli): +90 Altın ve +10 Kristal. |
| 18 | `echoing_obelisk` | **Yankılanan Dikilitaş** | Evrensel | **Yankıyı Güçlendir** (dengeli): Sunak sıfırlama ve 2 dalga hasar artışı · Sıradaki dalga Mühür Fırtınası. <br> **Titreşimi Dindir** (güvenli): +%20 Can yenile ve %20 bariyer. <br> **Akını Üzerine Çek** (riskli): +150 Altın ve +18 Kristal · 1 ek elit belirir. |
| 19 | `field_medic` | **Cephe Şifacısı** | Evrensel | **Kapsamlı Onarım** (güvenli): +%35 Can yenile. <br> **Bariyer Örgüsü** (dengeli): %40 Bariyer kazan · -45 Altın. <br> **Cephe Sandığına Bağışla** (dengeli): -60 Altın · +22 Kristal ve sunak sıfırlama. |
| 20 | `bounty_herald` | **Ödül Habercisi** | Evrensel | **Av Sözleşmesini İmzala** (riskli): +160 Altın ve +20 Kristal · Sıradaki dalgada 1 ek elit belirir. <br> **Avans Talep Et** (dengeli): +85 Altın ve 1 ücretsiz yükseltme · Sıradaki dalga Hız Fırtınası. <br> **Savunmaya Odaklan** (güvenli): %25 Bariyer ve +%15 Can. |
| 21 | `sealed_reliquary` | **Mühürlü Emanetlik** | Evrensel | **Rünleri Serbest Bırak** (güvenli): 1 ücretsiz kart ve %20 bariyer. <br> **Rünleri Kuleye İşle** (dengeli): 2 dalga hasar, 2 dalga atış hızı · -60 Altın. <br> **Mühür Taşlarını Al** (riskli): +24 Kristal · Sıradaki dalga Sürü Taşkını olur. |
| 22 | `convergence_beacon` | **Yakınsama Feneri** | `r6`, `r7` | **Feneri Tam Güç Yak** (riskli): 3 dalga hasar, 3 dalga hız ve sunak sıfırlama · 1 ek elit belirir. <br> **Işığı Bariyere Çevir** (güvenli): %45 Bariyer ve +%20 Can yenile. <br> **Yakınsama Kristali Topla** (dengeli): +32 Kristal ve +100 Altın · Sıradaki dalga Hazine Akını. |

---

## 5. 24 Kadim Emanet ve 6 Sinerji (`src/data/ancientRelics.ts`)

### Emanet Yuvası Açılışları

- **Yuva 1:** Başlangıçtan itibaren açık (`minStars: 0`, `unlockRealmId: r1`)
- **Yuva 2:** 25 Yıldız veya Buzul Kalesi'ne ulaşınca açılır (`minStars: 25`, `unlockRealmId: r3`)
- **Yuva 3:** 75 Yıldız veya Kayıp Mekanik Şehir'e ulaşınca açılır (`minStars: 75`, `unlockRealmId: r5`)

### Emanet Listesi

| # | ID | Ad | Kategori | Nadirlik | Etki | Kaynak |
| ---: | --- | --- | :---: | :---: | --- | --- |
| 1 | `obsidian_prism` | **Obsidyen Prizma** | Saldırı | nadir | Kule hasarı +%10, kritik şansı +%4 artar. | Obsidyen Harabeleri Sandığı |
| 2 | `ember_core` | **Kor Çekirdeği** | Saldırı | destansı | Hasar +%12 ve süreli hasarlar (yanma/zehir) +%18 artar. | Kül İmparatorluğu Sandığı |
| 3 | `viper_fang` | **Zehirli Diş** | Saldırı | nadir | Süreli hasarlar +%20, atış hızı +%6 artar. | Zehirli Koruluk Gizli Bölümü |
| 4 | `glacier_lance` | **Buzul Mızrağı** | Saldırı | destansı | Boss ve elitlere karşı hasar +%16, kritik çarpanı +0,20 artar. | Buzul Kalesi 10. Bölüm İlk Zafer |
| 5 | `brass_repeater` | **Pirinç Tekrarlayıcı** | Saldırı | destansı | Atış hızı +%12, kule menzili +%6 artar. | Kayıp Mekanik Şehir 8. Bölüm İlk Zafer |
| 6 | `eclipse_blade` | **Tutulma Kılıcı** | Saldırı | efsanevi | Kritik şansı +%8, kritik çarpanı +0,30, boss hasarı +%10 artar. | Boşluk Tapınağı Gizli Bölümü |
| 7 | `emerald_root` | **Zümrüt Kök** | Savunma | nadir | Azami can +%12, dalga sonu iyileşmesi +%4 artar. | Zehirli Koruluk Sandığı |
| 8 | `frost_aegis` | **Buzul Kalkanı** | Savunma | destansı | Bariyer kapasitesi +%16, alınan hasar %6 azalır. | Buzul Kalesi Sandığı |
| 9 | `ruin_bulwark` | **Harabe Siperi** | Savunma | nadir | Azami can +%10, alınan hasar %5 azalır. | Obsidyen Harabeleri 5. Bölüm İlk Zafer |
| 10 | `cinder_mantle` | **Kül Pelerini** | Savunma | destansı | Bariyer +%12, alınan hasar %7 azalır. | Kül İmparatorluğu Gizli Bölümü |
| 11 | `aether_shell` | **Eter Kabuğu** | Savunma | destansı | Azami can +%14, bariyer +%10 artar. | Kayıp Mekanik Şehir Gizli Bölümü |
| 12 | `sanctuary_heart` | **Mabet Kalbi** | Savunma | efsanevi | Azami can +%15, dalga iyileşmesi +%6, alınan hasar %6 azalır. | Son Mühür 5. Bölüm İlk Zafer |
| 13 | `merchant_seal` | **Tüccar Mührü** | Ekonomi | nadir | Düşman altını +%14, başlangıç altını +40 artar. | Obsidyen Harabeleri Gizli Bölümü |
| 14 | `crystal_vial` | **Kristal Şişe** | Ekonomi | nadir | Bölüm kristal kazancı +%14, altın +%6 artar. | Zehirli Koruluk 8. Bölüm İlk Zafer |
| 15 | `guild_ledger` | **Lonca Defteri** | Ekonomi | destansı | Geçici yükseltmeler %10 ucuzlar, başlangıç altını +50 artar. | Buzul Kalesi Gizli Bölümü |
| 16 | `forge_tribute` | **Ocak Haracı** | Ekonomi | destansı | Altın kazancı +%16, geçici yükseltme indirimi %6 artar. | Kül İmparatorluğu 8. Bölüm İlk Zafer |
| 17 | `chronos_gear` | **Kronos Çarkı** | Ekonomi | destansı | Altın +%12, kristal +%12, yükseltme indirimi %6 artar. | Kayıp Mekanik Şehir Sandığı |
| 18 | `astral_vault` | **Yıldız Kasası** | Ekonomi | efsanevi | Kristal kazancı +%18, başlangıç altını +65 artar. | Son Mühür Gizli Bölümü |
| 19 | `shrine_bell` | **Sunak Çanı** | Özel | nadir | Sunak bekleme süresi %12, Şok Dalgası beklemesi %8 kısalır. | Obsidyen Harabeleri 10. Bölüm İlk Zafer |
| 20 | `spore_censer` | **Spor Buhurdanı** | Özel | nadir | Taşkınlık dolumu +%15, süreli hasarlar +%12 artar. | Zehirli Koruluk 10. Bölüm İlk Zafer |
| 21 | `horizon_astrolabe` | **Ufuk Usturlabı** | Özel | destansı | Kule menzili +%12, kritik şansı +%5 artar. | Buzul Kalesi 8. Bölüm İlk Zafer |
| 22 | `void_lens` | **Boşluk Merceği** | Özel | destansı | Şok Dalgası beklemesi %14 kısalır, menzil +%8, hasar +%6 artar. | Boşluk Tapınağı Sandığı |
| 23 | `fever_conduit` | **Taşkınlık İletkeni** | Özel | destansı | Taşkınlık dolumu +%18, atış hızı +%8 artar. | Boşluk Tapınağı 8. Bölüm İlk Zafer |
| 24 | `final_seal_crown` | **Son Mühür Tacı** | Özel | efsanevi | Hasar +%10, can +%10, sunak beklemesi %10 kısalır, kristal +%10 artar. | Son Mühür Kraliyet Sandığı |

### 6 Emanet Sinerji Çifti

| ID | Sinerji Adı | Çift | Bonus |
| --- | --- | --- | --- |
| `syn_obsidian_echo` | **Obsidyen Rezonansı** | Obsidyen Prizma + Sunak Çanı | Hasar +%6 ve Sunak beklemesi %6 daha kısalır. |
| `syn_living_blight` | **Yaşayan Veba** | Zümrüt Kök + Zehirli Diş | Süreli hasarlar +%10 ve dalga sonu iyileşmesi +%3 artar. |
| `syn_glacier_fortress` | **Buzul Hisarı** | Buzul Kalkanı + Buzul Mızrağı | Bariyer +%8 ve boss hasarı +%8 artar. |
| `syn_molten_treasury` | **Erimiş Hazine** | Kor Çekirdeği + Ocak Haracı | Altın +%8 ve hasar +%6 artar. |
| `syn_clockwork_precision` | **Kusursuz Dişli** | Pirinç Tekrarlayıcı + Kronos Çarkı | Atış hızı +%6 ve yükseltme indirimi %5 artar. |
| `syn_cosmic_sovereign` | **Kozmik Egemenlik** | Boşluk Merceği + Son Mühür Tacı | Şok Dalgası beklemesi %8 kısalır, kristal +%8 ve kritik şansı +%4 artar. |

### Sert Üst Sınırlar (`RELIC_BONUS_CAPS`)

Emanet + sinerji toplamları ekonomiyi veya savaş dengesini bozmamak için `computeRelicBonuses()` içinde aşağıdaki tavanlarla sınırlanır:

```json
{
  "dmgPct": 0.35,
  "ratePct": 0.25,
  "critChance": 0.18,
  "critMult": 0.6,
  "bossDmgPct": 0.35,
  "hpPct": 0.35,
  "barrierPct": 0.3,
  "dmgReduce": 0.22,
  "waveHealPct": 0.12,
  "goldPct": 0.35,
  "crystalPct": 0.3,
  "upgradeDiscount": 0.2,
  "startGold": 120,
  "shrineCdReduce": 0.25,
  "burstCdReduce": 0.25,
  "rangePct": 0.2,
  "dotPct": 0.35,
  "feverGainPct": 0.3
}
```
