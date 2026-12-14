import React from "react";
import { breakfast, breakfastDefaults } from "./breakfast.mjs";
export function Breakfast({ d, set, Num, money, stats }) {
  const b = { ...breakfastDefaults, ...d.breakfast };
  const edit = (patch) => set({ ...d, breakfast: { ...b, ...patch } });
  const m = breakfast(d, b);
  const field = (key, label, min = 0, max = 999, step = 0.01) => (
    <label key={key}>
      {label}
      <Num
        label={label}
        value={b[key]}
        min={min}
        max={max}
        step={step}
        on={(v) => edit({ [key]: v })}
      />
    </label>
  );
  const line = (title, v) => (
    <div className="line" key={title}>
      <span>{title}</span>
      <b>{v}</b>
    </div>
  );
  return (
    <div className="breakfast">
      <p className="notice">
        Recipe testing only. Start breakfast service after actual bread sales
        reach $2,000 in a month and registration and food-service approvals are
        in place.
      </p>
      {stats([
        ["Kaiser rolls", m.n],
        ["Total dough", m.mass + " g"],
        ["Ripe starter", m.grams[2] + " g"],
        ["Sheet trays", m.sheets],
      ])}
      <div className="layout">
        <div>
          <section>
            <small>Honey butter · naturally leavened</small>
            <h2>
              {b.mixed
                ? "Three sizes · one batch"
                : m.n + " Kaiser rolls × " + b.size + " g"}
            </h2>
            <p>
              Soft crumb, a knotted crown and a wide base for sausage, egg and
              cheese. This trial uses less honey than the family loaf.
            </p>
            <div className="choices">
              {[80, 90, 100, 120].map((size) => (
                <button
                  key={size}
                  className="light"
                  aria-pressed={!b.mixed && b.size === size}
                  onClick={() =>
                    edit({ size, count: Math.floor(1200 / size), mixed: false })
                  }
                >
                  {size} g
                </button>
              ))}
              <button
                className="light"
                aria-pressed={b.mixed}
                onClick={() => edit({ mixed: true })}
              >
                Compare three sizes
              </button>
            </div>
            {b.mixed ? (
              <p>
                Make four each at 80, 100 and 120 g. Weigh after cooling and
                compare the same filling in each. Costs below are averages.
              </p>
            ) : (
              <>
                {field("count", "Rolls to make", 1, 200, 1)}
                <p>
                  Size presets start with the whole rolls that fit in 1,200 g.
                  Ingredients scale to the selected count.
                </p>
              </>
            )}
            {[
              "Bread flour",
              "Water",
              "Ripe starter · 100% hydration",
              "Honey",
              "Salt",
              "Softened salted butter",
            ].map((name, i) => line(name, m.grams[i] + " g"))}
            <p>
              Starter weight is included once. Use equal parts flour and water
              by weight in the starter. Allow about {Math.ceil(m.mass / 2400)}{" "}
              covered 6 qt tubs at up to 2.4 kg each.
            </p>
          </section>
          <section>
            <small>Method · private bake trial</small>
            <h2>Mix, shape and bake</h2>
            <div className="switch">
              {["Overnight", "Same day"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={b.night === !i}
                  onClick={() => edit({ night: !i })}
                >
                  {name}
                </button>
              ))}
            </div>
            <ol>
              <li>
                Mix everything except the butter. Rest 20 minutes. Knead in the
                softened butter a little at a time until smooth and stretchy.
              </li>
              <li>
                Fold twice, 30 minutes apart.{" "}
                {b.night
                  ? "When you see bubbles and some rise, refrigerate the covered tub overnight before it doubles. Shape the next day. Check the rise before extending the chill through a workday."
                  : "Continue covered at room temperature until aerated, gently domed and noticeably risen. Use the dough’s condition to decide when to shape."}
              </li>
              <li>
                Divide into{" "}
                {b.mixed
                  ? "four each at 80, 100 and 120 g"
                  : m.n + " pieces of " + b.size + " g"}
                . Rest covered for 10 minutes if the dough springs back.
              </li>
              <li>
                Roll each piece into a 10–12″ rope. Tie a loose knot. Tuck one
                end underneath and the other over the top into the center.
                Gently flatten for a wide sandwich base.
              </li>
              <li>
                Cover on parchment-lined trays, leaving space for expansion.
                Proof until puffy and nearly doubled. Cold dough may need
                several hours. No bannetons needed.
              </li>
              <li>
                Trial bake at 375°F in a preheated oven for 18–22 minutes. Check
                browning at 15 minutes. Cool on a wire rack, split and toast the
                cut faces.
              </li>
            </ol>
            <p>
              Using a stamp instead? Press almost through rounded dough, proof
              marked side down and turn upright before baking.{" "}
              <a href="https://www.kingarthurbaking.com/recipes/kaiser-rolls-recipe">
                Kaiser shaping reference ↗
              </a>
            </p>
            <textarea
              aria-label="Kaiser trial notes"
              placeholder="Proof time, baked width, crumb, how the sandwich held together…"
              value={b.notes ?? ""}
              onChange={(e) => edit({ notes: e.target.value })}
            />
          </section>
        </div>
        <aside>
          <section>
            <small>Test menu · projected only</small>
            <h2>Sausage, egg & cheese</h2>
            <p>
              One Kaiser, a {b.patty} g raw mild Italian sausage patty, one egg,
              one slice of cheese, 5 g griddle butter and optional salt, pepper
              and ketchup.
            </p>
            {line("Bread per roll", money(m.bread))}
            {line("Sausage per patty", money(m.meat))}
            {line("Sandwich cost", money(m.sandwich))}
            {line("Left at " + money(b.price), money(b.price - m.sandwich))}
            <h3>Two sandwiches + coffee</h3>
            {line("Deal cost", money(m.pair))}
            {line("Left at " + money(b.deal), money(b.deal - m.pair))}
            {line("Complete deals", m.pairs)}
            {line("Potential revenue", money(m.pairs * b.deal))}
            {line("Contribution", money(m.pairs * (b.deal - m.pair)))}
            <p>
              Excludes {m.n % 2} unpaired rolls, labor, waste, fees and
              overhead. No Store sales or equipment deposits. Confirm separate
              food-service approvals before selling.{" "}
              <a href="?view=prep">Prep →</a>
            </p>
          </section>
          <section>
            <h2>Batch supplies</h2>
            {line("Raw sausage", m.n * b.patty + " g")}
            {line("3.5 lb packs needed", m.packs)}
            {line("Whole patties per pack", m.yield)}
            {line("Eggs and cheese slices", m.n + " each")}
            {line("Dough ingredients", money(m.ingredients))}
            {line("Oven · " + m.loads + " loads", money(m.oven))}
            <p>
              Weigh the meat from one link before assuming it makes two patties.
              Test fit on the tabletop griddle.
            </p>
            {field("patty", "Patty · g", 1, 500, 1)}
            {field("sausage", "Sausage pack · $")}
            {field("price", "Single price · $")}
            {field("deal", "Deal price · $")}
            <details>
              <summary>Adjust estimates & tray fit</summary>
              {field("perSheet", "Rolls per sheet", 1, 24, 1)}
              {field("shelves", "Sheets per load", 1, 4, 1)}
              {field("heat", "Preheat · kWh")}
              {field("bake", "Bake per load · kWh")}
              {["egg", "cheese", "spk", "wrap", "griddle", "coffee"].map(
                (k, i) =>
                  field(
                    k,
                    [
                      "Egg",
                      "Cheese",
                      "Condiments",
                      "Wrapper",
                      "Griddle per sandwich",
                      "Coffee with cup",
                    ][i] + " · $",
                  ),
              )}
            </details>
            <p>
              Bread uses ingredient prices and electricity rate from{" "}
              <a href="?view=costs">Costs</a>. Energy use, tray fit and filling
              costs apart from sausage and butter are editable estimates.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
