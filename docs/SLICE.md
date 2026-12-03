# First playable slice

**Status: ✅ Approved by Hayden.** Build steps 1–2 are done; step 3 (ugly playable test page) is in progress. Built only from ✅ decisions in [`DESIGN.md`](DESIGN.md).

## Question this slice answers (✅ approved)

**Is trading in this market fun on its own, and does research make a real difference?** If the answer is no, we fix the market before building anything bigger.

## In scope

### Market (✅ approved)

- ✅ Start small: about 15–20 fictional companies across 3 sectors for early testing (harness and ugly playable), growing to about 50 across about 5 sectors once research and the analyst are being tested. Mixed sizes from penny stocks to large companies. Company and sector counts are settings.
- Hidden fundamentals and trajectories, price driven by the approved layers, intraday ticks plus daily updates, regimes, attention and volume.
- A starter set of events: earnings against expectations, a few company events, sector news and one market-wide shock type.
- Cause log (internal plus a public explanation layer).
- Buy-side availability that refills during the session; unlimited sells; player orders don't move the chart.

### Daily loop (✅ approved)

- Pre-market report → live session → closing bell summary → after hours → next day.
- Session length to test: 2–4 minutes. Pause and speed controls (1x, 2x, 4x).
- Save and resume; no offline progression.

**Details (✅ approved):**
- Only the live session is timed. Pre-market, the closing bell summary and after hours wait for the player and end with a "Next" button.
- Start at a 3-minute session (78 ticks ≈ 2.3 s per tick at 1x). The length is a setting, so playtests can try 2–4 minutes.
- Pausing is free and allowed anytime. Player orders don't move prices, so pausing can't be exploited; it just gives time to think.
- "Skip to close" is a **dev/test setting only** for the slice (off for players). If Hayden keeps reaching for it while playtesting, that tells us sessions drag, and the fix should be the session itself (length, events, pacing) rather than a skip button.
- Autosave at the start of every phase and when the app is closed. Reloading mid-session resumes at the same tick, already tested in the harness.
- The game never advances while the app is closed. If offline progression or passive income ever plays out while away, that's a later decision.

### Screens (phone first) (✅ approved)

1. **Pre-market:** headlines, today's earnings, earnings coming up this week, analyst rating changes, the hired analyst's report, watchlist.
2. **Session:** one focused chart (price and volume candles), watchlist, movers list, search, clock and speed controls. **Portfolio is a tab on this screen** (cash, holdings, realized and unrealized profit and loss), so checking money never leaves the chart.
3. **Order screen:** the approved controls (Buy and Sell, percentage buttons, Buy All and Sell All, Confirm), paused by default, with a "Live orders" setting. Always shows "You can buy up to X shares right now" and the $1 fee as its own line before Confirm.
4. **Company page:** public info, a news feed for that company (headlines and catalysts), and "What analysts are saying."
5. **Closing bell summary:** the day's profit and loss, plain-words "why it moved" for the top movers (from the cause log's public layer), highlights.
6. **After hours:** assign the hired analyst a company and a placeholder shop with a few test items. Shopping happens after hours only.

### Research (✅ approved)

- **"What analysts are saying"** on every company page from day one: Buy/Hold/Sell counts, average price target, a few one-line takes. Free and unlimited. Penny stocks have no coverage. Analysts are imperfect on purpose (built into the market engine and tunable in `sim/config.js` → `analysts`).
- **One hired analyst** (single type) who writes hedged, opinion-style reports (upside, downside, how confident they sound, rough horizon, evidence), so we can test whether employees beat the public consensus. Uses the approved skill-grid card. No hiring screen, salaries or skill growth yet.
- Harness check: the "follow the analysts" bot should roughly break even or lose after fees.

### Starting state

- $2,500 cash, home bedroom, $0 rent.
- The player's character in the existing customizer style. No 3D office yet; the character can appear in the summary and briefing as a reaction face using moods.

### Test harness v1

- Runs the real simulation headless across many seeds and account sizes.
- Player types: random baseline, beginner, day trader, investor, and research-informed.
- Checks: accounting and availability rules never break; returns and drawdown by player type and account size; how often the buy limit is hit; small-account jackpot rate; time to first affordable upgrade; progression gaps.
- Output: `config.json`, `summary.json`, `events.jsonl`, plus a `report.md` for Claude and ChatGPT. Hayden gets the takeaways as bullet points.

## Out of scope (later) (✅ approved)

- Hiring, multiple employees, salaries, skill growth, the employee journal.
- Offices, rent, office tiers, the office move qualifier, desk equipment and decor (beyond test items), passive income.
- Career ranks, client money, endgame.
- Limit and stop orders, shorting, options, margin.
- The intro cinematic, the 3D office scene, walk cycle, new art.
- Final balance numbers.

## Done when (✅ approved)

- A new player can make a meaningful trade within about 5 minutes and understand why a stock moved afterward.
- Across many seeds: random trading loses a little after fees; blindly following public analysts breaks even or loses; reading public company numbers beats random; big wins still happen.
- The hired analyst does measurably better than the public analyst consensus.
- No exploits found by the harness (splitting orders, round trips, pause or save tricks).
- It's comfortable to play on a phone at normal speed.
- Hayden plays it and decides it's fun enough to build on.

## Build order (approved by Hayden)

1. **Market simulation:** the engine, headless, with the cause log.
2. **Harness v1:** run thousands of days; fix anything broken (accounting, availability rules, exploits, random beating research).
3. **Ugly playable test page:** one live chart, a stock list, buy and sell, cash. No art or polish. Lets Hayden feel the market early, because the harness can't measure fun.
4. **Tune with both:** the harness for numbers, Hayden for fun.
5. **Real screens and the daily loop,** then personal research, then the analyst.
6. **Playtest, tune, repeat.**
