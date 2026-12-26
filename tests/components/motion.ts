import { onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';

export async function enableMotion() {
  onTestFinished(() => commands.setReducedMotion(true));
  await commands.setReducedMotion(false);
}
