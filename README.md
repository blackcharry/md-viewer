# MDViewer

轻量级 Markdown 本地预览器

## 功能特点

- 🖥️ **跨平台**: 支持 Windows 和 macOS
- ⚡ **轻量快速**: 基于 Tauri，包体积小（10-20MB）
- 📖 **专注阅读**: 纯预览，无编辑干扰
- 🎨 **代码高亮**: 支持 C/C++ 代码语法高亮
- 📑 **目录导航**: 自动生成侧边栏目录
- 🌙 **主题切换**: 支持浅色/深色模式

## 技术栈

- **框架**: Tauri 2.x
- **前端**: 原生 HTML/CSS/JavaScript
- **Markdown**: marked.js
- **代码高亮**: highlight.js

## 环境要求

| 组件 | 版本 | 说明 |
|:---|:---|:---|
| **Node.js** | >= 18 | 前端运行时 |
| **Rust** | >= 1.70 | Tauri 后端语言 |
| **pnpm** | 最新版 | 包管理器（也可使用 npm）|

### 安装 Rust

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

### 安装 pnpm

```bash
npm install -g pnpm
```

## 编译步骤

```bash
# 1. 克隆仓库
git clone https://github.com/blackcharry/poco-coding.git
cd poco-coding/md-viewer

# 2. 安装前端依赖
pnpm install

# 3. 编译发布版本
pnpm tauri build
```

编译完成后，安装包位于：
- **Windows**: `src-tauri/target/release/bundle/msi/`
- **macOS**: `src-tauri/target/release/bundle/dmg/`
- **可执行文件**: `src-tauri/target/release/md-viewer`

## 开发模式

```bash
pnpm install
pnpm tauri dev    # 边改边看效果，热重载
```

## 项目结构

```
md-viewer/
├── src/                      # 前端源码
│   ├── index.html           # 主页面
│   ├── styles/              # 样式文件
│   └── js/                  # JavaScript 模块
├── src-tauri/               # Tauri 后端
│   ├── Cargo.toml           # Rust 依赖
│   ├── tauri.conf.json      # Tauri 配置
│   └── src/                 # Rust 源码
├── package.json             # Node 依赖
├── vite.config.js           # Vite 配置
└── README.md
```

## 使用说明

### 打开文件

- 点击「打开文件」按钮
- 或使用快捷键 `Ctrl+O` (Windows) / `Cmd+O` (macOS)
- 或将 .md 文件拖入窗口

### 目录导航

- 侧边栏自动显示文档目录
- 点击目录项跳转到对应章节
- 使用 `Ctrl+B` / `Cmd+B` 切换侧边栏

### 主题切换

点击工具栏按钮切换浅色/深色主题

## 快捷键

| 功能 | Windows | macOS |
|:---|:---|:---|
| 打开文件 | Ctrl+O | Cmd+O |
| 切换侧边栏 | Ctrl+B | Cmd+B |

## License

MIT
