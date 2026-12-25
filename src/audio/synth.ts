import { soldiersOf } from "../data/soldiers";
import { Score } from "./score";
import { level } from "../themes/options";
import { type Theme, root } from "../themes/theme";
declare const __AMBIENCE__: Record<string, string>;

const CHANNEL_COOLDOWNS: Record<string, number> = {
  coin: .14,
  critical: .115,
  allyGuard: .125,
  allyTank: .28,
  warning: .42,
  hurt: .18,
  upgrade: .105,
  breakArmor: .115,
  burst: .24,
  impact: .076,
  kill: 0.065,
  shot: .082,
  arc: 0.055,
  fireBurst: 0.08,
  shieldAura: 0.16,
  interest: 0.12,
  hostile: 0.09,
  uiClick: 0.045,
  mapMove: 0.09,
  eventOpen: 0.18,
  relicEquip: 0.12,
  cosmeticEquip: 0.14,
  modifierPulse: 0.35,
  modifierHazard: 0.35,
  modifierSilence: 0.45,
  modifierPortal: 0.35,
  modifierHealing: 0.4,
  modifierReflect: 0.18,
  star: 0.08,
  chest: 0.25,
  realmDiscover: 0.45,
  bossTelegraph: 0.28,
  bossPhase: 0.35,
  bossDeath: 0.5,
};

const LOW_PRIORITY_SFX = new Set([
  "allyGuard",
  "coin",
  "impact",
  "kill",
  "shot",
  "arc",
  "fireBurst",
  "shieldAura",
  "modifierReflect",
]);

function normalizeRoot(hz: number, min = 180, max = 360): number {
  let f = hz > 0 && Number.isFinite(hz) ? hz : 220;
  while (f < min) f *= 2;
  while (f > max) f *= 0.5;
  return f;
}

const rewards=new Set(["uiClick","star","upgrade","draft","coin","mapMove","interest","chest","cosmeticEquip","relicEquip","realmDiscover","jackpot","eventOpen","clear"]);
const alerts=new Set(["boss","bossPhase","bossTelegraph","warning","hurt","bossDeath"]);
export class Sound {
  ctx?: AudioContext;
  bank = new Map<string, AudioBuffer>();
  theme!: Theme;
  enabled = true;
  score = new Score();
  private generation = 0;
  private channelLast = new Map<string, number>();
  private activeVoices = 0;
  private noiseBuffer?: AudioBuffer;
  private mapStepParity = 0;
  private combat?:GainNode;
  private ui?:GainNode;
  private variation=0;
  updateMix(){
    const c=this.ctx;
    if(!c)return;
    if(!this.combat || !this.ui){
      this.combat=c.createGain();
      this.ui=c.createGain();
      for(const bus of [this.combat,this.ui]){
        bus.gain.value=0;
        bus.connect(this.score.getLimiter(c));
      }
    }
    const audible=this.enabled && !document.hidden;
    this.combat.gain.setTargetAtTime(audible?level("volume")*.86:0,c.currentTime,.012);
    this.ui.gain.setTargetAtTime(audible?level("interfaceVolume")*.82:0,c.currentTime,.012);
    if(!audible)this.score.hide(c);
  }

  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.use(this.theme);
    }
    void this.ctx.resume();
  }

  use(t: Theme) {
    this.theme = t;
    this.updateMix();
    this.bank.clear();
    const generation = ++this.generation;
    if (!this.ctx || !this.enabled || !t?.audio) return;
    const g = globalThis as { location?: { protocol?: string } };
    for (const key of ["shot", "impact", "kill"] as const) {
      if (!t.audio[key]) continue;
      const path = t.audio[key];
      const embedded =
        typeof __AMBIENCE__ !== "undefined" ? __AMBIENCE__[path] : undefined;
      if (!embedded && g.location?.protocol === "file:") continue;
      const bytes = embedded
        ? Promise.resolve(
            Uint8Array.from(atob(embedded), (ch) => ch.charCodeAt(0)).buffer,
          )
        : fetch(root(t) + path).then((r) => r.arrayBuffer());
      bytes
        .then((a) => this.ctx!.decodeAudioData(a))
        .then((b) => {
          if (
            generation !== this.generation ||
            this.theme !== t ||
            !this.enabled
          )
            return;
          this.bank.set(key, b);
        })
        .catch(() => {});
    }
  }

  setBiome(biomeKey: string) {
    this.score.setBiome(biomeKey, this.ctx);
  }

  private getNoiseBuffer(c: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === c.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.max(1, Math.floor((c.sampleRate || 44100) * 0.6));
    const buf = c.createBuffer(1, len, c.sampleRate || 44100);
    const data = buf.getChannelData(0);
    let seed = 0x9e3779b9;
    let last = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const w = (seed / 0xffffffff) * 2 - 1;
      last = last * 0.65 + w * 0.35;
      data[i] = last;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private trackVoice(c: AudioContext, durationSec: number) {
    this.activeVoices++;
    const releaseMs = Math.max(40, Math.ceil((durationSec + 0.08) * 1000));
    setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, releaseMs);
    void c;
  }

  private tone(
    c: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    fromHz: number,
    toHz: number,
    start: number,
    dur: number,
    vol: number,
    attack = 0.008,
  ) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, fromHz), start);
    if (Math.abs(toHz - fromHz) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(24, toHz),
        start + dur,
      );
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.015);
  }

  private noiseBurst(
    c: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    filterType: BiquadFilterType,
    fromHz: number,
    toHz: number,
    q: number,
    vol: number,
    attack = 0.008,
  ) {
    const src = c.createBufferSource();
    src.buffer = this.getNoiseBuffer(c);
    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, fromHz), start);
    if (Math.abs(toHz - fromHz) > 1) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, toHz),
        start + dur,
      );
    }
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  play(s: string, pitch = 1, x=0) {
    const c = this.ctx;
    if (!c || !this.enabled || document.hidden) return;
    const ui=rewards.has(s);
    const alert=alerts.has(s);
    if(level(ui?"interfaceVolume":"volume")<=0)return;
    if(!this.combat || !this.ui)this.updateMix();
    const now = c.currentTime;
    const cooldown = CHANNEL_COOLDOWNS[s];
    if (cooldown !== undefined) {
      const prev = this.channelLast.get(s) ?? -10;
      if (now - prev < cooldown) return;
      this.channelLast.set(s, now);
    }
    if (this.activeVoices >= 10 && LOW_PRIORITY_SFX.has(s)) return;
    if (this.activeVoices >= (alert?22:17)) return;
    if(alert && s!=="hurt")this.score.duckForAlert(c);
    const master=c.createGain();
    master.gain.value=LOW_PRIORITY_SFX.has(s)?1/(1+.085*this.activeVoices):alert?.88:1;
    const dest=ui?this.ui!:this.combat!;
    if(!ui && x && c.createStereoPanner){
      const pan=c.createStereoPanner();
      pan.pan.value=Math.max(-.63,Math.min(.63,x/430));
      master.connect(pan).connect(dest);
    }else master.connect(dest);
    const wobble=LOW_PRIORITY_SFX.has(s)?[1,.973,1.028,.986,1.016][this.variation++%5]:1;

    const buf = this.bank.get(s);
    if (buf) {
      const gain = c.createGain();
      gain.gain.value = 0.23;
      gain.connect(master);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value=wobble;
      src.connect(gain);
      src.start(now);
      this.trackVoice(c, buf.duration);
      return;
    }

    const hz = this.theme?.audio?.hz ?? 220;
    const wave = this.theme?.audio?.wave ?? "triangle";
    const base = normalizeRoot(hz, 196, 330);

    const f=base*wobble;
    const hit=(low:number,high:number,len:number,amp:number,delay=0,type:OscillatorType="sine")=>
      this.tone(c,master,type,low,high,now+delay,len,amp,.003);
    const air=(from:number,to:number,len:number,amp:number,delay=0)=>
      this.noiseBurst(c,master,now+delay,len,"bandpass",from,to,1.25,amp,.002);
    const finish=(d:number)=>this.trackVoice(c,d);
    switch(s){
      case "shot":
        hit(f*1.58,f*.53,.105,.057,0,wave==="sawtooth"?"triangle":wave);
        air(2700,680,.066,.087);
        hit(f*2.25,f*1.09,.09,.014,.011);
        return finish(.11);
      case "allyGuard":
      case "allyTank": {
        const heavy = s==="allyTank";
        const shape = soldiersOf(this.theme?.id)[heavy?1:0].shape;
        if(shape==="ink"){
          const m=heavy?.55:1;
          air(620*m,3150*m,.09,.13);
          air(2200*m,380*m,.16,.15,.04);
          hit(360*m,110*m,.095,.053,.049);
          return finish(.22);
        }
        if(shape==="beam"){
          hit(f*3.6,f*.59,.14,.052);
          hit(f*2.4,f*.42,.12,.026,.01);
          return finish(.16);
        }
        if(shape==="orb"){
          hit(f*.55,f*1.35,.18,.078);
          hit(f*.85,48,.32,.12,.055);
          air(940,165,.31,.16,.035);
          return finish(.39);
        }
        if(heavy){
          hit(158,43,.38,.165);air(1700,185,.3,.26);
          hit(84,55,.31,.089,.041);air(870,390,.12,.11,.13);
          return finish(.39);
        }
        air(4100,680,.135,.126);
        hit(635*wobble,168,.075,.032,.012,"triangle");
        return finish(.15);
      }
      case "impact":case "critical":case "kill":{
        const crit=s==="critical",dead=s==="kill";
        hit(f*(crit?1.7:.94),dead?46:70,dead?.2:.12,crit?.12:.073);
        air(crit?3400:1450,dead?130:420,dead?.19:.085,crit?.22:.14);
        if(crit)hit(f*3.01,f*2.94,.235,.036,.012);
        if(dead)air(660,130,.16,.12,.035);
        return finish(crit?.26:dead?.22:.13);
      }
      case "coin":case "upgrade":case "fortify":{
        const small=s==="coin",root=small?f*2.25*Math.min(1.5,pitch):f;
        const notes=small?[1,1.5]:s==="fortify"?[.75,1,1.5]:[1,1.25,1.5];
        notes.forEach((n,i)=>hit(root*n,root*n*.998,small?.14:.36,small?.027:.058,i*(small?.035:.066)));
        if(!small)air(1200,300,.18,.07);
        return finish(small?.18:.5);
      }
      case "hurt":case "breakArmor":
        air(2250,210,.22,.18);hit(174,52,.24,.135);
        hit(s==="hurt"?115:745,s==="hurt"?72:690,.22,.041,.035,"triangle");
        return finish(.27);
      case "burst":case "nova":case "resonance":
        air(250,2900,.42,.24);hit(183,42,.51,.165);
        hit(f*.75,f*1.5,.55,.067,.055);hit(f*1.125,f*2.25,.52,.085,.075);
        return finish(.63);
    }
    if (s === "star") {
      // Accepts star index (1, 2, 3) OR pitch multiplier.
      const mult =
        pitch === 1
          ? 1
          : pitch === 2
            ? 1.25
            : pitch === 3
              ? 1.5
              : Math.max(0.6, Math.min(2.2, pitch));
      const rootF = normalizeRoot(hz, 240, 390) * 2 * mult;
      this.tone(c, master, "sine", rootF, rootF * 1.005, now, 0.52, 0.095, 0.008);
      this.tone(
        c,
        master,
        "triangle",
        rootF * 2,
        rootF * 2.01,
        now + 0.015,
        0.38,
        0.032,
        0.006,
      );
      if (pitch >= 3) {
        this.tone(
          c,
          master,
          "sine",
          rootF * 1.5,
          rootF * 1.51,
          now + 0.055,
          0.62,
          0.055,
          0.012,
        );
      }
      this.trackVoice(c, 0.68);
      return;
    }

    if (s === "chest") {
      // Low wooden/brass unlock thud + ascending crystalline shimmer.
      this.tone(c, master, "triangle", 150, 88, now, 0.24, 0.095, 0.006);
      this.noiseBurst(c, master, now, 0.14, "bandpass", 900, 1800, 1.8, 0.032, 0.005);
      const chimeRoot = base * 2 * Math.max(0.75, Math.min(1.5, pitch));
      const ratios = [1, 1.25, 1.5, 2];
      ratios.forEach((r, i) => {
        const t0 = now + 0.055 + i * 0.048;
        this.tone(c, master, "sine", chimeRoot * r, chimeRoot * r * 1.006, t0, 0.42 + i * 0.06, 0.058 - i * 0.004, 0.008);
      });
      this.trackVoice(c, 0.72);
      return;
    }

    if (s === "realmDiscover") {
      // Deep warm horn/chord swell for discovering a new realm.
      const r = normalizeRoot(hz, 110, 165) * Math.max(0.75, Math.min(1.4, pitch));
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(320, now);
      lp.frequency.exponentialRampToValueAtTime(980, now + 0.45);
      lp.frequency.exponentialRampToValueAtTime(380, now + 1.45);
      lp.Q.value = 0.9;
      lp.connect(master);

      this.tone(c, lp, "sawtooth", r, r * 1.003, now, 1.45, 0.065, 0.22);
      this.tone(c, lp, "triangle", r * 1.5, r * 1.503, now + 0.08, 1.38, 0.055, 0.24);
      this.tone(c, master, "sine", r * 0.5, r * 0.5, now, 1.5, 0.085, 0.18);
      this.tone(c, master, "sine", r * 3, r * 3.01, now + 0.2, 1.15, 0.028, 0.16);
      this.trackVoice(c, 1.55);
      return;
    }

    if (s === "bossTelegraph") {
      // Clear, restrained double low warning pulse.
      const p = Math.max(0.75, Math.min(1.4, pitch));
      for (const offset of [0, 0.15]) {
        const t0 = now + offset;
        this.tone(c, master, "triangle", 128 * p, 84 * p, t0, 0.16, 0.095, 0.01);
        this.tone(c, master, "sine", 256 * p, 168 * p, t0, 0.12, 0.032, 0.008);
      }
      this.trackVoice(c, 0.34);
      return;
    }

    if (s === "bossPhase") {
      // Dramatic phase-shift sting: sub drop + dark filtered brassy fifth.
      const p = Math.max(0.75, Math.min(1.35, pitch));
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(280, now + 0.85);
      lp.Q.value = 1.4;
      lp.connect(master);

      this.tone(c, master, "sine", 168 * p, 46 * p, now, 0.82, 0.12, 0.008);
      this.tone(c, lp, "sawtooth", 110 * p, 103.8 * p, now, 0.78, 0.055, 0.025);
      this.tone(c, lp, "sawtooth", 165 * p, 155.6 * p, now + 0.02, 0.74, 0.048, 0.03);
      this.noiseBurst(c, master, now, 0.42, "bandpass", 750, 220, 1.2, 0.042, 0.015);
      this.trackVoice(c, 0.88);
      return;
    }

    if (s === "bossDeath") {
      // Deep resonant collapse + low rumble + fading hollow triad.
      const p = Math.max(0.75, Math.min(1.3, pitch));
      this.tone(c, master, "sine", 136 * p, 28 * p, now, 1.35, 0.13, 0.012);
      this.tone(c, master, "triangle", 190 * p, 42 * p, now, 0.95, 0.068, 0.01);
      this.noiseBurst(c, master, now, 1.1, "lowpass", 620, 120, 0.8, 0.075, 0.015);
      const decayNotes = [
        [0.08, 392 * p, 293.66 * p, 0.75, 0.036],
        [0.2, 293.66 * p, 220 * p, 0.82, 0.034],
        [0.34, 220 * p, 146.83 * p, 0.92, 0.032],
      ];
      for (const [d, f0, f1, dur, vol] of decayNotes) {
        this.tone(c, master, "sine", f0, f1, now + d, dur, vol, 0.02);
      }
      this.trackVoice(c, 1.4);
      return;
    }

    if (s === "relicEquip") {
      // Arcane metallic lock-in chime.
      const r = base * 2 * Math.max(0.8, Math.min(1.5, pitch));
      this.noiseBurst(c, master, now, 0.04, "bandpass", 2200, 3200, 3.2, 0.028, 0.002);
      this.tone(c, master, "triangle", r, r * 1.005, now + 0.012, 0.26, 0.062, 0.005);
      this.tone(c, master, "sine", r * 1.5, r * 1.508, now + 0.055, 0.44, 0.056, 0.008);
      this.trackVoice(c, 0.52);
      return;
    }

    if (s === "cosmeticEquip") {
      const r = base * 2 * Math.max(0.85, Math.min(1.4, pitch));
      this.tone(c, master, "sine", r * 1.25, r * 1.26, now, 0.36, 0.055, 0.01);
      this.tone(c, master, "sine", r * 1.875, r * 1.89, now + 0.06, 0.44, 0.048, 0.012);
      this.trackVoice(c, 0.52);
      return;
    }

    if (
      s === "modifierPulse" ||
      s === "modifierHazard" ||
      s === "modifierSilence" ||
      s === "modifierPortal" ||
      s === "modifierHealing" ||
      s === "modifierReflect"
    ) {
      if (s === "modifierHazard") {
        this.tone(c, master, "triangle", 155, 62, now, 0.3, 0.078, 0.012);
        this.noiseBurst(c, master, now, 0.22, "lowpass", 720, 180, 1.1, 0.04, 0.01);
      } else if (s === "modifierSilence") {
        this.tone(c, master, "sine", 340, 175, now, 0.42, 0.058, 0.025);
        this.tone(c, master, "triangle", 255, 130, now + 0.05, 0.38, 0.032, 0.02);
      } else if (s === "modifierPortal") {
        this.tone(c, master, "sine", 240, 480, now, 0.32, 0.046, 0.03);
        this.tone(c, master, "triangle", 360, 220, now + 0.06, 0.28, 0.028, 0.02);
      } else if (s === "modifierHealing") {
        this.tone(c, master, "sine", base * 1.5, base * 2, now, 0.36, 0.045, 0.03);
      } else if (s === "modifierReflect") {
        this.tone(c, master, "triangle", 520 * pitch, 280 * pitch, now, 0.09, 0.034, 0.004);
      } else {
        this.tone(c, master, "sine", base * 1.2, base * 1.8, now, 0.26, 0.042, 0.015);
      }
      this.trackVoice(c, 0.44);
      return;
    }

    if (s === "eventOpen") {
      // Mysterious soft bell-like swell.
      const r = base * 1.5 * Math.max(0.8, Math.min(1.4, pitch));
      this.tone(c, master, "sine", r, r * 1.004, now, 0.68, 0.058, 0.04);
      this.tone(c, master, "sine", r * 1.498, r * 1.506, now + 0.09, 0.72, 0.046, 0.05);
      this.tone(c, master, "triangle", r * 2.245, r * 2.25, now + 0.17, 0.58, 0.022, 0.04);
      this.trackVoice(c, 0.85);
      return;
    }

    if (s === "uiClick") {
      // Soft tactile wooden/stone tap.
      const p = Math.max(0.8, Math.min(1.3, pitch));
      this.tone(c, master, "triangle", 320 * p, 155 * p, now, 0.036, 0.052, 0.002);
      this.noiseBurst(c, master, now, 0.018, "bandpass", 1200 * p, 800 * p, 1.5, 0.018, 0.001);
      this.trackVoice(c, 0.06);
      return;
    }

    if (s === "mapMove") {
      // Subtle alternating footstep / stone slide on the world map.
      const alt = this.mapStepParity++ % 2 === 0 ? 1 : 0.92;
      const p = Math.max(0.8, Math.min(1.25, pitch)) * alt;
      this.tone(c, master, "triangle", 142 * p, 92 * p, now, 0.072, 0.038, 0.006);
      this.noiseBurst(c, master, now, 0.065, "bandpass", 520 * p, 340 * p, 1.1, 0.024, 0.006);
      this.trackVoice(c, 0.1);
      return;
    }

    // Remaining theme-pitched cues.
    const gain = c.createGain();
    gain.connect(master);
    const notes: Record<string, number[]> = {
      link: [1.3, 3.2, 0.32, 0.065],
      echo: [2.5, 0.65, 0.54, 0.09],
      arc: [2.2, 1.2, 0.1, 0.034],
      boss: [1.5, 0.18, 0.95, 0.16],
      draft: [1, 3, 0.62, 0.1],
      warning: [2, 0.4, 0.5, 0.1],
      hostile: [0.6, 1.1, 0.25, 0.056],
      wave: [1, 2, 0.56, 0.06],
      interrupt: [3.4, 0.55, 0.34, 0.13],
      overcharge: [1.2, 3.6, 0.58, 0.11],
      fever: [1, 2, 0.55, 0.11],
      jackpot: [2.4, 3.6, 0.22, 0.095],
      interest: [2.6, 3.9, 0.22, 0.06],
      shieldAura: [1.6, 2.4, 0.24, 0.038],
      fireBurst: [0.9, 0.35, 0.22, 0.052],
      clear: [2, 4, 0.5, 0.075],
      end: [2, 0.34, 0.98, 0.11],
    };
    const n = notes[s];
    if (!n) return;
    const osc = c.createOscillator();
    osc.type =
      s === "shieldAura" || s === "interest"
        ? "sine"
        : s === "fireBurst"
          ? "triangle"
          : wave;
    osc.frequency.setValueAtTime(hz * n[0] * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(hz * n[1] * pitch, now + n[2]);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(n[3], now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n[2]);
    osc.connect(gain);
    osc.start();
    osc.stop(now + n[2] + 0.01);
    let maxDur = n[2];
    if (s === "interrupt" || s === "overcharge") {
      const mul =
        s === "interrupt" ? [2.1, 4.2, 0.18, 0.08] : [1.8, 5.4, 0.52, 0.065];
      this.tone(
        c,
        master,
        s === "interrupt" ? "triangle" : "sine",
        hz * mul[0] * pitch,
        hz * mul[1] * pitch,
        now,
        mul[2],
        mul[3],
        0.01,
      );
      maxDur = Math.max(maxDur, mul[2]);
    }
    if (s === "fever") {
      for (const [delay, ratio, dur, vol] of [
        [0, 1.25, 0.45, 0.075],
        [0.08, 1.5, 0.5, 0.08],
        [0.16, 2, 0.55, 0.085],
      ]) {
        this.tone(
          c,
          master,
          "triangle",
          hz * ratio * pitch,
          hz * ratio * 1.5 * pitch,
          now + delay,
          dur,
          vol,
          0.012,
        );
        maxDur = Math.max(maxDur, delay + dur);
      }
    }
    if (s === "jackpot") {
      for (const [delay, from, to, dur] of [
        [0.055, 3, 4.5, 0.19],
        [0.115, 3.6, 5.4, 0.24],
        [0.18, 4.2, 6, 0.28],
      ]) {
        this.tone(
          c,
          master,
          "sine",
          hz * from * pitch,
          hz * to * pitch,
          now + delay,
          dur,
          0.082,
          0.008,
        );
        maxDur = Math.max(maxDur, delay + dur);
      }
    }
    this.trackVoice(c, maxDur);
  }
}
