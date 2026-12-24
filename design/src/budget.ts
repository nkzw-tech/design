// Largest remainders keep the total exact even when shares do not divide evenly.
export function allocateBudget(total: number, weights: ReadonlyArray<number>) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (
    !Number.isSafeInteger(total) ||
    total < 0 ||
    !weights.length ||
    !Number.isFinite(sum) ||
    weights.some((n) => n < 0)
  ) {
    return [];
  }
  const exact = weights.map((w) => total * (sum ? w / sum : 1 / weights.length));
  const amounts = exact.map(Math.floor);
  const order = exact
    .map((v, i) => ({ i, remainder: v - amounts[i] }))
    .sort((a, b) => b.remainder - a.remainder);
  const extra = total - amounts.reduce((a, b) => a + b, 0);
  for (const { i } of order.slice(0, extra)) {
    amounts[i]++;
  }
  return amounts;
}

export function redistribute(
  values: ReadonlyArray<number>,
  index: number,
  amount: number,
  locked: ReadonlyArray<number>,
) {
  const peers = values.flatMap((_, i) => (i !== index && !locked.includes(i) ? [i] : []));
  if (!peers.length || locked.includes(index)) {
    return values;
  }
  const available = peers.reduce((sum, i) => sum + values[i], values[index]);
  const result = values.slice();
  result[index] = Math.max(0, Math.min(available, Math.round(amount)));
  const rest = allocateBudget(
    available - result[index],
    peers.map((i) => values[i]),
  );
  for (const [j, i] of peers.entries()) {
    result[i] = rest[j];
  }
  return result;
}
