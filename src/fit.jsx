import React from "react";
import { fitPlan, applyFit } from "./fit.mjs";
import { stamp } from "./trials.mjs";
import { ingredients } from "./plan.mjs";

export function Fit({ d, set }) {
  const trays = d.testTrays ?? [3, 3];
  const { test, timing, seed, count, runs } = fitPlan(d, trays);
  const applied = d.loadPlan?.trays;
  return (
    <section>
      <small>Wed, Dec 16 · Home oven → Fri, Dec 18</small>
      <h2>How many large loaves fit?</h2>
      <p>
        Dry fit both metal sheets before mixing. On a 17″ usable width, three 5″
        loaves leave two 1″ gaps with no edge margin. For wider loaves start
        with two per sheet. Allow room for oven spring and check vertical
        clearance.
      </p>
      <div className="choices">
        {trays.map((n, i) => (
          <label key={i}>
            {i ? "Lower tray" : "Upper tray"}
            <select
              value={n}
              onChange={(e) =>
                set({
                  ...d,
                  testTrays: trays.map((x, j) =>
                    i === j ? +e.target.value : x,
                  ),
                })
              }
            >
              {[0, 1, 2, 3, 4]
                .filter((v) => v || trays[1 - i])
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
        ))}
      </div>
      <div className="line">
        <span>
          {count} × {test.weights[0]} g
        </span>
        <b>{test.total.toLocaleString()} g dough</b>
      </div>
      <div className="line">
        <span>Ripe starter in dough</span>
        <b>{test.grams[2]} g</b>
      </div>
      <details>
        <summary>Tuesday prep & Wednesday bake</summary>
        <p>
          Build {seed * 11} g starter with {seed} g seed and {seed * 5} g each
          flour and water. Keep {seed * 11 - test.grams[2]} g after mixing for
          the next feed. Check ripeness after work before mixing.
        </p>
        {ingredients.map((name, i) => (
          <div key={name} className="line">
            <span>{name}</span>
            <b>{test.grams[i]} g</b>
          </div>
        ))}
        {timing.steps.map((s) => (
          <div className="line" key={s.name}>
            <span>{s.name}</span>
            <b>{stamp(s.a)}</b>
          </div>
        ))}
        <div className="line">
          <span>Cooling ends</span>
          <b>{stamp(timing.ready)}</b>
        </div>
        {timing.flags.map((f) => (
          <p className="warn" key={f}>
            {f}
          </p>
        ))}
        <p>
          Times use your <a href="?view=week">Week settings</a>. Check
          fermentation before shaping. Test dough stays separate from sales.
        </p>
      </details>
      <label>
        Tray results · upper and lower
        <textarea
          value={d.fitNotes ?? ""}
          placeholder="Width after baking, gaps, browning, rotation…"
          onChange={(e) => set({ ...d, fitNotes: e.target.value })}
        />
      </label>
      <p>
        Keep the toaster recipe, temperature and butter routine. Check each
        position for spreading, bottom color and an even crumb after cooling.
        Record timing and Vue readings below.
      </p>
      <div className="line">
        <span>Friday · {d.qty[0] + d.orders[2][0]} large</span>
        <b>
          {runs} loads at {count} each
        </b>
      </div>
      <p>
        Only apply a load you baked successfully on every tray in use. This
        changes home capacity and the Phase 2 tray layout, keeping order
        quantities fixed.
      </p>
      <button className="cta" onClick={() => set(applyFit(d, trays))}>
        Use {count} per load for Friday
      </button>
      <p role="status">
        {applied
          ? "Applied " +
            applied.join(" + ") +
            " at " +
            d.loadPlan.trayWeight +
            " g. "
          : "Trial layout only. "}
        <a href="?view=batch&phase=2">Review Friday timing →</a>
      </p>
    </section>
  );
}
