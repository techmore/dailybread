import { Breakfast } from "./breakfast.jsx";
import { ROI } from "./roi.jsx";
import { closeMarket } from "./roi.mjs";
import { Prep } from "./prep.jsx";
import { Materials } from "./materials.jsx";
import { Batch } from "./batch.jsx";
import { Trials } from "./trials.jsx";
import { weekly, refreshPrices, eightPacks } from "./plan.mjs";
import { Week } from "./week.jsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Coffee,
  CalendarDays,
  Layers,
  ClipboardList,
  Wheat,
  Store,
  Clock3,
  ChartNoAxesCombined,
  Scale,
  ArrowRight,
  Printer,
  Minus,
  Plus,
  BookOpen,
} from "lucide-react";
import { defaults, plan, names, ingredients, sum } from "./plan.mjs";
import css from "./bakery.css?inline";
document.head.appendChild(document.createElement("style")).textContent = css;
const money = (x) =>
  x.toLocaleString("en-US", { style: "currency", currency: "USD" });
const g = (x) => Number(x.toFixed(1)).toLocaleString("en-US") + " g";
function time(m) {
  m = Math.round(m);
  const date = new Date(Date.UTC(2026, 0, 2, 0, m));
  return date.toLocaleString("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}
const key = "dailybread.shop.v1";
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return defaults;
    return eightPacks(
      refreshPrices({
        ...defaults,
        ...saved,
        rate:
          saved.rate === 0.17 && !saved.rateVersion
            ? defaults.rate
            : (saved.rate ?? defaults.rate),
        rateVersion: 1,
        menuRevision: saved.menuRevision ?? 1,
        packSize: saved.packSize ?? 4,
        smallCapacity:
          saved.smallCapacity ?? saved.capacity ?? defaults.smallCapacity,
      }),
    );
  } catch {
    return defaults;
  }
}
function Bread({ i }) {
  const rolls = i === 2,
    small = i === 1;
  return (
    <svg className="bread" viewBox="0 0 130 96" aria-hidden="true">
      <ellipse cx="65" cy="79" rx="52" ry="8" fill="#673c22" opacity=".14" />
      <g stroke="#743b1e" strokeWidth="1.6" strokeLinejoin="round">
        {rolls ? (
          [
            [16, 22],
            [59, 20],
            [29, 43],
            [72, 40],
          ].map(([x, y]) => (
            <g key={x} transform={"translate(" + x + " " + y + ")"}>
              <path
                fill="#c67832"
                d="M1 25Q-2 4 20 2Q44 -1 46 22Q47 36 24 37Q3 38 1 25Z"
              />
              <path
                fill="#edac55"
                stroke="none"
                d="M3 19Q8 -3 34 7Q47 19 29 24Q5 32 3 19"
              />
              <path
                fill="none"
                stroke="#ffe2a1"
                strokeWidth="3"
                d="M10 15q4 -6 11 -6"
              />
            </g>
          ))
        ) : (
          <g transform={small ? "translate(12 10) scale(.82 .88)" : ""}>
            <path
              fill="#c4722f"
              d="M11 48Q10 25 45 18L75 12Q106 7 118 36L114 61Q109 71 53 82L21 78Q13 76 11 48Z"
            />
            <path
              fill="#e9a44f"
              d="M11 49Q10 24 45 17L75 12Q106 7 118 36L55 53Q31 46 11 49Z"
            />
            <path
              fill="#e59b4c"
              d="M12 52Q22 24 45 37Q59 43 54 81L23 78Q14 77 12 52Z"
            />
            {[0, 1, 2].map((n) => (
              <path
                key={n}
                transform={"translate(" + n * 18 + " " + -n * 4 + ")"}
                fill="#ffe5ad"
                d="M31 25Q56 14 70 44Q50 26 31 25Z"
              />
            ))}
            {Array.from({ length: 15 }, (_, j) => (
              <path
                key={j}
                strokeWidth="1"
                opacity=".5"
                d={"M" + (59 + j * 3.6) + " " + (76 - j * 1.04) + "l2 -8"}
              />
            ))}
            <path
              fill="none"
              stroke="#ffce83"
              strokeWidth="3"
              d="M18 54Q24 39 35 41"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
function Num({ value, on, min = 0, max = 9999, step = 0.01, label, locked }) {
  const [raw, set] = useState(null);
  return (
    <input
      disabled={locked}
      aria-label={label}
      type="number"
      min={min}
      max={max}
      step={step}
      value={raw ?? value}
      onChange={(e) => {
        const v = e.target.value;
        set(v);
        if (v !== "" && +v >= min && +v <= max)
          on(step === 1 ? Math.floor(+v) : +v);
      }}
      onBlur={() => set(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.target.blur();
      }}
    />
  );
}
const tabs = [
    "Store",
    "Process",
    "Recipe",
    "Costs",
    "Trials",
    "Week",
    "Batch",
    "Scale",
    "Prep",
    "Breakfast",
  ],
  icons = [
    Store,
    Clock3,
    BookOpen,
    Scale,
    ClipboardList,
    CalendarDays,
    Layers,
    ChartNoAxesCombined,
    ClipboardList,
    Coffee,
  ];
const ovenNames = ["Full-size oven", "Toaster oven"];
function Bakery() {
  const [d, set] = useState(read),
    [saved, save] = useState(true);
  const active = tabs.findIndex(
    (t) => t.toLowerCase() === new URLSearchParams(location.search).get("view"),
  );
  const page = active < 0 ? 0 : active;
  const p = plan(d),
    { loads, grams, seed } = p,
    last = loads.at(-1);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(d));
    } catch {
      save(false);
    }
  }, [d]);
  function update(k, v, i) {
    const val = i == null ? v : d[k].map((x, j) => (j === i ? v : x));
    set({
      ...d,
      [k]: val,
      calibration:
        ["heat", "power"].includes(k) && i === 0 ? "" : d.calibration,
      checks: [
        "notes",
        "checks",
        "sold",
        "price",
        "cooled",
        "bag",
        "packsUSD",
        "waterUSD",
        "dollopG",
        "rate",
        "labor",
        "wage",
        "goal",
        "hourLimit",
        "sessions",
        "sell",
        "extraMin",
        "pickupMinutes",
        "coolHours",
        "maxCold",
        "preheatMin",
        "gapKW",
        "days",
        "loss",
        "slice",
        "portions",
        "solar",
        "solarCost",
        "nextGood",
        "nextKWh",
        "nextCapacity",
        "upgrade",
        "minutesSaved",
        "sessions",
        "power",
        "heat",
      ].includes(k)
        ? d.checks
        : {},
    });
  }
  function field(k, label, i = null, min = 0, max = 9999, step = 0.01) {
    return (
      <Num
        locked={k === "price" && d.sold[i] > 0}
        {...{ label, min, max, step }}
        value={i == null ? d[k] : d[k][i]}
        on={(v) => update(k, v, i)}
      />
    );
  }
  const row = (k, label, ...args) => (
    <label key={label}>
      {label}
      {field(k, label, ...args)}
    </label>
  );
  function stepper(k, i) {
    const n = d[k][i],
      min = k === "qty" ? d.sold[i] : 0,
      max = k === "qty" ? 200 : d.qty[i];
    const label = names[i] + (k === "qty" ? " planned" : " sold");
    return (
      <div className="step">
        <button
          aria-label={"Decrease " + label}
          disabled={n <= min}
          onClick={() => update(k, n - 1, i)}
        >
          <Minus size={15} />
        </button>
        {field(k, label, i, min, max, 1)}
        <button
          aria-label={"Increase " + label}
          disabled={n >= max}
          onClick={() => update(k, n + 1, i)}
        >
          <Plus size={15} />
        </button>
      </div>
    );
  }
  const stats = (rows) => (
    <div className="stats">
      {rows.map(([a, b]) => (
        <div key={a}>
          <small>{a}</small>
          <strong>{b}</strong>
        </div>
      ))}
    </div>
  );
  const check = (id, txt) => (
    <label className="check">
      <input
        type="checkbox"
        checked={!!d.checks[id]}
        onChange={(e) =>
          update("checks", { ...d.checks, [id]: e.target.checked })
        }
      />
      {txt}
    </label>
  );
  const formula = (arr) => (
    <div className="formula">
      {arr.map((x, i) => (
        <span key={i}>
          {ingredients[i]} <b>{g(x)}</b>
        </span>
      ))}
    </div>
  );
  const ovens = (
    <div className="switch">
      {ovenNames.map((name, i) => (
        <button
          key={i}
          aria-pressed={i === d.oven}
          onClick={() => update("oven", i)}
        >
          {name}
        </button>
      ))}
    </div>
  );
  const print = (
    <button className="light print" onClick={() => window.print()}>
      <Printer size={16} /> Print
    </button>
  );
  const weekend = weekly(d).find((b) => b.i === 2)?.loads || [];
  const clear = () => {
    if (
      confirm(
        "Start a new Saturday? This banks the market’s equipment reserve and clears sales, checks and oven notes. Previously locked default loaf prices will update to the new menu.",
      )
    )
      set(
        eightPacks(
          refreshPrices({
            ...closeMarket(d),
            checks: {},
            weekSteps: {},
            notes: "",
          }),
        ),
      );
  };
  return (
    <>
      <header>
        <div>
          <a className="brand" href="?view=store">
            <Wheat /> Daily Bread
          </a>
          <nav>
            {tabs.map((t, i) => {
              const Icon = icons[i];
              return (
                <a
                  key={i}
                  aria-current={i === page ? "page" : undefined}
                  href={"?view=" + t.toLowerCase()}
                >
                  <Icon size={17} />
                  {t}
                </a>
              );
            })}
          </nav>
        </div>
      </header>
      <main>
        <div className="top">
          <div>
            <small>Saturday market &nbsp; / &nbsp; {tabs[page]}</small>
            <h1>
              {
                [
                  "Saturday bake sale",
                  "Friday bake plan",
                  "Honey butter sourdough",
                  "Batch economics",
                  "Oven trials",
                  "Weekly orders",
                  "Batch calculator",
                  "Oven payback & savings",
                  "Home bakery preparation",
                  "Sourdough Kaiser rolls",
                ][page]
              }
            </h1>
          </div>
          {print}
        </div>
        {!saved && (
          <p className="warn">
            Storage unavailable. Changes will be lost on navigation. Print this
            view first.
          </p>
        )}
        {page === 9 && <Breakfast {...{ d, set, money, stats, Num }} />}
        {page === 7 && <ROI {...{ d, set, p, money, stats, Num }} />}
        {page === 8 && <Prep d={d} set={set} />}
        {page === 6 && <Batch {...{ d, set, stats, money, Num }} />}
        {page === 5 && <Week {...{ d, set, money, stats, row }} />}
        {page === 4 && <Trials {...{ d, p, set, row, money, stats }} />}
        {page === 0 && (
          <>
            <a className="notice" href="?view=batch&phase=2">
              Plan by oven load · Timing, rack space and ingredient costs →
            </a>
            <a className="notice" href="?view=week">
              Plan weekly orders around work · {money(d.goal)} monthly sales
              goal →
            </a>
            {stats([
              ["Sales so far", money(p.sales)],
              ["If sold out", money(p.gross)],
              ["Left to sell", sum(d.qty) - sum(d.sold) + " units"],
              ["Oven loads", loads.length],
            ])}
            <div className="layout">
              <section>
                <h2>Market menu</h2>
                <p>
                  <a href="?view=scale#fund">
                    Equipment fund · {money((d.roi?.reserve ?? 1) * d.sold[0])}{" "}
                    this market →
                  </a>
                </p>
                <p>
                  <a href="?view=prep">
                    Before selling · PA home bakery checklist →
                  </a>
                </p>
                <a href="?view=trials">
                  Wednesday oven test · plan Friday loads →
                </a>
                <p>
                  Set prices before selling. Each price locks at the first sale.
                  One pack of {d.packSize} rolls counts as a sale unit.{" "}
                  {d.qty[2]} packs = {d.qty[2] * d.packSize} rolls.
                </p>
                {d.packSize === 4 && (
                  <div className="warn">
                    <p>
                      {d.sold[2]
                        ? "Recorded four-pack sales stay locked until the next market."
                        : "An odd number of four-packs leaves a half pack. Confirm rounding before switching."}
                    </p>
                    <button
                      className="light"
                      disabled={!!d.sold[2]}
                      onClick={() => {
                        if (
                          confirm(
                            "Use $10 eight-packs of 75 g buns? Round each partial pack up to a full eight-pack, including trial and weekly quantities.",
                          )
                        )
                          set(eightPacks(d, true));
                      }}
                    >
                      Switch to eight-packs before selling
                    </button>
                  </div>
                )}
                {names.map((name, i) => (
                  <article key={i}>
                    <div className="product">
                      <Bread i={i} />
                      <div>
                        <h3>{name}</h3>
                        <p>
                          {i === 2
                            ? d.packSize + " × " + g(d.roll)
                            : g(p.weights[i])}{" "}
                          dough · {d.qty[i] - d.sold[i]} left
                        </p>
                      </div>
                    </div>
                    <div className="controls">
                      <div>
                        <small>Price $</small>
                        {field("price", name + " price", i)}
                      </div>
                      <div>
                        <small>Plan</small>
                        {stepper("qty", i)}
                      </div>
                      <div>
                        <small>Sold</small>
                        {stepper("sold", i)}
                      </div>
                    </div>
                  </article>
                ))}
                <div className="foot">
                  <span>Later menu</span> Burger buns · Thin, airy breakfast
                  sandwich rounds
                </div>
              </section>
              <aside>
                <section className="dark">
                  <small>Friday · combined pickups</small>
                  <h2>{weekend.length} oven loads</h2>
                  <p>
                    {ovenNames[d.oven]} · {d.capacity[d.oven]} large or{" "}
                    {d.smallCapacity[d.oven]} small per load
                  </p>
                  {weekend.map((l, j) => (
                    <div className="line" key={j}>
                      <span>
                        {time(l.start - d.start * 60 + d.ovenAt * 60)}
                      </span>
                      <b>
                        {l.count} ×{" "}
                        {["large", "small", d.packSize + "-pack"][l.i]}
                      </b>
                    </div>
                  ))}
                  <a className="cta" href="?view=week">
                    Open weekly plan <ArrowRight size={18} />
                  </a>
                </section>
                <section>
                  <h2>At sellout</h2>
                  {[
                    ["Ingredients", p.food],
                    ["Packaging", p.bags],
                    ["Electricity", p.power],
                    ["Direct costs", p.direct],
                  ].map(([k, x]) => (
                    <div key={k} className="line">
                      {k}
                      <b>{money(x)}</b>
                    </div>
                  ))}
                  <p>Excludes overhead, fees and taxes.</p>
                  <a href="?view=costs">Edit cost estimates →</a>
                </section>
              </aside>
            </div>
            <button className="light" onClick={clear}>
              Start next Saturday
            </button>
          </>
        )}
        {page === 1 && (
          <>
            {" "}
            <a className="notice" href="?view=week">
              This same-day example can overlap work. Use Week for the
              after-work cold proof plan →
            </a>
            {stats([
              ["Total dough", g(p.total)],
              ["Ripe starter", g(grams[2])],
              ["Oven loads", loads.length],
              ["Last bake out", last ? time(last.end) : "—"],
            ])}
            <div className="layout">
              <div>
                {!last ? (
                  <section>
                    <a href="?view=store">Plan a quantity in Store first →</a>
                  </section>
                ) : (
                  <>
                    <section>
                      <small>{time(loads[0].mix - d.ripe * 60)}</small>
                      <h2>Build the starter</h2>
                      {check(
                        "feed",
                        "Mix " +
                          seed +
                          " g mature starter + " +
                          seed * 5 +
                          " g flour + " +
                          seed * 5 +
                          " g water.",
                      )}
                      <p>
                        1:5:5 by weight yields {g(seed * 11)}. Use {g(grams[2])}{" "}
                        at peak and keep about {g(seed * 11 - grams[2])}. Adjust
                        the feed time to your starter’s actual rise. Portion for
                        each mix and chill later portions if needed.
                      </p>
                      <h3>Weigh for all loads</h3>
                      {formula(grams)}
                      <p>
                        Set aside another {g(p.brush)} Kirkland for brushing (
                        {g(p.brush + grams[3])} total including dough),{" "}
                        {p.oil.toFixed(1)} mL oil for greasing and{" "}
                        {g(p.serving)} Kerrygold for serving.{" "}
                        <a href="?view=costs">Adjust amounts →</a>
                      </p>
                      <p>
                        These amounts include ripe starter. Count the feed flour
                        and water only in the build above.
                      </p>
                    </section>
                    <section>
                      <h2>Mix, proof & bake</h2>
                      <p>
                        Stagger mixes so each load gets its own proof. Split
                        heavy loads across bowls if needed. Allow 20 minutes
                        each for mixing and shaping. Use the dough’s rise and
                        feel to adjust the clock.
                      </p>
                      {loads.map((l, j) => (
                        <div className="load" key={j}>
                          <small>
                            Load {j + 1} · {g(l.mass)}
                          </small>
                          <h3>
                            {l.count} × {names[l.i].toLowerCase()}
                            {l.i === 2
                              ? " " +
                                d.packSize +
                                "-pack (" +
                                l.count * d.packSize +
                                " rolls)"
                              : ""}
                          </h3>
                          {formula(l.grams)}
                          <p>
                            Grease with {l.oil.toFixed(1)} mL olive oil. Allow{" "}
                            {g(l.brush)} melted Kirkland per coat for this load.
                          </p>
                          {check(
                            j + "m",
                            time(l.mix) +
                              " · Mix, then bulk ferment. Fold early for strength.",
                          )}
                          {check(
                            j + "s",
                            time(l.shape) +
                              " · Divide at " +
                              g(l.i === 2 ? d.roll : p.weights[l.i]) +
                              ", shape and proof until puffy.",
                          )}
                          {check(
                            j + "in",
                            time(l.start) +
                              (l.brush
                                ? " · Brush lightly with Kirkland and bake."
                                : " · Start baking."),
                          )}
                          {check(
                            j + "turn",
                            time((l.start + l.end) / 2) +
                              (d.middle && l.brush
                                ? " · Rotate and brush again."
                                : " · Rotate pans."),
                          )}
                          {check(
                            j + "out",
                            time(l.end) +
                              (l.brush
                                ? " · Remove, brush warm tops and cool on racks."
                                : " · Remove and cool on racks."),
                          )}
                        </div>
                      ))}
                    </section>
                    <section>
                      <h2>Cool & pack</h2>
                      {last.end + 180 > 1440 + d.pickup * 60 && (
                        <p className="warn">
                          Less than three hours for cooling before pickup. Start
                          earlier or reduce the batch.
                        </p>
                      )}
                      {last.end >= 1440 && (
                        <p className="warn">
                          This plan runs into Saturday or later.
                        </p>
                      )}
                      {check(
                        "cool",
                        "Cool completely on racks before bagging. Weigh a cooled sample of each size.",
                      )}
                      {check(
                        "sell",
                        time(1440 + d.pickup * 60) +
                          " · Set out " +
                          d.qty[0] +
                          " large, " +
                          d.qty[1] +
                          " small and " +
                          d.qty[2] +
                          " packs of " +
                          d.packSize +
                          ".",
                      )}
                      {p.serving > 0 &&
                        check(
                          "serve",
                          "Serve " +
                            g(d.dollopG) +
                            " Kerrygold per loaf or roll pack.",
                        )}
                      <a href="?view=store">Record sales →</a>
                    </section>
                  </>
                )}
              </div>
              <aside>
                <section>
                  <h2>Oven setup</h2>
                  {ovens}
                  <p>
                    Trial layout · Test empty pans for clearance and airflow.
                    Compare browning front to back and between racks.
                  </p>
                  {d.oven === 0 && (
                    <div className="switch">
                      {[6, 8].map((n) => (
                        <button
                          key={n}
                          aria-pressed={d.capacity[0] === n}
                          onClick={() => update("capacity", n, 0)}
                        >
                          2 rows of {n / 2}
                        </button>
                      ))}
                    </div>
                  )}
                  {row("capacity", "Large per load", d.oven, 1, 40, 1)}
                  {row("smallCapacity", "Small per load", d.oven, 1, 40, 1)}
                  {row("packs", "Roll packs per load", d.oven, 1, 40, 1)}
                  <p>
                    One product per load. For a two-load trial, plan up to{" "}
                    {d.capacity[d.oven]} large and {d.smallCapacity[d.oven]}{" "}
                    small with no rolls.
                  </p>
                </section>
                <section>
                  <h2>Timing estimates</h2>
                  <p>
                    Preheat before the first bake. Use your tested temperature
                    for each pan and oven. Times use a 24-hour clock for inputs.
                  </p>
                  {row("start", "Friday first bake · hour", null, 0, 23, 1)}
                  {row("ripe", "Starter rise · hr", null, 1, 24)}
                  {row("bulk", "Bulk · hr", null, 1, 24)}
                  {row("proof", "Final proof · hr", null, 0.25, 24)}
                  {names.map((n, i) =>
                    row("minutes", n + " · min", i, 1, 180, 1),
                  )}
                  {row("gap", "Between loads · min", null, 0, 120, 1)}
                  {row("pickup", "Saturday pickup · hour", null, 0, 23, 1)}
                  <p>Changing production settings clears process checks.</p>
                </section>
                <section>
                  <h2>Oven trial notes</h2>
                  <p>
                    <a href="?view=trials">Log a bake and Vue readings →</a>
                  </p>
                  <textarea
                    aria-label="Oven notes"
                    value={d.notes}
                    placeholder="Pan spacing, temperature, browning on each rack, actual kWh…"
                    onChange={(e) => update("notes", e.target.value)}
                  />
                </section>
              </aside>
            </div>
          </>
        )}
        {page === 2 && (
          <>
            {stats([
              ["Large dough", g(p.weights[0])],
              ["Hydration", p.hydration.toFixed(1) + "%"],
              ["Added salt", p.salt.toFixed(1) + "%"],
              [d.packSize + "-pack", g(p.weights[2])],
            ])}
            <div className="layout">
              <div>
                <section>
                  <h2>One dough, three sizes</h2>
                  <p>
                    Edit the large formula in grams. The small loaf and
                    individual rolls scale with it.
                  </p>
                  <div className="grid">
                    <b>Ingredient</b>
                    <b>Large</b>
                    <b>Small</b>
                    <b>1 roll</b>
                    {ingredients.map((n, i) => (
                      <React.Fragment key={i}>
                        <span>{n}</span>
                        {field("recipe", n, i, i < 3 ? 1 : 0)}
                        <span>{g(p.parts(d.small)[i])}</span>
                        <span>{g(p.parts(d.roll)[i])}</span>
                      </React.Fragment>
                    ))}
                  </div>
                  {row("small", "Small loaf dough · g", null, 1)}
                  {row("roll", "One roll dough · g", null, 1)}
                  <p>
                    Percentages include the flour and water in equal-parts
                    starter. Honey and butter are separate.
                  </p>
                  {p.salt > 2.2 && (
                    <p className="warn">
                      Salt is high. Try{" "}
                      {g((d.recipe[0] + d.recipe[2] / 2) * 0.02)} for 2%.
                    </p>
                  )}
                </section>
                <section>
                  <h2>First test bake</h2>
                  <p>
                    Start with 340 g water per 500 g flour. Add up to 20 g more
                    gradually if the dough needs it. Record the actual amount
                    above. Work in softened butter after the dough gains
                    strength.
                  </p>
                  <p>
                    Four tablespoons of butter and 40 g honey give a tender,
                    lightly sweet loaf. Watch the crust as it browns. The 11 g
                    of added salt excludes salt in the butter. For a milder
                    loaf, try 10 g.
                  </p>
                  <a href="https://www.kingarthurbaking.com/pro/reference/salt">
                    King Arthur baking reference ↗
                  </a>
                </section>
              </div>
              <aside>
                <section>
                  <h2>Bag fit test</h2>
                  <p>
                    Try clear food-grade gusseted bags for a soft crust. Start
                    with a 9 × 5 inch pan for the large and an 8½ × 4½ for the
                    small. Check the rise before committing to either size.
                    Sizes below are samples in inches, width × depth × length.
                  </p>
                  {names.map((n, i) => (
                    <div className="line" key={i}>
                      {n}
                      <b>{["7 × 4 × 18", "6 × 4 × 15", "8 × 4 × 12"][i]}</b>
                    </div>
                  ))}
                  <p>
                    Measure the widest part of each cooled loaf. Try the rolls
                    in two rows. Leave room to twist and tie without crushing
                    the top.
                  </p>
                  <a href="https://www.clearbags.com/packaging/food-safe-packaging/bread-bags">
                    Compare bread bags ↗
                  </a>
                </section>
                <section>
                  <h2>Cooled weights</h2>
                  <p>
                    <a href="?view=week#sizes">
                      Estimate sandwiches and leftovers →
                    </a>
                  </p>
                  <p>
                    Enter actual grams per sale unit, including all {d.packSize}{" "}
                    rolls without the bag. Zero means unmeasured.
                  </p>
                  {names.map((n, i) => (
                    <div key={i}>
                      {row("cooled", n, i)}
                      {d.cooled[i] > 0 && (
                        <p>
                          {money((d.price[i] * 100) / d.cooled[i])} per 100 g
                          baked
                        </p>
                      )}
                    </div>
                  ))}
                </section>
              </aside>
            </div>
          </>
        )}
        {page === 3 && (
          <>
            {stats([
              ["Sellout sales", money(p.gross)],
              ["Direct costs", money(p.direct)],
              ["Electricity", money(p.power)],
              ["Sales so far", money(p.sales)],
            ])}
            <div className="layout">
              <div>
                <section>
                  <h2>Price per sale unit</h2>
                  <p>
                    Includes ingredients, bag and power allocated by dough
                    weight. Contribution is before labor and overhead.
                  </p>
                  <div className="grid">
                    <b>Product</b>
                    <b>Price $</b>
                    <b>Cost</b>
                    <b>Contrib.</b>
                    {names.map((n, i) => (
                      <React.Fragment key={i}>
                        <span>{i === 2 ? d.packSize + " rolls" : n}</span>
                        {field("price", n + " price", i)}
                        <span>{money(p.unit[i])}</span>
                        <span>{money(d.price[i] - p.unit[i])}</span>
                      </React.Fragment>
                    ))}
                  </div>
                  <p>
                    Current gross sales are {money(p.sales)}. Costs are shown
                    separately. Figures exclude rent, fees, taxes, waste and
                    equipment.
                  </p>
                </section>
                <Materials
                  {...{ d, set, money, batches: [p], title: "Saturday store" }}
                />
                <section>
                  <h2>Compare ovens</h2>
                  <p>
                    <a href="?view=trials">Calibrate with Emporia Vue →</a>{" "}
                    {d.calibration}
                  </p>
                  {ovens}
                  <p>
                    Same menu and bake times. Enter average kW while baking and
                    one preheat per oven. Replace estimates with measured use
                    after the trial.
                  </p>
                  {row("rate", "Electricity · $/kWh", null, 0, 10, 0.001)}
                  {p.ovens.map((o, i) => (
                    <div className="load" key={i}>
                      <h3>
                        {ovenNames[i]} · {money(o.power)}
                      </h3>
                      <p>
                        {o.runs} loads · {o.minutes} min including gaps ·{" "}
                        {o.kwh.toFixed(2)} kWh
                      </p>
                      {row("power", "Average kW", i)}
                      {row("heat", "Preheat kWh", i)}
                      {row("gapKW", "Average kW during gaps", i)}
                      {row("capacity", "Large per load", i, 1, 40, 1)}
                      {row("smallCapacity", "Small per load", i, 1, 40, 1)}
                      {row("packs", "Roll packs per load", i, 1, 40, 1)}
                    </div>
                  ))}
                  <p>
                    Time excludes preheat. Gap power defaults to zero until
                    measured.
                  </p>
                </section>
              </div>
              <aside>
                <section>
                  <h2>Costco · line totals ($)</h2>
                  <p>
                    Enter the total paid for each line. Flour covers three 12 lb
                    bags. Starter is equal parts flour and water.
                  </p>
                  {[
                    "King Arthur flour · 36 lb",
                    "Kirkland honey · 5 lb",
                    "Diamond Crystal iodized salt · 4 lb",
                    "Kirkland salted butter · 4 lb",
                    "Kerrygold salted · 2 lb",
                    "Kirkland olive oil · 3 L",
                  ].map((n, i) => row("packsUSD", n, i))}
                  {row("waterUSD", "Water · $/kg")}
                  <p>
                    Cart {money(sum(d.packsUSD.slice(0, 5)))} plus oil ·{" "}
                    {money(sum(d.packsUSD))} total.
                  </p>
                </section>
                <section>
                  <h2>Finishing & serving</h2>
                  <p>
                    Trial amounts per large loaf, scaled by dough weight. Oil is
                    for greasing. Brushing butter is extra.
                  </p>
                  {row("oilML", "Oil · mL")}
                  {row("brushG", "Kirkland · g per coat")}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={d.middle}
                      onChange={(e) => update("middle", e.target.checked)}
                    />
                    Brush at rotation too
                  </label>
                  {row("dollopG", "Kerrygold · g per sale unit")}
                  <p>
                    One dollop per loaf or roll pack · {money(p.perDollop)}{" "}
                    each. Enter zero to skip.
                  </p>
                </section>
                <section>
                  <h2>Bag & label · $</h2>
                  {names.map((n, i) => row("bag", n, i))}
                </section>
                <section>
                  <h2>Active work</h2>
                  {row("labor", "Hours per market")}
                </section>
              </aside>
            </div>
          </>
        )}
        <footer>
          Daily Bread ·{" "}
          {saved ? "Saved on this browser only" : "Storage unavailable"} · Trial
          estimates
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<Bakery />);
