---
name: mockup
description: Build an interactive design review with @nkzw/design, compare usable alternatives side by side and collect explicit choices and notes. Use for mockups, component variants and product design decisions.
---

Follow the [shared design defaults](../design/SKILL.md). Start with what the reviewer needs to decide. For a single requested change, show that change directly. Avoid manufacturing options to fill a grid.

## Build a fair comparison

- Give each decision one realistic task. Name options by the difference someone can see or feel. Explain the consequence briefly when it is unclear.
- Reuse the product’s components, typography, content and interaction model. Keep the same data, starting state and viewport across alternatives. Make the important interaction work. Isolate edits and side effects from real accounts and production data.
- Use the actual Apollo controls in each preview, including toolbar-free `MarkdownEditor` for multiline text. Keep the workspace’s built-in notes editor. Check both the full preview and its thumbnail.
- Center fixed-size examples. Anchor changing examples at the top and reserve space for the largest state. Keep captions at a consistent gap. Keep example interactions independent from any props editor.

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

Run the review locally. Try a thumbnail, switch options, choose one, add a note and reload. Verify the choice survives, untouched items remain open and exported decisions match the review. Test narrow screens and keyboard navigation.
