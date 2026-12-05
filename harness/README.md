# Market sim + harness (SLICE steps 1–2)

Headless, seeded, no dependencies. Node 18+.

- `npm run check` — 8 integrity/exploit checks (determinism, save/resume, split orders, fees-only round trip, refill only with time, unlimited sells, "why it moved" adds up, no price impact).
- `npm run harness -- --seeds 24 --days 120` — runs bot players × account sizes and writes `harness/runs/<batch>/` (`report.md` for Claude/ChatGPT, `summary.json`, `events.jsonl`, `config.json`).
- Tune with `--config overrides.json` (deep-merged over `sim/config.js`). Other flags: `--profiles`, `--sizes`, `--companies`, `--sectors`, `--detail summary|standard|full`, `--id`.

Code: `sim/` (rng, config, names, market, trading) and `harness/` (strategies, sim-run, checks, report, run).

Mystery boxes (prototype): `node harness/boxes-check.js [days] [seeds]` checks the box economy (dump-to-dealer should lose; listing smartly should earn a little). Settings live in `sim/boxes.js` → `BOX_CONFIG`.

Product launches: `node harness/products-check.js [seeds] [days]` compares buying launches (blind, picky, sell-before-reveal, long hold) against a no-launch control. Blind and buzz-riding should be about equal to the control.

Harness v2 (pacing): `node harness/pacing.js --seeds 16 --days 250 [--cash 2500] [--personas a,b]` runs human-like personas (`harness/humans.js`: public info only, periodic checks, habits, boxes, analyst asks) and reports money, progression (days to +$100/$1k/$10k/$100k), boxes→stocks crossover, a boredom meter (decisions per session, longest idle stretch, news on your stocks) and an intraday-edge check.

First business v1: `npm test` (deterministic acceptance tests in `tests/businesses.test.js`), `python3 tests/page-business.smoke.py` (phone-size browser smoke test), and `node harness/pacing.js --bizCompare 1 --personas a,b` (each persona paired: holds cash vs buys 1 business after close 1). Values in `sim/businesses.js` → `BUSINESS_CONFIG` are provisional tuning.

Business matrix (vending + ATM): `node harness/business-matrix.js --stage smoke|early|long|stress [--seeds N] [--days N] [--id name] [--fresh]`. Paired players (one shared market per seed; same activity = same random streams) × start cash × ATM settings (`ATM_VARIANTS` in `sim/businesses.js`) × buying plans, with integrity checks at every close and an exhaustive "is waiting optimal?" office search. Seeds checkpoint to `harness/runs/<id>/<stage>.jsonl` (reruns resume); reports go to `<stage>.md`/`.json`. Summary and caveats: `docs/business-harness-report.md`. Room → desk visual pass: `python3 tests/page-room.smoke.py` (390×844, 320×640, reduced motion, desktop) and `python3 tests/capture-room-flow.py [w h]` (review frames + clip into `tests/captures/`, git-ignored).

The polished room-to-browser checkpoint in PR #2 passed all 130 archived browser checks. See [`docs/captures/room-browser-v2/`](../docs/captures/room-browser-v2/) for phone-sized before/after captures, real-speed clips, and the smoke-test log. The GitHub Pages playtest is at `/bullish/prototypes/market-test/`.
