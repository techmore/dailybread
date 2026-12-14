import { weekly, kit, sum } from "./plan.mjs";
import { schedule } from "./trials.mjs";
export function batch(d, qty, day = 2, actual = false) {
  const orders = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  if (day < 2) orders[day] = qty;
  const config = actual
    ? d
    : { ...d, orders, qty: day === 2 ? qty : [0, 0, 0] };
  const b = weekly(config).find((x) => x.i === day);
  if (!b) return null;
  const timing = schedule(config, b, day);
  const cooling = Math.round(d.coolHours * 60);
  const start = [-1, 1, 4][day] * 1440 + d.ovenAt * 60;
  const loads = b.loads.map((l) => {
    const at = start + l.start - d.start * 60;
    const out = at + d.minutes[l.i];
    return { ...l, at, out, ready: out + cooling };
  });
  const gear = kit([b]);
  let left = 0,
    loaves = 0,
    packs = 0,
    racks = 0;
  for (let i = 0; i < loads.length; i++) {
    const l = loads[i];
    while (left < i && loads[left].ready <= l.out) {
      const prior = loads[left++];
      if (prior.i === 2) packs -= prior.count;
      else loaves -= prior.count;
    }
    if (l.i === 2) packs += l.count;
    else loaves += l.count;
    l.racks = Math.ceil(loaves / 4) + Math.ceil((packs * d.packSize) / 12);
    racks = Math.max(racks, l.racks);
  }
  const baking = sum(loads.map((l) => l.out - l.at)),
    gaps = d.gap * (loads.length - 1);
  return {
    ...b,
    ...timing,
    loads,
    gear,
    racks,
    baking,
    gaps,
    cooling,
    elapsed: d.preheatMin + baking + gaps + cooling,
    pre: start - d.preheatMin,
  };
}
