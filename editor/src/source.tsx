import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { Compartment, EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, placeholder as hint } from '@codemirror/view';
import { useImperativeHandle, useLayoutEffect, useRef, useTransition } from 'react';
import type { MarkdownEditorProps } from './index.js';
import { sourceFormatting } from './sourceFormatting.js';
import '#styles/source';

export type MarkdownSourceProps = Pick<
  MarkdownEditorProps,
  | 'action'
  | 'ariaLabel'
  | 'autoFocus'
  | 'className'
  | 'ligatures'
  | 'onBlur'
  | 'onChange'
  | 'onFocus'
  | 'onKeyDown'
  | 'placeholder'
  | 'readOnly'
  | 'ref'
  | 'spellCheck'
  | 'value'
  | 'variant'
> & {
  /** Auto hangs the hashes only when the centered column already has room for them. */
  headingMarkers?: 'auto' | 'inline' | 'hanging';
};

const settings = new Compartment();
function configure({
  ariaLabel = 'Markdown source',
  placeholder,
  readOnly = false,
  spellCheck = true,
}: MarkdownSourceProps) {
  return [
    EditorState.readOnly.of(readOnly),
    EditorView.editable.of(!readOnly),
    EditorView.contentAttributes.of({
      'aria-label': ariaLabel,
      'aria-multiline': 'true',
      'aria-readonly': String(readOnly),
      spellcheck: String(spellCheck && !readOnly),
      tabindex: '0',
    }),
    ...(placeholder && !readOnly ? [hint(placeholder)] : []),
  ];
}

export function MarkdownSource(props: MarkdownSourceProps) {
  const {
    ariaLabel,
    className,
    headingMarkers = 'auto',
    ligatures,
    onBlur,
    onFocus,
    onKeyDown,
    placeholder,
    readOnly,
    ref,
    spellCheck,
    value,
    variant = 'embedded',
  } = props;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const current = useRef(props);
  const [pending, start] = useTransition();
  useLayoutEffect(() => {
    current.current = props;
  });

  useLayoutEffect(() => {
    const initial = current.current;
    const editor = new EditorView({
      doc: initial.value ?? '',
      extensions: [
        settings.of(configure(initial)),
        ...(initial.value?.includes('\r\n') ? [EditorState.lineSeparator.of('\r\n')] : []),
        EditorView.lineWrapping,
        sourceFormatting,
        history(),
        keymap.of([...historyKeymap, ...defaultKeymap]),
        EditorView.updateListener.of((update) => {
          if (
            update.docChanged &&
            !update.transactions.some((tr) => tr.annotation(Transaction.remote))
          ) {
            current.current.onChange?.(update.state.sliceDoc());
          }
        }),
      ],
      parent: host.current!,
    });
    view.current = editor;
    if (initial.autoFocus) {
      editor.focus();
    }
    return () => {
      view.current = null;
      editor.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    const editor = view.current;
    if (!editor) {
      return;
    }
    editor.dispatch({
      effects: settings.reconfigure(configure({ ariaLabel, placeholder, readOnly, spellCheck })),
    });
  }, [ariaLabel, placeholder, readOnly, spellCheck]);

  useLayoutEffect(() => {
    const editor = view.current;
    if (!editor || value === undefined || editor.state.sliceDoc() === value) {
      return;
    }
    editor.dispatch({
      annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)],
      changes: { from: 0, insert: value, to: editor.state.doc.length },
    });
  }, [value]);

  useImperativeHandle(
    ref,
    () => ({
      focus({ defaultSelection, preventScroll = true } = {}) {
        const editor = view.current;
        if (!editor) {
          return;
        }
        if (defaultSelection) {
          editor.dispatch({
            scrollIntoView: !preventScroll,
            selection: { anchor: defaultSelection === 'rootStart' ? 0 : editor.state.doc.length },
          });
        }
        editor.focus();
      },
      getMarkdown: () => view.current?.state.sliceDoc() ?? '',
    }),
    [],
  );

  return (
    <div
      aria-busy={pending || undefined}
      className={['nkzw-markdown-source-editor', className].filter(Boolean).join(' ')}
      data-heading-markers={headingMarkers}
      data-nkzw-ligatures={ligatures}
      data-variant={variant}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDownCapture={(event) => {
        onKeyDown?.(event);
        const { action } = current.current;
        if (
          action &&
          !readOnly &&
          !event.defaultPrevented &&
          !event.nativeEvent.isComposing &&
          (event.metaKey || event.ctrlKey) &&
          event.key === 'Enter'
        ) {
          event.preventDefault();
          event.stopPropagation();
          const markdown = view.current?.state.sliceDoc();
          if (!pending && markdown !== undefined) {
            start(() => action(markdown));
          }
        }
      }}
      ref={host}
    />
  );
}
