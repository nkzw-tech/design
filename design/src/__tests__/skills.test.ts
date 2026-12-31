import { execFile } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { expect, test as base } from 'vite-plus/test';

const execute = promisify(execFile);

function fixture(home: string, signal: AbortSignal) {
  const invoke = (cli: string, ...args: Array<string>) =>
    execute(process.execPath, [cli, ...args], {
      cwd: home,
      encoding: 'utf8',
      env: {
        CODEX_HOME: join(home, 'custom codex'),
        HOME: home,
        USERPROFILE: home,
      },
      signal,
    });
  const run = (...args: Array<string>) => invoke(resolve('design/scripts/cli.js'), ...args);
  const setup = (...args: Array<string>) => run('install', ...args);
  return { home, invoke, run, setup };
}

// Each concurrent scenario owns its home. Commands inside it still run in order.
const test = base.extend<{ cli: ReturnType<typeof fixture> }>({
  cli: async ({ signal }, provide) => {
    const home = mkdtempSync(join(tmpdir(), 'design skills '));
    try {
      await provide(fixture(home, signal));
    } finally {
      rmSync(home, { force: true, recursive: true });
    }
  },
}).concurrent;

test('installs durable copies for detected agents and can run again', async ({
  cli: { home, run, setup },
}) => {
  await expect(setup()).rejects.toMatchObject({ code: 1 });
  const roots = ['.claude', '.pi/agent', '.config/opencode', '.gemini/config'];
  for (const root of roots) {
    mkdirSync(join(home, root), { recursive: true });
  }
  await setup();
  await setup();
  expect(existsSync(join(home, 'custom codex'))).toBe(false);
  for (const root of roots) {
    for (const name of ['design', 'docs', 'report', 'mockup']) {
      const skill = join(home, root, 'skills', name);
      expect(realpathSync(skill)).toBe(join(realpathSync(home), root, 'skills', name));
      expect(readFileSync(join(skill, 'SKILL.md'), 'utf8')).toBe(
        readFileSync(join('design/skills', name, 'SKILL.md'), 'utf8'),
      );
    }
  }
  await run('uninstall');
  await run('uninstall');
  expect(existsSync(join(home, '.claude/skills/report'))).toBe(false);
});

test('targets one agent and renders the installed example from outside the project', async ({
  cli: { home, run, setup },
}) => {
  mkdirSync(join(home, '.claude'));
  await expect(setup('--agent=other')).rejects.toMatchObject({ code: 1 });
  await setup('--agent', 'codex');
  expect(existsSync(join(home, '.claude/skills'))).toBe(false);
  const example = join(home, 'custom codex/skills/report/assets/comparison.html');
  const report = await run('report', example, 'A & B', 'auto', 'purple', 'rounded');
  expect(report.stderr).toBe('');
  expect(report.stdout).toContain('<title>A &amp; B</title>');
  expect(report.stdout).toContain('data-nkzw-shape="rounded"');
  expect(report.stdout).toContain('<main class="nkzw-page nkzw-report">');
  expect(report.stdout).toContain('<div class="nkzw-panel nkzw-stack">');
  expect(report.stdout).toContain('data-nkzw-scrubber');
  expect(report.stdout).toContain('<div class="nkzw-report-table">');
  expect(report.stdout).toContain('<table id="times">');
  expect(report.stdout).toContain('<script>');
});

const link = (from: string, to: string) =>
  symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');

test('renames managed skills and leaves edited plural copies intact', async ({
  cli: { home, setup },
}) => {
  const root = join(home, 'custom codex/skills');
  await setup('--agent=codex');
  for (const name of ['mockup', 'report']) {
    renameSync(join(root, name), join(root, name + 's'));
  }
  writeFileSync(join(root, 'reports/notes.md'), 'local changes');
  await setup('--agent=codex');
  expect(existsSync(join(root, 'mockups'))).toBe(false);
  expect(readFileSync(join(root, 'reports/notes.md'), 'utf8')).toBe('local changes');
  for (const name of ['mockup', 'report', 'design']) {
    expect(readFileSync(join(root, name, 'SKILL.md'), 'utf8')).toContain('name: ' + name + '\n');
    expect(readFileSync(join(root, name, 'agents/openai.yaml'), 'utf8')).toBe(
      readFileSync(join('design/skills', name, 'agents/openai.yaml'), 'utf8'),
    );
  }
});

test('leaves a conflicting agent intact, including unrelated broken links', async ({
  cli: { home, run, setup },
}) => {
  const root = join(home, '.claude/skills');
  mkdirSync(join(root, 'report'), { recursive: true });
  writeFileSync(join(root, 'report/SKILL.md'), 'custom');
  link(join(home, 'unrelated'), join(root, 'mockup'));
  const before = readlinkSync(join(root, 'mockup'));
  await expect(setup()).rejects.toMatchObject({ code: 1 });
  expect(existsSync(join(root, 'design'))).toBe(false);
  await run('uninstall');
  expect(readFileSync(join(root, 'report/SKILL.md'), 'utf8')).toBe('custom');
  expect(readlinkSync(join(root, 'mockup'))).toBe(before);
});

test('refreshes both cached and missing links to a previous package version', async ({
  cli: { home, setup },
}) => {
  const previous = join(home, 'old/node_modules/@nkzw/design/skills');
  const target = join(home, '.claude/skills');
  mkdirSync(target, { recursive: true });
  mkdirSync(join(previous, 'design'), { recursive: true });
  for (const name of ['design', 'report']) {
    link(join(previous, name), join(target, name));
  }
  await setup();
  for (const name of ['design', 'report']) {
    expect(realpathSync(join(target, name))).toBe(join(realpathSync(target), name));
  }
  expect(existsSync(join(previous, 'design'))).toBe(true);
});

test('preserves local changes and extra files on update and uninstall', async ({
  cli: { home, run, setup },
}) => {
  const root = join(home, 'custom codex/skills');
  await setup('--agent', 'codex');
  const edited = join(root, 'design/SKILL.md');
  const extra = join(root, 'report/assets/extra.html');
  writeFileSync(edited, 'keep this');
  writeFileSync(extra, 'also keep this');
  await expect(setup()).rejects.toMatchObject({ code: 1 });
  await run('uninstall');
  expect(readFileSync(edited, 'utf8')).toBe('keep this');
  expect(readFileSync(extra, 'utf8')).toBe('also keep this');
  expect(existsSync(join(root, 'mockup'))).toBe(false);
});

test('supports opt-in checkout links and switching back to copies', async ({
  cli: { home, run, setup },
}) => {
  const skill = join(home, 'custom codex/skills/report');
  await run('link', '--agent=codex');
  expect(realpathSync(skill)).toBe(realpathSync('design/skills/report'));
  await setup();
  expect(realpathSync(skill)).not.toBe(realpathSync('design/skills/report'));
  await run('link');
  await run('uninstall');
  expect(existsSync(skill)).toBe(false);
});

test('survives removal of the pnpx package and updates the installed files on the next run', async ({
  cli: { home, invoke, setup },
}) => {
  const cache = join(home, 'temporary package');
  const cli = join(cache, 'scripts/cli.js');
  mkdirSync(join(cache, 'scripts'), { recursive: true });
  cpSync('design/scripts/cli.js', cli);
  cpSync('design/skills', join(cache, 'skills'), { recursive: true });
  const file = 'skills/report/references/html.md';
  writeFileSync(join(cache, file), 'old reference');
  await invoke(cli, 'install', '--agent=codex');
  rmSync(cache, { recursive: true });
  const installed = join(home, 'custom codex', file);
  expect(readFileSync(installed, 'utf8')).toBe('old reference');
  await setup();
  expect(readFileSync(installed, 'utf8')).toBe(readFileSync(join('design', file), 'utf8'));
});

test('installed skills can find their guides and generate a portable interactive report', async ({
  cli: { home, run, setup },
}) => {
  await setup('--agent', 'codex');
  const root = join(home, 'custom codex/skills');
  for (const guide of [
    'design/SKILL.md',
    'design/interactions.md',
    'design/writing.md',
    'report/SKILL.md',
    'report/references/html.md',
    'report/references/react.md',
    'report/references/live.md',
    'report/references/interactions.md',
    'mockup/SKILL.md',
    'docs/SKILL.md',
  ]) {
    const path = join(root, guide);
    const markdown = readFileSync(path, 'utf8');
    for (const [, href] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
      if (!href.startsWith('https:')) {
        expect(existsSync(resolve(path, '..', href.split('#')[0])), href).toBe(true);
      }
    }
  }
  for (const file of [
    'Report.tsx',
    'report.css',
    'Dashboard.tsx',
    'dashboard.css',
    'measurements.ts',
    'usePlayback.ts',
  ]) {
    expect(readFileSync(join(root, 'report/assets/streaming', file), 'utf8')).toBe(
      readFileSync(join('site/src/examples', file), 'utf8'),
    );
  }
  const report = await run('report', join(root, 'report/assets/workers.html'), 'Worker budget');
  expect(report.stdout).toContain('.nkzw-interactive-equation');
  expect(report.stdout).toContain('.nkzw-linked-exploration');
});

test('setup prints the same plan with website flags and skips interactive questions', async ({
  cli: { run },
}) => {
  const result = await run(
    'setup',
    '--project',
    'new',
    '--accent',
    'purple',
    '--shape',
    'rounded',
    '--density',
    'touch',
    '--json',
  );
  const plan = JSON.parse(result.stdout);
  expect(plan.attributes).toBe(
    'data-nkzw="auto" data-nkzw-accent="purple" data-nkzw-shape="rounded" data-density="touch"',
  );
  expect(plan.prompt).toContain('vp create fate');
  const command = await run(...plan.command.split(' ').slice(2));
  expect(command.stdout).toContain(plan.prompt);
  expect(command.stdout).toContain(plan.attributes);
  await expect(run('setup', '--shape', 'circle', '--yes')).rejects.toMatchObject({ code: 1 });
  const existing = JSON.parse((await run('setup', '--json')).stdout);
  const { attributes } = existing;
  for (const { attributes, prompt } of [existing, plan]) {
    expect(prompt).toContain("**Nakazawa Tech's Design System Apollo**");
    expect(prompt).toContain('\n\n- Run `pnpm add @nkzw/design`');
    expect(prompt).toContain('Import React components from `@nkzw/design`');
    expect(prompt).toContain(attributes);
    expect(
      prompt.endsWith('Show me the result in both light and dark mode on desktop and mobile.'),
    ).toBe(true);
    expect(prompt).not.toMatch(/package manager/i);
  }
  expect(existing.prompt).not.toContain('vp create fate');
  expect(attributes).toBe('data-nkzw="auto" data-nkzw-accent="blue" data-nkzw-shape="default"');
});

test('scaffolds editable React reports from the CLI and the installed skill', async ({
  cli: { home, invoke, run, setup },
}) => {
  const project = join(home, 'my report');
  const empty = join(home, 'custom');
  await run('report', '--new', empty);
  expect(readFileSync(join(empty, 'Report.tsx'), 'utf8')).toBe(
    readFileSync('design/skills/report/assets/react/Report.tsx', 'utf8'),
  );
  expect(existsSync(join(empty, 'performance'))).toBe(false);
  expect(existsSync(join(empty, 'streaming'))).toBe(false);
  await run('report', '--new', project, 'performance');
  expect(existsSync(join(project, 'streaming/usePlayback.ts'))).toBe(true);
  await expect(run('report', '--new', project, 'budget')).rejects.toMatchObject({ code: 1 });
  expect(readFileSync(join(project, 'Report.tsx'), 'utf8')).toContain('mode="replay"');
  await setup('--agent', 'codex');
  const create = join(home, 'custom codex/skills/report/scripts/create.mjs');
  const folder = join(home, 'plan');
  await invoke(create, folder, 'planning');
  expect(readFileSync(join(folder, 'Report.tsx'), 'utf8')).toBe(
    readFileSync('design/skills/report/assets/planning.tsx', 'utf8'),
  );
  expect(existsSync(join(folder, 'build.mjs'))).toBe(true);
  expect(existsSync(join(folder, 'performance'))).toBe(false);
});

test('scaffolds a docs site from the CLI and the installed skill', async ({
  cli: { home, invoke, run, setup },
}) => {
  const site = join(home, 'my docs');
  await run('docs', '--new', site);
  expect(readFileSync(join(site, 'docs.config.ts'), 'utf8')).toBe(
    readFileSync('design/skills/docs/assets/react/docs.config.ts', 'utf8'),
  );
  expect(JSON.parse(readFileSync(join(site, 'package.json'), 'utf8')).scripts.build).toBe(
    'node build.mjs',
  );
  await expect(run('docs', '--new', site)).rejects.toMatchObject({ code: 1 });
  await setup('--agent', 'codex');
  const copy = join(home, 'copy');
  await invoke(join(home, 'custom codex/skills/docs/scripts/create.mjs'), copy);
  expect(existsSync(join(copy, 'docs/index.md'))).toBe(true);
});
