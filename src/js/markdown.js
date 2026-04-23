// MDViewer - Markdown 解析模块

let markedInstance = null;
let hljs = null;

async function loadMarked() {
  if (markedInstance) return markedInstance;

  try {
    const { marked } = await import('marked');
    markedInstance = marked;

    markedInstance.setOptions({
      breaks: true,
      gfm: true
    });

    return markedInstance;
  } catch (e) {
    console.error('Failed to load marked:', e);
    throw e;
  }
}

async function loadHighlight() {
  if (hljs) return hljs;

  try {
    const hljsCore = await import('highlight.js/lib/core');
    hljs = hljsCore.default || hljsCore;

    // 注册 C/C++ 语言
    const cLang = await import('highlight.js/lib/languages/c');
    const cppLang = await import('highlight.js/lib/languages/cpp');

    hljs.registerLanguage('c', cLang.default || cLang);
    hljs.registerLanguage('cpp', cppLang.default || cppLang);
    hljs.registerLanguage('c++', cppLang.default || cppLang);

    return hljs;
  } catch (e) {
    console.error('Failed to load highlight.js:', e);
    return null;
  }
}

export class MarkdownParser {
  constructor() {
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    await Promise.all([
      loadMarked(),
      loadHighlight()
    ]);

    this.initialized = true;
  }

  async parse(markdown) {
    await this.init();
    if (!markedInstance) {
      throw new Error('Markdown parser not initialized');
    }

    let html = markedInstance.parse(markdown);

    if (hljs) {
      html = this.processCodeBlocks(html);
    }

    return html;
  }

  processCodeBlocks(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;

    const codeBlocks = temp.querySelectorAll('pre code');
    codeBlocks.forEach((block) => {
      const code = block.textContent;
      const lang = this.extractLanguage(block.className);

      if (lang && hljs.getLanguage(lang)) {
        try {
          block.innerHTML = hljs.highlight(code, { language: lang }).value;
          block.className = `language-${lang}`;
        } catch (e) {
          console.warn('Failed to highlight:', lang, e);
        }
      }
    });

    return temp.innerHTML;
  }

  extractLanguage(className) {
    if (!className) return '';
    const match = className.match(/language-(\w+)/);
    return match ? match[1] : '';
  }
}

export default new MarkdownParser();
