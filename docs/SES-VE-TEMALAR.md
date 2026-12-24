# Son Mühür — tema ve ses paketi

## Oyun müziği

Müzik ilk düğme etkileşiminde başlar. Ayarlar → Müzik seçimi ile otomatik geçiş, sabit parça veya sessiz mod seçilebilir. Seçim cihazda saklanır. Ses efektleri bağımsızdır.

[Cattus — A Heroic Journey](https://cattusvn.itch.io/a-heroic-journey-free-orchestra-rpg-music-pack) paketindeki eserler kullanıldı. Bestecinin sayfasında ücretsiz ve ticari projelerde kullanım izni belirtilmiştir. Orijinal WAV arşivi dağıtımın parçası değildir.

| Sahne | Otomatik seçim |
| --- | --- |
| Menü | Peace of a Journey |
| 1–4 | Off the Horizon |
| 5–9 | Unknown Echoes, ürkütücü efektler çıkarılmış sürüm |
| 10–19 | Familiar Obstacles |
| Boss ve 20. dalga | Great Conquerors |
| Zafer | Level Up & Quest Completed |
| Yenilgi | Failed Steps |

Streets of the Common ve Sentimental Wishes ayrıca seçilebilir. Normal savaşta bakır üflemeliler, boss karşılaşmasında davullar düşman yoğunluğuna göre yükselir. Normal geçişler iki saniye sürer. Sonuç kayıtları bir kez çalar. Sesleri tekrar hazırlamak için proje kökünde python tools/prepare_score.py "arşiv.zip" çalıştırılır. Python, NumPy ve FFmpeg gereklidir. npm run build sesleri HTML içine gömer. node tests/music.mjs müzik testlerini çalıştırır.

## Görseller

Google Flow çıktıları docs/themes içinde bulunur. 0–39 ana çizimler, 40–55 tema belirtilmemiş yedekler, 56–71 kamera düzeltmeleri, 72–80 Bölücü, Kalkanlı, Atılgan ve hazine sandığı çizimleridir. Son grupta Obsidyen Büyü en sondadır. Bazı figürlerde zırhlar açılı görünür. Mürekkep ve orman setleri madalyon biçimindedir.

Atlasları yenilemek için proje kökünde Pillow ile python tools/pack_themes.py çalıştırın. Ardından npm ci, npm run build ve node tests/all-art.mjs kullanın. Tarayıcı testi Chrome gerektirir.
