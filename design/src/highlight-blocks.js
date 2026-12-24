import { parseFragment, serializeOuter } from 'parse5';
import { highlightCode } from './code.js';

const attribute = (node, name) => node.attrs.find((attr) => attr.name === name)?.value;

function highlight(pre, decorate) {
  const children = pre.childNodes.filter((node) => node.nodeName !== '#text' || node.value.trim());
  const [code] = children;
  if (
    children.length !== 1 ||
    code.tagName !== 'code' ||
    code.childNodes.some((child) => child.nodeName !== '#text')
  ) {
    return;
  }
  const language =
    attribute(code, 'class')?.match(/(?:^|\s)language-([\w+#.-]+)/)?.[1] ??
    attribute(pre, 'data-language');
  if (!language) {
    return;
  }
  const text = code.childNodes.map((node) => node.value).join('');
  const [block] = parseFragment(highlightCode(text, language)).childNodes;
  block.childNodes[0].attrs = code.attrs;
  for (const attr of pre.attrs) {
    const existing = block.attrs.find((candidate) => candidate.name === attr.name);
    if (existing) {
      existing.value += (attr.name === 'style' ? ';' : ' ') + attr.value;
    } else {
      block.attrs.push(attr);
    }
  }
  if (attribute(block, 'tabindex') === undefined) {
    block.attrs.push({ name: 'tabindex', value: '0' });
  }
  const html = serializeOuter(block);
  return decorate ? decorate(html, language) : html;
}

// Only replace marked source blocks. Preserve the surrounding HTML and inline scripts verbatim.
export function highlightBlocks(body, decorate) {
  let start = 0;
  let result = '';
  function visit(node) {
    if (node.tagName === 'pre') {
      const html = highlight(node, decorate);
      if (html) {
        const { endOffset, startOffset } = node.sourceCodeLocation;
        result += body.slice(start, startOffset) + html;
        start = endOffset;
      }
    } else if (node.childNodes) {
      node.childNodes.forEach(visit);
    }
  }
  visit(parseFragment(body, { sourceCodeLocationInfo: true }));
  return result + body.slice(start);
}
