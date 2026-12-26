import { Transaction } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

// Replace only the changed span so a saved newline or trimmed whitespace
// leaves the caret, selections and undo history in the unchanged text intact.
export function updateSource(editor: EditorView, value: string) {
  const { state } = editor;
  const current = state.sliceDoc();
  if (value === current) {
    return;
  }
  // CodeMirror positions count each line break as one character, including CRLF.
  const before = state.lineBreak === '\n' ? current : state.doc.toString();
  const after = state.toText(value);
  const next = after.toString();
  let from = 0;
  while (from < before.length && before[from] === next[from]) {
    from++;
  }
  let to = before.length;
  let end = next.length;
  while (to > from && end > from && before[to - 1] === next[end - 1]) {
    to--;
    end--;
  }
  editor.dispatch({
    annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)],
    changes: { from, insert: after.slice(from, end), to },
  });
}
