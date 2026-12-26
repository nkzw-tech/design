import timings from './timings.json' with { type: 'json' };

const { batch, environment, rounds, samples } = timings;
const rows = Object.entries(samples)
  .map(([name, values]) => {
    const ordered = values.toSorted((a, b) => a - b);
    const middle = (ordered.length - 1) / 2;
    return {
      median: (ordered[Math.floor(middle)] + ordered[Math.ceil(middle)]) / 2,
      name,
      p95: ordered[Math.ceil(ordered.length * 0.95) - 1],
    };
  })
  .sort((a, b) => a.median - b.median);

const tags = ['Design', 'Web', 'Mobile', 'Icons'];
const selected = new Set(['Web', 'Icons']);
const chip = (name, tone = '') => `<span class="nkzw-badge" data-tone="${tone}">${name}</span>`;
const group = (label, chips) => `<div class="nkzw-row">
  <strong style="min-width:108px">${label}</strong>
  <div class="nkzw-row" style="flex:1 1 242px">${chips.join('')}</div>
</div>`;
const steps = tags.map((tag, index) => {
  const checked = tags.slice(0, index + 1);
  const kept = checked.filter((value) => !selected.has(value));
  return `<section data-nkzw-step="Check ${tag}" class="nkzw-stack">
    ${group(
      'Selected',
      Array.from(selected, (name) => chip(name)),
    )}
    ${group(
      'Candidates',
      tags.map((name, i) =>
        i === index
          ? `<mark class="nkzw-badge" style="background:var(--nkzw-selected);color:var(--nkzw-accent)">${name}</mark>`
          : chip(name),
      ),
    )}
    ${group(
      'Suggestions',
      kept.map((name) => chip(name, 'success')),
    )}
    <div>${selected.has(tag) ? `Skip ${tag}` : `Keep ${tag}`} because <code>selected.has('${tag}')</code> returns <code>${selected.has(tag)}</code>.</div>
  </section>`;
});

export const technicalReport = `
<main class="nkzw-page nkzw-report">
  <h1 class="nkzw-title">Filtering selected tags</h1>
  <p><strong>Use a set for this list.</strong></p>
  <p>With 2,048 candidates and 128 selected tags,
  <code>Set.has</code> took ${rows.find((row) => row.name === 'Set.has').median.toFixed(2)} µs per filter at the median, including the time to build the set.</p>
  <p>For a handful of tags, <code>Array.includes</code> keeps the code simple and avoids allocating a set.
  Both <code>includes</code> and <code>some</code> scan the selection for each candidate.
  Binary search cuts the number of comparisons but needs sorted input.</p>
  <h2>Which tags stay in the suggestions?</h2>
  <div class="nkzw-panel" data-nkzw-steps>${steps.join('')}</div>
  <details><summary>Show the filter</summary>
    <pre><code class="language-ts">const selected = new Set(['Web', 'Icons']);
const candidates = ['Design', 'Web', 'Mobile', 'Icons'];
const suggestions = candidates.filter(tag =&gt; !selected.has(tag));</code></pre>
  </details>
  <h2>Time to filter 2,048 candidates</h2>
  <div class="nkzw-panel" data-nkzw-bars="times" data-unit="µs" data-order="ascending"></div>
  <p><code>${rows[0].name}</code> took ${Math.round(100 * (1 - rows[0].median / rows[1].median))}% less time than ${rows[1].name === 'Binary search' ? 'binary search' : rows[1].name} at the median.</p>
  <div class="nkzw-report-table">
    <table id="times">
      <caption>Microseconds per filter</caption>
      <thead><tr><th scope="col">Approach</th><th scope="col">Median</th><th scope="col">p95</th></tr></thead>
      <tbody>${rows.map(({ median, name, p95 }) => `<tr><th scope="row">${name}</th><td>${median.toFixed(2)}</td><td>${p95.toFixed(2)}</td></tr>`).join('')}</tbody>
    </table>
  </div>
  <h2>How we measured filtering</h2>
  <div class="nkzw-panel nkzw-stack">
    <p>We timed JavaScript in Node.js ${environment} using <code>performance.now()</code>.
    Each filter took the same synthetic list of numeric IDs and removed every sixteenth entry.
    We verified that all four returned the same 1,920 IDs in the same order.</p>
    <p>After 200 warmup calls per approach, we rotated the order over ${rounds} rounds.
    Each sample averages ${batch} calls, including sorting or set construction and creating the output.
    The median and nearest-rank p95 describe these batch averages. Individual calls can take longer.</p>
    <p>The demo uses names for readability. String keys, smaller selections and browser rendering can change the result.</p>
    <a class="nkzw-link" download="timings.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(timings, null, 2))}">Download timing samples</a>
  </div>
</main>`;
