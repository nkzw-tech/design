#!/usr/bin/env node
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const home = homedir();
const agents = new Map([
  ['codex', process.env.CODEX_HOME || join(home, '.codex')],
  ['claude', process.env.CLAUDE_CONFIG_DIR || join(home, '.claude')],
  ['pi', process.env.PI_CODING_AGENT_DIR || join(home, '.pi/agent')],
  ['opencode', join(process.env.XDG_CONFIG_HOME || join(home, '.config'), 'opencode')],
  ['agy', join(home, '.gemini/config')],
]);
const skills = ['design', 'docs', 'report', 'mockup'];
const usage = `pnpx @nkzw/design install [--agent <${[...agents.keys()].join('|')}>]
  Install or update ${skills.join(', ')} for detected agents or one named agent.

pnpx @nkzw/design setup [--project existing|new] [--accent color] [--shape shape] [--density size] [--yes] [--json]
  Print setup instructions and a prompt. Use --yes for defaults or --json for automation.

pnpx @nkzw/design uninstall [--agent <name>]
  Remove unchanged skills installed by this package.

pnpx @nkzw/design mockup <review.html> [--port <number>]
  Serve one local review and save feedback beside it as <review>.decisions.json.

pnpx @nkzw/design docs --new <directory>
  Create a docs site from Markdown. Build to static HTML with search and llms.txt.

pnpx @nkzw/design report --new <directory> [performance|architecture|planning|debugging|comparison|budget]
  Create a clean React workspace or name an example to copy. Build to one offline HTML file.

pnpx @nkzw/design report <body.html> [title] [theme] [accent] [shape]
  Write a standalone report to stdout.`;

const marker = '.nkzw-skill';
// Keep user edits, added files and unrelated directories intact during upgrades.
function fingerprint(folder) {
  const hash = createHash('sha256');
  const files = readdirSync(folder, { recursive: true });
  for (const file of files.sort((a, b) => a.localeCompare(b, 'en'))) {
    if (file === marker) {
      continue;
    }
    const path = join(folder, file);
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      hash.update(JSON.stringify([file]));
    } else if (stat.isFile()) {
      hash.update(JSON.stringify([file, stat.size])).update(readFileSync(path));
    } else {
      return null;
    }
  }
  return hash.digest('hex');
}

function inspect(root, name) {
  const source = resolve(import.meta.dirname, '../skills', name);
  const target = resolve(root, 'skills', name);
  const entry = lstatSync(target, { throwIfNoEntry: false });
  if (!entry) {
    return { source, state: 'missing', target };
  }
  if (entry.isSymbolicLink()) {
    const link = resolve(dirname(target), readlinkSync(target));
    if (link === source || link.endsWith(join(sep, 'node_modules/@nkzw/design/skills', name))) {
      return { source, state: 'linked', target };
    }
  } else if (entry.isDirectory()) {
    const stamp = join(target, marker);
    if (lstatSync(stamp, { throwIfNoEntry: false })?.isFile()) {
      const digest = readFileSync(stamp, 'utf8');
      if (digest === fingerprint(target)) {
        return { digest, source, state: 'installed', target };
      }
    }
  }
  return { source, state: 'conflict', target };
}

function applySkill({ digest, source, state, target }, command) {
  if (
    state === 'conflict' ||
    (command === 'install' && state === 'installed' && digest === fingerprint(source))
  ) {
    return;
  }
  if (command === 'uninstall') {
    if (state === 'linked') {
      unlinkSync(target);
    } else if (state === 'installed') {
      rmSync(target, { recursive: true });
    }
    return;
  }

  // pnpx may evict its cache at any time. Only link to a checkout on explicit request.
  mkdirSync(dirname(target), { recursive: true });
  const temp = mkdtempSync(join(dirname(target), '.install-'));
  const next = join(temp, 'next');
  const previous = join(temp, 'previous');
  try {
    if (command === 'link') {
      symlinkSync(source, next, process.platform === 'win32' ? 'junction' : 'dir');
    } else {
      cpSync(source, next, { recursive: true });
      writeFileSync(join(next, marker), fingerprint(next));
    }
    if (state !== 'missing') {
      renameSync(target, previous);
    }
    try {
      renameSync(next, target);
    } catch (error) {
      if (state !== 'missing') {
        renameSync(previous, target);
      }
      throw error;
    }
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
}

function setup(command, args) {
  const {
    values: { agent },
  } = parseArgs({ args, options: { agent: { type: 'string' } } });
  const remove = command === 'uninstall';
  if (agent !== undefined && !agents.has(agent)) {
    throw new Error(`Unknown agent "${agent}".\n${usage}`);
  }
  if (!remove) {
    for (const name of skills) {
      realpathSync(resolve(import.meta.dirname, '../skills', name, 'SKILL.md'));
    }
  }
  const selected = [...agents].filter(([id, root]) => (agent ? id === agent : existsSync(root)));
  if (!selected.length) {
    throw new Error(`No agents detected. Choose one with --agent.\n${usage}`);
  }

  for (const [id, root] of selected) {
    const entries = skills.map((name) => inspect(root, name));
    const conflicts = entries.filter(({ state }) => state === 'conflict');
    if (remove && conflicts.length) {
      console.log(
        `Kept existing or edited skills in ${id}: ${conflicts.map(({ target }) => target).join(', ')}`,
      );
    }
    if (!remove && conflicts.length) {
      console.error(
        `Skipped ${id}. Move the existing skills aside and retry:\n${conflicts.map(({ target }) => target).join('\n')}`,
      );
      process.exitCode = 1;
      continue;
    }
    for (const entry of entries) {
      applySkill(entry, command);
    }
    // Retire plural names only after the new skills have been installed successfully.
    for (const name of ['reports', 'mockups']) {
      applySkill(inspect(root, name), 'uninstall');
    }
    const action = remove ? 'uninstalled' : command === 'link' ? 'linked' : 'installed';
    console.log(`${id} skills ${action} in ${resolve(root, 'skills')}`);
  }
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (!command || args.includes('--help') || command === '--help') {
    console.log(usage);
  } else if (command === 'setup') {
    const { configure } = await import('./setup.js');
    await configure(args);
  } else if (command === 'install' || command === 'uninstall' || command === 'link') {
    setup(command, args);
  } else if (command === 'mockup') {
    const { serveMockup } = await import('./mockup.js');
    await serveMockup(args);
  } else if (command === 'docs' && args[0] === '--new') {
    const { createDocs } = await import('../skills/docs/scripts/create.mjs');
    createDocs(args.slice(1));
  } else if (command === 'report' && args[0] === '--new') {
    const { createReport } = await import('../skills/report/scripts/create.mjs');
    createReport(args.slice(1));
  } else if (command === 'report' && args.length && args.length <= 5) {
    const { writeReport } = await import('./report.js');
    await writeReport(args);
  } else {
    throw new Error(usage);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
