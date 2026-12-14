import React from "react";
import { materials } from "./materials.mjs";
const n = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });
export function Materials({ d, batches, money, set, title = "Batch" }) {
  const m = materials(d, batches);
  return (
    <section className="materials">
      <small>{title} · Costco</small>
      <h2>Raw materials</h2>
      <div className="rawstat">
        <div>
          Ingredients used<strong>{money(m.food)}</strong>
        </div>
        <div>
          Whole-pack spend<strong>{money(m.spend)}</strong>
        </div>
      </div>
      <p>
        Percentages use one retail package as 100%. Usage includes half the ripe
        starter weight as flour and half as water. Extra starter kept for later
        stays in inventory.
      </p>
      <div className="materialrows">
        {m.rows.map((r, i) => (
          <div className="materialrow" key={r.name}>
            <div>
              <b>{r.name}</b>
              <span>
                {r.unit} · {money(r.price)}
              </span>
            </div>
            <div>
              <b>
                {n(r.amount)} {r.measure}
              </b>
              <span>
                {n(r.used)} units · {n(100 * r.used)}%
              </span>
            </div>
            <div>
              <small>Used cost</small>
              <b>{money(r.cost)}</b>
            </div>
            <div>
              <small>Buy {r.buy}</small>
              <b>{money(r.spend)}</b>
            </div>
          </div>
        ))}
      </div>
      <div className="line">
        Water · {n(m.water)} g<b>{money(m.waterCost)}</b>
      </div>
      <p>
        Flour is priced per bag from the three-bag receipt. Kirkland includes{" "}
        {n(m.brush)} g for brushing. Kerrygold is for serving. Packaging and
        power are separate.
      </p>
      <details>
        <summary>Subtract stock on hand</summary>
        <p>
          Quantities in grams, oil in mL. Shared by all scenarios. Each scenario
          starts with the same inventory.
        </p>
        {m.rows.map((r, i) => (
          <label key={r.name}>
            {r.name} · {r.measure}
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={r.stock || ""}
              onChange={(e) =>
                set({
                  ...d,
                  stock: m.rows.map((v, j) =>
                    i === j ? Math.max(0, +e.target.value) : v.stock,
                  ),
                })
              }
            />
          </label>
        ))}
      </details>
      <p>
        <a href="?view=costs">Edit receipt prices in Costs →</a>
      </p>
    </section>
  );
}
