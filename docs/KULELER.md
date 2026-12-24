# Kule görselleri

Dokuz kulenin gövdesi, ışığı, dönen halkası ve namlusu bu projede koddan modellenir. Çizim aracı [Three.js](https://threejs.org) (MIT, ücretsiz). Hazır model, doku ya da yapay zekâ görseli kullanılmaz. Çekirdek taşları (`heart`) önceki Google Flow çizimleridir.

| Atlas | Kare | Anlamı |
|---|---|---|
| `tower` | 4 | Evrim kademesi: 0, 5, 13 ve 24 geliştirme |
| `towerglow` | 4 | Aynı kademenin ışığı; şok dalgası doldukça parlar |
| `rotor` | 4 | Gövdenin çevresinde dönen halka |
| `turret` | 6 | 0 bekleme, 1–3 geri tepme, 4–5 şarj |

`atlas.json` içindeki `meta.stages` yeni düzeni bildirir. Bu alan yoksa oyun atlası eskisi gibi sürekli dönen animasyon sayar; elle takılan eski atlaslar çalışmaya devam eder.

## Yeniden üretme

Proje kökünden, Chrome ve Pillow ile:

    npm i --no-save three@0.170
    node tools/towers/run.mjs kareler
    python tools/towers/pack.py kareler
    python tools/make_webp.py
    npm run build

Modeller `tools/towers/towers.js`, malzeme ve şekil parçaları `kit.js`, ışık ve kontur `render.js` içindedir. Tek kuleyi denemek için: `node tools/towers/run.mjs kareler 60 ember`. Paketleme dokuz kulenin karelerini de bekler.

## Kamera

`src/rendering/camera.ts` menzil 242'yi aştıkça görüntüyü uzaklaştırır. Küçük ekranda daha az uzaklaşır, en çok 0,55 kata iner. Konum, hız, hasar ve doğma uzaklığı değişmez. Göz konforu ve hareket azaltmada geçiş beklemeden olur.
