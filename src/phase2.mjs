import { plan, sum } from "./plan.mjs";
export const market = [12, 8, 4];
export const gearList = [
  [
    "VEVOR 20-tier cart",
    150,
    "https://www.vevor.com/bakery-racks-c_12290/vevor-bun-pan-rack-20-tier-commercial-bakery-racks-with-brake-wheels-aluminum-racking-trolley-storage-for-half-full-sheet-speed-rack-for-kitchen-home-bread-baking-equipment-26-l-x-20-4-w-x-70-h-p_010128853210",
  ],
  [
    "18 × 26 carrier pans",
    6.49,
    "https://www.webstaurantstore.com/choice-full-size-18-x-26-19-gauge-wire-in-rim-aluminum-bun-pan-sheet-pan/407BUNFULL.html",
  ],
  [
    "Full-size cooling grids",
    18.49,
    "https://www.webstaurantstore.com/bakers-lane-16-716-x-24-12-stainless-steel-footed-wire-cooling-rack-for-full-size-sheet-pan/176CRKFULLSS.html",
  ],
  [
    "13 × 18 roll sheets",
    5.49,
    "https://www.webstaurantstore.com/choice-half-size-13-x-18-19-gauge-wire-in-rim-aluminum-bun-sheet-pan/407BUNHALF.html",
  ],
  [
    "Large loaf pans",
    22.99,
    "https://www.usapan.com/loaf-pan-1-1/4-lb-vol-1145lf",
  ],
  ["Small loaf pans", 21.99, "https://www.usapan.com/loaf-pan-1-lb-vol-1140lf"],
  [
    "18 qt dough tubs",
    23.49,
    "https://www.webstaurantstore.com/cambro-18sfscw135-camsquare-18-qt-clear-food-storage-container-with-winter-rose-graduations/21418SFSCW.html",
  ],
  [
    "8 qt starter tubs",
    11.99,
    "https://www.webstaurantstore.com/cambro-camsquares-classic-8-qt-clear-square-polycarbonate-food-storage-container-8sfscw135/9998SFSCW.html",
  ],
];
export const phaseDefaults = {
  shelves: 2,
  large: 3,
  small: 4,
  packs: 2,
  counts: [2, 1, 1],
  byLoad: true,
  split: true,
  sat: 6,
  cool: 1.5,
  stride: 2,
  prices: gearList.map((v) => v[1]),
  owned: gearList.map(() => 0),
};
export function simulate(d, q, c) {
  const p = plan({ ...d, qty: q, sold: [0, 0, 0], oven: 0 });
  const cap = [c.large, c.small, c.packs].map((n) => n * c.shelves);
  if (c.trays) cap[0] = sum(c.trays);
  const runs = q.map((n, i) => Math.ceil(n / cap[i]));
  const days = [],
    loads = [];
  for (const day of c.split ? [[0, 1], [2]] : [[0, 1, 2]]) {
    const qty = q.map((v, i) => (day.includes(i) ? v : 0));
    if (!sum(qty)) continue;
    const saturday = day[0] === 2;
    const first = saturday ? 1440 + c.sat * 60 : d.ovenAt * 60;
    const list = [];
    for (const i of day)
      for (let n = q[i]; n > 0; n -= cap[i]) {
        const at = list.length ? list.at(-1).out + d.gap : first;
        const count = Math.min(n, cap[i]),
          out = at + d.minutes[i];
        const l = {
          at,
          out,
          ready: out + Math.round(60 * (i === 2 ? c.cool : d.coolHours)),
          i,
          count,
        };
        list.push(l);
        loads.push(l);
      }
    const mass = sum(qty.map((n, i) => n * p.weights[i]));
    days.push({
      qty,
      first,
      pre: first - d.preheatMin,
      last: list.at(-1).out,
      ready: Math.max(...list.map((l) => l.ready)),
      mass,
      starter: p.parts(mass)[2],
      list,
    });
  }
  // Reserve all shaped pieces for a session at preheat. Rack space is released on loading.
  const sheetCount = (n) =>
    c.trays && n ? (n > Math.max(...c.trays) ? 2 : 1) : 0;
  const largeSheets = loads
    .filter((l) => l.i === 0)
    .reduce((n, l) => n + sheetCount(l.count), 0);
  const events = [];
  days.forEach(({ qty, pre, list }) => {
    events.push([
      pre,
      (c.trays ? 0 : qty[0]) + qty[1],
      qty[2],
      0,
      0,
      qty[0] ? largeSheets : 0,
    ]);
    list.forEach((l) => {
      const a = l.i === 2 ? 0 : l.count,
        b = l.i === 2 ? l.count : 0;
      events.push(
        [
          l.at,
          c.trays && !l.i ? 0 : -a,
          -b,
          0,
          0,
          l.i === 0 ? -sheetCount(a) : 0,
        ],
        [l.out, 0, 0, a, b],
        [l.ready, 0, 0, -a, -b],
      );
    });
  });
  const peak = { proof: 0, cooling: 0, both: 0, carriers: 0 };
  const space = [0, 0, 0, 0, 0];
  const timeline = [];
  const levels = Math.floor(20 / c.stride);
  for (const [t, ...delta] of events.sort((a, b) => a[0] - b[0])) {
    delta.forEach((v, i) => (space[i] += v));
    const carriers = Math.ceil(space[0] / 4),
      proof = carriers + space[4] + Math.ceil(space[1] / c.packs);
    const cooling =
      Math.ceil(space[2] / 4) + Math.ceil((space[3] * d.packSize) / 12);
    for (const [k, v] of Object.entries({
      proof,
      cooling,
      both: proof + cooling,
      carriers: carriers + cooling,
    }))
      peak[k] = Math.max(peak[k], v);
    timeline.push({ t, proof, cooling });
  }
  const qty = [
    Math.ceil(peak.both / levels),
    peak.carriers,
    peak.cooling,
    Math.ceil(q[2] / c.packs) + largeSheets,
    c.trays ? 0 : q[0],
    q[1],
    Math.ceil(p.total / 6000),
    Math.ceil((Math.ceil(p.grams[2] / 10) * 11) / 2000),
  ];
  const buy = qty.map((n, i) => Math.max(0, n - c.owned[i]));
  const costs = buy.map((n, i) => n * c.prices[i]);
  const baking = sum(runs.map((r, i) => r * d.minutes[i])),
    gaps = (loads.length - days.length) * d.gap;
  const kwh =
    d.heat[0] * days.length + (baking * d.power[0] + gaps * d.gapKW[0]) / 60;
  return {
    p,
    cap,
    runs,
    days,
    loads,
    levels,
    peak,
    qty,
    buy,
    costs,
    baking,
    gaps,
    kwh,
    direct: p.food + p.bags + kwh * d.rate,
    timeline,
    ready: Math.max(0, ...days.map((x) => x.ready)),
    conflict: days.length > 1 && days[0].last > days[1].pre,
  };
}

export function loadQty(c) {
  return c.byLoad
    ? [c.large, c.small, c.packs].map(
        (n, i) =>
          c.counts[i] * (i === 0 && c.trays ? sum(c.trays) : n * c.shelves),
      )
    : c.qty;
}

export function sizeTrial(d, q, c, weight) {
  const ratio = weight / sum(d.recipe);
  const trial = simulate(
    {
      ...d,
      recipe: d.recipe.map((x) => x * ratio),
      brushG: d.brushG * ratio,
      oilML: d.oilML * ratio,
    },
    q,
    c,
  );
  const { p } = trial;
  return {
    unit:
      p.unit[0] +
      (p.total ? ((trial.kwh * d.rate - p.power) * weight) / p.total : 0),
    direct: trial.direct,
  };
}
