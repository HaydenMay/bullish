// Mystery-box side hustle (prototype). Seeded, serializable, no UI. Cash lives in the player's Account;
// methods return amounts and the caller moves the money (account.adjustCash).
//
// Economy shape (all tunable). Stars are RELATIVE to the box: an item's value is its share of the box price
// (price ÷ average item count) × tierMultiple[stars] × a small random spread. So ★★★ roughly pays back its share,
// ★★★★ wins, ★★★★★ is a huge pull, whatever box it came from. Each box's multiples are scaled so the expected
// contents are worth targetValue × price.
//   Instant dealer sale pays dealerRate × value → loses on average (dumping every box can't print money).
//   Marketplace sale pays value × (1 − fee) but takes time → about break-even; hype timing and lucky hits on top.
import { Rng, hashStr } from './rng.js';

export const BOX_CONFIG = {
  stars: 5,                                   // rarity ladder shown as ★ (names not decided yet)
  tierMultiple: [0.5, 0.9, 1.5, 3, 14],   // item value ÷ its fair share of the box, by stars (shape; rescaled per box)
  tierSpread: [0.75, 1.3],               // random spread within a star level (log-uniform)
  targetValue: 1.1,                      // expected contents value ÷ box price
  categories: {
    sneakers: { emoji: '👟', label: 'Sneakers', scale: 1.0 },
    cards:    { emoji: '🃏', label: 'Cards',    scale: 0.8 },
    watches:  { emoji: '⌚', label: 'Watches',  scale: 2.5 },
    toys:     { emoji: '🧸', label: 'Toys & retro tech', scale: 0.6 },
  },
  boxes: [
    { id: 'thrift',    name: 'Thrift Box',    emoji: '📦', price: 40,  items: [2, 3], cats: ['sneakers', 'cards', 'toys'],            odds: [0.62, 0.27, 0.09, 0.018, 0.002], stock: 4, restock: [2, 4] },
    { id: 'sneaker',   name: 'Sneaker Box',   emoji: '👟', price: 120, items: [3, 3], cats: ['sneakers'],                              odds: [0.45, 0.33, 0.16, 0.05, 0.01],   stock: 2, restock: [1, 3] },
    { id: 'estate',    name: 'Estate Box',    emoji: '🗝️', price: 300, items: [3, 5], cats: ['watches', 'cards', 'toys', 'sneakers'], odds: [0.38, 0.34, 0.19, 0.07, 0.02],   stock: 1, restock: [1, 2] },
    { id: 'collector', name: 'Collector Box', emoji: '💎', price: 750, items: [3, 4], cats: ['watches', 'sneakers', 'cards'],          odds: [0.18, 0.34, 0.29, 0.14, 0.05],   stock: 1, restock: [1, 1] },
  ],
  dealerRate: 0.7,               // instant sale pays this share of current value
  marketFee: 0.1,                // marketplace takes this cut
  listSellChancePerTick: 0.05,   // at asking = value: usually sells within ~20 ticks (¼ of a session)
  priceSensitivity: 9,           // asking 20% over value → ~e^-1.8 ≈ 17% as likely per tick (a day or two)
  deliveryTicks: [8, 18],        // same-session delivery delay (orders after hours arrive at pre-market)
  restockChancePerTick: 0.006,   // per box type, during the session
  hype: { persistence: 0.9, noise: 0.07, trendChance: 0.03, trendSize: [0.25, 0.5] },   // per category per day
};

const NAMES = {
  sneakers: { a: ['Strider', 'Kova', 'Apex Run', 'Lumen', 'Vanta', 'Moxie'], b: ['Air Glide', 'Court 90', 'Runner X', 'Hi-Top Classic', 'Zoom Low', 'Trail 2'], c: ['Sunset', 'Panda', 'Volt', 'Mocha', 'Ice', 'Cherry', 'Midnight'] },
  cards:    { a: ['Starlight', 'Dragon Age', 'Neon Beasts', 'Mythic Tide', 'Pixel Kings'], b: ['Ember Fox', 'Storm Golem', 'Moon Owl', 'Iron Wyrm', 'Tidecaller', 'Glitch Cat'], c: ['Holo', 'Full Art', 'Promo', 'Foil', 'Alt Art'] },
  watches:  { a: ['Halberd', 'Orvelle', 'Kestrel', 'Monarch', 'Taviano'], b: ['Diver 300', 'Chrono', 'Field', 'Dress', 'Pilot GMT'], c: ['Steel', 'Gilt', 'Black Dial', 'Blue Dial', 'Two-Tone'] },
  toys:     { a: ['Retro', 'Vintage', 'Boxed', 'Mint', 'Collector'], b: ['Handheld', 'Vinyl Figure', 'Walkman', 'Arcade Stick', 'Pixel Pet', 'Robot'], c: ['Gray', 'Clear', 'Glow', 'Gold', 'Red'] },
};
const RARE_TAGS = ['', '', 'Limited', 'Signed', '1 of 100'];

const logUni = (r, [a, b]) => Math.exp(r.range(Math.log(a), Math.log(b)));

const spreadMean = ([a, b]) => (b - a) / Math.log(b / a);   // mean of log-uniform on [a, b]
// per-box value of one item at each star level (before the random spread), scaled so contents average targetValue × price
export function tierValues(cfg, box) {
  const share = box.price / ((box.items[0] + box.items[1]) / 2);
  const raw = box.odds.reduce((s, p, i) => s + p * cfg.tierMultiple[i], 0) * spreadMean(cfg.tierSpread);
  const k = cfg.targetValue / raw;
  return cfg.tierMultiple.map((m) => share * m * k);
}
export function expectedBoxValue(cfg, box) { return box.price * cfg.targetValue; }

export class BoxShop {
  constructor(seed, cfg = BOX_CONFIG) {
    this.cfg = cfg;
    this.r = new Rng(typeof seed === 'number' ? seed : hashStr(String(seed)), hashStr('boxes'));
    this.hype = Object.fromEntries(Object.keys(cfg.categories).map((k) => [k, 0]));
    this.stock = Object.fromEntries(cfg.boxes.map((b) => [b.id, b.stock]));
    this.packages = [];   // {id, box, arriveDay, arriveTick, arrived, opened, items:[ids]}
    this.items = [];      // {id, cat, name, stars, base, day, status: 'owned'|'listed'|'sold', ask, soldFor}
    this.nextId = 1; this.log = []; this.stats = { spent: 0, dealer: 0, market: 0, boxes: 0 };
  }
  toJSON() { return { ...this, cfg: undefined, r: this.r.state() }; }
  static fromJSON(o, cfg = BOX_CONFIG) { const b = new BoxShop(0, cfg); Object.assign(b, structuredClone({ ...o, r: undefined })); b.r = new Rng(o.r); return b; }

  price(boxId) { return this.box(boxId).price; }
  box(id) { return this.cfg.boxes.find((b) => b.id === id); }
  value(item) { return item.base * Math.exp(this.hype[item.cat]); }
  dealerOffer(item) { return Math.round(this.value(item) * this.cfg.dealerRate * 100) / 100; }

  // ---- clock hooks (call alongside the market)
  startDay(day) {
    const H = this.cfg.hype, out = [];
    for (const k of Object.keys(this.hype)) {
      this.hype[k] = this.hype[k] * H.persistence + this.r.normal() * H.noise;
      if (this.r.chance(H.trendChance)) {
        const up = this.r.chance(0.55), size = this.r.range(...H.trendSize) * (up ? 1 : -1);
        this.hype[k] += size;
        out.push(this.note(day, 0, up ? `${this.cfg.categories[k].label} are trending — collectors are paying up` : `${this.cfg.categories[k].label} cool off as collectors move on`, 'trend'));
      }
    }
    for (const p of this.packages) if (!p.arrived && p.arriveDay <= day && p.arriveTick === 0) { p.arrived = true; out.push(this.note(day, 0, `${this.box(p.box).emoji} ${this.box(p.box).name} delivered to your desk`, 'delivery', p.id)); }
    return out;
  }
  tick(day, tick) {
    const C = this.cfg, out = [];
    for (const p of this.packages) if (!p.arrived && (p.arriveDay < day || (p.arriveDay === day && tick >= p.arriveTick))) { p.arrived = true; out.push(this.note(day, tick, `${this.box(p.box).emoji} ${this.box(p.box).name} just arrived!`, 'delivery', p.id)); }
    for (const b of C.boxes) if (this.stock[b.id] < b.stock && this.r.chance(C.restockChancePerTick)) {
      this.stock[b.id] = Math.min(b.stock, this.stock[b.id] + this.r.int(...b.restock));
      out.push(this.note(day, tick, `🔥 ${b.name}es restocked — ${this.stock[b.id]} left`, 'restock'));
    }
    let income = 0;
    for (const it of this.items) if (it.status === 'listed') {
      const p = Math.min(0.5, C.listSellChancePerTick * Math.exp(-C.priceSensitivity * (it.ask / this.value(it) - 1)));
      if (this.r.chance(p)) {
        const net = Math.round(it.ask * (1 - C.marketFee) * 100) / 100;
        it.status = 'sold'; it.soldFor = net; it.soldHow = 'market'; income += net; this.stats.market += net;
        out.push(this.note(day, tick, `💸 Sold ${it.name} for $${net.toFixed(2)} (after fee)`, 'sale', it.id));
      }
    }
    return { events: out, income };
  }

  // ---- player actions (return { ok, cost | income, ... })
  order(boxId, day, tick, sessionOpen, cash) {
    const b = this.box(boxId), price = this.price(boxId);
    if (!b || this.stock[boxId] <= 0) return { ok: false, why: 'Sold out' };
    if (cash < price) return { ok: false, why: 'Not enough cash' };
    this.stock[boxId]--;
    const [lo, hi] = this.cfg.deliveryTicks, at = tick + this.r.int(lo, hi);
    const sameDay = sessionOpen && at < 78;   // ticksPerDay; late orders roll to next pre-market
    const pkg = { id: this.nextId++, box: boxId, orderDay: day, arriveDay: sameDay ? day : day + 1, arriveTick: sameDay ? at : 0, arrived: false, opened: false, items: [] };
    this.packages.push(pkg); this.stats.spent += price; this.stats.boxes++;
    return { ok: true, cost: price, pkg };
  }
  open(pkgId, day) {
    const p = this.packages.find((x) => x.id === pkgId);
    if (!p || !p.arrived || p.opened) return null;
    const b = this.box(p.box), r = this.r, n = r.int(...b.items), got = [];
    for (let i = 0; i < n; i++) {
      let u = r.next(), stars = 0; while (stars < b.odds.length - 1 && u > b.odds[stars]) { u -= b.odds[stars]; stars++; }
      const cat = r.pick(b.cats), N = NAMES[cat];
      const base = Math.round(tierValues(this.cfg, b)[stars] * logUni(r, this.cfg.tierSpread) * 100) / 100;
      const name = [RARE_TAGS[stars], r.pick(N.a), r.pick(N.b), `"${r.pick(N.c)}"`].filter(Boolean).join(' ');
      const it = { id: this.nextId++, cat, name, stars: stars + 1, base, day, status: 'owned', from: p.box };
      this.items.push(it); got.push(it);
    }
    p.opened = true; p.items = got.map((x) => x.id);
    return got;
  }
  sellDealer(itemId) {
    const it = this.items.find((x) => x.id === itemId);
    if (!it || it.status === 'sold') return { ok: false };
    const income = this.dealerOffer(it); it.status = 'sold'; it.soldFor = income; it.soldHow = 'dealer'; this.stats.dealer += income;
    return { ok: true, income };
  }
  list(itemId, ask) { const it = this.items.find((x) => x.id === itemId); if (!it || it.status === 'sold') return false; it.status = 'listed'; it.ask = Math.max(1, Math.round(ask * 100) / 100); return true; }
  unlist(itemId) { const it = this.items.find((x) => x.id === itemId); if (!it || it.status !== 'listed') return false; it.status = 'owned'; return true; }

  // rough player-facing hint for a listing (same math as tick)
  sellChancePerTick(item, ask = item.ask) { const C = this.cfg; return Math.min(0.5, C.listSellChancePerTick * Math.exp(-C.priceSensitivity * (ask / this.value(item) - 1))); }
  owned() { return this.items.filter((x) => x.status !== 'sold'); }
  collectionValue() { return this.owned().reduce((s, x) => s + this.value(x), 0); }
  note(day, tick, text, type, ref) { const e = { day, tick, text, type, ref }; this.log.push(e); if (this.log.length > 200) this.log.shift(); return e; }
}
