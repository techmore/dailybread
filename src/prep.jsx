import React from "react";

const packet =
  "https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/consumer_protection/foodsafety/documents/limited%20food%20establishment%20application%20packet.pdf";
const groups = [
  [
    "Kitchen & location",
    9,
    [
      [
        "zone",
        "Ask municipal zoning about home production, customer pickup, signage and traffic. Keep written confirmation.",
      ],
      [
        "pets",
        "Check the animal rules. For a home with pets, ask PDA about permanent separation, storage and a separate entrance before spending money. See packet p. 9 for exceptions.",
      ],
      [
        "menu",
        "Confirm shelf stability with PDA for honey-butter loaves and eight-bun packs. Keep butter service, samples and hot breakfast sandwiches outside this plan pending separate review.",
      ],
      [
        "county",
        "Confirm local retail and market rules for each sales site. Bucks County’s exemption for exclusively prepacked foods that need no temperature control is separate from state kitchen registration.",
      ],
    ],
  ],
  [
    "Water & waste",
    5,
    [
      [
        "source",
        "Document the source. Attach a public water bill or confirm private supply classification and any affidavit or DEP documentation with PDA (pp. 5, 7).",
      ],
      [
        "tests",
        "For a private well, obtain current drinking water results from a DEP-accredited lab for total coliform and nitrate/nitrite. Confirm sampling instructions before collection.",
      ],
      [
        "follow",
        "Review flags and county letters with the lab and health department. Keep follow-up results. For private sources, plan annual coliform testing and ask when to repeat nitrate/nitrite based on initial results.",
      ],
      [
        "waste",
        "Identify the sewer authority or ask the municipal sewage enforcement officer about on-lot capacity. Document waste disposal.",
      ],
    ],
  ],
  [
    "Production rehearsal",
    10,
    [
      [
        "storage",
        "Set aside labeled shelves and food-grade bins for business ingredients. Protect packaging and equipment from contamination.",
      ],
      [
        "time",
        "Reserve the kitchen for bakery use during production. Keep household meal prep separate.",
      ],
      [
        "clean",
        "Walk through handwashing, cleaning and sanitizing equipment and work surfaces. Protect cooling bread before bagging.",
      ],
      [
        "labels",
        "Keep a complete ingredient sheet available on request. Verify wheat, milk and supplier subingredients. Check the direct-sale bakery exemption on p. 11. For full labels include product identity, ingredients by descending weight, allergens, business name and address, and net weight or count per p. 3. Weigh cooled bread without its bag.",
      ],
    ],
  ],
  [
    "Application & inspection",
    7,
    [
      [
        "entity",
        "Confirm legal operator, trade name, sales tax documentation or exemption, insurance and payment processor coverage.",
      ],
      [
        "plan",
        "Complete the written plan below. Gather applicable labels, water records, requested testing and signed forms.",
      ],
      [
        "sent",
        "Submit the packet to PDA at least 60 days before operating. Keep a copy. Send no payment with the application.",
      ],
      [
        "review",
        "Receive written plan approval and schedule the on-site inspection.",
      ],
      [
        "register",
        "Resolve inspection findings and obtain proof of registration. Confirm local requirements before sales. Record renewal and water follow-up dates.",
      ],
    ],
  ],
];
const topics = [
  [
    "Products & sourcing",
    "List each loaf and bun recipe, including starter, finishing ingredients, supplier names and package sizes.",
  ],
  [
    "Storage & equipment",
    "Describe dedicated bins, refrigerator space, scale, trays, oven, cooling racks and protected bag storage.",
  ],
  [
    "Production & packaging",
    "Describe production days, mixing, fermentation, shaping, baking, cooling, bagging, sanitation and separation from household use.",
  ],
  [
    "Transport & sales",
    "Describe transport, pickup and sales channels. Add every sales address to the private submission copy.",
  ],
  [
    "Follow-up",
    "Record agency guidance, open questions, next testing and renewal dates. Keep sensitive records offline.",
  ],
];
export function Prep({ d, set }) {
  const state = d.prep ?? {};
  const change = (key, v) => set({ ...d, prep: { ...state, [key]: v } });
  const steps = groups.flatMap((g) => g[2]);
  const done = steps.filter(([key]) => state[key]).length;
  return (
    <div className="prep">
      <section>
        <small>Pennsylvania · Limited Food Establishment</small>
        <h2>Before the first sale</h2>
        <p>
          Start with shelf-stable bread and buns sold directly in Pennsylvania.
          Check zoning and water first. Allow at least 60 days for submission
          before opening. The state lists $35 initially and $35 each year. A
          revenue goal does not set the registration date.
        </p>
        <div className="choices">
          <a href="https://www.pa.gov/services/pda/apply-for-or-renew-a-limited-food-establishment-registration">
            State registration guide ↗
          </a>
          <a href={packet}>Application packet · PDF ↗</a>
        </div>
        <progress
          aria-label="Preparation checklist"
          value={done}
          max={steps.length}
        />
        <b role="status">
          {done} of {steps.length} reviewed
        </b>
        <p>
          Self-check only. Confirm requirements with the agencies. Mark a
          conditional item after verifying whether it applies. Checks and notes
          stay in this browser. Print to keep a copy.
        </p>
      </section>
      <div className="layout">
        <div>
          {groups.map(([title, page, rows]) => (
            <section key={title}>
              <h2>{title}</h2>
              <a href={packet + "#page=" + page}>Packet · p. {page} ↗</a>
              {rows.map(([key, txt]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={!!state[key]}
                    onChange={(e) => change(key, e.target.checked)}
                  />
                  <span>{txt}</span>
                </label>
              ))}
            </section>
          ))}
        </div>
        <aside>
          <section>
            <small>Private well</small>
            <h2>Have an older report?</h2>
            <p>
              Ask PDA before ordering tests. “I’m applying for a home bakery.
              Can you accept the nitrate/nitrite results from my previous report
              with fresh coliform results? What sample location, lab
              qualifications and water documentation do you require?”
            </p>
            <p>
              <a href="tel:+17177874316">PDA · 717-787-4316</a>
              <br />
              <a href="mailto:ra-foodsafety@pa.gov">ra-foodsafety@pa.gov</a>
            </p>
            <p>
              <a href="https://doylestownpa.org/media/6046/2026-list-of-certdh2ofor-website-approved.pdf">
                Bucks County laboratory list ↗
              </a>
              <br />
              <a href="https://www.pa.gov/services/dep/apply-for-laboratory-accreditation">
                DEP lab accreditation & search ↗
              </a>
            </p>
          </section>
          <section>
            <h2>Local checks</h2>
            <p>
              <a href="https://www.buckscounty.gov/1149/Permanent-Yearly-Food-Facilities">
                Bucks County retail rules ↗
              </a>
              <br />
              <a href="tel:+12153453318">Health Department · 215-345-3318</a>
            </p>
            <p>
              <a href="https://www.buckscounty.gov/DocumentCenter/View/3763/Farmers-Stand-License-Application-Packet-SA-140">
                Market stand packet ↗
              </a>
              <br />
              <a href="https://www.pa.gov/agencies/dos/programs/business/types-of-filings-and-registrations/fictitious-names">
                PA trade name guidance ↗
              </a>
            </p>
          </section>
          <section>
            <small>Packet · section 4</small>
            <h2>Business plan worksheet</h2>
            {topics.map(([title, hint]) => (
              <div key={title} className="prepNote">
                <h3>{title}</h3>
                <p>{hint}</p>
                <textarea
                  aria-label={title}
                  value={state[title] ?? ""}
                  onChange={(e) => change(title, e.target.value)}
                />
                <div className="paperNote">
                  {state[title] || "____________________"}
                </div>
              </div>
            ))}
            <p>
              After review, send the signed packet and attachments to{" "}
              <a href="mailto:ra-agplanreview@pa.gov">ra-agplanreview@pa.gov</a>
              . Nothing is submitted here.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
