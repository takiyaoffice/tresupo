import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const PUBLIC_FILES = ['manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

/** ビルド成果物の一覧を埋め込んだ Service Worker を出力する */
function serviceWorker(): Plugin {
  return {
    name: 'tresupo-sw',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      for (const name of Object.keys(bundle).sort()) {
        const f = bundle[name];
        hash.update(name).update(f.type === 'chunk' ? f.code : f.source);
      }
      for (const f of PUBLIC_FILES) hash.update(readFileSync(`public/${f}`));
      const files = ['./', ...Object.keys(bundle).filter((f) => f !== 'index.html'), ...PUBLIC_FILES];
      const source = readFileSync('src/sw.template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
});
