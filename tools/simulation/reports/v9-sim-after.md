# Son Mühür V9 — Simülasyon Raporu (after)

- **Toplam Koşu:** 10.080 (84 bölüm × 10 profil × 12 seed)
- **Süre:** 204.52 sn (7 worker)
- **Genel Zafer Oranı:** %84.4
- **Hazine Goblini Yakalama:** %98.8 (14372/14553)
- **Toplam Çözülen Olay:** 16840 · **Kesilen Elit:** 172487
- **Hasar Dağılımı:** Kule %78.33 · Element %15.65 · Füzyon %1.2 · Uzmanlık %3.05 · Sunak %1.78

## Krallık Özeti
| Krallık | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 3★ % | Ort. Boss (sn) | Ort. Füzyon |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| r1 · Obsidyen Harabeleri | 1440 | %99.7 | 9.75 | 190.6 | 90.1 | %50.3 | 6.1 | 0.4 |
| r2 · Zehirli Koruluk | 1440 | %97.5 | 10.96 | 208.3 | 94.1 | %64.1 | 7.6 | 0.52 |
| r3 · Buzul Kalesi | 1440 | %83.2 | 10.16 | 202.1 | 109.6 | %48.4 | 5.5 | 0.49 |
| r4 · Kül İmparatorluğu | 1440 | %83.8 | 10.47 | 199.5 | 126.5 | %46.4 | 4 | 0.52 |
| r5 · Kayıp Mekanik Şehir | 1440 | %83.8 | 10.96 | 207.1 | 136.2 | %52 | 4.6 | 0.58 |
| r6 · Boşluk Tapınağı | 1440 | %83.2 | 11.16 | 205.9 | 172.1 | %47.8 | 5.1 | 0.6 |
| r7 · Son Mühür | 1440 | %59.6 | 8.15 | 155 | 178.8 | %40.8 | 5.8 | 0.4 |

## Profil Özeti
| Profil | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 2★ % | 3★ % | Ort. Emanet | Ort. Füzyon |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `beginner` | 1008 | %25.4 | 3.41 | 63.2 | 68.1 | %14.1 | %12.1 | 0 | 0.09 |
| `random` | 1008 | %50.2 | 6.05 | 115.1 | 91.1 | %30.5 | %26.1 | 0 | 0.22 |
| `offense` | 1008 | %96.6 | 11.66 | 223.8 | 126.1 | %54.1 | %42.9 | 2.14 | 0.4 |
| `defense` | 1008 | %95.2 | 11.46 | 226.9 | 120.3 | %63.1 | %52.5 | 2.14 | 0.45 |
| `economy` | 1008 | %96.6 | 11.63 | 221.4 | 133.4 | %55 | %44.8 | 2.14 | 0.68 |
| `crit` | 1008 | %93.7 | 11.25 | 216.6 | 122.7 | %52.2 | %40.8 | 2.14 | 0.37 |
| `shrine_master` | 1008 | %96.7 | 11.67 | 224.3 | 126.7 | %72.1 | %63.3 | 2.14 | 0.88 |
| `fusion` | 1008 | %96.1 | 11.57 | 221 | 127.2 | %70.9 | %61.6 | 2.14 | 0.76 |
| `optimized` | 1008 | %95.2 | 11.57 | 222.4 | 126.4 | %87 | %76.4 | 2.14 | 0.58 |
| `maxed` | 1008 | %98.2 | 12.02 | 220.4 | 180.1 | %89.7 | %79.2 | 3 | 0.6 |

## Uzmanlık Başarı Oranları
| Uzmanlık | Seçim | Zafer % |
|---|---:|---:|
| `soulbinder` | 860 | %99.9 |
| `guardian` | 970 | %99.9 |
| `chronomancer` | 944 | %99.8 |
| `executioner` | 2190 | %99.7 |
| `alchemist` | 1281 | %99.6 |
| `stormcaller` | 2293 | %99.3 |

## Füzyon Aktivasyonları
| Füzyon | Tetiklenme | Koşu Oranı % |
|---|---:|---:|
| `golden_apocalypse` | 816 | %8.1 |
| `soul_legion` | 680 | %6.75 |
| `bullet_tempest` | 580 | %5.75 |
| `inferno_plague` | 574 | %5.69 |
| `supernova` | 573 | %5.68 |
| `polar_storm` | 540 | %5.36 |
| `eternal_echo` | 482 | %4.78 |
| `mirror_citadel` | 367 | %3.64 |
| `crimson_harvest` | 247 | %2.45 |
| `godspear` | 206 | %2.04 |

## Dengesizlik Uyarıları
- **Çok Zor (optimized < %50):** 3
  - `r7_s10` Son Mühür: Arkhon'un Tahtı: opt %0, max %41.7
  - `r3_x02` Kuzey Lonca Kasası: opt %33.3, max %100
  - `r7_x02` Kadim Mimar'ın Ebedi Salonu: opt %0, max %8.3
- **Çok Kolay (beginner > %95, r3–r7):** 0
- **Ulaşılamayan Yıldız Görevi (%0):** 1
  - `r7_x02` ★3: Kadim Mimar yeteneğini en az 2 kez kes (`boss_interrupt` target=2)