import { EditorState, StateEffect, StateField, Compartment } from "@codemirror/state";
import { EditorView, Decoration, keymap, lineNumbers, MatchDecorator, ViewPlugin } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";

// Highlight incomplete programs without parsing or executing them on the UI thread.
export const syntax = /\/\/.*|"(?:\\.|[^"\\])*"?|\b(?:class[ \t]+shuru|maan[ \t]+lo|nahi[ \t]+toh[ \t]+agar|agla[ \t]+sawaal|ratta[ \t]+jab[ \t]+tak|agar|warna|chup|chhutti|likho|poochho|sahi|galat|absent|aur|ya|ulta|\d+(?:\.\d+)?)\b/g;

export function tokenStyle(text: string) {
    let style = "keyword";
    if (text.startsWith("//")) style = "comment";
    else if (text.startsWith('"')) style = "string";
    else if (/^\d|^(sahi|galat|absent)$/.test(text)) style = "value";
    else if (text === "likho" || text === "poochho") style = "action";
    return "syntax-" + style;
}

const colors = new MatchDecorator({
  regexp: syntax,
  decoration([text]) {
    return Decoration.mark({ class: tokenStyle(text) });
  },
});

const highlighting = ViewPlugin.define(view => ({
  decorations: colors.createDeco(view),
  update(update) {
    this.decorations = colors.updateDeco(update, this.decorations);
  },
}), { decorations: plugin => plugin.decorations });

const markLine = StateEffect.define<{ line: number; style: string }>();
const errors = StateField.define({
  create: () => Decoration.none,
  update(previous, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(markLine)) {
        if (!effect.value.line) return Decoration.none;
        const from = transaction.state.doc.line(effect.value.line).from;
        return Decoration.set([Decoration.line({ class: effect.value.style }).range(from)]);
      }
    }
    return transaction.docChanged ? Decoration.none : previous;
  },
  provide: field => EditorView.decorations.from(field),
});

export function highlight(view: EditorView, line = 0, style = "error-line") {
  const effects: StateEffect<unknown>[] = [markLine.of({ line, style })];
  if (line) effects.push(EditorView.scrollIntoView(view.state.doc.line(line).from));
  view.dispatch({ effects });
}

const lock = new Compartment();
export function readOnly(view: EditorView, locked: boolean) {
  view.dispatch({ effects: lock.reconfigure(EditorState.readOnly.of(locked)) });
}

export function makeEditor(parent: HTMLElement, doc: string, cursor: (line: number, col: number) => void, edited: (code: string) => void) {
  return new EditorView({
    parent, doc,
    extensions: [
      EditorView.lineWrapping, lineNumbers(), history(), keymap.of([...defaultKeymap, ...historyKeymap]),
      highlighting, errors, lock.of([]),
      EditorView.contentAttributes.of({ "aria-label": "Bol Guru code", spellcheck: "false" }),
      EditorView.updateListener.of(({ state, selectionSet, docChanged }) => {
        if (docChanged) edited(state.doc.toString());
        if (!selectionSet && !docChanged) return;
        const head = state.selection.main.head;
        const line = state.doc.lineAt(head);
        cursor(line.number, head - line.from + 1);
      }),
    ],
  });
}
