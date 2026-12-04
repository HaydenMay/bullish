# Business harness report: vending machine + ATM (2026-12-04)

**Status: evidence for discussion. Nothing here is an approved balance decision.** Every price, payout, curve, rent and move-in number is a provisional tuning value. The sim measures money and timing; it can't tell whether anything is fun.

## What was tested

- **Build under test:** ATM added next to the vending machine (`sim/businesses.js`): separate price ladders, fixed net payout per unit, first payout at the next completed close, once per close, no offline income, office check = guaranteed income **strictly more than** rent AND cash ≥ move-in (read-only preview).
- **Provisional settings:** vending $500, +$10/day, ×1.2 per repeat (payback 50 days). ATM baseline $1,500, +$28/day, ×1.15 (payback 54 days). Office preview: rent $35/day, move-in $2,000.
- **ATM settings compared (harness only):** `baseline`; `richerATM` ($1,500, +$36, ×1.15: better per dollar than vending); `cheapSteepATM` ($900, +$15, ×1.35). Stress also used `lopsidedATM` ($600, +$40, ×1.05), which is deliberately broken.
- **Player activities (bot proxies, labelled):** idle (never trades or boxes); trader (launch-hunter trading, no boxes); BoxDrop grinder; mixed/active (Hayden-like: trades + BoxDrop).
- **Buying plans:**
  - never buys (control)
  - vending first (3 vending, then best payback)
  - ATM first (save for one ATM, then best payback)
  - best payback each time, which is the "passive-heavy" plan for idle
  - keeps working cash: a trader that only spends money above its starting cash
  - BoxDrop first: keeps $1,000 for boxes
- **Pairing:** one shared market per seed. Players with the same activity share every random stream, whatever their cash, ATM setting or plan, so differences come from the business choices.
- **Office:** the plans never aim for the office; office timing is measured, not chased.

## Runs and assertions

| Stage | Command | Markets × days | Player-runs | Errors |
|---|---|---|---|---|
| smoke | `node harness/business-matrix.js --stage smoke` | 2 × 12 | 24 | 0 |
| early | `node harness/business-matrix.js --stage early` | 30 × 60 | 2,520 | 0 |
| long | `node harness/business-matrix.js --stage long` | 12 × 250 | 1,008 | 0 |
| stress | `node harness/business-matrix.js --stage stress` | 10 × 60 ($500 and $2,500; baseline and lopsided ATM) | 400 | 0 |

- **Checks at every close of every player:**
  - payout equals the units bought before that close
  - a second call for the same close pays $0
  - the income rule is strict
  - the business and account ledgers reconcile
  - cash is never negative
- **Waiting search:** each stage also runs an exhaustive "is waiting optimal?" search for the idle player: hold cash 0–40 days × every target mix up to 8 vending × 6 ATMs, over 400 days.
- **Checkpoints:** seeds are saved as they finish (`harness/runs/business-matrix/<stage>.jsonl`), so a rerun resumes. Full tables are in `<stage>.md` and `.json` there (git-ignored; rerun to regenerate). The early and long stages took about 75 s and 4 min.

**Other tests:**
- `npm test`: 18/18 business acceptance tests
- `npm run check`: 8/8 sim integrity checks
- `tests/page-bedroom.smoke.py`: 69/69, covering phone 390×844, desktop 1280×900, phone with reduced motion, and small phone 320×640
- `tests/page-business.smoke.py`: 14/14

## Key numbers

Days are trading days. "Never" means not reached within the stage horizon; a median day only counts the seeds that got there.

| Start | ATM | Idle: fastest office (exhaustive) | Mixed/active best-payback: office | Mixed/active liquid at day 60 vs no business | BoxDrop-first: office | Idle best-payback income, day 60 → 250 |
|---|---|---|---|---|---|---|
| $1,000 | baseline | 126 (4 vending) | 47, 90% never | $753 vs $661 | 40, 50% never | $10 → $190 |
| $1,000 | richerATM | 126 (4 vending) | 34, 93% never | $661 vs $661 | 21, 50% never | $0 → $0 (stuck saving) |
| $1,000 | cheapSteepATM | 122 | 37, 97% never | $674 vs $661 | 40.5, 53% never | $35 → $165 |
| $2,500 | baseline | 41 (1 vending + 1 ATM) | 41.5, 40% never | $1,168 vs $2,433 | 17.5, 7% never | $76 → $398 |
| $2,500 | richerATM | 29 (1 ATM) | 29, 23% never | $1,771 vs $2,433 | 16, 3% never | $128 → $594 |
| $2,500 | cheapSteepATM | 52 | 41, 83% never | $1,070 vs $2,433 | 26.5, 7% never | $70 → $200 |
| $10,000 | any | 1 | 3–4.5 | ~$2.5k vs $11.1k | 1–3 | $155–302 → $260–742 |

## Findings

1. **Waiting is never optimal for the office.** In every start-cash and ATM combination, the fastest route buys right away and holds nothing back. It buys just enough to get income over rent, then saves for move-in. "Buy everything" roughly doubles the time to the office (e.g. 41 → 91 days at $2,500 baseline), because the cash never piles up. That spend-or-save tension is the real decision, and no artificial gate is needed.
2. **Neither business type wins outright.**
   - No plan is dominated for any player with randomness (trader, BoxDrop or mixed), meaning no plan was beaten on both worth and liquid money in ≥90% of seeds.
   - For the idle player, which has no randomness, the winner depends on starting cash. At $1,000, vending first beats ATM first: you can't afford the ATM, so ATM first just waits. At $2,500, ATM first beats vending first: the vending ladder (×1.2) climbs fast, and 1 vending + 1 ATM is the cheapest way over rent ($2,000 for $38/day).
   - The dominance check alone did not single out the deliberately lopsided stress ATM: it flagged the same vending-first plan it flags at baseline. Income did single it out: $1,090/day by day 60, against $76 at baseline. So read income and timing alongside dominance.
3. **Baseline is slower than the soft office target (20–30 days).**
   - At $2,500, an idle player can't get there before day 41. The Hayden-like mixed player qualifies by day 60 in only 60% of markets (median 41.5).
   - The BoxDrop grinder gets there around day 17.
   - `richerATM` brings the idle optimum and the mixed median to 29 days.
   - Starting at $1,000, the office is a 120+ day goal for everyone except lucky box grinders.
   - This is a tuning question for Hayden, not a rule.
4. **Buying costs liquid money for a long time.**
   - Paybacks are 50–54 days at baseline, so at day 60 every buying plan has less cash than the matching no-business control. The mixed player has about $1.2k vs $2.4k at a $2,500 start.
   - Because the idle best-payback plan reinvests every payout, its liquid cash is still behind holding cash at day 250 in most settings.
   - Only buy-everything idle plans ever ended a day under $100 (1–23 such days). Plans that kept a reserve had none.
5. **Late game isn't $20/day.**
   - Reinvesting grows guaranteed income to about $400/day by day 250 from a $2,500 start ($594 with `richerATM`).
   - The escalating ladders flatten it: starting with 4× the cash ($10k) only reaches about $540/day.
6. **Business income dwarfs bot trading.**
   - Over 250 days, the bot traders realized about $750 from a $2,500 start, against tens of thousands from reinvested businesses.
   - "Keep working cash for trading" builds almost no business income at a $1,000–2,500 start: median $0–45/day at day 250, and 42–100% of markets never reach the office. Trading profit rarely climbs above the starting stake.
   - The bots are weak traders, so this measures the bots as much as the market. It's worth watching so stocks stay a real income source, as the tycoon identity intends.
7. **Edge checks behaved.**
   - $35/day of income (exactly rent) never qualified for the office.
   - With `richerATM` at $1,000, the best-payback idle plan never buys anything: it keeps waiting for an ATM it can't afford. That's a plan trap worth knowing about if a future UI ever suggests "best value".
   - A $500 start buys one vending machine; the office is about 176 days away.

## Limitations

- Bots are scripted proxies, not people. "Mixed/active" is the Hayden-like launch hunter, and the BoxDrop grinder has very wide luck (at $1,000 its 10th percentile nearly goes broke).
- Worth counts businesses at what you paid. Businesses can't be sold, so "liquid" is the fairer cash view.
- No rent, staff, moving, hiring or office capacity is simulated; the office is a read-only check.
- Stages are seeded and deterministic. The long stage uses 12 markets, so its spreads are rougher than the early stage's 30.
