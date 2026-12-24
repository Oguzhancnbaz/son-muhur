/** Oyun kendi kendine sürerken telefon ekranı kararmasın. Desteklemeyen tarayıcıda sessizce geçilir. */
let lock: WakeLockSentinel | null = null,
  pending = false,
  retryAt = 0;
export function keepAwake(on: boolean) {
  if (!on) {
    void lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (lock || pending || document.hidden || !navigator.wakeLock || performance.now() < retryAt) return;
  pending = true;
  navigator.wakeLock
    .request("screen")
    .then((l) => {
      lock = l;
      l.addEventListener("release", () => {
        if (lock === l) lock = null;
      });
    })
    // Pil tasarrufu açıkken tarayıcı reddeder; her karede yeniden sorulmaz.
    .catch(() => (retryAt = performance.now() + 30000))
    .finally(() => (pending = false));
}
