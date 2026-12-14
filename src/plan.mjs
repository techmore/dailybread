export const defaults = {
  qty: [6, 4, 3],
  sold: [0, 0, 0],
  price: [15, 9, 6],
  small: 600,
  roll: 85,
  recipe: [500, 340, 100, 57, 40, 11],
  costs: [2.08, 0, 0, 10, 12, 2.26],
  bag: [0.25, 0.2, 0.18],
  rate: 0.17,
  oven: 0,
  capacity: [6, 1],
  packs: [3, 1],
  power: [1.8, 0.85],
  heat: [0.8, 0.25],
  minutes: [45, 35, 22],
  gap: 10,
  start: 15,
  bulk: 4,
  proof: 2,
  ripe: 9,
  labor: 3,
  wage: 22,
  reserve: 30,
  pickup: 9,
  cooled: [0, 0, 0],
  notes: "",
  checks: {},
};
export const names = ["Large loaf", "Small loaf", "Dinner rolls"];
export const ingredients = [
  "Bread flour",
  "Water",
  "Ripe starter",
  "Unsalted butter",
  "Honey",
  "Salt",
];
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export function plan(d) {
  const [f, w, s, b, h, t] = d.recipe,
    large = sum(d.recipe),
    weights = [large, d.small, d.roll * 4];
  const parts = (g) => d.recipe.map((x) => (x * g) / large);
  const cost = (g) =>
    sum(parts(g).map((x, i) => (x * d.costs[i]) / 1000)) +
    (parts(g)[2] * (d.costs[0] + d.costs[1])) / 2000;
  const total = sum(weights.map((x, i) => x * d.qty[i])),
    grams = parts(total);
  const loads = [];
  d.qty.forEach((q, i) => {
    const size = (i === 2 ? d.packs : d.capacity)[d.oven];
    for (let n = q; n > 0; n -= size) {
      const count = Math.min(n, size),
        prev = loads.at(-1),
        start = prev ? prev.end + d.gap : d.start * 60;
      const end = start + d.minutes[i],
        shape = start - d.proof * 60 - 20,
        mix = shape - d.bulk * 60 - 20;
      loads.push({
        i,
        count,
        start,
        end,
        mix,
        shape,
        mass: count * weights[i],
        grams: parts(count * weights[i]),
      });
    }
  });
  const ovens = d.power.map((kw, j) => {
    const runs = d.qty.map((q, i) =>
      Math.ceil(q / (i === 2 ? d.packs : d.capacity)[j]),
    );
    const minutes = sum(runs.map((n, i) => n * d.minutes[i]));
    const kwh = total ? d.heat[j] + (kw * minutes) / 60 : 0;
    return {
      runs: sum(runs),
      minutes: minutes + Math.max(0, sum(runs) - 1) * d.gap,
      kwh,
      power: kwh * d.rate,
    };
  });
  const power = ovens[d.oven].power,
    food = cost(total),
    bags = sum(d.qty.map((q, i) => q * d.bag[i]));
  const revenue = (arr) => sum(arr.map((q, i) => q * d.price[i]));
  const gross = revenue(d.qty),
    sales = revenue(d.sold),
    labor = total ? d.labor * d.wage : 0;
  const direct = food + bags + power;
  const unit = weights.map(
    (g, i) => cost(g) + d.bag[i] + (total ? (power * g) / total : 0),
  );
  const seed = total ? Math.ceil((grams[2] + d.reserve) / 11) : 0;
  return {
    weights,
    grams,
    parts,
    total,
    loads,
    ovens,
    food,
    bags,
    power,
    gross,
    sales,
    labor,
    direct,
    unit,
    seed,
    hydration: (100 * (w + s / 2)) / (f + s / 2),
    salt: (100 * t) / (f + s / 2),
  };
}
