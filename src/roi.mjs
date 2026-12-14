import { plan } from "./plan.mjs";
export const options = [
  {
    capacity: 6,
    price: 1500,
    heat: 1.2,
    first: 1.8,
    minutes: 45,
    pre: 30,
    gap: 10,
    hold: 0,
  },
  {
    capacity: 12,
    price: 9000,
    heat: 2,
    first: 3,
    minutes: 45,
    pre: 30,
    gap: 10,
    hold: 0,
  },
];
export function settings(d) {
  const home = {
    capacity: d.capacity[0],
    heat: d.heat[0],
    first: +((d.power[0] * d.minutes[0]) / 60).toFixed(4),
    minutes: d.minutes[0],
    pre: d.preheatMin,
    gap: d.gap,
    hold: +((d.gapKW[0] * d.gap) / 60).toFixed(4),
  };
  return {
    base: d.qty[0] || 12,
    sessions: 1,
    weeks: 52,
    extra: 0,
    install: 0,
    upkeep: 0,
    solarCost: 0,
    solar: 0,
    share: 0,
    goal: 12,
    reserve: 1,
    opening: 0,
    spent: 0,
    bank: 0,
    pace: 24,
    ...d.roi,
    home: { ...home, ...d.roi?.home },
    oven: { ...options[0], ...d.roi?.oven },
  };
}
export function run(o, n) {
  const loads = Math.ceil(n / o.capacity),
    more = Math.max(0, loads - 1);
  return {
    loads,
    time: loads ? o.pre + loads * o.minutes + more * o.gap : 0,
    kwh: loads ? o.heat + o.first + more * ((o.again ?? o.first) + o.hold) : 0,
  };
}
export function closeMarket(d) {
  const r = settings(d);
  return {
    ...d,
    roi: { ...d.roi, bank: r.bank + d.sold[0] * r.reserve },
    sold: [0, 0, 0],
  };
}
export function estimate(d, r = settings(d)) {
  const { home, oven, base, sessions, weeks } = r;
  const old = run(home, base),
    same = run(oven, base);
  const capacity = (o) =>
    Math.max(0, Math.floor((old.time - o.pre + o.gap) / (o.minutes + o.gap))) *
    o.capacity;
  const spare = Math.max(0, capacity(oven) - capacity(home));
  const filled = Math.min(r.extra, capacity(home) - base);
  const extra = Math.min(spare, r.extra - filled);
  const actual = run(oven, base + filled + extra);
  const one = plan({ ...d, qty: [1, 0, 0], sold: [0, 0, 0] });
  const ratio = r.family ? 1200 / one.weights[0] : 1;
  const margin =
    d.price[0] - (one.food - one.perDollop) * ratio - one.perDollop - one.bags;
  const starter = (n) => Math.ceil(n * one.grams[2] * ratio);
  const build = starter(base + filled + extra) + d.reserve;
  const annual = sessions * weeks,
    cost = oven.price + r.install;
  const energy = (old.kwh - actual.kwh) * annual * d.rate;
  const net = extra * margin * annual + energy - r.upkeep;
  const solarUsed = Math.min((r.solar * r.share) / 100, actual.kwh * annual);
  const solarValue = solarUsed * d.rate;
  const months = (price, income) =>
    !price ? 0 : income > 0 ? (12 * price) / income : Infinity;
  const payback = months(cost, net);
  const balance = r.opening + r.bank + d.sold[0] * r.reserve - r.spent;
  const remaining = Math.max(0, cost - balance);
  const target = (cost * 12) / r.goal;
  let need = null;
  for (let i = 0; i <= Math.min(spare, 500 - (capacity(home) - base)); i++) {
    if (
      (i * margin +
        (old.kwh - run(oven, i ? capacity(home) + i : base).kwh) * d.rate) *
        annual -
        r.upkeep >=
      target
    ) {
      need = i;
      break;
    }
  }
  return {
    starter,
    build,
    filled,
    old,
    same,
    actual,
    extra,
    spare,
    capacity: capacity(oven),
    current: capacity(home),
    margin,
    annual,
    cost,
    energy,
    net,
    solarUsed,
    solarValue,
    payback,
    need,
    balance,
    remaining,
    hours: ((old.time - same.time) * annual) / 60,
    energyOnly: months(cost, (old.kwh - same.kwh) * annual * d.rate - r.upkeep),
    combined: months(cost + r.solarCost, net + solarValue),
    solarMonths: months(r.solarCost, solarValue),
    fundAnnual: r.pace * r.reserve * weeks,
    fundMonths: months(remaining, r.pace * r.reserve * weeks),
  };
}
