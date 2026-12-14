import { plan, sum } from "./plan.mjs";
import { schedule } from "./trials.mjs";
import { phaseDefaults, loadQty } from "./phase2.mjs";

export function fitPlan(d, trays) {
  const count = sum(trays);
  const config = {
    ...d,
    oven: 0,
    capacity: [count, d.capacity[1]],
    qty: [count, 0, 0],
    sold: [0, 0, 0],
  };
  const test = plan(config);
  const timing = schedule(config, test, 3);
  const weekend = d.qty.map((n, i) => n + d.orders[2][i]);
  const next = plan({ ...d, qty: weekend });
  const seed = Math.ceil((test.grams[2] + Math.max(next.seed, d.reserve)) / 11);
  return {
    test,
    timing,
    seed,
    next,
    count,
    runs: Math.ceil(weekend[0] / count),
  };
}

export function applyFit(d, trays) {
  const c = { ...phaseDefaults, ...d.rackPlan, ...d.loadPlan };
  return {
    ...d,
    capacity: [sum(trays), d.capacity[1]],
    loadPlan: {
      ...c,
      byLoad: false,
      qty: loadQty(c),
      trays,
      trayWeight: sum(d.recipe),
    },
  };
}
