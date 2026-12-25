import { readFileSync } from 'node:fs';
import { parseFragment } from 'parse5';
import { renderDocument } from './document.js';

let controlsBundle;

// Ignore controls shown as examples, including strings in scripts and HTML comments.
function requestedControls(body) {
  const names = new Set();
  function visit(node) {
    for (const { name } of node.attrs ?? []) {
      if (name.startsWith('data-nkzw-')) {
        names.add(name.slice('data-nkzw-'.length));
      }
    }
    node.childNodes?.forEach(visit);
  }
  visit(parseFragment(body));
  return names;
}

function controlsFor(body) {
  if (!/data-nkzw-/i.test(body)) {
    return;
  }
  const names = requestedControls(body);
  if (!names.size) {
    return;
  }
  controlsBundle ??= JSON.parse(
    readFileSync(new URL('../dist/controls.json', import.meta.url), 'utf8'),
  );
  const { chunks, controls, notices, styles } = controlsBundle;
  const entries = new Set(
    Object.entries(controls)
      .filter(([name]) => names.has(name))
      .map(([, file]) => file),
  );
  if (!entries.size) {
    return;
  }
  const modules = new Map();
  const sheets = new Set();
  function include(file) {
    if (modules.has(file)) {
      return;
    }
    const chunk = chunks[file];
    modules.set(
      file,
      JSON.stringify('./' + file) + ':function(require,module,exports){\n' + chunk.code + '\n}',
    );
    chunk.imports.forEach(include);
    for (const sheet of chunk.styles) {
      sheets.add(styles[sheet]);
    }
  }
  entries.forEach(include);
  // These are precompiled local modules. No runtime compiler, network or external imports.
  const script = `/*!
${notices.replaceAll('*/', '* /')}
*/
(()=>{
 const modules={${[...modules.values()].join(',\n')}};
 const cache=Object.create(null);
 function require(id){
   if(!cache[id]){
     const module=cache[id]={exports:{}};
     modules[id](require,module,module.exports);
   }
   return cache[id].exports;
 }
 ${[...entries].map((file) => 'require(' + JSON.stringify('./' + file) + ');').join('\n')}
})();`;
  return {
    script: script.replaceAll(/<\/script/gi, String.raw`<\/script`),
    styles: [...sheets].join('\n'),
  };
}

/** @param {Parameters<typeof renderDocument>[0] & {messages?: import('./messages.js').MessageTemplates}} options */
export async function renderReport(options) {
  if (/<pre[\s>]/i.test(options.body)) {
    const { highlightBlocks } = await import('./highlight-blocks.js');
    options = { ...options, body: highlightBlocks(options.body) };
  }
  if (/<details[\s>]/i.test(options.body)) {
    const { styleDisclosures } = await import('./report/disclosures.js');
    options = { ...options, body: styleDisclosures(options.body) };
  }
  const bundle = controlsFor(options.body);
  const messages = options.messages
    ? ' data-nkzw-messages="' +
      JSON.stringify(options.messages)
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;') +
      '"'
    : '';
  return renderDocument(
    bundle
      ? {
          ...options,
          body: options.body + '\n<script' + messages + '>' + bundle.script + '</script>',
          styles: bundle.styles + (options.styles ?? ''),
        }
      : options,
  );
}
