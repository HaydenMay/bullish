// Hired analyst (slice prototype): pings the player with hedged buy/sell tips during the session.
// Unlike public analysts, they get a fuzzy read on HIDDEN state (real worth, product odds, running stories).
// Noise and personality bias both shrink with skill. Seeded and serializable.
import { Rng, hashStr } from './rng.js';

export const ANALYST_CONFIG = {
  pingsPerDay: [2, 4],
  pingTicks: [6, 70],            // when during the session tips can arrive
  candidates: 8,                 // companies they look at for each tip (plus what you own)
  gapNoise: [1.8, 0.3],         // error on the real-worth gap (log), at skill 0 → 100
  productNoise: [0.35, 0.12],    // error on a launch's hit odds
  storySpot: [0.05, 0.5],          // chance they notice a running breakout/slide
  personalityBias: 0.15,         // log-gap tilt at skill 0 (optimist +, skeptic −); fades with skill
  hypeChaserWeight: 0.8,         // a hype chaser mistakes buzz for value (at skill 0)
  minScore: 0.08,                // only ping when the case looks at least this strong
  evalDays: 10,                  // tips are judged on the price this many days later
  personalities: {
    optimist: { label: 'Optimist', voice: ['Honestly?', 'Okay, hear me out:', 'Love this one:'] },
    skeptic:  { label: 'Skeptic',  voice: ['Carefully,', 'Not my usual pick, but', 'Grain of salt:'] },
    hype:     { label: 'Hype chaser', voice: ['Everyone\'s talking about it:', 'Ooh,', 'Trust the buzz:'] },
    steady:   { label: 'Steady',   voice: ['By the numbers,', 'Quick note:', 'My read:'] },
  },
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export class Analyst {
  constructor(seed, { name = 'Jordan', personality = 'optimist', skill = 40 } = {}, cfg = ANALYST_CONFIG) {
    this.cfg = cfg; this.name = name; this.personality = personality; this.skill = skill;
    this.r = new Rng(typeof seed === 'number' ? seed : hashStr(String(seed)), hashStr('analyst'));
    this.schedule = []; this.tips = []; this.nextId = 1;
  }
  toJSON() { return { name: this.name, personality: this.personality, skill: this.skill, schedule: this.schedule, tips: this.tips, nextId: this.nextId, r: this.r.state() }; }
  static fromJSON(o, cfg = ANALYST_CONFIG) { const a = new Analyst(0, o, cfg); Object.assign(a, { schedule: o.schedule, tips: o.tips, nextId: o.nextId }); a.r = new Rng(o.r); return a; }

  startDay() {
    const C = this.cfg, n = this.r.int(...C.pingsPerDay);
    this.schedule = Array.from({ length: n }, () => this.r.int(...C.pingTicks)).sort((a, b) => a - b);
  }

  // what they think of one company: positive = buy case, negative = sell case
  view(m, c) {
    const C = this.cfg, r = this.r, t = this.skill / 100, P = this.personality, reasons = [];
    const noise = lerp(...C.gapNoise, t);
    let score = 0.6 * (Math.log(c.value / m.price(c)) + r.normal() * noise);
    const bias = C.personalityBias * (1 - t) * (P === 'optimist' ? 1 : P === 'skeptic' ? -1 : 0);
    score += bias;
    if (P === 'hype') score += C.hypeChaserWeight * (1 - t) * c.sentiment;
    reasons.push(score > 0 ? 'looks cheap for what the business is really worth' : 'looks pricey for what the business is really worth');
    const pend = m.s.pending.find((p) => p.type === 'product' && p.id === c.id);
    if (pend) {
      const est = clamp(m.hitChance(c) + r.normal() * lerp(...C.productNoise, t), 0, 1);
      const ps = (est - 0.5) * 0.5 * m.jumpScale(c);
      score += ps;
      if (Math.abs(ps) > 0.03) reasons.unshift(ps > 0 ? 'I think their new product is going to land' : 'I don\'t think their new product is any good');
    }
    if (c.story && r.chance(lerp(...C.storySpot, t))) {
      score += c.story.dir * 0.12;
      reasons.unshift(c.story.dir > 0 ? 'business seems to be picking up fast' : 'they seem to be losing ground');
    }
    return { score, reason: reasons[0], noise };
  }

  // call every tick; returns a tip when one is due
  tick(m, positions = {}) {
    if (!this.schedule.length || m.s.tick < this.schedule[0]) return null;
    this.schedule.shift();
    const C = this.cfg, r = this.r, listed = m.listed();
    const owned = listed.filter((c) => positions[c.id]);
    const pool = [...owned];
    for (let i = 0; i < C.candidates && listed.length; i++) pool.push(r.pick(listed));
    let best = null;
    for (const c of new Set(pool)) {
      const v = this.view(m, c), own = !!positions[c.id];
      if ((v.score > 0 && own) || (v.score < 0 && !own)) continue;   // buy tips for things you don't own, sell tips for things you do
      if (Math.abs(v.score) < C.minScore) continue;
      if (!best || Math.abs(v.score) > Math.abs(best.v.score)) best = { c, v };
    }
    if (!best) return null;
    const { c, v } = best, dir = v.score > 0 ? 'buy' : 'sell', strength = Math.abs(v.score) / Math.max(0.05, v.noise);
    const conf = strength > 1.6 ? 'Pretty sure about this one.' : strength > 0.9 ? 'Fairly confident.' : 'Just a hunch.';
    const voice = r.pick(C.personalities[this.personality].voice);
    const text = dir === 'buy' ? `${voice} ${c.ticker} ${v.reason}. ${conf} Want in?` : `${voice} might be time to sell ${c.ticker}: ${v.reason}. ${conf}`;
    const tip = { id: this.nextId++, day: m.s.day, tick: m.s.tick, company: c.id, ticker: c.ticker, dir, conf, text, priceAt: m.price(c), outcome: null };
    this.tips.push(tip); if (this.tips.length > 60) this.tips.shift();
    return tip;
  }

  // judge tips once evalDays have passed (right = price moved the way they said)
  evaluate(m) {
    for (const t of this.tips) if (t.outcome == null && m.s.day - t.day >= this.cfg.evalDays) {
      const c = m.company(t.company), p = c && c.listed ? m.price(c) : 0, ret = p / t.priceAt - 1;
      t.ret = ret; t.outcome = (t.dir === 'buy' ? ret > 0 : ret < 0) ? 'right' : 'wrong';
    }
  }
  record() { const done = this.tips.filter((t) => t.outcome); return { right: done.filter((t) => t.outcome === 'right').length, total: done.length }; }
}
