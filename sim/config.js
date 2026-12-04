// Every tunable number in the market lives here. Nothing in sim/ should hard-code a
// balance value: change it here (or pass overrides) and rerun the harness.
// Units: "day" = one trading day; returns are log-returns unless noted.

export const DEFAULT_CONFIG = {
  // ---- size & clock ----
  companies: 18,
  sectors: ['Tech', 'Food', 'Energy', 'Health', 'Retail'],   // first N used
  sectorCount: 3,
  ticksPerDay: 78,                 // simulation steps per session (≈ 5-minute bars); playback speed is separate
  replaceDelisted: true,           // keep the market size steady with new listings

  // ---- size tiers: share of companies, price range, market cap range ($) ----
  tiers: {
    penny: { share: 0.25, price: [0.05, 0.9],  cap: [5e6, 60e6],   vol: 0.06,  pull: [0.002, 0.01], attention: 0.12, turnover: 0.025, beta: [0.6, 1.4] },
    small: { share: 0.30, price: [2, 18],      cap: [80e6, 2e9],   vol: 0.028, pull: [0.004, 0.018], attention: 0.28, turnover: 0.012, beta: [0.8, 1.5] },
    mid:   { share: 0.25, price: [15, 90],     cap: [2e9, 25e9],   vol: 0.016, pull: [0.008, 0.03], attention: 0.55, turnover: 0.008, beta: [0.8, 1.3] },
    large: { share: 0.20, price: [60, 400],    cap: [30e9, 600e9], vol: 0.010, pull: [0.012, 0.04],  attention: 0.80, turnover: 0.005, beta: [0.7, 1.1] },
  },

  // ---- hidden fundamentals ----
  fundamentals: {
    growth: [-0.2, 0.32],          // annual growth of the business (drives value drift)
    growthPenny: [-0.75, 0.75],     // penny stocks: wider spread, more boom or bust
    margin: [-0.4, 0.3],           // profitability; < 0 burns cash
    trajectoryChangeChance: 0.012, // per day: the company's trend flips (improving <-> declining <-> stable)
    trajectoryStrength: 0.004,     // per day change in growth while improving/declining
    valueNoise: 0.004,             // daily random wobble in true value
    initialMispricing: 0.25,       // starting price vs value: lognormal sigma, scaled by (1 - attention)
    runwayMonths: [3, 30],         // starting cash runway for cash-burning companies
  },

  // ---- price drivers ----
  price: {
    momentumHalfLifeTicks: 30,     // how long a move keeps feeding itself
    momentumCoef: 0.12,            // strength of trend-following (must stay < 1)
    sentimentHalfLifeDays: 4,      // hype/panic fades
    sentimentNoise: 0.5,           // daily random drift in mood, × the company's own daily vol
    overnightVol: 0.5,             // overnight gap noise, × company daily vol
    minPrice: 0.005,
    volStatePersistence: 0.9,      // per day: company-specific calm/wild spells
    volStateNoise: 0.12,
    volStateRange: [-0.5, 0.7],    // log multiplier on vol: e^0.7 ≈ 2× at the wildest
  },

  // ---- market & sectors ----
  market: {
    regimes: {
      //            daily drift, vol multiplier, chance per day to leave, next regimes (weights)
      calm:     { drift: 0.0006, vol: 0.75, leave: 0.04, next: { normal: 1 } },
      normal:   { drift: 0.0003, vol: 1.0,  leave: 0.03, next: { calm: 0.45, volatile: 0.45, bear: 0.10 } },
      volatile: { drift: 0.0,    vol: 1.6,  leave: 0.08, next: { normal: 0.7, bear: 0.3 } },
      bear:     { drift: -0.0025, vol: 1.5, leave: 0.06, next: { volatile: 0.5, normal: 0.5 } },
    },
    marketVol: 0.009,              // daily market factor vol
    sectorVol: 0.014,              // daily sector factor vol
  },

  // ---- attention & volume ----
  attention: {
    decayHalfLifeDays: 5,          // spikes fade back to the company's baseline
    moveSensitivity: 2.5,          // big moves draw eyes
    volumeNoise: 0.5,
    volumeMoveBoost: 1.5,          // volume rises with big moves
  },

  // ---- buy-side availability (Hayden's model) ----
  availability: {
    poolTicksOfVolume: 6,          // max shares available ≈ this many ticks of recent volume
    refillTicksOfVolume: 0.35,     // each tick refills this fraction of a tick's volume
    volumeEmaTicks: 40,
  },

  // ---- events: chance per company per day unless noted ----
  events: {
    earningsEveryDays: 63,         // ~ quarterly
    logKeep: 400,                  // public event history kept in the save
    intraday: {                    // news during the session (so day trading has something to react to)
      beforeBellShare: 0.35,       // share of scheduled releases (earnings, product reveals) that land before the open
      ticks: [6, 70],              // otherwise a scheduled time during the session (public ahead of time)
      minorIntradayShare: 0.65,    // everyday company news that breaks during the session
      overshoot: 0.5,              // small everyday news: first reaction overshoots by this share…
      fadeShare: 0.7, fadeTicks: 18,   // …and this much of the overshoot fades over ~90 game-minutes
      driftShare: 0.25, driftTicks: 16, // big news (earnings, launch reveals) lands only partly at first; the rest drifts in over ~100 game-minutes
    },
    minor: {                       // everyday company news (real, modest effects)
      chance: 0.02, jump: [0.02, 0.06], valueShare: 0.7,
      good: ['{name} lands a big new contract', '{name} raises its outlook', '{name} signs a partnership deal', '{name} hires a respected new CEO', '{ticker} expands into new markets'],
      bad: ['{name} loses a key customer', '{name} cuts its outlook', '{name} recalls a product', '{ticker} CFO resigns unexpectedly', '{name} faces a lawsuit'],
    },
    chatter: { minMove: 0.05, volMultiple: 3, minTick: 3, maxPerDay: 2 },   // "XYZ jumps 9%..." headlines (no price effect)
    jumpScaleRefVol: 0.03,         // event price jumps scale with the company's own vol relative to this
    jumpScaleRange: [0.35, 2],
    earningsSurpriseSens: 0.9,     // price jump per unit of growth surprise
    earningsExpectationNoise: 0.08,
    earningsHypeBias: 0.25,        // hype inflates expectations
    product: {
      chance: 0.008, jump: 0.10, announceDays: [3, 8],
      stick: 0.8,                  // share of a hit/flop that is real (the rest is hype that fades)
      hitBase: 0.44, hitQualityWeight: 0.6, hitHealthWeight: 0.7,   // hit odds: visible health + hidden quality
      anticipation: [0.2, 1.0],    // late buzz before the reveal (× jump size × hype appeal); varies a lot
      noBuzzChance: 0.35,          // some launches get no buzz at all
      buzzPositiveChance: 0.55,    // otherwise excited (up) vs skeptical (down) buzz
      anticipationNow: 0,          // announcement day stays quiet (Hayden): no instant pop
      buzzDays: [1, 2],            // buzz only builds in the last 1–2 days before the reveal
      sellNews: 1.0,               // share of leftover buzz that comes out at the reveal
      overhypedBelow: 0.85,        // a hit smaller than this (× normal size) after real buzz reads as "overhyped"
      pastProducts: [0, 3],        // public track record at game start
    },
    story: {                       // breakouts (after hits) and slow slides (after flops); rare spontaneous ones too
      onHit: 0.3, onFlop: 0.25, spontaneous: 0.0006,
      days: [20, 60], boost: [0.8, 2.0],          // extra yearly growth while it lasts (× volatility scale)
      priceFollow: 0.7,            // share of the daily value change the price follows right away
      newsEvery: [5, 10], newsPop: 0.02,
      good: ['Orders surge at {name}', '{name} raises its outlook again', '{name} can\'t make them fast enough', '{ticker} wins over a big new retailer', '{name} expands production'],
      bad: ['{name} loses ground to rivals', '{name} cuts its outlook again', 'Customers drift away from {name}', '{ticker} misses another delivery target', '{name} closes stores'],
    },
    scandal: { chance: 0.0015, jump: -0.18, valueHit: -0.06 },
    dilution: { runwayBelowMonths: 4, chancePerDay: 0.06, shares: [0.15, 0.5], runwayAdded: [8, 18], extraDrop: 0.06, raiseSuccess: [0.1, 0.9], tierRaiseBonus: { penny: -0.15, small: 0.1, mid: 0.6, large: 0.8 }, maxRaises: 3, failNewsEveryDays: 15, failDrop: 0.06 },   // raiseSuccess: chance a raise attempt works, low → high quality
    bankruptcy: { chancePerDayAtZero: 0.08 },
    hype: { chance: 0.006, minAppeal: 0.6, kick: [0.4, 1.1], attentionKick: 0.7 },
    sector: { chance: 0.01, shock: 0.035, durationDays: [2, 6] },   // per sector per day
    marketShock: { chance: 0.004, shock: -0.05, durationDays: [1, 3] },
  },

  // ---- trading ----
  analysts: {                      // public "What analysts are saying" (imperfect on purpose)
    coverage: { penny: [0, 0], small: [1, 4], mid: [5, 12], large: [12, 28] },
    signal: [0.0, 0.15],            // share of the true hidden value gap each analyst actually sees
    noise: 0.12,                   // personal error in each view (log units)
    optimism: 0.05,                // average lean toward Buy
    biasSpread: 0.05,
    hypeWeight: 0.7,               // mistakes hype (sentiment) for real value
    trendWeight: 0.35,             // chases the last trendDays of price action
    trendDays: 20,
    updateChancePerDay: 0.06,      // views are stale most days
    earningsUpdateChance: 0.7,     // most refresh after earnings
    buyAbove: 0.06, sellBelow: -0.12, targetCap: 0.6,
    newsChange: 0.2, newsMinCount: 3,   // headline when the Buy share moves this much
  },
  trading: {
    feePerTrade: 1.0,              // flat $ per confirmed order
  },

  // ---- research estimates (noise by skill 0–100) ----
  research: {
    valueGapNoiseAtZero: 0.45,     // sigma of the value-vs-price estimate at skill 0
    valueGapNoiseAtFull: 0.06,     // at skill 100
    trendReadAtZero: 0.55,         // chance of reading the trend right at skill 0 (coin flip ≈ 0.5)
    trendReadAtFull: 0.92,
    warningCatchAtZero: 0.25,
    warningCatchAtFull: 0.9,
  },
};

export function makeConfig(overrides = {}) { return deepMerge(structuredClone(DEFAULT_CONFIG), overrides); }

function deepMerge(a, b) {
  for (const [k, v] of Object.entries(b || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') deepMerge(a[k], v);
    else a[k] = v;
  }
  return a;
}
