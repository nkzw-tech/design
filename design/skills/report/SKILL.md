---
name: report
description: Build an interactive Apollo report that lets readers test a recommendation, compare alternatives and explore the evidence. Use for recommendations, walkthroughs and performance analysis.
---

Apply the [shared design defaults](../design/SKILL.md) and [writing guide](../design/writing.md). Use [$mockup](../mockup/SKILL.md) when the main task is choosing a design.

## Use the streaming report as the reference

Start with [Streaming in fate](https://design.nakazawa.tech/report). At 900 ms, three panels appear while the other dashboard is still loading. Switch to 90 ms and the advantage disappears. The reader can see why the recommendation changes before reading a chart.

Study the [dashboard and experiment](assets/streaming/Report.tsx), [responsive layout](assets/streaming/report.css) and [shared playback clock](assets/streaming/usePlayback.ts). Follow the same order in HTML or React. Lead with the result, show the actual experience on the same input, let readers find the boundary, then show how you measured it. Adapt the interaction to the decision. Keep the comparison aligned and stable as results change.

## Start with the decision

Read the request and follow-ups. What should the reader do next, which alternative is credible and what evidence could change the call? Build the smallest working experiment that answers those questions before writing the explanation. Answer a simple lookup directly and honor requests for static documents.

Open on the most revealing case. Fit the recommendation, an obvious action and its visible consequence together in the first desktop viewport. Put the experiment directly after the recommendation on phones. Give each independent decision its own experiment.

- **Choose a plan.** Start with a recommended set. Let readers add or remove work and see the scope, risks, dependencies and what remains unresolved change together. Distinguish estimates from measurements. Let them take the resulting plan with them.
- **Compare implementations.** Run the same action against the baseline and alternative side by side. Show the affected interface or state itself, such as the rows left after deleting a record. Try the case that passes and the one that breaks. For failures, show what survived and let readers retry.
- **Explain a system.** Let readers cause a failure or change an input. Trace it through the affected stages to the final output. Connect the result to the choice and explain any costs or unknowns.
- **Compare measurements.** Let readers move a constraint or inspect a real observation. Show the threshold where the recommendation changes or explain why it holds. Use recorded cases when data is sparse. Label replays and simulations, and never invent measurements.

Keep the baseline in view and make it easy to restore. Navigation, tabs, filters, reveals and swapping static tables or paragraphs alone do not count. Use tables for exact evidence after the experiment. When the subject is the text itself, let readers compare relevant passages directly.

## Structure the report

Lead with the proposals, your recommendation and the tradeoff that could change it. Name the outcome in the heading. “Search missed the budget by 40 ms” tells the reader where to look. Keep setup and background short.

Make the central idea visible. Show a request moving through a system, line up two outcomes on the same input or mark the point where a recommendation changes. Give one short prompt beside the controls. Keep scales consistent across comparisons.

Finish with the evidence. Give values, units, sources, conditions, sample counts, method and limitations. Link to the run or include a reproducible command. Identify simulations next to the relevant result. Say what remains unknown when measurements are unavailable.

- Compare discrete results with sorted horizontal bars starting at zero. Put the best result first.
- Use lines for change over time and distribution plots for variability.
- Label values directly and provide accessible data. Put the takeaway and any caveat that affects it beside the evidence.

## Frame the report

Use the component guide’s spacing and typography. Keep the entire report inside one page, including the conclusion, captions, sources and actions. Use `Page` from `@nkzw/design/layout` with `className="nkzw-report"` in React or `<main class="nkzw-page nkzw-report">` in HTML.

- Keep headings and a short subtitle on the canvas. Give the main comparison room. Use a `Box` from `@nkzw/design` or `<div class="nkzw-panel nkzw-stack">` to group related controls and results. Let prose flow under headings. Avoid nested panels.
- Use a [left sidebar](references/html.md#give-readers-a-way-back) for long reports with distinct destinations. Skip it for a focused comparison. Link to the headings and highlight the current section. On phones, place the links above the page. Use a single reading column for a short, linear report.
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

Start with one offline HTML file. Write a trusted HTML fragment using the [markup and controls](references/html.md) or adapt the [minimal HTML comparison](assets/comparison.html). Escape dynamic text. Replace all illustrative values and copy.

```sh
pnpx @nkzw/design report body.html "Search latency" > report.html
```

With a project installation, use `pnpm exec design`. In a source checkout, run `vp run build:package` first and use `node design/scripts/cli.js`.

When fresh data or shared state requires a server, use the existing host or [start a local Vite+ and Void app](references/live.md). Keep secrets on the server.

Inspect the first screen at desktop and phone sizes. Can a reader tell what to do, try it and understand the result without reading the rest? Hide the explanation temporarily. If the change is only apparent from the prose or numbers in a table, redesign the experiment.

Exercise each decision in the rendered report. Test the baseline, a competing case, the boundary and reset. Check both ends of numeric ranges and the longest state. Verify the visible outcome and guidance against the evidence. Keep essential evidence readable with disclosures closed and scripts off. Check links and commands. In the handoff, suggest one specific action and what the reader will see.
