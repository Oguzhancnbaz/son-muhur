# Son Mühür V9 — Performans Benchmark Raporu

- **Tarih:** 2026-12-22T16:42:02.940Z
- **Çalışma Ortamı:** Node v26.15.1 (Headless 4× hız simülasyon çekirdeği)

## 1. Düşman Yoğunluğu Yük Testi (4× Hız)
| Düşman | Kare | Ort. (ms) | p95 (ms) | p99 (ms) | Sim FPS | 1% Low FPS | Heap Baş (MB) | Heap Son (MB) | Δ Heap |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 220 | 0.355 | 1.467 | 2.288 | 2817 | 414 | 13.18 | 14.38 | +1.2 |
| 200 | 220 | 0.41 | 2.396 | 3.049 | 2438 | 304 | 14.12 | 16.54 | +2.42 |
| 340 | 220 | 0.471 | 2.669 | 3.131 | 2123 | 303 | 20 | 17.24 | -2.76 |
| 500 | 150 | 1.02 | 5.081 | 6.044 | 980 | 159 | 13.24 | 15.63 | +2.39 |
| 750 | 150 | 2.031 | 8.492 | 9.905 | 492 | 100 | 21.48 | 24.22 | +2.74 |

## 2. Final Boss + Çoklu Füzyon Stres Testi
- **Senaryo:** Arkhon + 220 mobs + multi-fusion + ultimate (9 aktif füzyon)
- **Kare süresi:** Ort. `0.791 ms` · p95 `3.945 ms` · p99 `5.58 ms`
- **Simülasyon FPS Kapasitesi:** `1264 FPS` (1% Low: `158 FPS`)
- **Heap:** 27.25 MB → 29.62 MB (Δ +2.36 MB)

## 3. 50 Ardışık Harita ↔ Savaş ↔ Checkpoint Geçişi
- **Geçiş süresi:** Ort. `1.285 ms` · p95 `2.441 ms` · p99 `6.028 ms`
- **Heap:** 29.66 MB → 40.83 MB (Δ +11.17 MB)

## 4. Sonsuz Mod Taşma Güvenliği (Dalga 500 & 1000)
| Dalga | Boss HP | Boss Altın | Yükseltme Maliyeti | Sonlu (Finite) |
|---:|---:|---:|---:|:---:|
| 500 | 79.665.882.978 | 535 | 11.091 | EVET |
| 1000 | 79.665.882.978 | 535 | 11.091 | EVET |

## Notlar
- Headless çekirdek simülasyonu PixiJS render katmanından bağımsız ölçülür; tarayıcı render FPS'i Playwright E2E raporu (`docs/V9_QA_REPORT.md`) ile birlikte değerlendirilmelidir.
- `Grid.forEach()` ring buffer ve `Pool.get()` / `Body.reset()` sayesinde yüksek yoğunlukta bile kararlı bellek profili korunur.