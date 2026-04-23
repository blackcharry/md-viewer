// MDViewer - 主应用逻辑

import MarkdownEditor from '../editor/editor.js';
import markdownParser from './markdown.js';
import TOCGenerator from './toc.js';
import ScrollSync from './sync-scroll.js';

class MDViewer {
  constructor() {
    this.editor = null;
    this.parser = markdownParser;
    this.preview = null;
    this.tocGenerator = null;
    this.scrollSync = null;

    this.currentFile = null;
    this.isDirty = false;
    this.debounceTimer = null;
    this.sidebarVisible = true;
    this.currentTheme = 'light';

    this.init();
  }

  async init() {
    try {
      await this.parser.init();
      console.log('Markdown parser initialized');
    } catch (e) {
      console.error('Failed to initialize markdown parser:', e);
    }

    this.preview = document.getElementById('preview');
    this.tocGenerator = new TOCGenerator();

    // 初始化编辑器
    const editorContainer = document.getElementById('editor-container');
    if (editorContainer) {
      this.editor = new MarkdownEditor(editorContainer);
      this.editor.onChange((content) => this.onContentChange(content));

      // 初始化滚动同步
      this.scrollSync = new ScrollSync(this.editor, this.preview);

      // 编辑器滚动监听
      this.bindEditorScroll();
    }

    // 绑定事件
    this.bindEvents();

    // 加载设置
    this.loadSettings();

    // 初始化欢迎页
    this.initWelcome();
  }

  initWelcome() {
    // 检查是否有初始内容
    const welcomeEl = document.querySelector('.welcome');
    if (welcomeEl) {
      document.getElementById('btn-open-welcome')?.addEventListener('click', () => this.openFile());
    }
  }

  bindEditorScroll() {
    if (!this.editor) return;

    // 轮询编辑器滚动状态（CodeMirror 没有直接的 scroll 事件）
    const checkScroll = () => {
      if (!this.editor) return;
      const scrollInfo = this.editor.getScrollInfo();
      if (this.scrollSync && scrollInfo.height > 0) {
        this.scrollSync.syncEditorScroll(scrollInfo);
      }
    };

    // 使用 requestAnimationFrame 进行平滑的滚动同步
    let ticking = false;
    const editorScrollDOM = this.editor.view?.scrollDOM;
    if (editorScrollDOM) {
      editorScrollDOM.addEventListener('scroll', () => {
        if (!ticking) {
          requestAnimationFrame(() => {
            checkScroll();
            ticking = false;
          });
          ticking = true;
        }
      });
    }
  }

  // 绑定事件
  bindEvents() {
    // 文件操作
    document.getElementById('btn-new')?.addEventListener('click', () => this.newFile());
    document.getElementById('btn-open')?.addEventListener('click', () => this.openFile());
    document.getElementById('btn-save')?.addEventListener('click', () => this.saveFile());

    // 侧边栏
    document.getElementById('btn-toggle-sidebar')?.addEventListener('click', () => this.toggleSidebar());
    document.getElementById('btn-toggle-sidebar-tb')?.addEventListener('click', () => this.toggleSidebar());

    // 主题
    document.getElementById('btn-theme')?.addEventListener('click', () => this.toggleTheme());

    // 分隔线拖拽
    this.bindResizer();

    // 键盘快捷键
    document.addEventListener('keydown', (e) => this.handleKeydown(e));

    // 文件拖拽
    this.bindDragDrop();
  }

  // 分隔线拖拽
  bindResizer() {
    const resizer = document.getElementById('resizer');
    const editorPane = document.getElementById('editor-pane');
    const previewPane = document.getElementById('preview-pane');

    if (!resizer || !editorPane || !previewPane) return;

    let isResizing = false;

    resizer.addEventListener('mousedown', () => {
      isResizing = true;
      resizer.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;

      const container = editorPane.parentElement;
      const containerRect = container.getBoundingClientRect();
      const offset = e.clientX - containerRect.left;
      const totalWidth = containerRect.width;

      // 计算比例（最小 20%，最大 80%）
      let ratio = offset / totalWidth;
      ratio = Math.max(0.2, Math.min(0.8, ratio));

      editorPane.style.flex = `0 0 ${ratio * 100}%`;
      previewPane.style.flex = `0 0 ${(1 - ratio) * 100}%`;
    });

    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
        resizer.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  // 键盘快捷键
  handleKeydown(e) {
    if (!e.ctrlKey && !e.metaKey) return;

    switch (e.key.toLowerCase()) {
      case 'n':
        e.preventDefault();
        this.newFile();
        return;
      case 'o':
        e.preventDefault();
        this.openFile();
        return;
      case 's':
        e.preventDefault();
        if (e.shiftKey) {
          this.saveFileAs();
        } else {
          this.saveFile();
        }
        return;
      case 'b':
        e.preventDefault();
        this.toggleSidebar();
        return;
    }
  }

  // 文件拖拽
  bindDragDrop() {
    document.body.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      document.body.classList.add('drag-over');
    });

    document.body.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      document.body.classList.remove('drag-over');
    });

    document.body.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      document.body.classList.remove('drag-over');

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        this.handleDroppedFile(files[0]);
      }
    });
  }

  // 加载设置
  loadSettings() {
    // 读取主题设置
    const theme = localStorage.getItem('theme') || 'light';
    this.setTheme(theme);

    // 读取侧边栏状态
    const sidebarVisible = localStorage.getItem('sidebarVisible');
    if (sidebarVisible === 'false') {
      this.sidebarVisible = false;
      document.getElementById('sidebar')?.classList.add('hidden');
    }
  }

  // 新建文件
  newFile() {
    if (this.isDirty) {
      if (!confirm('当前文件未保存，是否继续？')) {
        return;
      }
    }

    this.currentFile = null;
    this.editor?.setValue('# 新文档\n\n开始编写...\n');
    this.isDirty = false;
    this.updateUI();

    // 触发一次渲染
    const content = this.editor?.getValue() || '';
    this.render(content);
  }

  // 打开文件
  async openFile() {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const selected = await open({
        multiple: false,
        filters: [{
          name: 'Markdown',
          extensions: ['md']
        }],
        title: '打开 Markdown 文件'
      });

      if (selected) {
        await this.loadFile(selected);
      }
    } catch (e) {
      console.error('Tauri dialog failed:', e);
      this.openFileFallback();
    }
  }

  // 非 Tauri 环境打开文件
  openFileFallback() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (file) {
        const content = await file.text();
        this.loadContent(content);
        this.currentFile = file.name;
        this.isDirty = false;
        this.updateUI();
      }
    };
    input.click();
  }

  // 加载文件
  async loadFile(path) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const content = await invoke('read_file', { path });
      this.loadContent(content);
      this.currentFile = path;
      this.isDirty = false;
      this.updateUI();

      // 保存到最近文件
      this.saveToRecent(path);
    } catch (e) {
      console.error('Failed to load file:', e);
      alert('读取文件失败: ' + e);
    }
  }

  // 加载内容到编辑器
  loadContent(content) {
    if (this.editor) {
      this.editor.setValue(content);
    }
    this.render(content);
  }

  // 处理拖拽文件
  handleDroppedFile(file) {
    if (!file.name.toLowerCase().endsWith('.md')) {
      alert('只支持 .md 文件');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.loadContent(e.target.result);
      this.currentFile = file.name;
      this.isDirty = false;
      this.updateUI();
    };
    reader.readAsText(file);
  }

  // 内容变化
  onContentChange(content) {
    // 防抖处理
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.render(content);
      this.isDirty = true;
      this.updateTitle();
    }, 100);
  }

  // 渲染
  async render(content) {
    if (!this.preview) return;

    try {
      // 移除欢迎页
      const welcome = this.preview.querySelector('.welcome');
      if (welcome) {
        welcome.remove();
      }

      // 解析 Markdown -> HTML
      const html = await this.parser.parse(content);

      // 生成目录
      this.tocGenerator.extractFromHTML(html);

      // 渲染预览区
      this.preview.innerHTML = `<div class="markdown-body">${html}</div>`;

      // 更新预览区标题 ID（必须在 render 之前，因为需要 ID 来生成正确的目录链接）
      this.tocGenerator.updatePreviewIDs(this.preview.querySelector('.markdown-body'));

      // 渲染目录（现在 item.id 已填充）
      this.tocGenerator.render();

      // 添加代码复制按钮
      this.addCopyButtons();

      // 重新绑定目录事件
      this.tocGenerator.bindEvents();
    } catch (e) {
      console.error('Render failed:', e);
      this.preview.innerHTML = `<div class="error">渲染失败: ${e.message}</div>`;
    }
  }

  // 添加代码复制按钮
  addCopyButtons() {
    if (!this.preview) return;

    const codeBlocks = this.preview.querySelectorAll('pre');
    codeBlocks.forEach((pre) => {
      // 避免重复添加
      if (pre.querySelector('.code-copy-btn')) return;

      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.textContent = '复制';
      btn.onclick = () => this.copyCode(btn, pre);

      pre.style.position = 'relative';
      pre.appendChild(btn);
    });
  }

  // 复制代码
  async copyCode(btn, pre) {
    const code = pre.querySelector('code');
    if (!code) return;

    const text = code.textContent;

    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = '已复制';
      btn.classList.add('copied');

      setTimeout(() => {
        btn.textContent = '复制';
        btn.classList.remove('copied');
      }, 2000);
    } catch (e) {
      console.error('Copy failed:', e);
      btn.textContent = '失败';
    }
  }

  // 保存文件
  async saveFile() {
    if (!this.currentFile) {
      return this.saveFileAs();
    }

    try {
      const content = this.editor?.getValue() || '';
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('write_file', { path: this.currentFile, content });
      this.isDirty = false;
      this.updateUI();
    } catch (e) {
      console.error('Save failed:', e);
      alert('保存失败: ' + e);
    }
  }

  // 另存为
  async saveFileAs() {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const path = await save({
        filters: [{
          name: 'Markdown',
          extensions: ['md']
        }],
        defaultPath: this.currentFile || 'untitled.md'
      });

      if (path) {
        this.currentFile = path;
        await this.saveFile();
      }
    } catch (e) {
      console.error('Save as failed:', e);
      // 降级处理
      this.saveFileFallback();
    }
  }

  // 降级保存
  saveFileFallback() {
    const content = this.editor?.getValue() || '';
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.currentFile || 'untitled.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  // 切换侧边栏
  toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    this.sidebarVisible = !this.sidebarVisible;
    sidebar.classList.toggle('hidden', !this.sidebarVisible);
    localStorage.setItem('sidebarVisible', this.sidebarVisible);
  }

  // 设置主题
  setTheme(theme) {
    this.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    // 更新主题按钮图标
    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
      themeBtn.dataset.theme = theme;
    }
  }

  // 切换主题
  toggleTheme() {
    const next = this.currentTheme === 'light' ? 'dark' : 'light';
    this.setTheme(next);
  }

  // 统一更新 UI
  updateUI() {
    this.updateTitle();
    this.updateFileName();
  }

  // 更新标题
  updateTitle() {
    const title = this.currentFile
      ? `${this.getFileName(this.currentFile)}${this.isDirty ? ' *' : ''} - MDViewer`
      : `未命名${this.isDirty ? ' *' : ''} - MDViewer`;
    document.title = title;
  }

  // 更新文件名显示
  updateFileName() {
    const fileNameEl = document.getElementById('file-name');
    if (fileNameEl) {
      fileNameEl.textContent = this.currentFile
        ? this.getFileName(this.currentFile)
        : '未命名.md';
      fileNameEl.title = this.currentFile || '';
    }
  }

  // 获取文件名
  getFileName(path) {
    return path.split(/[/\\]/).pop();
  }

  // 保存到最近文件
  async saveToRecent(path) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('save_recent_file', { path });
    } catch (e) {
      // 忽略
    }
  }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  window.mdViewer = new MDViewer();
});

export default MDViewer;
