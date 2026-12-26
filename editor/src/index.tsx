import { EmojiPicker, githubEmoji, type EmojiSet } from '@nkzw/design/emoji';
import { useMessages } from '@nkzw/design/locale';
import { CodeIcon } from '@phosphor-icons/react/Code';
import { LinkSimpleIcon } from '@phosphor-icons/react/LinkSimple';
import { ListBulletsIcon } from '@phosphor-icons/react/ListBullets';
import { ListChecksIcon } from '@phosphor-icons/react/ListChecks';
import { QuotesIcon } from '@phosphor-icons/react/Quotes';
import { TextBIcon } from '@phosphor-icons/react/TextB';
import { TextHTwoIcon } from '@phosphor-icons/react/TextHTwo';
import { TextItalicIcon } from '@phosphor-icons/react/TextItalic';
import { getMarkRange, posToDOMRect } from '@tiptap/core';
import { Slice } from '@tiptap/pm/model';
import { AllSelection, Selection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ComponentProps,
  type Ref,
} from 'react';
import { LinkPopup, pastedURL } from './LinkPopup.js';
import { markdownExtensions, parseEditorMarkdown, serializeEditorMarkdown } from './markdown.js';
import { emojiTools, inProse } from './shortcodes.js';
import '#styles/editor';

export type MarkdownEditorHandle = {
  focus: (options?: {
    defaultSelection?: 'rootStart' | 'rootEnd';
    preventScroll?: boolean;
  }) => void;
  getMarkdown: () => string;
};

export type MarkdownEditorProps = Pick<
  ComponentProps<'div'>,
  'className' | 'onBlur' | 'onFocus' | 'onKeyDown'
> & {
  action?: (markdown: string) => void | Promise<void>;
  'aria-label'?: string;
  /** @deprecated Use aria-label. */
  ariaLabel?: string;
  autoFocus?: boolean;
  emoji?: EmojiSet | false;
  ligatures?: boolean;
  onChange?: (markdown: string) => void;
  onHeightChange?: (height: number) => void;
  onUploadAsset?: (file: File) => Promise<string> | string;
  placeholder?: string;
  readOnly?: boolean;
  ref?: Ref<MarkdownEditorHandle>;
  spellCheck?: boolean;
  toolbar?: boolean;
  value?: string;
  variant?: 'embedded' | 'plain';
};

function linkTarget(editor: Editor) {
  const { doc, selection } = editor.state;
  const { $from } = selection;
  const existing = getMarkRange($from, editor.schema.marks.link);
  const range = existing && existing.to >= selection.to ? existing : selection;
  const { from, to } = range;
  const link =
    existing === range ? doc.nodeAt(from)?.marks.find((mark) => mark.type.name === 'link') : null;
  const element = editor.view.dom;
  return {
    anchor: {
      contextElement: element,
      getBoundingClientRect: () =>
        editor.isDestroyed ? element.getBoundingClientRect() : posToDOMRect(editor.view, from, to),
    },
    apply(next: string | null, text: string) {
      if (editor.isDestroyed || !editor.isEditable || doc !== editor.state.doc) {
        return;
      }
      const chain = editor.chain().setTextSelection({ from, to });
      if (!next) {
        chain.unsetLink();
      } else if (from === to) {
        chain.insertContent({
          marks: [{ attrs: { href: next }, type: 'link' }],
          text,
          type: 'text',
        });
      } else {
        chain.setLink({ href: next }).setTextSelection(to);
      }
      chain.unsetMark('link').run();
    },
    container: element.closest<HTMLElement>(
      'dialog, [data-nkzw], [data-nkzw-accent], [data-nkzw-shape]',
    ),
    editor,
    focus() {
      if (!editor.isDestroyed) {
        editor.view.focus();
      }
    },
    href: String(link?.attrs.href ?? ''),
  };
}

const tools = [
  [
    'heading',
    'heading',
    TextHTwoIcon,
    (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  ],
  ['bold', 'bold', TextBIcon, (e: Editor) => e.chain().focus().toggleBold().run()],
  ['italic', 'italic', TextItalicIcon, (e: Editor) => e.chain().focus().toggleItalic().run()],
  ['code', 'inlineCode', CodeIcon, (e: Editor) => e.chain().focus().toggleCode().run()],
  ['blockquote', 'quote', QuotesIcon, (e: Editor) => e.chain().focus().toggleBlockquote().run()],
  [
    'bulletList',
    'bulletList',
    ListBulletsIcon,
    (e: Editor) => e.chain().focus().toggleBulletList().run(),
  ],
  [
    'taskList',
    'checklist',
    ListChecksIcon,
    (e: Editor) => e.chain().focus().toggleTaskList().run(),
  ],
] as const;
function Toolbar({
  editor,
  emoji,
  openLink,
}: {
  editor: Editor;
  emoji: EmojiSet | false;
  openLink: () => void;
}) {
  const m = useMessages();

  const active = useEditorState({
    editor,
    selector: ({ editor }) => [
      ...tools.map(([name]) => editor.isActive(name, name === 'heading' ? { level: 2 } : {})),
      editor.isActive('link'),
    ],
  });
  return (
    <div aria-label={m.formatting} className="nkzw-markdown-tools" role="group">
      {tools.map(([name, label, Icon, toggle], i) => (
        <button
          aria-label={m[label]}
          aria-pressed={active[i]}
          key={name}
          onClick={() => toggle(editor)}
          onMouseDown={(event) => event.preventDefault()}
          title={m[label]}
          type="button"
        >
          <Icon size={17} weight="bold" />
        </button>
      ))}
      <button
        aria-keyshortcuts="Meta+K Control+K"
        aria-label={m.link}
        aria-pressed={active.at(-1)}
        onClick={openLink}
        onMouseDown={(event) => event.preventDefault()}
        title={m.link + ' (⌘K)'}
        type="button"
      >
        <LinkSimpleIcon size={17} weight="bold" />
      </button>
      {emoji && (
        <EmojiPicker
          action={(text) => {
            if (!editor.isDestroyed && editor.isEditable) {
              editor.view.dispatch(editor.state.tr.insertText(text).scrollIntoView());
              editor.commands.focus();
            }
          }}
          emoji={emoji}
        />
      )}
    </div>
  );
}

export function MarkdownEditor({
  action,
  'aria-label': explicitLabel,
  ariaLabel: legacyLabel,
  autoFocus,
  className,
  emoji = githubEmoji,
  ligatures,
  onBlur,
  onChange,
  onFocus,
  onHeightChange,
  onKeyDown,
  onUploadAsset,
  placeholder,
  readOnly = false,
  ref,
  spellCheck = true,
  toolbar = true,
  value,
  variant = 'embedded',
}: MarkdownEditorProps) {
  const m = useMessages();
  const ariaLabel = explicitLabel ?? legacyLabel ?? m.markdown;

  const [pending, start] = useTransition();
  const [link, setLink] = useState<ReturnType<typeof linkTarget> | null>(null);
  const upload = useRef(onUploadAsset);
  useLayoutEffect(() => {
    upload.current = onUploadAsset;
  }, [onUploadAsset]);
  const last = useRef(value ?? '');
  const container = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(!value?.trim());
  const [uploadError, setUploadError] = useState(false);
  // Avoid resetting the selection if a host creates an equivalent catalog on every keystroke.
  const catalog = emoji === githubEmoji ? '' : JSON.stringify(emoji);
  const shortcodes = useMemo(() => {
    const entries: EmojiSet | false = catalog ? JSON.parse(catalog) : githubEmoji;
    return entries && emojiTools(entries);
  }, [catalog]);
  const parse = useCallback(
    (source: string) => {
      const content = parseEditorMarkdown(source);
      return shortcodes ? shortcodes.expandDraft(content) : content;
    },
    [shortcodes],
  );
  const editor = useEditor(
    {
      editable: !readOnly,
      editorProps: {
        handleDOMEvents: {
          click(view, event) {
            const href = (event.target as Element | null)?.closest?.('a')?.getAttribute('href');
            if (href == null) {
              return false;
            }
            event.preventDefault();
            if ((!view.editable || event.metaKey || event.ctrlKey) && /^https?:\/\//i.test(href)) {
              window.open(href, '_blank', 'noopener,noreferrer');
            }
            return true;
          },
        },
        handlePaste(view, event) {
          if (!view.editable) {
            return false;
          }
          const file = Array.from(event.clipboardData?.files ?? []).find((file) =>
            file.type.startsWith('image/'),
          );
          if (file && upload.current) {
            setUploadError(false);
            void Promise.resolve()
              .then(() => upload.current?.(file))
              .then((src) => {
                if (
                  !view.isDestroyed &&
                  view.editable &&
                  src &&
                  ['https:', 'http:', 'blob:'].includes(
                    URL.parse(src, 'https://example.invalid')?.protocol ?? '',
                  )
                ) {
                  view.dispatch(
                    view.state.tr.replaceSelectionWith(
                      view.state.schema.nodes.image.create({ src }),
                    ),
                  );
                }
              })
              .catch(() => setUploadError(true));
            return true;
          }
          const text = event.clipboardData?.getData('text/plain');
          const { doc, schema, selection, tr } = view.state;
          const { $from, from, to } = selection;
          const href = !selection.empty && !event.clipboardData?.files.length && pastedURL(text);
          if (
            href &&
            !$from.parent.type.spec.code &&
            !doc.rangeHasMark(from, to, schema.marks.code) &&
            doc.textBetween(from, to).trim()
          ) {
            view.dispatch(
              tr
                .addMark(from, to, schema.marks.link.create({ href }))
                .setSelection(Selection.near(tr.doc.resolve(to), -1))
                .removeStoredMark(schema.marks.link),
            );
            return true;
          }
          if (
            text &&
            !event.clipboardData?.getData('text/html') &&
            inProse(view.state.selection.$from) &&
            /(?:^|\n)\s*(?:#{1,6} |[-+*>] |\d+\. |```)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`\n]+`/.test(
              text,
            )
          ) {
            const content = view.state.schema.nodeFromJSON(parseEditorMarkdown(text));
            view.dispatch(
              view.state.tr.replaceSelection(
                Slice.maxOpen(
                  shortcodes ? shortcodes.expandEmoji(content.content) : content.content,
                  false,
                ),
              ),
            );
            return true;
          }
          return false;
        },
        transformPasted(slice, view) {
          return shortcodes && inProse(view.state.selection.$from)
            ? new Slice(shortcodes.expandEmoji(slice.content), slice.openStart, slice.openEnd)
            : slice;
        },
      },
      extensions: [...markdownExtensions, ...(shortcodes ? [shortcodes.extension] : [])],
      immediatelyRender: false,
      onBeforeCreate({ editor }) {
        editor.setOptions({ content: parse(last.current) });
      },
      onUpdate({ editor }) {
        const next = serializeEditorMarkdown(editor.getJSON());
        setEmpty(editor.isEmpty);
        if (next !== last.current) {
          last.current = next;
          onChange?.(next);
        }
      },
      shouldRerenderOnTransaction: false,
    },
    [shortcodes],
  );

  useLayoutEffect(() => {
    if (!editor) {
      return;
    }
    const attributes = {
      'aria-label': ariaLabel,
      'aria-multiline': 'true',
      'aria-readonly': String(readOnly),
      class: 'nkzw-markdown-content',
      'data-placeholder': readOnly ? '' : (placeholder ?? ''),
      role: 'textbox',
      spellcheck: String(spellCheck && !readOnly),
    };
    editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes } });
    editor.setEditable(!readOnly, false);
  }, [editor, ariaLabel, placeholder, spellCheck, readOnly]);
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    if (value !== undefined && value !== last.current) {
      last.current = value;
      editor.commands.setContent(parse(value), { emitUpdate: false });
      setEmpty(editor.isEmpty);
    }
  }, [editor, parse, value]);
  useLayoutEffect(() => {
    const element = container.current;
    if (!element || !onHeightChange) {
      return;
    }
    const observer = new ResizeObserver(() =>
      onHeightChange(element.getBoundingClientRect().height),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [onHeightChange]);
  useLayoutEffect(() => {
    if (autoFocus && editor) {
      editor.commands.focus();
    }
  }, [autoFocus, editor]);
  useImperativeHandle(
    ref,
    () => ({
      focus({ defaultSelection, preventScroll = true } = {}) {
        if (!editor || editor.isDestroyed) {
          return;
        }
        const { state, view } = editor;
        if (defaultSelection) {
          view.dispatch(
            state.tr.setSelection(
              defaultSelection === 'rootStart'
                ? Selection.atStart(state.doc)
                : Selection.atEnd(state.doc),
            ),
          );
        }
        view.focus();
        if (!preventScroll) {
          view.dispatch(view.state.tr.scrollIntoView());
        }
      },
      getMarkdown: () => last.current,
    }),
    [editor],
  );

  return (
    <div
      aria-busy={pending || undefined}
      className={['nkzw-markdown-editor', className].filter(Boolean).join(' ')}
      data-empty={empty || undefined}
      data-nkzw-ligatures={ligatures}
      data-variant={variant}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDownCapture={(e) => {
        onKeyDown?.(e);
        if (
          readOnly ||
          e.defaultPrevented ||
          e.nativeEvent.isComposing ||
          !(e.metaKey || e.ctrlKey) ||
          !editor?.isFocused
        ) {
          return;
        }
        if (e.key.toLowerCase() === 'k' && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          setLink(linkTarget(editor));
        } else if (
          e.shiftKey &&
          !e.altKey &&
          e.key.toLowerCase() === 'b' &&
          editor.state.selection.eq(new AllSelection(editor.state.doc))
        ) {
          // Lifting a quote requires a text range inside the block, even after Select All.
          e.preventDefault();
          const { doc } = editor.state;
          editor
            .chain()
            .setTextSelection({ from: Selection.atStart(doc).from, to: Selection.atEnd(doc).to })
            .toggleBlockquote()
            .run();
        } else if (action && e.key === 'Enter') {
          e.preventDefault();
          if (!pending) {
            start(() => action(last.current));
          }
        }
      }}
      ref={container}
    >
      {toolbar && !readOnly && editor && (
        <Toolbar editor={editor} emoji={emoji} openLink={() => setLink(linkTarget(editor))} />
      )}
      <EditorContent editor={editor} />
      {link && link.editor === editor && !readOnly && (
        <LinkPopup close={() => setLink(null)} target={link} />
      )}
      {uploadError && (
        <div className="nkzw-error" role="alert">
          {m.uploadError}
        </div>
      )}
    </div>
  );
}
