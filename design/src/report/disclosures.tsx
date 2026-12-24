import { readFileSync } from 'node:fs';
import { parseFragment, serializeOuter, type DefaultTreeAdapterTypes } from 'parse5';

const caret: Record<'end' | 'start', string> = JSON.parse(
  readFileSync(new URL('../../dist/disclosure-carets.json', import.meta.url), 'utf8'),
);

// Keep summary attributes, nested controls and authored scripts intact. Only
// replace the opening tag and insert the same caret and body as Disclosure.
export function styleDisclosures(body: string) {
  const edits: Array<{ end: number; html: string; start: number }> = [];
  function insert(at: number, html: string) {
    edits.push({ end: at, html, start: at });
  }
  function visit(node: DefaultTreeAdapterTypes.ChildNode) {
    if (!('tagName' in node)) {
      return;
    }
    node.childNodes.forEach(visit);
    if (node.tagName !== 'details') {
      return;
    }
    const summary = node.childNodes.find((child) => 'tagName' in child);
    const tags = node.sourceCodeLocation;
    const label = summary?.sourceCodeLocation;
    if (
      summary?.nodeName !== 'summary' ||
      !tags?.startTag ||
      !tags.endTag ||
      !label?.startTag ||
      !label.endTag
    ) {
      return;
    }
    const classes = node.attrs.find((attr) => attr.name === 'class')?.value.split(/\s+/) ?? [];
    if (
      classes.includes('nkzw-disclosure') &&
      summary.childNodes.some((child) => child.nodeName === 'svg')
    ) {
      return;
    }
    const position =
      node.attrs.find((attr) => attr.name === 'data-caret')?.value === 'end' ? 'end' : 'start';
    const attrs = node.attrs.filter((attr) => attr.name !== 'class' && attr.name !== 'data-caret');
    const extra = classes.filter(
      (name) => name && name !== 'nkzw-disclosure' && name !== 'nkzw-panel',
    );
    attrs.push(
      { name: 'class', value: ['nkzw-disclosure', ...extra].join(' ') },
      { name: 'data-caret', value: position },
    );
    const tag = serializeOuter({ ...node, attrs, childNodes: [] }).slice(0, -'</details>'.length);
    edits.push({ end: tags.startTag.endOffset, html: tag, start: tags.startTag.startOffset });
    insert(label.startTag.endOffset, caret[position]);
    const content = node.childNodes
      .slice(node.childNodes.indexOf(summary) + 1)
      .filter((child) => !('value' in child) || child.value.trim());
    if (
      content.length !== 1 ||
      content[0].nodeName !== 'div' ||
      !classes.includes('nkzw-disclosure')
    ) {
      insert(label.endTag.endOffset, '<div>');
      insert(tags.endTag.startOffset, '</div>');
    }
  }
  parseFragment(body, { sourceCodeLocationInfo: true }).childNodes.forEach(visit);
  let cursor = 0;
  let result = '';
  for (const { end, html, start } of edits.sort((a, b) => a.start - b.start)) {
    result += body.slice(cursor, start) + html;
    cursor = end;
  }
  return result + body.slice(cursor);
}
