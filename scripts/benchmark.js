import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

const candidates = Array.from({ length: 2048 }, (_, i) => (i * 919) % 2048);
const selected = candidates.filter((_, i) => i % 16 === 0);
const versions = {
  'Array.includes': () => candidates.filter((id) => !selected.includes(id)),
  'Array.some': () => candidates.filter((id) => !selected.some((value) => value === id)),
  'Binary search': () => {
    const sorted = selected.toSorted((a, b) => a - b);
    return candidates.filter((id) => {
      let low = 0;
      let high = sorted.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (sorted[middle] < id) {
          low = middle + 1;
        } else {
          high = middle;
        }
      }
      return sorted[low] !== id;
    });
  },
  'Set.has': () => {
    const seen = new Set(selected);
    return candidates.filter((id) => !seen.has(id));
  },
};
const expected = versions['Array.includes']();
const entries = Object.entries(versions);
const samples = Object.fromEntries(entries.map(([key]) => [key, []]));
const rounds = 40;
const batch = 30;
for (const [, run] of entries) {
  assert.deepEqual(run(), expected);
  for (let i = 0; i < 200; i++) {
    run();
  }
}
for (let round = 0; round < rounds; round++) {
  for (let n = 0; n < entries.length; n++) {
    const [key, run] = entries[(round + n) % entries.length];
    let length = 0;
    const start = performance.now();
    for (let i = 0; i < batch; i++) {
      length += run().length;
    }
    const us = ((performance.now() - start) * 1000) / batch;
    assert.equal(length, expected.length * batch);
    samples[key].push(Number(us.toFixed(2)));
  }
}
writeFileSync(
  'examples/timings.json',
  JSON.stringify(
    {
      batch,
      environment: [process.version, process.platform, process.arch].join(' · '),
      rounds,
      samples,
    },
    null,
    2,
  ) + '\n',
);
