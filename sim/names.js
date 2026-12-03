// Fictional company names and tickers. Never real companies.
const A = ['Zap', 'Fizz', 'Bolt', 'Krank', 'Nimbus', 'Ember', 'Quill', 'Vanta', 'Orbi', 'Pluto', 'Mango', 'Copper', 'Atlas', 'Juniper', 'Rocket', 'Pixel',
  'Harbor', 'Sprout', 'Granite', 'Lumen', 'Tidal', 'Maple', 'Nova', 'Echo', 'Kettle', 'Brisk', 'Cobalt', 'Velvet', 'Sable', 'Bramble', 'Wren', 'Dune'];
const B = {
  Tech: ['Labs', 'Systems', 'Logic', 'Networks', 'Robotics', 'Cloud', 'Devices', 'Software'],
  Food: ['Foods', 'Farms', 'Kitchens', 'Snacks', 'Brewing', 'Grocers', 'Bakery', 'Beverages'],
  Energy: ['Power', 'Energy', 'Solar', 'Oil & Gas', 'Grid', 'Fuels', 'Wind', 'Battery'],
  Health: ['Health', 'Bio', 'Pharma', 'Clinics', 'Medical', 'Genetics', 'Care', 'Therapeutics'],
  Retail: ['Outfitters', 'Goods', 'Mart', 'Supply', 'Stores', 'Wear', 'Home', 'Market'],
};

export function makeName(rng, sector, used) {
  for (let i = 0; i < 200; i++) {
    const a = rng.pick(A), b = rng.pick(B[sector] || ['Co']);
    const name = `${a} ${b}`;
    let ticker = (a.slice(0, 3) + b[0]).toUpperCase().replace(/[^A-Z]/g, '');
    if (rng.chance(0.4)) ticker = a.slice(0, 4).toUpperCase();
    if (!used.has(name) && !used.has(ticker)) { used.add(name); used.add(ticker); return { name, ticker }; }
  }
  const t = 'X' + rng.int(100, 999); used.add(t); return { name: `Company ${t}`, ticker: t };
}
