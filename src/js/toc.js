// MDViewer - 目录生成模块

export class TOCGenerator {
  constructor(container) {
    this.container = container || document.getElementById('toc');
    this.items = [];
  }

  // 从 HTML 内容提取目录（不生成 ID，只收集信息）
  extractFromHTML(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');

    this.items = [];

    headings.forEach((heading) => {
      this.items.push({
        level: parseInt(heading.tagName[1]),
        text: heading.textContent.trim()
      });
    });

    return this.items;
  }

  // 更新预览区 HTML 中的标题 ID（同时更新 this.items）
  updatePreviewIDs(previewElement) {
    const headings = previewElement.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let index = 0;

    headings.forEach((heading, i) => {
      const id = `heading-${index++}`;
      heading.id = id;

      // 更新 this.items 中对应项的 ID
      if (i < this.items.length) {
        this.items[i].id = id;
      }
    });
  }

  // 渲染目录到侧边栏
  render() {
    if (!this.container) return;

    if (this.items.length === 0) {
      this.container.innerHTML = '<p class="toc-empty">暂无目录</p>';
      return;
    }

    const html = this.items.map(item => `
      <a href="#${this.escapeId(item.id)}"
         class="toc-item level-${item.level}"
         data-id="${this.escapeId(item.id)}"
         title="${this.escapeHtml(item.text)}">
        ${this.escapeHtml(item.text)}
      </a>
    `).join('');

    this.container.innerHTML = html;

    // 绑定点击事件
    this.bindEvents();
  }

  // 绑定目录项点击事件
  bindEvents() {
    if (!this.container) return;

    this.container.querySelectorAll('.toc-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const id = item.dataset.id;
        this.scrollTo(id);
      });
    });
  }

  // 滚动到指定标题
  scrollTo(id) {
    const element = document.getElementById(id);
    if (element) {
      const preview = document.getElementById('preview');
      if (!preview) return;

      const previewTop = preview.getBoundingClientRect().top;
      const elementTop = element.getBoundingClientRect().top;
      const offset = elementTop - previewTop + preview.scrollTop - 20;

      preview.scrollTo({
        top: offset,
        behavior: 'smooth'
      });
    }
  }

  // HTML 转义
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 安全转义 URL 片段
  escapeId(id) {
    return encodeURIComponent(id);
  }
}

export default TOCGenerator;
