# @nkzw/design-editor

[Try the editors](https://design.nakazawa.tech/components#text-editing) · [Explore Apollo](https://design.nakazawa.tech/)

Use this optional Tiptap editor with React 19 and Apollo. Install `@nkzw/design-editor` alongside `@nkzw/design` in apps that edit rich text.

Install both packages with `pnpm add @nkzw/design @nkzw/design-editor`. Server rendering emits the editor containers. The interactive editors mount in the browser.

```tsx
import { MarkdownEditor } from '@nkzw/design-editor';
import { useState } from 'react';

export function Editor({ save }: { save: (markdown: string) => Promise<void> }) {
  const [text, setText] = useState('## Release notes');

  return (
    <section data-nkzw="auto">
      <MarkdownEditor action={save} aria-label="Release notes" onChange={setText} value={text} />
    </section>
  );
}
```

The editor reads Markdown and emits normalized Markdown on edits. It supports headings, emphasis, links, nested lists, tasks, quotes, tables, images and fenced code blocks. Unsupported Markdown and raw HTML stay visible as source. The host owns persistence, conflict handling and image uploads.

- Use `variant="plain"` for a borderless document. Enter advances one line and a second Enter leaves a blank line.
- Set `toolbar={false}` to rely on shortcuts or `readOnly` to display the document.
- Select text and press Command+K or Control+K to add a link. Press the shortcut inside an existing link to change or remove it.
- Press Command+Enter or Control+Enter to call `action` with the latest Markdown. While that action is pending you can keep typing, and the editor ignores repeat submissions.
- Supply `onUploadAsset(file)` to return an image URL when someone pastes a file.
- Pass a ref typed as `MarkdownEditorHandle` to call `getMarkdown()` or `focus({ defaultSelection: 'rootEnd' })`.

## Formatting shortcuts

In the document editor, use Tab and Shift+Tab to nest and lift list items, indent and outdent code, or move between table cells. In Markdown source, the same keys indent and outdent list items or selected lines. In either editor, press Escape followed by Tab or Shift+Tab to move focus out.

Use Command on macOS and Ctrl on Windows or Linux in both editors. Paste a web URL over selected text to keep the text as the link label. A blank or whitespace-only selection uses ordinary paste.

| Keys with Command or Ctrl  | Action                               |
| -------------------------- | ------------------------------------ |
| B, I, E                    | Bold, italic, inline code            |
| Shift + S                  | Strikethrough                        |
| Shift + B                  | Blockquote                           |
| Shift + 7, 8, 9            | Ordered list, bullet list, checklist |
| Alt + 1 through 6, Alt + 0 | Heading level, normal paragraph      |
| Alt + C                    | Fenced code block                    |
| K                          | Add or edit a link                   |

If the host reserves Command or Ctrl + K for a command palette, handle it before the editor only when the selection is empty. Let the editor handle the shortcut for selected text.

## Emoji

Type `:` in prose to search GitHub shortcodes. Use the arrow keys to navigate, Enter or Tab to insert and Escape to dismiss. Code and links keep literal shortcodes.

Pass `emoji={false}` to turn off the picker and completion, or pass a shortcode map to replace the catalog. Extend `githubEmoji` from `@nkzw/design/emoji` to keep the defaults.

```tsx
const emoji = { approved: '✅', launch: '🚀', logo: { src: '/logo.png' } };
```

Image entries keep their shortcode in the Markdown. GitHub’s image-only aliases load from GitHub’s asset host when displayed. Supply your own map for offline use.

## Experimental Markdown source editor

Import `MarkdownSource` from `@nkzw/design-editor/source` to edit the literal Markdown with live formatting. Use the same string for both editors to switch views. Editing in the document view can normalize the source.

```tsx
import '@nkzw/design/apollo.css';
import { MarkdownSource } from '@nkzw/design-editor/source';
import { useState } from 'react';

export function Notes() {
  const [value, setValue] = useState('# Travel notes\n\nPack the **camera**.');

  return (
    <main data-nkzw="auto">
      <MarkdownSource aria-label="Travel notes" value={value} onChange={setValue} variant="plain" />
    </main>
  );
}
```

Let the editor fill the available width. It centers the writing column and caps it at 64 characters or 640 px, whichever is smaller. With `headingMarkers="auto"` (the default), headings start inline. A CSS container query moves the hashes into the margin when there’s room for six hashes and a space. A narrow pane keeps inline headings even on a wide screen.

Use `headingMarkers="inline"` to keep the hashes in the text column at every width. Use `headingMarkers="hanging"` to always align heading text with the body and reserve space for the hashes even in a narrow pane.

Emphasis, completed tasks, links, inline code and `==highlights==` keep their delimiters. Fenced blocks load Pierre highlighting on demand for recognized languages up to 100,000 UTF-16 code units. Longer blocks keep their background and editable text.

The source entry uses CodeMirror and Apollo’s self-hosted Fira Code. Both editors enable Fira Code ligatures by default. Pass `ligatures={false}` to either editor or add `data-nkzw-ligatures="false"` to a parent to disable them across editors and code blocks. Set `--nkzw-source-size`, `--nkzw-source-padding` or `--nkzw-source-caret` to adjust the layout. Use `variant="embedded"` for the default outlined field. Set the height on the editor class to give it its own scroll area.

The source editor supports `readOnly`, `spellCheck`, `autoFocus`, `placeholder`, `MarkdownEditorHandle` and the same Command or Control + Enter action as the document editor. The host owns persistence.
