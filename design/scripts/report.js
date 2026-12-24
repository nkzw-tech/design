import { readFileSync } from 'node:fs';
import { renderReport } from '../dist/reports.js';

export async function writeReport([file, title = 'Report', theme, accent, shape]) {
  const body = readFileSync(file || 0, 'utf8');
  process.stdout.write(await renderReport({ accent, body, shape, theme, title }));
}

if (import.meta.main) {
  await writeReport(process.argv.slice(2));
}
