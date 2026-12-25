export const settings = {
  quality: 0,
  brightness: 92,
  bloom: 55,
  density: 65,
  shake: 35,
  flash: 30,
  numbers: true,
  comfort: false,
  body: 0,
  heart: 0,
  gun: 0,
  bolt: 0,
  aura: 0,
  volume: 55,
  music: 40,
  ambience: 35,
  interfaceVolume: 48,
};
export type Option = keyof typeof settings;
export const looks: Partial<Record<Option, string[]>> = {
  body: ["Tema", "Burç", "Kale"],
  heart: ["Tema", "Küre", "Üçlü"],
  gun: ["Tema", "Top", "Çatal"],
  bolt: ["Tema", "Ok", "Küre"],
  aura: ["Tema", "Kızıl", "Buz", "Altın", "Yeşil", "Mor", "Fildişi"],
};
/** [efekt yoğunluğu, çizim çözünürlüğü]: önce efektler azalır, yetmezse görüntü yumuşar. */
const STEPS = [
  [1, 1],
  [0.7, 1],
  [0.5, 0.85],
  [0.38, 0.72],
  [0.38, 0.6],
];
const ECONOMY = [0.38, 0.72];
const WINDOW = 1.2;
const LAST = STEPS.length - 1;
/** Kare hızını izler; düşünce kaliteyi hemen azaltır, rahatlayınca sabırla geri açar. */
export class Governor {
  step = 0;
  /** Çözünürlük düşürmek işe yaramadıysa bu kadar ölçüm boyunca net kalınır. */
  sharp = 0;
  private time = 0;
  private frames = 0;
  private calm = 0;
  private patience = 4;
  private sinceRaise = 99;
  private startHz = 0;
  private atLast = 0;
  pause() {
    this.time = this.frames = 0;
  }
  tick(dt: number) {
    this.time += dt;
    this.frames++;
    if (this.time < WINDOW) return;
    const hz = this.frames / this.time;
    this.pause();
    this.sinceRaise++;
    if (this.sharp > 0) this.sharp--;
    if (hz < 54) {
      this.calm = 0;
      if (this.step < LAST) {
        // Az önce açılan kalite taşınamadıysa bir sonraki denemeye kadar daha uzun beklenir.
        if (this.sinceRaise <= 3) this.patience = Math.min(48, this.patience * 2);
        if (this.step === 0) this.startHz = hz;
        this.step++;
        this.atLast = 0;
      } else if (!this.sharp && ++this.atLast >= 2) {
        // Yavaşlık çizimden gelmiyor (ör. ekran 30 Hz): görüntüyü boşuna bulandırma.
        if (hz < this.startHz * 1.1) this.sharp = 50;
        this.atLast = 0;
      }
    } else if (hz >= 57 && this.step > 0 && ++this.calm >= this.patience) {
      this.calm = 0;
      this.step--;
      this.sinceRaise = 0;
    }
  }
  get effects() {
    return STEPS[this.step][0];
  }
  get scale() {
    return this.sharp ? 1 : STEPS[this.step][1];
  }
}
const governor = new Governor();
export function adapt(dt: number, inactive: boolean) {
  if (inactive || settings.quality !== 0) governor.pause();
  else governor.tick(dt);
}
/** Telefon ve tabletlerde grafik belleği dardır: dokular küçük tutulur, kenar yumuşatma kapanır. */
export const handheld = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
/** Cihaz görüntüyü bir kez kapattıysa bu sekmede, yeniden yüklense de, hafif çizim sürer. */
const RELIEF = "son-muhur:hafif";
const tab = () => {
  try {
    return sessionStorage;
  } catch {
    return undefined;
  }
};
export const relief = {
  on: tab()?.getItem(RELIEF) === "1",
  set(on: boolean) {
    this.on = on;
    try {
      if (on) tab()?.setItem(RELIEF, "1");
      else tab()?.removeItem(RELIEF);
    } catch {
      // Depolama kapalıysa yalnızca bu oturumda geçerli olur.
    }
  },
};
/** Savaş alanının çizim çözünürlüğü çarpanı; yazılar ve düğmeler etkilenmez. */
export const renderScale = () => {
  const scale = settings.quality === 1 ? ECONOMY[1] : settings.quality === 2 ? 1 : governor.scale;
  return relief.on ? Math.min(scale, ECONOMY[1]) : scale;
};
export function level(k: Option) {
  const factor =
    relief.on || settings.quality === 1 ? ECONOMY[0] : settings.quality === 2 ? 1 : governor.effects;
  return (
    (Number(settings[k]) / 100) *
    (k === "density" ? factor : k === "bloom" ? 0.5 + 0.5 * factor : 1)
  );
}
