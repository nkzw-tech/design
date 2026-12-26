---
name: mockup
description: Build an interactive design review with @nkzw/design, letter the alternatives and recommend one per decision. Use for mockups, component variants and follow-ups like “choices made” to implement the reviewer’s picks.
---

Follow the [shared design defaults](../design/SKILL.md) and [writing guide](../design/writing.md). Start with what the reviewer needs to decide. For a single requested change, show that change directly. Avoid manufacturing options to fill a grid.

## Label and recommend

Give every variant a short, descriptive name. `MockupWorkspace` assigns A, B, C in option order, starting again for each decision. Keep that order stable within a revision. Use the same letter and name in chat, including when interpreting feedback like “A is good”. Resolve letters against the reviewed decision and revision. Keep semantic IDs for storage and URLs.

For each decision, recommend one option by ID with a one-sentence reason tied to the reviewer’s task. Name the tradeoff that matters. If the evidence is genuinely tied, say what would break the tie. Keep recommendations separate from picks. Only the reviewer chooses.

Check the installed workspace before building. If it lacks `recommendation`, prefix the option labels yourself and put “Recommended” and the reason in that option’s description. Check the rendered review for missing or doubled letters.

## Apply review feedback

**Choose** saves a decision in the review. When the reviewer says “choices made”, “I made my picks” or “done” in response to the review, read the results and implement the approved choices locally. Do not ask for confirmation or require the word “implement”. If they ask only for a summary, another mockup or a pause, follow that instruction instead.

Read the matching `<name>.decisions.json` beside the review HTML first, even after the server stops. For other reviews, use the supplied export or the host’s decision store. Match the review ID, decision IDs, revisions and option IDs against the source. Read all notes and prior revisions in `records`. Preserve the reviewer’s wording and leave the file untouched.

- Apply each current `status: "chosen"` decision with its notes, verify the result and share it for review.
- Leave open or outdated decisions unresolved. Treat change requests as feedback to revise the mockup. Never infer approval from a preview, recommendation or previous revision.
- Continue with independent approved choices. Ask only about missing or conflicting information that blocks the rest. If saved feedback is unavailable, request **Export JSON** or **Copy decisions**. Use the original browser’s **Decisions** panel only when asked.

Choices alone do not authorize pushing, merging, publishing or deploying.

## Serve a local review

Default to a self-contained HTML file with one top-level `MockupWorkspace`. Omit `embedded` and `endpoint`. Run this command on the trusted build and give the reviewer the printed loopback link.

```sh
pnpx @nkzw/design mockup my-review.html
```

The first edit creates `my-review.decisions.json` beside the HTML. Keep both in a private working directory outside version control. Remember the absolute file path for follow-up. Use the same filenames when rebuilding and reload the served page. Add `--port` to reuse a link. Opening the file directly keeps feedback in that browser only. Test choices and failure cases on a disposable copy with a different filename.

## Build a fair comparison

- Give each decision one realistic task. Name options by the difference someone can see or feel. Explain the consequence briefly when it is unclear.
- Reuse the product’s components, typography, content and interaction model. Keep the same data, starting state and viewport across alternatives. Make the important interaction work.
- Follow the [demo checks](../design/SKILL.md#build-a-demo) for the full preview and its thumbnail. Keep the workspace’s built-in notes editor.

## Keep the overview stable

Use the default `thumbnailMode="fit"` for app screens. Apollo scales a fixed frame and unmounts distant previews. For lightweight content that wraps, such as text drafts, use `thumbnailMode="natural"` on `MockupWorkspace` so every preview stays mounted at its content height. Reserve space for media with dimensions or an aspect ratio. Style the content you render and leave the workspace’s internal sizing and scroll behavior alone. On older versions without natural mode, keep the fixed frame.

Before handoff, scroll Overview to the bottom and back on wide and narrow screens. Reverse direction in small steps. Rows must keep their height and scrolling must follow the gesture. Repeat in Review choices if it scrolls. With Playwright, run [checkOverview(page)](scripts/check-overview.mjs) on a fresh review page at both widths. Fix any jumps and rerun the check.

## Match the preview to the decision

Use [optional interactions](../design/interactions.md) when they help someone compare. Use `ComparisonLens` for aligned visual changes and `ExplodedView` to inspect layers. Compare `CardStack` arrangements, `ExpandableSurface` layouts or `ImageAtmosphere` treatments with the same images. Use `ImageAccent` for a palette derived from artwork.

For a behavior decision, let the reviewer change a real input with `Scrubber`, inspect a tradeoff with `InteractiveEquation` or pin a point across charts with `LinkedExploration`. Keep initial values and scales identical. Use `AnimatedNumber` only where the change itself matters. Reserve `GenerativeMark` for a visual identity task. Keep votes in the workspace and preview state in the example.

Compare handle and filmstrip input with `DirectManipulation`, or on-image and stacked edit controls with `SelectiveUndo`. For `SharedFraming`, keep the same subjects and crop ratios across options. For `ElasticBudget`, keep the total, minimums and starting allocations identical.

## Collect decisions

Install `@nkzw/design` and `@nkzw/design-editor` together for React reviews. Use `MockupWorkspace` from `@nkzw/design/mockups` on a dedicated React page. Give the workspace the URL fragment for navigation. For a review inside another page, pass `embedded` to keep its URL and keyboard shortcuts intact.

```tsx
import { MockupWorkspace, type MockupReview } from '@nkzw/design/mockups';

const review: MockupReview = {
  id: 'search',
  title: 'Search',
  decisions: [
    {
      id: 'results',
      revision: 'dates',
      title: 'Results',
      task: 'Find the newest article.',
      recommendation: {
        option: 'rows',
        reason: 'Aligned dates make the newest article easier to spot.',
      },
      options: [
        { id: 'rows', label: 'Rows' },
        { id: 'cards', label: 'Cards' },
      ],
    },
  ],
};

<MockupWorkspace review={review} render={({ variant }) => <Results layout={variant} />} />;
```

First visits open Overview for multiple decisions and Preview for one. Preserve deep links and the returning reviewer’s position. Use Review choices to browse confirmed designs, open one to interact with it and use Compare to revisit alternatives. The Decisions popover holds notes, copy and JSON transfer. Keep these tools in the workspace.

Press `?` for shortcuts. Arrows move between options and decisions, Enter opens a focused thumbnail and Escape returns to the grid. Use `N` for the next open decision, `O` for Overview and `C` for Review choices. Leave keyboard input inside a demo or editor to that control.

Replace `Results` with the real preview. Use `decision` to select the task and `thumbnail` to skip global handlers and effects in Overview. A preview or default option never counts as approval.

Offer **Combined preview** only when several decisions form a distinct flow the reviewer can try end to end. For example, let them browse a collection, open details and save an item using their chosen layouts. Pass `renderChoices` for that flow. Omit it when the regular preview already shows the combination or the decisions are unrelated.

Use stable IDs containing letters, digits, hyphens or underscores. Change only the affected `revision` when the task or design changes. Preserve earlier notes. Save silently. Provide export on failure.

Check the letters and recommendation in Overview and Preview. Choose a different option, add a note and reload. Verify the choice survives, untouched items remain open and exported decisions match the review. Verify an updated revision reopens only its own decision and a blocked save still allows export.
