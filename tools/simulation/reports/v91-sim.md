# Son Mühür V9 — Simülasyon Raporu (v91-cal)

- **Toplam Koşu:** 10.080 (84 bölüm × 10 profil × 12 seed)
- **Süre:** 229.12 sn (7 worker)
- **Genel Zafer Oranı:** %83.97
- **Hazine Goblini Yakalama:** %98.7 (14475/14659)
- **Toplam Çözülen Olay:** 16992 · **Kesilen Elit:** 328411
- **Hasar Dağılımı:** Kule %78.65 · Element %16.09 · Füzyon %1.06 · Uzmanlık %2.96 · Sunak %1.24

## Krallık Özeti
| Krallık | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 3★ % | Ort. Boss (sn) | Ort. Füzyon |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| r1 · Obsidyen Harabeleri | 1440 | %100 | 9.75 | 190.6 | 94.5 | %63.5 | 5.9 | 0.41 |
| r2 · Zehirli Koruluk | 1440 | %98.2 | 11 | 209.3 | 102.9 | %71 | 7.3 | 0.53 |
| r3 · Buzul Kalesi | 1440 | %80.8 | 9.87 | 193.9 | 117.6 | %51.5 | 5.2 | 0.49 |
| r4 · Kül İmparatorluğu | 1440 | %83.1 | 10.4 | 196.7 | 135.7 | %48.4 | 4.2 | 0.53 |
| r5 · Kayıp Mekanik Şehir | 1440 | %83.3 | 10.91 | 204.6 | 149.4 | %57.2 | 5 | 0.58 |
| r6 · Boşluk Tapınağı | 1440 | %84 | 11.28 | 210.6 | 181.2 | %47.8 | 4.7 | 0.63 |
| r7 · Son Mühür | 1440 | %58.4 | 8.86 | 169 | 203.2 | %36.9 | 5.9 | 0.43 |

## Profil Özeti
| Profil | Koşu | Zafer % | Ort. Dalga | Ort. Süre (sn) | Kr/dk | 2★ % | 3★ % | Ort. Emanet | Ort. Füzyon |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `beginner` | 1008 | %26.3 | 3.5 | 64.9 | 72.7 | %18.5 | %15.6 | 0 | 0.1 |
| `random` | 1008 | %48.5 | 5.94 | 113.1 | 95.3 | %32.8 | %28.9 | 0 | 0.22 |
| `offense` | 1008 | %96.4 | 11.82 | 227.1 | 134.7 | %64.1 | %48.4 | 2.14 | 0.41 |
| `defense` | 1008 | %92.3 | 11.1 | 222.3 | 123.4 | %70.1 | %57.2 | 2.14 | 0.46 |
| `economy` | 1008 | %97.6 | 12.15 | 230.9 | 148.9 | %66.3 | %51.7 | 2.14 | 0.72 |
| `crit` | 1008 | %93 | 11.17 | 214.9 | 130.3 | %61.7 | %46.3 | 2.14 | 0.38 |
| `shrine_master` | 1008 | %94.1 | 11.4 | 217.4 | 132.9 | %80.5 | %68.5 | 2.14 | 0.86 |
| `fusion` | 1008 | %95.2 | 11.57 | 221.4 | 133.7 | %80.7 | %67.6 | 2.14 | 0.76 |
| `optimized` | 1008 | %97.9 | 12.15 | 231.3 | 138.1 | %89.7 | %76.6 | 2.14 | 0.61 |
| `maxed` | 1008 | %98.3 | 12.15 | 220.5 | 218.3 | %90.3 | %76.8 | 3 | 0.61 |

## Uzmanlık Başarı Oranları
| Uzmanlık | Seçim | Zafer % |
|---|---:|---:|
| `guardian` | 1025 | %99.5 |
| `executioner` | 2218 | %99.2 |
| `soulbinder` | 846 | %98.9 |
| `chronomancer` | 838 | %98.8 |
| `stormcaller` | 2356 | %98.4 |
| `alchemist` | 1286 | %98 |

## Füzyon Aktivasyonları
| Füzyon | Tetiklenme | Koşu Oranı % |
|---|---:|---:|
| `golden_apocalypse` | 866 | %8.59 |
| `soul_legion` | 690 | %6.85 |
| `inferno_plague` | 607 | %6.02 |
| `bullet_tempest` | 606 | %6.01 |
| `supernova` | 568 | %5.63 |
| `polar_storm` | 513 | %5.09 |
| `eternal_echo` | 480 | %4.76 |
| `mirror_citadel` | 378 | %3.75 |
| `crimson_harvest` | 246 | %2.44 |
| `godspear` | 222 | %2.2 |

## Dengesizlik Uyarıları
- **Çok Zor (optimized < %50):** 2
  - `r7_s10` Son Mühür: Arkhon'un Tahtı: opt %16.7, max %41.7
  - `r7_x02` Kadim Mimar'ın Ebedi Salonu: opt %8.3, max %16.7
- **Çok Kolay (beginner > %95, r3–r7):** 0
- **Ulaşılamayan Yıldız Görevi (%0):** 3
  - `r3_s08` ★2: Boss yeteneğini en az 1 kez kes (`boss_interrupt` target=1)
  - `r4_x02` ★2: Boss yeteneğini en az 1 kez kes (`boss_interrupt` target=1)
  - `r7_x02` ★3: Kadim Mimar yeteneğini en az 1 kez kes (`boss_interrupt` target=1)