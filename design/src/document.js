import { readFileSync } from 'node:fs';
import { accents } from './accents.js';
import { shapes } from './shapes.js';

const read = (file, encoding = 'utf8') => readFileSync(new URL(file, import.meta.url), encoding);
// Inline local imports once, even when more than one entry uses the same tokens.
function readSheet(file, included) {
  if (included.has(file)) {
    return '';
  }
  included.add(file);
  return read(file).replaceAll(/^@import '(\.\/[\w-]+\.css)';$/gm, (_, path) =>
    readSheet(path, included),
  );
}
const included = new Set();
const css = readSheet('./layout.css', included) + readSheet('./style.css', included);
const cards = readSheet('./cards.css', new Set(included));
const withoutFonts = css.replaceAll(/@font-face\s*\{[^}]*\}/g, '');
export const inlineStyles =
  css.replaceAll(
    /url\(['"]?(\.\/fonts\/[\w-]+\.woff2)['"]?\)/g,
    (_, file) => 'url(data:font/woff2;base64,' + read(file, 'base64') + ')',
  ) +
  '\n/*! ' +
  read('./fonts/OFL.txt') +
  ' */';

// Scripts can insert code after load. Keep the fonts in any document with dynamic content.
const usesMono = /<(?:pre|code|kbd|samp|script)\b|\bnkzw-mono\b|Fira Code/i;

/** @param {{accent?:(typeof accents)[number],body:string,dir?:'ltr'|'rtl'|'auto',locale?:string,shape?:(typeof shapes)[number]|'regular',styles?:string,theme?:'auto'|'light'|'dark',title:string}} options */
export function renderDocument({
  accent,
  body,
  dir,
  locale,
  shape,
  styles = '',
  theme = 'auto',
  title,
}) {
  const lang = locale === undefined ? 'en' : new Intl.Locale(locale).toString();
  if (dir !== undefined && !['auto', 'ltr', 'rtl'].includes(dir)) {
    throw new Error('Expected auto, ltr or rtl');
  }
  if (shape === 'regular') {
    shape = 'rounded';
  }
  if (shape !== undefined && !shapes.includes(shape)) {
    throw new Error('Unknown Apollo shape');
  }
  if (accent !== undefined && !accents.includes(accent)) {
    throw new Error('Unknown Apollo accent');
  }
  if (!['auto', 'light', 'dark'].includes(theme)) {
    throw new Error('Expected auto, light or dark');
  }
  // Check authored content before adding shared rules for unrelated components like keyboard shortcuts.
  const sheet = usesMono.test(body) || usesMono.test(styles) ? inlineStyles : withoutFonts;
  if (/\bnkzw-card(?:-|\b)|\bdata-nkzw-motion\b/.test(body)) {
    styles += cards;
  }
  if (/\bnkzw-dialog\b/.test(body)) {
    styles += read('./dialog.css');
  }
  if (
    /\bnkzw-(?:choices|crumbs|data-table|dates|disclosure|docked|empty|file-picker|notice|options|page-header|pagination|popover|progress|radio|shortcuts|split|table|tabs|toolbar|tree|validation)\b/.test(
      body,
    )
  ) {
    styles += read('./components.css');
  }
  if (/\bdata-nkzw-shimmer\b/.test(body)) {
    styles += read('./shimmer.css');
  }
  if (/\bdata-nkzw-holo\b/.test(body)) {
    styles += read('./holo.css');
  }
  if (/\bnkzw-note\b/.test(body)) {
    styles += read('./note.css');
  }
  if (/\bnkzw-notification\b/.test(body)) {
    styles += read('./notification.css');
  }
  if (
    /<[^>]+\sdata-nkzw-(?:steps|player|exploded-view|elastic-budget)\b|<input\b[^>]*\bnkzw-slider\b/i.test(
      body,
    )
  ) {
    styles += read('./slider.css');
  }
  const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return `<!doctype html>
<html lang="${lang}"${dir ? ' dir="' + dir + '"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>${styles}${sheet}</style>
</head>
<body data-nkzw="${theme}"${accent ? ` data-nkzw-accent="${accent}"` : ''}${shape ? ` data-nkzw-shape="${shape}"` : ''} style="margin:0">
${body}
</body>
</html>\n`;
}
