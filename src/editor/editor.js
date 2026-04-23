// MDViewer - CodeMirror 编辑器模块

import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightSpecialChars } from '@codemirror/view';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { bracketMatching } from '@codemirror/language';

// 共享主题配置
const baseTheme = {
  '&': { height: '100%', fontSize: '14px' },
  '.cm-scroller': {
    overflow: 'auto',
    fontFamily: 'var(--font-mono, "JetBrains Mono", "Fira Code", Consolas, monospace)'
  },
  '.cm-content': { padding: '16px' },
  '.cm-activeLine, .cm-activeLineGutter, .cm-gutters': { background: 'var(--bg-secondary)' }
};

const lightTheme = EditorView.theme({
  ...baseTheme,
  '.cm-content': { caretColor: 'var(--accent-color, #0366d6)' },
  '.cm-gutters': { borderRight: '1px solid var(--border-color, #e1e4e8)', color: 'var(--text-muted, #6a737d)' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--accent-color, #0366d6)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: 'var(--accent-color, #0366d6) !important', opacity: '0.2' },
  '.cm-selectionMatch': { background: 'var(--code-bg, #f6f8fa)' }
}, { dark: false });

const darkTheme = EditorView.theme({
  ...baseTheme,
  '.cm-content': { caretColor: 'var(--accent-color, #4da6ff)' },
  '.cm-gutters': { borderRight: '1px solid var(--border-color, #3c3c3c)', color: 'var(--text-muted, #808080)' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--accent-color, #4da6ff)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: 'var(--accent-color, #4da6ff) !important', opacity: '0.3' },
  '.cm-selectionMatch': { background: 'var(--code-bg, #2d2d2d)' }
}, { dark: true });

class MarkdownEditor {
  constructor(container) {
    this.container = container;
    this.view = null;
    this.onChangeCallback = null;
    this.init();
  }

  init() {
    const startState = EditorState.create({
      doc: '',
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightSpecialChars(),
        history(),
        bracketMatching(),
        highlightSelectionMatches(),
        markdown({ base: markdownLanguage, codeLanguages: languages }),
        lightTheme,
        darkTheme,
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) this.handleChange(update.state.doc.toString());
        }),
        EditorView.lineWrapping
      ]
    });

    this.view = new EditorView({ state: startState, parent: this.container });
  }

  handleChange(content) {
    if (this.onChangeCallback) this.onChangeCallback(content);
  }

  setValue(content) {
    if (!this.view) return;
    this.view.dispatch({ changes: { from: 0, to: this.view.state.doc.length, insert: content } });
  }

  getValue() {
    return this.view ? this.view.state.doc.toString() : '';
  }

  onChange(callback) {
    this.onChangeCallback = callback;
  }

  focus() {
    if (this.view) this.view.focus();
  }

  getScrollInfo() {
    if (!this.view) return { top: 0, height: 0 };
    const scrollDOM = this.view.scrollDOM;
    return { top: scrollDOM.scrollTop, height: scrollDOM.scrollHeight - scrollDOM.clientHeight };
  }

  scrollTo(top) {
    if (!this.view) return;
    this.view.scrollDOM.scrollTop = top;
  }
}

export default MarkdownEditor;
