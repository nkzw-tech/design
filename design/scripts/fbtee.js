import { writeFileSync } from 'node:fs';
import { collectSync, transformSync } from '@nkzw/fbtee-compiler';
import { transformSync as transform } from 'oxc-transform-react';
import { templates } from '../dist/messages.js';

// Apps normally exclude dependencies from the fbtee transform. Compile once here,
// and also ship the extractable source for the host's translation workflow.
const entries = Object.entries(templates).map(([key, text]) => {
  const parts = text.split(/\{(\w+)\}/);
  const args = parts.filter((_, i) => i % 2 === 1);
  const context = JSON.stringify(
    'Apollo: ' + key.replaceAll(/[A-Z]/g, (c) => ' ' + c.toLowerCase()),
  );
  if (!args.length) {
    return 'get ' + key + '(){return fbs(' + JSON.stringify(text) + ',' + context + ')}';
  }
  const phrase = parts
    .map((part, i) =>
      i % 2 ? 'fbs.param(' + JSON.stringify(part) + ',' + part + ')' : JSON.stringify(part),
    )
    .filter((v) => v !== '""');
  return (
    key +
    ': (' +
    args.map((arg) => arg + ':string').join(',') +
    ')=>fbs([' +
    phrase.join(',') +
    '],' +
    context +
    ')'
  );
});
const source = `
import {useFbt, type FbteeRuntime} from 'fbtee';
export function createFbteeMessages({fbs}: FbteeRuntime) {
 return {
 ${entries.join(',\n')}
 };
}
export function useFbtee(){
 const runtime=useFbt();
 return {locale:runtime.locale,messages:createFbteeMessages(runtime)};
}
`;
const path = 'node_modules/@nkzw/design/dist/fbtee.source.ts';
const compiled = transformSync(path, source, { lang: 'ts' });
const collected = collectSync(path, source, { collectPackager: 'text', lang: 'ts' });
const errors = [...compiled.errors, ...collected.errors];
if (errors.length) {
  throw new Error(errors.map((e) => e.message).join('\n'));
}
if (JSON.parse(collected.output).phrases.length !== entries.length) {
  throw new Error('Incomplete Apollo translation catalog.');
}
writeFileSync('dist/fbtee.source.ts', source);
writeFileSync('dist/Strings.json', collected.output);
const output = transform('fbtee.ts', compiled.code, {});
if (output.fatal || output.errors.length) {
  throw new Error('Could not emit the fbtee adapter.');
}
writeFileSync('dist/fbtee.js', output.code);
writeFileSync(
  'dist/fbtee.d.ts',
  `import type {FbteeRuntime} from 'fbtee';
import type {DesignMessages} from './locale.js';
export declare function createFbteeMessages(runtime:FbteeRuntime):DesignMessages;
export declare function useFbtee():{locale:string;messages:DesignMessages};
`,
);
