import { MarkdownEditor, type MarkdownEditorHandle } from '@nkzw/design-editor';
import { CodeEditor } from '@nkzw/design-editor/code';
import { MarkdownSource } from '@nkzw/design-editor/source';
import { Path } from '@nkzw/design/path';
import { createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { enableMotion } from './motion.js';

const modifier = /Mac/.test(navigator.platform) ? 'Meta' : 'Control';
const key = (key: string) =>
  userEvent.keyboard('{' + modifier + '>}' + key + '{/' + modifier + '}');

function mount(node: React.ReactNode) {
  const host = document.createElement('div');
  host.dataset.nkzw = 'auto';
  host.style.width = '210px';
  document.body.append(host);
  const root = createRoot(host);
  root.render(node);
  return () => {
    root.unmount();
    host.remove();
  };
}

function paste(text: string) {
  const data = new DataTransfer();
  data.setData('text/plain', text);
  const event = new ClipboardEvent('paste', {
    bubbles: true,
    cancelable: true,
    clipboardData: data,
  });
  document.activeElement!.dispatchEvent(event);
}

test.for([
  '* One\n* Two\n  * Child\n* Three',
  '+ One\n+ Two\n  - Child\n+ Three',
  '- One\n\n- Two',
  '1. One\n2. Two',
  '* [ ] One\n* [x] Two',
  '* One\n* [x] Two\n* Three',
])('document edits preserve list markers and spacing in %s', async (list, { onTestFinished }) => {
  const changed = vi.fn();
  const ref = createRef<MarkdownEditorHandle>();
  const value = list + '\n\nEnd';
  onTestFinished(
    mount(
      <MarkdownEditor
        aria-label="Note"
        onChange={changed}
        ref={ref}
        toolbar={false}
        value={value}
      />,
    ),
  );
  await page.getByRole('textbox', { name: 'Note' }).click();
  ref.current!.focus({ defaultSelection: 'rootEnd' });
  expect(changed).not.toHaveBeenCalled();
  await userEvent.keyboard('s');
  expect(changed).toHaveBeenLastCalledWith(value + 's');
});

test('mixed lists keep their outer margins and a single gap across depths', async ({
  onTestFinished,
}) => {
  const value = 'Before\n\n- One\n- [ ] Two\n  - Three\n    - [x] Four\n- Five\n\nAfter';
  onTestFinished(mount(<MarkdownEditor aria-label="Mixed list" toolbar={false} value={value} />));
  const editor = page.getByRole('textbox', { name: 'Mixed list' });
  await expect.element(editor).toBeVisible();
  const content = editor.element() as HTMLElement;
  content.style.setProperty('--nkzw-editor-size', '16px');
  expect(rowGaps(content)).toEqual([6, 4, 4, 4, 4, 6]);
});

function rowGaps(content: HTMLElement) {
  const rows = Array.from(content.querySelectorAll('p'), (p) => p.getBoundingClientRect());
  return rows.slice(1).map((row, index) => row.top - rows[index].bottom);
}

test.for(['- ', '1. ', '- [ ] '])(
  'document list spacing stays constant when nesting %s',
  async (marker, { onTestFinished }) => {
    const value = ['One', 'Two', 'Three', 'Four'].map((item) => marker + item).join('\n');
    onTestFinished(mount(<MarkdownEditor aria-label="List" toolbar={false} value={value} />));
    const editor = page.getByRole('textbox', { name: 'List' });
    await expect.element(editor).toBeVisible();
    const content = editor.element() as HTMLElement;
    for (const size of [17, 12, 24]) {
      content.style.setProperty('--nkzw-editor-size', size + 'px');
      expect(rowGaps(content)).toEqual([4, 4, 4]);
      await page.getByText('Two', { exact: true }).click();
      await userEvent.keyboard('{Tab}');
      expect(content.querySelector('li li')).not.toBeNull();
      expect(rowGaps(content)).toEqual([4, 4, 4]);
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(rowGaps(content)).toEqual([4, 4, 4]);
    }
  },
);

test('task checkboxes stay centered on the first line when text wraps or changes size', async ({
  onTestFinished,
}) => {
  onTestFinished(
    mount(
      <MarkdownEditor
        aria-label="Checklist"
        toolbar={false}
        value={
          '- [ ] Test\n- [x] A longer task that should wrap onto multiple lines in a narrow editor'
        }
      />,
    ),
  );
  const editor = page.getByRole('textbox', { name: 'Checklist' });
  await expect.element(editor).toBeVisible();
  const content = editor.element() as HTMLElement;
  const tasks = content.querySelectorAll('li[data-checked]');
  expect(tasks).toHaveLength(2);
  for (const size of [12, 17, 24]) {
    content.style.setProperty('--nkzw-editor-size', size + 'px');
    for (const task of tasks) {
      const text = task.querySelector('p')!;
      const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight);
      const box = task.querySelector('input')!.getBoundingClientRect();
      const firstLine = text.getBoundingClientRect().top + lineHeight / 2;
      expect(Math.abs(box.top + box.height / 2 - firstLine)).toBeLessThan(0.6);
    }
  }
});

test.for([
  ['- Parent\n- Child', '- Parent\n  - Child'],
  ['- [ ] Parent\n- [x] Child', '- [ ] Parent\n  - [x] Child'],
  ['1. Parent\n2. Child', '1. Parent\n   1. Child'],
  ['```js\nlet x\n```', '```js\n  let x\n```'],
])(
  'document Tab indents and Shift+Tab restores %s',
  async ([value, nested], { onTestFinished }) => {
    const ref = createRef<MarkdownEditorHandle>();
    onTestFinished(
      mount(<MarkdownEditor aria-label="Note" ref={ref} toolbar={false} value={value} />),
    );
    const input = page.getByRole('textbox', { name: 'Note' });
    await input.click();
    ref.current!.focus({ defaultSelection: value.startsWith('`') ? 'rootStart' : 'rootEnd' });
    await userEvent.keyboard('{Tab}');
    await expect.element(input).toHaveFocus();
    expect(ref.current!.getMarkdown()).toBe(nested);
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.element(input).toHaveFocus();
    expect(ref.current!.getMarkdown()).toBe(value);
  },
);

test('document Tab stays in the editor until Escape, even at list boundaries', async ({
  onTestFinished,
}) => {
  const ref = createRef<MarkdownEditorHandle>();
  const value = '- First\n- Second\n\nText';
  onTestFinished(
    mount(
      <>
        <input aria-label="Before" />
        <MarkdownEditor aria-label="Note" ref={ref} toolbar={false} value={value} />
        <input aria-label="After" />
      </>,
    ),
  );
  const input = page.getByRole('textbox', { name: 'Note' });
  await input.click();
  ref.current!.focus({ defaultSelection: 'rootStart' });
  await userEvent.keyboard('{Tab}');
  await expect.element(input).toHaveFocus();
  ref.current!.focus({ defaultSelection: 'rootEnd' });
  await userEvent.keyboard('{Escape}{ArrowLeft}{Tab}{Shift>}{Tab}{/Shift}');
  await expect.element(input).toHaveFocus();
  expect(ref.current!.getMarkdown()).toBe(value);
  await userEvent.keyboard('{Escape}{Shift>}{Tab}{/Shift}');
  await expect.element(page.getByRole('textbox', { name: 'Before' })).toHaveFocus();
  await input.click();
  ref.current!.focus({ defaultSelection: 'rootStart' });
  await userEvent.keyboard('{ArrowDown}{Escape}{Tab}');
  await expect.element(page.getByRole('textbox', { name: 'After' })).toHaveFocus();
  expect(ref.current!.getMarkdown()).toBe(value);
});

test('document Tab navigates table cells and stays put at the first cell', async ({
  onTestFinished,
}) => {
  onTestFinished(
    mount(
      <MarkdownEditor
        aria-label="Note"
        toolbar={false}
        value={'| A | B |\n| - | - |\n| C | D |'}
      />,
    ),
  );
  const input = page.getByRole('textbox', { name: 'Note' });
  await page.getByText('A', { exact: true }).click();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(input).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  expect(window.getSelection()?.anchorNode?.textContent).toBe('B');
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(window.getSelection()?.anchorNode?.textContent).toBe('A');
});

test('document Tab moves selected code lines together without flattening other blocks', async ({
  onTestFinished,
}) => {
  const ref = createRef<MarkdownEditorHandle>();
  const value = '```\none\ntwo\n```\n\nEnd';
  onTestFinished(
    mount(<MarkdownEditor aria-label="Note" ref={ref} toolbar={false} value={value} />),
  );
  const input = page.getByRole('textbox', { name: 'Note' });
  await input.click();
  ref.current!.focus({ defaultSelection: 'rootStart' });
  await userEvent.keyboard(
    '{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}{Tab}',
  );
  expect(ref.current!.getMarkdown()).toBe('```\n  one\n  two\n```\n\nEnd');
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(ref.current!.getMarkdown()).toBe(value);
  await key('a');
  await userEvent.keyboard('{Tab}');
  expect(ref.current!.getMarkdown()).toBe(value);
});

test('a typed star starts a compact list', async ({ onTestFinished }) => {
  const ref = createRef<MarkdownEditorHandle>();
  onTestFinished(mount(<MarkdownEditor aria-label="Note" ref={ref} toolbar={false} value="" />));
  await page.getByRole('textbox', { name: 'Note' }).click();
  await userEvent.keyboard('* One{Enter}Two');
  expect(ref.current!.getMarkdown()).toBe('* One\n* Two');
});

test.for(['\n', '\r\n'])(
  'saving a final newline preserves the source caret with %j',
  async (eol, { onTestFinished }) => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    onTestFinished(() => {
      root.unmount();
      host.remove();
    });
    const ref = createRef<MarkdownEditorHandle>();
    const text = 'First' + eol + 'Second';
    const render = (value: string) =>
      root.render(<MarkdownSource aria-label="Note" ref={ref} value={value} />);
    render(text);
    await page.getByRole('textbox', { name: 'Note' }).click();
    ref.current!.focus({ defaultSelection: 'rootEnd' });
    render(text + eol);
    await expect.poll(() => ref.current!.getMarkdown()).toBe(text + eol);
    await userEvent.keyboard('!');
    expect(ref.current!.getMarkdown()).toBe(text + '!' + eol);
  },
);

test('source and code share line spacing and native font smoothing', async ({ onTestFinished }) => {
  onTestFinished(
    mount(
      <div
        style={
          {
            '--nkzw-source-size': '14px',
            WebkitFontSmoothing: 'antialiased',
          } as React.CSSProperties
        }
      >
        <MarkdownSource aria-label="Markdown" value="Note" />
        <CodeEditor aria-label="Code" filename="note.txt" value="Note" />
      </div>,
    ),
  );
  for (const name of ['Markdown', 'Code']) {
    const editor = page.getByRole('textbox', { name });
    await expect.element(editor).toBeVisible();
    const style = getComputedStyle(editor.element());
    expect(style.fontSize).toBe('14px');
    expect(style.lineHeight).toBe('21px');
    if (CSS.supports('-webkit-font-smoothing', 'auto')) {
      expect(style.getPropertyValue('-webkit-font-smoothing')).toBe('auto');
    }
  }
});

for (const Editor of [MarkdownSource, MarkdownEditor]) {
  const name = Editor === MarkdownSource ? 'Markdown' : 'Document';
  test(
    name + ' toggles formatting, links the selected text and undoes the paste',
    async ({ onTestFinished }) => {
      const ref = createRef<MarkdownEditorHandle>();
      onTestFinished(mount(<Editor aria-label="Note" ref={ref} value="Camera" />));
      const input = page.getByRole('textbox', { name: 'Note' });
      await input.click();
      await key('a');
      await key('b');
      await expect.poll(() => ref.current?.getMarkdown()).toBe('**Camera**');
      await key('b');
      await expect.poll(() => ref.current?.getMarkdown()).toBe('Camera');
      await key('a');
      paste('https://example.org/trip');
      await expect
        .poll(() => ref.current?.getMarkdown())
        .toBe('[Camera](https://example.org/trip)');
      await key('z');
      await expect.poll(() => ref.current?.getMarkdown()).toBe('Camera');
      await key('a');
      await key('k');
      const url = page.getByRole('textbox', { name: 'Link URL' });
      await url.fill('https://example.org');
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => ref.current?.getMarkdown()).toBe('[Camera](https://example.org)');
    },
  );

  test(name + ' replaces a whitespace selection on URL paste', async ({ onTestFinished }) => {
    const ref = createRef<MarkdownEditorHandle>();
    onTestFinished(mount(<Editor aria-label="Note" ref={ref} value="a b" />));
    await page.getByRole('textbox', { name: 'Note' }).click();
    ref.current!.focus({ defaultSelection: 'rootStart' });
    await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowRight}{/Shift}');
    expect(window.getSelection()?.toString()).toBe(' ');
    paste('https://example.org');
    await expect.poll(() => ref.current?.getMarkdown()).toContain('https://example.org');
    expect(ref.current?.getMarkdown()).not.toContain('[ ]');
  });
}

test.for([
  ['- Parent', '- Child', '  '],
  ['- [ ] Parent', '- [x] Child', '  '],
  ['1. Parent', '2. Child', '   '],
  ['10. Parent', '11. Child', '    '],
  ['First', 'Second', '  '],
])(
  'source indents and outdents %s with Tab',
  async ([parent, child, indent], { onTestFinished }) => {
    const ref = createRef<MarkdownEditorHandle>();
    const start = parent + '\r\n';
    onTestFinished(mount(<MarkdownSource aria-label="Note" ref={ref} value={start + child} />));
    const input = page.getByRole('textbox', { name: 'Note' });
    await input.click();
    ref.current!.focus({ defaultSelection: 'rootEnd' });
    await userEvent.keyboard('{Tab}');
    await expect.element(input).toHaveFocus();
    expect(ref.current!.getMarkdown()).toBe(start + indent + child);
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(ref.current!.getMarkdown()).toBe(start + child);
    await key('z');
    expect(ref.current!.getMarkdown()).toBe(start + indent + child);
  },
);

test('source keeps nested items together and allows Escape then Tab to leave', async ({
  onTestFinished,
}) => {
  const ref = createRef<MarkdownEditorHandle>();
  onTestFinished(
    mount(
      <>
        <MarkdownSource aria-label="Note" ref={ref} value={'- A\n- B\n  - C\n- D'} />
        <input aria-label="Next" />
      </>,
    ),
  );
  await page.getByRole('textbox', { name: 'Note' }).click();
  ref.current!.focus({ defaultSelection: 'rootStart' });
  await userEvent.keyboard('{ArrowDown}{Tab}');
  expect(ref.current!.getMarkdown()).toBe('- A\n  - B\n    - C\n- D');
  await userEvent.keyboard('{Escape}{Tab}');
  await expect.element(page.getByRole('textbox', { name: 'Next' })).toHaveFocus();
});

test('source indents and restores a selection and lets Tab leave a read-only editor', async ({
  onTestFinished,
}) => {
  const ref = createRef<MarkdownEditorHandle>();
  const value = '- One\n- Two';
  onTestFinished(
    mount(
      <>
        <MarkdownSource aria-label="Note" ref={ref} value={value} />
        <MarkdownSource aria-label="Preview" readOnly value={value} />
        <input aria-label="Next" />
      </>,
    ),
  );
  await page.getByRole('textbox', { name: 'Note' }).click();
  await key('a');
  await userEvent.keyboard('{Tab}');
  expect(ref.current!.getMarkdown()).toBe('  - One\n  - Two');
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(ref.current!.getMarkdown()).toBe(value);
  await page.getByRole('textbox', { name: 'Preview' }).click();
  await userEvent.keyboard('{Tab}');
  await expect.element(page.getByRole('textbox', { name: 'Next' })).toHaveFocus();
});

test('source finishes a mark at the caret and keeps the original line endings', async ({
  onTestFinished,
}) => {
  const ref = createRef<MarkdownEditorHandle>();
  onTestFinished(mount(<MarkdownSource aria-label="Note" ref={ref} value={'a\r\nb'} />));
  await page.getByRole('textbox', { name: 'Note' }).click();
  ref.current!.focus({ defaultSelection: 'rootEnd' });
  await key('b');
  await userEvent.keyboard('old');
  await key('b');
  await userEvent.keyboard('!');
  await expect.poll(() => ref.current?.getMarkdown()).toBe('a\r\nb**old**!');
  await key('a');
  await key('{Alt>}c{/Alt}');
  await expect.poll(() => ref.current?.getMarkdown()).toBe('```\r\na\r\nb**old**!\r\n```');
  await key('{Alt>}c{/Alt}');
  await expect.poll(() => ref.current?.getMarkdown()).toBe('a\r\nb**old**!');
});

test.for([false, true])(
  'a path fits and copies on right-click (inside button: %s)',
  async (insideButton, { onTestFinished }) => {
    await enableMotion();
    const copy = vi.fn().mockResolvedValue(undefined);
    const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: copy },
    });
    onTestFinished(() => {
      if (clipboard) {
        Object.defineProperty(navigator, 'clipboard', clipboard);
      } else {
        Reflect.deleteProperty(navigator, 'clipboard');
      }
    });
    const path = 'iCloud Drive/Design/Projects/Notes/Trip.md';
    const full =
      '/Users/Example/Library/Mobile Documents/com~apple~CloudDocs/Design/Projects/Notes/Trip.md';
    const click = vi.fn();
    const label = (
      <Path
        copyValue={full}
        focusable={!insideButton}
        inline={insideButton}
        path={path}
        shortening="middle-ellipsis"
      />
    );
    onTestFinished(
      mount(
        insideButton ? (
          <button onClick={click} style={{ width: '100%' }} type="button">
            {label}
          </button>
        ) : (
          label
        ),
      ),
    );
    const row = page.getByRole('group', { name: path });
    await expect.element(row).toBeVisible();
    const el = row.element();
    expect(getComputedStyle(el.querySelector('.nkzw-path-name')!).transitionDuration).toBe('0s');
    await row.getByText('…', { exact: true }).hover();
    await expect.poll(() => el.querySelector('.nkzw-path-peek')?.textContent).toContain('Projects');
    await row.click({ button: 'right' });
    expect(copy).toHaveBeenCalledWith(full);
    expect(click).not.toHaveBeenCalled();
    await expect.poll(() => el.querySelector('.nkzw-path-peek')?.textContent).toBe('Copied');
    if (insideButton) {
      expect(el.hasAttribute('tabindex')).toBe(false);
      await row.click();
      expect(click).toHaveBeenCalledOnce();
    }
  },
);
