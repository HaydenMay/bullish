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
  answerTicks: [[6, 10], [2, 4]], // how long an answer takes (5 game-min per tick), at skill 0 → 100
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
    this.schedule = []; this.tips = []; this.nextId = 1; this.asks = []; this.seedBase = String(seed);
  }
  toJSON() { return { name: this.name, personality: this.personality, skill: this.skill, schedule: this.schedule, tips: this.tips, nextId: this.nextId, asks: this.asks, seedBase: this.seedBase, r: this.r.state() }; }
  static fromJSON(o, cfg = ANALYST_CONFIG) { const a = new Analyst(0, o, cfg); Object.assign(a, { schedule: o.schedule, tips: o.tips, nextId: o.nextId, asks: o.asks || [], seedBase: o.seedBase || String(o.name) }); a.r = new Rng(o.r); return a; }

  startDay() {
    const C = this.cfg, n = this.r.int(...C.pingsPerDay);
    this.schedule = Array.from({ length: n }, () => this.r.int(...C.pingTicks)).sort((a, b) => a - b);
  }

  // what they think of one company: positive = buy case, negative = sell case
  view(m, c, r = this.r) {
    const C = this.cfg, t = this.skill / 100, P = this.personality, reasons = [];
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

  // ---- ask on demand (Hayden): unlimited, but answers take time; same question → same answer that day
  // an opinion is fixed for (day, company, how much news it has had) so re-asking can't re-roll the noise
  steadyView(m, c) {
    const news = (m.s.eventLog || []).filter((e) => e.company === c.id).length;
    return this.view(m, c, new Rng(hashStr(`${this.seedBase}:${m.s.day}:${c.id}:${news}`), hashStr('opinion')));
  }
  ask(m, kind, companyId, { sessionOpen = true } = {}) {
    const C = this.cfg, t = this.skill / 100, dur = this.r.int(Math.round(lerp(C.answerTicks[0][0], C.answerTicks[1][0], t)), Math.round(lerp(C.answerTicks[0][1], C.answerTicks[1][1], t)));
    const at = sessionOpen ? { day: m.s.day, tick: m.s.tick + dur } : { day: m.s.day + 1, tick: dur };
    const q = { id: this.nextId++, kind, company: companyId ?? null, askedDay: m.s.day, askedTick: m.s.tick, readyDay: at.day, readyTick: at.tick, status: 'working', answer: null };
    if (q.readyTick >= m.cfg.ticksPerDay) { q.readyDay += 1; q.readyTick -= m.cfg.ticksPerDay; }
    this.asks.push(q); if (this.asks.length > 40) this.asks.shift();
    return q;
  }
  // call each tick (and at the start of a day); returns asks that just got answered
  poll(m, positions = {}) {
    const done = [];
    for (const q of this.asks) if (q.status === 'working' && (m.s.day > q.readyDay || (m.s.day === q.readyDay && m.s.tick >= q.readyTick))) {
      q.answer = q.kind === 'ideas' ? this.ideas(m, positions) : this.opinion(m, m.company(q.company), positions);
      q.status = 'ready'; done.push(q);
      if (q.answer && q.answer.dir !== 'hold') { const tip = { id: this.nextId++, day: m.s.day, tick: m.s.tick, company: q.answer.company, ticker: q.answer.ticker, dir: q.answer.dir, conf: q.answer.conf, text: q.answer.text, priceAt: q.answer.priceAt, outcome: null }; this.tips.push(tip); if (this.tips.length > 60) this.tips.shift(); }
    }
    return done;
  }
  phrase(c, v, dir) {
    const strength = Math.abs(v.score) / Math.max(0.05, v.noise);
    const conf = strength > 1.6 ? 'Pretty sure about this one.' : strength > 0.9 ? 'Fairly confident.' : 'Just a hunch.';
    const voice = this.cfg.personalities[this.personality].voice[c.id % 3];
    const text = dir === 'buy' ? `${voice} ${c.ticker} ${v.reason}. ${conf}` : dir === 'sell' ? `${voice} I'd sell ${c.ticker}: it ${v.reason}. ${conf}` : `${voice} no strong feeling on ${c.ticker} either way. I'd sit this one out for now.`;
    return { conf, text };
  }
  opinion(m, c, positions) {
    if (!c || !c.listed) return { dir: 'hold', text: 'That company is gone.', company: c?.id, ticker: c?.ticker };
    const v = this.steadyView(m, c), dir = Math.abs(v.score) < this.cfg.minScore ? 'hold' : v.score > 0 ? 'buy' : 'sell';
    const { conf, text } = this.phrase(c, v, dir);
    return { dir, conf, text, company: c.id, ticker: c.ticker, priceAt: m.price(c), owned: !!positions[c.id] };
  }
  ideas(m, positions) {
    let best = null;
    for (const c of m.listed()) {
      const v = this.steadyView(m, c), own = !!positions[c.id];
      if ((v.score > 0 && own) || (v.score < 0 && !own) || Math.abs(v.score) < this.cfg.minScore) continue;
      if (!best || Math.abs(v.score) / v.noise > Math.abs(best.v.score) / best.v.noise) best = { c, v };
    }
    if (!best) return { dir: 'hold', text: 'Nothing jumps out at me right now. I\'d wait.', company: null, ticker: null };
    const dir = best.v.score > 0 ? 'buy' : 'sell', { conf, text } = this.phrase(best.c, best.v, dir);
    return { dir, conf, text, company: best.c.id, ticker: best.c.ticker, priceAt: m.price(best.c) };
  }

  // (older prototype) pings on a schedule; kept for the harness bot. Returns a tip when one is due.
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
