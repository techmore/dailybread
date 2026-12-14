import { Materials } from "./materials.jsx";
import React from "react";
import {
  plan,
  sum,
  ingredients,
  weekly,
  salesModel,
  targets,
  kit,
} from "./plan.mjs";
import { schedule, stamp, household } from "./trials.mjs";
const labels = ["Monday", "Wednesday", "Friday evening", "Saturday morning"];
const weight = (x) => Number(x.toFixed(1)).toLocaleString() + " g";
function Clock({ name, value, on }) {
  const m = Math.round(value * 60);
  return (
    <label>
      {name}
      <input
        type="time"
        value={
          String(Math.floor(m / 60)).padStart(2, "0") +
          ":" +
          String(m % 60).padStart(2, "0")
        }
        onChange={(e) => {
          if (e.target.value) on(e.target.valueAsNumber / 3600000);
        }}
      />
    </label>
  );
}
export function Week({ d, set, money, stats, row }) {
  const qty = [...d.orders, d.qty];
  const change = (patch) => set({ ...d, ...patch, weekSteps: {} });
  const time = (k, name, i) => (
    <Clock
      key={name}
      name={name}
      value={i == null ? d[k] : d[k][i]}
      on={(v) =>
        change({ [k]: i == null ? v : d[k].map((x, j) => (j === i ? v : x)) })
      }
    />
  );
  const batches = weekly(d).map((b) => ({ ...b, ...schedule(d, b, b.i) }));
  const v = salesModel(d, batches);
  const total = (k) => sum(batches.map((b) => b[k]));
  const amounts = ingredients.map((_, i) =>
    sum(batches.map((b) => b.grams[i])),
  );
  const flags = batches.flatMap((b) => b.flags);
  const slots = qty.map((q) => sum(q.map((n, i) => n * d.price[i])));
  const all = batches.flatMap((b) => b.steps).sort((a, b) => a.a - b.a);
  all.forEach((s, i) => {
    if (i && s.a < all[i - 1].b)
      flags.push(stamp(s.a) + " overlaps another task.");
  });
  const grid = total("power"),
    gear = kit(batches);
  return (
    <>
      {stats([
        ["Monthly sales", money(v.monthly)],
        ["Weekly sales", money(v.revenue)],
        ["Active hr / week", v.hours.toFixed(1)],
        ["Monthly gap", money(Math.max(0, d.goal - v.monthly))],
      ])}
      <section>
        <small>Gross sales · no deductions</small>
        <h2>Can this fit around work?</h2>
        <p>
          Current plan · {v.units} sale units and {v.runs} loads weekly.{" "}
          {v.hours > d.hourLimit
            ? "Over your weekly time budget."
            : "Within the active-hour budget."}{" "}
          {flags.length
            ? "Resolve the timing warnings below before taking orders."
            : ""}
        </p>
        <div className="controls assumptions">
          {row("goal", "Monthly sales target $")}
          {row("hourLimit", "Max active hr/week")}
          {row("sessions", "Selling weeks/year", null, 1, 52, 1)}
          {row("sell", "Sell-through %", null, 0, 100)}
          {row("labor", "Base hr / bake")}
          {row("extraMin", "Extra min / additional load")}
          {row("pickupMinutes", "Minutes / pickup window")}
        </div>
        <h3>What it takes at {money(d.price[0])} per large loaf</h3>
        <p>
          Alternatives using large loaves only, split evenly across bake days.
          No change to your orders. Each allows one pickup per bake. Sales
          assume the selling weeks and sell-through above.
        </p>
        <div className="alternatives">
          {targets(d).map((t) => (
            <div key={t.count}>
              <small>
                {["Saturday", "Sat + Mon", "Sat + Mon + Wed"][t.count - 1]}
              </small>
              {t.n ? (
                <>
                  <h3>
                    {t.n} per bake · {t.units} weekly
                  </h3>
                  <p>
                    {t.batch.loads.length} loads per bake · {t.hours.toFixed(1)}{" "}
                    active hr/week · {money(t.monthly)}/mo
                  </p>
                  <b>
                    {t.hours > d.hourLimit
                      ? "Over hour limit"
                      : t.issues.length
                        ? "Check bake timing"
                        : "Fits modeled hours"}
                  </b>
                  <p>
                    {weight(t.batch.total)} dough · {weight(t.batch.grams[2])}{" "}
                    ripe starter per session · {t.n} pans ·{" "}
                    {Math.ceil(t.batch.total / 6000)} bulk tubs
                  </p>
                  <button
                    className="light"
                    disabled={d.sold.some(Boolean)}
                    onClick={() => {
                      if (
                        confirm(
                          "Replace weekly and Saturday planned quantities with this large-only scenario and clear production checks?",
                        )
                      )
                        change({ orders: t.orders, qty: t.qty, checks: {} });
                    }}
                  >
                    Use this mix
                  </button>
                </>
              ) : (
                <p>Target not reached up to 200 loaves per session.</p>
              )}
            </div>
          ))}
        </div>
        <p>
          Start with prepaid orders. Scenarios can be applied before Saturday
          sales begin. Include shopping, cleanup and admin in base hours. Check
          real mixer and fridge space before scaling.
        </p>
      </section>
      {stats([
        ["Sales if sold out", money(total("gross"))],
        ["Bake sessions", batches.length],
        ["Dough", weight(total("total"))],
        ["Ripe starter", weight(amounts[2])],
      ])}
      <div className="layout">
        <div>
          <section>
            <small>01 / Pickup quantities</small>
            <h2>Plan the week</h2>
            <p>
              Start with Saturday. Add Monday and Wednesday as demand grows.
              Friday shares the Saturday bake. To move an order earlier,
              subtract it from Saturday and add it to Friday.
            </p>
            <div className="grid orders">
              <b>Pickup</b>
              <b>
                Large
                <br />
                {money(d.price[0])}
              </b>
              <b>
                Small
                <br />
                {money(d.price[1])}
              </b>
              <b>
                {d.packSize} rolls
                <br />
                {money(d.price[2])}
              </b>
              {qty.map((q, i) => (
                <React.Fragment key={i}>
                  <span>
                    {labels[i]}
                    <br />
                    <b>{money(slots[i])}</b>
                  </span>
                  {q.map((n, j) =>
                    i === 3 ? (
                      <a
                        key={j}
                        href="?view=store"
                        aria-label={"Saturday plan " + j}
                      >
                        {n} ↗
                      </a>
                    ) : (
                      <input
                        key={j}
                        aria-label={
                          labels[i] + " " + ["large", "small", "packs"][j]
                        }
                        type="number"
                        min="0"
                        max="200"
                        value={n}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          change({
                            orders: d.orders.map((a, k) =>
                              k === i
                                ? a.map((v, l) =>
                                    l === j
                                      ? Math.min(
                                          200,
                                          Math.max(
                                            0,
                                            Math.floor(+e.target.value),
                                          ),
                                        )
                                      : v,
                                  )
                                : a,
                            ),
                          })
                        }
                      />
                    ),
                  )}
                </React.Fragment>
              ))}
            </div>
            <p>
              Saturday quantities and all prices come from{" "}
              <a href="?view=store">Store</a>. Other days are forecasts. Only
              Saturday sales are tracked there.
            </p>
            {d.workStart >= d.workEnd && (
              <p className="warn">Set work start before work end.</p>
            )}
            {[...new Set(flags.filter((f) => f.includes("another task")))].map(
              (f) => (
                <p key={f} className="warn">
                  {f}
                </p>
              ),
            )}
            <h3>
              {flags.length
                ? flags.length + " timing warnings"
                : batches.length
                  ? "No work or pickup conflicts detected"
                  : "Enter a quantity to plan a bake"}
            </h3>
            <p>
              Week uses an overnight cold proof.{" "}
              <a href="?view=process">Process</a> is the alternate same-day
              Saturday recipe schedule. Use one schedule per bake.
            </p>
          </section>
          <Materials {...{ d, set, money, batches, title: "Whole week" }} />
          {batches.map((b) => (
            <section key={b.i}>
              <small>
                {["Sunday bake", "Tuesday bake", "Friday bake"][b.i]} ·{" "}
                {b.loads.length} loads
              </small>
              <h2>
                {
                  [
                    "Monday pickup",
                    "Wednesday pickup",
                    d.orders[2].some(Boolean)
                      ? "Friday & Saturday plan"
                      : "Saturday pickup",
                  ][b.i]
                }
              </h2>
              <p>
                {b.q[0]} large · {b.q[1]} small · {b.q[2]} packs (
                {b.q[2] * d.packSize} rolls) · {weight(b.total)} dough ·{" "}
                {money(b.gross)}
              </p>
              {b.flags.map((s, i) => (
                <p className="warn" key={i}>
                  {s}
                </p>
              ))}
              <h3>Build {weight(b.seed * 11)} starter</h3>
              <p>
                {b.seed} g mature starter + {b.seed * 5} g flour + {b.seed * 5}{" "}
                g water. Use {weight(b.grams[2])} ripe and keep{" "}
                {weight(b.seed * 11 - b.grams[2])}. Allow{" "}
                {+b.feedHours.toFixed(2)} hours. Check peak before mixing. Test
                the 1:5:5 feed at your room temperature.
              </p>
              <div className="formula">
                {b.grams.map((n, j) => (
                  <span key={j}>
                    {ingredients[j]}
                    <b>{weight(n)}</b>
                  </span>
                ))}
              </div>
              <p>
                Extra for finishing · {weight(b.brush)} brushing butter,{" "}
                {b.oil.toFixed(1)} mL oil and {weight(b.serving)} Kerrygold.
                Split into manageable tubs.
              </p>
              {b.steps.map((s, i) => {
                const key = [b.i, b.q, s.a, s.b, s.name, b.total, d.bulk].join(
                  "-",
                );
                return (
                  <label
                    className={"check " + (s.blocked ? "warn" : "")}
                    key={key}
                  >
                    <input
                      type="checkbox"
                      checked={!!d.weekSteps[key]}
                      onChange={(e) =>
                        set({
                          ...d,
                          weekSteps: {
                            ...d.weekSteps,
                            [key]: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>
                      <b>{stamp(s.a)}</b> · {s.name}
                      {s.name.startsWith("Bake") ? " until " + stamp(s.b) : ""}
                    </span>
                  </label>
                );
              })}
              <p>
                Cold proof {b.cold.toFixed(1)}–{b.longest.toFixed(1)} hr. Keep
                later loads chilled. Last load’s estimated cooling finish is{" "}
                {stamp(b.ready)}. Bag only once fully cool.
              </p>
            </section>
          ))}
          <button className="light" onClick={() => change({})}>
            Reset weekly checks
          </button>
        </div>
        <aside>
          <section>
            <h2>Work & bake hours</h2>
            <p>
              Weekdays are protected. No midday checks. Feed and mix the day
              before baking, then cold proof in pans until bake time.
            </p>
            {time("workStart", "Work starts")}
            {time("workEnd", "Work ends")}
            {time("feedAt", "Feed")}
            {time("mixAt", "Mix")}
            {time("ovenAt", "First bake")}
            {row("bulk", "Bulk · hr", null, 1, 16)}
            {row("maxCold", "Cold proof limit · hr", null, 1, 48)}
            {row("preheatMin", "Preheat · min", null, 0, 180, 1)}
            {row("coolHours", "Cooling · hr", null, 0, 12)}
            <p>
              Trial timings only. Verify rise, fridge capacity and cold-proof
              tolerance before committing. The 20-minute mixing and shaping
              blocks may need more time at volume.
            </p>
            <h3>Pickup times</h3>
            {labels.map((n, i) => time("windows", n, i))}
          </section>
          <section>
            <h2>Weekly costs</h2>
            {Object.entries({
              "Food & finishes": total("food"),
              Packaging: total("bags"),
              "Power before solar": grid,
              "Direct weekly cost": grid + total("food") + total("bags"),
            }).map(([k, v]) => (
              <div key={k} className="line">
                {k}
                <b>{money(v)}</b>
              </div>
            ))}
            <p>
              One preheat and {d.labor} base hours per session plus loads and
              pickups. Costs are separate from the sales goal.{" "}
              <a href="?view=costs">Edit assumptions →</a>
            </p>
          </section>
          <section>
            <h2>Proofing & cooling</h2>
            <p>
              <a href="?view=batch">Step through oven loads in Batch →</a>
            </p>
            <p>
              Peak session, with all loaves shaped before refrigeration. Reuse
              these across the week.
            </p>
            {Object.entries({
              "18 qt bulk tubs + lids": gear.tubs,
              "8 qt starter tubs + lids": gear.starter,
              "Large pans + covers": gear.large,
              "Small pans + covers": gear.small,
              "Roll sheets": gear.sheets,
              "Cooling rack levels": gear.racks,
              "Bannetons for pan bread": 0,
            }).map(([n, v]) => (
              <div key={n} className="line">
                {n}
                <b>{v}</b>
              </div>
            ))}
            <p>
              Trial limits · 6 kg dough per bulk tub, 2 kg build per starter
              tub, 16 rolls per sheet, 4 loaves or 12 rolls per cooling level.
              Divide evenly. Check expansion, pan fit and fridge space.
            </p>
            <p>
              Test one 9 × 5 inch pan and one 8½ × 4½ inch pan first. Measure
              outside rims and leave space for the crown. Proof in covered pans
              and cool on racks.
            </p>
          </section>
          <section>
            <h2>Weekly prep</h2>
            <p>
              Includes equal parts flour and water for each feed. Mature seed
              comes from your existing culture.
            </p>
            {[
              "Flour including feeds",
              "Water including feeds",
              "Seed across feeds",
              "Kirkland with brushing",
              "Honey",
              "Added salt",
              "Kerrygold",
            ].map((n, i) => (
              <div className="line" key={i}>
                {n}
                <b>
                  {weight(
                    [
                      amounts[0] + 5 * total("seed"),
                      amounts[1] + 5 * total("seed"),
                      total("seed"),
                      amounts[3] + total("brush"),
                      amounts[4],
                      amounts[5],
                      total("serving"),
                    ][i],
                  )}
                </b>
              </div>
            ))}
            <div className="line">
              Olive oil<b>{total("oil").toFixed(1)} mL</b>
            </div>
            <p>
              Start with {batches[0]?.seed || 0} g mature seed. Each build
              retains enough for the next scheduled feed, including next week.
              Maintain your culture between bakes.
            </p>
          </section>
          <Households {...{ d, row, p: plan(d) }} />
        </aside>
      </div>
    </>
  );
}
export function Households({ d, p, row }) {
  return (
    <section id="sizes">
      <h2>How long will it last?</h2>
      <p>
        Plan for taste and household use. This is a freshness preference, not a
        shelf-life guarantee.
      </p>
      {row("slice", "Grams per slice", null, 1, 200)}
      {row("portions", "Slices per person daily", null, 0.25, 12)}
      {row("days", "Fresh days wanted", null, 1, 10)}
      {row("loss", "Estimated bake loss %", null, 0, 50)}
      {[0, 1].map((i) => {
        const h = household(d, p, i);
        return (
          <div className="load" key={i}>
            <h3>{i ? "Two people" : "Family of five"}</h3>
            <p>
              {weight(h.cooled)} {d.cooled[i] ? "measured" : "estimated"} ·{" "}
              {h.slices} slices · {Math.floor(h.slices / 2)} sandwiches ·{" "}
              {h.days.toFixed(1)} days
            </p>
            <p>
              For {d.days} days aim for {weight(h.target)} cooled.{" "}
              {h.freeze
                ? "Freeze about " + h.freeze + " slices on pickup day."
                : "No surplus expected."}
            </p>
            {row("cooled", (i ? "Small" : "Large") + " cooled · g", i)}
          </div>
        );
      })}
      <p>
        Zero uses estimated loss. Saturday to Monday and Monday to Wednesday are
        two days each. Wednesday to Saturday is three days.
      </p>
    </section>
  );
}
