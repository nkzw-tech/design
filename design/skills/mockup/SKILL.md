---
name: mockup
description: Build an interactive design review with @nkzw/design, compare usable alternatives side by side and collect explicit choices and notes. Use for mockups, component variants and product design decisions.
---

Follow the [shared design defaults and installed reference](../design/SKILL.md). Start with what the reviewer needs to decide. For a single requested change, show that change directly. Avoid manufacturing options to fill a grid.

## Apply review feedback

Before changing a design, open **Decisions** in the reviewer’s original browser and review URL, or read every decision in their JSON export. Read the notes on open items and change requests as well as chosen designs. **Review choices** only shows confirmed picks. For an updated decision, check previous notes in its preview.

Preserve requested wording exactly and verify it in the rendered result. Leave approvals and notes intact. If the original review is inaccessible, ask for **Copy decisions** or **Export JSON** before inferring preferences from an empty review.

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

Use stable IDs containing letters, digits, hyphens or underscores. Change only the affected `revision` when the task or design changes. Preserve earlier notes. Save silently. Provide export on failure. Keep applying choices to the product a separate, explicit step.

Run the review locally. Try a thumbnail, switch options, choose one, add a note and reload. Verify the choice survives, untouched items remain open and exported decisions match the review. Verify an updated revision reopens only its own decision and a blocked save still allows export.
