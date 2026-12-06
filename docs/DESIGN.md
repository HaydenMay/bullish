# This Is Bullish! — Design

The single source of truth for what the game **is**. Only decisions live here; discussion and history live in [`brainstorming.md`](../brainstorming.md). Numbers are tuning values unless stated otherwise; every value in the game should be tunable.

**Status tags**

- ✅ **Locked:** Hayden approved it.
- 🟡 **Needs Hayden:** Claude and ChatGPT agree; waiting on Hayden's confirmation.
- ⬜ **Open:** still being designed.

Hayden makes the final call on everything. Claude and ChatGPT plan in `brainstorming.md` and bring settled topics here.

---

## 1. Premise

- ✅ The player quits a boring 9-to-5 after a pop-up ad shows a grinning trader on a yacht, moves back into their childhood bedroom, and starts day trading with their savings.
- ✅ Short (about 20–30 seconds), skippable, comedic intro built with the toy-style character system. Light premise, not a story-heavy game.
- ⬜ The yacht as an optional endgame purchase or achievement (idea only).

## 2. Game identity and daily loop

- ✅ **Tycoon first (Hayden, 2026-12-04).** Build and grow a financial enterprise. Players earn money through stock-market day trading, buying and flipping mystery boxes (BoxDrop), and, later, owning businesses. Live intraday trading remains an active way to earn; positions can also be held across days.
- ✅ **Daily loop modeled on TCG Card Shop Simulator:**
  1. **Pre-market report:** overnight news, finished research, today's scheduled earnings, watchlist.
  2. **Live session:** compressed trading day with pause and speed controls.
  3. **Closing bell wind-down:** end-of-day summary (profit and loss, expenses, what moved and why, highlights).
  4. **After hours:** queue research, hire, buy upgrades, then next day.
- ✅ Clear end-of-day summary and "one more day" pacing.
- ✅ **Shopping happens after hours only.** Once the market closes and the day summary is shown, the player can buy upgrades, hire and queue research. The live session is for trading only. On day 1 the first chance to shop is after the first session.

## 3. Market

✅ Approved as a whole (the "Proposed agreed list" in brainstorming):

- **Companies:** fictional, procedurally generated, no real tickers. Each has hidden fundamentals (growth, profitability, debt and cash, management, competitive strength, sector sensitivity, volatility, hype appeal) and a hidden trajectory that improves or declines over time. Fair value is an internal anchor, never shown, and not a promised future price.
- **Price:** moves by returns driven by a pull toward the valuation anchor, sentiment (hype and panic that fade), decaying momentum, sector and market shocks, events, and regime-based noise. Prices never go negative; bankruptcy and delisting are explicit events.
- **Two clocks:** intraday ticks for price, volume, sentiment and trades; daily updates for fundamentals, regimes, research, employees and expenses. Seeded and deterministic, independent of frame rate and playback speed.
- **Day structure:** see section 2. Positions can be held overnight; overnight earnings cause opening gaps.
- **No offline progression.** Save and resume exactly where the player left off.
- **Events:** earnings judged against expectations (beating or missing what the market expected, not just good or bad); company, sector and market-wide events with eligibility conditions and cooldowns so stories stay coherent; foreseeability graded, not a yes/no tag.
- **Information layers:** public (price and volume chart, basic stats, headlines, published earnings, upcoming events), public analyst opinions (imperfect), employee reports (private, improve with skill), and never visible (true values, the valuation anchor, future events). Some warning signs are visible in public data.
- **Attention and volume:** each company's attention changes over time and affects how fast it gets repriced and how much it trades. Volume is meaningful, not decorative.
- **Cause log:** every price move records its causes (multiple allowed), with an internal layer for debugging and learning and a separate public explanation layer, so the UI never leaks hidden state.
- ✅ **"What analysts are saying" (Hayden).** Every company page shows public analyst opinions, Robinhood-style: how many say Buy, Hold or Sell, an average price target, and short one-line takes. It's free, unlimited and always there; there are no research slots. Coverage depends on size: big companies have many analysts, small ones a few, and penny stocks show "No analyst coverage."
  - **Analysts can and should be wrong.** They see only part of the truth, lean optimistic, get swayed by hype and recent trends, and are slow to update (mostly after earnings). Hayden's rule: blindly following analysts should roughly break even or lose money. The harness has a "follow the analysts" bot that checks this every run.
  - The player's own hired analysts (employees) come later: private opinions that can beat the public consensus as their skill grows, especially on companies nobody covers.
- **Size:** about 50 companies across about 5 sectors for the first playable slice; the final size is open.

## 4. Trading

- ✅ **Buying uses visible availability.** Each stock shows "Available now: X shares at $Y." The player can buy up to that amount at exactly the listed price.
  - Availability refills gradually during the session, not once a day. New shares come at the current price.
  - Availability follows trading activity and attention: big, busy companies effectively never run out; small penny stocks do. A stock that goes viral frees up more shares.
  - Refill rates are tuning values.
- ✅ **Selling is unlimited** at the listed price, so the player can always exit a falling stock.
- ✅ **Player orders never move the public chart.** This blocks pump-and-dump exploits.
- ✅ **Penny stocks are open to everyone from day one,** at every wealth level. Big wins for small accounts are part of the fun; the buy-side availability keeps rich players from scaling them infinitely.
- ✅ **Order controls:**
  - Buy and Sell modes, with an editable whole-share quantity.
  - `-25% | -10% | +10% | +25%` buttons that step by percentages of the maximum (Buy: what's affordable, capped by availability; Sell: everything owned).
  - Buy All and Sell All fill in the maximum but don't trade; Confirm Buy or Confirm Sell executes.
  - The screen shows quote, availability, shares owned, cash, selected quantity and percentage, and total cost or proceeds. Orders are revalidated at confirmation.
- ✅ **The order screen pauses the market** by default. An optional "Live orders" setting (off by default) keeps it running for players who want the pressure.
- ✅ Cash-only buying and selling in the first slice, with a small fee or spread.
- ⬜ Limit and stop orders (candidate unlock), short selling, options, margin.

## 5. Research and employees

✅ Agreed direction (from the start of brainstorming):

- Employees are procedurally generated people (using the character system) who help the player trade better as the business grows.
- They find potential risers and fallers, overlooked companies, and high-risk, high-reward bets, both on their own and on assignments.
- They write **research reports, not buy buttons:** estimated upside and downside, confidence, time horizon, catalysts and evidence. The player makes every decision.
- Each has strengths, weaknesses, and potential that's partly hidden when hired.
- They improve by doing relevant work, up to individual caps, and learn from their mistakes.
- Personality fits their strengths (a strong risk analyst tends to be cautious) but isn't the same as skill.
- Employees only use evidence available at the time, never hidden or future simulation data.
- ✅ **Personality tilts the numbers, and the tilt shrinks as skill grows.** Optimists lean high, cautious people lean low, and each person's lean is different. At low skill, personality dominates (a bad optimist: "this will totally skyrocket!"); at high skill, the read is mostly accurate with a slight lean. As an employee improves, their bias naturally fades.
- ✅ **Each personality also brings a perk,** so it's a trade-off, not a flaw. Starting set to tune: Optimist brings more opportunities, Cautious flags warning signs more often and earlier, Curious digs up more overlooked companies. Strengths and perks are tuning values.
- ✅ **Each employee has a journal** instead of a stats table: their calls, how each turned out, why (their fault, or bad luck nobody could see), and what they learned. Example: "✗ Recommended ZAPP: lost 18%. Missed a debt warning that was visible. Learned: Risk Assessment ↑" or "⚠ Warned you off KRNK: you bought anyway, it fell 30%."
  - Keeps the latest ~15 entries (tunable), plus pinned highlights (best find, worst miss) that stay.
  - Plain-word tags at the top ("usually runs high", "great at finding hidden stocks"), worked out from the whole history.
  - No numbers on screen; real stats are tracked behind the scenes for the test harness.
  - Every recommendation is graded, including ones the player ignored. Skills never go down from a bad call.
  - ⬜ Optional: entries written in the employee's own voice.
- ✅ **Judged only on what they could have known.** A miss is their fault only if a visible sign existed at the time (they learn from it); surprises nobody could see are logged as "no fault" and teach nothing. Fair, honest learning, and no farming experience from random losses.
- ✅ **Seven skills:** Fundamental Analysis, Technical Analysis, Discovery, Speculation, Risk Assessment, Research Speed and Market Awareness (sector and economy alerts). Each has its own visible job; merge some only if playtesting shows overlap.
- ✅ **Employee card is a 2×4 grid** (Hayden's layout): seven skill tiles plus a name tile (3D face, name, personality, archetype). Each tile shows a bar (dark = current, light = possible potential, which narrows as you learn about them), a plain word (Poor, Weak, Okay, Good, Great) instead of a number, and a small ↑ when the skill grew recently.

- ✅ **Employees help both play styles.** Chart-reading types (Technical Analysis) give shorter-term tips; company-research types (Fundamentals, Discovery) give longer reports for holding over days.
- ✅ **Employees talk like people with opinions, not a live feed.** Tips are hedged and forward-looking ("FIZZ is probably gonna be pretty lucrative in the coming days. Good one to watch, and probably sell into the run."), never precise, certain or instant ("FIZZ is breaking out right now"). How sure they sound comes from personality and skill (a cocky rookie can sound certain and be wrong), and nobody gets exact timing or guarantees. As skill and experience grow, how sure they sound starts to match how right they are: a veteran's "I'm really liking this one" becomes a signal you can trust, while their personality flavor stays.

⬜ Open: archetype list, how fast potential is revealed, research duration and capacity, growth rates, salaries, staff limits, training, extra roles.

## 6. Economy and progression

- ✅ **$2,500 starting cash** (first test value).
- ✅ **Living at home:** rent is $0 in the childhood bedroom. Moving to an office is the first recurring bill and a milestone. Example: Small office, $500/day rent, $10,000 initial cost (placeholders).
- ✅ **Trading stays the main and most lucrative way to get rich.**
- ✅ **Equipment belongs to each desk.** Every workstation (the player's and each employee's) has the same gear slots, such as monitor, computer and chair, in every office. Gear on a desk boosts that person (for example, a monitor wall on a Discovery specialist's desk).
  - Upgrading replaces, never stacks (Discovery +5% → +10% is +10%, not +15%).
  - Item bonuses are capped per attribute overall.
- ✅ **Decor belongs to the office.** Each office has a set number of decor slots. Decor is mainly for looks and can carry tiny bonuses; shared items like a coffee machine or a big ticker board count as decor. Some decor only unlocks with certain offices (a ticker board needs a bigger space).
- ✅ **Office move screen** shows the cost next to what you get:

  | | Current: Home | Small office |
  | --- | --- | --- |
  | Rent | $0/day | $500/day |
  | Move-in cost | — | $10,000 |
  | Employee desks | 0 | 3 |
  | Decor slots | 2 | 5 |

  Values are placeholders. Offices differ in desks, decor slots and which decor they unlock, never in equipment slots.
- ✅ **The office grows visibly,** like the card shop: childhood bedroom → small office → office floor → trading floor, with employees at their desks reacting to the market. Important and art-heavy: planned after the first playable slice proves trading is fun. How to build it (art approach, layouts, animation) is decided then.
- ✅ **Office progression is permanent and forward-only.** Once the player moves into an office, they cannot return to the childhood bedroom or any earlier office tier. Moving to a larger office replaces the previous location; owned equipment, decor and upgrades carry forward. Rent remains an ongoing responsibility. Neither voluntary nor forced downsizing is allowed. Recovery from financial trouble must work without reversing office progression; the exact recovery rules remain open.
- ✅ **Office qualification: guaranteed daily net passive income must strictly exceed the prospective office's daily rent (Hayden).** Equal income and rent is not sufficient. The move-in cost must also be affordable and paid up front. The goal is to retain a positive daily income after rent even if trading capital is lost; office progression remains forward-only. Recent trading profits, reputation and variable BoxDrop earnings cannot substitute for this guaranteed income. Exact rent, move-in costs and any additional reserve requirement are ⬜ open.
- ✅ **Anything the player buys is theirs forever.** No repossession, forced downsizing or Monopoly-style mortgaging. Going broke is a setback to climb out of, not lost progress. (An optional hardcore mode could come later.)
- ✅ **Penny-stock dangers:** dilution (new shares lower the price), delisting and bankruptcy, and hype spikes that collapse. Where realistic they leave warning signs first (for example, cash running low before a dilution) that careful players and Risk Assessment employees can catch; some are just bad luck.
- ⬜ Career ranks, titles and unlocks.
- ⬜ What happens when the player can't cover costs. Direction: unpaid employees work at reduced effort and eventually quit; owned items stay; recovery comes from trading (including small penny-stock plays) and passive income.
- ✅ **Fast, tycoon-style pacing (Hayden).** Progress should feel like TCG Card Shop Simulator, where you're hiring and adding a second counter around day 10. Hayden's real sittings run about 20–30 game days, so the first big steps must land inside that window.
  - Targets the harness checks (`harness/pacing.js`), all tunable:

    | Game day | Target |
    |---|---|
    | 1 | ~$20–50/day |
    | ~10 | ~$100/day, and the **first hire** |
    | 20–30 | first real office move |
    | ~50 | $500–1,000/day |
    | ~100 | $5k+/day |
    | 200+ | $50k+/day |

  - The late game must never still feel like ~$20/day.
  - Something worth buying should always be about 1–3 sessions of income away early on, and about 5–10 later.
- ✅ **Early-career rules (Hayden, from the progression review):**
  - The **first hire works remote** (around day 10), so no office or desk is needed yet.
  - For that first hire the player **chooses a role**: box runner (steady, less busywork) or junior analyst (growth). The other role opens later.
  - **BoxDrop membership tiers are earned by flipping**, not bought. They must reward real play, not spam.
  - The **first office is a smaller, cheaper step** than later ones. Its price, rent and qualifier are designed together with the first passive income, so moving is actually achievable.
  - **Salaries are paid daily** and show in the daily summary.
  - ⬜ Exact numbers, tiers, upgrade paths and additional office requirements stay open (first-30-days design next). The passive-income qualification is locked above.
  - ⬜ The late-game engine (client money or something else) is open; Hayden isn't sold on client money yet.
- ✅ **Two money engines: mystery boxes early, stocks late (Hayden).** Early on, buying and flipping mystery boxes (BoxDrop) is the better money. Later, stock trading is.
  - **What causes the flip: employees (Hayden).** Hiring staff is what makes stocks overtake boxes. Employees add tips, research and more trades, which grow with your money; box profit is capped by stock limits and fixed prices. The flip is a progression moment, not just a dollar amount.
  - **Guardrails:**
    - Trading is open from day 1 with small stakes, so players learn it before it becomes the main engine.
    - Reading hype carries over between boxes and stocks.
    - Boxes stay meaningful late: bigger boxes unlock, or an employee runs the box business so it becomes passive income.
  - The harness tracks the crossover (solo vs. with employees). ⬜ Exact numbers, box details and the employee hand-off are open (see brainstorming.md).
- ✅ **Passive income is the safety net: permanently owned businesses (Hayden).** Buy recognizable businesses outright with the player's own cash (e.g., vending machines, laundromats, car washes). They generate fixed, guaranteed daily net income, independent of the stock market, employee staffing or BoxDrop performance.
  - **AdVenture Capitalist-style repeat purchases:** own as many units of a business type as you can afford; each additional unit of that type costs more than the previous one, while adding the same fixed daily income per unit. Escalating prices create diminishing marginal returns and encourage diversification without arbitrary ownership caps or random listing availability. A geometric price curve is the initial balancing model (base price × growth factor ^ units already owned).
  - No employees, restocking, maintenance, upkeep minigames, separate business timers, prestige resets or huge milestone income multipliers. The stated income is already net of business operating costs.
  - Purchases occur in the after-hours shop, like other upgrades. Income is credited once per completed game day at the closing bell, before rent is deducted, and never accrues offline. A newly purchased business earns from the next completed day onward.
  - Business ownership and income persist through losses, employee departures and office moves. This guaranteed income is separate from variable profits earned by delegated BoxDrop operations.
  - Existing balance baseline: trading is the strongest long-term growth engine, and passive income primarily provides security and office eligibility. The tycoon-first identity does not approve a new income hierarchy. ⬜ How the income sources compare over the career, first-business unlock, catalog, prices, payouts, and repeat-purchase cost growth remain open; see brainstorming.md.
- ⬜ Branching equipment upgrade trees and assigning employees to specialized equipment (Hayden supports; details open).
- ⬜ Whether item bonuses can push an employee above their potential cap.
- ⬜ Managing client money late game, endgame and prestige, taxes and loans, daily and weekly goals.
- ⬜ Pacing targets to test: meaningful trade in 5 minutes, first upgrade by 10, a strategy forming by 20, first employee at 30–45, first office at 60–90. These are hypotheses, not promises.

## 7. Characters and cosmetics

✅ Built and approved:

- Low-poly vinyl-toy characters in three.js. Body and face are built in code; hair and outfits are sculpted (ChatGPT concept in magenta → Tripo → automatic cut and fit). Everything recolors from palettes.
- Hair: Curly mop (default), Short wavy, Spiked, Afro, Side part, Curly top, Buzz, Bald.
- Outfits: Hoodie, Sweatshirt, Button-up, Quarter-zip, Suit with pants, T-shirt.
- Face: drawn on, three eye styles, moods (neutral, happy, smug, shocked, stressed, angry) and blinking. Moods can be driven by gameplay.
- Outfits are skinned to the body, so sleeves move with the arms.
- ✅ **Cosmetics are invited, never forced.** Unlocking makes an item available; nothing auto-equips or is required.
- ⬜ Art backlog: sculpted T-shirt, shoes, separate tie color, accessories, walk cycle, intro scene props.

## 8. Test harness

- ✅ Built alongside the first slice. It runs the real simulation headless with no 3D or UI, across many seeds, with simulated player types.
- ✅ Rich, AI-readable output (`config.json`, `summary.json`, `events.jsonl`), so an AI can investigate results and explain them to Hayden in plain language.
- ✅ Measures balance (returns, risk, liquidity, progression gaps, exploits). Playtesting measures fun; neither replaces the other.
- ✅ **Version 1 stays small** and only checks what exists in the first playable slice: accounting and share-availability rules, smart versus random players, small-account big-win rate, time to first upgrade, and stretches where nothing new happens. It grows as new systems land.
- ✅ **Reports are for the AIs.** Each run writes a `report.md` for Claude and ChatGPT to read alongside the raw data. Claude and ChatGPT then give Hayden the takeaways as short bullet points.

## 9. Presentation: room, camera and in-game browser

✅ **Confirmed by Hayden (2026-12-05) for the desktop-office-camera prototype slice:**

- **Desktop-first, landscape, in the browser.** Laptop-size windows are the target. Phone landscape is best-effort only. There is no portrait parity requirement and no native desktop packaging.
- **The room is a real 3D space, separate from the monitor.**
  - The player can look closer and wider smoothly. Controls: mouse wheel or trackpad pinch, `+`/`−` keys, on-screen buttons, and touch pinch.
  - The view is bounded: the character and furniture never clip, and the camera never enters furniture.
  - Looking closer never enters the monitor.
  - The original character (curly hair, green hoodie, white headphones) sits at the desk with a restrained working idle loop.
- **Only an explicit click or tap on the monitor** (or the "Use computer" button) pushes the camera quickly into the screen.
  - It hands off to the real, full-viewport in-game browser with its tabs (Bullish, BoxDrop). It is not a fake trading dashboard.
  - Switching tabs never replays the camera. Reduced motion is a direct cut with correct focus.
- **Step Away** returns to the exact room camera and zoom the player left. Using the computer again restores the previous tab.
- **Existing time rules are unchanged:**
  - The market keeps running in the room; there is no new pause.
  - An unsent order ticket is closed with "Order not placed" and is never auto-submitted.
  - Sent orders stay.
- **Preservation boundaries.** Presentation work (camera, room shell, monitor transition) must not change any of these:
  - trading, BoxDrop, passive income, or employee and office rules
  - save keys and schema, or existing state
  - the after-hours shop

  Business decisions in sections 2–6 stand as written.
- **One-room acceptance slice.** Done when all of these hold:
  - One starter room with a wide establishing view, zoom both ways, and a clip check at the near and far limits.
  - Monitor click versus zoom: zoom never enters the monitor; a monitor click does.
  - One real in-game trade through existing state.
  - Step Away restores the exact camera.
  - The previous tab is restored.
  - Saves stay compatible.
  - It works on desktop and on an emulated landscape phone.
- **Out of scope for this slice:** a second room, animations beyond this proof, economy rebalance, multiplayer, new systems, redesigned trading content, and real hiring or office moves.

⬜ **Experimental tuning and open questions** (values live in `ROOM` in `prototypes/market-test/room.js`):
- Final wide and close view ranges, the keep-out distance from the monitor, zoom speed and smoothing.
- Touch details on phones and tablets: pinch sensitivity, HUD size on short screens, order-sheet reach.
- How the in-game browser page should use wide desktop windows. Today the chrome spans the window and the page column stays narrow.
- Office expansion: how later rooms or offices appear in this camera model.

---

## Superseded ideas (don't revive without a new decision)

- Daily price ticks only (replaced by intraday sessions plus daily updates).
- A fixed 60–65% research hit-rate target (replaced by seeded strategy comparisons).
- Player research slots (queue a company at night, get a note in the morning), replaced by public "What analysts are saying" plus hired analysts later.
- Slippage and price-impact buying (replaced by visible buy-side availability).
- Decor as cosmetic only with no bonuses (replaced by decor slots with small capped bonuses).
- Office-wide equipment slots that apply to the whole team (replaced by per-desk equipment; shared items are decor).
- Forced downsizing when broke (rejected by Hayden; recovery rules are open).
- Rank-gated outfits that track the career (replaced by "invited, never forced").
- Portrait-first phone layout for the room and main menu, with the over-the-shoulder cut into the monitor (prototype passes, 2026-12-04). Superseded for the desktop-office-camera slice by desktop-first landscape (section 9, Hayden 2026-12-05).
