import { buildMockups } from './mockup-html.js';
const [input, output, title] = process.argv.slice(2);
if (!input || !output) {
  throw Error('Pass a React entry file and an output HTML path.');
}
await buildMockups(input, output, title);
