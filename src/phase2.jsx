import { Materials } from "./materials.jsx";
import React from "react";
import {
  simulate,
  phaseDefaults,
  gearList,
  loadQty,
  sizeTrial,
} from "./phase2.mjs";
import { sum } from "./plan.mjs";
import { stamp } from "./trials.mjs";
const clock = (t) => stamp(t + 4 * 1440);
const dur = (t) => Math.floor(t / 60) + "h " + (t % 60) + "m";
const grams = (x) => Math.round(x).toLocaleString() + " g";
export function Phase2({ d, set, Num, money, stats }) {
  const original = d;
  const legacy = d.packSize === 4;
  if (legacy)
    d = { ...d, packSize: 8, roll: 75, price: [...d.price.slice(0, 2), 10] };
  const c = {
    ...phaseDefaults,
    prices: d.rackPlan?.prices ?? phaseDefaults.prices,
    owned: d.rackPlan?.owned ?? phaseDefaults.owned,
    ...d.loadPlan,
  };
  const q = loadQty(c);
  const change = (patch) => set({ ...original, loadPlan: { ...c, ...patch } });
  const useQty = (qty) => change({ qty, byLoad: false });
  const preset = () =>
    change({
      trays: null,
      shelves: 2,
      large: 3,
      small: 4,
      packs: 2,
      counts: [2, 1, 1],
      byLoad: true,
    });
  const field = (k, label, min, max, step = 1, i = null) => (
    <Num
      label={label}
      min={min}
      max={max}
      step={step}
      value={i === null ? c[k] : (k === "qty" ? q : c[k])[i]}
      on={(v) =>
        change({
          [k]:
            i === null
              ? v
              : (k === "qty" ? q : c[k]).map((x, j) => (j === i ? v : x)),
        })
      }
    />
  );
  const testPrices = c.testPrices ?? [12, 7, 10];
  const testGross = sum(q.map((v, i) => v * testPrices[i]));
  const m = simulate(d, q, c),
    alt = simulate(d, q, { ...c, split: !c.split });
  const { p, peak } = m,
    pickup = 1440 + d.windows[3] * 60;
  const options = [c.split ? alt : m, c.split ? m : alt];
  const names = ["Large loaves", "Small loaves", "Roll packs"];
  return (
    <div className="phase">
      <section>
        <small>Phase 2 · Home oven + rolling rack</small>
        <h2>Plan by oven load</h2>
        <p>
          Start with full loads, or set exact quantities for a partial load.
          This preview leaves Store and Week orders unchanged.
        </p>
        {legacy && (
          <p className="warn">
            Your saved Store uses four-packs. This preview uses eight rolls at
            75 g for $10 per pack.{" "}
            <a href="?view=store">Switch Store before selling →</a>
          </p>
        )}
        <div className="choices">
          <button className="light" onClick={preset}>
            2 large + 1 small + 1 roll load
          </button>
          <button className="light" onClick={() => useQty([q[0], q[1], 2])}>
            16 rolls · 2 packs
          </button>
          <button className="light" onClick={() => useQty([q[0], q[1], 4])}>
            32 rolls · 4 packs
          </button>
          {!legacy && (
            <>
              <button
                className="light"
                onClick={() => useQty(d.qty.map((n, i) => n + d.orders[2][i]))}
              >
                Copy weekend orders
              </button>
              <button
                className="light"
                onClick={() => useQty(d.batchQty ?? [6, 0, 0])}
              >
                Copy trial batch
              </button>
            </>
          )}
        </div>
        <div className="switch">
          <button
            aria-pressed={c.byLoad}
            onClick={() => change({ byLoad: true, counts: m.runs })}
          >
            Full loads
          </button>
          <button aria-pressed={!c.byLoad} onClick={() => useQty(q)}>
            Exact quantities
          </button>
        </div>
        <div className="loadcards">
          {names.map((name, i) => {
            const k = c.byLoad ? "counts" : "qty",
              v = c.byLoad ? c.counts : q,
              max = c.byLoad ? 100 : Math.max(400, v[i]);
            const move = (delta) =>
              change({ [k]: v.map((x, j) => (i === j ? x + delta : x)) });
            const label = c.byLoad
              ? ["Large loads", "Small loads", "Roll loads"][i]
              : name;
            return (
              <div key={i}>
                <small>{label}</small>
                <div className="step">
                  <button
                    disabled={!v[i]}
                    aria-label={"Decrease " + label}
                    onClick={() => move(-1)}
                  >
                    −
                  </button>
                  {field(k, label, 0, max, 1, i)}
                  <button
                    disabled={v[i] >= max}
                    aria-label={"Increase " + label}
                    onClick={() => move(1)}
                  >
                    +
                  </button>
                </div>
                <h3>
                  {i === 2
                    ? q[i] * d.packSize + " rolls"
                    : q[i] + " " + name.toLowerCase()}
                </h3>
                <p>
                  {i === 2 ? q[i] + " packs × " + d.packSize + " · " : ""}
                  {m.runs[i]} {m.runs[i] === 1 ? "load" : "loads"} ·{" "}
                  {money(q[i] * d.price[i])}
                </p>
                <b>{dur(m.runs[i] * d.minutes[i])} baking</b>
              </div>
            );
          })}
        </div>
        <p>
          Full loads scale with shelf capacity. Exact quantities hold the order
          steady when testing pan fit. Switching back rounds up to full loads.
        </p>
        <div className="switch">
          {["All Friday", "Saturday rolls"].map((n, i) => (
            <button
              key={n}
              aria-pressed={Number(c.split) === i}
              onClick={() => change({ split: !!i })}
            >
              {n}
            </button>
          ))}
        </div>
        <p>
          {q[2]} eight-packs = {q[2] * d.packSize} rolls at {d.roll} g. One 13 ×
          18 in sheet per oven shelf.{" "}
          {c.trays
            ? "Large loaves use metal sheets. Small pans sit on the racks."
            : "Loaf pans sit directly on the oven racks."}{" "}
          The full-size carriers stay on the cart.
        </p>
      </section>
      {stats([
        ["Sale value", money(p.gross)],
        ["Oven loads", m.loads.length],
        ["Baking only", dur(m.baking)],
        ["Final cooling", m.loads.length ? clock(m.ready) : "—"],
      ])}
      <div className="layout">
        <div>
          <section>
            <h2>Will it fit?</h2>
            <a href="?view=trials">Wednesday tray test →</a>
            {c.trays && (
              <p>
                Large tray layout · {c.trays.join(" + ")} at {c.trayWeight} g.
                {c.trayWeight !== p.weights[0] &&
                  " Weight changed. Retest spacing."}{" "}
                <button
                  className="light"
                  onClick={() => change({ trays: null, byLoad: false, qty: q })}
                >
                  Return to loaf pans
                </button>
              </p>
            )}
            <p>
              {c.shelves} shelves × {c.packs * d.packSize} rolls per sheet ={" "}
              {m.cap[2] * d.packSize} rolls per full load. Four small pans per
              shelf is a trial assumption, not verified capacity.
            </p>
            {q[1] > 0 && (
              <button
                className="light"
                onClick={() =>
                  change({
                    qty: q,
                    byLoad: false,
                    small: c.small === 3 ? 4 : 3,
                  })
                }
              >
                Keep order · test {c.small === 3 ? 4 : 3} small pans per shelf
              </button>
            )}
            {names.map((n, i) => (
              <div key={n} className="line">
                <span>
                  {n} · {q[i]} ÷ {m.cap[i]} per load
                </span>
                <b>{m.runs[i]} loads</b>
              </div>
            ))}
            <div className="assumptions">
              {[
                [
                  "shelves",
                  c.trays ? "Small & roll shelves" : "Oven shelves",
                  1,
                  3,
                ],
                ...(c.trays ? [] : [["large", "Large per shelf", 1, 12]]),
                ["small", "Small per shelf", 1, 12],
                ["packs", "Packs per sheet", 1, 12],
                ["sat", "Sat first bake · hour", 0, 23, 0.25],
                ["cool", "Roll cooling · hr", 0.25, 6, 0.25],
              ].map(([k, n, ...args]) => (
                <label key={k}>
                  {n}
                  {field(k, n, ...args)}
                </label>
              ))}
            </div>
            <p>
              Trial fit ·{" "}
              {c.trays
                ? ""
                : c.large +
                  " large pans span " +
                  (c.large * 5.625).toFixed(1) +
                  "″ and "}{" "}
              {c.small} small pans span {(c.small * 5.0625).toFixed(1)}″ before
              gaps. Measure the usable rack, leave airflow around pans and
              verify both shelves brown evenly.
            </p>
            <p>
              {c.packs * d.packSize} rolls per sheet ·{" "}
              {grams(c.packs * d.packSize * d.roll)} of dough.{" "}
              {c.packs * d.packSize > 16
                ? "Crowded layout. Test expansion before counting on this capacity."
                : "Test spacing after the final rise."}{" "}
              <a href="?view=week">Edit bake start and pickup →</a>
            </p>
            {q[2] > 0 && (
              <p>
                A single roll load would need capacity for{" "}
                {Math.ceil((q[2] * d.packSize) / c.shelves)} rolls per shelf, or{" "}
                {grams(Math.ceil((q[2] * d.packSize) / c.shelves) * d.roll)} per
                sheet.
              </p>
            )}
          </section>
          {!!m.loads.length && (
            <section>
              <h2>When to bake</h2>
              {options.map((v, i) => (
                <div className="line" key={i}>
                  <span>
                    {i ? "Saturday rolls" : "Friday only"} · {v.kwh.toFixed(2)}{" "}
                    kWh
                  </span>
                  <b>{clock(v.ready)} cool</b>
                </div>
              ))}
              <p>
                {dur(m.baking)} baking + {dur(m.gaps)} gaps +{" "}
                {dur(d.preheatMin * m.days.length)} preheating. Cooling overlaps
                the following loads. Allow {d.coolHours} hr for loaves and{" "}
                {c.cool} hr for rolls. Pack only when fully cool.
              </p>
              {m.conflict && (
                <p className="warn">
                  Sessions overlap. Move Saturday’s first bake later.
                </p>
              )}
              {m.days.some((day) => day.pre < d.workEnd * 60) && (
                <p className="warn">Preheat overlaps weekday work.</p>
              )}
              <p className={m.ready > pickup ? "warn" : ""}>
                Saturday pickup {clock(pickup)} ·{" "}
                {dur(Math.abs(m.ready - pickup))}{" "}
                {m.ready > pickup ? "late" : "to spare"}.
              </p>
              {m.days.map((day, i) => (
                <div className="load" key={i}>
                  <small>Preheat {clock(day.pre)}</small>
                  <h3>
                    {grams(day.mass)} dough · {grams(day.starter)} starter
                  </h3>
                  <div className="timeline">
                    <b>Load</b>
                    <b>In</b>
                    <b>Out</b>
                    <b>Cool by</b>
                    {day.list.map((l, j) => (
                      <React.Fragment key={j}>
                        <span>
                          {l.i === 2 ? l.count * d.packSize : l.count}{" "}
                          {["large", "small", "rolls"][l.i]}
                        </span>
                        <span>{clock(l.at)}</span>
                        <span>{clock(l.out)}</span>
                        <span>{clock(l.ready)}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
              <p>
                This schedule starts with oven-ready dough. Plan a separate
                Friday roll mix for Saturday and check proof before loading.
                Keep chilled dough refrigerated until needed. The cart offers no
                refrigeration.
              </p>
            </section>
          )}
          <section>
            <small>Pricing trial · same portions</small>
            <h2>Compare at sellout</h2>
            <p>
              Change trial prices without changing the menu. Weight uses the
              cooled samples in Recipe or your {d.loss}% loss estimate.
            </p>
            {names.map((n, i) => {
              const weight =
                (!legacy || i !== 2) && d.cooled[i]
                  ? d.cooled[i]
                  : p.weights[i] * (1 - d.loss / 100);
              return (
                <div key={n}>
                  <label>
                    {n} · {money(d.price[i])} now
                    <Num
                      label={n + " trial price"}
                      value={testPrices[i]}
                      on={(v) =>
                        change({
                          testPrices: testPrices.map((x, j) =>
                            i === j ? v : x,
                          ),
                        })
                      }
                    />
                  </label>
                  <p>
                    {grams(weight)}{" "}
                    {(!legacy || i !== 2) && d.cooled[i]
                      ? "measured"
                      : "estimated"}{" "}
                    · {money((testPrices[i] * 28.349523125) / weight)}/oz{" "}
                    {i === 2
                      ? " · " + money(testPrices[i] / d.packSize) + " per roll"
                      : ""}
                  </p>
                </div>
              );
            })}
            <div className="line">
              Current prices<b>{money(p.gross)}</b>
            </div>
            <div className="line">
              Trial prices<b>{money(testGross)}</b>
            </div>
            <div className="line">
              Change per bake<b>{money(testGross - p.gross)}</b>
            </div>
            <h3>Family loaf size trial</h3>
            <p>
              Only the large dough portion changes. Same formula, oven times and
              pan count. Power is allocated by dough weight. Includes finishing,
              bag and serving butter.
            </p>
            {[p.weights[0], 1200, 1250]
              .filter((w, i, a) => a.indexOf(w) === i)
              .map((w) => {
                const t = sizeTrial(d, q, c, w);
                return (
                  <div className="line" key={w}>
                    <span>
                      {grams(w)} dough · {grams(w * (1 - d.loss / 100))}{" "}
                      estimated cooled
                      <br />
                      {money(t.unit)} direct cost per large
                    </span>
                    <b>{money(testPrices[0] - t.unit)} left per loaf</b>
                  </div>
                );
              })}
            <p>
              At two loaves per shelf instead of three, {q[0]} large loaves need{" "}
              {Math.ceil(q[0] / (2 * c.shelves))} loads on {c.shelves} shelves.
              Check pan clearance, center doneness and cooled bag fit before
              scaling.
            </p>
            <p>
              Check a local loaf alongside yours for cooled weight, sandwich
              slices and next-day texture.{" "}
              <a href="?view=recipe">Enter measured weights →</a>
            </p>
          </section>
          <Materials
            d={original}
            batches={[p]}
            money={money}
            set={set}
            title="Oven plan"
          />
          <section>
            <h2>Phase 2 equipment</h2>
            <p>
              Enter equipment already owned to see the remaining purchase cost.
              Prices are editable estimates before tax, shipping, covers and
              lids.
            </p>
            <div className="geargrid">
              <b>Item</b>
              <b>Need</b>
              <b>Own</b>
              <b>Each $</b>
              <b>Buy $</b>
              {gearList.map(([n, , url], i) => (
                <React.Fragment key={n}>
                  <a href={url}>{n}</a>
                  <span>{m.qty[i]}</span>
                  {field("owned", n + " owned", 0, 9999, 1, i)}
                  {field("prices", n + " price", 0, 9999, 0.01, i)}
                  <span>{money(m.costs[i])}</span>
                </React.Fragment>
              ))}
            </div>
            <div className="line">
              Cart, carriers and grids<b>{money(sum(m.costs.slice(0, 3)))}</b>
            </div>
            <div className="line">
              All equipment still to buy<b>{money(sum(m.costs))}</b>
            </div>
            <p>
              Bulk tubs allow 6 kg each. Starter tubs allow 2 kg each including
              reserve. Tub counts cover the full order together.{" "}
              {c.trays
                ? "Allow fresh sheets for every large load and roll batch for proofing. Allow one cart level per sheet."
                : "Loaf pans double as proofing containers."}
            </p>
          </section>
        </div>
        <aside>
          <section>
            <small>20 rails · 3 in pitch</small>
            <h2>Room on the cart</h2>
            <div className="switch">
              {[2, 3].map((n) => (
                <button
                  key={n}
                  aria-pressed={c.stride === n}
                  onClick={() => change({ stride: n })}
                >
                  {3 * n}″ spacing
                </button>
              ))}
            </div>
            <h3>{peak.both} levels at peak</h3>
            <p>
              {m.levels} usable levels per cart · {m.qty[0]} carts ·{" "}
              {((m.qty[0] * 26 * 20.4) / 144).toFixed(1)} sq ft floor area
              before aisle space.
            </p>
            {peak.both > m.levels && (
              <p className="warn">
                One cart is short by {peak.both - m.levels} levels. Move excess
                loads to separate shelves or stagger proofing.
              </p>
            )}
            {[
              ["Proofing peak", peak.proof],
              ["Cooling peak", peak.cooling],
              ["Peak shared levels", peak.both],
            ].map(([n, v]) => (
              <div key={n}>
                <div className="line">
                  {n}
                  <b>{v}</b>
                </div>
                <div className="capacityBar">
                  <div
                    style={{ width: Math.min(100, (v / m.levels) * 100) + "%" }}
                  />
                </div>
              </div>
            ))}
            <details>
              <summary>Space by time</summary>
              <div className="timeline">
                <b>Time</b>
                <b>Proof</b>
                <b>Cool</b>
                <b>Total</b>
                {m.timeline.map((r, i) => (
                  <React.Fragment key={i}>
                    <span>{clock(r.t)}</span>
                    <span>{r.proof}</span>
                    <span>{r.cooling}</span>
                    <b>{r.proof + r.cooling}</b>
                  </React.Fragment>
                ))}
              </div>
            </details>
            <p>
              Counts start at preheat for each session. Release proofing levels
              when dough enters the oven. Move cooled items off promptly.
              Individual peaks can occur at different times.
            </p>
            <p>
              Allow four covered loaf pans per carrier or one half sheet per
              proofing level. Cooling uses a carrier and grid for four loaves or
              twelve rolls. Combine partial groups as needed. Check vertical
              clearance including tray, grid and crown.
            </p>
            <p>
              With a fixed half-and-half split, each zone holds{" "}
              {Math.floor(m.levels / 2)} levels.{" "}
              {Math.max(peak.proof, peak.cooling) > Math.floor(m.levels / 2)
                ? "Reassign shelves as you go or use overflow space."
                : "Both zones fit."}
            </p>
            <p>
              If everything is shaped together, reserve{" "}
              {Math.ceil((m.qty[4] + q[1]) / 4) + m.qty[3]} shelf positions for
              cold storage before baking. Check refrigerator dimensions
              independently.
            </p>
          </section>
          <section>
            <h2>Batch cost</h2>
            {[
              ["Food & finishes", p.food],
              ["Packaging", p.bags],
              ["Energy", m.kwh * d.rate],
              ["Direct costs", m.direct],
            ].map(([k, v]) => (
              <div className="line" key={k}>
                {k}
                <b>{money(v)}</b>
              </div>
            ))}
            <p>
              Equipment is a separate purchase. Energy includes each preheat
              using the home-oven settings in <a href="?view=costs">Costs</a>.
            </p>
            <h3>{grams(p.total)} total dough</h3>
            <p>
              {grams(p.grams[2])} ripe starter in the dough. Amounts exclude any
              starter held back.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
