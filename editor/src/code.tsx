import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, indentOnInput, type LanguageSupport } from '@codemirror/language';
import { searchKeymap, openSearchPanel } from '@codemirror/search';
import { Compartment, EditorState, Transaction } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
} from '@codemirror/view';
import { useRef, useLayoutEffect, useTransition, type ComponentProps } from 'react';
import { codeFormatting } from './codeFormatting.js';
import '#styles/code';

export type CodeEditorProps = Pick<
  ComponentProps<'div'>,
  'className' | 'onBlur' | 'onFocus' | 'aria-label'
> & {
  action?: (value: string) => void | Promise<void>;
  autoFocus?: boolean;
  /** Used to select syntax highlighting. */
  filename: string;
  lineNumbers?: boolean;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  value: string;
  variant?: 'plain' | 'embedded';
  wrap?: boolean;
};

const options = new Compartment();
const language = new Compartment();
async function loadLanguage(filename: string): Promise<LanguageSupport | []> {
  const ext = filename.split('.').at(-1)?.toLowerCase() ?? '';
  switch (ext) {
    case 'js':
    case 'cjs':
    case 'mjs':
    case 'mts':
    case 'cts':
    case 'ts':
    case 'tsx':
    case 'jsx':
      return (await import('@codemirror/lang-javascript')).javascript({
        jsx: ext.endsWith('x') || ext === 'js',
        typescript: ext.includes('ts'),
      });
    case 'json':
    case 'jsonc':
      return (await import('@codemirror/lang-json')).json();
    case 'css':
      return (await import('@codemirror/lang-css')).css();
    case 'html':
    case 'htm':
      return (await import('@codemirror/lang-html')).html();
    case 'py':
      return (await import('@codemirror/lang-python')).python();
    case 'rs':
      return (await import('@codemirror/lang-rust')).rust();
    case 'sql':
      return (await import('@codemirror/lang-sql')).sql();
    case 'yml':
    case 'yaml':
      return (await import('@codemirror/lang-yaml')).yaml();
    default:
      return [];
  }
}
function configure(label: string, numbered: boolean, readOnly: boolean, wrap: boolean) {
  return [
    EditorState.readOnly.of(readOnly),
    EditorView.editable.of(!readOnly),
    EditorView.contentAttributes.of({
      'aria-label': label,
      'aria-multiline': 'true',
      'aria-readonly': String(readOnly),
      autocapitalize: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      tabindex: '0',
    }),
    ...(numbered ? [lineNumbers(), highlightActiveLineGutter()] : []),
    ...(wrap ? [EditorView.lineWrapping] : []),
  ];
}
export function CodeEditor(props: CodeEditorProps) {
  const {
    filename,
    'aria-label': label = filename,
    className,
    lineNumbers: numbered = true,
    onBlur,
    onFocus,
    readOnly = false,
    value,
    variant = 'embedded',
    wrap = true,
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
      doc: initial.value,
      extensions: [
        history(),
        bracketMatching(),
        indentOnInput(),
        highlightActiveLine(),
        codeFormatting(filename),
        keymap.of([
          { key: 'Mod-f', run: openSearchPanel },
          ...searchKeymap,
          ...historyKeymap,
          ...defaultKeymap,
          indentWithTab,
        ]),
        options.of([]),
        language.of([]),
        EditorView.updateListener.of((update) => {
          if (
            !update.docChanged ||
            update.transactions.some((tr) => tr.annotation(Transaction.remote))
          ) {
            return;
          }
          const text = update.state.doc.toString();
          const { action, onChange } = current.current;
          onChange?.(text);
          if (action) {
            start(() => action(text));
          }
        }),
      ],
      parent: host.current!,
    });
    view.current = editor;
    if (initial.autoFocus) {
      editor.focus();
    }
    void loadLanguage(filename)
      .then((syntax) => {
        if (view.current === editor) {
          editor.dispatch({ effects: language.reconfigure(syntax) });
        }
      })
      .catch(() => {
        /* Editing remains available without a grammar. */
      });
    return () => {
      view.current = null;
      editor.destroy();
    };
  }, [filename]);
  useLayoutEffect(() => {
    view.current?.dispatch({
      effects: options.reconfigure(configure(label, numbered, readOnly, wrap)),
    });
  }, [filename, label, numbered, readOnly, wrap]);
  useLayoutEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({
        annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)],
        changes: { from: 0, insert: value, to: editor.state.doc.length },
      });
    }
  }, [value, filename]);
  return (
    <div
      aria-busy={pending || undefined}
      className={['nkzw-code-editor', className].filter(Boolean).join(' ')}
      data-variant={variant}
      onBlur={onBlur}
      onFocus={onFocus}
      ref={host}
    />
  );
}
