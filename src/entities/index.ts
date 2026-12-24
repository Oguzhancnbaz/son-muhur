export type Kind =
  | "swarm"
  | "tank"
  | "ranged"
  | "boss"
  | "splitter"
  | "shielder"
  | "dasher"
  | "treasure";

export class Body {
  scorch = 0;
  embers = 0;
  emberTimer = 0.5;
  freeze = 0;
  slow = 0;
  dot = 0;
  dotTick = 0;
  armor = 0;
  special = 0;
  summon = false;
  shieldTimer = 0;
  dashTimer = 0;
  dashBurst = 0;
  splitChild = false;
  freezeResist = 0;
  interruptCd = 0;
  iceSalvo = false;
  fleeTimer = 0;
  superCrit = false;
  source = "";
  id = 0;
  x = 0;
  y = 0;
  angle = 0;
  age = 0;
  live = false;
  kind: Kind = "swarm";
  hp = 0;
  max = 0;
  r = 0;
  timer = 0;
  gold = 0;
  hit = 0;
  speed = 0;
  attack = 0;
  friendly = false;
  crit = false;
  target = 0;
  bounce = 0;
  past: number[] = [];
  vx = 0;
  vy = 0;
  ox = 0;
  oy = 0;

  // V7 fields (all reset cleanly in reset())
  elite = false;
  affixes: string[] = [];
  bossPhase: 1 | 2 | 3 = 1;
  telegraph = 0;
  telegraphMax = 0;
  telegraphSkill = "";
  enraged = false;
  bossAliveTime = 0;
  spectralTimer = 0;
  spectralActive = false;
  regenTimer = 0;
  commanderBuff = 0;
  brittle = 0;
  dilation = 0;
  shockStacks = 0;
  marked = 0;
  pierceLeft = 0;
  spirit = false;
  damageTag = "";

  // V9 archetype & realm fields (all reset cleanly in reset())
  archetype = "";
  v9BossId = "";
  stealth = 0;
  burrow = 0;
  interceptCd = 0;
  healTimer = 0;
  summonTimer = 0;
  blinkTimer = 0;
  decoyTimer = 0;
  hasteBuff = 0;
  realmTint = 0;
  /** Ezeli düşmansa kuleyi kaç kez yendiği. */
  nemesis = 0;

  reset() {
    this.scorch = 0;
    this.embers = 0;
    this.emberTimer = 0.5;
    this.freeze = 0;
    this.slow = 0;
    this.dot = 0;
    this.dotTick = 0;
    this.armor = 0;
    this.special = 0;
    this.summon = false;
    this.shieldTimer = 0;
    this.dashTimer = 0;
    this.dashBurst = 0;
    this.splitChild = false;
    this.freezeResist = 0;
    this.interruptCd = 0;
    this.iceSalvo = false;
    this.fleeTimer = 0;
    this.superCrit = false;
    this.source = "";
    this.id = 0;
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.age = 0;
    this.kind = "swarm";
    this.hp = 0;
    this.max = 0;
    this.r = 0;
    this.timer = 0;
    this.gold = 0;
    this.hit = 0;
    this.speed = 0;
    this.attack = 0;
    this.friendly = false;
    this.crit = false;
    this.target = 0;
    this.bounce = 0;
    this.past.length = 0;
    this.vx = 0;
    this.vy = 0;
    this.ox = 0;
    this.oy = 0;
    this.elite = false;
    this.affixes.length = 0;
    this.bossPhase = 1;
    this.telegraph = 0;
    this.telegraphMax = 0;
    this.telegraphSkill = "";
    this.enraged = false;
    this.bossAliveTime = 0;
    this.spectralTimer = 0;
    this.spectralActive = false;
    this.regenTimer = 0;
    this.commanderBuff = 0;
    this.brittle = 0;
    this.dilation = 0;
    this.shockStacks = 0;
    this.marked = 0;
    this.pierceLeft = 0;
    this.spirit = false;
    this.damageTag = "";
    this.archetype = "";
    this.v9BossId = "";
    this.stealth = 0;
    this.burrow = 0;
    this.interceptCd = 0;
    this.healTimer = 0;
    this.summonTimer = 0;
    this.blinkTimer = 0;
    this.decoyTimer = 0;
    this.hasteBuff = 0;
    this.realmTint = 0;
  }
}

export class Pool<T extends { live: boolean; reset?: () => void }> {
  active: T[] = [];
  free: T[] = [];
  constructor(
    private make: () => T,
    n: number,
  ) {
    while (n-- > 0) this.free.push(make());
  }
  get() {
    const o = this.free.pop() ?? this.make();
    if (o.reset) o.reset();
    o.live = true;
    this.active.push(o);
    return o;
  }
  sweep() {
    let i = 0;
    for (const o of this.active)
      if (o.live) this.active[i++] = o;
      else this.free.push(o);
    this.active.length = i;
  }
  clear() {
    for (const o of this.active) o.live = false;
    this.sweep();
  }
}
