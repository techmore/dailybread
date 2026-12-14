export const trialDefaults = {
  goal: 2000,
  sell: 100,
  hourLimit: 10,
  pickupMinutes: 20,
  extraMin: 15,
  phase: 0,
  log: [],
  draft: {},
  sessions: 48,
  solar: 0,
  solarCost: 0,
  slice: 40,
  loss: 12,
  days: 3,
  portions: 2,
  gapKW: [0, 0],
  calibration: "",
};
export function cycle(q, capacity, minutes, gap) {
  const loads = Math.ceil(q / capacity);
  return { loads, elapsed: loads * minutes + Math.max(0, loads - 1) * gap };
}
export function household(d, p, i) {
  const cooled = d.cooled[i] || p.weights[i] * (1 - d.loss / 100);
  const daily = (i === 0 ? 5 : 2) * d.portions;
  const slices = Math.floor(cooled / d.slice);
  return {
    cooled,
    slices,
    days: cooled / (d.slice * daily),
    freeze: Math.max(0, slices - Math.floor(d.days * daily)),
    target: d.days * daily * d.slice,
  };
}
export function parseCSV(str) {
  const rows = str
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) =>
      line
        .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((s) => s.trim().replace(/^"|"$/g, "").replaceAll('""', '"')),
    );
  const header = rows.shift();
  if (
    !rows.length ||
    header.length < 2 ||
    rows.some((r) => r.length !== header.length)
  )
    throw Error(
      "Choose an unzipped comma-separated 1MIN file with timestamps in column one.",
    );
  return { header, rows };
}
export function meter({ rows, header }, channel, start, bake, end) {
  if (
    !(
      channel > 0 &&
      channel < header.length &&
      start >= 0 &&
      start < bake &&
      bake <= end &&
      end < rows.length
    )
  )
    throw Error(
      "Choose the oven channel and a preheat start before loading. The last minute must include the bake.",
    );
  if (/kwh/i.test(header[channel]))
    throw Error("Use a 1MIN power file in kW, not energy totals.");
  let heat = 0,
    energy = 0,
    prev;
  for (let i = start; i <= end; i++) {
    const t = Date.parse(rows[i][0]),
      v = rows[i][channel];
    if (!Number.isFinite(t) || (prev != null && t - prev !== 60000))
      throw Error(
        "Check time format, gaps and row order. Use consecutive one-minute rows, oldest first.",
      );
    if (!v || !Number.isFinite(+v) || +v < 0)
      throw Error(
        "Missing or negative readings. Choose the oven consumption channel.",
      );
    if (i < bake) heat += +v / 60;
    else energy += +v / 60;
    prev = t;
  }
  return { heat, energy, minutes: end - bake + 1 };
}
export function summary(log) {
  const total = (k) => log.reduce((s, r) => s + r[k], 0),
    good = total("good"),
    kwh = total("heat") + total("energy");
  return {
    count: log.length,
    good,
    qty: total("qty"),
    kwh,
    rate: good ? kwh / good : null,
    avg: (total("energy") * 60) / total("minutes"),
    heat: total("heat") / log.length,
  };
}
export const weekDefaults = {
  orders: [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ],
  workStart: 6,
  workEnd: 16,
  feedAt: 5.5,
  mixAt: 17.75,
  ovenAt: 16.5,
  preheatMin: 30,
  coolHours: 3,
  windows: [17, 17, 20.5, 9],
  maxCold: 20,
  weekSteps: {},
};
export const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function stamp(t) {
  const minutes = Math.round(t),
    hr = Math.floor(minutes / 60);
  return (
    dayNames[((Math.floor(hr / 24) % 7) + 7) % 7] +
    " " +
    (((hr % 12) + 12) % 12 || 12) +
    ":" +
    String(((minutes % 60) + 60) % 60).padStart(2, "0") +
    (((hr % 24) + 24) % 24 >= 12 ? " pm" : " am")
  );
}
export function conflict(start, end, d) {
  for (let i = Math.floor(start / 1440); i <= Math.floor(end / 1440); i++)
    if (
      ((i % 7) + 7) % 7 < 5 &&
      start < i * 1440 + d.workEnd * 60 &&
      end > i * 1440 + d.workStart * 60
    )
      return true;
  return false;
}
export function schedule(d, p, index) {
  const day = [-1, 1, 4, 2][index] * 1440,
    mix = day - 1440 + d.mixAt * 60,
    feed = day - 1440 + d.feedAt * 60,
    shape = mix + 20 + d.bulk * 60,
    chill = shape + 20;
  const start = day + d.ovenAt * 60,
    pre = start - d.preheatMin;
  const steps = [],
    flags = [];
  const add = (a, b, name) => {
    const blocked = conflict(a, b, d);
    steps.push({ a, b, name, blocked });
    if (blocked) flags.push(name + " overlaps work.");
  };
  add(feed, feed + 10, "Feed starter");
  add(mix, mix + 20, "Mix dough");
  for (let k = 1; k <= 2; k++)
    if (k * 30 < d.bulk * 60)
      add(mix + 20 + k * 30, mix + 25 + k * 30, "Fold " + k);
  add(shape, chill, "Shape and refrigerate");
  add(pre, start, "Preheat");
  if (feed + 10 > mix) flags.push("Feed earlier than mixing.");
  if (pre < chill) flags.push("Shaping runs into preheating.");
  const cold = (start - chill) / 60;
  let end = start;
  p.loads.forEach((l, j) => {
    const t = start + l.start - d.start * 60;
    end = t + d.minutes[l.i];
    add(
      t,
      end,
      "Bake " + l.count + " × " + ["large", "small", d.packSize + "-pack"][l.i],
    );
  });
  const longest = (end - d.minutes[p.loads.at(-1).i] - chill) / 60;
  if (longest > d.maxCold)
    flags.push("Last load exceeds your cold-proof limit.");
  const ready = end + d.coolHours * 60;
  const pickups = index === 3 ? [] : index === 2 ? [2, 3] : [index];
  for (const k of pickups) {
    const qty = k === 3 ? d.qty : d.orders[k];
    if (!qty.some(Boolean)) continue;
    const when = day + (k === 2 ? 0 : 1440) + d.windows[k] * 60;
    const available = [0, 0, 0];
    for (const l of p.loads)
      if (start + l.end - d.start * 60 + d.coolHours * 60 <= when)
        available[l.i] += l.count;
    if (qty.some((n, i) => n + (k === 3 ? d.orders[2][i] : 0) > available[i]))
      flags.push(
        stamp(when) +
          " pickup is too early for the planned mix. Move it later or reduce orders.",
      );
    add(when, when + d.pickupMinutes, "Pickup · " + qty.join(" / "));
  }
  steps.sort((a, b) => a.a - b.a);
  for (let i = 1; i < steps.length; i++)
    if (steps[i].a < steps[i - 1].b)
      flags.push(steps[i].name + " overlaps " + steps[i - 1].name + ".");
  return { steps, flags, cold, longest, ready, feedHours: (mix - feed) / 60 };
}
