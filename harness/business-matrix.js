// Business harness: vending machine vs ATM on the real market sim, with paired ("common random numbers") players.
//
// node harness/business-matrix.js --stage smoke|early|long|stress [--seeds N] [--days N] [--id name] [--fresh]
//
// Every player in one seed shares ONE market (players never move prices), and players with the same
// activity share their random streams (checks, box stock, misreads) whatever their cash, ATM setting or
// buying plan, so differences between them come from the business choices, not luck.
// Seeds are checkpointed to harness/runs/<id>/<stage>.jsonl as they finish; re-running resumes.
// Report: harness/runs/<id>/<stage>.md (+ .json). All numbers are PROVISIONAL settings, not balance decisions.
// The sim measures money and timing, NOT fun.
import { mkdirSync, writeFileSync, existsSync, readFileSync, appendFileSync, rmSync } from 'node:fs';
import { Market } from '../sim/market.js';
import { Account, Availability } from '../sim/trading.js';
import { Rng } from '../sim/rng.js';
import { BoxShop } from '../sim/boxes.js';
import { PERSONAS } from './humans.js';
import { Businesses, BUSINESS_CONFIG, ATM_VARIANTS, configWithATM } from '../sim/businesses.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]] : a), []));

// ---------- tunable harness settings ----------
const STAGES = {
  smoke: { seeds: 2, days: 12, cash: [2500], variants: ['baseline'] },
  early: { seeds: 30, days: 60, cash: [1000, 2500, 10000], variants: Object.keys(ATM_VARIANTS) },
  long: { seeds: 12, days: 250, cash: [1000, 2500, 10000], variants: Object.keys(ATM_VARIANTS) },
  // edge settings: a tiny start, and one deliberately lopsided ATM to prove the dominance check can see it
  stress: { seeds: 10, days: 60, cash: [500, 2500], variants: ['baseline', 'lopsidedATM'], extraVariants: { lopsidedATM: { basePrice: 600, payoutPerDay: 40, priceGrowth: 1.05 } } },
};
const LOW_CASH = 100;          // "no working cash": closing the day with less than this
const DOMINANT_SHARE = 0.9;    // a plan is "dominated" if another plan beats it on worth AND liquid money in ≥ this share of paired seeds
const MARK_DAYS = [10, 30, 60, 120, 250];

// activities = how the player spends the trading day (re-using the human-like personas). Proxies, labelled.
const ACTIVITIES = {
  idle: { label: 'idle (never trades or opens boxes)', checkEvery: [1000, 1000] },
  trader: { ...PERSONAS.launchHunter, onDayStart: undefined, onCheckSide: undefined, label: 'trader (launch-hunter trading, no boxes)' },
  boxes: { ...PERSONAS.boxGrinder, label: 'BoxDrop grinder (no stock trading)' },
  mixed: { ...PERSONAS.launchHunter, label: 'mixed/active (Hayden-like: trades + BoxDrop)' },
};
// buying plans run in the after-hours shop of every close. reserve(ctx) = cash the plan never spends on businesses.
const PLANS = {
  none: { label: 'never buys a business (control)', variantFree: true },
  vendingFirst: { label: 'vending first (3 vending, then best payback)', first: 'vending', firstCount: 3 },
  atmFirst: { label: 'ATM first (saves for an ATM, then best payback)', first: 'atm', firstCount: 1 },
  bestPayback: { label: 'best payback (cheapest $ per $1/day each time)' },
};
const STRATEGIES = [
  ['idle', 'none', 0], ['idle', 'vendingFirst', 0], ['idle', 'atmFirst', 0], ['idle', 'bestPayback', 0, 'passive-heavy'],
  ['trader', 'none', 0], ['trader', 'bestPayback', 'start', 'keeps working cash'],
  ['boxes', 'none', 0], ['boxes', 'bestPayback', 1000, 'BoxDrop first'],
  ['mixed', 'none', 0], ['mixed', 'vendingFirst', 500], ['mixed', 'atmFirst', 500], ['mixed', 'bestPayback', 500, 'mixed/active'],
].map(([activity, plan, reserve, nick]) => ({ id: `${activity}.${plan}${nick === 'keeps working cash' ? '.keepCash' : ''}`, activity, plan, reserve, nick }));
// -------------------------------------------

const STAGE = args.stage || 'smoke', S = STAGES[STAGE];
if (!S) throw new Error(`unknown stage ${STAGE}`);
const SEEDS = +(args.seeds || S.seeds), DAYS = +(args.days || S.days);
const VARIANTS = { ...ATM_VARIANTS, ...(S.extraVariants || {}) };
const id = args.id || 'business-matrix', dir = `harness/runs/${id}`;
mkdirSync(dir, { recursive: true });
const ckpt = `${dir}/${STAGE}.jsonl`;
if (args.fresh && existsSync(ckpt)) rmSync(ckpt);

// one row per player = strategy × start cash × ATM setting (controls ignore the ATM setting)
const SLOTS = [];
for (const cash of S.cash) for (const st of STRATEGIES) {
  for (const v of PLANS[st.plan].variantFree ? ['—'] : S.variants) SLOTS.push({ key: `${st.id}|${cash}|${v}`, st, cash, variant: v });
}

function pickType(biz, plan) {
  const P = PLANS[plan];
  if (P.first && biz.owned(P.first) < P.firstCount) return P.first;
  let best = null, bestPB = Infinity;
  for (const t of biz.cfg.types) { const pb = biz.nextCost(t.id) / t.payoutPerDay; if (pb < bestPB) { bestPB = pb; best = t.id; } }
  return best;
}

function makePlayer(m, slot, seed) {
  const { st, cash: CASH } = slot, A = ACTIVITIES[st.activity];
  const acct = new Account(CASH, slot.key), avail = new Availability(m);
  const rng = new Rng(`${seed}:${st.activity}:human`), shop = new BoxShop(`${seed}:${st.activity}`);
  const cfg = slot.variant === '—' ? BUSINESS_CONFIG : configWithATM(VARIANTS[slot.variant]);
  const biz = new Businesses(cfg);
  const reserve = st.reserve === 'start' ? CASH : st.reserve;
  const state = {};
  let sessionOpen = false, day = 0, nextCheck = 0, lastSeen = { day: -1e9, tick: 0 };
  const boxCash = () => shop.stats.dealer + shop.stats.market - shop.stats.spent;
  const boxPaper = () => shop.collectionValue() + shop.packages.filter((p) => !p.opened).reduce((s, p) => s + shop.price(p.box), 0);
  const worth = () => acct.equity(m) + boxPaper() + biz.bookValue();
  const ctx = {
    T: m.cfg.ticksPerDay, rng, state, get day() { return day; }, get tick() { return m.s.tick; },
    list: () => m.listed().map((c) => m.publicInfo(c)), info: (i) => m.publicInfo(m.company(i)),
    cash: () => acct.cash, positions: () => acct.positions,
    avgCost: (i) => (acct.positions[i] ? acct.cost[i] / acct.positions[i] : 0),
    maxBuy: (i) => acct.maxBuy(m, avail, i), worth,
    buy: (i, n) => (sessionOpen && n > 0 ? acct.buy(m, avail, i, n) : 0),
    sell: (i, n) => (sessionOpen && n > 0 ? acct.sell(m, i, n) : 0),
    news: () => { const out = (m.s.eventLog || []).filter((e) => e.day > lastSeen.day || (e.day === lastSeen.day && e.tick > lastSeen.tick)); lastSeen = { day: m.s.day, tick: m.s.tick }; return out; },
    ask: () => {}, answers: () => [],
    box: {
      shop,
      order: (bid) => { const o = shop.order(bid, m.s.day, sessionOpen ? m.s.tick : 0, true, acct.cash); if (o.ok) acct.adjustCash(-o.cost); },
      openAll: () => { for (const p of shop.packages) if (p.arrived && !p.opened) shop.open(p.id, m.s.day); },
      list: (it, k) => { if (it.status === 'owned') shop.list(it.id, shop.value(it) * k); },
      dealer: (it) => { const r = shop.sellDealer(it.id); if (r.ok) acct.adjustCash(r.income); },
      owned: () => shop.owned(),
    },
  };
  A.onInit?.(ctx);
  const R = { firstBuyDay: null, firstBuyType: null, incomeOkDay: null, cashOkDay: null, officeDay: null, lowCashDays: 0, lowCash10Days: 0, minCash: CASH, peak: CASH, maxDD: 0, marks: {}, errors: [] };
  return {
    beginDay(d) {
      day = d; sessionOpen = false; shop.startDay(m.s.day); A.onDayStart?.(ctx);
      sessionOpen = true; nextCheck = rng.int(0, A.checkEvery[1]);
    },
    tick() {
      if (st.activity === 'idle') return;
      avail.refill();
      const r = shop.tick(m.s.day, m.s.tick); if (r.income) acct.adjustCash(r.income);
      if (m.s.tick >= nextCheck) { A.onCheck?.(ctx); A.onCheckSide?.(ctx); nextCheck = m.s.tick + rng.int(...A.checkEvery); }
    },
    endDay(d) {
      sessionOpen = false;
      acct.writeOffDelisted(m);
      // closing bell: guaranteed payout for units bought after an EARLIER close, at most once
      const expect = Math.round(biz.units.filter((u) => u.boughtDay < m.s.day).reduce((s, u) => s + biz.payoutOf(u), 0) * 100) / 100;
      const pay = biz.processClose(m.s.day);
      if (Math.abs(pay - expect) > 0.005) R.errors.push(`day ${d + 1}: paid ${pay}, expected ${expect}`);
      if (biz.processClose(m.s.day) !== 0) R.errors.push(`day ${d + 1}: a second payout for the same close`);
      if (pay) acct.adjustCash(pay);
      const officeCheck = () => {
        const o = biz.officeStatus(acct.cash);
        if (o.incomeOk !== (biz.dailyIncome() > cfg.starterOffice.rentPerDay)) R.errors.push(`day ${d + 1}: income rule not strict`);
        if (o.incomeOk && R.incomeOkDay == null) R.incomeOkDay = d + 1;
        if (o.cashOk && R.cashOkDay == null) R.cashOkDay = d + 1;
        if (o.qualifies && R.officeDay == null) R.officeDay = d + 1;
      };
      officeCheck();   // after the payout, before shopping (a player could stop here)
      // after hours: the plan shops (cash only)
      if (st.plan !== 'none') for (let guard = 0; guard < 50; guard++) {
        const t = pickType(biz, st.plan), cost = biz.nextCost(t);
        if (acct.cash - cost < reserve) break;
        const before = acct.cash, r = biz.buy(t, m.s.day, acct.cash);
        if (!r.ok || !acct.adjustCash(-r.cost)) { R.errors.push(`day ${d + 1}: buy failed with cash ${before}`); break; }
        if (R.firstBuyDay == null) { R.firstBuyDay = d + 1; R.firstBuyType = t; }
      }
      officeCheck();
      for (const e of biz.ledgerErrors()) R.errors.push(`day ${d + 1}: ${e}`);
      for (const e of acct.check(m)) R.errors.push(`day ${d + 1}: account ${e}`);
      if (acct.cash < -1e-9) R.errors.push(`day ${d + 1}: negative cash`);
      if (acct.cash < LOW_CASH) R.lowCashDays++;
      if (acct.cash < CASH * 0.1) R.lowCash10Days++;
      R.minCash = Math.min(R.minCash, acct.cash);
      const w = worth(); R.peak = Math.max(R.peak, w); R.maxDD = Math.max(R.maxDD, 1 - w / R.peak);
      if (MARK_DAYS.includes(d + 1) || d + 1 === DAYS) R.marks[d + 1] = { cash: acct.cash, worth: w, income: biz.dailyIncome() };
    },
    result() {
      const vend = biz.owned('vending'), atm = biz.owned('atm');
      return {
        ...R, errors: R.errors.slice(0, 5), errorCount: R.errors.length,
        cash: acct.cash, worth: worth(), income: biz.dailyIncome(), vending: vend, atm,
        // realized money by source, after its own costs (paper value of boxes/stocks not included)
        trading: acct.realized - acct.buyFees, boxesNet: boxCash(), bizPaid: biz.totalPaid, bizSpent: biz.spent,
        liquid: acct.equity(m) + shop.collectionValue() * shop.cfg.dealerRate,   // what you could turn into cash today (businesses can't be sold)
      };
    },
  };
}

function runSeed(seed) {
  const m = Market.create({}, `biz${seed}`, { warmupDays: 20 });
  const players = SLOTS.map((s) => makePlayer(m, s, seed));
  for (let d = 0; d < DAYS; d++) {
    m.startDay(); for (const p of players) p.beginDay(d);
    while (!m.sessionOver()) { m.step(); for (const p of players) p.tick(d); }
    m.endDay(); for (const p of players) p.endDay(d);
  }
  return Object.fromEntries(SLOTS.map((s, i) => [s.key, players[i].result()]));
}

// ---------- run with checkpoints ----------
const done = new Map();
if (existsSync(ckpt)) for (const line of readFileSync(ckpt, 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(line); if (r.days === DAYS) done.set(r.seed, r.res); }
const t0 = Date.now();
for (let seed = 1; seed <= SEEDS; seed++) {
  if (done.has(seed)) continue;
  const ts = Date.now(), res = runSeed(seed);
  done.set(seed, res); appendFileSync(ckpt, JSON.stringify({ seed, days: DAYS, res }) + '\n');
  console.error(`[${STAGE}] seed ${seed}/${SEEDS} in ${((Date.now() - ts) / 1000).toFixed(1)}s`);
}
const seeds = [...done.keys()].filter((s) => s <= SEEDS).sort((a, b) => a - b);

// ---------- summarise ----------
const q = (a, p) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, lo = Math.floor(i); return b[lo] + (b[Math.min(lo + 1, b.length - 1)] - b[lo]) * (i - lo); };
const med = (a) => q(a, 0.5);
const money = (x) => (x == null ? '–' : `${x < 0 ? '-' : ''}$${Math.abs(x) >= 1e4 ? (Math.abs(x) / 1000).toFixed(Math.abs(x) >= 1e5 ? 0 : 1) + 'k' : Math.round(Math.abs(x)).toLocaleString()}`);
const spread = (a) => `${money(q(a, 0.1))}–${money(q(a, 0.9))}`;
const dayS = (a) => { const hit = a.filter((x) => x != null); return hit.length ? `${med(hit)}${hit.length < a.length ? ` (${Math.round((1 - hit.length / a.length) * 100)}% never)` : ''}` : 'never'; };
const pct = (x) => `${Math.round(x * 100)}%`;
const get = (key) => seeds.map((s) => done.get(s)[key]);
const errorsTotal = SLOTS.reduce((n, s) => n + get(s.key).reduce((a, r) => a + r.errorCount, 0), 0);
const errorSamples = SLOTS.flatMap((s) => get(s.key).flatMap((r) => r.errors.map((e) => `${s.key}: ${e}`))).slice(0, 10);

const L = [], J = { stage: STAGE, seeds, days: DAYS, cash: S.cash, variants: S.variants.map((v) => ({ v, ...VARIANTS[v] })), cells: [] };
L.push(`# Business matrix — ${STAGE}`, '');
L.push(`Command: \`node harness/business-matrix.js --stage ${STAGE}${args.seeds ? ` --seeds ${SEEDS}` : ''}${args.days ? ` --days ${DAYS}` : ''}${args.id ? ` --id ${id}` : ''}\``);
L.push(`Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length} markets, market seed \`biz<N>\`, 20 warm-up days) · ${DAYS} days · ${SLOTS.length} paired players per market · ${seeds.length * SLOTS.length} player-runs · ${((Date.now() - t0) / 1000).toFixed(0)}s this invocation`);
L.push(`Office (read-only check): rent $${BUSINESS_CONFIG.starterOffice.rentPerDay}/day, move-in $${BUSINESS_CONFIG.starterOffice.moveIn}. Vending: $${BUSINESS_CONFIG.types[0].basePrice}, +$${BUSINESS_CONFIG.types[0].payoutPerDay}/day, ×${BUSINESS_CONFIG.types[0].priceGrowth} per repeat.`);
L.push(`ATM settings: ${S.variants.map((v) => `**${v}** $${VARIANTS[v].basePrice}, +$${VARIANTS[v].payoutPerDay}/day, ×${VARIANTS[v].priceGrowth}`).join(' · ')}`);
L.push(`Integrity: **${errorsTotal} errors** across every close of every player (payout = owned-before-close units, never twice per close, strict income rule, business + account ledgers, no negative cash).`);
if (errorSamples.length) L.push('', ...errorSamples.map((e) => `- ${e}`));
L.push('', 'Money is median (10th–90th percentile across seeds). "Liquid" = cash + stocks + boxes at dealer price (businesses can\'t be sold). Realized = cash actually earned by that source after its own costs. Low-cash days = closes with under $100 cash.', '');

for (const cash of S.cash) for (const v of S.variants) {
  const rows = STRATEGIES.map((st) => {
    const s = SLOTS.find((x) => x.st === st && x.cash === cash && (x.variant === v || x.variant === '—')), rs = get(s.key);
    return { st, key: s.key, rs };
  });
  L.push(`## Start $${cash.toLocaleString()} · ATM ${v}`, '');
  L.push('| Strategy | Final worth | Liquid | Cash | Income/day | Owns V/A | 1st buy (day, type) | Income>rent day | Office both day | Low-cash days · max worth drop | Realized: trading / boxes / business paid / spent |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const { st, rs } of rows) {
    const first = rs.filter((r) => r.firstBuyDay != null), types = [...new Set(first.map((r) => r.firstBuyType))].join('/');
    L.push(`| ${st.activity} · ${PLANS[st.plan].label}${st.nick ? ` *(${st.nick})*` : ''} | ${money(med(rs.map((r) => r.worth)))} (${spread(rs.map((r) => r.worth))}) | ${money(med(rs.map((r) => r.liquid)))} (${spread(rs.map((r) => r.liquid))}) | ${money(med(rs.map((r) => r.cash)))} | ${money(med(rs.map((r) => r.income)))} | ${med(rs.map((r) => r.vending))}/${med(rs.map((r) => r.atm))} | ${st.plan === 'none' ? '—' : `${dayS(rs.map((r) => r.firstBuyDay))}${types ? ` ${types}` : ''}`} | ${dayS(rs.map((r) => r.incomeOkDay))} | ${dayS(rs.map((r) => r.officeDay))} | ${med(rs.map((r) => r.lowCashDays))} · ${pct(med(rs.map((r) => r.maxDD)))} | ${money(med(rs.map((r) => r.trading)))} / ${money(med(rs.map((r) => r.boxesNet)))} / ${money(med(rs.map((r) => r.bizPaid)))} / ${money(med(rs.map((r) => r.bizSpent)))} |`);
  }
  // paired dominance: plan A is "dominated" by plan B (same activity, same random streams) when B ends with
  // strictly more worth AND strictly more liquid money in ≥ DOMINANT_SHARE of seeds — a choice with no upside
  const notes = [];
  for (const act of Object.keys(ACTIVITIES)) {
    const group = rows.filter((r) => r.st.activity === act);
    for (const x of group) for (const y of group) {
      if (x === y) continue;
      const share = x.rs.filter((r, i) => y.rs[i].worth > r.worth + 0.005 && y.rs[i].liquid > r.liquid + 0.005).length / seeds.length;
      if (share >= DOMINANT_SHARE) notes.push(`${act}: **${PLANS[x.st.plan].label}** is dominated by **${PLANS[y.st.plan].label}** (more worth AND more liquid money in ${pct(share)} of seeds)`);
    }
  }
  if (!notes.length) notes.push('no plan is dominated (every plan trades some worth for liquid money, or vice versa)');
  const bp = rows.find((r) => r.st.id === 'idle.bestPayback'), none = rows.find((r) => r.st.id === 'idle.none');
  const boughtAny = bp.rs[0].firstBuyDay != null, cashBack = bp.rs[0].marks, overtake = Object.keys(cashBack).map(Number).find((d) => cashBack[d].cash >= none.rs[0].marks[d]?.cash);
  notes.push(!boughtAny ? `idle best-payback never bought anything (it waits for the best-payback business, which it can't afford)` : `idle best-payback: liquid cash ${overtake ? `catches the never-buy control by day ${overtake}` : `is still behind the never-buy control at day ${DAYS}`} (businesses can't be sold, so that gap is the real cost of buying)`);
  L.push('', ...notes.map((n) => `- ${n}`), '');
  J.cells.push({ cash, variant: v, rows: rows.map(({ st, rs }) => ({ id: st.id, worth: med(rs.map((r) => r.worth)), liquid: med(rs.map((r) => r.liquid)), cash: med(rs.map((r) => r.cash)), income: med(rs.map((r) => r.income)), firstBuyDay: med(rs.map((r) => r.firstBuyDay)), officeDay: med(rs.map((r) => r.officeDay)), officeNever: rs.filter((r) => r.officeDay == null).length / rs.length, incomeOkDay: med(rs.map((r) => r.incomeOkDay)), lowCashDays: med(rs.map((r) => r.lowCashDays)), trading: med(rs.map((r) => r.trading)), boxesNet: med(rs.map((r) => r.boxesNet)), bizPaid: med(rs.map((r) => r.bizPaid)), maxDD: med(rs.map((r) => r.maxDD)) })), notes });
}

// ---------- is waiting optimal? exhaustive check on the idle player (no randomness) ----------
// Plans: hold cash for W days, buy best-payback until guaranteed income reaches X, then only save.
// Reports the fastest office date over all (W, X) and whether it needs holding back from affordable buys.
L.push('## Is waiting optimal? (idle player, exhaustive over hold-days × which businesses to own)', '');
L.push('| Start | ATM | Fastest office day | Plan that gets it | Needs waiting? | Buy-everything office day | Never-buy office day |', '|---|---|---|---|---|---|---|');
// target = { vending: n, atm: n } to own (bought as soon as affordable, best payback first), or a number = income target
const officeFor = (cfg, cash0, waitDays, target, horizon) => {
  const b = new Businesses(cfg); let cash = cash0;
  for (let d = 1; d <= horizon; d++) {
    cash += b.processClose(d);
    if (b.officeStatus(cash).qualifies) return { d, v: b.owned('vending'), a: b.owned('atm'), spent: b.spent };
    if (d > waitDays) for (let g = 0; g < 50; g++) {
      let t;
      if (typeof target === 'number') { if (b.dailyIncome() >= target) break; t = pickType(b, 'bestPayback'); }
      else { const left = b.cfg.types.filter((x) => b.owned(x.id) < (target[x.id] || 0)); if (!left.length) break; t = left.sort((x, y) => b.nextCost(x.id) / x.payoutPerDay - b.nextCost(y.id) / y.payoutPerDay)[0].id; }
      const c = b.nextCost(t); if (cash < c) break; b.buy(t, d, cash); cash -= c;
    }
    if (b.officeStatus(cash).qualifies) return { d, v: b.owned('vending'), a: b.owned('atm'), spent: b.spent };
  }
  return null;
};
J.waiting = [];
for (const cash of S.cash) for (const v of S.variants) {
  const cfg = configWithATM(VARIANTS[v]); let best = { day: null };
  // every target mix up to 8 vending × 6 ATMs, after holding cash 0–40 days
  let noWait = null;
  for (let W = 0; W <= 40; W++) for (let nv = 0; nv <= 8; nv++) for (let na = 0; na <= 6; na++) {
    const r = officeFor(cfg, cash, W, { vending: nv, atm: na }, 400); if (!r) continue;
    if (W === 0 && (noWait == null || r.d < noWait)) noWait = r.d;
    if (best.day == null || r.d < best.day || (r.d === best.day && (W < best.W || (W === best.W && r.spent < best.spent)))) best = { day: r.d, W, spent: r.spent, mix: `${r.v} vending + ${r.a} ATM` };
  }
  const all = officeFor(cfg, cash, 0, 1e9, 400), never = officeFor(cfg, cash, 0, 0, 400);
  const plan = best.day == null ? '—' : `${best.W ? `hold cash ${best.W} days, then ` : ''}buy ${best.mix} ($${Math.round(best.spent).toLocaleString()}) as soon as affordable, then save`;
  L.push(`| $${cash.toLocaleString()} | ${v} | ${best.day ?? 'never (400d)'} | ${plan} | ${best.W ? `yes (${noWait} without waiting)` : 'no'} | ${all?.d ?? 'never (400d)'} | ${never?.d ?? 'never'} |`);
  J.waiting.push({ cash, variant: v, ...best, noWait, buyAll: all?.d ?? null, never: never?.d ?? null });
}
L.push('', 'Never-buy can never qualify (income must be MORE than rent), so the question is only how much to buy before saving for move-in. "Buy-everything" keeps spending, so its cash rarely reaches move-in.', '');
L.push('## Limits', '', '- Proxies: the activities are scripted human-like bots, not people; "keeps working cash" = never spends its starting cash on businesses; BoxDrop-first keeps $1,000 for boxes; idle never trades.', '- Plans don\'t aim for the office (no unapproved goal); office days are measured, not chased.', '- Businesses are counted in worth at what you paid and can\'t be sold; no rent, staff or moving is simulated.', '- The sim can\'t tell whether any of this is fun.', '');
writeFileSync(`${dir}/${STAGE}.md`, L.join('\n')); writeFileSync(`${dir}/${STAGE}.json`, JSON.stringify({ ...J, errorsTotal, errorSamples }, null, 1));
console.log(L.join('\n'));
if (errorsTotal) process.exitCode = 1;
