import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { type Plugin, defineConfig } from 'vite';

/** Only this app's own files may load or be contacted. */
const CSP = ["default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' blob:", "font-src 'self'", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');

function security(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: (html) => {
      const mark = '<meta charset="utf-8" />';
      if (!html.includes(mark)) throw new Error('No place for the security policy in index.html');
      return html.replace(mark, `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    } },
  };
}

/** Service worker that stores the whole app on the device, so it works without internet. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_o, bundle) {
        const pub = readdirSync('public');
        const files = [...Object.keys(bundle).filter((f) => !/\.(map|woff)$/.test(f) && f !== 'index.html'), ...pub].sort();
        const worker = readFileSync('src/sw.template.js', 'utf8');
        const hash = createHash('sha256').update(worker);
        for (const f of Object.values(bundle)) hash.update(f.type === 'chunk' ? f.code : f.source);
        for (const f of pub) hash.update(readFileSync(`public/${f}`));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(files)) });
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [security(), offline()],
  build: { target: 'es2022', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  worker: { format: 'es' },
});
