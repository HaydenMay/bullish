// The market simulation. Headless, deterministic for a given seed + config, and fully
// serializable (toJSON / Market.fromJSON) so save/resume gives identical results.
//
// Price model (per company):  ln(price) = ln(F) + sentiment
//   F   "fundamental price": pulled toward the hidden true value (faster when watched),
//       plus momentum, market and sector moves, noise and event jumps.
//   sentiment: hype or panic on top; fades over a few days. Hype spikes pop the price
//       immediately and collapse as the mood fades.
// Every log-return is split into named causes and saved per day, so "what moved and why"
// is always answerable and the parts add up to the actual move.

import { Rng } from './rng.js';
import { makeConfig } from './config.js';
import { makeName } from './names.js';

const LN2 = Math.LN2;
const CAUSES = ['value', 'momentum', 'market', 'sector', 'noise', 'sentiment', 'events', 'overnight', 'clip'];

export class Market {
  static create(configOverrides = {}, seed = 1, { warmupDays = 20 } = {}) {
    const cfg = makeConfig(configOverrides);
    const m = new Market({
      cfg, seed: String(seed), day: -warmupDays, tick: 0, sessionOpen: false, nextId: 1, nextEventId: 1,
      rng: {}, regime: 'normal', marketShock: null, sectors: [], companies: [], usedNames: [],
      todayEvents: [], pending: [],
    });
    const S = m.s;
    for (const k of ['setup', 'fund', 'price', 'events', 'regime', 'analysts']) m.r[k] = new Rng(S.seed, hashKey(k));
    S.sectors = cfg.sectors.slice(0, cfg.sectorCount).map((name) => ({ name, shock: null }));
    const tiers = tierPlan(cfg, cfg.companies, m.r.setup);
    for (const tier of tiers) S.companies.push(m.newCompany(tier, m.r.setup.pick(S.sectors).name));
    for (let i = 0; i < warmupDays; i++) { m.startDay(); while (!m.sessionOver()) m.step(); m.endDay(); }
    return m;
  }

  static fromJSON(obj) {
    const o = structuredClone(obj);
    o.state.cfg = makeConfig(o.state.cfg);   // older saves pick up settings added since (their own values win)
    const m = new Market(o.state);
    for (const [k, st] of Object.entries(o.rng)) m.r[k] = new Rng(st);
    if (!m.r.analysts) m.r.analysts = new Rng(m.s.seed, hashKey('analysts'));
    return m;
  }
  toJSON() { const rng = {}; for (const [k, r] of Object.entries(this.r)) rng[k] = r.state(); return structuredClone({ state: this.s, rng }); }

  constructor(state) { this.s = state; this.r = {}; this.cfg = state.cfg; }

  // ------------------------------------------------------------ companies
  newCompany(tierName, sectorName) {
    const cfg = this.cfg, T = cfg.tiers[tierName], r = this.r.setup, F = cfg.fundamentals;
    const used = new Set(this.s.usedNames);
    const { name, ticker } = makeName(r, sectorName, used);
    this.s.usedNames = [...used];
    const price = Math.exp(r.range(Math.log(T.price[0]), Math.log(T.price[1])));
    const cap = Math.exp(r.range(Math.log(T.cap[0]), Math.log(T.cap[1])));
    const growth = tierName === 'penny' ? r.range(...F.growthPenny) : r.range(...F.growth);
    const margin = r.range(...F.margin) * (tierName === 'large' ? 0.5 : 1) + (tierName === 'large' ? 0.12 : 0);
    const baseAttention = T.attention * r.range(0.7, 1.3);
    const mis = r.normal() * F.initialMispricing * (1 - baseAttention);
    const value = price * Math.exp(-mis);
    const c = {
      id: this.s.nextId++, ticker, name, sector: sectorName, tier: tierName, listed: true, delistedDay: null, ipoDay: this.s.day,
      shares: cap / price, value, logF: Math.log(price), sentiment: 0, momentum: 0,
      growth, margin, trend: r.pick(['improving', 'stable', 'stable', 'declining']), quality: r.range(0.1, 1), hypeAppeal: r.range(0, 1) * (tierName === 'large' ? 0.4 : 1),
      runway: margin < 0 ? r.range(...F.runwayMonths) : 999, dilutions: 0,
      beta: r.range(...T.beta), sectorBeta: r.range(0.6, 1.3), vol: T.vol * r.range(0.75, 1.3), volState: 0,
      pull: T.pull, baseAttention, attention: baseAttention, turnover: T.turnover * r.range(0.6, 1.6),
      volEma: 0, tickVolume: 0,
      nextEarningsDay: this.s.day + r.int(1, this.cfg.events.earningsEveryDays), lastReport: null,
      day: null, history: [], ticks: [],
    };
    c.volEma = this.expectedTickVolume(c);
    c.lastReport = this.makeReport(c, this.s.day - r.int(1, 60));
    // public product track record from before the game (same odds as future launches → a real clue)
    c.products = { hits: 0, flops: 0 };
    for (let i = r.int(...this.cfg.events.product.pastProducts); i > 0; i--) c.products[r.chance(this.hitChance(c)) ? 'hits' : 'flops']++;
    return c;
  }

  expectedTickVolume(c) { return c.shares * c.turnover / this.cfg.ticksPerDay * clamp(c.attention / c.baseAttention, 0.5, 6); }

  price(c) { return Math.exp(c.logF + c.sentiment); }
  // chance a product launch is a hit: part visible (business health from the numbers), part hidden (quality)
  hitChance(c) {
    const P = this.cfg.events.product;
    return clamp(P.hitBase + P.hitQualityWeight * (c.quality - 0.55) + P.hitHealthWeight * (healthScore(c.margin, c.growth, c.runway >= 999 ? null : c.runway) - 0.5), 0.1, 0.9);
  }
  jumpScale(c) { const E = this.cfg.events; return clamp(c.vol / E.jumpScaleRefVol, ...E.jumpScaleRange); }

  makeReport(c, day) {
    // what an earnings report makes public: growth and margin as reported (a bit noisy),
    // cash runway, and earnings per share (a stale, noisy hint of value).
    const r = this.r.fund;
    const eps = c.value * 0.06 * (1 + clamp(c.margin, -0.5, 0.4) * 2) * r.lognormal(0.15);
    return { day, growth: round(c.growth + (c.story ? c.story.dir * c.story.boost : 0) + r.normal() * 0.04, 3), margin: round(c.margin + r.normal() * 0.02, 3), runway: c.runway >= 999 ? null : Math.max(0, Math.round(c.runway)), eps: round(eps, 4) };
  }

  // ------------------------------------------------------------ day / tick cycle
  sessionOver() { return this.s.sessionOpen && this.s.tick >= this.cfg.ticksPerDay; }

  startDay() {
    const S = this.s, cfg = this.cfg;
    S.day += 1; S.tick = 0; S.sessionOpen = true; S.todayEvents = [];
    this.updateRegime();
    this.dailyShocks();
    for (const c of S.companies) if (c.listed) this.updateAnalysts(c);   // overnight: views based on yesterday's close
    if (cfg.replaceDelisted) {
      const listed = S.companies.filter((c) => c.listed).length;
      for (let i = listed; i < cfg.companies; i++) {
        const c = this.newCompany(this.r.setup.chance(0.6) ? 'penny' : 'small', this.r.setup.pick(S.sectors).name);
        S.companies.push(c);
        this.event({ type: 'ipo', c, headline: `${c.name} (${c.ticker}) lists on the market`, foresee: 'public' });
      }
    }
    for (const c of S.companies) if (c.listed) this.openCompany(c);
    this.resolvePending();
    return S.todayEvents;
  }

  openCompany(c) {
    const cfg = this.cfg, F = cfg.fundamentals, r = this.r.fund, P = cfg.price;
    // hidden business drift
    if (r.chance(F.trajectoryChangeChance)) c.trend = r.pick(['improving', 'stable', 'declining'].filter((t) => t !== c.trend));
    const dir = c.trend === 'improving' ? 1 : c.trend === 'declining' ? -1 : 0;
    const gr = c.tier === 'penny' ? F.growthPenny : F.growth;
    c.growth = clamp(c.growth + dir * F.trajectoryStrength + r.normal() * 0.001, gr[0] - 0.2, gr[1] + 0.2);
    c.margin = clamp(c.margin + dir * 0.0012 + r.normal() * 0.0008, -0.8, 0.45);
    c.value *= Math.exp(c.growth / 252 + c.margin * 0.0004 + r.normal() * F.valueNoise);
    if (c.margin < 0) c.runway = (c.runway >= 999 ? 18 : c.runway) - 1 / 21 * (1 + Math.max(0, -c.margin) * 2);
    else if (c.runway < 999) c.runway += 1 / 21;
    c.volState = c.volState * P.volStatePersistence + r.normal() * P.volStateNoise;
    c.volState = clamp(c.volState, ...P.volStateRange);
    // day stats
    const prevClose = this.price(c);
    const day = { open: 0, high: 0, low: Infinity, close: 0, volume: 0, prevClose, cause: Object.fromEntries(CAUSES.map((k) => [k, 0])), eventIds: [], moveUp: 0, moveDown: 0 };
    c.day = day; c.ticks = [];
    this.storyDay(c);
    // overnight gap (noise) + scheduled earnings, released before the open
    const gap = r.normal() * P.overnightVol * c.vol * Math.exp(c.volState);
    this.moveF(c, gap, 'overnight');
    if (this.s.day >= c.nextEarningsDay) { if (!c.earningsTick) this.earnings(c); else this.queue(c.earningsTick, 'earnings', c.id); }
    this.companyEvents(c);
    day.open = this.price(c); day.high = day.open; day.low = day.open;
  }

  step() {
    const S = this.s, cfg = this.cfg, dt = 1 / cfg.ticksPerDay, sq = Math.sqrt(dt), r = this.r.price, P = cfg.price;
    const R = cfg.market.regimes[S.regime];
    const mShock = S.marketShock ? S.marketShock.perDay * dt : 0;
    const mkt = R.drift * dt + cfg.market.marketVol * R.vol * sq * r.normal() + mShock;
    const sec = {};
    for (const s of S.sectors) sec[s.name] = cfg.market.sectorVol * R.vol * sq * r.normal() + (s.shock ? s.shock.perDay * dt : 0);
    const md = Math.pow(0.5, 1 / P.momentumHalfLifeTicks), sd = Math.exp(-LN2 * dt / P.sentimentHalfLifeDays);
    const A = cfg.attention;
    this.runIntraday();
    for (const c of S.companies) {
      if (!c.listed) continue;
      if (c.fade && c.fade.left > 0) { this.moveSent(c, c.fade.perTick, 'sentiment'); if (--c.fade.left <= 0) c.fade = null; }
      if (c.drift && c.drift.left > 0) { this.moveF(c, c.drift.perTick, 'events'); if (--c.drift.left <= 0) c.drift = null; }
      const before = c.logF + c.sentiment;
      const pull = c.pull[0] + (c.pull[1] - c.pull[0]) * clamp(c.attention, 0, 1);
      this.moveF(c, pull * (Math.log(c.value) - c.logF) * dt, 'value');
      this.moveF(c, P.momentumCoef * c.momentum * dt, 'momentum');
      this.moveF(c, c.beta * mkt, 'market');
      this.moveF(c, c.sectorBeta * sec[c.sector], 'sector');
      this.moveF(c, c.vol * Math.exp(c.volState) * R.vol * sq * r.normal(), 'noise');
      const ns = c.sentiment * sd + P.sentimentNoise * c.vol * sq * r.normal();
      this.moveSent(c, ns - c.sentiment, 'sentiment');
      this.clipPrice(c);
      const ret = c.logF + c.sentiment - before;
      c.momentum = c.momentum * md + (1 - md) * (ret / dt);
      c.attention = clamp(c.attention + A.moveSensitivity * Math.abs(ret), 0, 1);
      // volume
      const tickVol = c.vol * Math.exp(c.volState) * sq;
      const v = this.expectedTickVolume(c) * (1 + A.volumeMoveBoost * Math.abs(ret) / Math.max(tickVol, 1e-6)) * r.lognormal(A.volumeNoise);
      c.tickVolume = v;
      const a = 2 / (cfg.availability.volumeEmaTicks + 1);
      c.volEma = c.volEma * (1 - a) + v * a;
      const p = this.price(c), d = c.day;
      d.volume += v; d.high = Math.max(d.high, p); d.low = Math.min(d.low, p);
      c.ticks.push(round(p, 5));
      this.moveChatter(c, p);
    }
    S.tick += 1;
  }

  endDay() {
    const S = this.s, cfg = this.cfg;
    const rec = { day: S.day, regime: S.regime, companies: [], events: S.todayEvents.slice() };
    for (const c of S.companies) {
      if (!c.day || (c.delistedDay != null && c.delistedDay < S.day)) continue;
      const d = c.day; d.close = this.price(c);
      const cause = Object.fromEntries(Object.entries(d.cause).map(([k, v]) => [k, round(v, 5)]));
      const candle = { d: S.day, o: round(d.open, 5), h: round(d.high, 5), l: round(d.low, 5), c: round(d.close, 5), v: Math.round(d.volume) };
      c.history.push(candle);
      rec.companies.push({ id: c.id, t: c.ticker, ...candle, ret: round(Math.log(d.close / d.prevClose), 5), cause, events: d.eventIds, listed: c.listed });
      // attention fades back toward baseline
      const k = Math.pow(0.5, 1 / cfg.attention.decayHalfLifeDays);
      c.attention = c.baseAttention + (c.attention - c.baseAttention) * k;
      if (!c.listed && c.delistedDay == null) c.delistedDay = S.day;
    }
    for (const s of S.sectors) if (s.shock && --s.shock.days <= 0) s.shock = null;
    if (S.marketShock && --S.marketShock.days <= 0) S.marketShock = null;
    S.sessionOpen = false;
    return rec;
  }

  // ------------------------------------------------------------ movement helpers (keep the cause log exact)
  moveF(c, x, cause) { c.logF += x; if (c.day) c.day.cause[cause] += x; }
  moveSent(c, x, cause) { c.sentiment += x; if (c.day) c.day.cause[cause] += x; }
  clipPrice(c) {
    const floor = Math.log(this.cfg.price.minPrice), lp = c.logF + c.sentiment;
    if (lp < floor) this.moveF(c, floor - lp, 'clip');
  }

  // ------------------------------------------------------------ regimes & shocks
  updateRegime() {
    const S = this.s, R = this.cfg.market.regimes[S.regime], r = this.r.regime;
    if (!r.chance(R.leave)) return;
    const opts = Object.entries(R.next); let x = r.next() * opts.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of opts) { x -= w; if (x <= 0) { S.regime = k; break; } }
    this.event({ type: 'regime', headline: regimeHeadline(S.regime), foresee: 'partial', regime: S.regime });
  }

  dailyShocks() {
    const S = this.s, E = this.cfg.events, r = this.r.events;
    for (const s of S.sectors) {
      if (!s.shock && r.chance(E.sector.chance)) {
        const sign = r.chance(0.5) ? 1 : -1, days = r.int(...E.sector.durationDays);
        s.shock = { perDay: sign * E.sector.shock * r.range(0.6, 1.4) / days, days };
        this.event({ type: 'sector', sector: s.name, headline: sign > 0 ? `${s.name} stocks rally on strong demand` : `Rough stretch for ${s.name} stocks`, foresee: 'surprise', magnitude: round(s.shock.perDay * days, 4) });
      }
    }
    if (!S.marketShock && r.chance(E.marketShock.chance)) {
      const days = r.int(...E.marketShock.durationDays);
      S.marketShock = { perDay: E.marketShock.shock * r.range(0.6, 1.6) / days, days };
      this.event({ type: 'marketShock', headline: 'Markets tumble on surprise economic news', foresee: 'surprise', magnitude: round(S.marketShock.perDay * days, 4) });
    }
  }

  // ------------------------------------------------------------ company events
  earnings(c) {
    const E = this.cfg.events, r = this.r.events;
    const prev = c.lastReport;
    const report = this.makeReport(c, this.s.day);
    const expected = (prev ? prev.growth : 0) * 0.7 + E.earningsHypeBias * c.sentiment + r.normal() * E.earningsExpectationNoise;
    const surprise = report.growth - expected;
    const jump = clamp(E.earningsSurpriseSens * surprise * this.jumpScale(c), -0.45, 0.45);
    const id = this.event({
      type: 'earnings', c, headline: surprise >= 0 ? `${c.ticker} beats expectations` : `${c.ticker} misses expectations`,
      foresee: 'partial', signals: [{ what: 'earnings date', firstVisibleDay: c.nextEarningsDay - this.cfg.events.earningsEveryDays, public: true }, { what: 'true growth vs. expectations', research: true }],
      surprise: round(surprise, 3), jump: round(jump, 3),
    });
    this.moveF(c, jump * 0.7, 'events'); this.moveSent(c, jump * 0.3, 'events'); this.underreact(c, jump);
    c.attention = clamp(c.attention + 0.3, 0, 1);
    c.lastReport = report;
    c.nextEarningsDay = this.s.day + E.earningsEveryDays;
    c.earningsTick = this.pickTime(r);
    c.day.eventIds.push(id);
  }

  minorNews(c) {
    const E = this.cfg.events, r = this.r.events;
    const good = r.chance(clamp(0.5 + (c.quality - 0.5) * 0.6 + (c.trend === 'improving' ? 0.1 : c.trend === 'declining' ? -0.1 : 0), 0.15, 0.85));
    const list = good ? E.minor.good : E.minor.bad;
    const headline = list[r.int(0, list.length - 1)].replace('{name}', c.name).replace('{ticker}', c.ticker);
    const j = r.range(...E.minor.jump) * (good ? 1 : -1) * this.jumpScale(c);
    const id = this.event({ type: 'minor', c, headline, foresee: 'surprise', good });
    c.day.eventIds.push(id);
    c.value *= Math.exp(j * E.minor.valueShare);
    this.moveF(c, j, 'events'); this.overreact(c, j);
    c.attention = clamp(c.attention + 0.05, 0, 1);
  }

  companyEvents(c) {
    const E = this.cfg.events, r = this.r.events, day = this.s.day;
    // small everyday news: real but modest effects; better companies get good news more often
    if (r.chance(E.minor.chance)) { const t = r.chance(E.intraday.minorIntradayShare) ? r.int(...E.intraday.ticks) : 0; if (t) this.queue(t, 'minor', c.id); else this.minorNews(c); }
    // product launches: announced first (public), outcome later (quality matters, research can judge it)
    if (r.chance(E.product.chance) && !this.s.pending.some((p) => p.type === 'product' && p.id === c.id)) {
      const P = E.product, at = day + r.int(...P.announceDays);
      const id = this.event({ type: 'productAnnounced', c, headline: `${c.name} to unveil a new product soon`, foresee: 'public' });
      c.day.eventIds.push(id);
      // "buy the rumor": traders price in some of the hoped-for jump, part right away, the rest until the reveal
      // late buzz: excited OR skeptical, size varies a lot; some launches get none
      const antic = r.chance(P.noBuzzChance) ? 0 : (r.chance(P.buzzPositiveChance) ? 1 : -1) * P.jump * this.jumpScale(c) * r.range(...P.anticipation) * (0.6 + 0.8 * c.hypeAppeal);
      if (P.anticipationNow) this.moveSent(c, antic * P.anticipationNow, 'sentiment');
      this.s.pending.push({ type: 'product', id: c.id, day: at, revealTick: this.pickTime(r), announced: day, antic, anticLeft: antic * (1 - P.anticipationNow), buzzFrom: at - r.int(...P.buzzDays), priceAtAnnounce: this.price(c) });
      c.attention = clamp(c.attention + 0.15, 0, 1);
    }
    if (r.chance(E.scandal.chance * (1.5 - c.quality))) {
      const id = this.event({ type: 'scandal', c, headline: `${c.ticker} hit by scandal`, foresee: 'surprise', signals: [{ what: 'weak management (raises risk, not timing)', research: true }] });
      const sj = E.scandal.jump * this.jumpScale(c);
      this.moveF(c, sj * 0.6, 'events'); this.moveSent(c, sj * 0.4, 'events');
      c.value *= Math.exp(E.scandal.valueHit); c.attention = clamp(c.attention + 0.5, 0, 1); c.day.eventIds.push(id);
    }
    // cash trouble: dilution when the runway gets short (visible in reports), bankruptcy when it runs out
    const D = E.dilution;
    const raiseOk = clamp(D.raiseSuccess[0] + (D.raiseSuccess[1] - D.raiseSuccess[0]) * c.quality + (D.tierRaiseBonus[c.tier] || 0), 0, 0.99);   // weak and tiny companies can fail to raise money
    let raised = false;
    if (c.margin < 0 && c.runway < D.runwayBelowMonths && r.chance(D.chancePerDay)) {
      if ((c.dilutions >= D.maxRaises && c.tier !== 'large') || !r.chance(raiseOk)) {
        // a failed raise is public: a clear warning sign before a possible bankruptcy
        if (S_day(this) - (c.lastRaiseFail ?? -99) >= D.failNewsEveryDays) {
          const id = this.event({ type: 'raiseFailed', c, headline: `${c.name} struggles to raise cash`, foresee: 'public' });
          this.moveSent(c, -D.failDrop * this.jumpScale(c), 'events'); c.day.eventIds.push(id); c.lastRaiseFail = S_day(this);
        }
      } else raised = true;
    }
    if (raised) {
      const f = r.range(...D.shares);
      const visible = c.lastReport && c.lastReport.runway != null && c.lastReport.runway < D.runwayBelowMonths + 3;
      const id = this.event({ type: 'dilution', c, headline: `${c.ticker} sells new shares to raise cash`, foresee: visible ? 'signaled' : 'partial',
        signals: [{ what: 'low cash runway', firstVisibleDay: visible ? c.lastReport.day : null, public: !!visible, research: true }], shares: round(f, 3) });
      c.shares *= 1 + f; c.value /= 1 + f;
      this.moveF(c, -Math.log(1 + f) - D.extraDrop, 'events'); this.moveSent(c, -0.08, 'events');
      c.runway += r.range(...D.runwayAdded); c.dilutions += 1; c.attention = clamp(c.attention + 0.3, 0, 1); c.day.eventIds.push(id);
    }
    if (c.margin < 0 && c.runway <= 0 && r.chance(E.bankruptcy.chancePerDayAtZero)) {
      const id = this.event({ type: 'bankruptcy', c, headline: `${c.name} files for bankruptcy; shares delisted`, foresee: 'signaled',
        signals: [{ what: 'cash runway near zero', firstVisibleDay: c.lastReport ? c.lastReport.day : null, public: true }, { what: 'repeated dilution', public: c.dilutions > 0 }] });
      this.moveF(c, Math.log(this.cfg.price.minPrice) - (c.logF + c.sentiment), 'events');
      c.listed = false; c.day.eventIds.push(id);
      return;
    }
    // hype spikes: small, story-friendly companies pop on buzz, then deflate as the mood fades
    const H = E.hype;
    if ((c.tier === 'penny' || c.tier === 'small') && c.hypeAppeal >= H.minAppeal && r.chance(H.chance)) {
      const kick = r.range(...H.kick);
      const id = this.event({ type: 'hype', c, headline: `${c.ticker} explodes on social media buzz`, foresee: 'surprise', signals: [{ what: 'price far above the business (collapse risk)', research: true }], kick: round(kick, 3) });
      this.moveSent(c, kick, 'events'); c.attention = clamp(c.attention + H.attentionKick, 0, 1); c.momentum += kick * 2; c.day.eventIds.push(id);
    }
  }

  resolvePending() {
    const S = this.s, E = this.cfg.events, r = this.r.events;
    const keep = [];
    for (const p of S.pending) {
      const c = S.companies.find((x) => x.id === p.id);
      if (!c || !c.listed) continue;
      if (p.day > S.day) {
        if (p.type === 'product' && p.anticLeft && S.day >= (p.buzzFrom ?? -Infinity)) { const step = p.anticLeft / Math.max(1, p.day - S.day); this.moveSent(c, step, 'sentiment'); p.anticLeft -= step; }
        keep.push(p); continue;
      }
      if (p.type === 'product') {
        if (p.revealTick) { if (!p.queued) { p.queued = true; this.queue(p.revealTick, 'product', c.id); } keep.push(p); continue; }
        this.revealProduct(c, p);
      }
    }
    S.pending = keep;
  }

  revealProduct(c, p) {
    const S = this.s, E = this.cfg.events, r = this.r.events;
    {
      {
        const P = E.product, ok = r.chance(this.hitChance(c)), size = r.range(0.5, 1.6);
        const j = P.jump * size * (ok ? 1 : -1) * this.jumpScale(c);
        const a = p.antic || 0, buzz = Math.sign(c.sentiment) === Math.sign(a) ? Math.sign(a) * Math.min(Math.abs(c.sentiment), Math.abs(a)) : 0;
        const overhyped = ok && size < P.overhypedBelow && buzz > j * P.stick * 0.5;
        // "sell the news": the hype that was priced in comes out, then the real result lands
        if (buzz) this.moveSent(c, -buzz * P.sellNews, 'events');
        c.products = c.products || { hits: 0, flops: 0 }; c.products[ok ? 'hits' : 'flops']++;
        const id = this.event({ type: 'product', c, headline: overhyped ? `${c.name}'s new product is solid, but not the hit people hoped for` : ok ? `${c.name}'s new product is a hit` : `${c.name}'s new product flops`, overhyped, foresee: 'partial',
          signals: [{ what: 'announcement', firstVisibleDay: p.announced, public: true }, { what: 'company quality', research: true }], ok });
        this.moveF(c, j * P.stick, 'events'); this.moveSent(c, j * (1 - P.stick), 'events'); c.value *= Math.exp(j * P.stick); this.underreact(c, j);
        const St = E.story;
        if (!c.story && r.chance(ok ? St.onHit * (0.5 + c.quality) : St.onFlop * (1.5 - c.quality))) this.startStory(c, ok ? 1 : -1);
        c.attention = clamp(c.attention + 0.25, 0, 1); c.day.eventIds.push(id);
      }
    }
    S.pending = S.pending.filter((x) => x !== p);
  }

  // ------------------------------------------------------------ news during the session
  // a time for a scheduled release: 0 = before the bell, else a tick during the session
  pickTime(r) { const I = this.cfg.events.intraday; return r.chance(I.beforeBellShare) ? 0 : r.int(...I.ticks); }
  queue(tick, kind, id) { (this.s.intraday ||= []).push({ day: this.s.day, tick, kind, id }); }
  runIntraday() {
    const S = this.s; if (!S.intraday || !S.intraday.length) return;
    const due = S.intraday.filter((q) => q.day < S.day || q.tick <= S.tick); if (!due.length) return;
    S.intraday = S.intraday.filter((q) => !due.includes(q));
    for (const q of due) {
      const c = S.companies.find((x) => x.id === q.id); if (!c || !c.listed || !c.day) continue;
      if (q.kind === 'earnings') this.earnings(c);
      else if (q.kind === 'minor') this.minorNews(c);
      else if (q.kind === 'product') { const p = S.pending.find((x) => x.type === 'product' && x.id === c.id); if (p) this.revealProduct(c, p); }
    }
  }
  // the learnable intraday rule: small news overshoots then fades; big real news (earnings, launches) keeps going
  underreact(c, j) {
    const I = this.cfg.events.intraday; if (!this.s.tick) return;
    const d = j * I.driftShare; this.moveF(c, -d, 'events');
    c.drift = { perTick: d / I.driftTicks, left: I.driftTicks };
  }
  overreact(c, j) {
    const I = this.cfg.events.intraday; if (!this.s.tick) return;
    const o = j * I.overshoot; this.moveSent(c, o, 'events');
    c.fade = { perTick: -o * I.fadeShare / I.fadeTicks, left: I.fadeTicks };
  }

  event(e) {
    const S = this.s;
    const rec = { id: S.nextEventId++, day: S.day, tick: S.tick, type: e.type, headline: e.headline, foresee: e.foresee || 'surprise' };
    if (e.c) { rec.company = e.c.id; rec.ticker = e.c.ticker; }
    for (const [k, v] of Object.entries(e)) if (!['c', 'type', 'headline', 'foresee'].includes(k)) rec[k] = v;
    S.todayEvents.push(rec);
    (S.eventLog ||= []).push(rec);
    if (S.eventLog.length > this.cfg.events.logKeep) S.eventLog.splice(0, S.eventLog.length - this.cfg.events.logKeep);
    return rec.id;
  }

  // ------------------------------------------------------------ public view (never leaks hidden state)
  listed() { return this.s.companies.filter((c) => c.listed); }
  company(id) { return this.s.companies.find((c) => c.id === id); }
  quote(id) { const c = this.company(id); return c && c.listed ? this.price(c) : 0; }

  // ------------------------------------------------------------ breakout / slow-slide stories
  startStory(c, dir) {
    const St = this.cfg.events.story, r = this.r.events;
    c.story = { dir, daysLeft: r.int(...St.days), boost: r.range(...St.boost) * this.jumpScale(c), nextNews: r.int(...St.newsEvery) };
    c.trend = dir > 0 ? 'improving' : 'declining';
  }
  storyDay(c) {
    const St = this.cfg.events.story, r = this.r.events;
    if (!c.story && r.chance(St.spontaneous)) this.startStory(c, r.chance(0.55) ? 1 : -1);
    const S = c.story; if (!S) return;
    const d = S.dir * S.boost / 252;
    c.value *= Math.exp(d);
    this.moveF(c, d * St.priceFollow, 'value');      // the price climbs (or slides) along with the business, steadily
    if (--S.nextNews <= 0) {
      const list = S.dir > 0 ? St.good : St.bad;
      const id = this.event({ type: 'story', c, headline: list[r.int(0, list.length - 1)].replace('{name}', c.name).replace('{ticker}', c.ticker), foresee: 'public', dir: S.dir });
      if (c.day) c.day.eventIds.push(id);
      this.moveSent(c, S.dir * St.newsPop * this.jumpScale(c), 'events');
      S.nextNews = r.int(...St.newsEvery);
    }
    if (--S.daysLeft <= 0) c.story = null;
  }

  publicInfo(c) {
    const p = this.price(c), d = c.day, rep = c.lastReport;
    return {
      id: c.id, ticker: c.ticker, name: c.name, sector: c.sector, listed: c.listed,
      price: p, prevClose: d ? d.prevClose : p, open: d ? d.open : p, high: d ? d.high : p, low: d ? d.low : p,
      volume: d ? d.volume : 0, avgTickVolume: c.volEma, marketCap: p * c.shares,
      pe: rep && rep.eps > 0 ? p / rep.eps : null,
      reported: rep ? { day: rep.day, growth: rep.growth, margin: rep.margin, runway: rep.runway } : null,
      nextEarningsDay: c.nextEarningsDay, earningsTick: c.earningsTick || 0, ticks: c.ticks, history: c.history,
      analysts: this.analystSummary(c),
      products: c.products || { hits: 0, flops: 0 },
      upcomingProduct: (() => { const p = this.s.pending.find((x) => x.type === 'product' && x.id === c.id); return p ? { announcedDay: p.announced, priceAtAnnounce: p.priceAtAnnounce, revealDay: p.day, revealTick: p.revealTick || 0 } : null; })(),
    };
  }

  // ------------------------------------------------------------ public analysts ("What analysts are saying")
  // Imperfect on purpose: each analyst sees only part of the hidden value gap, leans optimistic, chases hype
  // and recent trends, and only refreshes their view now and then (mostly after earnings). Blindly following
  // them should roughly break even or lose after fees; penny stocks get no coverage.
  updateAnalysts(c) {
    const A = this.cfg.analysts, r = this.r.analysts, S = this.s;
    if (!c.analysts) {
      const [lo, hi] = A.coverage[c.tier];
      c.analysts = Array.from({ length: r.int(lo, hi) }, () => ({ bias: A.optimism + r.normal() * A.biasSpread, skill: r.range(...A.signal), est: null, price: null, day: null }));
    }
    if (!c.analysts.length) return;
    const p = this.price(c), gap = Math.log(c.value / p);
    const h = c.history, back = h[Math.max(0, h.length - 1 - A.trendDays)];
    const trend = back ? Math.log(p / back.c) : 0;
    const earningsToday = c.lastReport && c.lastReport.day === S.day - 1;   // results came out yesterday
    for (const a of c.analysts) {
      if (a.est != null && !r.chance(earningsToday ? A.earningsUpdateChance : A.updateChancePerDay)) continue;
      a.est = a.skill * gap + A.hypeWeight * c.sentiment + A.trendWeight * trend + a.bias + r.normal() * A.noise;
      a.price = p; a.day = S.day;
    }
    const sum = this.analystSummary(c);
    if (c.analystBuyShare != null && sum.count >= A.newsMinCount) {
      const d = sum.buyShare - c.analystBuyShare;
      if (Math.abs(d) >= A.newsChange) this.event({ type: 'analyst', c, headline: d > 0 ? `Analysts warm up to ${c.name}` : `Analysts turn cautious on ${c.name}`, foresee: 'public' });
    }
    c.analystBuyShare = sum.count ? sum.buyShare : null;
  }

  moveChatter(c, p) {
    const E = this.cfg.events.chatter, d = c.day;
    if (!d || this.s.tick < E.minTick) return;
    const th = Math.max(E.minMove, E.volMultiple * c.vol), mv = Math.log(p / d.open);
    const level = Math.floor(Math.abs(mv) / th);
    if (level < 1) return;
    const key = mv > 0 ? 'moveUp' : 'moveDown';
    if (level <= d[key] || d[key] >= E.maxPerDay) return;
    d[key] = level;
    const pctTxt = `${Math.round((Math.exp(Math.abs(mv)) - 1) * 100)}%`, up = mv > 0;
    const cause = d.cause, pick = ['sentiment', 'sector', 'market']
      .filter((k) => Math.sign(cause[k]) === Math.sign(mv) && Math.abs(cause[k]) > Math.abs(mv) * 0.35)
      .sort((a, b) => Math.abs(cause[b]) - Math.abs(cause[a]))[0];
    const why = d.eventIds.length && Math.sign(cause.events) === Math.sign(mv) && Math.abs(cause.events) > Math.abs(mv) * 0.35 ? 'after the news'
      : pick === 'sentiment' ? (up ? 'as buzz builds' : 'as the buzz fades')
      : pick === 'sector' ? (up ? `with other ${c.sector} stocks` : `along with other ${c.sector} stocks`)
      : pick === 'market' ? (up ? 'with the broader market' : 'as the whole market slips')
      : 'with no news from the company';
    this.event({ type: 'move', c, headline: `${c.ticker} ${up ? 'jumps' : 'slides'} ${pctTxt} ${why}`, foresee: 'public' });
  }
  analystSummary(c) {
    const A = this.cfg.analysts, list = (c.analysts || []).filter((a) => a.est != null);
    if (!list.length) return { count: 0 };
    let buy = 0, hold = 0, sell = 0, t = 0;
    for (const a of list) {
      if (a.est > A.buyAbove) buy++; else if (a.est < A.sellBelow) sell++; else hold++;
      t += a.price * Math.exp(clamp(a.est, -A.targetCap, A.targetCap));
    }
    return { count: list.length, buy, hold, sell, buyShare: buy / list.length, avgTarget: t / list.length, lastUpdateDay: Math.max(...list.map((a) => a.day)) };
  }
}

// ------------------------------------------------------------ helpers
function tierPlan(cfg, n, r) {
  const names = Object.keys(cfg.tiers), out = [];
  for (const t of names) for (let i = 0; i < Math.round(cfg.tiers[t].share * n); i++) out.push(t);
  while (out.length < n) out.push('small');
  while (out.length > n) out.pop();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function regimeHeadline(g) {
  return { calm: 'Markets settle into a calm stretch', normal: 'Markets return to normal trading', volatile: 'Volatility picks up across the market', bear: 'Investors turn gloomy as stocks slide' }[g];
}
function hashKey(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
// public "how healthy is this business" from reported numbers (0..1); also part of product hit odds
export function healthScore(margin, growth, runway) {
  return clamp(0.5 + 1.2 * (margin || 0) + 0.6 * (growth || 0) - (runway != null && runway < 6 ? 0.15 : 0), 0, 1);
}
const S_day = (m) => m.s.day;
export function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
export function round(x, n) { const k = 10 ** n; return Math.round(x * k) / k; }
