// MDViewer - 滚动同步模块

class ScrollSync {
  constructor(editor, preview) {
    this.editor = editor;    // MarkdownEditor 实例
    this.preview = preview;  // DOM 元素
    this.isSyncing = false;
    this.enabled = true;
    this.init();
  }

  init() {
    if (!this.editor || !this.preview) return;

    // 预览区滚动 → 同步编辑器
    this.preview.addEventListener('scroll', () => {
      if (!this.enabled || this.isSyncing) return;
      this.syncFromPreview();
    });
  }

  syncFromEditor(editorScrollInfo) {
    if (!this.enabled) return;
    this.isSyncing = true;

    try {
      const ratio = editorScrollInfo.top / Math.max(editorScrollInfo.height, 1);
      this.preview.scrollTop = ratio * (this.preview.scrollHeight - this.preview.clientHeight);
    } finally {
      setTimeout(() => { this.isSyncing = false; }, 50);
    }
  }

  syncFromPreview() {
    if (!this.enabled) return;
    this.isSyncing = true;

    try {
      const scrollHeight = this.preview.scrollHeight - this.preview.clientHeight;
      if (scrollHeight <= 0) return;

      const ratio = this.preview.scrollTop / scrollHeight;
      const editorScrollInfo = this.editor.getScrollInfo();

      if (editorScrollInfo.height > 0) {
        this.editor.scrollTo(ratio * editorScrollInfo.height);
      }
    } finally {
      setTimeout(() => { this.isSyncing = false; }, 50);
    }
  }

  // 同步编辑器滚动（由外部调用）
  syncEditorScroll(scrollInfo) {
    if (!this.enabled || this.isSyncing) return;
    this.syncFromEditor(scrollInfo);
  }

  // 启用/禁用同步
  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

export default ScrollSync;
