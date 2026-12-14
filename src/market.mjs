import { plan, sum, defaults } from "./plan.mjs";

export const family = [572, 389, 115, 65, 46, 13];
export const fourLoads = (d) => [
  2 * d.capacity[d.oven],
  d.smallCapacity[d.oven],
  d.packs[d.oven],
];
export function marketDefaults(d) {
  if (d.marketVersion || d.sold.some(Boolean) || d.packSize !== 8) return d;
  const original = d.recipe.join() === defaults.recipe.join();
  const prior =
    ["12,8,8", "12,8,4"].includes(d.qty.join()) &&
    d.oven === 0 &&
    d.capacity[0] === 6 &&
    d.smallCapacity[0] === 8 &&
    d.packs[0] === 4;
  return {
    ...d,
    marketVersion: 1,
    recipe: original ? family : d.recipe,
    qty: prior ? fourLoads(d) : d.qty,
  };
}
export function market(d) {
  const p = plan(d);
  const sessions = [
    [d.qty[0], d.qty[1], 0],
    [0, 0, d.qty[2]],
  ].map((qty, i) => {
    const first = i ? 1440 + (d.loadPlan?.sat ?? 6) * 60 : d.ovenAt * 60;
    const day = plan({ ...d, qty, sold: [0, 0, 0] });
    const loads = day.loads.map((l) => ({
      ...l,
      at: first + l.start - d.start * 60,
      out: first + l.end - d.start * 60,
    }));
    return {
      ...day,
      loads,
      first,
      pre: first - d.preheatMin,
      ready: loads.length
        ? loads.at(-1).out + 60 * (i ? (d.loadPlan?.cool ?? 1.5) : d.coolHours)
        : 0,
    };
  });
  const ovens = p.ovens.map((o, i) =>
    Object.fromEntries(
      Object.keys(o).map((k) => [k, sum(sessions.map((s) => s.ovens[i][k]))]),
    ),
  );
  const power = ovens[d.oven].power,
    direct = p.food + p.bags + power;
  const unit = p.weights.map((_, i) => sessions[i === 2 ? 1 : 0].unit[i]);
  return {
    ...p,
    sessions,
    ovens,
    unit,
    power,
    direct,
    contribution: p.gross - direct,
  };
}
