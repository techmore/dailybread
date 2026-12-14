import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults, plan, sum } from "./plan.mjs";
test("Saturday menu and staggered oven schedule", () => {
  const p = plan(defaults);
  assert.deepEqual(p.weights, [1048, 600, 600]);
  assert.equal(p.gross, 248);
  assert.equal(p.salt, 2);
  assert.equal(p.seed, 175);
  assert.deepEqual(
    p.loads.map((l) => l.start),
    [900, 955, 1010, 1055],
  );
  assert.equal(p.loads.at(-1).end, 1077);
  assert.equal(p.total, 19776);
  assert.equal(p.ovens[1].runs, 24);
});
test("split loads conserve dough and costs", () => {
  for (const qty of [
    [0, 0, 0],
    [6, 6, 0],
    [8, 4, 3],
    [2, 4, 7],
  ])
    for (const oven of [0, 1]) {
      const p = plan({ ...defaults, qty, oven });
      assert.equal(sum(p.loads.map((l) => l.mass)), p.total);
      assert.equal(p.loads.length, p.ovens[oven].runs);
      assert.ok(
        Math.abs(sum(p.unit.map((x, i) => x * qty[i])) - p.direct) < 1e-6,
      );
      assert.ok(Math.abs(sum(p.grams) - p.total) < 1e-6);
      if (p.total) assert.ok(p.seed * 11 >= p.grams[2] + defaults.reserve);
      else assert.equal(p.direct, 0);
    }
});
test("Costco cart and finishes", () => {
  const p = plan(defaults),
    two = plan({ ...defaults, middle: false });
  assert.equal(sum(defaults.packsUSD).toFixed(2), "99.89");
  assert.equal(p.serving, 168);
  assert.ok(
    Math.abs(p.food - two.food - ((p.brush / 3) * 10.2) / (4 * 453.59237)) <
      1e-8,
  );
  assert.equal(p.total, two.total);
  assert.equal(p.loads[0].brush, 12);
  assert.equal(p.loads[0].oil, 18);
});
import { targets, weekly, salesModel } from "./plan.mjs";
import {
  meter,
  parseCSV,
  conflict,
  cycle,
  household,
  schedule,
} from "./trials.mjs";
test("gross sales, capacity and time", () => {
  assert.equal(salesModel(defaults).monthly, 992);
  assert.deepEqual(
    targets(defaults).map((t) => t.n),
    [42, 21, 14],
  );
  const t = targets(defaults)[1];
  assert.equal(t.monthly, 2016);
  assert.ok(t.issues.some((s) => s.includes("cold-proof")));
  assert.equal(t.batch.seed, 210);
  assert.equal(t.batch.grams[2], 2100);
  assert.equal(cycle(24, 6, 45, 10).elapsed, 210);
  assert.equal(cycle(24, 8, 45, 10).elapsed, 155);
  assert.ok(conflict(360, 380, defaults));
  assert.ok(!conflict(960, 1000, defaults));
  assert.equal(household(defaults, plan(defaults), 0).slices, 23);
});
test("Friday shares one session with Saturday. Next seed is retained", () => {
  const d = {
    ...defaults,
    orders: [
      [1, 0, 0],
      [2, 1, 0],
      [1, 0, 0],
    ],
  };
  const batches = weekly(d);
  assert.equal(batches.length, 3);
  assert.deepEqual(batches[2].q, [13, 8, 4]);
  for (const [i, b] of batches.entries())
    assert.ok(b.seed * 11 - b.grams[2] >= batches[(i + 1) % 3].seed);
  assert.ok(
    schedule({ ...d, windows: [17, 17, 17, 9] }, batches[2], 2).flags.some(
      (f) => f.includes("too early"),
    ),
  );
});
test("Vue power integration", () => {
  const v = parseCSV(
    'Time,"Oven, kitchen"\n2026-12-14 16:00,3\n2026-12-14 16:01,2\n2026-12-14 16:02,1',
  );
  assert.deepEqual(meter(v, 1, 0, 1, 2), {
    heat: 0.05,
    energy: 0.05,
    minutes: 2,
  });
  assert.throws(() => meter(v, -1, 0, 1, 2));
  v.rows[2][0] = "2026-12-14 16:04";
  assert.throws(() => meter(v, 1, 0, 1, 2));
});
import { kit } from "./plan.mjs";
test("proofing kit sized for peak, not weekly total", () => {
  assert.deepEqual(kit(weekly(defaults)), {
    tubs: 4,
    starter: 2,
    large: 12,
    small: 8,
    sheets: 2,
    racks: 8,
  });
  const t = targets(defaults)[1];
  assert.equal(
    kit(weekly({ ...defaults, qty: t.qty, orders: t.orders })).large,
    21,
  );
});
import { batch } from "./batch.mjs";
test("batch timing, starter, rack overlap and tub sizing", () => {
  const six = batch(defaults, [6, 0, 0]);
  assert.equal(six.total, 6288);
  assert.equal(six.seed, 60);
  assert.equal(six.gear.tubs, 2);
  assert.equal(six.racks, 2);
  assert.equal(six.elapsed, 255);
  const big = batch(defaults, [17, 0, 0]);
  assert.deepEqual(
    big.loads.map((x) => x.count),
    [6, 6, 5],
  );
  assert.equal(big.baking, 135);
  assert.equal(big.elapsed, 365);
  assert.equal(big.ready - big.pre, big.elapsed);
  assert.equal(big.racks, 5);
  assert.equal(batch({ ...defaults, coolHours: 1 }, [17, 0, 0]).racks, 3);
  assert.equal(batch(defaults, [0, 0, 0]), null);
  assert.equal(batch(defaults, null, 2, true).total, 19776);
});
import { simulate, phaseDefaults, market } from "./phase2.mjs";
test("phase 2 Saturday rolls, seating and cost", () => {
  const m = simulate(defaults, market, phaseDefaults);
  assert.deepEqual(m.runs, [2, 1, 1]);
  assert.equal(m.p.total, 19776);
  assert.equal(m.p.gross, 248);
  assert.equal(m.baking, 147);
  assert.equal(m.ready, 1440 + 7 * 60 + 52);
  assert.deepEqual(m.peak, { proof: 5, cooling: 5, both: 6, carriers: 6 });
  assert.deepEqual(m.qty, [1, 6, 5, 2, 12, 8, 4, 2]);
  assert.equal(sum(m.costs).toFixed(2), "862.11");
  assert.equal(
    sum(simulate(defaults, market, { ...phaseDefaults, owned: m.qty }).costs),
    0,
  );
  assert.deepEqual(
    simulate(defaults, market, { ...phaseDefaults, small: 3 }).runs,
    [2, 2, 1],
  );
  assert.ok(simulate(defaults, [0, 0, 0], phaseDefaults).qty.every((v) => !v));
});
test("Friday-only peak allows reuse, tall spacing needs two carts", () => {
  const m = simulate(defaults, market, {
    ...phaseDefaults,
    split: false,
    stride: 3,
  });
  assert.equal(m.peak.both, 8);
  assert.equal(m.peak.proof, 7);
  assert.equal(m.qty[0], 2);
  assert.equal(m.ready, 1315);
  assert.equal(m.days[0].last, 1167);
  assert.equal(m.timeline.at(-1).cooling, 0);
});
import { materials } from "./materials.mjs";
import { loadQty } from "./phase2.mjs";
test("loads and retail units are independent", () => {
  assert.deepEqual(loadQty(phaseDefaults), [12, 8, 4]);
  assert.deepEqual(loadQty({ ...phaseDefaults, small: 3 }), [12, 6, 4]);
  const half = simulate(defaults, [12, 8, 2], phaseDefaults);
  assert.equal(half.p.gross, 228);
  assert.equal(half.runs[2], 1);
  assert.equal(half.p.weights[2], 600);
  const old = plan({
    ...defaults,
    qty: [6, 4, 3],
    price: [15, 9, 6],
    roll: 85,
    packSize: 4,
    packs: [3, 1],
  });
  assert.equal(old.total, 9708);
  assert.equal(old.gross, 144);
});
test("unit prices, fractional usage, inventory and whole-pack rounding", () => {
  const p = plan(defaults),
    r = materials(defaults, [p]);
  assert.equal(r.rows[0].price, 10.88);
  assert.equal(r.rows[0].used.toFixed(3), "1.907");
  assert.equal(r.rows[0].buy, 2);
  assert.equal(r.rows[1].amount.toFixed(1), "754.8");
  assert.equal(r.spend.toFixed(2), "89.01");
  assert.equal(
    materials({ ...defaults, stock: [0, 900] }, [p]).spend.toFixed(2),
    "72.45",
  );
  for (const d of [
    defaults,
    { ...defaults, waterUSD: 1.5, middle: false },
    { ...defaults, qty: [0, 0, 0] },
  ]) {
    const z = materials(d, weekly(d));
    assert.ok(
      Math.abs(sum(z.rows.map((a) => a.cost)) + z.waterCost - z.food) < 1e-7,
    );
  }
});

import { refreshPrices } from "./plan.mjs";
test("price update preserves sold units, custom prices and legacy roll packs", () => {
  const old = { ...defaults, menuRevision: 1, price: [15, 9, 6], packSize: 4 };
  assert.deepEqual(refreshPrices(old).price, [12, 8, 6]);
  const active = refreshPrices({
    ...old,
    price: [15, 8.5, 6],
    sold: [1, 0, 0],
  });
  assert.equal(plan(active).sales, 15);
  assert.deepEqual(
    refreshPrices({ ...active, sold: [0, 0, 0] }).price,
    [12, 8.5, 6],
  );
  assert.deepEqual(
    refreshPrices({ ...defaults, price: [15, 9, 10] }).price,
    [15, 9, 10],
  );
});
import { sizeTrial } from "./phase2.mjs";
test("larger portions scale costs without changing menu", () => {
  const t = sizeTrial(defaults, market, phaseDefaults, 1200);
  assert.ok(t.unit > 2.4 && t.unit < 2.6);
  assert.equal(defaults.recipe[0], 500);
});

import { fitPlan, applyFit } from "./fit.mjs";
test("Wednesday test reserves Friday starter and stays outside the market", () => {
  const f = fitPlan(defaults, [3, 3]);
  assert.equal(f.test.total, 6288);
  assert.equal(f.seed, 71);
  assert.equal(f.timing.steps.at(-1).a, 2 * 1440 + 990);
  assert.deepEqual(f.timing.flags, []);
  assert.equal(f.runs, 2);
});
test("Measured tray loads preserve orders and recalculate sheet purchases and cart space", () => {
  for (const [trays, runs, sheets] of [
    [[2, 2], 3, 6],
    [[3, 2], 3, 5],
    [[0, 3], 4, 4],
  ]) {
    const d = applyFit(defaults, trays),
      c = d.loadPlan;
    assert.deepEqual(loadQty(c), defaults.qty);
    assert.equal(d.capacity[0], sum(trays));
    const m = simulate(d, loadQty(c), c);
    assert.equal(m.runs[0], runs);
    assert.equal(m.qty[3], sheets + 2);
    assert.equal(m.qty[4], 0);
    assert.equal(m.peak.proof, sheets + 2);
    assert.deepEqual(loadQty({ ...c, byLoad: true }), [sum(trays) * 2, 8, 4]);
  }
});

import { eightPacks } from "./plan.mjs";
test("Eight-pack migration preserves buns and locked sales", () => {
  const old = { ...defaults, packSize: 4, qty: [12, 8, 4], price: [12, 8, 6] };
  assert.deepEqual(eightPacks(old).qty, [12, 8, 2]);
  assert.equal(eightPacks(old).packSize, 8);
  const active = { ...old, sold: [0, 0, 1] };
  assert.equal(eightPacks(active, true), active);
  const partial = { ...old, qty: [12, 8, 3] };
  assert.equal(eightPacks(partial), partial);
  assert.equal(eightPacks(partial, true).qty[2], 2);
});

import { estimate, settings, closeMarket, options, run } from "./roi.mjs";
test("oven comparison charges one preheat, reuses retained heat, and caps sales", () => {
  const r = settings(defaults);
  r.home.capacity = 4;
  r.extra = 20;
  const m = estimate(defaults, r);
  assert.equal(m.old.time, 185);
  assert.equal(m.same.time, 130);
  assert.equal(m.extra, 6);
  assert.equal(m.hours, (55 * 52) / 60);
  assert.ok(Math.abs(m.old.kwh - 4.85) < 1e-6);
  assert.equal(run({ ...options[0], again: 1, hold: 0.1 }, 12).kwh, 4.1);
  assert.equal(estimate(defaults, { ...r, base: 10, extra: 2 }).extra, 0);
});
test("solar is limited to oven energy and excluded from standalone payback", () => {
  const r = settings(defaults);
  const m = estimate(defaults, {
    ...r,
    solar: 100000,
    share: 100,
    solarCost: 100,
  });
  assert.equal(m.solarUsed, m.actual.kwh * 52);
  assert.equal(m.payback, Infinity);
  assert.equal(m.payback, estimate(defaults).payback);
  assert.ok(Number.isFinite(m.combined));
  assert.equal(m.need, null);
});
test("fund tracks actual sales once across market resets independently of payback", () => {
  const d = { ...defaults, sold: [5, 3, 1] };
  assert.equal(estimate(d).balance, 5);
  assert.equal(estimate(d).fundAnnual, 1248);
  const closed = closeMarket(closeMarket(d));
  assert.equal(estimate(closed).balance, 5);
  assert.equal(
    estimate({ ...closed, roi: { ...closed.roi, reserve: 2 } }).balance,
    5,
  );
  assert.equal(estimate({ ...d, roi: { opening: 1500 } }).fundMonths, 0);
});
test("family trial scales starter and costs without touching Store", () => {
  const r = settings(defaults),
    m = estimate(defaults, { ...r, family: true });
  assert.equal(m.starter(4), 459);
  assert.equal(m.starter(6), 688);
  assert.equal(m.build, 1405);
  assert.ok(m.margin < estimate(defaults).margin);
  assert.equal(plan(defaults).weights[0], 1048);
});

import { breakfast, breakfastDefaults } from "./breakfast.mjs";
test("Kaiser trial makes twelve rolls and six pairs", () => {
  const m = breakfast(defaults, breakfastDefaults);
  assert.deepEqual(m.grams, [584, 393, 115, 30, 13, 65]);
  assert.equal(m.pairs, 6);
  assert.equal(m.sheets, 2);
  assert.equal(m.yield, 21);
  assert.equal(m.packs, 1);
  assert.equal(m.meat.toFixed(2), "0.59");
});
test("Kaiser weights balance across sizes, mixed trials and odd counts", () => {
  for (const size of [80, 90, 100, 120])
    for (let count = 1; count <= 200; count++) {
      const m = breakfast(defaults, { ...breakfastDefaults, size, count });
      assert.equal(sum(m.grams), size * count);
      assert.equal(m.pairs, Math.floor(count / 2));
    }
  const mixed = breakfast(defaults, {
    ...breakfastDefaults,
    mixed: true,
    count: 4,
  });
  assert.equal(mixed.mass, 1200);
  assert.equal(mixed.n, 12);
});

import { market as storePlan, marketDefaults, fourLoads } from "./market.mjs";
test("Store splits Friday loaves and Saturday rolls with two preheats", () => {
  const d = marketDefaults({ ...defaults, qty: [12, 8, 8] });
  const p = storePlan(d);
  assert.deepEqual(d.qty, [12, 8, 4]);
  assert.equal(p.total, 21600);
  assert.equal(p.gross, 248);
  assert.equal(p.contribution.toFixed(2), "201.64");
  assert.deepEqual(
    p.sessions.map((s) => s.loads.length),
    [3, 1],
  );
  assert.deepEqual(
    p.sessions.map((s) => s.ready),
    [1315, 1912],
  );
  assert.equal(p.ovens[0].kwh.toFixed(2), "6.01");
  assert.ok(
    Math.abs(sum(p.unit.map((x, i) => x * d.qty[i])) - p.direct) < 1e-6,
  );
  const smaller = { ...d, capacity: [4, 1] };
  assert.equal(storePlan({ ...smaller, qty: fourLoads(smaller) }).gross, 200);
});
test("Store preserves recorded sales and custom recipes and skips empty sessions", () => {
  const d = { ...defaults, qty: [12, 8, 8], sold: [0, 0, 5] };
  assert.equal(marketDefaults(d), d);
  const custom = {
    ...defaults,
    qty: [0, 0, 1],
    recipe: [500, 335, 100, 50, 40, 10],
  };
  const p = storePlan(marketDefaults(custom));
  assert.equal(p.weights[0], 1035);
  assert.equal(p.power, plan(custom).power);
  assert.equal(storePlan({ ...custom, qty: [0, 0, 0] }).direct, 0);
});
