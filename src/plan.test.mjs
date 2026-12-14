import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults, plan, sum } from "./plan.mjs";
test("Saturday menu and staggered oven schedule", () => {
  const p = plan(defaults);
  assert.deepEqual(p.weights, [1048, 600, 340]);
  assert.equal(p.gross, 144);
  assert.equal(p.salt, 2);
  assert.equal(p.seed, 87);
  assert.deepEqual(
    p.loads.map((l) => l.start),
    [900, 955, 1000],
  );
  assert.equal(p.loads.at(-1).end, 1022);
  assert.equal(p.total, 9708);
  assert.equal(p.ovens[1].runs, 13);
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
  assert.equal(p.serving, 91);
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
  assert.equal(salesModel(defaults).monthly, 576);
  assert.deepEqual(
    targets(defaults).map((t) => t.n),
    [34, 17, 12],
  );
  const t = targets(defaults)[1];
  assert.equal(t.monthly, 2040);
  assert.deepEqual(t.issues, []);
  assert.equal(t.batch.seed, 170);
  assert.equal(t.batch.grams[2], 1700);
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
  assert.deepEqual(batches[2].q, [7, 4, 3]);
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
    tubs: 2,
    starter: 1,
    large: 6,
    small: 4,
    sheets: 1,
    racks: 4,
  });
  const t = targets(defaults)[1];
  assert.equal(
    kit(weekly({ ...defaults, qty: t.qty, orders: t.orders })).large,
    17,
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
  assert.equal(batch(defaults, null, 2, true).total, 9708);
});
import { simulate, phaseDefaults, market } from "./phase2.mjs";
test("phase 2 Saturday rolls, seating and cost", () => {
  const m = simulate(defaults, market, phaseDefaults);
  assert.deepEqual(m.runs, [2, 2, 2]);
  assert.equal(m.p.total, 22816);
  assert.equal(m.p.gross, 348);
  assert.equal(m.baking, 204);
  assert.equal(m.ready, 1440 + 8 * 60 + 24);
  assert.deepEqual(m.peak, { proof: 5, cooling: 6, both: 6, carriers: 6 });
  assert.deepEqual(m.qty, [1, 6, 6, 4, 12, 8, 4, 2]);
  assert.equal(sum(m.costs).toFixed(2), "891.58");
  assert.equal(
    sum(simulate(defaults, market, { ...phaseDefaults, owned: m.qty }).costs),
    0,
  );
  assert.deepEqual(
    simulate(defaults, market, { ...phaseDefaults, small: 4 }).runs,
    [2, 1, 2],
  );
  assert.ok(simulate(defaults, [0, 0, 0], phaseDefaults).qty.every((v) => !v));
});
test("Friday-only peak allows reuse, tall spacing needs two carts", () => {
  const m = simulate(defaults, market, {
    ...phaseDefaults,
    split: false,
    stride: 3,
  });
  assert.equal(m.peak.both, 10);
  assert.equal(m.peak.proof, 9);
  assert.equal(m.qty[0], 2);
  assert.equal(m.ready, 1360);
  assert.equal(m.days[0].last, 1244);
  assert.equal(m.timeline.at(-1).cooling, 0);
});
