# Make an offline report interactive

Start with a question the reader can test. The [cache comparison](../assets/comparison.html) connects one input to a chart and a recommendation that changes at a threshold. Start from the [worker example](../assets/workers.html) and use the [report generator](html.md). Each marker requests its own control. Keep the original tables, initial values, images and explanations readable offline and without scripts.

## Explore a table

Use a table ID without the hash. Put column names in one `thead` row and at least two complete samples in `tbody`. Put the input or time label first, then finite numbers without thousands separators or units. Give each result header readable text such as `<th data-label="Time" data-unit="ms">Time (ms)</th>`. Use distinct series names. Keep the table available for exact values.

- **What meets the target?** Use `<div class="nkzw-panel" data-nkzw-interactive-equation="runs" data-index="3" data-target="16"></div>`. The first numeric result is plotted against row position. Equally spaced increasing numeric inputs get a scrubber. Use `data-variant="curve"` to show multiple results together. Choose inputs that make sense as a sequence. Describe the formula or measurement method and identify simulations. The control reads rows and never evaluates a formula string.
- **What else happened at the spike?** Use `<div class="nkzw-panel" data-nkzw-linked-exploration="trace" data-index="4"></div>`. Align series on the same regularly spaced time samples. Pin a point with click, touch or arrow keys. Escape or Follow pointer resumes tracking. Add `data-pinned` to start at a specific event. Both table controls count indices from zero.

## Reallocate a fixed total

Use a table with distinct row names and nonnegative whole amounts in the first numeric column. Keep the table visible as the baseline. The control simulates reallocations and leaves the measurements intact.

```html
<div data-nkzw-elastic-budget="latency" data-variant="mix" aria-label="Latency budget"></div>
<table id="latency">
  <thead>
    <tr>
      <th>Stage</th>
      <th data-unit="ms">Time (ms)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Read</td>
      <td>20</td>
    </tr>
    <tr>
      <td>Process</td>
      <td>60</td>
    </tr>
    <tr>
      <td>Write</td>
      <td>20</td>
    </tr>
  </tbody>
</table>
```

Choose `sliders` to hit an exact target or lock one amount while changing another. Choose `mix` to explore relative shares among exactly three allocations. If the reader only needs to know which stage took longest, use sorted bars. Supply at least two rows. Convert fractional measurements to a smaller whole unit first.

## Change a number in a sentence

```html
<p>
  <span id="jobs" data-nkzw-scrubber aria-label="Jobs" data-min="2" data-max="20" data-step="1"
    >4</span
  >
  jobs at €3 each cost €<span data-nkzw-animated-number="jobs" data-scale="3" data-reserve="2"
    >12</span
  >.
</p>
```

A scrubber starts at its numeric text and supports dragging, typing and arrow keys. Choose `underline` (default), `chip` or `stepper` with `data-variant`. Read `dataset.value` on its bubbling `input` event for custom calculations. An animated result follows a scrubber or native numeric input by ID and displays input × `data-scale` + `data-offset` (defaults 1 and 0). Set `data-digits` for decimal places, `data-reserve` for digit widths and `data-variant` to `count`, `slide` or `fade`. Check the initial text by hand.

## Inspect images

For a map, use an exploded view to see what the transit layer adds, a filmstrip to see when the route appears and a before-and-after comparison to check a label change. If the question is simply how many milliseconds an approach saved, give the difference directly. Choose the one view that answers the question.

Wrap the images in one marked div. Use inline data URLs for a portable file. Give each image meaningful alt text and responsive sizing. Use an accessible label on the wrapper. Put any supporting text or actions outside it because the interactive view replaces its contents. A surface or atmosphere can read plain text from each figure’s `figcaption`. Use `data-variant` for the choices below.

| Marker                          | Contents and purpose                                                                                                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-nkzw-direct-manipulation` | Two or more equally sized images in sequence. Choose `handle` or `filmstrip`. Use `data-index` for the starting frame and optional `data-label` on each image for short tick labels.               |
| `data-nkzw-selective-undo`      | One base image followed by independently removable transparent overlays of the same dimensions. Put the layer names in alt text. Use `stack` for a list or `map` with a position on every overlay. |
| `data-nkzw-shared-framing`      | One image, a numeric `data-aspect-ratio` on the wrapper and named crop ratios. Use `focus` to drag or `pins` to protect selected subjects.                                                         |
| `data-nkzw-comparison-lens`     | Two identically framed images, before then after. Use `circle`, `squircle` or `split`. Set `data-aspect-ratio` to width divided by height and describe the difference in text.                     |
| `data-nkzw-exploded-view`       | At least two aligned transparent images, back to front. Use `depth` or `spread`, a numeric `data-aspect-ratio` and optional `data-separation` from 0 to 100. Use layer names as alt text.          |
| `data-nkzw-expandable-surface`  | A small collection of figures with distinct image sources. Use `folio` or `panorama` and optional `data-back-label`. The alt text becomes the item title.                                          |
| `data-nkzw-image-atmosphere`    | One image or figure. Choose `wash` or `light` only when the artwork itself matters. Keep data plots on neutral surfaces.                                                                           |

For a handle path or overlaid controls, put `data-x` and `data-y` on the relevant images. Use fractions from the top left. Keep the path continuous without crossing itself. For shared framing, name formats and subjects in the wrapper. An optional subject width and height describe the full extent around its center.

```html
<div data-nkzw-shared-framing data-variant="pins" data-aspect-ratio="1.6" aria-label="Crops">
  <img alt="A boat approaching a harbor" src="harbor.webp" />
  <span data-ratio="1">Square</span>
  <span data-ratio="0.5625">Phone</span>
  <span data-x="0.6" data-y="0.7" data-width="0.14" data-height="0.2">Boat</span>
</div>
```

Replace the image path with embedded data for a portable report. The HTML controls use supplied frames and layers. Use the React versions when the report needs to compute a new scene or apply custom edits.

Check the file offline, inspect the evidence with JavaScript disabled and test the controls with a keyboard at phone and desktop widths.
