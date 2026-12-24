import { ALL_STAGES } from "./stages";
import { REALMS } from "./realms";

/** Boss sözleri: sahaya çıkarken ve yıkılırken. Anahtarlar `getActiveBossMeta().id` ile aynıdır. */
export const BOSS_LINES: Record<string, { name: string; enter: string; fall: string }> = {
  classic_0: { name: "Taş Muhafız", enter: "Bu kapıyı bin yıl tuttum. Seni de tutarım.", fall: "Taş da yorulurmuş… Nöbet artık senin." },
  classic_1: { name: "Örümcek Kraliçe", enter: "Yavrularım aç, küçük kule.", fall: "Ağlarım… tek tek kopuyor." },
  classic_2: { name: "Ölü Kral", enter: "Tahtımı gömdüler, ordumu gömemediler.", fall: "İkinci ölüm… ilkinden daha sessiz." },
  classic_3: { name: "Kadim Ejderha", enter: "Gökyüzü benimdi. Şimdi yer de öyle.", fall: "Ateşim sönüyor, adım sönmez." },
  classic_4: { name: "Boşluğun Gözü", enter: "Seni sen doğmadan önce gördüm.", fall: "Bunu… görmemiştim." },
  classic_5: { name: "Karanlık Hükümdar", enter: "Işığını söndürmeye değil, almaya geldim.", fall: "Karanlık bitmez, yalnızca sahibi değişir." },
  classic_6: { name: "Dişli Dev", enter: "HEDEF: KULE. SONUÇ: YIKIM.", fall: "HATA. HATA. SONUÇ: YENİLGİ." },
  classic_7: { name: "Ay Avcısı", enter: "Ay doğdu. Av başladı.", fall: "Demek bu gece av bendim." },
  classic_8: { name: "Buz Hanı", enter: "Kışım surlarını dinlemez.", fall: "Bahar… ne tuhaf bir sıcaklık." },
  classic_9: { name: "Mühür Yiyen", enter: "Altı mühür yedim. Seninki sonuncusu.", fall: "Boğazımda kaldın, küçük ışık." },
  rb_obsidian: { name: "Malakor", enter: "Çatlağı ben açmadım. Yalnızca bekledim.", fall: "Harabeler sana emanet, yabancı." },
  rb_grove: { name: "Sylvara", enter: "Kökler unutmaz; ben hiç unutmam.", fall: "Zehir çekiliyor… Koruluk yine nefes alıyor." },
  rb_glacier: { name: "Borealis", enter: "Burada zaman bile diz çöker.", fall: "Buz çözülünce altından utancım çıktı." },
  rb_ash: { name: "Ignivar", enter: "İmparatorluğum kül oldu. Sıra sende.", fall: "Son korum da söndü. Teşekkür ederim." },
  rb_clockwork: { name: "Chronos-IX", enter: "Yenilme ihtimalim hesaplandı: sıfır.", fall: "Hesapta… sen yoktun." },
  rb_void: { name: "Xylaroth", enter: "Ben bu dünyanın diğer yüzüyüm.", fall: "Yarık kapanıyor. Ama o, beni duydu." },
  rb_final_seal: { name: "Arkhon", enter: "Mührü siz yapmadınız. Beni içine kapattınız.", fall: "O hâlde sen tut, bekçi… Tutabildiğin kadar." },
  sb_eternal_architect: { name: "Kadim Mimar", enter: "Her taşı ben çizdim. Senin yenilgini de.", fall: "Planımda bir kusur vardı: umut." },
};
export const NEMESIS_LINES = ["Yaram kapanmadı. Seninki de kapanmayacak.", "Yine sen. Güzel.", "Bu kuleyi ezbere biliyorum artık."];

export const PROLOGUE = "Yedi krallık, yedi mühür dövdü ve içlerine kendi korkularını kapattı. Mühürler bir bir çatlıyor. Ayakta kalan tek kule sensin.";
export const EPILOGUE = [
  "Arkhon düştüğünde ses çıkmadı. Yalnızca yedi krallığın çanları, yüzyıllardır ilk kez, aynı anda sustu.",
  "Malakor'un harabelerine çocuklar döndü. Koruluk yeşerdi. Buzul Kalesi'nin kapıları kendiliğinden açıldı.",
  "Son Mühür kapandı. Onu kapalı tutan şey ne taş ne de rün: Her gece yanmaya devam eden bir kule.",
];

export type StoryPage = { id: string; title: string; text: string; hint: string };
export type StoryChapter = { id: string; name: string; accent: string; intro: string; pages: StoryPage[] };
export const STORY: StoryChapter[] = REALMS.map((r) => ({
  id: r.id,
  name: r.name,
  accent: r.palette.accent,
  intro: r.lore,
  pages: ALL_STAGES.filter((s) => s.realmId === r.id && s.firstClear.loreText).map((s) => ({
    id: s.id,
    title: s.firstClear.loreTitle ?? s.name,
    text: s.firstClear.loreText!,
    hint: s.isSecret ? "Gizli bir bölümde saklı" : `“${s.name}” bölümünü kazan`,
  })),
}));
export const PAGE_COUNT = STORY.reduce((n, c) => n + c.pages.length, 0);
