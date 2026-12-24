# Son Mühür • Flow
Obsidyen Büyü temasında Boşluk tuşu 32 karelik halkayı gösterir. Dalga sayacının yanındaki sekiz karelik portre en az 960 × 540 ekranlarda görünür. Hareket azaltma açıksa sabit kalır. Klip önden çekildiği için savaş alanındaki düşmanlar üstten görünümü korur.

Atlaslar public/assets/themes/obsidian_arcane altında portrait ve ring klasörlerindedir. FFmpeg ile goblinin 2,625–3,625 saniye aralığı crop=660:660:310:42,scale=384:384 ile hazırlandı. Dönüştürücü seçenekleri --mode chroma --key-green 82 --frames 8 --play-fps 8 --size 144. Portre 354 × 384 atlas içinde üç sütun ve üç satır kullanır. Halkanın kaynak videosu scale=512:384,setsar=1 ile düzeltildi. Seçenekleri --mode additive --start 0.35 --end 6.3 --frames 32 --play-fps 40 --fps 12 --size 384 --threshold 23.

Tek dosyayı yenilemek için npm run build çalıştırın. Chrome ile yerel doğrulama için node tests/flow.mjs çalıştırın. Ham videolar pakete dahil değildir.

## Tepeden goblin
Google Flow projesindeki Armored goblin sprite sheet running görseli Obsidyen Büyü temasında sürü düşmanına bağlandı. Kaynak 2720 × 1530, dört sütun ve iki satırdır. Aynı atlası oluşturmak için proje kökünden python tools/pack_goblin.py docs/goblin-flow.jpg çalıştırın. Sonuç public/assets/themes/obsidian_arcane/swarm altında kaydedilir. Kuzey yönündeki kask her düşmanın kuleye dönük açısıyla çizilir. Her birimin başlangıç karesi kimliğine göre farklıdır. Portre ve savaş alanı ayrı atlasları kullanır.

## Obsidyen yaratıkları
Google Flow görselleri docs/flow içinde 1600 × 900 WebP olarak bulunur. Her karakter için dört sütun ve iki satırdan oluşan sekiz kare hazırlanır. Tank ve kuşatmacı tank ve ranged yuvalarını kullanır. boss0 ile boss9 arasındaki yuvalar 5. dalgadan itibaren beşer dalga arayla src/core/relics.ts içindeki sırayı izler. Özel atlas yoksa önce genel boss atlası, ardından temanın işlemsel çizimi kullanılır.

Proje kökünden Pillow ile python tools/pack_monsters.py, ardından npm run build çalıştırın. node tests/roster.mjs ayrı bir Chrome test profilinde 13 atlası ve 10 boss karşılaşmasını kontrol eder. Ana menüdeki Yaratıklar düğmesi Obsidyen Büyü çizimlerini gösterir. Dar ekranlarda kılıç simgesiyle açılır.

## 1.8 • Üçlü Mühür
Obsidyen Büyü temasının standart gövdesi, tareti ve çekirdeği ile üç sunak için Flow'da altı ayrı atlas üretildi. Özel atölye parçaları kendi görsellerini korur. Diğer temalarda aynı işlevler temanın renkleriyle çizilir. docs/flow altında tower, turret, heart, storm, sun ve moon kaynakları bulunur. Yeniden üretmek için python tools/pack_monsters.py ve npm run build kullanılır.

Q, W ve E ile veya dokunarak bir sunak seçilir. Bağ 4 saniye boyunca hattaki hedefleri vurur. Yıldırım yakındaki bir hedefe sıçrar, Güneş yakar, Ay yavaşlatır. Bağ açıkken hazır şok dalgasını Boşluk ile kullanmak bir defalık yerel yankı oluşturur. Ay yankısı normal düşmanları 1,5 saniye, bossları 0,6 saniye dondurur. Bekleme süresi ortak ve 12 saniyedir. Tekrarlanan seçimde güç %70 olur. Üç farklı seçim, canın %12’si kadar bariyer verir. Toplam bariyer sınırı 80 puandır. Bağ dalga bittiğinde sona erer. Toplanan işaretler tur boyunca bir sonraki üçlüye kadar korunur.

Otomatik doğrulama için npm test ve derlemeden sonra node tests/shrines.mjs komutları kullanılır.
