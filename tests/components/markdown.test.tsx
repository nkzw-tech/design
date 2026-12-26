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
