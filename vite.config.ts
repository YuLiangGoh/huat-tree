import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Shared links are opened by strangers and an API key may be in the page, so the built site can only
 * talk to itself and to the Claude API. Left out in development, where Vite needs a socket.
 */
const policy = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "worker-src 'self' blob:", "connect-src 'self' https://api.anthropic.com", "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ');

const csp: Plugin = {
  name: 'content-security-policy', apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
};

/** The font packages also ship .woff for browsers too old to run WebGL 2. Leave those files out. */
const woff2Only: Plugin = {
  name: 'woff2-only', apply: 'build', enforce: 'post',
  generateBundle(_, bundle) {
    for (const [file, out] of Object.entries(bundle)) {
      if (file.endsWith('.woff')) delete bundle[file];
      else if (out.type === 'asset' && file.endsWith('.css')) out.source = String(out.source).replace(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, '');
    }
  },
};

export default defineConfig({
  // Relative, so the build works from any folder: GitHub Pages, a USB stick, anywhere.
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [csp, woff2Only],
  test: { environment: 'node', testTimeout: 60_000 },
});
