---
name: report
description: Turn findings, proposals or measurements into a readable HTML report or interactive technical comparison with @nkzw/design. Use for recommendations, walkthroughs and performance analysis.
---

Apply the [shared design defaults](../design/SKILL.md). Use [$mockup](../mockup/SKILL.md) when the main task is choosing a design.

## Tell the reader what to do

Lead with the proposals, your recommendation and the tradeoff that could change it. Name the outcome in the heading. “Search missed the budget by 40 ms” tells the reader where to look. Keep setup and background short.

Let the reader try the same example next. Explain what changes when they act. Compare alternatives on identical inputs. Put alternatives side by side only when they answer the same question with comparable inputs and proportions.

Finish with the evidence. Give values, units, sources, conditions, sample counts, method and limitations. Link to the run or include a reproducible command. Identify simulations next to the relevant result. Say what remains unknown when measurements are unavailable.

- Compare discrete results with sorted horizontal bars starting at zero. Put the best result first.
- Use lines for change over time and distribution plots for variability.
- Label values directly. Provide accessible data. In React, compose a separate `Disclosure` for supporting tables or downloads.

## Frame the report

- Start with `nkzw-page nkzw-report`. Keep a shared left edge and a readable text column, even in a wide report. Use Apollo’s type, spacing and surfaces. Avoid page-wide style resets.
- Give unrelated demos separate, linkable sections. Put one short instruction above each preview and keep its controls inside the frame. Use the [demo layout](references/html.md#frame-a-demo) to put the explanation beside the preview on wide screens and below it on phones.
- For a direct comparison, match frame sizes, align the controls and media, and use the same gap to each caption. Stack the examples if their shapes or heights fight the layout. Reserve space for changing content.
- Use the shared components in the report and its demos. For multiline writing, use `<div data-nkzw-editor="Notes"></div>` offline or `MarkdownEditor` with `toolbar={false}` in React. Use React when a demo needs a component that the offline generator does not support.
- Use Apollo `Disclosure` for supporting detail. The offline report command styles `<details><summary>…</summary>…</details>` automatically. Never draw a caret with a text character.

## Let the reader test the recommendation

Pick the smallest interaction that could change the decision. Use the [offline control recipes](references/interactions.md) and [worker example](assets/workers.html) for single files or the [React interaction guide](../design/interactions.md) in an app.

- Use `InteractiveEquation` to explore a threshold, `Scrubber` to vary an assumption in a sentence and `AnimatedNumber` to follow a changing estimate.
- Use `LinkedExploration` for a shared crosshair across synchronized measurements such as CPU and memory. Let readers pin the relevant sample.
- Use `ComparisonLens` for aligned before and after images, `ExplodedView` for independently inspectable layers and `ExpandableSurface` to open visual evidence in place.

- Use `ElasticBudget` to show what must shrink when one allocation grows, with the original measurements in a separate table.
- Use `DirectManipulation` for ordered visual samples, `SelectiveUndo` to isolate the effect of independent changes and `SharedFraming` to test which details survive across formats.

Keep the starting state consistent with the recommendation. State what stays fixed when a reader changes an input. Keep exact evidence available and skip controls that add no insight.

## Choose steps or playback

Default to manual steps for a walkthrough. Before adding Play, ask what the reader learns by watching time pass.

- **Use manual steps when order matters.** Let readers inspect architecture layers, follow a call through source files or compare snapshots at their own pace. Use `data-nkzw-steps` with named steps, previous, next and direct navigation. Keep the current step visible until the reader acts. Omit Play and timers.
- **Use a player when motion explains the result.** Show [a queue draining](assets/playback.html), requests overlapping or a search frontier expanding in one stable view. Use `data-nkzw-player` for evenly spaced visual frames. Start paused, show a change immediately on Play and aim for a meaningful update every 0.5–1 second. Preserve relative timing for measured traces and label any time scaling. Support pause, replay and manual inspection. Leave the final state visible.

Watch one run. Switch to steps if Play only swaps text, code or slides, or if readers have to pause to read. A fade between static panels still calls for steps.

## Deliver the report

Start with one offline HTML file. Write a trusted HTML fragment using the [markup and controls](references/html.md) or adapt the [comparison](assets/comparison.html). Escape dynamic text. Replace all illustrative values and copy.

```sh
pnpx @nkzw/design report body.html "Search latency" > report.html
```

With a project installation, use `pnpm exec design`. In a source checkout, run `vp run build:package` first and use `node design/scripts/cli.js`.

When fresh data or shared state requires a server, use the existing host or [start a local Vite+ and Void app](references/live.md). Keep secrets on the server.

Follow the report yourself. Check links, commands, controls and calculations. Open the delivered file offline at phone and desktop widths. Inspect each section link, open disclosures and try the longest state of each demo. Check edges, wrapping and gaps in the rendered result. Keep the evidence readable without JavaScript. Remove repeated setup, filler and prose that just reads the chart aloud.
