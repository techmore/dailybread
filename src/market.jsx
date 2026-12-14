import { breakfast, breakfastDefaults } from "./breakfast.mjs";
import React from "react";
import { fourLoads, family, market } from "./market.mjs";

export function BreakfastPreview({ d, p, money }) {
  const b = { ...breakfastDefaults, ...d.breakfast };
  const m = breakfast(d, b);
  const gross = m.pairs * b.deal;
  const direct = m.pairs * m.pair + (m.n % 2) * m.bread;
  return (
    <details>
      <summary>After approvals · breakfast projection</summary>
      <p>
        {m.pairs} specials × {money(b.deal)} for two sausage, egg and cheese
        Kaisers plus coffee. Requires {m.loads} additional Kaiser oven{" "}
        {m.loads === 1 ? "load" : "loads"}
        plus griddle service.
      </p>
      <div className="line">
        Extra gross<b>{money(gross)}</b>
      </div>
      <div className="line">
        Breakfast direct costs<b>{money(direct)}</b>
      </div>
      <div className="line">
        Combined gross<b>{money(p.gross + gross)}</b>
      </div>
      <div className="line">
        Combined after costs<b>{money(p.contribution + gross - direct)}</b>
      </div>
      <p>
        Assumes all complete specials sell. Bread for any odd roll is included.
        Excludes labor, permits, fees, overhead and taxes. Separate from Store
        totals.
      </p>
    </details>
  );
}
export function Weekend({ d, p, set, money, time }) {
  const [fri, sat] = p.sessions;
  const reserve = (d.roi?.reserve ?? 1) * d.qty[0];
  const target = fourLoads(d);
  const line = (k, v) => (
    <div className="line" key={k}>
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
  const locked = d.sold.some(Boolean);
  return (
    <>
      <section className="dark">
        <small>Store · weekend bake</small>
        <h2>
          {fri.loads.length} Friday · {sat.loads.length} Saturday
        </h2>
        {p.sessions.map(
          (s, i) =>
            s.loads.length > 0 && (
              <div key={i}>
                <p>
                  {time(s.pre)} preheat · {money(s.gross)} in bread
                </p>
                {s.loads.map((l) =>
                  line(
                    time(l.at),
                    l.i === 2
                      ? l.count * d.packSize + " rolls"
                      : l.count + (l.i ? " small" : " large"),
                  ),
                )}
                <p>
                  Cool by {time(s.ready)} · {(s.total / 1000).toFixed(2)} kg
                  dough
                </p>
              </div>
            ),
        )}
        {fri.loads.length > 0 &&
          sat.loads.length > 0 &&
          fri.loads.at(-1).out > sat.pre && (
            <p className="warn">Friday baking overlaps Saturday preheat.</p>
          )}
        {Math.max(fri.ready, sat.ready) > 1440 + d.windows[3] * 60 && (
          <p className="warn">Cooling runs past Saturday pickup.</p>
        )}
        <p>
          Store quantities only. Separate Week orders and breakfast trials are
          excluded.
        </p>
      </section>
      <section>
        <small>At sellout</small>
        <h2>{money(p.contribution)} after direct costs</h2>
        {line("Gross revenue", money(p.gross))}
        {line("Ingredients & finishing", money(p.food))}
        {line("Packaging", money(p.bags))}
        {line(
          "Electricity · " + p.ovens[d.oven].kwh.toFixed(2) + " kWh",
          money(p.power),
        )}
        {line("Total direct costs", money(p.direct))}
        {line("Equipment reserve", money(reserve))}
        {line("After set-aside", money(p.contribution - reserve))}
        <p>
          Reserve is savings. Excludes labor, fees, tax and overhead.{" "}
          <a href="?view=costs">Edit costs →</a>
        </p>
        <h3>Four sold-out weekends</h3>
        {line("Gross revenue", money(4 * p.gross))}
        {line("After direct costs", money(4 * p.contribution))}
        {line("Set aside", money(4 * reserve))}
        {line("Average month · gross at 52 weeks", money((p.gross * 52) / 12))}
      </section>
      <section>
        <h2>Plan four loads</h2>
        <p>
          Two large and one small Friday, then one roll load Saturday. Confirm
          tray fit and even browning before taking orders.
        </p>
        {d.oven === 0 &&
          [4, 6].map((n) => {
            const qty = [n * 2, target[1], target[2]];
            const alt = market({ ...d, qty, capacity: [n, d.capacity[1]] });
            return (
              <div className="load" key={n}>
                <h3>{n} large per load</h3>
                <p>
                  {qty.join(" / ")} large, small, packs · {money(alt.gross)}{" "}
                  gross · {money(alt.contribution)} after costs
                </p>
                <button
                  className="light"
                  disabled={locked}
                  onClick={() =>
                    set({
                      ...d,
                      qty,
                      capacity: [n, d.capacity[1]],
                      checks: {},
                      weekSteps: {},
                    })
                  }
                >
                  Plan {2 * n} large · {qty[1]} small · {qty[2]} packs
                </button>
              </div>
            );
          })}
        {d.oven !== 0 && (
          <button
            className="light"
            disabled={locked}
            onClick={() =>
              set({ ...d, qty: target, checks: {}, weekSteps: {} })
            }
          >
            Use four toaster loads
          </button>
        )}
        {p.weights[0] !== 1200 && (
          <button
            className="light"
            disabled={locked}
            onClick={() =>
              set({ ...d, recipe: family, checks: {}, weekSteps: {} })
            }
          >
            Use 1,200 g family recipe
          </button>
        )}
        <p>
          {locked
            ? "Presets locked during recorded sales."
            : "Presets replace planned counts and large capacity. Prices stay unchanged."}
        </p>
        <a href="?view=trials">Test home oven capacity →</a>
      </section>
    </>
  );
}
