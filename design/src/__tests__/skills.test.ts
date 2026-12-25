import { spawnSync } from 'node:child_process';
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
import { afterEach, expect, test } from 'vite-plus/test';

const homes: Array<string> = [];
afterEach(() => {
  for (const home of homes.splice(0)) {
    rmSync(home, { force: true, recursive: true });
  }
});

function fixture() {
  const home = mkdtempSync(join(tmpdir(), 'design skills '));
  homes.push(home);
  const invoke = (cli: string, ...args: Array<string>) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd: home,
      encoding: 'utf8',
      env: {
        CODEX_HOME: join(home, 'custom codex'),
        HOME: home,
        USERPROFILE: home,
      },
    });
  const run = (...args: Array<string>) => invoke(resolve('design/scripts/cli.js'), ...args);
  const setup = (...args: Array<string>) => run('install', ...args);
  return { home, invoke, run, setup };
}

test('installs durable copies for detected agents and can run again', () => {
  const { home, run, setup } = fixture();
  expect(setup().status).toBe(1);
  const roots = ['.claude', '.pi/agent', '.config/opencode', '.gemini/config'];
  for (const root of roots) {
    mkdirSync(join(home, root), { recursive: true });
  }
  expect(setup().status).toBe(0);
  expect(setup().status).toBe(0);
  expect(existsSync(join(home, 'custom codex'))).toBe(false);
  for (const root of roots) {
    for (const name of ['design', 'report', 'mockup']) {
      const skill = join(home, root, 'skills', name);
      expect(realpathSync(skill)).toBe(join(realpathSync(home), root, 'skills', name));
      expect(readFileSync(join(skill, 'SKILL.md'), 'utf8')).toBe(
        readFileSync(join('design/skills', name, 'SKILL.md'), 'utf8'),
      );
    }
  }
  expect(run('uninstall').status).toBe(0);
  expect(run('uninstall').status).toBe(0);
  expect(existsSync(join(home, '.claude/skills/report'))).toBe(false);
});

test('targets one agent and renders the installed example from outside the project', () => {
  const { home, run, setup } = fixture();
  mkdirSync(join(home, '.claude'));
  expect(setup('--agent=other').status).toBe(1);
  expect(setup('--agent', 'codex').status).toBe(0);
  expect(existsSync(join(home, '.claude/skills'))).toBe(false);
  const example = join(home, 'custom codex/skills/report/assets/comparison.html');
  const report = run('report', example, 'A & B', 'auto', 'purple', 'rounded');
  expect(report.stderr).toBe('');
  expect(report.status).toBe(0);
  expect(report.stdout).toContain('<title>A &amp; B</title>');
  expect(report.stdout).toContain('data-nkzw-shape="rounded"');
  expect(report.stdout).toContain('<main class="nkzw-page nkzw-report">');
  expect(report.stdout).toContain('<div class="nkzw-panel nkzw-stack">');
  expect(report.stdout).toContain('<div data-nkzw-steps>');
  expect(report.stdout).toContain('class="nkzw-disclosure"');
  expect(report.stdout).toContain('View search times</summary>');
  expect(report.stdout).toContain('<table id="times">');
  expect(report.stdout).toContain('<script>');
});

const link = (from: string, to: string) =>
  symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');

test('renames managed skills and leaves edited plural copies intact', () => {
  const { home, setup } = fixture();
  const root = join(home, 'custom codex/skills');
  expect(setup('--agent=codex').status).toBe(0);
  for (const name of ['mockup', 'report']) {
    renameSync(join(root, name), join(root, name + 's'));
  }
  writeFileSync(join(root, 'reports/notes.md'), 'local changes');
  expect(setup('--agent=codex').status).toBe(0);
  expect(existsSync(join(root, 'mockups'))).toBe(false);
  expect(readFileSync(join(root, 'reports/notes.md'), 'utf8')).toBe('local changes');
  for (const name of ['mockup', 'report', 'design']) {
    expect(readFileSync(join(root, name, 'SKILL.md'), 'utf8')).toContain('name: ' + name + '\n');
    expect(readFileSync(join(root, name, 'agents/openai.yaml'), 'utf8')).toBe(
      readFileSync(join('design/skills', name, 'agents/openai.yaml'), 'utf8'),
    );
  }
});

test('leaves a conflicting agent intact, including unrelated broken links', () => {
  const { home, run, setup } = fixture();
  const root = join(home, '.claude/skills');
  mkdirSync(join(root, 'report'), { recursive: true });
  writeFileSync(join(root, 'report/SKILL.md'), 'custom');
  link(join(home, 'unrelated'), join(root, 'mockup'));
  const before = readlinkSync(join(root, 'mockup'));
  expect(setup().status).toBe(1);
  expect(existsSync(join(root, 'design'))).toBe(false);
  expect(run('uninstall').status).toBe(0);
  expect(readFileSync(join(root, 'report/SKILL.md'), 'utf8')).toBe('custom');
  expect(readlinkSync(join(root, 'mockup'))).toBe(before);
});

test('refreshes both cached and missing links to a previous package version', () => {
  const { home, setup } = fixture();
  const previous = join(home, 'old/node_modules/@nkzw/design/skills');
  const target = join(home, '.claude/skills');
  mkdirSync(target, { recursive: true });
  mkdirSync(join(previous, 'design'), { recursive: true });
  for (const name of ['design', 'report']) {
    link(join(previous, name), join(target, name));
  }
  expect(setup().status).toBe(0);
  for (const name of ['design', 'report']) {
    expect(realpathSync(join(target, name))).toBe(join(realpathSync(target), name));
  }
  expect(existsSync(join(previous, 'design'))).toBe(true);
});

test('preserves local changes and extra files on update and uninstall', () => {
  const { home, run, setup } = fixture();
  const root = join(home, 'custom codex/skills');
  expect(setup('--agent', 'codex').status).toBe(0);
  const edited = join(root, 'design/SKILL.md');
  const extra = join(root, 'report/assets/extra.html');
  writeFileSync(edited, 'keep this');
  writeFileSync(extra, 'also keep this');
  expect(setup().status).toBe(1);
  expect(run('uninstall').status).toBe(0);
  expect(readFileSync(edited, 'utf8')).toBe('keep this');
  expect(readFileSync(extra, 'utf8')).toBe('also keep this');
  expect(existsSync(join(root, 'mockup'))).toBe(false);
});

test('supports opt-in checkout links and switching back to copies', () => {
  const { home, run, setup } = fixture();
  const skill = join(home, 'custom codex/skills/report');
  expect(run('link', '--agent=codex').status).toBe(0);
  expect(realpathSync(skill)).toBe(realpathSync('design/skills/report'));
  expect(setup().status).toBe(0);
  expect(realpathSync(skill)).not.toBe(realpathSync('design/skills/report'));
  expect(run('link').status).toBe(0);
  expect(run('uninstall').status).toBe(0);
  expect(existsSync(skill)).toBe(false);
});

test('survives removal of the pnpx package and updates the installed files on the next run', () => {
  const { home, invoke, setup } = fixture();
  const cache = join(home, 'temporary package');
  const cli = join(cache, 'scripts/cli.js');
  mkdirSync(join(cache, 'scripts'), { recursive: true });
  cpSync('design/scripts/cli.js', cli);
  cpSync('design/skills', join(cache, 'skills'), { recursive: true });
  const file = 'skills/report/references/html.md';
  writeFileSync(join(cache, file), 'old reference');
  expect(invoke(cli, 'install', '--agent=codex').status).toBe(0);
  rmSync(cache, { recursive: true });
  const installed = join(home, 'custom codex', file);
  expect(readFileSync(installed, 'utf8')).toBe('old reference');
  expect(setup().status).toBe(0);
  expect(readFileSync(installed, 'utf8')).toBe(readFileSync(join('design', file), 'utf8'));
});

test('installed skills can find their guides and generate a portable interactive report', () => {
  const { home, run, setup } = fixture();
  expect(setup('--agent', 'codex').status).toBe(0);
  const root = join(home, 'custom codex/skills');
  for (const guide of [
    'design/SKILL.md',
    'design/interactions.md',
    'report/SKILL.md',
    'report/references/html.md',
    'report/references/live.md',
    'report/references/interactions.md',
    'mockup/SKILL.md',
  ]) {
    const path = join(root, guide);
    const markdown = readFileSync(path, 'utf8');
    for (const [, href] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
      if (!href.startsWith('https:')) {
        expect(existsSync(resolve(path, '..', href.split('#')[0])), href).toBe(true);
      }
    }
  }
  const report = run('report', join(root, 'report/assets/workers.html'), 'Worker budget');
  expect(report.status).toBe(0);
  expect(report.stdout).toContain('.nkzw-interactive-equation');
  expect(report.stdout).toContain('.nkzw-linked-exploration');
});

test('setup prints the same plan with website flags and skips interactive questions', () => {
  const { run } = fixture();
  const result = run(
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
  expect(result.status).toBe(0);
  const plan = JSON.parse(result.stdout);
  expect(plan.attributes).toBe(
    'data-nkzw="auto" data-nkzw-accent="purple" data-nkzw-shape="rounded" data-density="touch"',
  );
  expect(plan.prompt).toContain('vp create fate');
  const command = run(...plan.command.split(' ').slice(2));
  expect(command.status).toBe(0);
  expect(command.stdout).toContain(plan.prompt);
  expect(command.stdout).toContain(plan.attributes);
  expect(run('setup', '--shape', 'circle', '--yes').status).toBe(1);
  const existing = JSON.parse(run('setup', '--json').stdout);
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
