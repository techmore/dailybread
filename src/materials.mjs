const lb = 453.59237;
// Quantity per retail package. The flour receipt line covers three bags.
export const items = [
  ["Bread flour", "12 lb bag", 12 * lb, 3],
  ["Honey", "5 lb bottle", 5 * lb, 1],
  ["Salt", "4 lb box", 4 * lb, 1],
  ["Kirkland butter", "4 × 1 lb", 4 * lb, 1],
  ["Kerrygold", "4 × 8 oz", 2 * lb, 1],
  ["Olive oil", "3 L bottle", 3000, 1],
];
export function materials(d, batches) {
  const total = (fn) => batches.reduce((a, b) => a + fn(b), 0);
  const amounts = [
    total((b) => b.grams[0] + b.grams[2] / 2),
    total((b) => b.grams[4]),
    total((b) => b.grams[5]),
    total((b) => b.grams[3] + b.brush),
    total((b) => b.serving),
    total((b) => b.oil),
  ];
  const rows = items.map(([name, unit, size, count], i) => {
    const price = d.packsUSD[i] / count,
      amount = amounts[i],
      used = amount / size;
    const stock = d.stock?.[i] ?? 0;
    const buy = Math.max(0, Math.ceil((amount - stock) / size - 1e-10));
    return {
      name,
      unit,
      size,
      price,
      amount,
      used,
      buy,
      stock,
      cost: used * price,
      spend: buy * price,
      measure: i === 5 ? "mL" : "g",
    };
  });
  const water = total((b) => b.grams[1] + b.grams[2] / 2);
  return {
    rows,
    water,
    waterCost: (water * d.waterUSD) / 1000,
    food: total((b) => b.food),
    spend: rows.reduce((a, r) => a + r.spend, 0),
    brush: total((b) => b.brush),
    starter: total((b) => b.grams[2]),
  };
}
