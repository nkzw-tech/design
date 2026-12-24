import { parseArgs } from 'node:util';
import { options, defaults, shapeNames, setupPlan } from '../dist/setup.js';

export async function configure(args) {
  const { values } = parseArgs({
    args,
    options: {
      ...Object.fromEntries(Object.keys(options).map((key) => [key, { type: 'string' }])),
      json: { type: 'boolean' },
      yes: { type: 'boolean' },
    },
  });
  const preferences = { ...defaults };
  for (const [key, allowed] of Object.entries(options)) {
    const value = values[key];
    if (value === undefined) {
      continue;
    }
    if (!allowed.includes(value)) {
      throw new Error('Invalid --' + key + '. Choose ' + allowed.join(', ') + '.');
    }
    preferences[key] = value;
  }
  const questions = ['accent', 'shape', 'density'].filter((key) => values[key] === undefined);
  if (
    questions.length &&
    !values.json &&
    !values.yes &&
    process.stdin.isTTY &&
    process.stdout.isTTY
  ) {
    const { cancel, isCancel, select } = await import('@clack/prompts');
    const labels = { accent: 'Accent', density: 'Control size', shape: 'Corners' };
    for (const key of questions) {
      const answer = await select({
        initialValue: defaults[key],
        message: labels[key],
        options: options[key].map((value) => ({
          label: key === 'shape' ? shapeNames[value] : value[0].toUpperCase() + value.slice(1),
          value,
        })),
      });
      if (isCancel(answer)) {
        cancel('Setup canceled.');
        process.exitCode = 130;
        return;
      }
      preferences[key] = answer;
    }
  }
  const plan = setupPlan(preferences);
  if (values.json) {
    console.log(JSON.stringify({ ...preferences, ...plan }));
    return;
  }
  const commands =
    preferences.project === 'new'
      ? ['vp create fate', 'Run the following in the new app directory.']
      : [];
  console.log(
    [
      ...commands,
      'pnpm add @nkzw/design',
      '',
      "import { Button } from '@nkzw/design';",
      '',
      `<main ${plan.attributes}>`,
      '  <Button>Continue</Button>',
      '</main>',
      '',
      'Agent prompt',
      '',
      plan.prompt,
    ].join('\n'),
  );
}
