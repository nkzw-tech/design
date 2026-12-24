import { highlightCodeTokens } from '@nkzw/design/code';
import { slideTransition } from '@nkzw/design/remdx';
import fbtee from '@nkzw/vite-plugin-fbtee';
import remdx from '@nkzw/vite-plugin-remdx';
import { voidReact } from '@void/react/plugin';
import { defineConfig } from 'vite-plus';
import { voidPlugin } from 'void';
import { requests, previewLines } from './src/home/requests.ts';

// Highlight the fixed review fixture once, without loading a grammar in the browser.
const lines = new Set([
  ...previewLines.map((line) => line.replace(/^[+-]/, '')),
  ...requests.flatMap((request) =>
    request.files.flatMap((file) => file.lines.map((line) => line.replace(/^[+-]/, ''))),
  ),
]);
const highlighted = Object.fromEntries(
  Array.from(lines, (line) => [line, highlightCodeTokens(line, 'tsx')[0]]),
);

export default defineConfig({
  define: {
    __CODIFF_LINES__: JSON.stringify(highlighted),
    // Share the deck animation without applying ReMDX's full-page CSS to the guide.
    __SLIDE_TRANSITION__: JSON.stringify(slideTransition),
  },
  plugins: [
    fbtee(),
    remdx(),
    voidPlugin(),
    // The linked workspace packages already ship compiled JavaScript.
    voidReact({
      react: {
        compiler: { panicThreshold: 'all_errors' },
        exclude: [/\/node_modules\//, /\/dist\//],
      },
      viewTransitions: true,
    }),
  ],
});
