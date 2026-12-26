import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { checkOverview } from '../design/skills/mockup/scripts/check-overview.mjs';
import { buildMockups } from './mockup-html.js';

const {
  positionals: [input, output, title],
  values: { check, port, serve },
} = parseArgs({
  allowPositionals: true,
  options: { check: { type: 'boolean' }, port: { type: 'string' }, serve: { type: 'boolean' } },
});
if (!input || !output) {
  throw Error('Pass a React entry file and an output HTML path.');
}
await buildMockups(input, output, title);
if (check) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(output).href);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ height: 800, width });
      await checkOverview(page);
    }
  } finally {
    await browser.close();
  }
}
if (serve) {
  const { serveMockup } = await import('../design/scripts/mockup.js');
  await serveMockup(port ? [output, '--port', port] : [output]);
}
