import { items } from "./materials.mjs";
import { trialDefaults, weekDefaults, schedule } from "./trials.mjs";
export const defaults = {
  ...trialDefaults,
  ...weekDefaults,
  qty: [12, 8, 4],
  sold: [0, 0, 0],
  price: [12, 8, 10],
  menuRevision: 2,
  small: 600,
  roll: 75,
  packSize: 8,
  recipe: [500, 340, 100, 57, 40, 11],
  packsUSD: [32.64, 16.56, 2.15, 10.2, 17.01, 21.33],
  waterUSD: 0,
  oilML: 3,
  brushG: 2,
  middle: true,
  dollopG: 7,
  bag: [0.25, 0.2, 0.18],
  rate: 0.225,
  rateVersion: 1,
  oven: 0,
  capacity: [6, 1],
  smallCapacity: [8, 1],
  packs: [4, 1],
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
  "Kirkland salted butter",
  "Honey",
  "Added salt",
];
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export function plan(d) {
  const [f, w, s, b, h, t] = d.recipe,
    large = sum(d.recipe),
    weights = [large, d.small, d.roll * d.packSize];
  const parts = (g) => d.recipe.map((x) => (x * g) / large);

  const [flour, honey, salt, butter, serve, oil] = d.packsUSD.map(
    (v, i) => v / (items[i][2] * items[i][3]),
  );
  const rates = [flour, d.waterUSD / 1000, 0, butter, honey, salt];
  const passes = d.middle ? 3 : 2;
  const finish = (d.brushG * passes * butter + d.oilML * oil) / large;
  const perDollop = d.dollopG * serve;
  const cost = (g) =>
    sum(parts(g).map((x, i) => x * rates[i])) +
    (parts(g)[2] * (rates[0] + rates[1])) / 2 +
    g * finish;
  const total = sum(weights.map((x, i) => x * d.qty[i])),
    grams = parts(total);
  const loads = [];
  d.qty.forEach((q, i) => {
    const size = (i === 2 ? d.packs : i === 1 ? d.smallCapacity : d.capacity)[
      d.oven
    ];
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
        brush: (count * weights[i] * d.brushG) / large,
        oil: (count * weights[i] * d.oilML) / large,
        mass: count * weights[i],
        grams: parts(count * weights[i]),
      });
    }
  });
  const ovens = d.power.map((kw, j) => {
    const runs = d.qty.map((q, i) =>
      Math.ceil(
        q / (i === 2 ? d.packs : i === 1 ? d.smallCapacity : d.capacity)[j],
      ),
    );
    const minutes = sum(runs.map((n, i) => n * d.minutes[i]));
    const kwh = total
      ? d.heat[j] +
        (kw * minutes + d.gapKW[j] * d.gap * Math.max(0, sum(runs) - 1)) / 60
      : 0;
    return {
      runs: sum(runs),
      minutes: minutes + Math.max(0, sum(runs) - 1) * d.gap,
      kwh,
      power: kwh * d.rate,
    };
  });
  const power = ovens[d.oven].power,
    food = cost(total) + sum(d.qty) * perDollop,
    bags = sum(d.qty.map((q, i) => q * d.bag[i]));
  const revenue = (arr) => sum(arr.map((q, i) => q * d.price[i]));
  const gross = revenue(d.qty),
    sales = revenue(d.sold),
    labor = total ? d.labor * d.wage : 0;
  const direct = food + bags + power;
  const unit = weights.map(
    (g, i) =>
      cost(g) + perDollop + d.bag[i] + (total ? (power * g) / total : 0),
  );
  const seed = total ? Math.ceil((grams[2] + d.reserve) / 11) : 0;
  return {
    brush: (total * passes * d.brushG) / large,
    oil: (total * d.oilML) / large,
    serving: sum(d.qty) * d.dollopG,
    perDollop,
    packSize: d.packSize,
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
export function weekly(d) {
  const qty = [...d.orders, d.qty];
  const batches = [qty[0], qty[1], qty[2].map((n, i) => n + qty[3][i])]
    .map((q, i) => {
      const p = plan({ ...d, qty: q, sold: [0, 0, 0] });
      return sum(q) ? { ...p, i, q } : null;
    })
    .filter(Boolean);
  // Find the smallest whole-gram builds covering the next feed in a repeating week.
  for (let pass = 0; pass < 20; pass++) {
    let changed = false;
    batches.forEach((b, i) => {
      const next = batches[(i + 1) % batches.length].seed;
      const seed = Math.ceil((b.grams[2] + Math.max(d.reserve, next)) / 11);
      if (seed > b.seed) {
        b.seed = seed;
        changed = true;
      }
    });
    if (!changed) break;
  }
  return batches;
}
export function salesModel(d, batches = weekly(d)) {
  const total = (k) => sum(batches.map((b) => b[k]));
  const units = sum(batches.map((b) => sum(b.q)));
  const runs = sum(batches.map((b) => b.loads.length));
  const hours =
    batches.length * d.labor +
    sum([...d.orders, d.qty].map((q) => (sum(q) ? d.pickupMinutes / 60 : 0))) +
    (sum(batches.map((b) => Math.max(0, b.loads.length - 1))) * d.extraMin) /
      60;
  const revenue = (total("gross") * d.sell) / 100;
  const factor = d.sessions / 12;
  return { units, runs, hours, revenue, monthly: revenue * factor };
}
export function targets(d) {
  return [1, 2, 3].map((count) => {
    const n = Math.max(
      1,
      Math.ceil(
        (d.goal * 12) / ((count * d.price[0] * d.sessions * d.sell) / 100),
      ),
    );
    if (n <= 200) {
      const day = [n, 0, 0],
        empty = [0, 0, 0];
      const x = {
        ...d,
        qty: day,
        orders: [count >= 2 ? day : empty, count >= 3 ? day : empty, empty],
      };
      const batches = weekly(x),
        v = salesModel(x, batches);
      if (v.monthly >= d.goal)
        return {
          ...v,
          n,
          count,
          batch: batches.at(-1),
          issues: batches.flatMap((b) => schedule(x, b, b.i).flags),
          orders: x.orders,
          qty: x.qty,
        };
    }
    return { count };
  });
}
export function kit(batches) {
  const peak = (fn) => Math.max(0, ...batches.map(fn));
  return {
    tubs: peak((b) => Math.ceil(b.total / 6000)),
    starter: peak((b) => Math.ceil((b.seed * 11) / 2000)),
    large: peak((b) => b.q[0]),
    small: peak((b) => b.q[1]),
    sheets: peak((b) => Math.ceil((b.q[2] * b.packSize) / 16)),
    racks: peak(
      (b) =>
        Math.ceil((b.q[0] + b.q[1]) / 4) +
        Math.ceil((b.q[2] * b.packSize) / 12),
    ),
  };
}

// Migrate only the previous defaults. Prices already used in sales stay locked until reset.
export function refreshPrices(state) {
  if (state.menuRevision >= 2) return state;
  const old = [15, 9];
  const locked = old.some(
    (price, i) => state.price[i] === price && state.sold[i] > 0,
  );
  return {
    ...state,
    menuRevision: locked ? 1 : 2,
    price: state.price.map((price, i) =>
      price === old[i] && !state.sold[i] ? defaults.price[i] : price,
    ),
  };
}

// Preserve piece counts. A partial pack needs an explicit rounding decision.
export function eightPacks(d, roundUp = false) {
  if (d.packSize !== 4 || d.sold[2]) return d;
  const rows = [d.qty, ...d.orders, d.batchQty].filter(Boolean);
  if (!roundUp && rows.some((q) => q[2] % 2)) return d;
  const convert = (q) => [q[0], q[1], Math.ceil(q[2] / 2)];
  return {
    ...d,
    packSize: 8,
    roll: 75,
    price: [...d.price.slice(0, 2), 10],
    qty: convert(d.qty),
    orders: d.orders.map(convert),
    batchQty: d.batchQty && convert(d.batchQty),
    packs: [4, 1],
    cooled: [...d.cooled.slice(0, 2), 0],
    checks: {},
    weekSteps: {},
  };
}
