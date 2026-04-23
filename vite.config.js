import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  server: {
    port: 1420,
    strictPort: true
  },
  build: {
    target: ['es2021', 'chrome100', 'safari13'],
    minify: 'esbuild',
    outDir: '../dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'codemirror': [
            '@codemirror/view',
            '@codemirror/state',
            '@codemirror/lang-markdown',
            '@codemirror/language',
            '@codemirror/language-data',
            '@codemirror/commands',
            '@codemirror/search'
          ],
          'highlight': [
            'highlight.js'
          ],
          'marked': [
            'marked'
          ]
        }
      }
    }
  },
  optimizeDeps: {
    include: ['marked', 'highlight.js']
  }
});
