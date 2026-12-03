// Seeded, serializable randomness. Every subsystem gets its own stream so adding
// a random call in one place never shifts the numbers somewhere else.

// sfc32: small, fast, good quality, and its whole state is four 32-bit ints.
export class Rng {
  constructor(seed, salt = 0) {
    if (Array.isArray(seed)) { this.s = seed.slice(); return; }
    // spread the seed into four words (splitmix32)
    let x = (hashStr(String(seed)) ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
    const next = () => { x = (x + 0x9e3779b9) >>> 0; let z = x; z = Math.imul(z ^ (z >>> 16), 0x85ebca6b); z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35); return (z ^ (z >>> 16)) >>> 0; };
    this.s = [next(), next(), next(), next()];
    for (let i = 0; i < 12; i++) this.u32();
  }
  u32() {
    let [a, b, c, d] = this.s;
    const t = (((a + b) >>> 0) + d) >>> 0;
    d = (d + 1) >>> 0; a = b ^ (b >>> 9); b = (c + (c << 3)) >>> 0; c = ((c << 21) | (c >>> 11)) >>> 0; c = (c + t) >>> 0;
    this.s = [a >>> 0, b, c, d];
    return t;
  }
  next() { return this.u32() / 4294967296; }                       // [0, 1)
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }   // inclusive
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  normal() {                                                         // Box–Muller (no cached spare, keeps state simple)
    let u = 0; while (u === 0) u = this.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.next());
  }
  lognormal(sigma) { return Math.exp(sigma * this.normal() - 0.5 * sigma * sigma); }
  state() { return this.s.slice(); }
}

export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
