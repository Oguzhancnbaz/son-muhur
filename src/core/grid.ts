import { Body } from "../entities";

// A bounded uniform hash grid.
export class Grid {
  cells = new Map<number, Body[]>();
  // Kept for backwards compatibility; points to the most recently returned list.
  result: Body[] = [];

  rebuild(list: Body[]) {
    for (const c of this.cells.values()) c.length = 0;
    for (let idx = 0, len = list.length; idx < len; idx++) {
      const b = list[idx];
      if (!b.live) continue;
      const key = Math.floor(b.x / 64) + Math.floor(b.y / 64) * 1024;
      let c = this.cells.get(key);
      if (!c) this.cells.set(key, (c = []));
      c.push(b);
    }
  }

  // Each call owns its list: a hit can chain into any number of further queries
  // (fusions, elites, shrines) while the caller is still iterating.
  query(x: number, y: number, r: number): Body[] {
    const out: Body[] = (this.result = []);
    const minI = Math.floor((x - r) / 64),
      maxI = Math.floor((x + r) / 64),
      minJ = Math.floor((y - r) / 64),
      maxJ = Math.floor((y + r) / 64);
    for (let j = minJ; j <= maxJ; j++) {
      const row = j * 1024;
      for (let i = minI; i <= maxI; i++) {
        const c = this.cells.get(i + row);
        if (c) {
          for (let k = 0, cl = c.length; k < cl; k++) {
            const b = c[k];
            if (b.live) out.push(b);
          }
        }
      }
    }
    return out;
  }

  // Zero-allocation callback iterator for ultra-hot loops (e.g. separation, auras).
  forEach(x: number, y: number, r: number, fn: (b: Body) => void) {
    const minI = Math.floor((x - r) / 64),
      maxI = Math.floor((x + r) / 64),
      minJ = Math.floor((y - r) / 64),
      maxJ = Math.floor((y + r) / 64);
    for (let j = minJ; j <= maxJ; j++) {
      const row = j * 1024;
      for (let i = minI; i <= maxI; i++) {
        const c = this.cells.get(i + row);
        if (c) {
          for (let k = 0, cl = c.length; k < cl; k++) {
            const b = c[k];
            if (b.live) fn(b);
          }
        }
      }
    }
  }
}
