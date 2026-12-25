# Build an offline report

Use `pnpx @nkzw/design report body.html "Title" auto purple rounded > report.html` to set the title, appearance, accent and corner shape. The last three arguments default to `auto`, `blue` and `default`. From Node, call `await renderReport({ title, body })` from `@nkzw/design/reports` with a trusted HTML fragment. The generator embeds the preset and includes interactive controls only when requested.

## Use the shared controls

| Purpose                      | Markup                                                                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading width and typography | `<main class="nkzw-page nkzw-report">`                                                                                                                      |
| Wider workspace              | `<main class="nkzw-page nkzw-report" data-nkzw-width="wide">`                                                                                               |
| Title and section            | `<h1 class="nkzw-title">` and `<h2 class="nkzw-heading">`                                                                                                   |
| Related controls             | `<div class="nkzw-row">` or `<div class="nkzw-stack">`                                                                                                      |
| Group needing a boundary     | `<section class="nkzw-panel">`                                                                                                                              |
| Supporting text or filenames | `nkzw-muted` or `nkzw-mono`                                                                                                                                 |
| Inline guidance              | `<div class="nkzw-note" data-tone="warning" role="note"><div class="nkzw-note-content"><strong class="nkzw-note-title">Warning</strong>Message</div></div>` |
| Result                       | `<span class="nkzw-badge" data-tone="success">` or `data-tone="danger"`                                                                                     |
| Labeled input or select      | `class="nkzw-input"`                                                                                                                                        |
| Multiline writing            | `<div data-nkzw-editor="Notes" data-placeholder="What would you change?"></div>`                                                                            |
| Main action                  | `<button type="button" class="nkzw-button" data-variant="primary">`                                                                                         |
| Mode controls                | `<div class="nkzw-segments" role="group" aria-label="View">` with `nkzw-button` children and explicit `aria-pressed` states                                 |

Use `.nkzw-grid` with `data-nkzw-columns="4"` for a responsive grid. Adjust gaps with `data-nkzw-gap="24"`. Use `data-tone="success"` for positive decisions, `data-tone="danger"` for destructive actions and native `disabled` for unavailable ones.

Use `data-nkzw-editor` for the toolbar-free Apollo Tiptap editor. The attribute supplies its accessible name. Put escaped Markdown inside the div for an initial draft. Read `element.dataset.value` on `change` to use the current Markdown. The report embeds the editor only when requested.

## Give readers a way back

Use the [worker comparison](../assets/workers.html) as a starting point for longer reports. Keep navigation beside the page and every piece of report content inside it. The layout places links above the page when the container is narrow. Use native fragment links so navigation works offline without scripts. In generated HTML, `data-nkzw-report-nav` highlights the current section as the reader scrolls. List the links in page order. In React, set `aria-current="location"` on the active link.

```html
<div class="nkzw-report-layout">
  <nav aria-label="Report sections" data-nkzw-report-nav>
    <a href="#decision">Recommendation</a>
    <a href="#runs">Export times</a>
  </nav>
  <main class="nkzw-page nkzw-report">
    <header id="decision">
      <h1 class="nkzw-title">Start with four workers</h1>
      <p>Four workers meet the simulated 16 s deadline.</p>
    </header>
    <section id="runs">
      <h2 class="nkzw-heading">Export times</h2>
      <div class="nkzw-panel nkzw-stack">
        <p>Doubling the worker count saves another 4 s and costs 384 MB.</p>
      </div>
    </section>
  </main>
</div>
```

For a short report, use the same main element without the navigation and layout wrapper. Group the recommendation, controls and evidence by purpose. Wrap a wide table in `<div class="nkzw-report-table">` so it scrolls within its box.

## Frame a demo

Keep `nkzw-report` when you need more space. Use `data-nkzw-width="wide"` for a large preview with a short explanation beside it. Each demo gets a separate section. On narrow screens the explanation moves below the preview. Use just `nkzw-report-stage` inside a reading-width report when there is no second column.

```html
<main class="nkzw-page nkzw-report" data-nkzw-width="wide">
  <header>
    <h1 class="nkzw-title">Cache repeated searches</h1>
    <p>In this simulation the second search takes half as long.</p>
  </header>
  <section id="search">
    <h2 class="nkzw-heading">Compare the same query</h2>
    <div class="nkzw-report-demo">
      <figure class="nkzw-report-stage">
        <figcaption>Step through the first and second requests.</figcaption>
        <div data-nkzw-steps>
          <div data-nkzw-step="First request">120 ms with or without a cache</div>
          <div data-nkzw-step="Second request">60 ms cached, 120 ms uncached</div>
        </div>
      </figure>
      <div>
        <div class="nkzw-panel nkzw-stack">
          <p>The cache helps only after the first request.</p>
        </div>
        <details>
          <summary>What stays fixed?</summary>
          <p>Both requests use the same query and the same index.</p>
        </details>
      </div>
    </div>
  </section>
</main>
```

Use native details with a summary as the first child in a fragment passed to `renderReport`. It adds Apollo’s disclosure surface, SVG caret and body spacing, including when scripts are disabled. Keep `open` for initially visible content. Omit extra panel wrappers, triangle characters and custom marker CSS. In React, use `Disclosure` from `@nkzw/design`.

## Add interactions

Use the [interactive control recipes](interactions.md) for equations, linked charts, scrubbers, animated results and visual comparisons. Each example works in a single generated HTML file.

For a long report, add `<div data-nkzw-search></div>` near the title. Give each searchable heading an ID, such as `<h2 id="search" data-keywords="latency,p95">Search results</h2>`. The generator bundles `@nkzw/typeahead` and its styles into the file. Readers can search by heading or keyword and press Enter to jump to a section. Keep the sections readable without JavaScript.

Use `<code>` for inline code. For a block, put escaped source inside `<pre><code class="language-tsx">…</code></pre>`. Replace `tsx` with the source language. The generator embeds Fira Code and uses `@pierre/highlights` with Apollo’s Licht and Dunkel themes. Leave the colors and background to the preset.

To copy a recommendation or code sample, put an ID on the text and place `<div data-nkzw-copy="summary" data-label="Copy summary"></div>` beside the element with `id="summary"`. The button includes a manual fallback.

Wrap a reader-paced walkthrough in `data-nkzw-steps`. Give each direct child a descriptive `data-nkzw-step` label and a complete view. The controls provide previous, next, restart and a slider with no timer. See the [comparison example](../assets/comparison.html).

Reserve `data-nkzw-player` for visual frames of the same process, as in the [queue simulation](../assets/playback.html). Each `data-nkzw-step` should update the same diagram in place, such as the current cell and visited path in a grid search. Play advances immediately, then every 600 ms until the final frame. Pause or seek to inspect a frame. This fixed cadence illustrates a sequence. Use a custom timeline for actual event intervals or continuous motion.

Animate a shared diagram with `--nkzw-step-index`, the zero-based position on the wrapper. Keep its layout stable, respect reduced motion and put explanations outside it. Both modes show every step in print and without JavaScript.

For discrete comparisons, point `data-nkzw-bars` at an accessible table. The first column names each approach. Put one nonnegative number per remaining cell and use the same unit for every metric. Readers can switch between the columns. The chart sorts largest first by default. Set `data-order="ascending"` when less is better. Keep the table available for exact values. See the [working example](../assets/comparison.html).
