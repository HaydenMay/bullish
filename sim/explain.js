// Public "why it moved" layer: turns the internal cause log into plain words without leaking hidden
// state. The hidden value pull and random noise are never named; they read as "no clear news".

const PUBLIC = {
  market: (up) => (up ? 'the whole market rose' : 'the whole market fell'),
  sector: (up, c) => (up ? `${c.sector} stocks moved up together` : `${c.sector} stocks fell together`),
  sentiment: (up) => (up ? 'traders got excited (hype)' : 'the hype faded'),
  momentum: (up) => (up ? 'buyers chased the trend' : 'sellers chased it down'),
  overnight: (up) => (up ? 'it opened above yesterday\'s close' : 'it opened below yesterday\'s close'),
};

export function explainMove(dayRec, company, eventsById) {
  const rec = dayRec.companies.find((x) => x.id === company.id);
  if (!rec) return null;
  const up = rec.ret >= 0;
  const reasons = [];
  for (const id of rec.events || []) { const e = eventsById[id]; if (e && e.headline) reasons.push(e.headline); }
  const parts = Object.entries(rec.cause)
    .filter(([k, v]) => PUBLIC[k] && Math.sign(v) === Math.sign(rec.ret) && Math.abs(v) > Math.abs(rec.ret) * 0.25 && Math.abs(v) > 0.004)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 2)
    .map(([k]) => PUBLIC[k](up, company));
  reasons.push(...parts);
  if (!reasons.length) reasons.push('no clear news; just ordinary buying and selling');
  return { id: company.id, ticker: company.ticker, ret: rec.ret, reasons };
}

export function explainDay(dayRec, market, { top = 3, include = [] } = {}) {
  const byId = Object.fromEntries(dayRec.events.map((e) => [e.id, e]));
  const listedRecs = dayRec.companies.filter((x) => x.listed !== false || include.includes(x.id));
  const movers = [...listedRecs].sort((a, b) => Math.abs(b.ret) - Math.abs(a.ret)).slice(0, top).map((x) => x.id);
  const ids = [...new Set([...include, ...movers])];
  return ids.map((id) => explainMove(dayRec, market.company(id), byId)).filter(Boolean);
}
