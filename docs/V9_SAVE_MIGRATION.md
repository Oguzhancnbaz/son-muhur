# SON MÜHÜR V9 — KAYIT TAŞIMA VE UYUMLULUK BELGESİ

**Kayıt Sürümü:** `SAVE_VERSION = 9` · `CHECKPOINT_VERSION = 9`  
**Depolama Anahtarı:** `"son-muhur:1"` (korundu)  
**Otomatik Yedek Anahtarı:** `"son-muhur:1:backup"`

---

## 1. V1–V8 Kayıtlarından Otomatik Taşıma (`migrateSave`)

Eski bir kayıt (`localStorage["son-muhur:1"]`) yüklendiğinde `migrateSave(raw)` aşağıdaki garantileri sağlar:
1. **Sıfır Veri Kaybı:** Tüm mevcut alanlar (`crystals`, `best`, `levels[21]`, `bag[5][6]`, `equipped[5]`, `records[6]`, `daily`, `owned`, `kills`, `claimed`, `perk`, `maxHeat`, `runHistory[<=20]`) doğrulanarak birebir taşınır.
2. **V9 Campaign Başlatma:** Eksik olan `campaign` alanı `freshCampaignSave()` ile temiz başlatılır (`unlockedStages: ["r1_s01"]`, `realmMastery: { r1: 1, ... }`).
3. **Eski `runHistory` Uyumluluğu:** V7 kayıtlarındaki eksik `routeHistory` alanları güvenle `[]` olarak doldurulur.
4. **Devam Eden V8 Seferleri:** V8 checkpoint'i (`version: 8`) yüklendiğinde `mode === 0..5` seferleri kendi V8 kurallarıyla (geriye dönük rota açmadan) sorunsuz devam eder.

---

## 2. Çift Ödül Koruması (`claimedRewards`)

Aşağıdaki tüm tek seferlik ödüller `save.campaign.claimedRewards` listesinde benzersiz anahtarlarla izlenir:
- İlk bölüm tamamlama: `"clear:<stageId>"`
- Her bağımsız yıldız ödülü: `"star:<stageId>:<0|1|2>"` (yıldızlar farklı denemelerde birikir, asla kaybolmaz ve aynı yıldızın ödülü ikinci kez verilmez)
- Krallık ustalık kademeleri: `"mastery:<realmId>:<1..5>"`
- Krallık sandıkları: `"chest:<realmId>"`

---

## 3. İçe/Dışa Aktarma ve Bozuk Kayıt Kurtarma

- **Dışa Aktarma (`exportSaveString`):** `{ version: 9, exportedAt, save, prefs, options }` JSON dizesini üretir.
- **İçe Aktarma (`importSaveString`):** JSON yapısını doğrular, `migrateSave()` ile temizler ve geçersiz girdide mevcut kayda dokunmadan hata döner.
- **Otomatik Yerel Yedekleme (`backupLocalSave`):** Her başarılı `store()` çağrısında geçerli kaydın son sağlıklı kopyası `"son-muhur:1:backup"` anahtarına yazılır.
- **Kurtarma (`recoverLocalSave`):** Ana anahtar bozulmuş/kesilmiş JSON içeriyorsa otomatik olarak yedekten geri yüklenir.
