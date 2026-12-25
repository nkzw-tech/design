import type { Accent, Shape } from '@nkzw/design';
import { Box } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { fateExamples } from './fate.js';
import jpegSource from './jpeg.ts?raw';
import lakeSource from './lake.tsx?raw';
import { reference } from './reference.js';
import { source, type ExampleName } from './source.js';

export function exampleFiles({
  accent,
  density,
  name,
  shape,
  values,
}: {
  accent: Accent;
  density: string;
  name: ExampleName;
  shape: Shape;
  values: Record<string, string | number | boolean>;
}) {
  const code = source(name, values, accent, shape, density);
  return [
    {
      code: code
        .replaceAll("from '../lake.js'", "from './lake.js'")
        .replaceAll("from '../jpeg.js'", "from './jpeg.js'"),
      name: name + 'Example.tsx',
    },
    ...(name === 'Button' || name === 'Dialog'
      ? [{ code: fateExamples[name], name: 'fate.tsx' }]
      : []),
    ...(name === 'ElasticBudget' ? [{ code: jpegSource, name: 'jpeg.ts' }] : []),
    ...(['DirectManipulation', 'SelectiveUndo', 'SharedFraming', 'ElasticBudget'].includes(name)
      ? [{ code: lakeSource, name: 'lake.tsx' }]
      : []),
  ] as const;
}

export function Code({
  accent,
  density,
  name,
  shape,
  values,
}: {
  accent: Accent;
  density: string;
  name: ExampleName;
  shape: Shape;
  values: Record<string, string | number | boolean>;
}) {
  return (
    <section aria-labelledby="code-heading" className="usage">
      <h2 id="code-heading">Code</h2>
      <CodeBlock files={exampleFiles({ accent, density, name, shape, values })} />
      {values.asyncAction && <p className="nkzw-hint">The delay simulates a save.</p>}
    </section>
  );
}

export function Reference({ name }: { name: keyof typeof reference }) {
  const rows = reference[name];
  return (
    <section aria-labelledby="api-heading" className="reference">
      <h2 id="api-heading">API</h2>
      {(name === 'MarkdownEditor' || name === 'MarkdownSource') && (
        <p className="layout-guide">
          {name === 'MarkdownEditor' ? (
            <>
              <code>MarkdownEditor</code> edits the formatted document and may normalize Markdown.
            </>
          ) : (
            <>
              <code>MarkdownSource</code> preserves formatting marks and whitespace.
            </>
          )}
        </p>
      )}
      <Box>
        {rows.some(([key, type]) => key === 'action' && type.includes('Action<')) && (
          <p className="nkzw-hint">
            An <code>Action&lt;T&gt;</code> receives a value of type <code>T</code> and returns{' '}
            <code>void</code> or <code>Promise&lt;void&gt;</code>.
          </p>
        )}
        <dl>
          {rows.map(([prop, type, note]) => (
            <div key={prop}>
              <dt>
                <code>{prop}</code>
              </dt>
              <dd>
                <code>{type}</code>
                <div>{note}</div>
              </dd>
            </div>
          ))}
        </dl>
      </Box>
    </section>
  );
}
