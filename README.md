# Son Mühür V9.2

## Hızlı başlangıç

**Göz konforu** için sağ üstteki ayarlara girin. Ön ayar parlaklığı %79’a ve parçacıkları %22’ye indirir. Parlama, sarsıntı ve hasar sayıları kapanır. Kaydırıcılarla kendi ayarınızı yapabilirsiniz. Eski Antik Mürekkep görünümü yerini Gece Mürekkebi'ne bıraktı. Tema kimliği değişmedi.

**Ses ayarları** üzerinden müziği, ortam seslerini, savaş efektlerini ve arayüz ile ödül seslerini ayrı ayrı ayarlayabilirsiniz. Hoparlör düğmesi tüm sesleri açıp kapatır. Otomatik müzik seçiminde ana menüde 30 saniyelik **Eşik** çalar. Önceki menü müziğini dinlemek için listeden **Peace of a Journey** seçin.

**Kule atölyesine** ana menüdeki element düğmesinden girin. Gövde, kristal, taret, mermi ve aura seçenekleri görsel amaçlıdır. Ateş, Buz, Yıldırım, Zehir, Karanlık ve Işık ise oynanışı etkiler. Seçtiğiniz element 4, 9 ve 15. dalgada evrilir. Taret hedefini atölyede veya duraklatma menüsünde değiştirebilirsiniz.

| Mod | Kural |
|---|---|
| Sefer | 20 dalga, 4 boss, 9 kart seçimi |
| Sonsuz | Dalga sınırı yok. 26. dalgadan sonra düşman canı daha hızlı artar, normal doğum sayısı 320 ile sınırlı |
| Boss akını | Arka arkaya 10 boss. Her biri yaklaşık iki dalgalık zorluk artışına karşılık gelir |
| Günlük | UTC gününe göre tekrarlanabilir 12 dalga. Kalıcı güçler kapalı, günün ilk zaferi +60 kristal |
| Çetin | Kalıcı güçler ve ekipman bonusları olmadan 20 dalga |
| Serbest | Sınırsız altın ve ölümsüz kule. Kalıcı ödül vermez |
| Haftalık Yarık | Her hafta değişen tek kuralla 30 dalga. Kalıcı güçler kapalı, kendi en iyi turunun hayaletiyle yarışılır |

**Gelişim** ekranındaki üç ana dal yedişer yetenek içerir. Ana dalı yükselterek alt becerileri sırayla açın. Boss ganimetleri en güçlü parça otomatik takılacak şekilde saklanır. Ekipman ekranında üç eş parçayı bir üst kaliteye birleştirin. Sol alttaki Rekor düğmesi başarımları açar.

**Tema kilitleri:** Gece Mürekkebi 8, Cehennem Geçidi 14 ve Sonsuz Kış 20. dalgada açılır. Kanlı Ay için Günlük modda bir zafer, Kadim Orman için Boss akınında 5. dalga, Buhar Çağı için Çetin modda 15. dalga, Kozmik Boşluk için Sonsuz modda 35. dalga gerekir. Kristalle erken erişim mümkündür.

**Boss takvimi:** Sefer ve Çetin modlarında 5. dalgada Taş Muhafız, Örümcek Kraliçe veya Ölü Kral; 10. dalgada Kadim Ejderha, Boşluğun Gözü veya Dişli Dev; 15. dalgada Karanlık Hükümdar, Ay Avcısı veya Buz Hanı çıkar. 20. dalganın boss’u her zaman Mühür Yiyen’dir. Dişli Dev, Ay Avcısı, Buz Hanı ve Mühür Yiyen önceki boss çizimlerinin farklı renklerini kullanır ve saldırıları ayrıdır.

## Bu sürümde

Seferde her iki dalganın sonunda oyun seçim yapmanızı bekler. Üç karttan birini tıklayın veya 1, 2, 3 tuşlarından birine basın. Kartlar tur boyunca geçerlidir. Seçilen kart simgesine dokunarak veya P ile istatistiklere ve kart ayrıntılarına dönün. 14 nadir, 18 destansı, 8 efsanevi kart vardır. Aynı kart bir turda iki kez alınamaz.

| Eşleşme | Ek etki |
|---|---|
| Kırağı + Yıldırım | Fırtına, hedefi 0,55 saniye dondurur |
| Kor + Zehir | Simya, doğrudan hasarı %35 artırır |
| Kan bağı + Kalkan | Kan zırhı, taşan iyileşmeyi bariyere dönüştürür |
| Acımasız + Yankı | Kırılma, kritik şansına 15 yüzde puan ekler |

Kırmızı göstergede özel saldırının geri sayımını izleyin. Taş Muhafız için zırhı kırmaya, Örümcek Kraliçe için şok dalgasını yavrulara saklamaya, Ölü Kral’da ise dirilen kalabalığa karşı sekme kullanmaya çalışın. Boss sandığı otomatik açılır. Ek düşmanlar altın bırakmaz.

Kartlar ve eşleşmeler `src/core/relics.ts` dosyasında, etkileri ve boss davranışları `src/core/game.ts` içinde yer alır. `npm run check` sonrasında `node tests/draft.mjs` ile kart ve boss ekranlarını ayrıca sınayabilirsiniz.

**Uzun soluklu ilerleme:** Ana ekrandaki üç düğmeden açılır. *Görevler* üç görevi aynı anda takip eder ve her beşincide sandık verir. *Kale* kule ustalığını, asker ustalığını ve ezeli düşman kupalarını toplar; ana ekrandaki surlar bu ilerlemeyle onarılır. *Hikâye* bölüm kazandıkça açılan 41 sayfayı ve boss sözlerini saklar. Kurallar `docs/BALANCE.md` sonundadır.

**Askerler ve kule canlandırmaları:** Her kule temasının kendi seri ve ağır birliği vardır (Kanlı Ay'da yarasa avcısı ve kurt adam, Buhar Çağı'nda muhafız ve tank gibi). Yalnızca görünüm, ad ve mermi biçimi değişir; güç ve fiyat her temada aynıdır. Adlar `src/data/soldiers.ts`, çizim `src/rendering/soldiers.ts` içindedir. Kule evrimleşince parçaları yerine oturur, ateş ederken namlusu element renginde parlar, darbeyi geldiği yönden hisseder, canı azaldıkça çatlar, şok dalgası dolarken rünleri yanar ve yükseltince ilgili parçası ışır (`src/vfx/towerState.ts`, `src/rendering/towerFx.ts`). "Göz konforu" ayarı ve sistemin hareketi azalt tercihi bunları sakinleştirir.

Seferde bir kuleyi 20 dalga boyunca savunun. Oyun Türkçe, sesler Web Audio ile üretiliyor ve dokuz tema hazır. Google Flow hesabı veya video dosyaları gerekmez.

### Göstergeler ve ilk tur

- `src/ui/hud.css` en son yüklenir ve telefonda savaş göstergelerinin satırlarını belirler. `tests/hud.mjs` on dört ekran boyutunda hiçbir göstergenin üst üste binmediğini denetler.
- Büyük sayılar `src/core/numbers.ts` ile kısalır (16,8 Mn). Aynı düşmana 0,3 saniye içinde gelen vuruşlar tek sayıda toplanır; hasarın kendisi değişmez.
- İlk tur ipuçları `src/ui/coach.ts` içindedir. En iyi dalgası 5’in altında olan ve kalıcı gelişim almamış oyuncuya bir kez gösterilir, `prefs.tips` içinde saklanır.
- Tuş ve dokunma simgeleri `src/ui/keys` altındadır (Kenney Input Prompts, CC0) ve `src/ui/keys.ts` ile ipuçlarında ve “Nasıl Oynanır” bölümünde kullanılır. A ve S asker alır, N sonraki dalgayı çağırır.
- “Otomatik” grafik kalitesi kare hızını izler (`Governor`, `src/themes/options.ts`): yavaşlayınca önce efektler, sonra savaş alanının çözünürlüğü azalır; akıcılık geri gelince adım adım açılır. Yazılar ve düğmeler hep net kalır.
- Savaş sürerken dokunmatik cihazda ekranın kararması `src/ui/awake.ts` ile önlenir.

## Hemen oyna

Proje kökünde `npm ci` ve `npm run build` çalıştırıp oluşan **dist/index.html** dosyasını WebGL2 destekleyen güncel Chrome veya Edge ile açın. Ayrı teslim edilen **Son-Muhur.html** bu dosyanın aynısıdır. Tek dosya kendi çizimlerini kullanır. Ana menüde Ayarlar → Geliştirici araçları → Flow atlası ekle üzerinden etkin temanın boş yuvasına atlas.json ile sheet.png dosyalarını birlikte seçin. Bu içe aktarma oturumluk çalışır. Kalıcı dış dosyalar ve sesler için aşağıdaki yerel sunucuyu kullanın.

**Savunmaya başla** ile kule en yakın hedefe otomatik ateş eder. İlk dalgadan sonra Hasar ve Atış hızı ile başlayın. Zırhlı düşmanlar için hasarı, kalabalık dalgalar için Çoklu atış ile Sekme'yi geliştirin. Şok dalgası yakın çevreye hasar verir. Dalga arasında iyileşirsiniz. Her 5. dalgada mini-boss gelir.

| Kontrol | İşlev |
|---|---|
| 1–6 veya alt panel | Altınla geçici geliştirme |
| Q, W, E | Sunağa bağlan |
| Boşluk | Şok dalgası |
| A, S | Asker al veya seviye atlat |
| N | Sonraki dalgayı erken çağır |
| R | Nihai yetenek |
| Tab | Hedef önceliği |
| 7, 8, 9 | Aşırı Yük, Takviye, Ek Kart |
| T veya katman simgesi | Savaş sürerken tema değişimi |
| P veya Esc | Duraklatma. Açık panel varsa Esc paneli kapatır |
| 1× / 1,5× / 2× | Simülasyon hızı |
| Ayarlar | Ses, sarsıntı, performans, geçici tema önizlemesi |

Kristaller ile ana menüde Saldırı, Savunma ve Ekonomi dallarını geliştirin. Gece Mürekkebi, 8. dalgaya ulaştığınızda veya 250 kristal ödeyince kalıcı açılır. Ayarlar → Geliştirici araçları altındaki Önizleme / Dev Unlock kilidi geçici olarak kaldırır. Ana menüde önizlemeyi açtığınızda 340 düşmanlık yük testi de görünür.

Kayıt anahtarı `son-muhur:1`. Kalıcı gelişim, en iyi dalga ve tercihler tarayıcının yerel deposunda tutulur. Tek savaş yuvası yaklaşık dört saniyede bir kaydedilir. P → Kaydet ve menüye dön ile bırakıp Devam et düğmesiyle geri dönebilirsiniz. Turu bırak mevcut savaşı siler. Serbest ve yük testi kaydedilmez. Dosyanın konumunu, tarayıcıyı, profili veya sunucu adresini değiştirmek farklı bir kayıt alanı açabilir. Tek bir adresle oynamanız önerilir.

## Geliştirme

Node.js 22.12+ ve npm ile proje kökünde çalıştırın. Windows PowerShell betik kısıtlaması varsa `npm` yerine `npm.cmd` kullanın.

```sh
npm ci
npm run dev
```

Terminaldeki yerel adresi açın. Geliştirme sunucusu `public/assets/` içeriğini kullanır. Dağıtım için `npm run build` ve ardından `npm run preview` çalıştırın. Derleme dist klasörünü yeniler. Özgün görsellerinizi public altında tutun.

Dilerseniz Node kurmadan derlenmiş klasörü Python ile de sunabilirsiniz.

```sh
python -m http.server 8123 --bind 127.0.0.1 --directory dist
```

[http://127.0.0.1:8123](http://127.0.0.1:8123) adresini açın. Bu seçenekte dış atlasları `dist/assets/` içine ekleyin.

## Google Flow videolarını kullanma

Python 3.10+, Pillow ve PATH üzerinden erişilebilir FFmpeg gerekir. Komutlar proje kökünden çalıştırılır. Kaynak MP4 adlarını kendi videolarınıza göre değiştirin.

```sh
python -m pip install -r tools/requirements.txt
python tools/video_to_spritesheet.py goblin.mp4 --start 0 --end 1 --fps 24 --frames 8 --play-fps 12 --size 128 --mode chroma --out public/assets/themes/obsidian_arcane/swarm
python tools/video_to_spritesheet.py shockwave.mp4 --start 0 --end 0.6 --fps 30 --size 256 --mode additive --neutral --out public/assets/shared/vfx/ring
```

- Chroma modu yeşil baskınlığına göre yumuşak alfa hesaplar ve kenarlardaki yeşil sızıntısını bastırır. Karakterin kendisinde kromaya yakın yeşil kullanmayın.
- Additive modu siyahı saydamlaştırır, kalan rengi düz alfa ile saklar. Ortak efektlere oyun içinde renk vermek için `--neutral` ekleyin. Koyu mürekkep efektlerinde normal alfa kullanılır.
- `--start` ve `--end` saniyedir. `--fps` kaynak örneklemeyi, `--frames` eşit aralıklı kare sayısını, `--play-fps` oynatma hızını belirler. `--threshold` varsayılanı 9'dur.
- Her kare aynı kare tuvale ortalanır. Tüm kareler için ortak sınır kutusu alınır. Böylece patlamanın merkezi değişmez. Kamera kayması olan videolar için önce kaynağı sabitleyin.
- Tek dosyalık derleme `sheet.webp` dosyalarını gömer. Bir `sheet.png` değişince `python tools/make_webp.py` çalıştırın.
- Araç hedef klasördeki `sheet.png` ve `atlas.json` dosyalarını yeniler. Her atlas en çok 256 kare ve 8192 piksel kenar kabul eder. Mobil cihazlar için daha küçük atlaslar önerilir.
- HTTP sürümü açıkken eksik yuvalar sekiz saniyede bir taranır. Yeni atlas otomatik devreye girer. Yüklü bir atlası değiştirirseniz sayfayı yeniden açın. Tema JSON değişiklikleri de yeniden açılışta okunur. Paketleri çift tıklanan HTML sürümüne işlemek için ayrıca gömme adımı gerekir.

## Tema klasörleri

Her paketin sözleşmesi `public/assets/themes/{theme_id}/theme.json` içindedir. Kimlikler `obsidian_arcane`, `neon_core`, `ancient_ink`, `ember`, `winter`, `grove`, `cosmos`, `brass` ve `moon`. Görsel yollar bu klasöre göredir. Her yuva kendi alt klasöründe bir atlas çifti tutar.

| Yuva | İçerik |
|---|---|
| tower, turret, ground | Kule gövdesi, yukarı bakan taret, kare zemin |
| swarm, tank, ranged, boss | Üstten görünüş, yukarı yürüyüş, merkez pivot |
| projectile | Yukarı yönlü mermi |
| impact, death, charge | Vuruş, ölüm, kısa şarj |
| shared/vfx altında ring, death, impact, gold, mote | Ortak şok dalgası, patlama, vuruş, altın parıltısı ve kıvılcım |

Zemin dâhil çizim boyutları oyun tarafından normalize edilir. Düşmanların merkezini (0,5 – 0,5) noktasında tutun. Ses yolları tema dizinine göredir. shot, impact, kill ve music alanları boş bırakılabilir. Hazır müzik eklenmediyse sentezlenmiş eşlik ve boss ritmi duyulur.

## Mimari ve testler

- `src/core` sabit 60 Hz simülasyonu, dalgaları, ödemeleri ve hücreli çarpışma sorgularını içerir. Tema veya PixiJS bağımlılığı yoktur.
- `src/entities` aktif dizi ve boş listeyle nesne havuzlarını sağlar. `src/rendering` havuzlanmış sprite'ları, animasyonlu atlasları, iki görünüm arasındaki geçişi ve GPU kaynaklarını yönetir.
- `src/themes` tema sözleşmesi ve prosedürel çizimleri, `src/vfx` parçacıkları ve shader'ları, `src/audio` sesi, `src/ui` menü ve tarayıcı kayıtlarını yönetir.
- `npm test` simülasyonları çalıştırır. `npm run check` ek olarak derler ve `tests` altındaki bütün Chrome testlerini sırayla çalıştırır (`npm run test:chrome`; tek test için `node tests/run-chrome.mjs hud`). Tam denetim için Chrome, FFmpeg, Python ve Pillow gerekir. Test görüntüleri proje üst dizinine yazılır.
- Yük testinde tarayıcının kare çağrıları ve WebGL doku sayıları ölçülür. Donanım, ekran yenileme hızı ve açık sekmeler sonucu etkiler. Tek bir test her cihazda kararlı 60 FPS garantisi vermez.

[Denge tablosu](docs/BALANCE.md) · [Kule görselleri ve kamera](docs/KULELER.md) · [Google Flow şablonları](docs/GOOGLE_FLOW_PROMPTS.md) · [Bağımlılık lisansları](THIRD_PARTY_NOTICES.txt)
