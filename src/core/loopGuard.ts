/** Oyun döngüsünde bir adım hata verirse sonraki kareleri yaşatır, hata sürerse haber verir. */
export class LoopGuard {
  failures = 0;
  private clean = 0;
  private told = false;
  constructor(
    private log: (e: unknown) => void,
    private onStuck: () => void,
    private limit = 3,
  ) {}
  /** Son adımlar hatalıysa durum yarım kalmış olabilir; kayıt alınmamalı. */
  get failing() {
    return this.failures > 0;
  }
  run(step: () => void): boolean {
    try {
      step();
    } catch (e) {
      this.clean = 0;
      if (++this.failures <= this.limit) this.log(e);
      if (this.failures >= this.limit && !this.told) {
        this.told = true;
        this.onStuck();
      }
      return false;
    }
    // Haber verildiyse yeni tur ya da kayıttan dönüş sıfırlar; bozuk durum kaydedilmesin.
    if (this.failures && !this.told && ++this.clean >= 60) this.reset();
    return true;
  }
  reset() {
    this.failures = this.clean = 0;
    this.told = false;
  }
}
