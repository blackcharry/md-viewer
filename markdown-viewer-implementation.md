# MDViewer 实现方案

## 一、项目结构

```
md-viewer/
├── src/                              # 前端源码
│   ├── index.html                   # 主页面
│   ├── editor/                     # 编辑器模块
│   │   ├── editor.js               # CodeMirror 编辑器
│   │   └── markdown-shortcuts.js   # Markdown 快捷键
│   ├── styles/
│   │   ├── main.css               # 主样式
│   │   └── editor.css             # 编辑器样式
│   ├── js/
│   │   ├── app.js                 # 主逻辑
│   │   ├── markdown.js            # Markdown 解析
│   │   ├── toc.js                 # 目录生成
│   │   └── sync-scroll.js         # 滚动同步
│   └── assets/
│       └── icons/                  # 图标资源
├── src-tauri/                       # Tauri 后端（Rust）
│   ├── Cargo.toml                  # Rust 依赖
│   ├── tauri.conf.json            # Tauri 配置
│   ├── build.rs                   # 构建脚本
│   └── src/
│       ├── main.rs                # 入口
│       ├── commands.rs            # Tauri 命令
│       └── file.rs               # 文件操作
├── package.json                    # Node 依赖
├── vite.config.js                 # Vite 配置
├── SPEC.md                        # 需求文档
└── README.md                     # 项目说明
```

---

## 二、技术栈详解

### 2.1 前端部分

| 组件 | 用途 | 引入方式 |
|:---|:---|:---|
| CodeMirror 6 | Markdown 编辑器 | npm |
| marked.js | Markdown 解析 | npm |
| highlight.js | C/C++ 代码高亮 | npm |
| DOMPurify | HTML 净化（防XSS） | npm |

### 2.2 Tauri 配置 (tauri.conf.json)

```json
{
  "productName": "MDViewer",
  "version": "1.0.0",
  "identifier": "com.mdviewer.app",
  "build": {
    "devtools": true,
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "MDViewer",
        "width": 1200,
        "height": 800,
        "minWidth": 800,
        "minHeight": 600,
        "resizable": true,
        "center": true
      }
    ]
  },
  "bundle": {
    "active": true,
    "targets": "all"
  }
}
```

---

## 三、核心模块设计

### 3.1 编辑器模块 (editor/editor.js)

**职责：** CodeMirror 编辑器初始化、Markdown 快捷键、事件处理

```javascript
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { markdown } from '@codemirror/lang-markdown';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';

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
        history(),
        highlightActiveLine(),
        markdown(),
        keymap.of([
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            this.handleChange(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          '&': { height: '100%' },
          '.cm-scroller': { overflow: 'auto' }
        })
      ]
    });

    this.view = new EditorView({
      state: startState,
      parent: this.container
    });
  }

  handleChange(content) {
    if (this.onChangeCallback) {
      this.onChangeCallback(content);
    }
  }

  setValue(content) {
    this.view.dispatch({
      changes: { from: 0, to: this.view.state.doc.length, insert: content }
    });
  }

  getValue() {
    return this.view.state.doc.toString();
  }

  onChange(callback) {
    this.onChangeCallback = callback;
  }
}
```

### 3.2 滚动同步模块 (js/sync-scroll.js)

**职责：** 编辑区和预览区的滚动同步

```javascript
class ScrollSync {
  constructor(editor, preview) {
    this.editor = editor;    // CodeMirror 实例
    this.preview = preview;  // DOM 元素
    this.isSyncing = false;
    this.init();
  }

  init() {
    // 编辑区滚动 → 同步预览区
    this.editor.on('scroll', (scrollInfo) => {
      if (this.isSyncing) return;
      this.isSyncing = true;
      const ratio = scrollInfo.top / scrollInfo.height;
      this.preview.scrollTop = ratio * this.preview.scrollHeight;
      setTimeout(() => this.isSyncing = false, 50);
    });

    // 预览区滚动 → 同步编辑区
    this.preview.addEventListener('scroll', () => {
      if (this.isSyncing) return;
      this.isSyncing = true;
      const ratio = this.preview.scrollTop / this.preview.scrollHeight;
      this.editor.scrollTo(null, ratio * this.editor.scrollHeight);
      setTimeout(() => this.isSyncing = false, 50);
    });
  }
}
```

### 3.3 Markdown 解析模块 (js/markdown.js)

```javascript
import { marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';

hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c++', cpp);

class MarkdownParser {
  constructor() {
    this.initialized = false;
  }

  init() {
    marked.setOptions({
      breaks: true,
      gfm: true,
    });
    this.initialized = true;
  }

  parse(markdown) {
    if (!this.initialized) this.init();
    let html = marked.parse(markdown);
    return this.highlightCode(html);
  }

  highlightCode(html) {
    // 创建临时容器
    const temp = document.createElement('div');
    temp.innerHTML = html;

    // 高亮处理
    temp.querySelectorAll('pre code').forEach((block) => {
      const lang = this.getLanguage(block.className);
      if (hljs.getLanguage(lang)) {
        block.innerHTML = hljs.highlight(block.textContent, { language: lang }).value;
      }
    });

    return temp.innerHTML;
  }

  getLanguage(className) {
    const match = className.match(/language-(\w+)/);
    return match ? match[1] : '';
  }
}
```

### 3.4 主逻辑模块 (js/app.js)

```javascript
class MDViewer {
  constructor() {
    this.editor = null;
    this.parser = new MarkdownParser();
    this.preview = document.getElementById('preview');
    this.toc = new TOCGenerator();
    this.sync = null;
    this.filePath = null;
    this.isDirty = false;
    this.init();
  }

  init() {
    // 初始化编辑器
    this.editor = new MarkdownEditor(document.getElementById('editor'));
    this.editor.onChange((content) => this.onContentChange(content));

    // 初始化滚动同步
    this.sync = new ScrollSync(this.editor, this.preview);

    // 绑定菜单事件
    this.bindMenuEvents();

    // 绑定快捷键
    this.bindKeyboardShortcuts();
  }

  onContentChange(content) {
    // 防抖处理
    clearTimeout(thisdebounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.render(content);
      this.isDirty = true;
    }, 100);
  }

  render(content) {
    // 渲染预览
    const html = this.parser.parse(content);
    this.preview.innerHTML = `<div class="markdown-body">${html}</div>`;

    // 生成目录
    this.toc.extractFromHTML(html);
    this.toc.render();

    // 更新标题
    document.title = this.filePath
      ? `${this.getFileName(this.filePath)}* - MDViewer`
      : '未命名 - MDViewer';
  }

  async saveFile() {
    if (!this.filePath) {
      return this.saveFileAs();
    }
    const content = this.editor.getValue();
    await tauri.saveFile(this.filePath, content);
    this.isDirty = false;
  }

  async saveFileAs() {
    const path = await tauri.saveAsDialog({
      filters: [{ name: 'Markdown', extensions: ['md'] }]
    });
    if (path) {
      this.filePath = path;
      await this.saveFile();
    }
  }
}
```

---

## 四、样式设计

### 4.1 整体布局

```css
/* 布局 */
.app-container {
    display: flex;
    height: 100vh;
}

/* 三栏布局 */
.sidebar {
    width: 220px;
    border-right: 1px solid var(--border-color);
}

.editor-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.preview-pane {
    flex: 1;
    border-left: 1px solid var(--border-color);
    overflow-y: auto;
}

/* 分隔线 */
.resizer {
    width: 4px;
    cursor: col-resize;
    background: var(--border-color);
}

.resizer:hover {
    background: var(--accent-color);
}
```

### 4.2 编辑器样式

```css
/* CodeMirror 编辑器 */
.cm-editor {
    height: 100%;
    font-family: var(--font-mono);
    font-size: 14px;
}

.cm-content {
    padding: 16px;
}

.cm-gutters {
    background: var(--bg-secondary);
    border-right: 1px solid var(--border-color);
}
```

---

## 五、实现步骤

### 第一阶段：项目搭建（P0）

| 步骤 | 内容 | 产出 |
|:---|:---|:---|
| 1.1 | 安装 Tauri CLI | 工具就绪 |
| 1.2 | 创建 Tauri 项目 | 项目骨架 |
| 1.3 | 配置 Vite + 前端依赖 | 技术栈确定 |
| 1.4 | 配置 Tauri 窗口、菜单 | 基础框架 |

### 第二阶段：编辑器核心（P0）

| 步骤 | 内容 | 产出 |
|:---|:---|:---|
| 2.1 | 集成 CodeMirror 编辑器 | 可编辑 |
| 2.2 | 实现 Markdown 解析渲染 | 实时预览 |
| 2.3 | 实现 C/C++ 代码高亮 | 代码可读 |
| 2.4 | 实现编辑/预览分栏 | 界面布局 |

### 第三阶段：滚动同步（P0）

| 步骤 | 内容 | 产出 |
|:---|:---|:---|
| 3.1 | 实现编辑区滚动监听 | 基础同步 |
| 3.2 | 实现预览区滚动监听 | 双向同步 |
| 3.3 | 防抖优化 | 性能调优 |

### 第四阶段：功能完善（P1）

| 步骤 | 内容 | 产出 |
|:---|:---|:---|
| 4.1 | 深色/浅色主题切换 | 主题支持 |
| 4.2 | 窗口大小记忆 | 体验优化 |
| 4.3 | 代码块复制按钮 | 便捷功能 |
| 4.4 | 查找替换功能 | 效率提升 |

### 第五阶段：打包发布（P0）

| 步骤 | 内容 | 产出 |
|:---|:---|:---|
| 5.1 | Windows 打包 | .exe 安装包 |
| 5.2 | macOS 打包 | .dmg 安装包 |
| 5.3 | 测试验证 | 可运行的产品 |

---

## 六、关键代码片段

### 6.1 Tauri 文件操作命令

```rust
#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path)
        .map_err(|e| format!("读取文件失败: {}", e))
}

#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content)
        .map_err(|e| format!("写入文件失败: {}", e))
}
```

### 6.2 CodeMirror Markdown 快捷键

```javascript
import { markdown } from '@codemirror/lang-markdown';
import { defaultKeymap, historyKeymap, indentWithTab } from '@codemirror/view';

const extensions = [
  markdown(),
  history(),
  keymap.of([
    { key: 'Mod-s', run: () => saveFile() },      // Ctrl+S 保存
    { key: 'Mod-z', run: () => undo() },          // Ctrl+Z 撤销
    { key: 'Mod-y', run: () => redo() },          // Ctrl+Y 重做
    { key: 'Mod-b', run: () => insertBold() },    // Ctrl+B 加粗
    { key: 'Mod-i', run: () => insertItalic() },   // Ctrl+I 斜体
    indentWithTab,
    ...defaultKeymap,
    ...historyKeymap,
  ]),
];
```

### 6.3 实时预览防抖

```javascript
let debounceTimer = null;

function onEditorChange(content) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    renderPreview(content);
  }, 100); // 100ms 防抖
}
```

---

## 七、依赖清单

### 7.1 前端依赖 (package.json)

```json
{
  "name": "md-viewer",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "@codemirror/view": "^6.0.0",
    "@codemirror/state": "^6.0.0",
    "@codemirror/lang-markdown": "^6.0.0",
    "@codemirror/commands": "^6.0.0",
    "marked": "^12.0.0",
    "highlight.js": "^11.9.0"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "@tauri-apps/cli": "^2.0.0"
  }
}
```

### 7.2 Rust 依赖 (Cargo.toml)

```toml
[package]
name = "md-viewer"
version = "1.0.0"

[dependencies]
tauri = { version = "2", features = ["dialog-all", "shell-open"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

---

## 八、注意事项

### 8.1 编码问题
- 文件读取统一使用 UTF-8
- Windows 路径需要转义处理

### 8.2 XSS 防护
- Markdown 渲染后必须使用 DOMPurify 净化
- 禁止执行可疑脚本

### 8.3 性能优化
- 编辑器内容变化使用防抖（100ms）
- 大文件（>1MB）提示用户
- 代码高亮按需加载语言包

### 8.4 跨平台路径
- 使用 `std::path` 处理路径
- Windows/macOS 路径分隔符统一处理

---

## 九、测试计划

| 测试项 | 方法 |
|:---|:---|
| 文件新建/打开/保存 | 测试完整文件操作流程 |
| Markdown 渲染 | 对照 CommonMark 标准测试 |
| 代码高亮 | C/C++ 代码块高亮验证 |
| 实时预览延迟 | 输入到预览 < 100ms |
| 滚动同步 | 双向滚动验证 |
| 快捷键 | 全局快捷键测试 |
| 打包测试 | Windows/macOS 分别打包测试 |
