# Son Mühür V9 — Denge & Simülasyon Raporu (`before` vs `after`)

> **Veri kaynakları:**
> - `tools/simulation/reports/v9-sim-before.json` (`10.080` koşu — `84` bölüm × `10` profil × `12` seed, `220,82 sn`)
> - `tools/simulation/reports/v9-sim-after.json` (`10.080` koşu — aynı `12` seed, `204,52 sn`)

## 1. Önce / Sonra Genel Karşılaştırma (10.080 Koşu)
| Metrik | Önce (`before`) | Sonra (`after`) | Değişim |
|---|---:|---:|---:|
| **Genel Zafer Oranı** | `%94,94` | **`%84,40`** | `-10,54 puan` |
| **Çok Kolay Bölüm (`beginner > %95, r3–r7`)** | `15` | **`0`** | **`-15` (tamamen giderildi)** |
| **Ulaşılamayan Yıldız (%0)** | `10` | **`1`** (`r7_x02` ★3) | **`-9` (%90 çözüldü)** |
| **Çok Zor Bölüm (`optimized < %50`)** | `0` | `3` (`r7_s10`, `r3_x02`, `r7_x02`) | Final + gizli meydan okuma |
| **Hazine Goblini Yakalama** | `%98,8` | `%98,8` | Stabil |
| **Hasar: Kule / Element / Uzmanlık / Sunak / Füzyon** | `%68,25 / %21,22 / %5,07 / %3,13 / %2,33` | `%78,33 / %15,65 / %3,05 / %1,78 / %1,20` | — |

## 2. Krallık Bazlı Önce / Sonra Karşılaştırma
| Krallık | Önce Zafer % | Sonra Zafer % | Önce Ort. Boss (sn) | Sonra Ort. Boss (sn) | Sonra 3★ % | Sonra Kr/dk |
|---|---:|---:|---:|---:|---:|---:|
| `r1` · Obsidyen Harabeleri | %100,0 | **%99,7** | 4,3 | **6,1** | %50,3 | 90,1 |
| `r2` · Zehirli Koruluk | %99,4 | **%97,5** | 4,7 | **7,6** | %64,1 | 94,1 |
| `r3` · Buzul Kalesi | %90,7 | **%83,2** | 3,4 | **5,5** | %48,4 | 109,6 |
| `r4` · Kül İmparatorluğu | %93,0 | **%83,8** | 2,4 | **4,0** | %46,4 | 126,5 |
| `r5` · Kayıp Mekanik Şehir | %96,1 | **%83,8** | 2,5 | **4,6** | %52,0 | 136,2 |
| `r6` · Boşluk Tapınağı | %96,0 | **%83,2** | 2,4 | **5,1** | %47,8 | 172,1 |
| `r7` · Son Mühür | %89,4 | **%59,6** | 3,0 | **5,8** | %40,8 | 178,8 |

## 3. Oyuncu Profili Önce / Sonra Karşılaştırma
| Profil | Önce Zafer % | Sonra Zafer % | Önce Ort. Dalga | Sonra Ort. Dalga | Sonra 2★ % | Sonra 3★ % |
|---|---:|---:|---:|---:|---:|---:|
| `beginner` | %53,8 | **%25,4** | 6,51 | **3,41** | %14,1 | %12,1 |
| `random` | %95,6 | **%50,2** | 11,52 | **6,05** | %30,5 | %26,1 |
| `offense` | %100,0 | **%96,6** | 12,15 | 11,66 | %54,1 | %42,9 |
| `defense` | %100,0 | **%95,2** | 12,15 | 11,46 | %63,1 | %52,5 |
| `economy` | %100,0 | **%96,6** | 12,15 | 11,63 | %55,0 | %44,8 |
| `crit` | %100,0 | **%93,7** | 12,15 | 11,25 | %52,2 | %40,8 |
| `shrine_master` | %100,0 | **%96,7** | 12,15 | 11,67 | %72,1 | %63,3 |
| `fusion` | %100,0 | **%96,1** | 12,15 | 11,57 | %70,9 | %61,6 |
| `optimized` | %100,0 | **%95,2** | 12,15 | 11,57 | %87,0 | %76,4 |
| `maxed` | %100,0 | **%98,2** | 12,15 | 12,02 | %89,7 | %79,2 |

## 4. Uygulanan Denge Ayarları (`before` → `after`)
- **`src/core/game.ts`**: `mode === 6` krallık HP ölçeği `[1.0, 1.18, 1.48, 1.85, 2.35, 2.95, 3.65]`, saldırı ölçeği `[1.0, 1.12, 1.32, 1.55, 1.82, 2.15, 2.55]`; boss HP çarpanı `2,8×` (`rb_*` / `sb_*`: `3,5×`); ilk telgraf `2,2 sn`.
- **`src/core/shrines.ts`**: Campaign (`mode === 6`) boss `interruptCd` `9,0 sn → 4,0 sn` (`mode 0..5` değişmedi).
- **`src/data/stages.ts`**: `boss_interrupt` yıldız hedefleri `r2_s10`, `r3_s10`, `r4_s10`, `r5_s08`, `r5_s10`, `r6_s10`, `r4_x02` için `1`; `r7_s10` ve `r7_x02` için `2`.

## 5. Kalan Sinyal & İsteğe Bağlı İnce Ayar Notları
1. **`r7_s10` (Arkhon'un Tahtı):** `optimized %0`, `maxed %41,7` — gerçek bir final boss duvarı! (Arzu edilirse `r7` ölçeği `3,65 → 3,25` civarına yumuşatılabilir.)
2. **`r7_x02` (Kadim Mimar'ın Ebedi Salonu — Gizli Süper Boss):** `optimized %0`, `maxed %8,3`; yalnızca **★3** (`boss_interrupt` target=2) `%0` kaldı. İsteğe bağlı olarak target `2 → 1` yapılabilir.
3. **`r3_x02` (Kuzey Lonca Kasası — Gizli Bölüm):** `optimized %33,3`, `maxed %100,0` — opsiyonel gizli meydan okuma olarak dengeli.
4. **Uzmanlık & Füzyon:** 6/6 uzmanlık `%99,3–%99,9` (aktif seçimlerde) ve 10/10 füzyon sağlıklı çalışıyor (`golden_apocalypse %8,1` .. `godspear %2,04`).
5. **Hazine Goblini:** `%98,8` yakalama — ileride daha yüksek Click-to-Focus ödülü istenirse `fleeTimer` biraz kısaltılabilir (`9,0 → 6,5 sn`).
