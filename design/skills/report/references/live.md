# Live reports

Use the host’s server when available. For a new local report, run these commands in an empty directory.

```sh
pnpm add -D void
pnpm void init --framework react --starter static --deploy none --no-git
pnpm add @nkzw/design
vp run dev
```

Use the SQLite starter instead if reviewers need persisted shared state. Keep data access in Void server routes. Return only the fields the report needs. Use the generated project’s route conventions and the guides in `node_modules/void/docs`.

Use the [optional React components](../../design/interactions.md) for interactive content. Keep data and calculations in the host. Import from a dedicated entry such as `@nkzw/design/linked-exploration` or `@nkzw/design/interactive-equation`.

Render the report with `@nkzw/design` under `data-nkzw="auto"` and charts from `@nkzw/design/charts`. Show when data was collected and retain the previous result during refresh. Test failed requests and recovery. Run `vp check` and `vp run build` before handing over the local preview.

Use `Page` from `@nkzw/design/layout` with `className="nkzw-report"` inside a main landmark. Put the heading and subtitle first, then group related prose and controls in `<Box className="nkzw-stack">` from `@nkzw/design`. For longer reports use the [sidebar layout](html.md#give-readers-a-way-back) with `className` and section links. Keep all content inside `Page`. Show the comparison, assumptions and evidence inline. Reserve `Disclosure` from `@nkzw/design` for optional material like a full trace. For prose, use `Markdown` from `@nkzw/design/markdown`.

## Adapt the streaming report

The [website example](https://design.nakazawa.tech/report) uses [Report.tsx](../assets/streaming/Report.tsx), [report.css](../assets/streaming/report.css) and [usePlayback.ts](../assets/streaming/usePlayback.ts). Copy the three files together into the app, add `@phosphor-icons/react` for the player icons and render `<Report />` inside the Apollo theme. For a single HTML file, use the [offline controls](html.md) to reproduce the interaction.

Replace the dashboard with the surface affected by the decision. Both previews use the same clock. The scrubber and presets change the input, the player shows when each panel arrives, and the linked chart lets readers find where streaming stops helping. Keep measured cases distinct from simulated values.

## Keep the calculation and the evidence in sync

For a sampled curve, put the selected row in one piece of state. This example assumes an export time in seconds for every worker count from one to the length of the array. Pass the same rows to the evidence table. For a continuous model, recompute the samples when an assumption changes.

```tsx
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';

function ExportTime({ times }: { times: ReadonlyArray<number> }) {
  const [index, setIndex] = useState(0);
  const current = Math.min(index, times.length - 1);
  if (times.length < 2) {
    return <p>Two worker counts are needed to compare export times.</p>;
  }
  return (
    <InteractiveEquation
      axis="Workers"
      format={(seconds) => seconds.toFixed(1) + ' s'}
      index={current}
      labels={times.map((_, i) => String(i + 1))}
      name="Export time"
      onChange={setIndex}
      values={times}
    >
      <Scrubber
        label="Workers"
        max={times.length}
        min={1}
        onChange={(count) => setIndex(count - 1)}
        value={current + 1}
        variant="underline"
      />{' '}
      {current === 0 ? 'worker takes' : 'workers take'} {times[current].toFixed(1)} s.
    </InteractiveEquation>
  );
}
```

For synchronized readings, use `LinkedExploration` from `@nkzw/design/linked-exploration`. Pass one `labels` array for the shared timestamps and a `series` array of named numeric values. Use the child callback to highlight the event at the current index or call `pin(index)` from an event in the log. Preserve missing readings as gaps in the evidence and only plot aligned, complete series.
