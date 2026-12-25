import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, preview } from 'vite-plus';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

export default async function prepareConsumer() {
  const root = mkdtempSync(join(tmpdir(), 'nkzw-consumer-'));
  const write = (file, value) => writeFileSync(join(root, file), value);
  const run = (command, args, options) =>
    execFileSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      ...options,
    });

  try {
    const dependencies = {};
    const packages = [];
    const archiveDir = process.env.NKZW_PACK_DIR;
    for (const folder of ['design', 'editor']) {
      const { name, version } = read(folder + '/package.json');
      // The task already built both packages. A prepack here would replace the
      // files while the browser and bundle tests are reading them.
      run('pnpm', ['pack', '--pack-destination', root], {
        cwd: folder,
        env: { ...process.env, PNPM_CONFIG_IGNORE_SCRIPTS: 'true' },
      });
      const archive = name.slice(1).replace('/', '-') + '-' + version + '.tgz';
      packages.push({ archive, name, version });
      dependencies[name] = 'file:' + archive;
    }
    for (const name of ['react', 'react-dom', '@types/react', '@types/react-dom']) {
      dependencies[name] = read('node_modules/' + name + '/package.json').version;
    }
    write('package.json', JSON.stringify({ dependencies, private: true, type: 'module' }));
    run('pnpm', ['install', '--prefer-offline', '--no-frozen-lockfile', '--ignore-scripts']);

    for (const { name, version } of packages) {
      const folder = join(root, 'node_modules', name);
      const manifest = read(join(folder, 'package.json'));
      assert.equal(manifest.version, version);
      assert.equal(manifest.name, name);
      if (name === '@nkzw/design') {
        assert.equal(manifest.peerDependenciesMeta.fbtee.optional, true);
        assert.ok(!manifest.dependencies.fbtee);
        const docs = (file) => readFileSync(join(folder, 'docs', file), 'utf8');
        const index = docs('index.md');
        assert.ok(index.includes(version) && index.includes('components/Search.md'));
        for (const [, file] of index.matchAll(/\]\((components\/\w+\.md)\)/g)) {
          const md = docs(file);
          assert.ok(
            md.includes('## API') && md.includes('Examples') && !md.includes("from '../"),
            file,
          );
        }
        assert.match(docs('guide.md'), /Using Apollo/);
        assert.equal(docs('library.html'), readFileSync('dist/library.html', 'utf8'));
      }
      assert.equal(manifest.license, 'MIT');
      assert.notEqual(manifest.private, true);
      assert.equal(readFileSync(join(folder, 'LICENSE'), 'utf8'), readFileSync('LICENSE', 'utf8'));
      const other = name === '@nkzw/design' ? '@nkzw/design-editor' : '@nkzw/design';
      assert.equal(manifest.peerDependencies[other], '^' + version);
    }

    // No vite/client, ambient CSS modules or skipLibCheck in the consumer.
    write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: {
          jsx: 'react-jsx',
          module: 'nodenext',
          noEmit: true,
          strict: true,
          target: 'es2022',
          types: [],
        },
      }),
    );
    write(
      'consumer.tsx',
      `
    import { Button, CopyButton, Tabs, DataGrid } from '@nkzw/design';
    import { DesignProvider } from '@nkzw/design/locale';
    import { RankedBars } from '@nkzw/design/charts';
    import { Button as PlainButton } from '@nkzw/design/unstyled';
    import { Markdown } from '@nkzw/design/markdown';
    import { MockupWorkspace } from '@nkzw/design/mockups';
    import { MarkdownEditor } from '@nkzw/design-editor';
    import { MarkdownSource } from '@nkzw/design-editor/source';
    export const app = <main data-nkzw="auto">
      <section lang="de" dir="rtl" aria-label="Locale">
        <DesignProvider locale="de-DE" messages={{copy:'[Kopieren]',selectRow:name=>name+' auswählen'}}>
          <CopyButton text="x"/>
          <CopyButton text="y">Override</CopyButton>
          <DesignProvider messages={{selectAllRows:'[Alle auswählen]'}}>
            <DataGrid label="Files" items={['Brief']} columns={[{key:'name',label:'Name',value:name=>name}]} getId={name=>name} onSelect={()=>{}}/>
            <RankedBars title="Rank" items={[{label:'Score',value:1234.5}]}/>
          </DesignProvider>
        </DesignProvider>
      </section>
      <Button tone="success">Save</Button>
      <PlainButton>Cancel</PlainButton>
      <Tabs label="Pages" items={[{label: 'Home', value: 'home', content: 'Welcome'}]} />
      <Markdown>**Read**</Markdown>
      <MarkdownEditor value="Notes" />
      <MarkdownSource value="Source" />
      <MockupWorkspace render={() => 'Browser preview'} review={{
        id: 'review', title: 'Review', decisions: [{
          id: 'home', revision: 'first', title: 'Home', task: 'Pick a view',
          options: [{id: 'list', label: 'List'}, {id: 'grid', label: 'Grid'}],
        }],
      }} />
    </main>;
  `,
    );
    write(
      'types.tsx',
      `
    import '@nkzw/design/apollo.css';
    import { Tabs, TagInput, type TagInputProps } from '@nkzw/design';
    import type * as UI from '@nkzw/design';

    // Allow a family to evolve together, but catch a single component drifting.
    type Same<A, B> = [A, B] extends [B, A] ? true : false;
    type Check<T extends true[]> = T;
    type Field = UI.FieldVariant | undefined;
    type Feedback = UI.FeedbackTone | undefined;
    type Control = UI.ControlSize | undefined;
    type Tone = UI.ActionTone | undefined;
    type SharedProps = Check<[
      Same<UI.TextFieldProps['variant'], Field>,
      Same<UI.NumberInputProps['variant'], Field>,
      Same<UI.TextareaProps['variant'], Field>,
      Same<UI.SelectProps['variant'], Field>,
      Same<Exclude<UI.TypeaheadProps<string>['variant'], 'plain' | 'with-icon'>, Field>,
      Same<UI.NoteProps['tone'], Feedback>,
      Same<UI.NoticeProps['tone'], Feedback>,
      Same<UI.NotificationProps['tone'], Feedback>,
      Same<UI.ButtonProps['tone'], Tone>,
      Same<UI.DialogProps['tone'], Tone>,
      Same<UI.BadgeProps['tone'], Tone>,
      Same<UI.AvatarProps['size'], Control>,
      Same<UI.ButtonProps['size'], Control>,
      Same<UI.CopyButtonProps['size'], Control>,
    ]>;
    declare const source: Pick<TagInputProps<string>, 'dataSource' | 'label'>;
    <TagInput {...source} value={['A']} action={async () => {}} />;
    // @ts-expect-error A tag change has a single owner, including the legacy setter.
    <TagInput {...source} value={['A']} action={async () => {}} setTags={() => {}} />;
    // @ts-expect-error The tag list has only one source of truth.
    <TagInput {...source} value={['A']} tags={['B']} onChange={() => {}} />;

    // @ts-expect-error A tab change has a single owner.
    <Tabs items={[]} label="Pages" action={async () => {}} onChange={() => {}} />;
  `,
    );
    write(
      'server.tsx',
      `
    import { renderToString } from 'react-dom/server';
    import { app } from './consumer.js';
    export const html = renderToString(app);
  `,
    );
    write(
      'client.tsx',
      `
    import { hydrateRoot } from 'react-dom/client';
    import { app } from './consumer.js';
    hydrateRoot(document.getElementById('root')!, app);
  `,
    );
    run('tsrs', ['-p', '.']);
    run('tsrs', ['-p', '.', '--module', 'preserve', '--moduleResolution', 'bundler']);

    const config = { configFile: false, logLevel: 'error', root };
    await build({ ...config, build: { ssr: 'server.tsx' } });
    const { html } = await import(pathToFileURL(join(root, 'dist/server.js')).href);
    assert.match(html, /<button[^>]*class="nkzw-button[^>]*>Save<\/button>/);
    assert.match(html, /<button(?![^>]*class=)[^>]*>Cancel<\/button>/);
    assert.match(html, /nkzw-markdown-editor/);
    assert.match(html, /nkzw-markdown-source-editor/);
    assert.doesNotMatch(html, /Browser preview/);

    write(
      'index.html',
      `<!doctype html><meta charset="utf-8"><div id="root">${html}</div><script type="module" src="/client.tsx"></script>`,
    );
    const client = await build(config);
    const { output } = Array.isArray(client) ? client[0] : client;
    const styles = output
      .filter((file) => file.fileName.endsWith('.css'))
      .map((file) => file.source)
      .join('');
    for (const selector of [
      '.nkzw-button',
      '.nkzw-typeahead__input',
      '.nkzw-markdown-editor',
      '.nkzw-markdown-source-editor',
    ]) {
      assert.ok(styles.includes(selector), selector);
    }
    const setup = run(process.execPath, [
      'node_modules/@nkzw/design/scripts/cli.js',
      'setup',
      '--shape',
      'rounded',
      '--json',
    ]);
    assert.match(JSON.parse(setup).attributes, /data-nkzw-shape="rounded"/);
    // Report authors using pnpx may have no React app or optional peers installed.
    write(
      'no-react.js',
      `import { registerHooks } from 'node:module';
    registerHooks({
      resolve(specifier, context, nextResolve) {
        if (['react', 'react-dom'].includes(specifier.split('/')[0])) {
          throw new Error('Unexpected React peer import: ' + specifier);
        }
        return nextResolve(specifier, context);
      }
    });`,
    );
    write(
      'body.html',
      '<main data-nkzw-search><h2 id="test">Test</h2><details><summary>More</summary>Details</details></main>',
    );
    const report = run(process.execPath, [
      '--import',
      './no-react.js',
      'node_modules/@nkzw/design/scripts/cli.js',
      'report',
      'body.html',
    ]);
    assert.match(report, /<script>/);
    assert.match(report, /<summary><svg/);
    assert.match(report, /Meta Platforms/);
    assert.match(report, /Phosphor Icons/);

    const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
    process.env.APOLLO_CONSUMER_URL = server.resolvedUrls.local[0];
    return async () => {
      try {
        await server.close();
        // Upload is gated by both browser projects passing in the read-only build job.
        if (archiveDir) {
          mkdirSync(archiveDir, { recursive: true });
          for (const { archive, name } of packages) {
            copyFileSync(join(root, archive), join(archiveDir, name.split('/')[1] + '.tgz'));
          }
        }
      } finally {
        rmSync(root, { force: true, recursive: true });
      }
    };
  } catch (error) {
    rmSync(root, { force: true, recursive: true });
    throw error;
  }
}
