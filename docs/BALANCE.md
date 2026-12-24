# Sefer • 20 dalga

Hücrelerdeki sıra: sürü, tank, kuşatmacı, bölücü, kalkanlı, atılgan, boss. Can değerleri zırh, zorluk mührü ve dalga değiştiricileri uygulanmadan önceki değerlerdir. Altın sütunu, ekonomi seviyesi sıfırken yalnızca düşmanlardan düşen altını gösterir. Kristal sütunu dalga ve boss ödülünü içerir; tur sonu bonusu ayrıca eklenir.

| Dalga | Düşman sayıları | Birim başına can | Altın | Kristal |
|---:|---|---|---:|---:|
| 1 | 14 / 0 / 0 / 0 / 0 / 0 / 0 | 16 / – / – / – / – / – / – | 42 | 5 |
| 2 | 14 / 2 / 0 / 0 / 0 / 0 / 0 | 22 / 83 / – / – / – / – / – | 58 | 6 |
| 3 | 13 / 3 / 2 / 0 / 0 / 0 / 0 | 29 / 112 / 53 / – / – / – / – | 78 | 6 |
| 4 | 15 / 3 / 2 / 0 / 0 / 0 / 0 | 40 / 152 / 72 / – / – / – / – | 86 | 7 |
| 5 | 17 / 3 / 2 / 0 / 0 / 0 / 1 | 54 / 206 / 98 / – / – / – / 1011 | 144 | 29 |
| 6 | 18 / 3 / 2 / 2 / 0 / 0 / 0 | 73 / 279 / 132 / 155 / – / – / – | 130 | 8 |
| 7 | 20 / 3 / 2 / 3 / 0 / 0 / 0 | 99 / 378 / 179 / 210 / – / – / – | 145 | 8 |
| 8 | 22 / 4 / 2 / 3 / 0 / 0 / 0 | 134 / 512 / 243 / 285 / – / – / – | 168 | 9 |
| 9 | 22 / 4 / 3 / 3 / 3 / 0 / 0 | 182 / 693 / 330 / 386 / 659 / – / – | 216 | 9 |
| 10 | 25 / 4 / 3 / 4 / 3 / 0 / 1 | 246 / 939 / 447 / 524 / 893 / – / 4619 | 298 | 32 |
| 11 | 27 / 5 / 4 / 4 / 3 / 0 / 0 | 334 / 1273 / 605 / 709 / 1210 / – / – | 274 | 10 |
| 12 | 30 / 6 / 4 / 5 / 4 / 0 / 0 | 452 / 1724 / 820 / 961 / 1640 / – / – | 325 | 11 |
| 13 | 31 / 5 / 3 / 6 / 5 / 5 / 0 | 613 / 2337 / 1111 / 1302 / 2222 / 919 / – | 421 | 11 |
| 14 | 35 / 5 / 4 / 6 / 5 / 6 / 0 | 830 / 3166 / 1505 / 1765 / 3011 / 1246 / – | 476 | 12 |
| 15 | 39 / 5 / 5 / 7 / 6 / 6 / 1 | 1125 / 4290 / 2040 / 2391 / 4079 / 1688 / 16879 | 610 | 34 |
| 16 | 41 / 5 / 5 / 8 / 6 / 7 / 0 | 1260 / 4805 / 2284 / 2678 / 4569 / 1891 / – | 574 | 13 |
| 17 | 44 / 5 / 5 / 8 / 6 / 7 / 0 | 1412 / 5382 / 2558 / 3000 / 5117 / 2117 / – | 594 | 13 |
| 18 | 46 / 6 / 5 / 8 / 7 / 7 / 0 | 1581 / 6027 / 2866 / 3360 / 5731 / 2371 / – | 640 | 14 |
| 19 | 47 / 6 / 5 / 9 / 7 / 8 / 0 | 1771 / 6751 / 3209 / 3763 / 6419 / 2656 / – | 681 | 14 |
| 20 | 49 / 7 / 5 / 9 / 7 / 8 / 1 | 1983 / 7561 / 3594 / 4214 / 7189 / 2975 / 37184 | 795 | 37 |

15. dalga boss’unun canında Sefer’e özel ×0,8 uygulanmıştır; Çetin’de bu indirim yoktur (21099). Çetin de 20, Günlük 12, Haftalık Yarık 30 dalgadır.

## Hesaplar

İlk 15 dalganın üssü w − 1’dir. 16. dalgadan itibaren 15. dalganın değeri üzerinden daha yumuşak bir eğri sürer. Bütün katsayılar `src/data/balance.json` içindeki `wave` bölümündedir.

| Değer | 15. dalgaya kadar, dalga başına | Sonrası, dalga başına |
|---|---:|---:|
| Düşman sayısı (14’ten başlar, en çok 320) | ×1,12 | +3,4 |
| Can | ×1,355 | ×1,12 (21. dalgaya kadar), 22’den itibaren ×1,075 |
| Hız | ×1,028 | ×1,007 |
| Hasar | ×1,175 | ×1,06 |
| Altın | ×1,036 | ×1,02 |

- Türler listeye sırayla dağıtılır: tank 2. dalgadan itibaren her 6., kuşatmacı 3’ten itibaren her 8., bölücü 6’dan itibaren her 9., kalkanlı 9’dan itibaren her 11., atılgan 13’ten itibaren her 10. sırada. Çakışmada öncelik atılgan, kalkanlı, bölücü, tank, kuşatmacı sırasındadır.
- Zırh: tank isabetin %20’sini, kalkanlı %15’ini, boss %12’sini karşılar.
- Boss her beşinci dalgada listenin %60’ına eklenir ve 22 ek kristal verir. Dalga ödülü 5 + floor(w / 2) kristaldir.
- Tur sonunda tamamlanan dalga başına 2, zaferde ayrıca 45 kristal verilir.
- Kule 155 canla başlar, dalga arasında 17 can yeniler. Toplam 5, 13 ve 24 silah yükseltmesinde görünüşü değişir. Silahın gerçek hedef sayısını Çoklu atış belirler.
- Şok dalgası 12 saniyede dolar. 282 birim içindeki düşmanlara kule hasarının 3,5 katını uygular.

## Yükseltme maliyeti

Her seviye için mevcut seviye 0’dan başlayarak ceil(taban × büyüme^seviye) ödenir. Geçici geliştirmeler altın, kalıcı geliştirmeler kristal tüketir.

| Geliştirme | Taban | Büyüme | Seviye sınırı | Bir seviye |
|---|---:|---:|---:|---|
| Hasar | 17 | 1.31 | 24 | +%22,5 taban hasar |
| Atış hızı | 20 | 1.32 | 20 | +%18 taban hız |
| Menzil | 19 | 1.48 | 6 | +17 birim |
| Kritik | 24 | 1.41 | 12 | +5,5 yüzde puan |
| Çoklu atış | 65 | 2.25 | 4 | +1 ayrı hedef |
| Sekme | 55 | 2.05 | 4 | +1 sıçrama, önceki hasarın %68’i |
| Saldırı | 10 | 1.32 | 18 | +%4,5 hasar |
| Savunma | 8 | 1.39 | 16 | +%7,5 can |
| Ekonomi | 12 | 1.38 | 12 | +%5 altın |

Dengeyi değiştirmek için `src/data/balance.json` dosyasını düzenleyin ve oyunu yeniden derleyin. Tablo kartlar ve boss çağrıları hariç temel dalgaları gösterir. Taş Muhafız ek olarak canının %28’i kadar kırılabilir zırhla başlar. Kraliçe 4,2 saniye arayla üç yavru çağırır. Ölü Kral 5,5 saniye arayla aynı dalgadan en fazla iki düşmanı %65 canla geri getirir. Kart dağıtımının ilk çekiliş ağırlıkları %40 nadir, %34 destansı, %26 efsanevidir. Yinelenen kartlar yeniden çekilir.

## Sonsuz mod ölçeklemesi (V9.2 denge düzeltmesi)

Yalnızca mod 1 için, `src/data/balance.json` içindeki `wave` değerleriyle ayarlanır. Diğer modlar etkilenmez.

- `endlessHPStart` 26 ve `endlessHP` 1,07: 26. dalgadan sonra düşman canı, ortak eğriye ek olarak dalga başına ×1,07 artar. Sınırsız hasar ve atış hızı yükseltmeleri düşman canını geride bırakıyordu.
- `endlessAttackStart` 20 ve `endlessAttack` 0,97: 20. dalgadan sonra saldırı artışı dalga başına 1,06 yerine yaklaşık 1,028 olur. Kule canı koşu içinde büyümediği için 35. dalga boss'u koşuların çoğunu bitiriyordu.

### Krallık Akınları

`src/core/incursions.ts`. 21. dalgadan itibaren her 10 dalgada bir başka krallık saldırır (r1 → r7, 91. dalgada başa döner). Düşman sayısı değişmez; her dört düşmandan biri krallığın kendi türüyle değiştirilir. x3 ve x7 ile biten dalgalarda krallık eliti, 10'un katlarında krallık boss'u gelir. Arka plan ve ortam sesi krallığa göre değişir. İlk 20 dalga bilerek aynı bırakıldı: 11. dalgada başlayan sürümde gelişimsiz bot 20. dalgaya kadar yaklaşık iki kat sık ölüyordu.

Mühürler eklenmeden önceki bot ölçümünde (sunak, Güçlendir ve birlik kullanan bot) ölüm dalgası: kalıcı gelişim 2 iken 60–128 (8 koşu), 8 iken 90–130 (6 koşu). Denge düzeltmesinden önce aynı bot ya 35–40. dalgada ölüyor ya da 100. dalgayı geçiyordu. Gerçek oyuncu koşularıyla doğrulanmadı.

### Krallık Mühürleri

`src/core/seals.ts`, yalnızca mod 1. Ölçümde dört yükseltme 30–37. dalgada, birlikler 25–30. dalgada tavana ulaşıyor, kart destesi 54–76. dalgada bitiyordu; sonrasında seçim kalmıyordu.

- 30. dalgadan itibaren her krallık boss'undan sonra üç mühürden biri seçilir. Yenilen krallığın mührü, dolu değilse, her zaman sunulur.
- Deste bitince (üçten az kart kalınca) dördün katı olan dalgalarda da mühür sunulur ve "Ek Kart" düğmesi "Ek Mühür" olur. Fiyat: hasar yükseltmesinin 3 katı, her alımda ×1,25.
- Yedi mührün her biri 5 seviyeye çıkar. Değerler `SEAL` sabitindedir; açıklama metinleri oradan üretilir.

Bot ölçümünde ortalama ölüm dalgası, mühürsüz → mühürlü: gelişim 0 iken 51 → 48 (12'şer koşu), 2 iken 66 → 69 (16'şar koşu). Gelişim 8 iken mühürlü 113 (6 koşu), mühürsüz 98 (aynı tohumlar). Gelişim 2 ile hep aynı mührü alan bot 70–81. dalgada, Son Mühür'ü alan bot 87. dalgada ölüyor (10'ar koşu); 10 koşuda birkaç dalgalık fark rastlantı olabilir.

## 15. dalga duvarı (V9.2 sonrası)

Sefer'de gelişimsiz bot koşularının yarıdan fazlası 15. dalgada bitiyordu, final boss'undan önce. İki neden vardı: boss'un üç mermilik yelpazesi 132 birimden hep isabet ettiği için tek salvo 288 hasar veriyordu (can ve bariyer toplamı yaklaşık 235), boss canı da 10. dalgadan 15'e 2,9 kat, 15'ten 20'ye 1,25 kat artıyordu. `src/data/balance.json`:

- `evolutionLife` 25: her evrimde (4, 9 ve 15. dalga; Boss akınında karşılık gelen zorluk) azami can ve can artar.
- `bossVolley.side` 0,4: iki yan mermi ana merminin %40'ı kadar vurur.
- `seferMidBossHP` 0,8: yalnızca Sefer'in 15. dalga boss'una uygulanır.

Bölüm haritası (mod 6) ayrı ayarlandığı için üçünün de dışında.

Bot ölçümünde kazanma, aynı tohumlarla önce → sonra: Sefer gelişim 0 %18 → %30, gelişim 2 %55 → %78 (40'ar koşu). Çetin 6/24 → 6/24. Boss akını gelişim 2 0/24 → 1/24, gelişim 8 20/24 → 24/24. Sonsuz'da ortalama ölüm dalgası gelişim 2 için 83 → 100 (8 koşu), gelişim 8 için 104 → 128 (4 koşu). Gerçek oyuncu koşularıyla doğrulanmadı.

Denenip bırakılanlar: Takviye'yi 5. dalgada açmak (alan bot saldırıdan kıstığı için 10. dalgada ölüyordu) ve Takviye'nin azami canı artırması (sınırsız alındığı için Sonsuz'u uzatıyordu).

## Boss akını, Günlük ve hızlar

- `bossRush`: ilk üç boss aynı kalır; 4–8. bossların canı her adımda ×0,88, saldırısı ×0,95 olur, sonrası sabit kalır. Zorluk her bossta yaklaşık iki dalga atladığı için 6–7. boss duvar oluyordu.
- `daily`: bütün düşmanlara can ×1,25, saldırı ×1,15. Kalıcı gelişim bu modda zaten kapalı.
- Hızlar yalnızca 1×, 1,5× ve 2× (`src/core/speeds.ts`). Eski kayıtlardaki 0,5 ve 0,75 → 1×, 3 ve 4 → 2× olur.

Bot ölçümü, 20'şer koşu, kazanma: Boss akını gelişim 0 / 2 / 4 için %10 / %65 / %90 (önce farklı tohumlarla %0 / %0 / %20). Günlük %75 (önce %100). Gerçek oyuncu koşularıyla doğrulanmadı.

## Animasyonlar

Hepsi yalnızca çizimdir; hasar, konum ve kayıt etkilenmez.

- `src/rendering/motion.ts`: gövdeleri iki simülasyon adımının arasında çizer, çizimden sonra geri koyar.
- `src/rendering/pose.ts`: saldırı gerilmesi, türe göre ölüm ve süreler. Ölüm çizimi en çok 36 gövde, yük testinde kapalı.
- Boss dağılırken seçim ve zafer ekranı 1,35 sn, kule yıkılırken sonuç ekranı 1,5 sn bekler. "Göz konforu" ve sistemin hareket azaltma ayarı bunları kısaltır veya kapatır.
- `tools/enrich_walks.py`: 4 karelik yürüyüşleri 8 kareye çıkardı. `tools/make_webp.py`: derlemeye gömülen `sheet.webp` dosyalarını üretir.

## Kalıcı ilerleme: görevler, ustalık, ezeli düşman, yarık, kale

Bütün kalıcı veri kayıttaki `save.legend` alanındadır (`src/core/legend.ts`). Eski kayıtta alan yoksa boş başlar; bozuk değerler `cleanLegend` ile düzeltilir.

- **Görevler:** üç yuva, üç zorluk (30 / 80 / 170 kristal). Her beşinci görev +120 kristal ve bir ekipman verir. Günün ilk değişimi bedava, sonrakiler 15 kristal. Serbest modda ve yük testinde ilerlemez.
- **Kule ustalığı** (`src/data/towerPowers.ts`, `src/core/mastery.ts`): her kulenin bir yeteneği var. Seviye başına kule hasarı +%2 (usta +%18), yetenek gücü +%6. 4. seviyede iki yoldan biri seçilir, 8. seviyede yetenek %20 daha sık çalışır. Tur başına 120 deneyimden sonrası dörtte bire iner; tek uzun Sonsuz turu ustalığı bitirmez.
- **Asker ustalığı:** seviye başına hasar +%3. 5. seviyede silahına göre yetenek, 10. seviyede altın zırh ve her beşinci atışta çifte vuruş.
- **Ezeli düşman** (`src/core/nemesis.ts`): kuleyi yıkan boss geri döner. Canı ×1,1, ama son turda aldığı yara kadar (en çok %30) eksik başlar.
- **Haftalık Yarık** (mod 7, `src/core/rift.ts`): 30 dalga, haftanın sekiz kuralından biri. Tohum haftadan gelir, kalıcı güçler kapalıdır. Hayalet, oyuncunun bu cihazdaki kendi en iyi turudur; sunucu veya başka oyuncu yoktur.
- **Kale** (`src/core/castle.ts`): yalnızca görünüm ve kademe başına bir kerelik kristal (50 × kademe).
- Kalıcı kule ve asker gücü Günlük, Çetin ve Yarık'ta kapalıdır.

Bot ölçümü, Sefer, gelişim 0: kulesiz eski sürüm 7/24 (%29). Yeni kule 64/216 (%30). Orta ustalık (300 deneyim) 22/56 (%39). Usta kule 68/112 (%61). Boss akını, gelişim 1: 7/12 → usta kulelerle 20/24. Bir Sefer turu yaklaşık 90–115 kule deneyimi verir; usta seviye 1350 ister (kabaca 13 tur). Gerçek oyuncu koşularıyla doğrulanmadı.
