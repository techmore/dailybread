import { Materials } from "./materials.jsx";
import { Phase2 } from "./phase2.jsx";
import React, { useState } from "react";
import { batch } from "./batch.mjs";
import { stamp } from "./trials.mjs";
import { ingredients, names } from "./plan.mjs";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
const duration = (m) =>
  [
    Math.floor(m / 60) ? Math.floor(m / 60) + " hr" : "",
    m % 60 ? (m % 60) + " min" : "",
  ]
    .filter(Boolean)
    .join(" ") || "0 min";
const grams = (n) => Number(n.toFixed(1)).toLocaleString("en-US") + " g";
const kg = (n) => (n / 1000).toFixed(3) + " kg";

export function Batch({ d, set, stats, money, Num }) {
  const products = ["Large", "Small", d.packSize + "-packs"];
  const [pos, select] = useState(0);
  const mode = d.batchMode ?? "trial",
    actual = mode !== "trial",
    day = actual ? Number(mode) : 2;
  const q = actual
    ? day === 2
      ? d.qty.map((n, i) => n + d.orders[2][i])
      : d.orders[day]
    : (d.batchQty ?? [6, 0, 0]);
  const change = (patch) => {
    set({ ...d, ...patch });
    select(0);
  };
  const trial = (qty) => change({ batchMode: "trial", batchQty: qty });
  const edit = (i, v) => trial(q.map((n, j) => (i === j ? v : n)));
  const b = batch(d, q, day, actual);
  const index = Math.min(pos, (b?.loads.length || 1) - 1),
    l = b?.loads[index];
  const setting = (k, label, i = null, min = 0, max = 180, step = 1) => (
    <label key={label}>
      {label}
      <Num
        label={label}
        value={i == null ? d[k] : d[k][i]}
        min={min}
        max={max}
        step={step}
        on={(v) =>
          change({
            [k]: i == null ? v : d[k].map((x, j) => (j === i ? v : x)),
            checks: {},
            weekSteps: {},
          })
        }
      />
    </label>
  );
  const phase = new URLSearchParams(location.search).get("phase") === "2";
  const nav = (
    <div className="phasebar">
      <a aria-current={!phase ? "page" : undefined} href="?view=batch">
        Batch iterator
      </a>
      <a aria-current={phase ? "page" : undefined} href="?view=batch&phase=2">
        Phase 2 · Rack & home oven
      </a>
    </div>
  );
  if (phase)
    return (
      <>
        {nav}
        <Phase2 {...{ d, set, Num, money, stats }} />
      </>
    );
  return (
    <div className="batches">
      {nav}
      <section className="mixbar">
        <div className="switch">
          {[
            ["trial", "Try a batch"],
            ["0", "Sunday"],
            ["1", "Tuesday"],
            ["2", "Friday + Saturday"],
          ].map(([id, name]) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => change({ batchMode: id })}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="mix">
          {products.map((name, i) => (
            <div key={i}>
              <small>{name}</small>
              <div className="step">
                <button
                  disabled={q[i] === 0}
                  aria-label={"Remove " + name}
                  onClick={() => edit(i, q[i] - 1)}
                >
                  <Minus size={17} />
                </button>
                <Num
                  label={name + " quantity"}
                  value={q[i]}
                  min={0}
                  max={400}
                  step={1}
                  on={(v) => edit(i, v)}
                />
                <button
                  disabled={q[i] >= 400}
                  aria-label={"Add " + name}
                  onClick={() => edit(i, q[i] + 1)}
                >
                  <Plus size={17} />
                </button>
              </div>
            </div>
          ))}
          <div>
            <small>Large loaf presets</small>
            <div className="choices">
              {[6, 12, 17].map((n) => (
                <button
                  key={n}
                  className="light"
                  onClick={() => trial([n, 0, 0])}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p>
          {actual
            ? "Live quantities from Week. Editing a count starts a separate trial."
            : "Friday trial with Saturday pickup. Starter reserve covers a repeat of this batch."}{" "}
          Your orders stay unchanged.{" "}
          <a href="?view=week">Edit weekly orders →</a>
        </p>
      </section>
      {!b ? (
        <section>
          <h2>No loaves or rolls planned</h2>Choose a preset or add a quantity
          above.
        </section>
      ) : (
        <>
          {stats([
            ["Dough", kg(b.total)],
            ["Ripe starter", grams(b.grams[2])],
            ["Bake time", duration(b.baking)],
            ["Cool per load", duration(b.cooling)],
          ])}
          <div className="layout">
            <div>
              <section>
                <small>
                  {d.oven ? "Toaster" : "Home"} oven · {b.loads.length} loads ·{" "}
                  {money(b.gross)} at sellout
                </small>
                <h2>
                  {stamp(b.pre)} to {stamp(b.ready)}
                </h2>
                <p>
                  {duration(b.elapsed)} from preheat to final cooling. Includes{" "}
                  {duration(d.preheatMin)} preheat and {duration(b.gaps)}{" "}
                  between loads. Each load cools while the next bakes.
                </p>
                <div className="loadnav">
                  <button
                    className="light"
                    disabled={!index}
                    aria-label="Previous load"
                    onClick={() => select(index - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <strong>
                    Load {index + 1} of {b.loads.length}
                  </strong>
                  <button
                    className="light"
                    disabled={index === b.loads.length - 1}
                    aria-label="Next load"
                    onClick={() => select(index + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div className="focusload" aria-live="polite">
                  <h3>
                    {l.count} ×{" "}
                    {["large loaf", "small loaf", d.packSize + "-pack"][l.i]}
                  </h3>
                  <p>
                    {grams(l.mass)} dough · {grams(l.grams[2])} starter ·{" "}
                    {l.racks} racks in use at unloading
                  </p>
                  <div className="formula">
                    {["Oven in", "Oven out", "Cool by"].map((name, i) => (
                      <span key={i}>
                        {name}
                        <b>{stamp([l.at, l.out, l.ready][i])}</b>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="loadlist">
                  {b.loads.map((v, i) => (
                    <button
                      key={i}
                      aria-pressed={i === index}
                      onClick={() => select(i)}
                    >
                      <b>
                        {i + 1}. {v.count} {["large", "small", "packs"][v.i]}
                      </b>
                      <span>
                        {stamp(v.at)} → {stamp(v.out)}
                      </span>
                      <span>Cool by {stamp(v.ready)}</span>
                    </button>
                  ))}
                </div>
                {b.flags.map((f, i) => (
                  <p className="warn" key={i}>
                    {f}
                  </p>
                ))}
              </section>
              <Materials {...{ d, set, money, batches: [b] }} />
              <section>
                <small>
                  {stamp(b.steps.find((s) => s.name === "Feed starter").a)} ·
                  Starter build
                </small>
                <h2>Build {grams(b.seed * 11)} at 1:5:5</h2>
                <p>
                  Mix {grams(b.seed)} mature starter with {grams(5 * b.seed)}{" "}
                  flour and {grams(5 * b.seed)} water. Use {grams(b.grams[2])}{" "}
                  at peak and hold back {grams(b.seed * 11 - b.grams[2])}.
                  Verify the rise over the planned {b.feedHours.toFixed(2)}{" "}
                  hours.
                </p>
                <h3>
                  {stamp(b.steps.find((s) => s.name === "Mix dough").a)} · Mix
                </h3>
                <div className="formula">
                  {ingredients.map((name, i) => (
                    <span key={name}>
                      {name}
                      <b>{grams(b.grams[i])}</b>
                    </span>
                  ))}
                </div>
                <p>
                  Feed flour and water are separate. Shape at{" "}
                  {stamp(
                    b.steps.find((s) => s.name === "Shape and refrigerate").a,
                  )}{" "}
                  and chill for approximately {b.cold.toFixed(1)}–
                  {b.longest.toFixed(1)} hours. Check the dough before each
                  load.
                </p>
              </section>
            </div>
            <aside>
              <section>
                <h2>Set out before mixing</h2>
                <div className="line">
                  Bulk dough<b>{b.gear.tubs} × 18 qt</b>
                </div>
                <p>
                  Divide evenly, about {kg(b.total / b.gear.tubs)} per covered
                  tub. Allow up to 6 kg per tub.
                </p>
                <div className="line">
                  Starter build<b>{b.gear.starter} × 8 qt</b>
                </div>
                <p>
                  About {grams((b.seed * 11) / b.gear.starter)} per tub. Plan
                  for expansion and verify fill height.
                </p>
                <div className="line">
                  9 × 5 in pans<b>{b.gear.large}</b>
                </div>
                <div className="line">
                  8½ × 4½ in pans<b>{b.gear.small}</b>
                </div>
                <div className="line">
                  Sheet trays for rolls<b>{b.gear.sheets}</b>
                </div>
                <p>
                  Trial sizes. Check pan volume and refrigerator clearance
                  before scaling.
                </p>
                <h3>
                  {b.racks} cooling {b.racks === 1 ? "rack" : "racks"} at peak
                </h3>
                <p>
                  Allow four loaves or twelve rolls per{" "}
                  <a href="https://www.webstaurantstore.com/bakers-lane-16-716-x-24-12-stainless-steel-footed-wire-cooling-rack-for-full-size-sheet-pan/176CRKFULLSS.html">
                    Baker’s Lane full-size wire rack
                  </a>
                  . Reuse only once completely cool. Allow {b.gear.racks} racks
                  if nothing moves until packing.
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
      <details>
        <summary>Oven capacity & timing · shared with Week</summary>
        <p>
          Changing these settings resets production checks. Edit first bake time
          in <a href="?view=week">Week</a>.
        </p>
        <div className="assumptions">
          {setting("capacity", "Large per load", d.oven, 1, 40)}
          {setting("smallCapacity", "Small per load", d.oven, 1, 40)}
          {setting("packs", "Packs per load", d.oven, 1, 40)}
          {names.map((n, i) => setting("minutes", n + " · min", i, 1))}
          {setting("gap", "Gap · min", null, 0, 120)}
          {setting("preheatMin", "Preheat · min")}
          {setting("coolHours", "Cooling · hr", null, 0, 12, 0.25)}
        </div>
      </details>
    </div>
  );
}
