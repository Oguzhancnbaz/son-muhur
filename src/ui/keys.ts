import { shrines } from "../core/shrines";

// Tuş ve dokunma simgeleri: Kenney Input Prompts 1.5 (CC0), bkz. keys/LICENSE.txt
const files = import.meta.glob("./keys/*.svg", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const NAMES: Record<string, string> = { space: "Boşluk", tab: "Tab", escape: "Esc", tap: "Dokun", click: "Tıkla" };
const icons = new Map(
  Object.entries(files).map(([path, svg]) => {
    const name = path.slice(7, -4),
      label = NAMES[name] ?? name.toUpperCase();
    // Yazı rengini alır ve her boyda net kalır.
    const body = svg.replace(/#FFFFFF/gi, "currentColor").replace(/<svg[^>]*>/, '<svg viewBox="6 6 52 52" aria-hidden="true" focusable="false">');
    return [name, `<span class="key" role="img" aria-label="${label}">${body}</span>`];
  }),
);
export const key = (name: string) => icons.get(name) ?? "";

/** Düğmenin klavyedeki karşılığı. */
const ACT_KEYS: Record<string, string> = { pulse: "space", hire0: "a", hire1: "s", next: "n" };
shrines.forEach((s, i) => (ACT_KEYS["shrine" + i] = s.shortcut.toLowerCase()));
/** İpucunun başındaki simge: dokunmatikte parmak, klavyede o işin tuşu. */
export const promptIcon = (act: string, touch: boolean) => (touch ? key("tap") : key(ACT_KEYS[act] ?? "click"));

const line = (icon: string, title: string, text: string) => `<li>${icon && `<span class="keys">${icon}</span>`}<div><b>${title}</b>${text}</div></li>`;
/** Duraklatma ekranındaki kısa rehber. Dokunmatikte klavye tuşları gösterilmez. */
export function guideView(touch: boolean) {
  const k = (...names: string[]) => (touch ? "" : names.map(key).join(""));
  const range = touch ? "" : key("1") + "<i>–</i>" + key("6");
  return (
    '<details class="guide howto"><summary>Nasıl Oynanır</summary><ul>' +
    line(range, "Kuleni güçlendir", "Altınla hasar, atış hızı, menzil ve diğerlerini yükselt.") +
    line(k("q", "w", "e"), "Sunağa bağlan", "Yıldırım zincirler, Güneş yakar, Ay yavaşlatır. Bağ 4 saniye sürer, 12 saniyede yenilenir. Aynı sunağı üst üste seçersen gücü %70’e iner.") +
    line(k("space"), "Şok dalgası", "Yaklaşanları vurur. Bağ sürerken kullanırsan sunaktan yankı çıkar.") +
    line(k("a", "s"), "Asker al", "Sahada kulenle birlikte savaşır, altınla seviye atlar.") +
    line(k("tab"), "Hedef önceliği", "Kulenin önce kime ateş edeceğini değiştirir. " + (touch ? "Bir düşmana dokunursan" : "Bir düşmana tıklarsan") + " ona odaklanır.") +
    line(k("r"), "Nihai yetenek", "Uzmanlığın 15. dalgada açılınca kullanılır.") +
    line(k("n"), "Sonraki dalga", "Beklemeden çağırırsan ek altın alırsın.") +
    line(k("7", "8", "9"), "Geç oyun", "Aşırı Yük, Takviye ve Ek Kart.") +
    (touch ? "" : line(k("escape"), "Duraklat", "Seçim ekranlarında 1, 2 ve 3 tuşları kart seçer. T temaları açar.")) +
    "</ul><p>Üç farklı sunağı kullanınca azami canının %12’si kadar bariyer kazanırsın (en çok %45’i, sınır en az 80). Altın baklava, kullandığın sunakları gösterir.</p>" +
    "<p>Seferde 5, 10 ve 15. dalgalardan sonra yol seçersin. Güvenli yolda beş dalgayı bitir. Riskli yolda ek hedefi de tamamla. Ödül, yolun son dalgasında verilir.</p></details>"
  );
}
