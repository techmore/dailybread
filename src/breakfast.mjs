import { items } from "./materials.mjs";
export const breakfastDefaults = {
  count: 12,
  size: 100,
  mixed: false,
  night: true,
  patty: 75,
  sausage: 12.47,
  egg: 0.3,
  cheese: 0.2,
  spk: 0.05,
  wrap: 0.1,
  coffee: 0.5,
  griddle: 0.05,
  price: 7,
  deal: 15,
  perSheet: 6,
  shelves: 2,
  heat: 0.8,
  bake: 0.6,
};
export function breakfast(d, b) {
  const n = b.mixed ? 12 : b.count;
  const mass = b.mixed ? 1200 : n * b.size;
  // Allocate rounding differences to the largest fractional remainders.
  const exact = [584, 393, 115, 30, 13, 65].map((g) => (g * mass) / 1200);
  const grams = exact.map(Math.floor);
  const order = exact
    .map((g, i) => [i, g - grams[i]])
    .sort((a, b) => b[1] - a[1]);
  const missing = mass - grams.reduce((a, v) => a + v, 0);
  for (let i = 0; i < missing; i++) grams[order[i][0]]++;
  const [f, w, s, h, t, butter] = grams;
  const rates = items.map((item, i) => d.packsUSD[i] / item[2] / item[3]);
  const ingredients =
    (f + s / 2) * rates[0] +
    ((w + s / 2) * d.waterUSD) / 1000 +
    h * rates[1] +
    t * rates[2] +
    butter * rates[3];
  const sheets = Math.ceil(n / b.perSheet),
    loads = Math.ceil(sheets / b.shelves);
  const oven = (b.heat + b.bake * loads) * d.rate;
  const bread = (ingredients + oven) / n;
  const pack = 3.5 * 453.59237;
  const meat = (b.sausage * b.patty) / pack;
  const sandwich =
    bread + meat + b.egg + b.cheese + 5 * rates[3] + b.spk + b.wrap + b.griddle;
  const pair = 2 * sandwich + b.coffee;
  return {
    n,
    mass,
    grams,
    sheets,
    loads,
    ingredients,
    oven,
    bread,
    meat,
    sandwich,
    pair,
    pairs: Math.floor(n / 2),
    packs: Math.ceil((n * b.patty) / pack),
    yield: Math.floor(pack / b.patty),
  };
}
