import { Fit } from "./fit.jsx";
import React, { useState } from "react";
import { cycle, parseCSV, meter, summary } from "./trials.mjs";
const phases = ["Sheet tray", "Stone", "Repeatability", "Solar"];
const tips = [
  "Try one load on the home sheet tray. Record pan positions, preheat, bake time, cooled weight and how the crumb tastes tomorrow.",
  "Repeat the tray batch with a stone only if uneven heat warrants a comparison. Keep the recipe, pan layout and load constant. Include the full preheat.",
  "Compare repeated loads of the same size. Count loaves you would sell. Check whether the same positions brown unevenly and weigh cooled samples.",
  "Use measured energy first. Only count concurrent surplus solar after other loads. Compare savings to installed cost separately from sales.",
];
function Importer({ update }) {
  const [file, F] = useState(),
    [msg, M] = useState(""),
    [range, R] = useState([-1, -1, -1, -1]);
  return (
    <details>
      <summary>Import Vue 1MIN CSV</summary>
      <p>
        Unzip the{" "}
        <a href="https://help.emporiaenergy.com/en/articles/13274862-exporting-and-analyzing-data">
          Emporia export
        </a>
        . Use a one-minute kW file in local time and one channel covering the
        whole oven circuit. Avoid shared cooktop use. CSV stays in memory.
      </p>
      <input
        aria-label="Vue CSV"
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          F(null);
          M("");
          R([-1, -1, -1, -1]);
          try {
            F(parseCSV(await f.text()));
          } catch (err) {
            M(err.message);
          }
        }}
      />
      {file && (
        <>
          {[
            "Oven circuit",
            "Preheat starts",
            "First minute of bake",
            "Last minute included",
          ].map((n, i) => (
            <label key={i}>
              {n}
              <select
                value={range[i]}
                onChange={(e) =>
                  R(range.map((x, j) => (j === i ? +e.target.value : x)))
                }
              >
                <option value="-1">Select</option>
                {(i ? file.rows : file.header).map((r, k) =>
                  i || k ? (
                    <option key={k} value={k}>
                      {i ? r[0] : r}
                    </option>
                  ) : null,
                )}
              </select>
            </label>
          ))}
          <button
            type="button"
            className="light"
            onClick={() => {
              try {
                const v = meter(file, ...range);
                update({
                  ...v,
                  heat: +v.heat.toFixed(4),
                  energy: +v.energy.toFixed(4),
                });
                M("Readings filled in. Review and save below.");
              } catch (err) {
                M(err.message);
              }
            }}
          >
            Calculate energy
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </details>
  );
}
export function Trials({ d, p, set, row, money, stats }) {
  const [msg, M] = useState("");
  const x = {
    surface: d.phase === 1 ? "Stone" : "Sheet tray",
    qty: "",
    good: "",
    heat: "",
    energy: "",
    minutes: 45,
    cooled: "",
    date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10),
    notes: "",
    ...d.draft,
  };
  const update = (a) => {
    set({ ...d, draft: { ...x, ...a } });
    M("");
  };
  const groups = [
    ...new Set(d.log.map((r) => r.surface + " · " + r.qty + " loaves")),
  ];
  const forecast = p.ovens[0],
    offset = Math.min(d.solar, forecast.kwh),
    annual = offset * d.rate * d.sessions;
  function save(e) {
    e.preventDefault();
    if (+x.good > +x.qty) {
      M("Sellable count cannot exceed the load.");
      return;
    }
    const rec = {
      ...x,
      id: Date.now(),
      weight: p.weights[0],
      price: d.price[0],
      rate: d.rate,
    };
    for (const k of ["qty", "good", "energy", "heat", "minutes", "cooled"])
      rec[k] = +x[k];
    set({ ...d, log: [rec, ...d.log], draft: { surface: x.surface } });
    M("Saved on this browser. See the comparison below.");
  }
  return (
    <>
      <section>
        <div className="switch phases">
          {phases.map((name, i) => (
            <button
              key={i}
              aria-pressed={d.phase === i}
              onClick={() =>
                set({
                  ...d,
                  phase: i,
                  draft: { ...d.draft, ...(i < 2 ? { surface: name } : {}) },
                })
              }
            >
              {i + 1} · {name}
            </button>
          ))}
        </div>
        <p>{tips[d.phase]}</p>
      </section>
      <div className="layout">
        <div>
          <Fit d={d} set={set} />
          {d.phase !== 3 && (
            <section>
              <h2>Log one large-loaf load</h2>
              <p>
                Use one preheat and one bake for a comparable test. Enter energy
                manually or import it. Rate · {money(d.rate)}/kWh.
              </p>
              <Importer update={update} />
              <form onSubmit={save}>
                <label>
                  Bake date
                  <input
                    type="date"
                    value={x.date}
                    required
                    onChange={(e) => update({ date: e.target.value })}
                  />
                </label>
                <label>
                  Surface
                  <select
                    value={x.surface}
                    onChange={(e) => update({ surface: e.target.value })}
                  >
                    <option>Sheet tray</option>
                    <option>Stone</option>
                  </select>
                </label>
                {[
                  ["qty", "Large loaves loaded", 1],
                  ["good", "Sellable loaves", 0],
                  ["minutes", "Bake minutes", 1],
                  ["heat", "Preheat kWh", 0],
                  ["energy", "Bake kWh", 0.0001],
                  ["cooled", "Cooled sample · g", 1],
                ].map(([k, n, min], i) => (
                  <label key={k}>
                    {n}
                    <input
                      type="number"
                      min={min}
                      max={i < 2 ? 40 : 9999}
                      required={k !== "cooled"}
                      step={i < 3 ? 1 : "any"}
                      value={x[k]}
                      onChange={(e) => update({ [k]: e.target.value })}
                    />
                  </label>
                ))}
                <textarea
                  aria-label="Trial notes"
                  value={x.notes}
                  placeholder="Temperature, rack position, rotation, crust, next-day crumb…"
                  onChange={(e) => update({ notes: e.target.value })}
                />
                <button className="cta">Save trial</button>
              </form>
              <p role="status">{msg}</p>
            </section>
          )}
          <section>
            <h2>Tray vs. stone</h2>
            <p>
              Grouped by surface and load size. Compare like recipes using your
              notes. Sales potential assumes every sellable loaf sells at
              today’s price.
            </p>
            {!groups.length && (
              <p>
                No measurements yet. Store uses estimates until you apply a
                trial.
              </p>
            )}
            {groups.map((key) => {
              const logs = d.log.filter(
                  (r) => r.surface + " · " + r.qty + " loaves" === key,
                ),
                s = summary(logs);
              return (
                <div className="load" key={key}>
                  <h3>{key}</h3>
                  <p>
                    {s.count} tests · {s.good}/{s.qty} sellable ·{" "}
                    {s.rate == null
                      ? "No saleable output"
                      : s.rate.toFixed(2) + " kWh per good loaf"}{" "}
                    · {money((s.qty - s.good) * d.price[0])} potential sales
                    lost
                  </p>
                  <p>
                    {s.heat.toFixed(2)} kWh average preheat · {s.avg.toFixed(2)}{" "}
                    kW average bake. Applying replaces home energy estimates
                    only. Confirm capacity separately.
                  </p>
                  <button
                    className="light"
                    onClick={() =>
                      set({
                        ...d,
                        power: [+s.avg.toFixed(4), d.power[1]],
                        heat: [+s.heat.toFixed(4), d.heat[1]],
                        calibration:
                          "Applied " + key + " · " + s.count + " tests.",
                      })
                    }
                  >
                    Apply energy to Costs
                  </button>
                </div>
              );
            })}
            <p>{d.calibration}</p>
            {d.log.map((r) => (
              <details key={r.id}>
                <summary>
                  {r.date} · {r.surface} · {r.good}/{r.qty} sellable ·{" "}
                  {money((r.heat + r.energy) * r.rate)}
                </summary>
                <p>
                  {r.weight} g dough · {r.minutes} min · {r.heat} kWh preheat +{" "}
                  {r.energy} kWh bake · {r.cooled || "—"} g cooled. {r.notes}
                </p>
                {!!r.cooled && (
                  <button
                    className="light"
                    onClick={() =>
                      set({ ...d, cooled: [r.cooled, ...d.cooled.slice(1)] })
                    }
                  >
                    Use {r.cooled} g for family sizing
                  </button>
                )}
                <button
                  className="light"
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this trial? Applied estimates will stay in Costs.",
                      )
                    )
                      set({ ...d, log: d.log.filter((t) => t.id !== r.id) });
                  }}
                >
                  Remove trial
                </button>
              </details>
            ))}
          </section>
        </div>
        <aside>
          <section>
            <h2>Why fewer cycles?</h2>
            <p>
              24 large loaves at {d.minutes[0]} minutes each load with {d.gap}{" "}
              minutes between loads. Preheat excluded.
            </p>
            {[4, 6, 8, 12].map((n) => {
              const v = cycle(24, n, d.minutes[0], d.gap);
              return (
                <div key={n} className="line">
                  {n} per load
                  <b>
                    {v.loads} loads · {v.elapsed} min
                  </b>
                </div>
              );
            })}
            <p>
              Round up quantity ÷ capacity per product. Add one fewer gap than
              loads.
            </p>
            <a href="?view=costs">Change oven assumptions →</a>
          </section>
          <section>
            <h2>Solar offset</h2>
            <p>
              Home oven with the Saturday Store menu · {forecast.kwh.toFixed(2)}{" "}
              kWh. Use only measured or estimated surplus that overlaps oven
              demand, with no battery or export credit.
            </p>
            {row("solar", "Usable solar kWh / bake")}
            {row("solarCost", "Installed cost $")}
            {row("sessions", "Saturday bakes / year", null, 1, 52, 1)}
            <div className="line">
              Grid energy<b>{(forecast.kwh - offset).toFixed(2)} kWh</b>
            </div>
            <div className="line">
              Net power cost<b>{money((forecast.kwh - offset) * d.rate)}</b>
            </div>
            <div className="line">
              Annual savings<b>{money(annual)}</b>
            </div>
            <p>
              {annual && d.solarCost
                ? (d.solarCost / annual).toFixed(1) +
                  " years simple payback at this usage."
                : "Enter cost and offset to estimate payback."}{" "}
              Scenario only. Check utility approval before choosing equipment.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
