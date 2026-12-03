// Quick economy check for the mystery-box prototype (no market needed).
// node harness/boxes-check.js [days=120] [seeds=40]
import { BoxShop, BOX_CONFIG } from '../sim/boxes.js';

const DAYS = +(process.argv[2] || 120), SEEDS = +(process.argv[3] || 40), T = 78;
const strategies = {
  dumpAll: { sell: 'dealer' },                       // buys every box it can, dumps to the dealer right away
  listAll: { sell: 'market', markup: 1.0 },          // buys everything, lists at current value
  listHigh: { sell: 'market', markup: 1.2 },         // lists 20% above value (slower, more per sale)
  patient: { sell: 'market', markup: 1.05, waitHype: true },   // lists only when its category isn't cold
};

const res = {};
const perBox = {}; const singles = {};
for (const [name, S] of Object.entries(strategies)) {
  let spent = 0, income = 0, left = 0, boxes = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    const shop = new BoxShop(seed * 7919 + name.length);
    const sell = (it) => {
      if (S.sell === 'dealer') { income += shop.sellDealer(it.id).income; return; }
      if (S.waitHype && shop.hype[it.cat] < -0.05) return;
      shop.list(it.id, shop.value(it) * S.markup);
    };
    for (let day = 1; day <= DAYS; day++) {
      shop.startDay(day);
      for (let t = 0; t < T; t++) {
        for (const b of BOX_CONFIG.boxes) while (shop.stock[b.id] > 0) { const o = shop.order(b.id, day, t, true, 1e12); spent += o.cost; boxes++; }
        const r = shop.tick(day, t); income += r.income;
        for (const p of shop.packages) if (p.arrived && !p.opened) {
          const got = shop.open(p.id, day), price = shop.price(p.box), mv = got.reduce((s, x) => s + shop.value(x), 0);
          if (name === 'listAll') { (perBox[p.box] ||= []).push(mv / price); (singles[p.box] ||= []).push(mv < price ? 1 : 0); }
          got.forEach(sell);
        }
        if (S.waitHype) for (const it of shop.items) if (it.status === 'owned' && shop.hype[it.cat] >= -0.05) shop.list(it.id, shop.value(it) * S.markup);
      }
    }
    left += shop.collectionValue();
  }
  res[name] = { boxesPerDay: boxes / SEEDS / DAYS, roiRealized: income / spent, roiInclUnsold: (income + left * BOX_CONFIG.dealerRate) / spent, profitPerDay: (income - spent) / SEEDS / DAYS };
}
const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(p * (b.length - 1))]; };
console.log('Box prices:', Object.fromEntries(BOX_CONFIG.boxes.map((b) => [b.name, new BoxShop(1).price(b.id)])));
console.log('\nStrategy (bottomless wallet, buys every box in stock):');
for (const [k, v] of Object.entries(res)) console.log(`  ${k.padEnd(9)} boxes/day ${v.boxesPerDay.toFixed(1)}  return on spend ${(100 * (v.roiRealized - 1)).toFixed(1)}%  (unsold valued at dealer: ${(100 * (v.roiInclUnsold - 1)).toFixed(1)}%)  profit/day $${v.profitPerDay.toFixed(0)}`);
console.log('\nSingle box: market value of contents ÷ price');
for (const [k, a] of Object.entries(perBox)) console.log(`  ${k.padEnd(10)} loses ${(100 * singles[k].reduce((s, x) => s + x, 0) / a.length).toFixed(0)}% of the time · median ${q(a, 0.5).toFixed(2)}× · p90 ${q(a, 0.9).toFixed(2)}× · best ${Math.max(...a).toFixed(1)}× · ≥3× ${(100 * a.filter((x) => x >= 3).length / a.length).toFixed(1)}%`);
