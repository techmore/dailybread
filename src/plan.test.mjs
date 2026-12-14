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
