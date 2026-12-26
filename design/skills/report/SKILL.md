---
name: report
description: Build an interactive Apollo report that lets readers test a recommendation, compare alternatives and explore the evidence. Use for recommendations, walkthroughs and performance analysis.
---

Apply the [shared design defaults and installed reference](../design/SKILL.md). Use [$mockup](../mockup/SKILL.md) when the main task is choosing a design.

## Design the interaction first

Start by asking what the reader could change, compare or investigate that might change the decision. Build that interaction before drafting the explanation. Analytical reports should give the reader at least one working way to explore the solution space, immediately after the recommendation. A request for a static document takes precedence.

- Give the reader a real decision to test. Let them adjust a constraint, run competing approaches on the same input, or trace a selected event through the evidence.
- Keep a baseline visible. Connect the control to the result and its implications. Show where another option wins, or explain why the same option holds up. Make it easy to return to the starting case.
- For qualitative questions, let the reader choose a scenario or failure and follow its consequences through an actual example, diagram or source trace. When data is sparse, expose the available cases and limits. Never invent measurements to make a control work.
- Navigation, disclosures, tooltips, copy buttons, a static chart or steps that swap paragraphs alone do not count. When the subject is the text itself, lead with the relevant passages and use typography and spacing to make them easy to read. Answer a simple lookup directly.

## Structure the report

Lead with the proposals, your recommendation and the tradeoff that could change it. Name the outcome in the heading. “Search missed the budget by 40 ms” tells the reader where to look. Keep setup and background short.

Make the central idea visible. Show a request moving through a system, line up two outcomes on the same input or mark the point where a recommendation changes. Give one short prompt beside the controls. Keep scales consistent across comparisons.

Finish with the evidence. Give values, units, sources, conditions, sample counts, method and limitations. Link to the run or include a reproducible command. Identify simulations next to the relevant result. Say what remains unknown when measurements are unavailable.

- Compare discrete results with sorted horizontal bars starting at zero. Put the best result first.
- Use lines for change over time and distribution plots for variability.
- Label values directly and provide accessible data. Put the takeaway and any caveat that affects it beside the evidence.

## Frame the report

Follow the component guide’s layout. Keep the entire report inside one page, including the conclusion, captions, sources and actions. Use `Page` from `@nkzw/design/layout` with `className="nkzw-report"` in React or `<main class="nkzw-page nkzw-report">` in HTML.

- Keep headings and a short subtitle on the canvas. Give the main comparison room. Use a `Box` from `@nkzw/design` or `<div class="nkzw-panel nkzw-stack">` to group related controls and results. Let prose flow under headings. Avoid nested panels.
- Default to a [left sidebar](references/html.md#give-readers-a-way-back) for reports with several sections. Link to the headings and highlight the current section. On phones, place the links above the page. Use a single reading column for a short, linear report.
- Follow the [demo checks](../design/SKILL.md#build-a-demo). Keep instructions next to their controls. Use the [demo layout](references/html.md#frame-a-demo) for a wide preview with a separate explanation.
- For multiline writing offline, use `<div data-nkzw-editor="Notes"></div>`. Use React when a demo needs a component that the offline generator does not support.
- Keep the main reading path open. Reserve `Disclosure` or `<details>` for material readers can skip entirely, such as raw logs or a full source listing. Never hide a proposal, demo, key assumption, limitation or deciding evidence behind a click.

## Choose the simplest visualization that answers the question

Keep the recommendation and key values visible before the first interaction. Choose the smallest set of controls that lets the reader challenge the conclusion.

- **What makes up the result?** Prefer `ExplodedView` for real layers that readers can separate, hide and reassemble. Supply aligned transparent images in drawing order. Use a labeled diagram for a fixed structure or `ComparisonLens` for two aligned screenshots.
- **When does it happen?** Use a `DirectManipulation` filmstrip when readers need to find a change across ordered frames. Label positions with actual times or values. Use a handle for a subject moving along a path.
- **What else changed at the peak?** Use `LinkedExploration` when pinning one timestamp across series or logs reveals a relationship. Align samples, show units and preserve gaps in the evidence. A single trend needs only a line chart.
- **What has to shrink?** Use `ElasticBudget` only when the total stays fixed. Choose lockable sliders for precise amounts or constraints and the mix pad for exploring relative shares among exactly three allocations. Show the original split separately. Use a bar chart for a breakdown readers only need to compare.
- **Where does the recommendation change?** Put a bounded `Scrubber` in a sentence for one assumption. Use `InteractiveEquation` when the shape of the curve or a threshold matters. Keep units visible and update the result and recommendation together.

Start at the recommended settings and state what stays fixed. See the [offline recipes](references/interactions.md), [worker example](assets/workers.html) and [React guide](../design/interactions.md).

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

Before delivery, try the baseline, a competing case and the boundary between them in the rendered report. Check both ends of numeric ranges. Verify that inputs, visual results and guidance agree, then restore the baseline. If only the control changes, fix it. In the handoff, suggest one specific experiment. Check links and commands. With every disclosure closed, check that readers can understand and challenge the recommendation. Try the longest state of each demo. Keep the evidence readable without JavaScript. Remove repeated setup, filler and prose that just reads the chart aloud.
