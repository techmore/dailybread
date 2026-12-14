import React from "react";
import { estimate, settings, options } from "./roi.mjs";
function recovery(months) {
  if (!Number.isFinite(months)) return "No payback";
  if (!months) return "Covered";
  if (months > 1200) return "Over 100 years";
  const end = new Date();
  end.setDate(end.getDate() + Math.ceil((365.25 * months) / 12));
  return (
    Math.max(0.1, months).toFixed(1) +
    " mo · " +
    end.toLocaleDateString("en-US", { month: "short", year: "numeric" })
  );
}
export function ROI({ d, set, Num, money, stats, p }) {
  const r = settings(d),
    m = estimate(d, r);
  const edit = (patch) => set({ ...d, roi: { ...d.roi, ...patch } });
  const field = (
    key,
    title,
    min = 0,
    max = 100000,
    step = 0.01,
    group = null,
  ) => {
    const values = group ? r[group] : r;
    const label = group
      ? (group === "home" ? "Current " : "New ") + title
      : title;
    return (
      <label key={key}>
        {title}
        <Num
          label={label}
          value={values[key] ?? values.first}
          min={min}
          max={max}
          step={step}
          on={(v) =>
            edit(
              group
                ? { [group]: { ...d.roi?.[group], [key]: v } }
                : { [key]: v },
            )
          }
        />
      </label>
    );
  };
  const line = (title, value) => (
    <div className="line" key={title}>
      <span>{title}</span>
      <b>{value}</b>
    </div>
  );
  React.useEffect(() => {
    if (location.hash === "#fund")
      document.getElementById("fund")?.scrollIntoView();
  }, []);
  return (
    <div className="roi">
      <div className="choices">
        <a href="#fund">Replacement fund ↓</a>
        <a href="#solar">Solar ↓</a>
        <a href="?view=scale&page=overview">Original scale models →</a>
      </div>
      {stats([
        ["Installed oven", money(m.cost)],
        ["Monthly gain", money(m.net / 12)],
        ["Hours saved / year", m.hours.toFixed(1)],
        ["Oven payback", recovery(m.payback)],
      ])}
      <section>
        <small>Same order · large loaves only</small>
        <h2>What changes for {r.base} loaves?</h2>
        <p>
          {r.family ? 1200 : p.weights[0]} g each at {money(d.price[0])} ·{" "}
          {money(m.margin)} per sale after materials, serving butter and bags,
          before electricity. <a href="?view=recipe">Recipe</a> ·{" "}
          <a href="?view=costs">Costs</a>
        </p>
        <div className="switch">
          <button
            aria-pressed={!r.family}
            onClick={() => edit({ family: false })}
          >
            Recipe · {p.weights[0]} g
          </button>
          <button
            aria-pressed={!!r.family}
            onClick={() => edit({ family: true })}
          >
            Trial · 1,200 g
          </button>
        </div>
        {r.family && (
          <p>
            Scaled dough and finish only. Verify capacity and timing for this
            weight. Store recipe unchanged.
          </p>
        )}
        {[
          [m.old, "Current oven"],
          [m.same, "New oven"],
        ].map(([v, name]) => (
          <div className="ovenBar" key={name}>
            <div>
              <b>
                {name} · {v.loads} loads
              </b>
              <span>
                {v.time} min · {v.kwh.toFixed(2)} kWh · {money(v.kwh * d.rate)}
              </span>
            </div>
            <div className="track">
              <i
                style={{
                  width:
                    (100 * v.time) / Math.max(1, m.old.time, m.same.time) + "%",
                }}
              />
            </div>
          </div>
        ))}
        <p>
          Includes preheat and changeovers. Time savings use the same order.
          Extra production below uses some of that time. Negative savings mean
          more time or cost.
        </p>
        <div className="choices">
          {options.map((o) => (
            <button
              key={o.capacity}
              className="light"
              onClick={() => edit({ oven: o })}
            >
              Try {o.capacity} per load · {money(o.price)}
            </button>
          ))}
          <button
            className="light"
            onClick={() =>
              edit({
                home: { capacity: 4 },
                base: 12,
                family: true,
                oven: options[0],
                extra: 6,
              })
            }
          >
            Example · 4 to 6, demand +6 at 1,200 g
          </button>
        </div>
        <p>
          Illustrative presets replace the indicated scenario inputs. Current
          oven follows home settings until edited. New oven figures are
          estimates.
        </p>
      </section>
      <div className="layout">
        <div>
          <section>
            <small>Production assumptions</small>
            <h2>Oven comparison</h2>
            {field("base", "Current sales per session", 1, 500, 1)}
            {field("sessions", "Sessions per week", 1, 21, 1)}
            {field("weeks", "Baking weeks per year", 1, 52, 1)}
            {field("extra", "Extra buyers · loaves per session", 0, 500, 1)}
            <label>
              Electricity · $/kWh
              <Num
                label="Electricity rate"
                min={0}
                max={10}
                step={0.001}
                value={d.rate}
                on={(rate) => set({ ...d, rate })}
              />
            </label>
            <p>
              Rate shared with Costs. Use your variable rate before credits.
            </p>
            <div className="ovenInputs">
              {["home", "oven"].map((group) => (
                <div key={group}>
                  <h3>{group === "home" ? "Current" : "New"}</h3>
                  {field("capacity", "Loaves per load", 1, 100, 1, group)}
                  {field("pre", "Preheat min", 0, 300, 1, group)}
                  {field("minutes", "Bake min", 1, 300, 1, group)}
                  {field("gap", "Changeover min", 0, 180, 1, group)}
                  {field("heat", "Preheat kWh", 0, 100, 0.001, group)}
                  {field("first", "First load kWh", 0, 100, 0.001, group)}
                  {field("again", "Later load kWh", 0, 100, 0.001, group)}
                  {field("hold", "Between loads kWh", 0, 100, 0.001, group)}
                </div>
              ))}
            </div>
            <p>
              Later loads follow the first until edited. To measure heat
              retention, record each subsequent bake and the energy during each
              gap separately.
            </p>
            <button className="light" onClick={() => edit({ home: {} })}>
              Restore home settings
            </button>
            <p>
              <a href="?view=trials">Import Emporia Vue CSV in Trials →</a>{" "}
              {d.calibration ||
                "Apply a trial in Trials to update home energy estimates."}
            </p>
            {d.log.length > 0 && (
              <label>
                Load measured trial
                <select
                  value=""
                  onChange={(e) => {
                    const t = d.log.find(
                      (t) => String(t.id) === e.target.value,
                    );
                    if (t)
                      edit({
                        home: {
                          capacity: t.qty,
                          minutes: t.minutes,
                          heat: t.heat,
                          first: t.energy,
                        },
                      });
                  }}
                >
                  <option value="">Choose a bake</option>
                  {d.log.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.date} · {t.surface} · {t.good}/{t.qty} sellable ·{" "}
                      {t.energy} kWh
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p>
              Use a successful load. Selecting a trial resets current oven
              overrides and uses the loaded quantity.
            </p>
          </section>
          <section>
            <small>Starter capacity · large loaves</small>
            <h2>Can Sidekick cover the bake?</h2>
            <p>
              <a href="https://www.sourdoughsidekick.com/pages/support">
                Sidekick capacity and modes ↗
              </a>{" "}
              · 525 g maximum. Match the recipe’s equal flour and water starter.
              Check ripeness after work.
            </p>
            {[
              ["Current load", r.home.capacity],
              ["New load", r.oven.capacity],
              ["Full session", r.base + m.filled + m.extra],
            ].map(([name, n]) =>
              line(name + " · " + n + " loaves", m.starter(n) + " g in dough"),
            )}
            {line("Session plus " + d.reserve + " g reserve", m.build + " g")}
            <p>
              {m.build <= 525
                ? "One build fits including reserve. Check the Auto minimum for your target day."
                : "Use a separate tub for a larger build. At 1 part seed to 5 parts each flour and water, mix " +
                  Math.ceil(m.build / 11) +
                  " g seed with " +
                  5 * Math.ceil(m.build / 11) +
                  " g each flour and water. " +
                  (Math.ceil(m.build / 11) > 525
                    ? "Seed alone exceeds one device."
                    : "Sidekick can supply the seed.")}
            </p>
            <p>
              Auto targets start at 150 g on days 1–2 and 400 g on days 3–7.
              Allow time for any second build. Small loaves and buns need
              additional starter. Device cost excluded from oven payback.
            </p>
          </section>
          <section id="solar">
            <small>Optional · new oven</small>
            <h2>Solar offset</h2>
            {field("solarCost", "Installed solar cost · $")}
            {field("solar", "Annual generation · kWh", 0, 100000, 1)}
            {field("share", "Share used during oven runs · %", 0, 100, 1)}
            {line(
              "Annual oven use",
              (m.actual.kwh * m.annual).toFixed(1) + " kWh",
            )}
            {line("Concurrent solar used", m.solarUsed.toFixed(1) + " kWh")}
            {line("Monthly solar offset", money(m.solarValue / 12))}
            {line("Annual solar offset", money(m.solarValue))}
            {line(
              "Solar payback",
              r.solarCost ? recovery(m.solarMonths) : "No new cost",
            )}
            {line("Combined payback", recovery(m.combined))}
            <p>
              Only count generation available after other loads while baking,
              capped at oven demand. No exports, battery credit or household
              savings. Combined payback includes both installed costs and counts
              solar savings once.
            </p>
          </section>
        </div>
        <aside>
          <section>
            <small>Incremental cash flow</small>
            <h2>Will it pay back?</h2>
            {field("price", "Oven price · $", 0, 100000, 0.01, "oven")}
            {field("install", "Installation · $")}
            {field("upkeep", "Extra annual upkeep · $")}
            {field("goal", "Target months", 1, 600, 1)}
            <p>
              In {m.old.time} minutes the current oven fits {m.current} loaves
              and the new one fits {m.capacity}. Only demand beyond current
              capacity counts as new sales. Extra demand fills existing spare
              slots first.
            </p>
            {line("Added capacity / week", m.spare * r.sessions)}
            {line("Credited extra sales / week", m.extra * r.sessions)}
            {line("New session with extras", m.actual.time + " min")}
            {line(
              "Monthly added contribution",
              money((m.extra * m.margin * m.annual) / 12),
            )}
            {line("Monthly electricity savings", money(m.energy / 12))}
            {line("Monthly upkeep", money(r.upkeep / 12))}
            {line("Annual gain", money(m.net))}
            {line("Electricity alone · same order", recovery(m.energyOnly))}
            {line(
              "Extra loaves for target",
              m.need === null
                ? "Beyond capacity"
                : (m.need ? m.need + m.current - r.base : 0) + " / session",
            )}
            <p>
              Simple payback from today, averaged over a year. Excludes labor,
              financing, taxes, fees and waste. Solar shown separately. More
              output only earns money if sold.
            </p>
          </section>
          <section id="fund">
            <small>Store · large loaves</small>
            <h2>Equipment replacement fund</h2>
            <h3>
              {money(m.balance)} of {money(m.cost)}
            </h3>
            <progress
              aria-label="Oven funding"
              value={Math.max(0, Math.min(m.cost, m.balance))}
              max={m.cost || 1}
            />
            {field("reserve", "Reserve per large sale · $", 0, 100)}
            {field("opening", "Starting savings · $")}
            {field("spent", "Total withdrawals · $")}
            {line("Closed markets", money(r.bank))}
            {line(
              d.sold[0] + " sold this market",
              money(d.sold[0] * r.reserve),
            )}
            {line("Still needed", money(m.remaining))}
            {field("pace", "Projected large sales / week", 0, 10000, 1)}
            {line("Projected annual reserve", money(m.fundAnnual))}
            {line("Funded by", recovery(m.fundMonths))}
            <p>
              The reserve rate applies to this entire open market. Starting a
              new Saturday locks that amount into closed markets. Adjust sold
              counts in <a href="?view=store">Store</a>. Forecasts and test
              bakes never add funds.
            </p>
            <p>
              Local tracking only. Move cash separately. Savings reduce the
              amount to save, never the investment used for payback.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
