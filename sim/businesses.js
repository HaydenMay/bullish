// First business v1 (Hayden-approved scope, Dot + Project ChatGPT + Claude consensus):
//   - one business type, bought with cash only in the after-hours shop, optional
//   - owned permanently; each repeat unit costs more (geometric), every unit pays the same fixed net amount
//   - a unit bought after close N first pays at close N+1; each close pays at most once; nothing accrues offline
//   - read-only starter office eligibility: guaranteed income strictly > rent AND cash >= move-in (no moving yet)
// Every number below is a PROVISIONAL TUNING VALUE, not an approved balance decision.

export const BUSINESS_CONFIG = {
  types: [
    {
      id: 'vending', name: 'Vending machine', emoji: '🥤',
      basePrice: 500,        // TUNING: first unit's price
      payoutPerDay: 10,      // TUNING: fixed net payout per unit per completed close
      priceGrowth: 1.2,      // TUNING: each extra unit of this type costs ×1.2 the previous one
    },
  ],
  starterOffice: {
    name: 'Starter office',
    rentPerDay: 35,          // TUNING: placeholder daily rent used only for the eligibility check
    moveIn: 2000,            // TUNING: placeholder move-in cost
  },
  softTargets: { firstBusinessDay: [7, 10], firstOfficeDay: [20, 30] },   // soft pacing guides only, never gates
};

const round2 = (x) => Math.round(x * 100) / 100;

export class Businesses {
  constructor(cfg = BUSINESS_CONFIG) {
    this.cfg = cfg;
    this.units = [];          // { type, boughtDay, price } — permanent
    this.lastPaidDay = null;  // the last close that already paid (guards against double payment)
    this.totalPaid = 0;
    this.spent = 0;
  }
  toJSON() { return { units: this.units, lastPaidDay: this.lastPaidDay, totalPaid: this.totalPaid, spent: this.spent }; }
  static fromJSON(o, cfg = BUSINESS_CONFIG) { const b = new Businesses(cfg); if (o) Object.assign(b, { units: o.units || [], lastPaidDay: o.lastPaidDay ?? null, totalPaid: o.totalPaid || 0, spent: o.spent || 0 }); return b; }

  type(id) { return this.cfg.types.find((t) => t.id === id); }
  owned(id) { return this.units.filter((u) => u.type === id).length; }
  nextCost(id) { const t = this.type(id); return round2(t.basePrice * Math.pow(t.priceGrowth, this.owned(id))); }
  // guaranteed daily net income from everything owned (what the next close will pay for units already earning)
  dailyIncome() { return round2(this.units.reduce((s, u) => s + this.type(u.type).payoutPerDay, 0)); }

  // after hours of day `day` (i.e. after close `day`); cash is the only gate
  buy(id, day, cash) {
    const t = this.type(id); if (!t) return { ok: false, why: 'Unknown business' };
    const cost = this.nextCost(id);
    if (cash < cost) return { ok: false, why: 'Not enough cash', cost };
    this.units.push({ type: id, boughtDay: day, price: cost });
    this.spent = round2(this.spent + cost);
    return { ok: true, cost };
  }

  // call once at each completed closing bell with that day's number. Pays every unit bought after an
  // EARLIER close (boughtDay < day). Repeat calls for the same (or an earlier) day pay nothing.
  // Only one close is paid per call, so days the market never ran (app closed) never pay: no offline income.
  processClose(day) {
    if (this.lastPaidDay != null && day <= this.lastPaidDay) return 0;
    this.lastPaidDay = day;
    const pay = round2(this.units.filter((u) => u.boughtDay < day).reduce((s, u) => s + this.type(u.type).payoutPerDay, 0));
    this.totalPaid = round2(this.totalPaid + pay);
    return pay;
  }

  // read-only starter office eligibility (no moving, rent, staff or desks in v1)
  officeStatus(cash) {
    const O = this.cfg.starterOffice, income = this.dailyIncome();
    const incomeOk = income > O.rentPerDay, cashOk = cash >= O.moveIn;
    return { ...O, income, cash, incomeOk, cashOk, qualifies: incomeOk && cashOk, incomeShort: incomeOk ? 0 : round2(O.rentPerDay - income + 0.01), cashShort: cashOk ? 0 : round2(O.moveIn - cash) };
  }

  bookValue() { return this.spent; }   // shown in Worth at what you paid (no resale in v1)
}
