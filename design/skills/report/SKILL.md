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

Follow the component guide’s layout. Keep the entire report inside one page, including the conclusion, captions, sources and actions. Use `Page` from `@nkzw/design/layout` with `className="nkzw-report"` in React or `<main class="nkzw-page nkzw-report">` in HTML.

- Keep headings and a short subtitle on the canvas. Put each argument, demo or set of results in a `Box` from `@nkzw/design` or `<div class="nkzw-panel nkzw-stack">`. Group an explanation with the thing it explains. A paragraph rarely needs a box of its own. Avoid nested panels.
- Default to a [left sidebar](references/html.md#give-readers-a-way-back) for reports with several sections. Link to the headings and highlight the current section. On phones, place the links above the page. Use a single reading column for a short, linear report.
- Anchor changing content at the top of a stable frame. Keep instructions next to their controls. Use the [demo layout](references/html.md#frame-a-demo) for a wide preview with a separate explanation. Match frame sizes and caption gaps for comparisons. Stack mismatched examples.
- Use the shared components in the report and its demos. For multiline writing, use `<div data-nkzw-editor="Notes"></div>` offline or `MarkdownEditor` with `toolbar={false}` in React. Use React when a demo needs a component that the offline generator does not support.
- Use Apollo `Disclosure` for supporting detail. The offline report command styles `<details><summary>…</summary>…</details>` automatically. Never draw a caret with a text character.

## Choose the simplest visualization that answers the question

Name the question before choosing a component. A sentence can give one result, a table can answer an exact lookup and a chart can reveal a pattern. Keep the recommendation and key values visible before the first interaction.

Add a control when the reader can test an assumption, inspect a relationship or discover where the conclusion changes. Give each view one job. If removing a control leaves the reader able to answer the question just as easily, remove it.

- **What makes up the result?** Prefer `ExplodedView` for real layers that readers can separate, hide and reassemble. Supply aligned transparent images in drawing order. Use a labeled diagram for a fixed structure or `ComparisonLens` for two aligned screenshots.
- **When does it happen?** Use a `DirectManipulation` filmstrip when readers need to find a change across ordered frames. Label positions with actual times or values. Use a handle for a subject moving along a path.
- **What else changed at the peak?** Use `LinkedExploration` when pinning one timestamp across series or logs reveals a relationship. Align samples, show units and preserve gaps in the evidence. A single trend needs only a line chart.
- **What has to shrink?** Use `ElasticBudget` only when the total stays fixed. Choose lockable sliders for precise amounts or constraints and the mix pad for exploring relative shares among exactly three allocations. Show the original split separately. Use a bar chart for a breakdown readers only need to compare.
- **Where does the recommendation change?** Put a bounded `Scrubber` in a sentence for one assumption. Use `InteractiveEquation` when the shape of the curve or a threshold matters. Keep units visible and update the result and recommendation together.

Start at the recommended settings and state what stays fixed. Test both bounds. See the [offline recipes](references/interactions.md), [worker example](assets/workers.html) and [React guide](../design/interactions.md).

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
